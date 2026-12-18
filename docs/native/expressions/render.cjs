/* Generate native 720px review frames in a scratch directory. Usage: node render.cjs <scratch>. */
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const fixture = require('../../../remotion-studio/scripts/packet-fixture.cjs');
const presets = require('./presets.json');
const root = path.resolve(__dirname, '../../..');
const dest = path.resolve(process.argv[2] || 'build/expression-review');
const discrete = new Set(['emotionState', 'mouthPhoneme', 'beakPhoneme']);
const fps = 15;
const frames = 54;
const ease = t => { const u = Math.max(0, Math.min(1, t)); return u*u*(3-2*u); };
const clipId = p => [p.character,p.face,p.candidate].join('-');

function values(p, seed, ms) {
  const elapsed = ms-400;
  const endHold = p.onsetMs+p.holdMs;
  const blend = (delay=0) => elapsed < endHold
    ? ease((elapsed-delay)/(p.onsetMs-delay))
    : 1-ease((elapsed-endHold)/p.releaseMs);
  const result = {};
  for (const [key,target] of Object.entries(p.controls)) {
    const start = seed[key];
    const followsGaze = p.face==='think' && (key==='headTilt' || key.startsWith('reach'));
    const weight = blend(followsGaze ? 250 : 0);
    let value;
    if (key==='breath' && p.face==='sad') {
      // One slow shallow cycle over the expression's entire 2.8 second excursion.
      const phase = Math.max(0, Math.min(1, elapsed/2800));
      value = target*Math.sin(Math.PI*phase)**2;
    } else if (discrete.has(key)) {
      value = weight>=0.5 ? target : start;
    } else if (key.startsWith('mouthStretch') && p.controls.mouthPhoneme!==seed.mouthPhoneme) {
      // Grow the round mouth after its discrete swap, then relax before restoring the smile.
      value = target*Math.max(0, 2*weight-1);
    } else {
      value = start + (target-start)*weight;
    }
    result[key] = key.startsWith('lid') ? Math.round(value) : Number(value.toFixed(4));
  }
  return result;
}

for (const p of presets) {
  const id = clipId(p);
  if (process.argv[3] && !id.includes(process.argv[3])) continue;
  const project = path.join(root,'rive-projects',p.character);
  const folder = path.join(dest,id);
  fs.mkdirSync(folder,{recursive:true});
  fs.cpSync(path.join(project,'assets'),path.join(folder,'assets'),{recursive:true});
  fs.copyFileSync(path.join(project,'rive.yaml'),path.join(folder,'rive.yaml'));
  const seed = Object.fromEntries(Object.keys(p.controls).map(k=>[k,0]));
  Object.assign(seed, {calmIdle:1, headYaw:'headYaw' in p.controls ? p.controls.headYaw : (p.character==='duck'?-1:1), locomotionState:0});
  const reach = p.character==='duck'
    ? {reachLX:274, reachLY:512, reachRX:422, reachRY:516}
    : {reachLX:266, reachLY:514, reachRX:450, reachRY:514};
  for (const [k,v] of Object.entries(reach)) if (k in p.controls) seed[k]=v;
  for (const k of ['pinShoulderL','wingFrontR']) if (k in p.controls) seed[k]=p.controls[k];
  if (p.character==='duck') Object.assign(seed,{browDrop:16,beakPhoneme:7});
  const lines = ['advance 0ms'];
  if (p.character==='duck') for (let i=0;i<6;i++) lines.push('screenshot warmup.png');
  let prev = seed;
  for (let n=0;n<frames;n++) {
    const ms=Math.round(n*1000/fps);
    const dt=n===0?0:ms-Math.round((n-1)*1000/fps);
    const pose=values(p,seed,ms);
    const changes=Object.entries(pose).filter(([k,v])=>prev[k]!==v);
    if (changes.length) lines.push('data capturePacket='+JSON.stringify(changes));
    // Packet write spends one tick, so advance only the remainder.
    lines.push('advance '+Math.max(0,dt-(changes.length?17:0))+'ms');
    lines.push('screenshot frame_'+String(n).padStart(3,'0')+'.png');
    prev=pose;
  }
  const batch=lines.join('\n')+'\n';
  const source=fs.readFileSync(path.join(project,'scene.rml'),'utf8');
  fs.writeFileSync(path.join(folder,'scene.rml'),fixture.patchSource(source,seed,batch));
  fixture.prepareDir(folder);
  fs.writeFileSync(path.join(folder,'frames.txt'),batch);
  const run=spawnSync('rive',['.','--commands=frames.txt'],{cwd:folder,encoding:'utf8',maxBuffer:32*1024*1024});
  if(run.error || run.status!==0 || /^err /m.test(run.stdout)) throw run.error ?? Error(run.stdout+'\n'+run.stderr);
  fixture.checkRun(run.stdout,run.stderr);
  for(let n=0;n<frames;n++) {
    const file=path.join(folder,'frame_'+String(n).padStart(3,'0')+'.png');
    if(!fs.existsSync(file)) throw Error('Missing '+file);
  }
  console.log(id,frames,'frames');
}
