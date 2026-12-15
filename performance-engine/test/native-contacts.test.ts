// Astra's native handoff probe (fixtures/native/contacts.json) through the 30 fps reader.
// Diagnostic test inputs only: wrapped as mock records, never production evidence.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {plan, sampleAt} from '../src/manifest';
import {planPasses} from '../src/passes';
import {NativeResults, gripWorld, ownershipAt, passRecord, propPose, socketAt, validateResults} from '../src/results';
import type {Handoff} from '../src/schema';
import {Placement} from '../src/transform';
import {ActorId, PerformanceScene} from '../src/types';
import {ROOT, adapters} from './helpers';

type Sample = {ms: number; sockets: {gripR: {x: number; y: number; rotation: number}}; ownership: {feather: boolean}};
const native = JSON.parse(fs.readFileSync(path.join(ROOT, 'fixtures', 'native', 'contacts.json'), 'utf8')) as
  {touch: number; handoff: number; errorsPx: number[]; duck: Sample[]; koala: Sample[]};
const FOOT = {koala: 644, duck: 669};
// The probe stage gives artboard top-left corners; RivePuppet places by (x, foot y).
const fromTopLeft = (actor: ActorId, left: number, top: number, scale: number): Placement =>
  ({x: left + 360 * scale, y: top + FOOT[actor] * scale, scale});
const PLACE: Record<ActorId, Placement> = {koala: fromTopLeft('koala', 126, 12, 1), duck: fromTopLeft('duck', 522, 121, 0.8)};
const world = (a: ActorId, i: number) => gripWorld(native[a][i].sockets.gripR, PLACE[a], FOOT[a]);

test('world grips reproduce the native contact errors (105 px two-grip feather offset)', () => {
  assert.equal(native.koala.length, 48);
  const errs = [];
  for (let i = native.touch; i <= native.handoff; i++) {
    const k = world('koala', i), d = world('duck', i);
    errs.push(Math.hypot(k.x - (d.x - 105), k.y - d.y));
  }
  errs.forEach((e, i) => assert.ok(Math.abs(e - native.errorsPx[i]) < 1e-9, `sample ${native.touch + i}: ${e} vs ${native.errorsPx[i]}`));
  assert.ok(Math.max(...errs) < 1.19);
});

// A 4 s scene whose legacy 12 Hz samples are exactly the probe's sample times.
const scene: PerformanceScene = {id: 'native_handoff_probe', durationSec: 4, characters: {
  koala: [{sec: 0, ...PLACE.koala, locomotion: 'idle_stand'}], duck: [{sec: 0, ...PLACE.duck, locomotion: 'idle_stand'}]}};
const {manifest} = plan(scene, {fps: 30, hz: 12, adapters: adapters()});
const m = manifest!;
const handoff: Handoff = {prop: 'feather', from: 'duck', to: 'koala', event: 'probe',
  approachStartMs: native.koala[7].ms, contactMs: native.koala[native.touch].ms, transferMs: native.koala[native.handoff].ms};

function records(): NativeResults[] {
  return m.passes.map(p => passRecord(m, p, s => {
    const n = native[p.actor].find(x => x.ms === s.ms)!;
    return {ownership: n.ownership, sockets: {gripR: n.sockets.gripR}};
  }, [], {mock: true, calibration: {revision: 'native/probes@48e9fcc diagnostic markers', method: 'marker at grip and local +24 x'}}));
}

test('the probe samples line up with the legacy 12 Hz grid', () => {
  for (const a of ['koala', 'duck'] as const)
    assert.deepEqual(m.actors[a]!.samples.map(s => s.ms), native[a].map(s => s.ms));
});

test('30 fps reader: every frame reads the displayed sample, one logical owner throughout', () => {
  const v = validateResults(m, records(), {allowMock: true}).results!;
  assert.ok(v);
  assert.ok(validateResults(m, records()).errors.length > 0, 'diagnostic inputs are refused as evidence');
  let firstKoala = -1;
  for (let f = 0; f < m.durationFrames; f++) {
    for (const a of ['koala', 'duck'] as const) {
      const ms = sampleAt(m, a, f).ms;
      assert.deepEqual(socketAt(v, a, 'gripR', f), native[a].find(x => x.ms === ms)!.sockets.gripR);
    }
    const k = ownershipAt(v, 'koala', 'feather', f), d = ownershipAt(v, 'duck', 'feather', f);
    assert.notEqual(k, d, `frame ${f}: exactly one owner`);
    if (k && firstKoala < 0) firstKoala = f;
  }
  // Transfer sample 26 = 2167 ms is first displayed at frame 65 (2166.7 ms, legacy rounding).
  assert.equal(firstKoala, 65);
  assert.equal(sampleAt(m, 'koala', 65).ms, 2167);
  assert.equal(sampleAt(m, 'koala', 64).ms, 2083);
});

test('propPose over the probe: donor owns until transfer, both grips touch from contact', () => {
  const v = validateResults(m, records(), {allowMock: true}).results!;
  const pose = (f: number) => propPose(v, handoff, f, a => PLACE[a], a => FOOT[a], () => 'gripR');
  // contact 1750 ms -> frame 53 (1766.7 ms); frame 52 is 1733.3 ms.
  assert.deepEqual([pose(52).owner, pose(52).contact], ['duck', ['duck']]);
  assert.deepEqual([pose(53).owner, pose(53).contact], ['duck', ['duck', 'koala']]);
  assert.deepEqual([pose(64).owner, pose(64).contact], ['duck', ['duck', 'koala']]);
  assert.deepEqual([pose(65).owner, pose(65).contact], ['koala', ['koala']]);
  // The owner's pose is its own measured grip in world space, never the requested target.
  assert.deepEqual(pose(60).pose, gripWorld(socketAt(v, 'duck', 'gripR', 60), PLACE.duck, FOOT.duck));
  assert.deepEqual(pose(70).pose, gripWorld(socketAt(v, 'koala', 'gripR', 70), PLACE.koala, FOOT.koala));
  // During contact the two world grips agree to the native error (same 105 px offset).
  for (let f = 53; f < 65; f++) {
    const k = gripWorld(socketAt(v, 'koala', 'gripR', f), PLACE.koala, FOOT.koala);
    const d = gripWorld(socketAt(v, 'duck', 'gripR', f), PLACE.duck, FOOT.duck);
    assert.ok(Math.hypot(k.x - (d.x - 105), k.y - d.y) < 1.19, `frame ${f}`);
  }
});

test('approach from sample 7: Dozlo\'s pass starts there and reads Dippa\'s', () => {
  const sampleMs = {koala: native.koala.map(s => s.ms), duck: native.duck.map(s => s.ms)};
  const {passes} = planPasses(scene.id, 4000, sampleMs, [handoff]);
  assert.deepEqual(passes.map(p => [p.id, p.fromMs, p.dependsOn.join()]), [['koala#0', 0, ''], ['duck#0', 0, ''], ['koala#1', 583, 'duck#0']]);
});
