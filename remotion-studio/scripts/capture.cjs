const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {PNG} = require('pngjs');
const {captures,bind} = require('../.rig/lib/rig');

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

function commands(samples) {
  let previous = {}, last = 0;
  const lines = [];
  for (const {ms,data} of samples) {
    if (ms > last) lines.push('advance '+(ms-last)+'ms');
    const changes = Object.entries(data).filter(([k,v])=>previous[k] !== v);
    for (const [k,v] of changes) lines.push('data '+k+'='+v);
    // Apply changes without aging the new pose by the preceding frame duration.
    if (changes.length) lines.push('advance 0ms');
    lines.push('screenshot '+ms+'.png');
    previous = data;
    last = ms;
  }
  return lines.join('\n')+'\n';
}

function validateFrame(file) {
  const {width,height,data} = PNG.sync.read(fs.readFileSync(file));
  let populated = 0;
  for(let i=3; i<data.length && populated<1024; i+=4) if(data[i]>128) populated++;
  if (width !== 720 || height !== 720 ||
      [0,719,719*720,720*720-1].some(i=>data[4*i+3] !== 0) ||
      populated < 1024) throw Error('Expected transparent populated 720px frame '+file);
}

function render(script) {
  const hz = script.steppedCharacterFps ?? 12;
  if (!(hz>0 && hz<=script.fps)) throw Error('Invalid capture rate');
  if (!Number.isInteger(script.fps) || !script.scenes.length ||
      new Set(script.scenes.map(s=>s.id)).size !== script.scenes.length) throw Error('Invalid fps or duplicate/empty scenes');
  script.scenes.forEach(scene=>preflight(scene,script.fps));
  for (const scene of script.scenes) for (const id of ['koala','duck']) {
    const samples = captures(scene,id,script.fps,hz);
    const project = path.resolve('../rive-projects',id);
    const dest = path.resolve('public/captures',scene.id,id);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    const cwd = fs.mkdtempSync(dest+'-');
    try {
      fs.writeFileSync(path.join(cwd,'frames.txt'),commands(samples));
      const run = spawnSync('rive',[project,'--commands=frames.txt'],{cwd,encoding:'utf8'});
      if (run.error || run.status !== 0 || /^err /m.test(run.stdout))
        throw run.error ?? Error(run.stderr+'\n'+run.stdout);
      for (const {ms} of samples) validateFrame(path.join(cwd,ms+'.png'));
      fs.unlinkSync(path.join(cwd,'frames.txt'));
      fs.rmSync(dest,{recursive:true,force:true});
      fs.renameSync(cwd,dest);
    } finally {
      fs.rmSync(cwd,{recursive:true,force:true});
    }
  }
}
if (require.main === module) render(JSON.parse(fs.readFileSync(process.argv[2],'utf8')));
module.exports = {render,preflight,commands,validateFrame};
