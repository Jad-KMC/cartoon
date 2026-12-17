// Run from the repository root with pngjs available on NODE_PATH.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');

const scratch = 'build/seated';
fs.mkdirSync(scratch, {recursive: true});
const helper = scratch + '/accepted-matte.cjs';
const rev = 'fb18c1afd1ba0edc2f3f03b07a747f8700f13a83';
fs.writeFileSync(helper, execFileSync('git', ['show', rev + ':remotion-studio/scripts/matte.cjs']));
const capture = require(path.resolve(helper)).capture;

const entries = fs.readFileSync('docs/production-qa/sha256.txt', 'utf8').trim().split('\n').map(line => {
  const match = /^([0-9a-f]{64})\s+(\S+)$/.exec(line);
  if (!match) throw Error('Malformed hash line: ' + line);
  return {hash: match[1], name: match[2]};
});
const names = new Set(entries.map(entry => entry.name));
if (names.size !== entries.length) throw Error('Duplicate hash entries');
const expectedByRig = {
  milo: entries.filter(entry => entry.name.startsWith('milo')),
  pip: entries.filter(entry => !entry.name.startsWith('milo')),
};
if (expectedByRig.milo.length !== 127) throw Error('Expected 127 milo hashes');
if (expectedByRig.pip.length !== 197) throw Error('Expected 197 pip hashes');
if (expectedByRig.milo.length + expectedByRig.pip.length !== entries.length) throw Error('Unexpected hash split');

for (const rig of [
  {name: 'milo', project: 'rive-projects/koala', batch: 'milo_qa.txt', expected: expectedByRig.milo, count: 127},
  {name: 'pip', project: 'rive-projects/duck', batch: 'pip_qa.txt', expected: expectedByRig.pip, count: 197},
]) {
  let batch = fs.readFileSync(path.join(rig.project, rig.batch), 'utf8')
    .replace(/^screenshot qa\//gm, 'screenshot ');
  // pip_qa.txt predates check_pip.py's ceil-to-frame sampling.
  if (rig.name === 'pip') {
    let previousTag, previousTime;
    batch = batch.replace(/advance \d+ms\nscreenshot (blink|o\d+_l\d+)_(\d+)\.png/g,
      (_, tag, frame) => {
        const time = Math.ceil(Number(frame) * 1000 / 24);
        const delta = time - (previousTag === tag ? previousTime : 0);
        previousTag = tag;
        previousTime = time;
        return `advance ${delta}ms\nscreenshot ${tag}_${frame}.png`;
      });
  }
  const shots = [...batch.matchAll(/^screenshot (.+)$/gm)].map(match => match[1]);
  const shotSet = new Set(shots);
  const expectedNames = new Set(rig.expected.map(entry => entry.name));
  if (shots.length !== rig.count || shotSet.size !== rig.count) throw Error('Expected ' + rig.count + ' unique ' + rig.name + ' screenshots');
  if (rig.expected.some(entry => !shotSet.has(entry.name)) || shots.some(name => !expectedNames.has(name)))
    throw Error('Batch/hash mismatch for ' + rig.name);
  capture(rig.project, scratch, batch);
  for (const {hash, name} of rig.expected) {
    const png = fs.readFileSync(path.join(scratch, name));
    if (crypto.createHash('sha256').update(png).digest('hex') !== hash) throw Error(name);
  }
  console.log(rig.count + ' accepted ' + rig.name + ' PNGs match');
}
