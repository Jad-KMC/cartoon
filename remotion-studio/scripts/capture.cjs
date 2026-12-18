const fs = require('node:fs');
const path = require('node:path');
const {capture} = require('./matte.cjs');
const {PNG} = require('pngjs');
const {bind,planScene} = require('../.rig/lib/rig');
const socketProbe = require('./socket-probe.cjs');
const reachSolve = require('./reach-solve.cjs');
const {passRecord,resultsFile,validateResults,checkManifest,serialize,logicalOwnership,trackedProps,REACH_TOLERANCE_PX} = require('@wattle/performance-engine');

function asset(root, name) {
  if (typeof name !== 'string' || !name || path.isAbsolute(name) || name.split(/[\\/]/).includes('..'))
    throw Error('Unsafe asset path '+name);
  const file = path.join(root,name);
  if (!fs.statSync(file,{throwIfNoEntry:false})?.isFile() || !fs.statSync(file).size)
    throw Error('Missing or empty asset '+file);
}

function preflight(scene, fps=30) {
  if (!Number.isFinite(scene.durationSec) || Math.round(scene.durationSec * fps)<1)
    throw Error('Invalid scene duration');
  if (typeof scene.id !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(scene.id)) throw Error('Unsafe scene id');
  for (const id of ['koala','duck']) {
    // Each rig has one built-in prop sprite, so the pixel-measured heldBy route takes one prop per
    // actor. More props per actor are independently drawn and tracked logically (propOwners + gives).
    const builtIn = (scene.props ?? []).filter(p => p.heldBy === id);
    if (builtIn.length > 1) throw Error(id+' has '+builtIn.length+' heldBy props ('+builtIn.map(p=>p.id).join(', ')+
      '); the rig has one built-in prop sprite. Track the others with propOwners and give.');
    const keys = scene.characters[id];
    if (keys[0]?.sec !== 0) throw Error('Missing opening pose for '+id);
    keys.forEach((k,i)=>{
      if (!Number.isFinite(k.sec) || (i && k.sec <= keys[i-1].sec)) throw Error('Unsorted keys '+id);
      bind(id,k,0);
      if (k.sec > scene.durationSec || !Number.isFinite(k.x) || !Number.isFinite(k.y) ||
          !Number.isFinite(k.scale ?? 1) || (k.scale ?? 1) <= 0) throw Error('Invalid position for '+id);
    });
  }
  for (const line of scene.dialogue ?? []) {
    if (!line.audioFile || !line.rhubarb?.mouthCues?.length || !(line.endSec > line.startSec))
      throw Error('Missing audio, timing or cues for '+line.id);
    if (!['koala','duck'].includes(line.speaker) || !(line.startSec >= 0 && line.endSec <= scene.durationSec) ||
        Math.round(line.endSec*fps) <= Math.round(line.startSec*fps)) throw Error('Invalid line timing or speaker '+line.id);
    asset('public',line.audioFile);
    let end=0;
    for (const cue of line.rhubarb.mouthCues) {
      if (!/^[A-HX]$/.test(cue.value) || !Number.isFinite(cue.start) || !Number.isFinite(cue.end) ||
          cue.start < end || !(cue.end > cue.start)) throw Error('Bad cue on '+line.id);
      end=cue.end;
    }
  }
  for (const file of [scene.backgroundPath,...(scene.props ?? []).map(p=>p.spritePath)])
    asset('public/assets',file);
}

// The capture.cjs command serializer now lives in the engine (byte-identical on the legacy route).
const commands = samples => serialize(samples);

function validateFrame(file) {
  const {width,height,data} = PNG.sync.read(fs.readFileSync(file));
  let populated = 0;
  for(let i=3; i<data.length && populated<1024; i+=4) if(data[i]>128) populated++;
  if (width !== 720 || height !== 720 ||
      [0,719,719*720,720*720-1].some(i=>data[4*i+3] !== 0) ||
      populated < 1024) throw Error('Expected transparent populated 720px frame '+file);
}

