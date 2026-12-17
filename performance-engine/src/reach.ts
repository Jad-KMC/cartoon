// Reach calibration (ENG-IK closed loop).
//
// A hand event's target is where the GRIP SOCKET (the point a prop is held by) must land, in
// rig-local artboard px. The rigs' IK moves a wrist/wing-tip target instead, and the socket sits
// off that target by an amount that changes across the reach (16 px on Dozlo's paw, 62 px on
// Dippa's wing in the Dec 17 probe). Every capture that measures sockets records
// (IK target -> measured socket) pairs at full reach weight; aim() fits the local mapping from the
// nearest pairs and inverts it, so the IK is driven to wherever puts the socket on the goal.
// Each capture adds pairs next to the goals it used, so the next plan lands closer (capture.cjs
// repeats until every goal is within tolerance, then saves the pairs for every later scene).
//
// Envelopes (shoulder + longest socket distance, from the rig RML) let the plan reject a goal no
// calibration can reach, with the distance to move, before anything is rendered.

import calibrationJson from '../contract/reach-calibration.json';
import type {Point} from './transform';
import type {ActorId} from './types';

export type Side = 'R' | 'L';
export type Posture = 'standing' | 'seated' | 'moving';
export interface ReachPair {target: [number, number]; socket: [number, number]}
export interface ReachEntry {revision?: string; pairs: ReachPair[]}
export interface ReachEnvelope {shoulder: [number, number]; /** Omitted where only the centre is known (no reach check). */ maxPx?: number; source: string}
export interface ReachCalibration {
  calibrationVersion: 1;
  /** Key actor.side.posture, e.g. koala.R.standing. */
  rigs: Record<string, ReachEntry>;
  envelopes: Record<string, ReachEnvelope>;
}
export interface ReachGoal {ms: number; side: Side; x: number; y: number; posture: Posture}

export const REACH_CALIBRATION = calibrationJson as unknown as ReachCalibration;
export const reachKey = (actor: ActorId, side: Side, posture: Posture) => `${actor}.${side}.${posture}`;
/** Most pairs kept per key (newest win). */
export const MAX_PAIRS = 600;
/** A full-weight goal is met when the measured socket is this close (rig-local px). */
export const REACH_TOLERANCE_PX = 3;

/** Posture from a locomotion name: seated and sitting down share the seated map; standing up is in motion. */
export function postureOf(locomotion: string | undefined): Posture {
  if (locomotion === 'seated' || locomotion === 'sit_down') return 'seated';
  if (locomotion === 'stand_up') return 'moving';
  return 'standing';
}

/**
 * The IK target that should put the socket on `goal`. Fits socket = A*target + b to the pairs
 * nearest the goal (weighted, with a ridge toward A = I so one pair means a plain offset and a
 * line of pairs only bends A along the line), then inverts it. No pairs: aim at the goal itself.
 */
export function aim(cal: ReachCalibration, key: string, goal: Point): {target: Point; calibrated: boolean; nearestPx: number} {
  const pairs = cal.rigs[key]?.pairs ?? [];
  if (!pairs.length) return {target: {...goal}, calibrated: false, nearestPx: Infinity};
  const c = cal.envelopes[key]?.shoulder;
  if (!c) return fitAndInvert(pairs, goal);
  // About the shoulder an arm's socket mostly turns and stretches with its target, so in
  // (arc length, radius) coordinates the map is close to a shift: fit and invert there.
  const R0 = 100, g0 = Math.atan2(goal.y - c[1], goal.x - c[0]);
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  const to = (x: number, y: number): [number, number] => [R0 * wrap(Math.atan2(y - c[1], x - c[0]) - g0), Math.hypot(x - c[0], y - c[1])];
  const polar = pairs.map(p => ({target: to(p.target[0], p.target[1]), socket: to(p.socket[0], p.socket[1])}));
  const [gu, gv] = to(goal.x, goal.y);
  const out = fitAndInvert(polar, {x: gu, y: gv});
  const a = g0 + out.target.x / R0, r = Math.max(0, out.target.y);
  const nearestPx = Math.min(...pairs.map(p => Math.hypot(p.socket[0] - goal.x, p.socket[1] - goal.y)));
  const round = (v: number) => Math.round(v * 1e3) / 1e3;
  return {target: {x: round(c[0] + r * Math.cos(a)), y: round(c[1] + r * Math.sin(a))}, calibrated: true, nearestPx};
}

