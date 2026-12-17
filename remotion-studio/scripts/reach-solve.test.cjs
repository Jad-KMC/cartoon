// Reach solve loop (capture.cjs solveScene) with a stand-in rig whose grip socket sits off the IK
// target by an offset that turns with the arm, starting from an empty calibration.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reach-'));
const calFile = path.join(tmp, 'reach-calibration.json');
const committed = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../performance-engine/contract/reach-calibration.json'), 'utf8'));
fs.writeFileSync(calFile, JSON.stringify({...committed, rigs: {}}));
process.env.REACH_CALIBRATION_FILE = calFile;
const cwd = process.cwd();
process.chdir(tmp); // reach-report.json goes under tmp/public/captures
const {solveScene} = require('./capture.cjs');
const {passRecord, logicalOwnership} = require('@wattle/performance-engine');
const ep = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/episodes/hands_posture_probe.json'), 'utf8'));

const SHOULDER = {koala: [418, 376], duck: [414, 396]};
const OFFSET = {koala: [15, -5], duck: [17, 60]};
// Socket = IK target + offset turned by how far the arm points from straight down; reach capped.
function rig(actor, t, cap = Infinity) {
  const [sx, sy] = SHOULDER[actor];
  let dx = t[0] - sx, dy = t[1] - sy;
  const d = Math.hypot(dx, dy);
  if (d > cap) { dx *= cap / d; dy *= cap / d; }
  const a = Math.atan2(dy, dx) - Math.PI / 2, [ox, oy] = OFFSET[actor];
  return {x: sx + dx + ox * Math.cos(a) - oy * Math.sin(a), y: sy + dy + ox * Math.sin(a) + oy * Math.cos(a), rotation: a};
}
let rounds = 0;
const fake = cap => (scene, m) => {
  rounds++;
  const records = [];
  for (const pass of m.passes) {
    const measure = s => {
      const side = k => (s.data['reach' + k + 'Weight'] ?? 0) > 0.999
        ? rig(pass.actor, [s.data['reach' + k + 'X'], s.data['reach' + k + 'Y']], cap)
        : {x: k === 'R' ? 450 : 270, y: 520, rotation: 1.4};
      return {ownership: logicalOwnership(m, pass.actor, s.ms), sockets: {gripR: side('R'), gripL: side('L')}};
    };
    records.push(passRecord(m, pass, measure, pass.dependsOn.map(d => records.find(r => r.pass === d)), {calibration: {revision: 'stand-in', method: 'test'}}));
  }
  return records;
};
const quiet = fn => { const log = console.log, warn = console.warn; const out = []; console.log = console.warn = (...a) => out.push(a.join(' ')); try { fn(); } finally { console.log = log; console.warn = warn; } return out; };
try {
  const give = ep.scenes.find(s => s.id === 'hands_give');
  quiet(() => solveScene(ep, give, 'probe', ep.steppedCharacterFps, null, true, fake()));
  const report = JSON.parse(fs.readFileSync(path.join(tmp, 'public/captures/hands_give/reach-report.json'), 'utf8'));
  assert.equal(report.misses.length, 0, JSON.stringify(report.misses.slice(0, 3)));
  assert.ok(report.round <= 4 && rounds === report.round, `converged in ${report.round} captures`);
  const cal = JSON.parse(fs.readFileSync(calFile, 'utf8'));
  assert.ok(cal.rigs['duck.R.standing'].pairs.length && cal.rigs['koala.R.standing'].pairs.length, 'what it learned is saved');
  const first = report.round;
  // The next capture of the same scene starts from the saved calibration and needs one capture.
  rounds = 0;
  quiet(() => solveScene(ep, give, 'probe', ep.steppedCharacterFps, null, true, fake()));
  assert.equal(rounds, 1, 'already calibrated');

  // A seated stroke past the arm's real reach stops improving and says so (probe keeps the capture).
  const draw = ep.scenes.find(s => s.id === 'hands_seated_draw');
  rounds = 0;
  const out = quiet(() => solveScene(ep, draw, 'probe', ep.steppedCharacterFps, null, true, fake(120)));
  assert.ok(out.some(l => /stopped improving/.test(l)), out.join('\n'));
  console.log(`Reach solve: the feather handoff converged from an empty calibration in ${first} captures, the next plan needed 1, and an out-of-reach stroke is reported`);
} finally {
  process.chdir(cwd);
  fs.rmSync(tmp, {recursive: true, force: true});
}
