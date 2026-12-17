#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');

const STUDIO_ROOT = path.resolve(__dirname, '../..');
const {
  driftingLeafAt,
  butterflyAt,
  rippleAt,
  dropAt,
  evaluateWorldFx,
} = require(path.join(STUDIO_ROOT, '.world-fx', 'index.js'));

function approx(a, b, eps = 1e-6) {
  assert.ok(Math.abs(a - b) <= eps, `expected ${a} ≈ ${b} (eps ${eps})`);
}

// 1. driftingLeaf: determinism + exact end point + sway variation by seed
{
  const leaf = {
    id: 'leaf1',
    kind: 'driftingLeaf',
    seed: 12345,
    startSec: 0.5,
    endSec: 3.5,
    start: [400, 120],
    end: [980, 740],
    endRotation: -15,
  };

  // Determinism: identical calls return bit-identical values
  const a1 = driftingLeafAt(leaf, 1.7);
  const a2 = driftingLeafAt(leaf, 1.7);
  assert.deepEqual(a1, a2);
  assert.equal(a1.visible, true);
  assert.equal(a1.settled, false);

  // Different seed produces different mid-flight position
  const other = driftingLeafAt({ ...leaf, seed: 99999 }, 1.7);
  assert.notEqual(a1.x, other.x);

  // Before start -> hidden
  const pre = driftingLeafAt(leaf, 0.1);
  assert.equal(pre.visible, false);

  // Exact end point at endSec and afterwards
  const atEnd = driftingLeafAt(leaf, 3.5);
  assert.equal(atEnd.x, 980);
  assert.equal(atEnd.y, 740);
  assert.equal(atEnd.rotation, -15);
  assert.equal(atEnd.settled, true);
  assert.equal(atEnd.visible, true);

  const afterEnd = driftingLeafAt(leaf, 5.0);
  assert.equal(afterEnd.x, 980);
  assert.equal(afterEnd.y, 740);
  assert.equal(afterEnd.settled, true);
}

// 2. butterfly: determinism, landing hold, circular orbit, ~6 Hz flapping
{
  const bf = {
    id: 'bf1',
    kind: 'butterfly',
    seed: 'glade-butterfly',
    wingHz: 6,
    waypoints: [
      { sec: 0, x: 300, y: 400 },
      { sec: 1, x: 700, y: 500, hold: true },
      { sec: 2, x: 700, y: 500 },
      { sec: 2.5, x: 1000, y: 500, orbit: { cx: 1100, cy: 500, radius: 100, turns: 1 } },
      { sec: 3.5, x: 1000, y: 500 },
    ],
  };

  // Determinism
  assert.deepEqual(butterflyAt(bf, 0.45), butterflyAt(bf, 0.45));

  // Landing hold stays fixed at [700, 500]
  const h1 = butterflyAt(bf, 1.1);
  const h2 = butterflyAt(bf, 1.9);
  assert.equal(h1.landed, true);
  assert.equal(h2.landed, true);
  assert.equal(h1.x, 700);
  assert.equal(h1.y, 500);
  assert.equal(h2.x, 700);
  assert.equal(h2.y, 500);

  // Circular orbit stays at radius=100 around (1100, 500)
  for (const t of [2.5, 2.75, 3.0, 3.25, 3.49]) {
    const s = butterflyAt(bf, t);
    const dist = Math.hypot(s.x - 1100, s.y - 500);
    approx(dist, 100, 1e-4);
  }

  // Wing cycle oscillates at ~6 Hz while flying
  let minW = 1;
  let maxW = 0;
  for (let i = 0; i < 30; i++) {
    const w = butterflyAt(bf, 0.2 + i * (1 / 60)).wingOpen;
    minW = Math.min(minW, w);
    maxW = Math.max(maxW, w);
  }
  assert.ok(maxW - minW > 0.7, `expected strong 6Hz wing flap range, got ${minW}..${maxW}`);
}

// 3. ripple: determinism, monotonic expansion, fades out cleanly
{
  const rip = {
    id: 'rip1',
    kind: 'ripple',
    seed: 77,
    startSec: 1.0,
    durationSec: 1.5,
    x: 800,
    y: 650,
    maxRadius: 120,
    ringCount: 2,
  };
  assert.deepEqual(rippleAt(rip, 1.5), rippleAt(rip, 1.5));
  assert.equal(rippleAt(rip, 0.9).visible, false);
  const early = rippleAt(rip, 1.2);
  const mid = rippleAt(rip, 1.8);
  const done = rippleAt(rip, 2.5);
  assert.equal(early.visible, true);
  assert.equal(mid.visible, true);
  assert.ok(mid.rings[0].radiusX > early.rings[0].radiusX, 'ripple radius must expand');
  assert.equal(done.visible, false);
  assert.equal(done.opacity, 0);
}

// 4. drop: determinism, gravity fall to exact end point, splash burst, then done
{
  const dr = {
    id: 'drop1',
    kind: 'drop',
    seed: 555,
    startSec: 0.5,
    fallDurationSec: 0.5,
    splashDurationSec: 0.4,
    start: [600, 300],
    end: [600, 700],
  };
  assert.deepEqual(dropAt(dr, 1.15), dropAt(dr, 1.15));
  assert.equal(dropAt(dr, 0.2).phase, 'before');

  const q1 = dropAt(dr, 0.75); // t = 0.5 -> y = 300 + 400 * 0.25 = 400
  assert.equal(q1.phase, 'falling');
  approx(q1.x, 600);
  approx(q1.y, 400);

  const spl = dropAt(dr, 1.05);
  assert.equal(spl.phase, 'splash');
  assert.equal(spl.x, 600);
  assert.equal(spl.y, 700);
  assert.ok(spl.droplets.length >= 3);

  const end = dropAt(dr, 1.5);
  assert.equal(end.phase, 'done');
  assert.equal(end.visible, false);
}

// 5. evaluateWorldFx dispatcher works across all 4 effect kinds
{
  const items = [
    { id: 'l', kind: 'driftingLeaf', seed: 1, startSec: 0, endSec: 2, start: [0, 0], end: [100, 100] },
    { id: 'b', kind: 'butterfly', seed: 2, waypoints: [{ sec: 0, x: 10, y: 10 }, { sec: 2, x: 50, y: 50 }] },
    { id: 'r', kind: 'ripple', seed: 3, startSec: 0, durationSec: 2, x: 50, y: 50 },
    { id: 'd', kind: 'drop', seed: 4, startSec: 0, start: [50, 0], end: [50, 100] },
  ];
  for (const item of items) {
    const st = evaluateWorldFx(item, 0.5);
    assert.ok(Number.isFinite(st.x) && Number.isFinite(st.y));
  }
}

console.log('fx.test.cjs: determinism, endpoints, orbit, hold, ripple, drop and dispatcher tests passed.');