function fitAndInvert(pairs: ReachPair[], goal: Point): {target: Point; calibrated: boolean; nearestPx: number} {
  const near = pairs.map(p => ({p, d: Math.hypot(p.socket[0] - goal.x, p.socket[1] - goal.y)}))
    .sort((a, b) => a.d - b.d).slice(0, 8);
  const scale = Math.max(8, near[0].d);
  const ws = near.map(n => 1 / (1 + (n.d / scale) ** 2) ** 2);
  const W = ws.reduce((a, b) => a + b, 0);
  const mean = (f: (p: ReachPair) => number) => near.reduce((s, n, i) => s + ws[i] * f(n.p), 0) / W;
  const tx = mean(p => p.target[0]), ty = mean(p => p.target[1]);
  const sx = mean(p => p.socket[0]), sy = mean(p => p.socket[1]);
  // Weighted covariances, plus lambda*I on both so A -> I where the pairs do not spread.
  const lam = W * 6 ** 2;
  let Ttxx = lam, Ttxy = 0, Ttyy = lam, Sxx = lam, Sxy = 0, Syx = 0, Syy = lam;
  near.forEach((n, i) => {
    const a = n.p.target[0] - tx, b = n.p.target[1] - ty, c = n.p.socket[0] - sx, d = n.p.socket[1] - sy, w = ws[i];
    Ttxx += w * a * a; Ttxy += w * a * b; Ttyy += w * b * b;
    Sxx += w * c * a; Sxy += w * c * b; Syx += w * d * a; Syy += w * d * b;
  });
  // A = S * T^-1 (S rows: socket, cols: target).
  const det = Ttxx * Ttyy - Ttxy * Ttxy;
  const i11 = Ttyy / det, i12 = -Ttxy / det, i22 = Ttxx / det;
  const A = [[Sxx * i11 + Sxy * i12, Sxx * i12 + Sxy * i22], [Syx * i11 + Syy * i12, Syx * i12 + Syy * i22]];
  const dA = A[0][0] * A[1][1] - A[0][1] * A[1][0];
  // Step from the nearest measured pair (exact there), using the fitted slope.
  const base = near[0].p;
  const ex = goal.x - base.socket[0], ey = goal.y - base.socket[1];
  let dx: number, dy: number;
  if (Math.abs(dA) < 0.15) { dx = ex; dy = ey; } // Saturated or folded: step like a plain offset.
  else { dx = (A[1][1] * ex - A[0][1] * ey) / dA; dy = (-A[1][0] * ex + A[0][0] * ey) / dA; }
  // Never jump far past what has been measured: the next capture extends the map.
  const step = Math.hypot(dx, dy), cap = Math.max(40, 2 * Math.hypot(ex, ey));
  if (step > cap) { dx *= cap / step; dy *= cap / step; }
  const r = (v: number) => Math.round(v * 1e3) / 1e3;
  return {target: {x: r(base.target[0] + dx), y: r(base.target[1] + dy)}, calibrated: true, nearestPx: near[0].d};
}

/** Distance past the envelope (px, rig-local); 0 when inside or when the key has no envelope. */
export function beyondReach(cal: ReachCalibration, key: string, goal: Point): number {
  const e = cal.envelopes[key];
  if (!e?.maxPx) return 0;
  return Math.max(0, Math.hypot(goal.x - e.shoulder[0], goal.y - e.shoulder[1]) - e.maxPx);
}

