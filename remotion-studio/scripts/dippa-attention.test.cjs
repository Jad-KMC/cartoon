// PIPE-BIND for Dippa's approved attention (PR #27): adapter parity with Astra's
// make_frame, mirroring, bypass, and the manifest route (legacy stays untouched).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {planScene} = require('../.rig/lib/rig');
const {lowerDippa, BROW_DROP} = require('../.rig/lib/dippa-attention');
const {DIPPA_EYE_RADII} = require('../.rig/lib/dippa-eyes');
const {checkManifest} = require('@wattle/performance-engine');
const root = path.resolve(__dirname, '../..');
const read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));

// 1. Envelopes are the approved kit's.
const kit = read('art/eye_kit/duck/manifest.json').expressions;
for (const e of ['open','worried','sleepy']) for (const s of ['far','near'])
  assert.deepEqual(DIPPA_EYE_RADII[e][s], kit[e].eyes[s].gazeEnvelope.radiiPx, e + ' ' + s);

// 2. Parity with tools/native/dippa_attention.py make_frame (the frames Todd approved).
const {cases} = read('remotion-studio/scripts/fixtures/dippa-attention-parity.json');
let worst = 0;
for (const c of cases) {
  const got = lowerDippa({emotionState:c.emotion, gazeX:c.gaze[0], gazeY:c.gaze[1],
    lidL:c.lid / 20, lidR:c.lid / 20, browL:.25, browR:-.5}, false);
  assert.ok(!('gazeX' in got) && !('gazeY' in got));
  for (const [k, v] of Object.entries(c.expect)) {
    worst = Math.max(worst, Math.abs(got[k] - v));
    assert.ok(Math.abs(got[k] - v) <= 1e-6, `${k} ${JSON.stringify(c)} got ${got[k]}`);
  }
}
assert.equal(lowerDippa({emotionState:0, gazeX:.35, gazeY:0}, false).farPupilX, 3.325);  // approved viewer

// 3. flipX mirrors screen gaze once; giggle and legacy blink bypass attention.
const a = lowerDippa({emotionState:2, gazeX:.6, gazeY:-.3}, true), b = lowerDippa({emotionState:2, gazeX:-.6, gazeY:-.3}, false);
assert.deepEqual(a, b);
for (const emotionState of [1, 4]) {
  const x = lowerDippa({emotionState, gazeX:1, gazeY:1, lidL:1, lidR:.5, browL:1, browR:-1}, false);
  for (const k of ['farPupilX','farPupilY','nearPupilX','nearPupilY','lidL','lidR','browL','browR']) assert.equal(x[k], 0, k);
}

// 4. Manifest route. Legacy: no new data at all. Performance + mixer in probe mode: native data only.
const keys = x => [{sec:0, x, y:660, locomotion:'idle_stand'}];
const legacy = planScene({id:'legacy-attn', title:'t', durationSec:2, background:'', characters:{koala:keys(400), duck:keys(900)}}, 30, 12);
for (const s of legacy.actors.duck.samples) assert.ok(!('browDrop' in s.data) && !('farPupilX' in s.data));
const perf = {id:'attn', title:'t', durationSec:6, background:'', mixer:true, performanceVersion:1, seed:3,
  characters:{koala:keys(400), duck:keys(900)},
  performances:[{id:'d.viewer', actor:'duck', start:{atMs:500}, durationMs:2500, action:'hold_focus', target:{kind:'viewer'}},
    {id:'d.look', actor:'duck', start:{atMs:3500}, durationMs:2000, action:'hold_focus', target:{kind:'actor', id:'koala', anchor:'eyes'}}]};
const probe = planScene(perf, 30, 12, 'probe');
assert.deepEqual(checkManifest(probe), []);
const duck = probe.actors.duck.samples;
for (const s of duck) {
  assert.ok(!('gazeX' in s.data) && !('gazeY' in s.data), 'semantic gaze leaked at ' + s.ms);
  assert.equal(s.data.browDrop, BROW_DROP);
  for (const k of ['lidL','lidR']) assert.ok(Number.isInteger(s.data[k]) && s.data[k] >= 0 && s.data[k] <= 20);
  assert.ok('farPupilX' in s.data && 'nearPupilY' in s.data);
}
// Silent performance scenes rest on the approved frontal bill (7), never the legacy sideways one.
for (const s of duck) assert.equal(s.data.beakPhoneme, 7, 'legacy bill at ' + s.ms);
for (const file of ['dippa_attention_probe.json','dozlo_attention_probe.json']) {
  const e = read('remotion-studio/src/episodes/' + file), m = planScene(e.scenes[0], e.fps, e.steppedCharacterFps, 'probe');
  assert.ok(m.actors.duck.samples.every(s => s.data.beakPhoneme === 7), file);
}
for (const s of legacy.actors.duck.samples) assert.equal(s.data.beakPhoneme, 1);   // legacy unchanged
assert.throws(() => planScene({...perf, id:'attn-talk', dialogue:[{id:'l', speaker:'duck', startSec:1, endSec:2,
  rhubarb:{mouthCues:[{start:0, end:.5, value:'D'}]}}]}, 30, 12, 'probe'), /speech-curve-2/);
const viewer = duck.find(s => s.ms >= 2000);
assert.equal(viewer.data.farPupilX, 3.325);   // approved (+0.35, 0)
assert.equal(viewer.data.nearPupilX, 8.05);
const leftward = duck.find(s => s.ms >= 4800);
assert.ok(leftward.data.farPupilX < 0 && leftward.data.nearPupilX < 0, 'looks screen-left at Dozlo');
assert.ok(duck.some(s => s.data.lidL === 20), 'automatic blink reaches the closed arc');
// Dozlo goes through his own adapter: no semantic gaze reaches his rig, and he stays in the right view.
for (const s of probe.actors.koala.samples) assert.ok(!('gazeX' in s.data) && s.data.headYaw === 1);
// Verified after Todd approved the native probe (a33abda): production lowers the same attention data as
// probe. Probe also writes the newly wired head and lean (sections 4/5, not yet verified); production does not.
const prod = planScene(perf, 30, 12, 'production');
const WIRED_ONLY = ['bodyLean', 'headTilt', 'headYaw'];
const verifiedOnly = d => Object.fromEntries(Object.entries(d).filter(([k]) => !WIRED_ONLY.includes(k)));
assert.deepEqual(prod.actors.duck.samples.map(s => s.data), probe.actors.duck.samples.map(s => verifiedOnly(s.data)));
assert.ok(probe.actors.duck.samples.every(s => WIRED_ONLY.every(k => k in s.data)));
console.log(`Dippa attention: ${cases.length} make_frame cases match (worst ${worst.toExponential(1)}), mirror, bypass, legacy and probe manifests passed`);
