const assert = require('node:assert/strict');
const {bind,captures,tick} = require('../.rig/lib/rig');
const {getPhonemeAtTime:lip} = require('../.rig/lib/rhubarb');
const {commands,preflight} = require('./capture.cjs');
const keys = [{sec:0,locomotion:'walk_calm'},{sec:3.2,locomotion:'idle_stand'},{sec:8,locomotion:'reach_grab'}].map(k=>({...k,x:360,y:700}));
const scene = {id:'test',durationSec:12,characters:{koala:keys,duck:keys.slice(0,1)}};
assert.equal(bind('duck',keys[0],1).locomotionState,1);
assert.throws(()=>bind('duck',keys[2],1),/Unsupported/);
assert.throws(()=>bind('koala',{...keys[0],viewAngle:'side'},0));
assert.throws(()=>preflight({...scene,dialogue:[{id:'bad'}]}),/Missing audio/);
const samples = captures(scene,'koala',30,12);
assert.equal(samples.length,145);
assert.equal(samples.find(s=>s.ms===3200).data.locomotionState,0);
assert.equal(samples.find(s=>s.ms===8000).data.locomotionState,2);
assert.match(commands(samples),/advance 33ms\ndata locomotionState=0\nadvance 0ms\nscreenshot 3200.png/);
for(const frame of [359,96,95,240,0,97,96]){
  const {key,sec} = tick(scene,'koala',frame,30,12);
  assert.equal(key.locomotion,frame<96?'walk_calm':frame<240?'idle_stand':'reach_grab');
  assert.ok(samples.some(s=>s.ms===Math.round(sec*1000)));
}
for(const [id,rest,oh] of [['koala',0,2],['duck',1,3]]){
 const lines=[{speaker:id,startSec:2,endSec:3,rhubarb:{mouthCues:[{start:0,end:0.5,value:'E'}]}}];
 assert.equal(lip(lines,id,2).phoneme,oh);
 assert.equal(lip(lines,id,2.5).phoneme,rest);
 assert.equal(lip(lines,id,3).activeLine,null);
}
const {ownsProp} = require('../.rig/lib/rig');
const held = {8417:false,8500:true};
assert.equal(ownsProp(scene,'koala',254,30,12,held),false);
assert.equal(ownsProp(scene,'koala',255,30,12,held),true);
assert.throws(()=>ownsProp(scene,'duck',90,30,12,{}),/Missing ownership/);
for (const [f,value] of [[89,true],[90,false],[94,false],[95,false]]) {
  assert.equal(ownsProp(scene,'duck',f,30,12,{2917:true,3000:false,3083:false,3167:false}),value);
}
assert.equal(ownsProp(scene,'duck',94,30,12,{3083:true}),true);

const {render,validateFrame} = require('./capture.cjs');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {PNG} = require('pngjs');
const original = process.cwd();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'capture-contract-'));
try {
  process.chdir(tmp);
  fs.mkdirSync('public/assets',{recursive:true});
  const png = new PNG({width:720,height:720});
  const writeFrame = () => fs.writeFileSync('public/assets/test.png',PNG.sync.write(png));
  const verify = () => validateFrame('public/assets/test.png');
  png.data.fill(0);
  png.data[4*361+3]=255;
  writeFrame();
  assert.throws(verify,/transparent populated/);
  png.data.fill(255,720*300*4,720*400*4);
  writeFrame();
  verify();
  png.data.fill(255);
  writeFrame();
  assert.throws(verify,/transparent populated/);
  const testScene = {...scene,backgroundPath:'test.png'};
  preflight(testScene);
  assert.throws(()=>preflight({...testScene,backgroundPath:'missing.png'}),/Missing or empty/);
  assert.throws(()=>preflight({...testScene,backgroundPath:'../other.png'}),/Unsafe asset/);
  assert.throws(()=>render({fps:30,scenes:[testScene,testScene]}),/duplicate/);
  const line = {id:'line',speaker:'duck',startSec:0,endSec:1,audioFile:'line.wav',
    rhubarb:{mouthCues:[{start:0,end:0.5,value:'D'},{start:0.5,end:1,value:'X'}]}};
  const spoken = {...testScene,dialogue:[line]};
  assert.throws(()=>preflight(spoken),/Missing or empty/);
  // File presence only. Playback is checked in the rendered composition.
  fs.writeFileSync('public/line.wav','placeholder');
  preflight(spoken);
  const speech = captures(spoken,'duck',30,12);
  assert.equal(speech[0].data.beakPhoneme,2);
  assert.equal(speech.find(s=>s.ms===500).data.beakPhoneme,1);
  assert.equal(captures(spoken,'koala',30,12)[0].data.mouthPhoneme,0);
  line.rhubarb.mouthCues[1].start=0.4;
  assert.throws(()=>preflight(spoken),/Bad cue/);
  for(const id of ['koala','duck']){
    const available = new Set(captures(scene,id,30,12).map(s=>s.ms));
    for(let f=359;f>=0;f--) assert.ok(available.has(Math.round(tick(scene,id,f,30,12).sec*1000)));
  }
} finally {
  process.chdir(original);
  fs.rmSync(tmp,{recursive:true,force:true});
}
console.log('Rig contract, dialogue, seek, prop timing, asset and alpha tests passed');
