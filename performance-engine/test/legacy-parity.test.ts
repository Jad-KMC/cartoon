// The legacy route must match the accepted pipeline byte for byte.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ActorTrack, plan, sampleAt, checkManifest} from '../src/manifest';
import {fromLegacyOwnership, ownershipAt, validateResults} from '../src/results';
import {ACTORS, PerformanceScene} from '../src/types';
import {adapters, fixture, oracle, strip} from './helpers';

const o = oracle();
const FPS = 30, HZ = 12;

const walkKeys = [{sec: 0, locomotion: 'walk_calm'}, {sec: 3.2, locomotion: 'idle_stand'}, {sec: 8, locomotion: 'reach_grab'}].map(k => ({...k, x: 360, y: 700}));
const scenes: PerformanceScene[] = [
  // The pipeline's own unit-test scene (koala walk -> idle -> reach; duck walk).
  {id: 'pipeline_test', durationSec: 12, characters: {koala: walkKeys, duck: walkKeys.slice(0, 1)}},
  ...['drawing', 'interruption', 'handoff'].map(n => strip(fixture(n))),
];

for (const scene of scenes) test(`legacy parity: ${scene.id}`, () => {
  const {manifest, diagnostics} = plan(scene, {fps: FPS, hz: HZ, adapters: adapters()});
  assert.deepEqual(diagnostics, []);
  assert.ok(manifest);
  assert.equal(manifest.route, 'legacy');
  assert.deepEqual(checkManifest(manifest), []);
  for (const actor of ACTORS) {
    const track: ActorTrack = manifest!.actors[actor]!;
    const legacy = o.captures(scene, actor, FPS, HZ);
    // Samples, data and filenames.
    assert.deepEqual(track.samples.map(s => ({ms: s.ms, data: s.data})), legacy);
    assert.deepEqual(track.samples.map(s => s.file), legacy.map(s => s.ms + '.png'));
    // One pass per actor, command bytes identical to capture.cjs.
    assert.equal(Object.keys(track.commands).length, 1);
    assert.equal(Object.values(track.commands)[0], o.commands(legacy));
    // Frame lookup identical to tick(), and ownership lookups identical to ownsProp().
    const held: Record<string, boolean> = {};
    legacy.forEach((s, i) => { held[s.ms] = i % 3 === 1; });
    const pass = manifest.passes.find(p => p.actor === actor)!;
    const {results, errors} = validateResults(manifest, [fromLegacyOwnership(manifest, pass, 'prop', held)]);
    assert.deepEqual(errors, []);
    for (let f = 0; f < manifest.durationFrames; f++) {
      const ms = Math.round(o.tick(scene, actor, f, FPS, HZ).sec * 1000);
      assert.equal(sampleAt(manifest, actor, f).ms, ms, `frame ${f}`);
      assert.equal(ownershipAt(results!, actor, 'prop', f), o.ownsProp(scene, actor, f, FPS, HZ, held), `ownership frame ${f}`);
    }
    // Event boundaries: every keyframe time is a sample, as in the legacy capture.
    for (const k of scene.characters[actor]) assert.ok(track.samples.some(s => s.ms === Math.round(k.sec * 1000)), `key ${k.sec}`);
  }
});

test('the repo starter episode uses gaze and side views, which both the old and new route reject', () => {
  // ep01_woods_colors.json at fb18c1a sets viewAngle side and gazeX/Y, which bind() refuses.
  for (const scene of o.episode.scenes) {
    assert.throws(() => o.captures(scene, 'koala', FPS, HZ), /unsupported pose/);
    assert.throws(() => plan(scene, {fps: FPS, hz: HZ, adapters: adapters()}), /unsupported pose/);
  }
});

test('legacy ownership lookups fail like ownsProp when a sample is missing', () => {
  const scene = scenes[0];
  const {manifest} = plan(scene, {fps: FPS, hz: HZ, adapters: adapters()});
  const pass = manifest!.passes.find(p => p.actor === 'koala')!;
  const {results} = validateResults(manifest!, [fromLegacyOwnership(manifest!, pass, 'prop', {})]);
  assert.throws(() => ownershipAt(results!, 'koala', 'prop', 10), /Missing ownership for koala at/);
  assert.throws(() => o.ownsProp(scene, 'koala', 10, FPS, HZ, {}), /Missing ownership for koala at/);
});
