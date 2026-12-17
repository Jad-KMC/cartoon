// F5 breathing on the calm base, H7 gaze lock, H15 moving look targets (probe-only, wired not verified).
const assert = require('node:assert/strict');
const {planScene, mixerOptions} = require('../.rig/lib/rig');
const {evaluateWorldFx} = require('../.rig/lib/world/fx');
const {checkManifest, validate, mix} = require('@wattle/performance-engine');
const probe = require('../src/episodes/gaze_breath_probe.json');
const scene = id => probe.scenes.find(s => s.id === id);
const plan = id => planScene(scene(id), probe.fps, probe.steppedCharacterFps, 'probe');
const at = (m, a, ms) => m.actors[a].samples.filter(s => s.ms <= ms).at(-1).data;
const mixOf = (s, opts = {}) => mix(s, validate(s, {mode: 'probe'}).resolved, {mode: 'probe', ...mixerOptions(s), ...opts});
const miss = r => Math.hypot(r.shown.x - r.want.x, r.shown.y - r.want.y);

for (const s of probe.scenes) assert.deepEqual(checkManifest(plan(s.id)), [], s.id);

// The plain mixer is untouched: mixer:true still plans with no options, so every accepted probe stays byte for byte.
assert.equal(mixerOptions({mixer: true}), true);
assert.equal(mixerOptions({}), false);

// H7: same scene, gaze lock off vs on. Off, Dozlo's eyes show under half of the look (head turn is not lowered)
// and drop toward the viewer in the 500 ms gap; on, both stay within 0.05 gaze units the whole exchange.
const off = mixOf(scene('gaze_lock_off')), on = mixOf(scene('gaze_lock_on'));
assert.ok(miss(off.actors.koala.aimAt(3000)) > 0.15, 'v1 drifts');
assert.equal(off.actors.koala.aimAt(4000).want, undefined, 'v1 releases in the gap');
for (const a of ['koala', 'duck']) for (let ms = 1500; ms < 7600; ms += 20) {
  const r = on.actors[a].aimAt(ms);
  assert.ok(r.want && miss(r) <= 0.05, `${a} off target at ${ms} ms`);
}
assert.notDeepEqual(at(plan('gaze_lock_on'), 'koala', 3000), at(plan('gaze_lock_off'), 'koala', 3000));

// H15: the look follows the same position function that draws the butterfly.
const fly = scene('track_butterfly');
const o = mixerOptions(fly);
for (const ms of [500, 2000, 3000, 5000, 7000]) {
  const st = evaluateWorldFx(fly.worldFx[0], ms / 1000);
  assert.deepEqual(o.fxAt('fly', ms), {x: st.x, y: st.y});
}
const tracked = mixOf(fly);
assert.deepEqual(tracked.diagnostics.filter(d => d.code === 'W_GAZE_LOCK' || d.code === 'W_SATURATED'), []);
for (const a of ['koala', 'duck']) for (let ms = 1000; ms < 7800; ms += 20) assert.ok(miss(tracked.actors[a].aimAt(ms)) <= 0.05, `${a} lost the butterfly at ${ms}`);
const m = plan('track_butterfly');
const pupils = new Set(m.actors.koala.samples.map(s => s.data.nearPupilX));
assert.ok(pupils.size > 60, 'Dozlo\'s pupils keep moving with the butterfly');
assert.throws(() => planScene(fly, probe.fps, probe.steppedCharacterFps, 'production'), /probe-only/);

// F5: calm writes calmIdle 1 at rest and a slow breath; scenes without calm write neither.
const calm = plan('calm_breath');
for (const a of ['koala', 'duck']) {
  const b = calm.actors[a].samples.map(s => s.data.breath);
  assert.ok(calm.actors[a].samples.every(s => s.data.calmIdle === 1), a + ' calm idle');
  assert.ok(b.every(Number.isFinite) && Math.max(...b) - Math.min(...b) > 0.4, a + ' breathes');
  for (const s of plan('gaze_lock_on').actors[a].samples) for (const k of ['calmIdle', 'breath']) assert.ok(!(k in s.data), a + ' ' + k);
}
assert.equal(calm.acting.calm, true);
assert.throws(() => planScene(scene('calm_breath'), probe.fps, probe.steppedCharacterFps, 'production'), /probe-only/);

console.log('Gaze lock, moving look target and calm breath: partner exchange on target (v1 drift reproduced), butterfly tracked through flight, landing and circle, calm writes calmIdle and breath only when asked, production refuses');
