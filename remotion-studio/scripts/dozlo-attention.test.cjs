// PIPE-BIND for Dozlo's production attention (PR #31): adapter parity with Astra's
// pose(), mirroring, bypass, the drawn front/three-quarter swap and its closed-lid hold.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {planScene} = require('../.rig/lib/rig');
const {lowerDozlo} = require('../.rig/lib/dozlo-attention');
const {DOZLO_EYE_RADII} = require('../.rig/lib/dozlo-eyes');
const {checkManifest} = require('@wattle/performance-engine');
const root = path.resolve(__dirname, '../..');
const read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const at = {flipX:false, view:'three_quarter', swapLid:0};

const kit = read('art/eye_kit/koala/manifest.json').expressions;
for (const e of ['open','worried']) for (const s of ['far','near'])
  assert.deepEqual(DOZLO_EYE_RADII[e][s], kit[e].eyes[s].gazeEnvelope.radiiPx, e + ' ' + s);

// Parity with tools/native/dozlo_production.py pose() (the clips Todd reviewed in PR #31).
const {cases} = read('remotion-studio/scripts/fixtures/dozlo-attention-parity.json');
let worst = 0;
for (const c of cases) {
  const got = lowerDozlo({emotionState:c.emotion, gazeX:c.gaze[0], gazeY:c.gaze[1],
    lidL:c.lid / 20, lidR:c.lid / 20, browL:.25, browR:-.5}, at);
  for (const [k, v] of Object.entries(c.expect)) {
    worst = Math.max(worst, Math.abs(got[k] - v));
    assert.ok(Math.abs(got[k] - v) <= 1e-6, `${k} ${JSON.stringify(c)} got ${got[k]}`);
  }
  assert.equal(got.headYaw, 1);
}
const viewer = lowerDozlo({emotionState:0, gazeX:-.35, gazeY:0}, at);
assert.deepEqual([viewer.farPupilX, viewer.nearPupilX], [-2.625, -6.125]);   // controls.json viewer values
assert.deepEqual(lowerDozlo({emotionState:2, gazeX:.5, gazeY:.2}, {...at, flipX:true}),
  lowerDozlo({emotionState:2, gazeX:-.5, gazeY:.2}, at));
for (const emotionState of [1, 3]) {   // laugh and sleepy keep their swaps
  const x = lowerDozlo({emotionState, gazeX:1, gazeY:1, lidL:1, lidR:1, browL:1, browR:1}, {...at, swapLid:20});
  for (const k of ['farPupilX','nearPupilY','lidL','lidR','browL','browR']) assert.equal(x[k], 0, k);
}

// Drawn turn: front from 2 s, back to three-quarter at 4 s, through the planner at 12 Hz.
const scene = (koala, extra = {}) => ({id:'dozlo-turn', title:'t', durationSec:6, background:'', mixer:true,
  performanceVersion:1, seed:5, characters:{koala, duck:[{sec:0, x:1000, y:660, locomotion:'idle_stand'}]},
  performances:[{id:'k.viewer', actor:'koala', start:{atMs:300}, durationMs:5400, action:'hold_focus', target:{kind:'viewer'}}], ...extra});
const k = (sec, viewAngle, emotion) => ({sec, x:400, y:660, locomotion:'idle_stand', viewAngle, ...(emotion ? {emotion} : {})});
for (const hz of [12, 30]) {
  const m = planScene(scene([k(0,'three_quarter'), k(2,'front'), k(4,'three_quarter')]), 30, hz, 'probe');
  assert.deepEqual(checkManifest(m), []);
  const t = m.actors.koala;
  for (let f = 1; f < m.durationFrames; f++) {
    const a = t.samples[t.frames[f - 1]].data, b = t.samples[t.frames[f]].data;
    if ((a.headYaw < .5) !== (b.headYaw < .5))
      assert.ok(a.lidL === 20 && a.lidR === 20 && b.lidL === 20 && b.lidR === 20, `swap at frame ${f} (${hz} Hz) is not under closed lids`);
  }
  const yaws = t.frames.map(i => t.samples[i].data.headYaw);
  assert.equal(yaws[30], 1); assert.equal(yaws[90], 0); assert.equal(yaws[150], 1);
  const front = t.samples[t.frames[90]].data;
  assert.equal(front.lidL, 0); assert.deepEqual([front.farPupilX, front.nearPupilX], [-2.625, -6.125]);
  for (const s of t.samples) assert.ok(!('gazeX' in s.data));
}
assert.throws(() => planScene(scene([k(0,'three_quarter','sleepy'), k(2,'front','sleepy')]), 30, 12, 'probe'), /sleepy/);
assert.throws(() => planScene({id:'legacy-front', title:'t', durationSec:2, background:'',
  characters:{koala:[k(0,'front')], duck:[{sec:0, x:1000, y:660, locomotion:'idle_stand'}]}}, 30, 12), /performance route/);
{ // Verified (a33abda): production plans the drawn turn exactly like probe.
  const sc = scene([k(0,'three_quarter'), k(2,'front'), k(4,'three_quarter')]);
  // Probe also writes the newly wired lean and head pitch (not yet verified); production does not.
  const verifiedOnly = d => Object.fromEntries(Object.entries(d).filter(([k]) => !['bodyLean', 'headTilt'].includes(k)));
  assert.deepEqual(planScene(sc, 30, 12, 'production').actors.koala.samples.map(s => s.data),
    planScene(sc, 30, 12, 'probe').actors.koala.samples.map(s => verifiedOnly(s.data)));
}
console.log(`Dozlo attention: ${cases.length} pose() cases match (worst ${worst.toExponential(1)}), viewer, mirror, bypass and drawn swaps under closed lids at 12 and 30 Hz passed`);
