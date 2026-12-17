// Reach solve: aim() + learn() drive an IK rig whose grip socket sits off the IK target.
import test from 'node:test';
import assert from 'node:assert/strict';
import {REACH_CALIBRATION, ReachCalibration, aim, beyondReach, learn} from '../src/reach';

// A 2-bone arm (Dippa-like: shoulder 414,396, 62 + 60 px) whose socket is 14 px along and 26 px
// across the forearm from the wrist, so the offset turns with the arm (a plain offset never converges in one step).
function fakeRig(t: {x: number; y: number}) {
  const S = {x: 414, y: 396}, L1 = 62, L2 = 60;
  let dx = t.x - S.x, dy = t.y - S.y;
  const d = Math.min(Math.max(Math.hypot(dx, dy), 8), L1 + L2 - 1e-6);
  const a = Math.atan2(dy, dx);
  dx = d * Math.cos(a); dy = d * Math.sin(a);
  const k = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
  const e = {x: S.x + L1 * Math.cos(a + k), y: S.y + L1 * Math.sin(a + k)};
  const w = {x: S.x + dx, y: S.y + dy};
  const f = Math.atan2(w.y - e.y, w.x - e.x);
  return {x: w.x + 14 * Math.cos(f) - 26 * Math.sin(f), y: w.y + 14 * Math.sin(f) + 26 * Math.cos(f)};
}
const empty: ReachCalibration = {calibrationVersion: 1, rigs: {}, envelopes: {}};

test('capture -> learn -> re-aim puts the socket on every reachable goal within 3 px in at most 3 more captures', () => {
  // Goals: sockets the rig can make (from targets inside its reach), a whole reach's worth.
  const goals: Array<{x: number; y: number}> = [];
  for (let i = 0; i < 25; i++) {
    const ang = Math.PI * (0.55 + 0.6 * (i % 5) / 4), r = 60 + 45 * Math.floor(i / 5) / 4;
    goals.push(fakeRig({x: 414 + r * Math.cos(ang), y: 396 + r * Math.sin(ang)}));
  }
  let cal = empty;
  let worst = Infinity, rounds = 0;
  for (; rounds < 4; rounds++) {
    const aimed = goals.map(g => aim(cal, 'duck.R.standing', g).target);
    const measured = aimed.map(fakeRig);
    worst = Math.max(...measured.map((s, i) => Math.hypot(s.x - goals[i].x, s.y - goals[i].y)));
    if (worst <= 3) break;
    cal = learn(cal, 'duck.R.standing', aimed.map((t, i) => ({target: [t.x, t.y], socket: [measured[i].x, measured[i].y]})), 'rev');
  }
  assert.ok(worst <= 3, `worst ${worst.toFixed(2)} px after ${rounds} learn rounds`);
  assert.ok(rounds <= 3, `${rounds} learn rounds`);
});

test('a follow-through path (a stroke) converges along its whole length', () => {
  const path = Array.from({length: 30}, (_, i) => fakeRig({x: 330 + i * 2, y: 430 - i}));
  let cal = empty, worst = Infinity;
  for (let round = 0; round < 4 && worst > 3; round++) {
    const aimed = path.map(g => aim(cal, 'k', g).target);
    const got = aimed.map(fakeRig);
    worst = Math.max(...got.map((s, i) => Math.hypot(s.x - path[i].x, s.y - path[i].y)));
    cal = learn(cal, 'k', aimed.map((t, i) => ({target: [t.x, t.y], socket: [got[i].x, got[i].y]})));
  }
  assert.ok(worst <= 3, `worst ${worst.toFixed(2)} px`);
});

test('learn collapses a held reach to one pair and drops pairs from another rig revision', () => {
  let cal = learn(empty, 'k', [{target: [1, 1], socket: [10, 10]}, {target: [1.2, 1], socket: [12, 10]}], 'a');
  assert.deepEqual(cal.rigs.k.pairs, [{target: [1, 1], socket: [11, 10]}]);
  cal = learn(cal, 'k', [{target: [5, 5], socket: [6, 6]}], 'b');
  assert.deepEqual(cal.rigs.k.pairs.map(p => p.target), [[5, 5]]);
  assert.equal(cal.rigs.k.revision, 'b');
});

test('the committed calibration has the Dec 17 probe pairs and the arm envelopes', () => {
  for (const k of ['koala.R.standing', 'koala.R.seated', 'duck.R.standing']) assert.ok(REACH_CALIBRATION.rigs[k]?.pairs.length, k);
  // Dozlo's paw socket sits ~15 px right of and 5 px above his IK target: aiming corrects it.
  const t = aim(REACH_CALIBRATION, 'koala.R.standing', {x: 535, y: 421}).target;
  assert.ok(Math.hypot(t.x - 520, t.y - 426) < 2, JSON.stringify(t));
  assert.equal(beyondReach(REACH_CALIBRATION, 'koala.R.standing', {x: 418 + 100, y: 376}), 0);
  assert.ok(beyondReach(REACH_CALIBRATION, 'koala.R.standing', {x: 418 + 200, y: 376}) > 40);
});
