// Performance-route boundaries the legacy lookup cannot see.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkManifest, plan, sampleAt} from '../src/manifest';
import {PerformanceScene} from '../src/types';
import {adapters, oracle, strip} from './helpers';

const o = oracle();
const FPS = 30, HZ = 12;
const base = (performances: unknown[]): PerformanceScene => ({
  id: 'off_grid', durationSec: 3,
  characters: {koala: [{sec: 0, x: 500, y: 640, locomotion: 'idle_stand'}], duck: [{sec: 0, x: 800, y: 650, locomotion: 'idle_stand'}]},
  performanceVersion: 1, seed: 1, performances: performances as never,
});
const tilt = (id: string, atMs: number, durationMs: number, value = 0.2) =>
  ({id, actor: 'koala', start: {atMs}, durationMs, action: 'gesture', overrides: [{channel: 'headTilt', value}]});

test('a 1090 ms event between 12 Hz ticks is shown from frame 33; the old lookup shows 1083 ms', () => {
  const scene = base([tilt('nod', 1090, 400)]);
  const {manifest, diagnostics} = plan(scene, {fps: FPS, hz: HZ, adapters: adapters(), mode: 'plan'});
  assert.deepEqual(diagnostics, []);
  assert.deepEqual(checkManifest(manifest!), []);
  assert.equal(sampleAt(manifest!, 'koala', 33).ms, 1090);
  assert.equal(sampleAt(manifest!, 'koala', 33).data.headTilt, 0.2);
  assert.equal(sampleAt(manifest!, 'koala', 32).data.headTilt, 0);
  assert.equal(Math.round(o.tick(scene, 'koala', 33, FPS, HZ).sec * 1000), 1083);
  // The event ends at 1490 ms: shown from frame 45 (1500 ms), reset to neutral.
  assert.equal(sampleAt(manifest!, 'koala', 45).ms, 1500);
  assert.equal(sampleAt(manifest!, 'koala', 44).data.headTilt, 0.2);
  assert.equal(sampleAt(manifest!, 'koala', 45).data.headTilt, 0);
  // Frame 0 and the last frame.
  assert.equal(sampleAt(manifest!, 'koala', 0).ms, 0);
  assert.equal(manifest!.actors.koala!.frames.length, 90);
  // The untouched actor stays on the legacy samples.
  assert.deepEqual(manifest!.actors.duck!.samples.map(s => s.ms), o.captures(scene, 'duck', FPS, HZ).map(s => s.ms));
});

test('never snaps back to an earlier grid sample', () => {
  const scene = base([tilt('a', 1090, 400), tilt('b', 2210, 300, -0.1)]);
  const {manifest} = plan(scene, {fps: FPS, hz: HZ, adapters: adapters(), mode: 'plan'});
  for (let f = 0; f < 90; f++) {
    const legacyMs = Math.round(o.tick(scene, 'koala', f, FPS, HZ).sec * 1000);
    assert.ok(sampleAt(manifest!, 'koala', f).ms >= legacyMs, `frame ${f}`);
    if (f) assert.ok(sampleAt(manifest!, 'koala', f).ms >= sampleAt(manifest!, 'koala', f - 1).ms);
  }
});

test('an event that falls between display frames is reported', () => {
  // [1090, 1095) ends before frame 33 (1100 ms) and no frame shows it.
  const scene = base([tilt('a', 1090, 5), tilt('b', 1095, 300, -0.1)]);
  const {diagnostics} = plan(scene, {fps: FPS, hz: HZ, adapters: adapters(), mode: 'plan'});
  const hidden = diagnostics.filter(d => d.code === 'W_EVENT_HIDDEN');
  assert.deepEqual(hidden.map(d => d.event), ['a']);
});

test('adjacent events each get their own display frame', () => {
  const scene = base([tilt('a', 1100, 100), tilt('b', 1200, 100, -0.1)]);
  const {manifest, diagnostics} = plan(scene, {fps: FPS, hz: HZ, adapters: adapters(), mode: 'plan'});
  assert.deepEqual(diagnostics, []);
  assert.equal(sampleAt(manifest!, 'koala', 33).data.headTilt, 0.2);
  assert.equal(sampleAt(manifest!, 'koala', 36).data.headTilt, -0.1);
  assert.equal(sampleAt(manifest!, 'koala', 39).data.headTilt, 0);
});

test('removing the performance fields returns the legacy route exactly', () => {
  const scene = base([tilt('a', 1090, 400)]);
  const {manifest} = plan(strip(scene), {fps: FPS, hz: HZ, adapters: adapters()});
  assert.equal(manifest!.route, 'legacy');
  assert.equal(Object.values(manifest!.actors.koala!.commands)[0], o.commands(o.captures(scene, 'koala', FPS, HZ)));
});
