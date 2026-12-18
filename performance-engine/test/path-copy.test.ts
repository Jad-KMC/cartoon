// A14 path copy: follower walk copies leader placement curve delayed by delayMs + offset.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {checkManifest, plan} from '../src/manifest';
import {MixerOptions, mix, placementAt} from '../src/mixer';
import {resolvePathCopies} from '../src/path-copy';
import {validate} from '../src/schema';
import type {PerformanceScene} from '../src/types';

const resolve = (s: PerformanceScene, mode: 'plan' | 'probe' | 'production' = 'production') => {
  const v = validate(s, {mode});
  assert.ok(v.resolved, JSON.stringify(v.diagnostics));
  return v.resolved!;
};
const run = (s: PerformanceScene, opts: MixerOptions = {}) =>
  mix(s, resolve(s, opts.mode ?? 'production'), {mode: 'production', variation: 0, ...opts});

/** Dozlo walks right along a gentle 3-key trail at 90 px/s (scale 0.8); Dippa copies 600 ms later with (-130, 12) offset. */
function followScene(extra: Partial<PerformanceScene> = {}): PerformanceScene {
  return {
    id: 'follow', durationSec: 4.5,
    characters: {
      koala: [
        {sec: 0, x: 420, y: 644, scale: 0.8, locomotion: 'idle_stand'},
        {sec: 0.5, x: 420, y: 644, scale: 0.8, locomotion: 'walk_calm'},
        {sec: 2.0, x: 555, y: 650, scale: 0.8, locomotion: 'walk_calm'},
        {sec: 3.5, x: 690, y: 644, scale: 0.8, locomotion: 'idle_stand'},
      ],
      duck: [
        {sec: 0, x: 290, y: 656, scale: 0.8, flipX: true, locomotion: 'idle_stand'},
      ],
    },
    performanceVersion: 1, seed: 14,
    performances: [
      {id: 'k.walk', actor: 'koala', start: {atMs: 500}, durationMs: 3000, action: 'walk'},
      {id: 'd.follow', actor: 'duck', start: {atMs: 1100}, durationMs: 3000, action: 'walk',
        path: {copyOf: 'k.walk', delayMs: 600, offset: {x: -130, y: 12}}},
    ],
    ...extra,
  };
}

test('A14: follower x/y equals leader placement curve delayed by delayMs plus offset', () => {
  const s = followScene();
  const v = validate(s, {mode: 'production'});
  assert.deepEqual(v.diagnostics, []);
  const keys = resolvePathCopies(s, v.resolved!.events);
  // Interior waypoint at 2.0 s becomes 2.6 s for Dippa.
  assert.deepEqual(keys.duck.map(k => k.sec), [0, 1.1, 2.6, 4.1]);
  assert.deepEqual(keys.duck.map(k => k.locomotion), ['idle_stand', 'walk_calm', 'walk_calm', 'idle_stand']);
  assert.ok(keys.duck.every(k => k.flipX === true), 'Dippa faces screen-right while walking right');

  for (let ms = 1100; ms <= 4100; ms += 10) {
    const f = placementAt(keys.duck, ms);
    const l = placementAt(keys.koala, ms - 600);
    assert.ok(Math.abs(f.x - (l.x - 130)) < 1e-3, `x mismatch at ${ms} ms: ${f.x} vs ${l.x - 130}`);
    assert.ok(Math.abs(f.y - (l.y + 12)) < 1e-3, `y mismatch at ${ms} ms: ${f.y} vs ${l.y + 12}`);
  }
  const m = run(s);
  assert.deepEqual(m.diagnostics, []);
});

test('A14: rejects unknown leader, non-walk leader, self-copy, non-walk copier, cycle, and bad delayMs (all with fix)', () => {
  const bad = followScene({
    performances: [
      {id: 'k.look', actor: 'koala', start: {atMs: 500}, durationMs: 1000, action: 'gesture'},
      {id: 'd.unknown', actor: 'duck', start: {atMs: 1100}, durationMs: 1000, action: 'walk',
        path: {copyOf: 'no.such.walk', delayMs: 600}},
      {id: 'd.notwalk', actor: 'duck', start: {atMs: 2200}, durationMs: 1000, action: 'walk',
        path: {copyOf: 'k.look', delayMs: 600}},
      {id: 'd.self', actor: 'duck', start: {atMs: 3300}, durationMs: 1000, action: 'walk',
        path: {copyOf: 'd.self', delayMs: 600}},
      {id: 'k.badaction', actor: 'koala', start: {atMs: 1600}, durationMs: 500, action: 'gesture',
        path: {copyOf: 'k.look', delayMs: 600}},
      {id: 'd.neg', actor: 'duck', start: {atMs: 1100}, durationMs: 500, action: 'walk',
        path: {copyOf: 'k.look', delayMs: -100}},
    ],
  });
  const ds = validate(bad, {mode: 'probe'}).diagnostics;
  const byEvent = (ev: string) => ds.filter(d => d.event === ev && d.code === 'E_PATH_COPY');
  for (const ev of ['d.unknown', 'd.notwalk', 'd.self', 'k.badaction', 'd.neg']) {
    const hits = byEvent(ev);
    assert.ok(hits.length >= 1, `expected E_PATH_COPY for ${ev}, got ${JSON.stringify(ds)}`);
    assert.ok(hits.every(d => typeof d.fix === 'string' && d.fix.length > 0), `missing fix on ${ev}`);
  }

  const cyc = followScene({
    performances: [
      {id: 'k.a', actor: 'koala', start: {atMs: 500}, durationMs: 1500, action: 'walk', path: {copyOf: 'd.b', delayMs: 200}},
      {id: 'd.b', actor: 'duck', start: {atMs: 700}, durationMs: 1500, action: 'walk', path: {copyOf: 'k.a', delayMs: 200}},
    ],
  });
  const cycErr = validate(cyc, {mode: 'probe'}).diagnostics.filter(d => d.code === 'E_PATH_COPY');
  assert.ok(cycErr.length >= 1 && cycErr.every(d => d.fix), 'cycle rejected with E_PATH_COPY and fix');
});

