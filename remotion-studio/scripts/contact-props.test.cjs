// Brief 6 tests: P3 pickup jump (<= 6 px/frame on hands-round2), P5 handoff snap (<= 6 px/frame),
// and P7 DrawnLine boardRect clipping + > 5% outside plan-check failure.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {heldProp} = require('../.rig/lib/held-props');
const {clipPolylineToRect, outsideBoardFraction, checkDrawLineBounds} = require('../.rig/lib/drawn-line');
const {validateResults, passRecord, logicalOwnership, planIdOf} = require('@wattle/performance-engine');

const at = (sp, g) => {
  const dx = (g[0] - sp.anchor[0]) * sp.scaleX, dy = (g[1] - sp.anchor[1]) * sp.scaleY;
  return [sp.x + dx * Math.cos(sp.rotation) - dy * Math.sin(sp.rotation), sp.y + dx * Math.sin(sp.rotation) + dy * Math.cos(sp.rotation)];
};

// Load Astra's Dec 17 hands-round2 native capture fixture.
const round2Dir = path.join(__dirname, 'fixtures/hands-round2');
const round2Ep = require(path.join(round2Dir, 'probe-round2.json'));
const round2Scene = round2Ep.scenes[1];
const round2Prop = round2Scene.props[0];
const round2Manifest = JSON.parse(fs.readFileSync(path.join(round2Dir, 'hands_give/manifest.json'), 'utf8'));
const round2Recs = fs.readdirSync(path.join(round2Dir, 'hands_give/results'))
  .map(f => JSON.parse(fs.readFileSync(path.join(round2Dir, 'hands_give/results', f), 'utf8')));

{ // P3 pickup jump: ownership switch from world rest point to Dippa's measured socket on hands-round2
  // must blend over the contact window with max frame-to-frame move <= 6 px (even with a 50 px gap).
  const mPickup = structuredClone(round2Manifest);
  mPickup.propOwners = {feather: null};
  const pickupMs = 1400;
  // Measure where Dippa's socket actually sits at pickupMs on hands-round2, then place the rest point 48 px away.
  const {results: baseV, errors: baseErr} = validateResults(round2Manifest, round2Recs);
  assert.ok(baseV, (baseErr ?? []).join('\n'));
  const pf = Math.ceil(pickupMs * round2Ep.fps / 1000);
  const rawAtPickup = heldProp(baseV, round2Scene, round2Prop, round2Prop.size, pf, round2Ep.fps, 0.95);
  const rawCenter = at(rawAtPickup, [round2Prop.size[0] / 2, round2Prop.size[1] / 2]);
  const restX = rawCenter[0] + 48, restY = rawCenter[1] + 12;
  mPickup.handoffs[0].support = {pickup: {ms: pickupMs, x: restX, y: restY, rotation: 0}};
  mPickup.planId = planIdOf(mPickup);
  // Reuse the exact native measured sockets from hands-round2 with updated pickup ownership.
  const byPass = new Map(round2Recs.map(r => [r.pass, r]));
  const recsPickup = [];
  for (const pass of mPickup.passes) {
    const src = byPass.get(pass.id);
    const deps = pass.dependsOn.map(d => recsPickup.find(r => r.pass === d));
    recsPickup.push(passRecord(mPickup, pass, s => ({
      ownership: logicalOwnership(mPickup, pass.actor, s.ms),
      sockets: src.samples[s.id].sockets,
    }), deps, {calibration: src.calibration}));
  }
  const {results: vPickup, errors} = validateResults(mPickup, recsPickup);
  assert.ok(vPickup, (errors ?? []).join('\n'));

  let prev, worstPickup = 0;
  const startF = pf - 2, endF = Math.ceil((pickupMs + 700) * round2Ep.fps / 1000);
  for (let f = startF; f <= endF; f++) {
    const sp = heldProp(vPickup, round2Scene, round2Prop, round2Prop.size, f, round2Ep.fps, 0.95);
    const pt = sp ? at(sp, [round2Prop.size[0] / 2, round2Prop.size[1] / 2]) : [restX, restY];
    if (prev) worstPickup = Math.max(worstPickup, Math.hypot(pt[0] - prev[0], pt[1] - prev[1]));
    prev = pt;
  }
  assert.ok(worstPickup <= 6, `P3 pickup max frame-to-frame move was ${worstPickup.toFixed(2)} px (must be <= 6 px)`);
}