// One manifest per scene. Passes run in its dependency order (a recipient after the donor
// segments it reads); every pass replays its actor from 0 ms and screenshots only its own
// segment. Each pass writes one results record (results/<actor>.<n>.json) next to manifest.json.
// Reach solve: a scene whose plan has full-weight hand goals is captured, checked against them,
// learned from, re-planned and re-captured until every grip socket is within tolerance of its
// goal (REACH_TOLERANCE_PX), or a round stops improving (the goal is out of reach: stage closer).
// What it learns is saved in performance-engine/contract/reach-calibration.json for every later plan.
const MAX_REACH_ROUNDS = 4;
function solveScene(script, scene, mode, hz, grip, solve, captureFn = captureScene, timing = 'legacy') {
  let cal = reachSolve.readCal();
  let prev;
  for (let round = 1; ; round++) {
    const m = planScene(scene, script.fps, hz, mode, cal, timing);
    const e = checkManifest(m); if (e.length) throw Error(m.scene+': '+e.join('; '));
    const records = captureFn(scene, m, grip);
    if (!solve || !m.reachGoals) return;
    const {results:v} = validateResults(m, records);
    const {report, text} = reachSolve.describe(scene, v);
    console.log('reach round '+round+' '+text);
    cal = reachSolve.learnFrom(scene, v, cal).cal;
    reachSolve.writeCal(cal);
    const dest = path.resolve('public/captures', scene.id, 'reach-report.json');
    fs.mkdirSync(path.dirname(dest), {recursive:true});
    fs.writeFileSync(dest, JSON.stringify({round, tolerancePx: REACH_TOLERANCE_PX, ...report}, null, 1)+'\n');
    if (!report.misses.length) return;
    const stalled = prev !== undefined && report.worstPx > prev - 1;
    if (stalled || round >= MAX_REACH_ROUNDS) {
      const why = stalled ? 'stopped improving (out of reach: stage the characters closer or move the goal)' : 'did not converge in '+MAX_REACH_ROUNDS+' rounds';
      const msg = scene.id+': grip sockets '+why+'; worst '+report.worstPx.toFixed(1)+' px. See '+dest;
      if (mode === 'production') throw Error(msg);
      console.warn('WARNING '+msg);
      return;
    }
    prev = report.worstPx;
  }
}

// timing 'packet' (Astra section 7): one capturePacket write per sample keeps the native clock on
// scene time (legacy writes cost a tick each, so timed rig motion ran fast). Opt-in until Astra's
// native QA passes; it needs scripts/packet/attach.cjs from the section 7 prototype.
function render(script, {mode='production',nativeGrip=false,solve=true,timing='legacy'} = {}) {
  if (!['legacy','packet'].includes(timing)) throw Error('--timing must be legacy or packet');
  if (timing === 'packet' && nativeGrip) throw Error('--native-grip uses its own legacy streams; capture it without --timing=packet');
  const hz = script.steppedCharacterFps ?? 12;
  if (!(hz>0 && hz<=script.fps)) throw Error('Invalid capture rate');
  if (!Number.isInteger(script.fps) || !script.scenes.length ||
      new Set(script.scenes.map(s=>s.id)).size !== script.scenes.length) throw Error('Invalid fps or duplicate/empty scenes');
  script.scenes.forEach(scene=>preflight(scene,script.fps));
  const grip = nativeGrip ? require('./grip-probe.cjs') : null;
  if (grip) {
    const manifests = [grip.prepare(script,mode)];
    manifests.forEach(m=>{const e=checkManifest(m); if (e.length) throw Error(m.scene+': '+e.join('; '));});
    script.scenes.forEach((scene,i)=>captureScene(scene,manifests[i],grip));
    return;
  }
  // Plan every scene first so a plan error stops before any capture.
  script.scenes.forEach(scene=>planScene(scene,script.fps,hz,mode,reachSolve.readCal(),timing));
  script.scenes.forEach(scene=>solveScene(script,scene,mode,hz,null,solve,captureScene,timing));
}

