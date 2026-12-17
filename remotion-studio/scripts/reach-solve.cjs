// Reach solve (ENG-IK closed loop). A hand's goal is where its grip socket must land; the plan
// aims the IK through the learned calibration (performance-engine/contract/reach-calibration.json).
// After a capture, every full-weight sample with a measured socket becomes an (IK target -> socket)
// pair; learning them and re-planning moves each target so the socket lands on its goal.
// capture.cjs repeats capture -> learn -> re-plan until every goal is within tolerance.
//
//   node scripts/reach-solve.cjs <episode.json> [capturesRoot]   learn from captures already on disk
const fs = require('node:fs');
const path = require('node:path');
const E = require('@wattle/performance-engine');

// REACH_CALIBRATION_FILE points tests at a scratch copy.
const CAL_FILE = process.env.REACH_CALIBRATION_FILE || path.resolve(__dirname, '../../performance-engine/contract/reach-calibration.json');
const readCal = () => JSON.parse(fs.readFileSync(CAL_FILE, 'utf8'));
const writeCal = cal => fs.writeFileSync(CAL_FILE, JSON.stringify(cal, null, 1) + '\n');

/** Merge every full-weight pair of one validated capture into cal (per rig revision). */
function learnFrom(scene, v, cal) {
  const postureAt = (actor, ms) => E.postureOf(scene.characters[actor]?.filter(k => k.sec * 1000 <= ms).at(-1)?.locomotion);
  const pairs = E.measuredPairs(v, postureAt);
  for (const [key, list] of Object.entries(pairs)) {
    const actor = key.split('.')[0];
    const rec = [...v.byPass.values()].find(r => r.actor === actor && r.calibration?.revision);
    cal = E.learn(cal, key, list, rec?.calibration?.revision);
  }
  return {cal, learned: Object.fromEntries(Object.entries(pairs).map(([k, l]) => [k, l.length]))};
}

/** Human-readable reach report lines for a validated capture. */
function describe(scene, v) {
  const r = E.reachReport(v);
  const lines = [`${scene.id}: ${r.checked} full-reach samples, worst ${r.worstPx.toFixed(1)} px`];
  for (const m of r.misses.slice(0, 8))
    lines.push(`  ${m.actor} ${m.side} at ${m.ms} ms: socket ${m.socket.map(x => x.toFixed(0))} vs goal ${m.goal.map(x => x.toFixed(0))} (${m.errorPx} px)`);
  if (r.misses.length > 8) lines.push(`  ... ${r.misses.length - 8} more`);
  return {report: r, text: lines.join('\n')};
}

function loadCapture(dir, scene, script, mode) {
  const results = path.join(dir, 'results');
  const records = fs.readdirSync(results).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(results, f), 'utf8')));
  let m;
  const saved = path.join(dir, 'manifest.json');
  if (fs.existsSync(saved)) m = JSON.parse(fs.readFileSync(saved, 'utf8'));
  else {
    // Older captures have no saved manifest: re-plan without calibration (the plan they were made from).
    const {planScene} = require('../.rig/lib/rig');
    const empty = {...readCal(), rigs: {}};
    m = planScene(scene, script.fps, script.steppedCharacterFps ?? 12, mode, empty);
  }
  const {results: v, errors} = E.validateResults(m, records);
  if (!v) throw Error(dir + ': ' + errors.join('; '));
  return v;
}

if (require.main === module) {
  const script = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const root = process.argv[3] ?? 'public/captures';
  const mode = (process.argv.find(a => a.startsWith('--mode=')) ?? '--mode=probe').slice(7);
  let cal = readCal();
  for (const scene of script.scenes) {
    const dir = path.join(root, scene.id);
    if (!fs.existsSync(path.join(dir, 'results'))) continue;
    const v = loadCapture(dir, scene, script, mode);
    const out = learnFrom(scene, v, cal);
    cal = out.cal;
    console.log(scene.id, 'learned', JSON.stringify(out.learned));
  }
  writeCal(cal);
}
module.exports = {learnFrom, describe, readCal, writeCal, CAL_FILE};