/** A copy of the calibration with new pairs merged in (a pair within 0.5 px of a new target is replaced). */
export function learn(cal: ReachCalibration, key: string, pairs: ReachPair[], revision?: string): ReachCalibration {
  const old = cal.rigs[key];
  const keep = old && (!revision || !old.revision || old.revision === revision) ? old.pairs : [];
  const round = (p: ReachPair): ReachPair => ({target: [+p.target[0].toFixed(2), +p.target[1].toFixed(2)], socket: [+p.socket[0].toFixed(2), +p.socket[1].toFixed(2)]});
  // Repeated samples at one target (a held reach) collapse to their mean socket.
  const groups: Array<{t: [number, number]; s: Array<[number, number]>}> = [];
  for (const p of pairs) {
    const g = groups.find(x => Math.hypot(x.t[0] - p.target[0], x.t[1] - p.target[1]) < 0.5);
    if (g) g.s.push(p.socket); else groups.push({t: p.target, s: [p.socket]});
  }
  const fresh = groups.map(g => round({target: g.t, socket: [g.s.reduce((a, b) => a + b[0], 0) / g.s.length, g.s.reduce((a, b) => a + b[1], 0) / g.s.length]}));
  const merged = [...keep.filter(o => !fresh.some(n => Math.hypot(n.target[0] - o.target[0], n.target[1] - o.target[1]) < 0.5)), ...fresh].slice(-MAX_PAIRS);
  return {...cal, rigs: {...cal.rigs, [key]: {...(revision ?? old?.revision ? {revision: revision ?? old?.revision} : {}), pairs: merged}}};
}

/**
 * (IK target -> measured socket) pairs from validated results: every sample with full reach
 * weight on a side and a measured socket for it. postureAt names the calibration map per sample.
 */
export function measuredPairs(v: import('./results').ValidatedResults, postureAt: (actor: ActorId, ms: number) => Posture): Record<string, ReachPair[]> {
  const out: Record<string, ReachPair[]> = {};
  for (const [, r] of v.byPass) {
    const samples = v.manifest.actors[r.actor]?.samples ?? [];
    for (const s of samples) {
      const res = r.samples[s.id];
      if (!res?.sockets) continue;
      for (const side of ['R', 'L'] as const) {
        const sock = res.sockets[('grip' + side) as 'gripR' | 'gripL'];
        if (!sock || !((s.data['reach' + side + 'Weight'] ?? 0) >= 0.999)) continue;
        const posture = postureAt(r.actor, s.ms);
        if (posture === 'moving') continue;
        (out[reachKey(r.actor, side, posture)] ??= []).push({target: [s.data['reach' + side + 'X'], s.data['reach' + side + 'Y']], socket: [sock.x, sock.y]});
      }
    }
  }
  return out;
}

export interface ReachMiss {actor: ActorId; side: Side; ms: number; goal: [number, number]; socket: [number, number]; errorPx: number}

/** Every full-weight goal in the plan against the measured socket at the same sample. */
export function reachReport(v: import('./results').ValidatedResults): {misses: ReachMiss[]; worstPx: number; checked: number} {
  const m = v.manifest;
  const misses: ReachMiss[] = [];
  let worstPx = 0, checked = 0;
  for (const [actor, goals] of Object.entries(m.reachGoals ?? {}) as Array<[ActorId, ReachGoal[]]>) {
    const samples = m.actors[actor]?.samples ?? [];
    for (const g of goals) {
      const s = samples.find(x => x.ms === g.ms);
      const sock = s && v.byPass.get(s.pass)?.samples[s.id]?.sockets?.[('grip' + g.side) as 'gripR' | 'gripL'];
      if (!sock) continue;
      checked++;
      const errorPx = Math.hypot(sock.x - g.x, sock.y - g.y);
      worstPx = Math.max(worstPx, errorPx);
      if (errorPx > REACH_TOLERANCE_PX) misses.push({actor, side: g.side, ms: g.ms, goal: [g.x, g.y], socket: [sock.x, sock.y], errorPx: Math.round(errorPx * 10) / 10});
    }
  }
  return {misses, worstPx, checked};
}