function captureScene(scene, m, grip=null) {
  const dest = path.resolve('public/captures',scene.id);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  const cwd = fs.mkdtempSync(dest+'-');
  try {
    fs.mkdirSync(path.join(cwd,'results'));
    const records = [];
    for (const pass of m.passes) {
      const id = pass.actor;
      const owner = scene.props?.find(p=>p.heldBy===id);
      const project = grip ? grip.project(id,'beauty') : path.resolve('../rive-projects',id);
      const actorDir = path.join(cwd,id);
      const work = path.join(cwd,'.pass-'+pass.id.replace('#','.'));
      fs.mkdirSync(actorDir,{recursive:true});
      fs.mkdirSync(work);
      capture(project,work,m.actors[id].commands[pass.id],owner ? id : undefined,
        m.timing?.mode === 'packet' ? {seed:m.actors[id].packetSeed} : undefined);
      const own = m.actors[id].samples.filter(s=>s.pass===pass.id);
      for (const s of own) validateFrame(path.join(work,s.file));
      let held;
      if (owner) {
        held = JSON.parse(fs.readFileSync(path.join(work,'ownership.json'),'utf8'));
        for (const s of own) if (typeof held[s.ms] !== 'boolean') throw Error('Missing ownership for '+id+' at '+s.ms);
      }
      for (const name of fs.readdirSync(work)) if (name.endsWith('.png')) fs.renameSync(path.join(work,name),path.join(actorDir,name));
      const donors = pass.dependsOn.map(d=>records.find(r=>r.pass===d));
      const logical = trackedProps(m).length > 0;
      // Production sockets (section 4): an actor whose plan selects a grip key gets both sockets
      // measured from two marker replays of the same commands, on every sample of the pass.
      const usesGrip = !grip && m.actors[id].samples.some(s=>(s.data.gripR??-1)>=0 || (s.data.gripL??-1)>=0);
      const sockets = usesGrip ? socketProbe.measure(m,pass,path.join(work,'sockets')) : null;
      const measure = grip ? grip.measure(m,pass,work) : s => {
        if (!held && !logical && !sockets) return undefined;
        const ownership = logical ? logicalOwnership(m,id,s.ms) : {};
        if (held) {
          if (owner.id in ownership) throw Error('Prop '+owner.id+' is both heldBy and tracked by the plan');
          ownership[owner.id] = held[s.ms];
        }
        return {...(held || logical ? {ownership} : {}), ...(sockets ? sockets(s) : {})};
      };
      const extra = grip ? {calibration:{revision:m.probeCalibration[id],method:'Rive two-marker 24px gripR'}}
        : sockets ? {calibration:socketProbe.calibration(id)} : {};
      const record = passRecord(m,pass,measure,donors,extra);
      fs.rmSync(work,{recursive:true,force:true});
      records.push(record);
      fs.writeFileSync(path.join(cwd,resultsFile(pass.id)),JSON.stringify(record,null,1)+'\n');
    }
    const {errors} = validateResults(m,records);
    if (errors.length) throw Error(errors.join('\n'));
    fs.writeFileSync(path.join(cwd,'manifest.json'),JSON.stringify(m,null,1)+'\n');
    fs.rmSync(dest,{recursive:true,force:true});
    fs.renameSync(cwd,dest);
    return records;
  } finally {
    fs.rmSync(cwd,{recursive:true,force:true});
  }
}
if (require.main === module) {
  const mode = (process.argv.find(a=>a.startsWith('--mode='))??'--mode=production').slice(7);
  if (!['probe','production'].includes(mode)) throw Error('--mode must be probe or production');
  const timing = (process.argv.find(a=>a.startsWith('--timing='))??'--timing=legacy').slice(9);
  render(JSON.parse(fs.readFileSync(process.argv[2],'utf8')),{mode,timing,nativeGrip:process.argv.includes('--native-grip'),solve:!process.argv.includes('--no-reach-solve')});
}
module.exports = {render,captureScene,solveScene,preflight,commands,validateFrame};