{ // P5 handoff snap: across the full handoff on hands-round2, no frame moves > 6 px between hands.
  const {results: v, errors} = validateResults(round2Manifest, round2Recs);
  assert.ok(v, (errors ?? []).join('\n'));
  const h = round2Manifest.handoffs[0];
  let prev, worstHandoff = 0;
  const from = Math.floor(h.contactMs * round2Ep.fps / 1000) - 3;
  const to = Math.ceil(h.transferMs * round2Ep.fps / 1000) + 6;
  for (let f = from; f <= to; f++) {
    const sp = heldProp(v, round2Scene, round2Prop, round2Prop.size, f, round2Ep.fps, 0.95);
    const pt = at(sp, [round2Prop.size[0] / 2, round2Prop.size[1] / 2]);
    if (prev) worstHandoff = Math.max(worstHandoff, Math.hypot(pt[0] - prev[0], pt[1] - prev[1]));
    prev = pt;
  }
  assert.ok(worstHandoff <= 6, `P5 handoff max frame-to-frame move was ${worstHandoff.toFixed(2)} px (must be <= 6 px)`);
}

{ // P7 DrawnLine clipping and plan-check (> 5% outside boardRect fails).
  const rect = {x: 565, y: 455, width: 190, height: 120};
  const stroke = [
    {frame: 0, x: 500, y: 500},
    {frame: 1, x: 600, y: 500},
    {frame: 2, x: 700, y: 500},
    {frame: 3, x: 800, y: 500},
  ];
  const runs = clipPolylineToRect(stroke, rect);
  assert.equal(runs.length, 1);
  assert.equal(runs[0][0].x, 565);
  assert.equal(runs[0].at(-1).x, 755);
  for (const r of runs) for (const p of r) {
    assert.ok(p.x >= rect.x && p.x <= rect.x + rect.width && p.y >= rect.y && p.y <= rect.y + rect.height);
  }
  // Total length 300 px; inside length 190 px -> outside fraction = 110/300 = 36.7% > 5%.
  const frac = outsideBoardFraction(stroke, rect);
  assert.ok(Math.abs(frac - 110 / 300) < 1e-6, `outside fraction ${frac}`);

  // eng_test.json passes checkDrawLineBounds and plan-check.cjs.
  const engTest = require('../src/episodes/eng_test.json');
  const ok = checkDrawLineBounds(engTest.scenes[0]);
  assert.equal(ok.ok, true, ok.message);
  assert.equal(ok.outsideFraction, 0);

  // A stroke that wanders > 5% outside boardRect fails both checkDrawLineBounds and plan-check.cjs.
  const badEp = structuredClone(engTest);
  badEp.scenes[0].drawLine.boardRect = {x: 565, y: 455, width: 60, height: 120}; // stroke reaches x=686, well past x=625
  const badCheck = checkDrawLineBounds(badEp.scenes[0]);
  assert.equal(badCheck.ok, false, 'expected checkDrawLineBounds to fail when > 5% is outside');
  assert.ok(badCheck.outsideFraction > 0.05);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'p7-'));
  try {
    const badFile = path.join(tmp, 'bad_draw.json');
    fs.writeFileSync(badFile, JSON.stringify(badEp));
    let failed = false;
    try {
      execFileSync(process.execPath, [path.join(__dirname, 'eng-test/plan-check.cjs'), badFile], {stdio: 'pipe'});
    } catch (e) {
      failed = true;
      assert.match(String(e.stdout) + String(e.stderr), /P7_DRAW_BOUNDS/);
    }
    assert.ok(failed, 'plan-check.cjs must exit non-zero when > 5% of stroke is outside boardRect');
  } finally {
    fs.rmSync(tmp, {recursive: true, force: true});
  }
}

console.log('Contact & props (P3/P5/P7): pickup <= 6 px/frame, handoff <= 6 px/frame, DrawnLine boardRect clip and > 5% plan-check failure passed');
