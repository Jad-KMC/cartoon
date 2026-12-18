// Plans the ENG-TEST scene on the performance route (probe mode: hands are wired, not verified) and prints every
// diagnostic, including out-of-reach goals, before anything renders. Exit 1 on any error.
// Usage (after npm run build:rig): node scripts/eng-test/plan-check.cjs [src/episodes/eng_test.json]
const path = require('node:path');
const {planScene} = require('../../.rig/lib/rig');
const {checkDrawLineBounds} = require('../../.rig/lib/drawn-line');
const {plan, format, isError, checkManifest} = require('@wattle/performance-engine');
const rig = require('../../.rig/lib/rig');
const file = path.resolve(process.argv[2] ?? path.join(__dirname, '../../src/episodes/eng_test.json'));
const script = require(file);
let bad = 0;
for (const scene of script.scenes) {
  let m;
  try { m = planScene(scene, script.fps, script.steppedCharacterFps ?? 12, 'probe'); }
  catch (e) { console.log('PLAN ERROR in ' + scene.id + ':\n' + e.message); bad++; continue; }
  const probs = checkManifest(m);
  if (probs.length) { console.log(probs.join('\n')); bad++; }
  // Warnings do not stop planScene; run the planner again to list them.
  const {diagnostics} = plan(scene, {fps: script.fps, hz: script.steppedCharacterFps ?? 12, adapters: rig.adapters, mode: 'probe', mixer: rig.mixerOptions(scene)});
  for (const d of diagnostics) console.log((isError(d) ? 'ERROR ' : 'warn  ') + format(d));
  if (diagnostics.some(isError)) bad++;
  const bounds = checkDrawLineBounds(scene);
  if (!bounds.ok) { console.log('ERROR P7_DRAW_BOUNDS ' + bounds.message); bad++; }
  console.log(scene.id + ': route ' + m.route + ', ' + m.durationFrames + ' frames, handoffs ' + m.handoffs.length + ', diagnostics ' + diagnostics.length);
}
process.exit(bad ? 1 : 0);
