const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {planScene} = require('../.rig/lib/rig');
const {checkManifest} = require('@wattle/performance-engine');
const read = file => JSON.parse(fs.readFileSync(path.resolve(__dirname,'../..',file)));
const {nativeBatch, capture} = require('./matte.cjs');
const {dippaSpeech} = require('../.rig/lib/dippa-speech');
const legacy = 'data beakPhoneme=6\nadvance 0ms\nscreenshot 0.png\n';
assert.equal(nativeBatch(legacy),legacy);
const voiced = legacy.replace('=6','=43');
assert.equal(nativeBatch(voiced).split('screenshot warmup.png').length-1,6);
const lineAt = startSec => ({speaker:'duck', startSec, endSec:startSec+1,
  rhubarb:{mouthCues:[{start:0,end:.2,value:'D'},{start:.6,end:.9,value:'F'}]}});
const multi = dippaSpeech([lineAt(3),lineAt(1)]);
assert.deepEqual([0,1.1,1.21,1.59,1.7,2.5,3.1,4].map(multi),[7,43,7,7,81,7,43,7]);
const docs = 'docs/native/speech';
const pose = ([jaw,r]) => jaw + (r === 0 ? 7 : r === .5 ? 44 : 68);
const keys = [{sec:0,x:360,y:669,locomotion:'idle_stand'}];
for (const voice of ['dippa-range','dippa-range-say']) {
  const samples = read(docs+'/speech-mapping-'+voice+'-rest-winner.json').samples;
  const rhubarb = read(voice.endsWith('say') ? docs+'/dippa-range-say-cues.json' : 'tools/speech/fixtures/dippa-range.json');
  const line = {id:voice,speaker:'duck',startSec:1,endSec:samples.length/30-.1,rhubarb};
  const scene = {id:'speech',durationSec:samples.length/30,characters:{duck:keys,koala:keys},
    dialogue:[line],dippaSpeech:'speech-curve-2'};
  const m = planScene(scene,30,30);
  assert.deepEqual(checkManifest(m),[]);
  const track = m.actors.duck;
  assert.equal(track.samples.length,samples.length);
  const diff = samples.filter(({i,pick}) => track.samples[i].data.beakPhoneme !== pose(pick));
  assert.deepEqual(diff.map(r=>[r.i,r.pick,track.samples[r.i].data.beakPhoneme]),[]);
  assert.deepEqual(m.actors.koala,planScene({...scene,dippaSpeech:undefined},30,30).actors.koala);
  assert.throws(()=>planScene(scene,30,12),/requires/);
  assert.throws(()=>planScene({...scene,dialogue:[line,line]},30,30),/overlapping/);
  console.log(voice, samples.length, 'production samples match');
  if (process.argv[2]) {
    const dir = path.resolve(process.argv[2],voice);
    fs.mkdirSync(dir,{recursive:true});
    const batch = Object.values(track.commands)[0];
    fs.writeFileSync(path.join(dir,'commands.txt'),nativeBatch(batch));
    fs.writeFileSync(path.join(dir,'manifest-commands.txt'),batch);
  }
}

// With a destination argument, also test the real Remotion matte and ownership
// passes. A bright bill must never show up as a green prop or red grip.
if (process.argv[2]) {
  const {serialize} = require('@wattle/performance-engine');
  const dir = fs.mkdtempSync(path.join(path.resolve(process.argv[2]),'grip-'));
  const samples = [[0,0,7],[200,0,43],[300,3,43],[900,3,43],[1400,3,7],[1500,5,20],[2350,5,43]]
    .map(([ms,locomotionState,beakPhoneme])=>({ms,data:{locomotionState,beakPhoneme}}));
  capture(path.resolve(__dirname,'../../rive-projects/duck'),dir,serialize(samples),'duck');
  const held = JSON.parse(fs.readFileSync(path.join(dir,'ownership.json')));
  assert.deepEqual(samples.map(s=>held[s.ms]),[false,false,false,true,true,true,false]);
  console.log('Native speaking pickup and release passed');
}