test('A14: warns W_PATH_OVERLAP with fix when follower comes within 120 px of leader at scale 0.8', () => {
  // No offset + 600 ms delay at 90 px/s puts Dippa 54 px behind Dozlo (and 0 px when he stops) -> overlap!
  const close = followScene({
    characters: {
      koala: followScene().characters.koala,
      duck: [{sec: 0, x: 420, y: 644, scale: 0.8, flipX: true, locomotion: 'idle_stand'}],
    },
    performances: [
      {id: 'k.walk', actor: 'koala', start: {atMs: 500}, durationMs: 3000, action: 'walk'},
      {id: 'd.follow', actor: 'duck', start: {atMs: 1100}, durationMs: 3000, action: 'walk',
        path: {copyOf: 'k.walk', delayMs: 600}},
    ],
  });
  const v = validate(close, {mode: 'production'});
  assert.ok(v.resolved, 'W_PATH_OVERLAP is a warning, not an error');
  const w = v.diagnostics.filter(d => d.code === 'W_PATH_OVERLAP');
  assert.equal(w.length, 1);
  assert.equal(w[0].event, 'd.follow');
  assert.ok(w[0].fix && w[0].fix.length > 0, 'W_PATH_OVERLAP carries a fix string');
});

test('A14: walk speed reuses existing E_FOOT_SLIDE / W_FOOT_SLIDE stride checks', () => {
  // Dozlo walks 480 px in 3 s (160 px/s); Dippa's measured walk_calm stride at scale 0.8 is 89.6 px/s (max 103 px/s).
  const fast = followScene({
    characters: {
      koala: [
        {sec: 0, x: 300, y: 644, scale: 0.8, locomotion: 'idle_stand'},
        {sec: 0.5, x: 300, y: 644, scale: 0.8, locomotion: 'walk_calm'},
        {sec: 3.5, x: 780, y: 644, scale: 0.8, locomotion: 'idle_stand'},
      ],
      duck: [{sec: 0, x: 170, y: 656, scale: 0.8, flipX: true, locomotion: 'idle_stand'}],
    },
  });
  const prod = run(fast, {mode: 'production'});
  assert.ok(prod.diagnostics.some(d => d.code === 'E_FOOT_SLIDE' && d.actor === 'duck'),
    `expected E_FOOT_SLIDE on duck, got ${JSON.stringify(prod.diagnostics)}`);
  const draft = run(fast, {mode: 'plan'});
  assert.ok(draft.diagnostics.some(d => d.code === 'W_FOOT_SLIDE' && d.actor === 'duck'),
    `expected W_FOOT_SLIDE on duck in plan mode, got ${JSON.stringify(draft.diagnostics)}`);
});

test('A14: manifest planning lowers copied walk locomotion and leaves non-copy scenes untouched', () => {
  const s = followScene();
  const adapters = {
    bind: (_actor: string, key: {locomotion: string}) => ({locomotionState: key.locomotion === 'walk_calm' ? 1 : 0}),
    phonemeAt: () => 0,
  };
  const {manifest, diagnostics} = plan(s, {fps: 30, hz: 12, adapters, mode: 'production', mixer: {variation: 0}});
  assert.ok(manifest, JSON.stringify(diagnostics));
  assert.deepEqual(checkManifest(manifest!), []);
  const duck = manifest!.actors.duck!;
  assert.equal(duck.samples.find(x => x.ms === 0)?.data.locomotionState, 0);
  assert.equal(duck.samples.find(x => x.ms === 1100)?.data.locomotionState, 1);
  assert.equal(duck.samples.find(x => x.ms === 4100)?.data.locomotionState, 0);

  // Scene without path copy returns the original characters object reference untouched.
  const plain = followScene({performances: [{id: 'k.walk', actor: 'koala', start: {atMs: 500}, durationMs: 3000, action: 'walk'}]});
  const pv = validate(plain, {mode: 'production'});
  assert.strictEqual(resolvePathCopies(plain, pv.resolved!.events), plain.characters);
});

test('A14: probe episode path_copy_probe.json validates and plans cleanly', () => {
  const probePath = path.resolve(__dirname, '../../../remotion-studio/src/episodes/path_copy_probe.json');
  const ep = JSON.parse(fs.readFileSync(probePath, 'utf8')) as {fps: number; steppedCharacterFps: number; scenes: PerformanceScene[]};
  assert.ok(ep.scenes.length >= 1);
  for (const sc of ep.scenes) {
    assert.ok(sc.durationSec >= 3 && sc.durationSec <= 5, `probe duration ${sc.durationSec}s should be 3-5s`);
    const v = validate(sc, {mode: 'production'});
    assert.ok(v.resolved, JSON.stringify(v.diagnostics));
    assert.deepEqual(v.diagnostics, [], `unexpected diagnostics on ${sc.id}`);
    const m = mix(sc, v.resolved!, {mode: 'production', variation: 0});
    assert.deepEqual(m.diagnostics, [], `unexpected mixer diagnostics on ${sc.id}`);
  }
});
