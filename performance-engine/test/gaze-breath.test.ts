// F5 breathing drive, H7 gaze lock, H15 moving look targets (probe-only until Astra's native check and Todd's approval).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validate} from '../src/schema';
import {GAZE_LOCK_TOLERANCE, MixerOptions, mix, pathAt} from '../src/mixer';
import {PERSONAS} from '../src/persona';
import type {Point} from '../src/transform';
import type {PerformanceScene} from '../src/types';

const resolve = (s: PerformanceScene, mode: 'plan' | 'probe' | 'production' = 'probe') => {
  const v = validate(s, {mode});
  assert.ok(v.resolved, JSON.stringify(v.diagnostics));
  return v.resolved!;
};
const run = (s: PerformanceScene, opts: MixerOptions = {}) => mix(s, resolve(s, opts.mode ?? 'probe'), {mode: 'probe', variation: 0, ...opts});

/** ENG-TEST staging: Dozlo seated at x486 facing right, Dippa at x810 facing left (324 px apart at scale 0.8). */
function exchange(extra: Partial<PerformanceScene> = {}): PerformanceScene {
  return {
    id: 'exchange', durationSec: 12,
    characters: {
      koala: [{sec: 0, x: 486, y: 640, scale: 0.8, locomotion: 'seated'}],
      duck: [{sec: 0, x: 810, y: 650, scale: 0.8, locomotion: 'idle_stand'}],
    },
    performanceVersion: 1, seed: 7,
    performances: [
      {id: 'k.a', actor: 'koala', start: {atMs: 1000}, durationMs: 4000, action: 'hold_focus', intensity: 0.6, target: {kind: 'actor', id: 'duck', anchor: 'eyes'}},
      // 500 ms gap, then the same partner again (ENG-TEST k.up -> k.dippa).
      {id: 'k.b', actor: 'koala', start: {atMs: 5500}, durationMs: 5000, action: 'hold_focus', intensity: 0.6, target: {kind: 'actor', id: 'duck', anchor: 'eyes'}},
      {id: 'd.a', actor: 'duck', start: {atMs: 1000}, durationMs: 9500, action: 'look_at', intensity: 0.7, target: {kind: 'actor', id: 'koala', anchor: 'eyes'}},
    ],
    ...extra,
  };
}

const err = (r: {shown: Point; want?: Point}) => Math.hypot(r.shown.x - r.want!.x, r.shown.y - r.want!.y);

test('H7: without gaze lock Dozlo shows only part of the look (his head turn is not lowered): the ENG-TEST drift', () => {
  const c = run(exchange()).actors.koala!;
  assert.ok(c.skipped.includes('headTurn'));
  const r = c.aimAt(3000);
  assert.ok(err(r) > 0.15, `error ${err(r)}`);
  assert.ok(Math.abs(r.shown.x) < 0.6 * Math.abs(r.want!.x), 'eyes undershoot toward the viewer');
});

test('H7: with gaze lock both characters stay on each other for the whole exchange', () => {
  const m = run(exchange(), {gazeLock: true});
  assert.deepEqual(m.diagnostics.filter(d => d.code === 'W_GAZE_LOCK'), []);
  for (const a of ['koala', 'duck'] as const) {
    const c = m.actors[a]!;
    for (let ms = 1800; ms < 10500; ms += 10) {
      const r = c.aimAt(ms);
      assert.ok(r.want, `${a} at ${ms}: no active look (the 500 ms gap must be bridged)`);
      assert.ok(err(r) <= GAZE_LOCK_TOLERANCE, `${a} at ${ms}: off target by ${err(r).toFixed(3)}`);
    }
  }
  assert.equal(m.acting.gazeLock, true);
});

test('H7: Dippa\'s head only shows turns toward camera, so her eyes carry the rest', () => {
  const c = run(exchange(), {gazeLock: true}).actors.duck!;
  const v = c.valueAt(5000), r = c.aimAt(5000);
  assert.ok(v.headTurn < 0, 'she turns toward Dozlo (screen left)');
  assert.ok(Math.abs(v.gazeX - r.want!.x) < 1e-6, 'eyes take the whole look while the head turn is outside aimRange');
});

test('H7: an unreachable target is reported, not silently missed', () => {
  const s = exchange({performances: [
    {id: 'k.far', actor: 'koala', start: {atMs: 1000}, durationMs: 3000, action: 'hold_focus', target: {kind: 'point', x: 1900, y: 100}},
  ]});
  const d = run(s, {gazeLock: true}).diagnostics.filter(x => x.code === 'W_GAZE_LOCK');
  assert.equal(d.length, 1);
  assert.equal(d[0].event, 'k.far');
});

test('gaze lock and calm are probe-only', () => {
  const s = exchange({performances: []});
  for (const o of [{gazeLock: true}, {calm: true}]) {
    const m = mix(s, resolve(s, 'production'), {mode: 'production', ...o});
    assert.ok(m.diagnostics.some(d => d.code === 'E_UNSUPPORTED' && d.field === 'mixer.' + Object.keys(o)[0]));
  }
});

test('without the options the mixer output is unchanged (v1 behaviour)', () => {
  const s = exchange();
  const a = run(s), b = run(s, {gazeLock: false, calm: false});
  for (const actor of ['koala', 'duck'] as const) for (let ms = 0; ms < 12000; ms += 37)
    assert.deepEqual(a.actors[actor]!.lower(ms), b.actors[actor]!.lower(ms));
  assert.ok(!('breath' in a.actors.koala!.lower(1000)), 'breath is not lowered on the legacy idle');
});

