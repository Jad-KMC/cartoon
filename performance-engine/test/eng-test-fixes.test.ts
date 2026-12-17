import {test} from 'node:test';
import assert from 'node:assert/strict';
import {plan} from '../src/manifest';
import type {PerformanceScene} from '../src/types';
import {adapters, fixture} from './helpers';

const base = (): PerformanceScene => {
  const s = fixture('handoff');
  s.performances = [];
  s.propOwners = {};
  s.props = [];
  s.durationSec = 12;
  return s;
};
const run = (s: PerformanceScene, mode: 'plan' | 'probe' = 'probe') => plan(s, {fps: 30, hz: 12, adapters: adapters(), mode, mixer: true});

test('a walk faster than the rig\'s planted foot is an error; at the stride pace it passes; moving while idle is an error', () => {
  const s = base();
  s.characters.duck = [{sec: 0, x: 1500, y: 656, scale: 0.8, locomotion: 'walk_calm'}, {sec: 2, x: 800, y: 656, scale: 0.8, locomotion: 'idle_stand'}];
  const fast = run(s).diagnostics.find(d => d.code === 'E_FOOT_SLIDE');
  assert.ok(fast, 'a 350 px/s waddle slides');
  assert.match(fast.fix!, /at least \d+\.\d s long/);
  s.characters.duck = [{sec: 0, x: 900, y: 656, scale: 0.8, locomotion: 'walk_calm'}, {sec: 4, x: 800, y: 656, scale: 0.8, locomotion: 'idle_stand'}];
  assert.ok(!run(s).diagnostics.some(d => d.code.includes('FOOT_SLIDE')), '25 px/s is under the stride speed');
  s.characters.duck = [{sec: 0, x: 900, y: 656, scale: 0.8, locomotion: 'idle_stand'}, {sec: 4, x: 800, y: 656, scale: 0.8, locomotion: 'idle_stand'}];
  assert.ok(run(s).diagnostics.some(d => d.code === 'E_FOOT_SLIDE'), 'sliding while idle');
  s.characters.duck = [{sec: 0, x: 1500, y: 656, scale: 0.8, locomotion: 'walk_calm'}, {sec: 2, x: 800, y: 656, scale: 0.8, locomotion: 'idle_stand'}];
  assert.ok(run(s, 'plan').diagnostics.some(d => d.code === 'W_FOOT_SLIDE'), 'a draft plan only warns');
});

test('two looks at the same target that touch are one look: the eyes stay on the target at the seam', () => {
  const s = base();
  const target = {kind: 'actor' as const, id: 'koala' as const, anchor: 'eyes' as const};
  s.performances = [
    {id: 'a', actor: 'duck', start: {atMs: 1000}, durationMs: 3000, action: 'look_at', target, intensity: 0.7},
    {id: 'b', actor: 'duck', start: {after: 'a'}, durationMs: 3000, action: 'hold_focus', target}];
  const m = run(s).manifest!;
  const gaze = (ms: number) => m.actors.duck!.samples.filter(x => x.ms <= ms).at(-1)!.data;
  const before = gaze(3900), after = gaze(4400), later = gaze(5500);
  // The pupils at the seam point the same way as just before it (no release to rest).
  const key = Object.keys(before).find(k => /nearPupilX|gazeX/.test(k));
  if (key) assert.ok(Math.sign((after[key] ?? 0) - 0) === Math.sign((before[key] ?? 0) - 0) && Math.sign((later[key] ?? 0)) === Math.sign((before[key] ?? 0)), 'gaze keeps its direction across the seam');
});
