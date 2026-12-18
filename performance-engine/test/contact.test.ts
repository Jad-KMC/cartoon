// B11/B13 contact: paw/wing rests on another actor's anchor or a prop socket for holdMs,
// weight eased 150 ms in/out, E_REACH when out of reach, <= 3 px slide on REACH_CALIBRATION.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CONTRACT, foot} from '../src/contract';
import {CONTACT_EASE_MS, mix} from '../src/mixer';
import {ANCHORS} from '../src/persona';
import {REACH_CALIBRATION, aim, reachKey} from '../src/reach';
import {validate} from '../src/schema';
import {localToWorld} from '../src/transform';
import type {PerformanceScene} from '../src/types';

function contactScene(extra: Partial<PerformanceScene> = {}): PerformanceScene {
  return {
    id: 'contact', durationSec: 5,
    characters: {
      koala: [{sec: 0, x: 486, y: 656, locomotion: 'seated'}],
      duck: [{sec: 0, x: 715, y: 656, scale: 0.8, locomotion: 'idle_stand'}],
    },
    props: [
      {id: 'feather', spritePath: 'props/learning_nature/blue_feather.png', size: [136, 174],
        grips: {koala: [19, 146], duck: [84, 56]},
        keyframes: [{sec: 0, x: 640, y: 495, scale: 0.95}]},
    ],
    performanceVersion: 1, seed: 31,
    performances: [
      {id: 'k.rest', actor: 'koala', start: {atMs: 500}, durationMs: 1300, action: 'contact', side: 'R',
        contact: {target: {kind: 'prop', id: 'feather', anchor: 'koala'}, holdMs: 1000}},
    ],
    ...extra,
  };
}

test('B11/B13: contact eases 150 ms in/out and holds a reach goal at the target every sample', () => {
  const s = contactScene();
  const v = validate(s, {mode: 'probe'});
  assert.ok(v.resolved, JSON.stringify(v.diagnostics));
  const m = mix(s, v.resolved!, {mode: 'probe', variation: 0});
  assert.deepEqual(m.diagnostics.filter(d => d.code.startsWith('E_')), []);
  const c = m.actors.koala!;

  // Weight curve: 0 before 500, eases in over 150 ms, 1.0 during [650, 1650], eases out over 150 ms to 1800.
  assert.equal(c.valueAt(490).reachRWeight, 0);
  const midIn = c.valueAt(500 + CONTACT_EASE_MS / 2).reachRWeight;
  assert.ok(midIn > 0.45 && midIn < 0.55, `mid ease-in weight ${midIn}`);
  for (let ms = 650; ms <= 1650; ms += 50) {
    assert.ok(c.valueAt(ms).reachRWeight >= 0.999, `full weight at ${ms}`);
    const goals = c.goalAt(ms);
    assert.equal(goals.length, 1, `reach goal present at ${ms}`);
    assert.equal(goals[0].side, 'R');
  }
  const midOut = c.valueAt(1650 + CONTACT_EASE_MS / 2).reachRWeight;
  assert.ok(midOut > 0.45 && midOut < 0.55, `mid ease-out weight ${midOut}`);
  assert.equal(c.valueAt(1810).reachRWeight, 0);
});