test('H15: a path target is followed the whole way', () => {
  const keys = [{ms: 1000, x: 600, y: 300}, {ms: 3000, x: 700, y: 500}, {ms: 5000, x: 640, y: 620}, {ms: 7000, x: 560, y: 640}];
  const s = exchange({performances: [
    {id: 'k.leaf', actor: 'koala', start: {atMs: 1000}, durationMs: 6000, action: 'hold_focus', target: {kind: 'path', keys}},
  ]});
  const m = run(s, {gazeLock: true});
  assert.deepEqual(m.diagnostics.filter(d => d.code.startsWith('E_') || d.code === 'W_GAZE_LOCK'), []);
  const c = m.actors.koala!;
  let moved = 0;
  for (let ms = 1000 + PERSONAS.koala.eyeMs + 10; ms < 7000; ms += 10) {
    const r = c.aimAt(ms);
    assert.ok(err(r) <= 1e-6, `off the leaf at ${ms}`);
    moved = Math.max(moved, Math.abs(r.want!.y - c.aimAt(1200).want!.y));
  }
  assert.ok(moved > 0.5, 'the gaze really travels with the target');
  assert.deepEqual(pathAt(keys, 3000), {x: 700, y: 500}, 'the path passes through its keys');
  assert.deepEqual(pathAt(keys, 0), {x: 600, y: 300});
  assert.deepEqual(pathAt(keys, 9000), {x: 560, y: 640});
});

test('H15: an fx target follows the positions the renderer supplies', () => {
  const s = exchange({worldFx: [{id: 'fly', kind: 'butterfly'}], performances: [
    {id: 'd.fly', actor: 'duck', start: {atMs: 500}, durationMs: 8000, action: 'look_at', intensity: 0.4, target: {kind: 'fx', id: 'fly'}},
  ]});
  const fxAt = (id: string, ms: number) => id === 'fly' ? {x: 650 + 120 * Math.sin(ms / 700), y: 380 + 60 * Math.cos(ms / 500)} : undefined;
  const c = run(s, {gazeLock: true, fxAt}).actors.duck!;
  for (let ms = 1000; ms < 8500; ms += 50) assert.ok(err(c.aimAt(ms)) <= GAZE_LOCK_TOLERANCE, `off the butterfly at ${ms}`);
  // Without positions the plan stops with a clear error instead of staring at nothing.
  assert.ok(run(s).diagnostics.some(d => d.code === 'E_TARGET' && d.event === 'd.fly'));
});

test('H15: moving targets are refused in production and need a known effect id', () => {
  const s = exchange({worldFx: [{id: 'leaf'}], performances: [
    {id: 'k.leaf', actor: 'koala', start: {atMs: 500}, durationMs: 2000, action: 'hold_focus', target: {kind: 'fx', id: 'leaf'}},
  ]});
  assert.ok(validate(s, {mode: 'production'}).diagnostics.some(d => d.code === 'E_UNSUPPORTED' && d.field === 'target.kind'));
  assert.ok(validate(s, {mode: 'probe'}).resolved);
  const bad = exchange({performances: [
    {id: 'k.x', actor: 'koala', start: {atMs: 500}, durationMs: 2000, action: 'hold_focus', target: {kind: 'fx', id: 'nope'}},
    {id: 'k.y', actor: 'koala', start: {atMs: 3000}, durationMs: 2000, action: 'reach', side: 'R', target: {kind: 'path', keys: [{ms: 0, x: 1, y: 1}, {ms: 0, x: 2, y: 2}]}},
  ]});
  const d = validate(bad, {mode: 'probe'}).diagnostics.map(x => x.event + ':' + x.field);
  for (const want of ['k.x:target.id', 'k.y:target.kind', 'k.y:target.keys[1].ms']) assert.ok(d.includes(want), d.join(', '));
});

test('F5: calm lowers a slow 1-3 px breath; the legacy idle does not', () => {
  const s = exchange({performances: []});
  const m = run(s, {calm: true});
  assert.equal(m.acting.calm, true);
  // Native px per breath 1.0 (Astra section 6): Dozlo ~2 standing / 3 seated, Dippa ~2.
  for (const [a, px] of [['koala', 3], ['duck', 2]] as const) {
    const c = m.actors[a]!;
    let lo = 1, hi = 0, steps = 0, prev = c.lower(0).breath;
    for (let ms = 0; ms < 12000; ms += 10) {
      const b = c.lower(ms).breath;
      assert.ok(Number.isFinite(b));
      lo = Math.min(lo, b); hi = Math.max(hi, b);
      steps = Math.max(steps, Math.abs(b - prev)); prev = b;
    }
    assert.ok((hi - lo) * px >= 1 && (hi - lo) * px <= 3, `${a}: ${((hi - lo) * px).toFixed(2)} px`);
    assert.ok(steps * px < 0.05, `${a}: breath steps ${steps} per 10 ms (must be slow)`);
    assert.ok(PERSONAS[a].idle.breathPeriodMs >= 3000, 'no faster than 20 breaths a minute');
  }
});

test('F5: a fuller inhale before a line, let out while speaking', () => {
  const s = exchange({performances: [], dialogue: [{id: 'l1', speaker: 'koala', startSec: 4, endSec: 7}]});
  const c = run(s, {calm: true}).actors.koala!;
  const depth = PERSONAS.koala.idle.breathDepth;
  assert.ok(Math.abs(c.valueAt(4000).breath - depth) < 1e-6, 'full at the first word');
  assert.ok(c.valueAt(6990).breath < 0.25 * depth, 'let out by the end of the line');
  assert.equal(c.ownerAt(5000).breath, 'speech');
  assert.equal(c.ownerAt(10000).breath, 'idle');
});
