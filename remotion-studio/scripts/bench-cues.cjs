const fs = require('node:fs');
const assert = require('node:assert/strict');
const {captures} = require('../.rig/lib/rig');
const script = require('../src/bench.json');
const scene = script.scenes[0];
const maps = {koala: [0,3,1,1,2,2,3,3,0], duck: [1,0,2,2,3,3,4,4,1]};
for (const line of scene.dialogue) {
  const id = line.speaker;
  const {metadata, mouthCues} = JSON.parse(fs.readFileSync('out/'+id+'.json'));
  assert(metadata.duration > 0 && metadata.duration <= line.endSec-line.startSec);
  let end = 0;
  for (const cue of mouthCues) {
    assert.equal(cue.start,end);
    assert(cue.end > cue.start && /^[A-HX]$/.test(cue.value));
    end = cue.end;
  }
  assert.equal(end, metadata.duration);
  assert.equal(mouthCues.at(-1).value,'X');
  line.rhubarb = {mouthCues};
}
for (const line of scene.dialogue) {
  const id = line.speaker;
  const samples = captures(scene,id,script.fps,script.steppedCharacterFps);
  const values = new Set();
  for (const {ms,data} of samples) {
    const t = ms/1000-line.startSec;
    const cue = line.rhubarb.mouthCues.find(c=>t>=c.start && t<c.end);
    const expected = maps[id]['ABCDEFGHX'.indexOf(cue?.value ?? 'X')];
    assert.equal(data[id==='duck'?'beakPhoneme':'mouthPhoneme'],expected,id+' at '+ms);
    values.add(expected);
  }
  assert(values.size >= 3);
  console.log(id, line.rhubarb.mouthCues.length,'cues,',samples.length,'samples, shapes', [...values]);
}
fs.writeFileSync('src/bench.json',JSON.stringify(script,null,2)+'\n');
