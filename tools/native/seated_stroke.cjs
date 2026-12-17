// From repository root. Compile performance-engine into build/seated/engine first.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const probe = require('../../remotion-studio/scripts/socket-probe.cjs');
const {passRecord} = require('../../build/seated/engine/src/results.js');
const gallery = process.argv.includes('--gallery');
const dir = fs.mkdtempSync('build/seated/' + (gallery ? 'keys-' : 'stroke-'));
console.log(dir);
const ease = t => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, t)))) / 2;
const samples = Array.from({length: gallery ? 9 : 300}, (_, i) => {
  const w = gallery ? 1 : ease((i-171)/18) * ease((266-i)/18);
  const t = gallery ? 0 : ease((i-199)/39);
  const key = gallery ? i : i >= 189 && i <= 248 ? 5 : -1;
  const lid = [64,65,66,124,125,126].includes(i) ? 20 : 0;
  const data = {
    posture: gallery ? 2 : i < 12 ? 0 : i < 27 ? 1 : i < 267 ? 2 : i < 282 ? 3 : 0,
    lidR: lid, lidL: lid, headYaw: i >= 65 && i < 125 ? 0 : 1,
    reachRX: 460 + 49*t, reachRY: 486 - 10*Math.sin(Math.PI*t),
    reachRWeight: w, reachLWeight: 0, gripR: key, hideNativeProps: 1,
  };
  return {id: String(i), file: 'f'+String(i).padStart(3,'0')+'.png',
    ms: 250 + Math.round(i*1000/24), pass: 'koala#0', data};
});


function serialize(samples, shoot = () => true) {
  const lines = ['advance 0ms'];
  let last = 0;
  for (let index = 0; index < samples.length; index++) {
    const sample = samples[index];
    if (sample.ms > last) lines.push(`advance ${sample.ms - last}ms`);
    // Dirty both IK constraints even on a stationary target. This untimed
    // strength is below float32 position precision. Restore the exact
    // requested weight before any screenshot or timed advance.
    lines.push('data reachRWeight=1e-30', 'data reachLWeight=1e-30', 'advance 0ms');
    for (const [key, value] of Object.entries(sample.data)) lines.push(`data ${key}=${value}`);
    lines.push('advance 0ms');
    if (shoot(sample, index)) lines.push(`screenshot ${sample.file}`);
    last = sample.ms;
  }
  return lines.join('\n') + '\n';
}
const clock = i => Math.round((i+1)*1000/24);
// Keep A/B commands sparse. Each Rive 1.14.1 data write consumes 1/60 s.
// Interleave six reach streams so 12 writes (200 ms) fit in each 250 ms step.
function poseBatch(stop, shoot) {
  const lines = ['advance 0ms','advance 250ms','advance 0ms'];
  for (let i=0; i<=stop; i++) {
    const data = samples[i].data;
    if ([12,27,267,282].includes(i)) lines.push('data posture='+data.posture,'advance 0ms');
    if ([64,67,124,127].includes(i))
      lines.push('data lidR='+data.lidR,'data lidL='+data.lidL,'advance 0ms');
    if ([65,125].includes(i)) lines.push('data headYaw='+data.headYaw,'advance 0ms');
    lines.push('advance '+(clock(i)-clock(i-1))+'ms');
    if (shoot && (i<171 || i>=267)) lines.push('screenshot '+samples[i].file);
  }
  return lines.join('\n')+'\n';
}
const groups = gallery ? [samples] : [
  samples.filter((_,i)=>i<171 || i>=267),
  ...Array.from({length:6},(_,phase)=>samples.filter((_,i)=>i>=171 && i<267 && (i-171)%6===phase)),
];
function replay(group,index,name) {
  let batch;
  if (gallery) batch = serialize(group);
  else if (!index) batch = poseBatch(299,true);
  else {
    let previous = clock(165);
    let elapsed = 0;
    const timed = group.map(sample=>{
      const now = clock(Number(sample.id));
      elapsed += now - previous - 200;
      previous = now;
      return {...sample,ms:elapsed};
    });
    batch = poseBatch(165,false)+serialize(timed).slice('advance 0ms\n'.length);
  }
  const pass = {id:'koala#0', actor:'koala', dependsOn:[], needs:[],
    fromMs:0, replayFromMs:0, toMs:group.at(-1).ms+1};
  const manifest = {scene:'seated-stroke', planId:'sha256:'+createHash('sha256').update(batch).digest('hex'),
    actors:{koala:{samples:group, commands:{[pass.id]:batch}}}};
  const cwd = path.join(dir,name+'-'+index);
  fs.mkdirSync(cwd);
  for (const file of ['scene.rml','assets','rive.yaml'])
    fs.symlinkSync(path.resolve('rive-projects/koala',file),path.join(cwd,file));
  fs.writeFileSync(path.join(cwd,'commands.txt'),batch);
  const log = execFileSync('rive',['.','--commands=commands.txt'],{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']});
  assert.doesNotMatch(log,/^err /m);
  for (const sample of group) fs.linkSync(path.join(cwd,sample.file),path.join(dir,name,sample.file));
  const measure = probe.measure(manifest,pass,cwd+'-probe');
  const record = passRecord(manifest,pass,measure,[],{calibration:probe.calibration(pass.actor)});
  assert.equal(measure.revision,record.calibration.revision);
  return record;
}
function capture(name) {
  fs.mkdirSync(path.join(dir,name));
  return groups.map((group,i)=>replay(group,i,name));
}
const records = capture('a');
if (!gallery) {
  assert.deepEqual(capture('b'),records);
  execFileSync('python3',['tools/native/seated_contact.py',dir+'/a',dir+'/b'],{stdio:'inherit'});
}
const measured = Object.assign({},...records.map(r=>r.samples));
const frames = samples.map(({id,ms,data})=>({frame:+id,ms,key:data.gripR,
  ...(gallery || (+id>=171 && +id<267) ? {x:data.reachRX,y:data.reachRY,weight:data.reachRWeight}:{}),
  gripR:measured[id].sockets.gripR}));
fs.writeFileSync(dir+'/stroke.json', JSON.stringify({calibration:records[0].calibration,
  inputDigests:records.map(r=>r.inputDigest),fps:24,frames},null,2)+'\n');