test('B11/B13: actor anchor contact works via reach+contact and does not slide > 3 px on REACH_CALIBRATION', () => {
  // Use a measured pair from the committed reach calibration so we verify <= 3 px slide directly on it.
  const calKey = reachKey('koala', 'R', 'seated');
  const pair = REACH_CALIBRATION.rigs[calKey].pairs[0];
  assert.ok(pair, 'committed calibration has koala.R.seated pairs');
  const koalaPlace = {x: 486, y: 656};
  const worldGoal = localToWorld({x: pair.socket[0], y: pair.socket[1]}, koalaPlace, foot('koala', CONTRACT));

  // Place Dippa so her 'hand' anchor lands right at worldGoal (moving slightly <= 0 px, stationary hold).
  const handAnchor = ANCHORS.duck.hand;
  const duckScale = 0.8;
  const duckX = worldGoal.x - (handAnchor.x - 360) * duckScale;
  const duckY = worldGoal.y - (handAnchor.y - foot('duck', CONTRACT)) * duckScale;

  const s = contactScene({
    characters: {
      koala: [{sec: 0, x: koalaPlace.x, y: koalaPlace.y, locomotion: 'seated'}],
      duck: [{sec: 0, x: duckX, y: duckY, scale: duckScale, locomotion: 'idle_stand'}],
    },
    performances: [
      {id: 'k.touch', actor: 'koala', start: {atMs: 400}, durationMs: 1300, action: 'reach', side: 'R',
        contact: {target: {kind: 'actor', id: 'duck', anchor: 'hand'}, holdMs: 1000}},
    ],
  });
  const v = validate(s, {mode: 'probe'});
  assert.ok(v.resolved, JSON.stringify(v.diagnostics));
  const m = mix(s, v.resolved!, {mode: 'probe', variation: 0});
  assert.deepEqual(m.diagnostics.filter(d => d.code === 'E_REACH'), []);
  const c = m.actors.koala!;

  // Across the entire hold [550, 1550], the IK target from REACH_CALIBRATION stays steady and within 3 px of the pair.
  let maxSlide = 0;
  let prevX: number | undefined, prevY: number | undefined;
  for (let ms = 550; ms <= 1550; ms += 25) {
    const val = c.valueAt(ms);
    const goals = c.goalAt(ms);
    assert.equal(goals.length, 1);
    const solved = aim(REACH_CALIBRATION, calKey, goals[0]);
    assert.ok(Math.hypot(val.reachRX - solved.target.x, val.reachRY - solved.target.y) < 1e-3);
    assert.ok(Math.hypot(solved.target.x - pair.target[0], solved.target.y - pair.target[1]) <= 3,
      `calibrated target error ${Math.hypot(solved.target.x - pair.target[0], solved.target.y - pair.target[1]).toFixed(2)} px`);
    if (prevX !== undefined && prevY !== undefined) maxSlide = Math.max(maxSlide, Math.hypot(val.reachRX - prevX, val.reachRY - prevY));
    prevX = val.reachRX; prevY = val.reachRY;
  }
  assert.ok(maxSlide <= 3, `contact slid ${maxSlide.toFixed(2)} px while held`);
});

test('B11/B13: out-of-reach contact goal reports existing E_REACH (W_REACH in plan mode)', () => {
  const far = contactScene({
    props: [{id: 'feather', spritePath: 'props/learning_nature/blue_feather.png', size: [136, 174],
      keyframes: [{sec: 0, x: 1400, y: 400, scale: 1}]}],
  });
  const v = validate(far, {mode: 'probe'});
  assert.ok(v.resolved, JSON.stringify(v.diagnostics));
  const probe = mix(far, v.resolved!, {mode: 'probe', variation: 0});
  assert.ok(probe.diagnostics.some(d => d.code === 'E_REACH' && d.actor === 'koala' && d.event === 'k.rest'));
  const planMode = mix(far, v.resolved!, {mode: 'plan', variation: 0});
  assert.ok(planMode.diagnostics.some(d => d.code === 'W_REACH' && d.actor === 'koala' && d.event === 'k.rest'));
});

test('B11/B13: validation rejects self-contact, unknown prop/actor, bad holdMs, and hold past shot end', () => {
  const bad = contactScene({
    performances: [
      {id: 'k.self', actor: 'koala', start: {atMs: 100}, durationMs: 500, action: 'contact',
        contact: {target: {kind: 'actor', id: 'koala', anchor: 'hand'}, holdMs: 200}},
      {id: 'k.noprop', actor: 'koala', start: {atMs: 700}, durationMs: 500, action: 'contact',
        contact: {target: {kind: 'prop', id: 'missing'}, holdMs: 200}},
      {id: 'k.zero', actor: 'koala', start: {atMs: 1300}, durationMs: 500, action: 'contact',
        contact: {target: {kind: 'actor', id: 'duck', anchor: 'hand'}, holdMs: 0}},
    ],
  });
  const ds = validate(bad, {mode: 'probe'}).diagnostics;
  assert.ok(ds.some(d => d.event === 'k.self' && d.code === 'E_TARGET'));
  assert.ok(ds.some(d => d.event === 'k.noprop' && d.code === 'E_TARGET'));
  assert.ok(ds.some(d => d.event === 'k.zero' && d.code === 'E_TYPE'));

  const overflow = contactScene({
    performances: [
      {id: 'k.long', actor: 'koala', start: {atMs: 4000}, durationMs: 1000, action: 'contact',
        contact: {target: {kind: 'actor', id: 'duck', anchor: 'hand'}, holdMs: 1000}},
    ],
  });
  assert.ok(validate(overflow, {mode: 'probe'}).diagnostics.some(d => d.event === 'k.long' && d.code === 'E_OUT_OF_SHOT'));
});
