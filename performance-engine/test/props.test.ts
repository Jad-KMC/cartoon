import {test} from 'node:test';
import assert from 'node:assert/strict';
import {plan} from '../src/manifest';
import {mockResults, ownerAt} from '../src/mock';
import {heldPropPose, logicalOwnership, ownerAtMs, trackedProps} from '../src/props';
import {propPose, validateResults} from '../src/results';
import type {ActorId, PerformanceScene} from '../src/types';
import {adapters, fixture} from './helpers';

const place = (a: ActorId) => a === 'koala' ? {x: 520, y: 640} : {x: 700, y: 650, flipX: true};
const foot = (a: ActorId) => a === 'koala' ? 644 : 669;

/** Two independently drawn props. Dippa gives the leaf to Dozlo; Dozlo gives the pebble to Dippa; later the leaf comes back. */
function twoProps(): PerformanceScene {
  const s = fixture('handoff');
  s.props = [...(s.props ?? []), {id: 'pebble', spritePath: 'props/pebble.png', keyframes: [{sec: 0, x: 540, y: 560}]}];
  s.propOwners = {leaf: 'duck', pebble: 'koala'};
  s.performances!.push({id: 'dozlo.give_pebble', actor: 'koala', start: {atMs: 6000}, durationMs: 1000, action: 'give', side: 'L', prop: 'pebble', to: 'duck', approachStartMs: 5600});
  return s;
}

test('the manifest records initial owners, and every prop can change hands more than once', () => {
  const m = plan(twoProps(), {fps: 30, hz: 12, adapters: adapters(), mode: 'plan'}).manifest!;
  assert.deepEqual(m.propOwners, {leaf: 'duck', pebble: 'koala'});
  assert.deepEqual(trackedProps(m), ['leaf', 'pebble']);
  // leaf: duck -> koala at 5100, koala -> duck at 9200. pebble: koala -> duck at 7000.
  const expect: Array<[number, string, string]> = [[0, 'duck', 'koala'], [5099, 'duck', 'koala'], [5100, 'koala', 'koala'],
    [6999, 'koala', 'koala'], [7000, 'koala', 'duck'], [9199, 'koala', 'duck'], [9200, 'duck', 'duck']];
  for (const [ms, leaf, pebble] of expect) {
    assert.equal(ownerAtMs(m, 'leaf', ms), leaf, `leaf at ${ms}`);
    assert.equal(ownerAtMs(m, 'pebble', ms), pebble, `pebble at ${ms}`);
  }
  // From 9200 ms Dippa holds both props at once; Dozlo holds none.
  assert.deepEqual(logicalOwnership(m, 'duck', 9500), {leaf: true, pebble: true});
  assert.deepEqual(logicalOwnership(m, 'koala', 9500), {leaf: false, pebble: false});
  // Exactly one owner per prop at every sample.
  for (const a of ['koala', 'duck'] as const) for (const s of m.actors[a]!.samples)
    for (const p of trackedProps(m)) {
      const holders = (['koala', 'duck'] as const).filter(x => logicalOwnership(m, x, s.ms)[p]);
      assert.ok(holders.length <= 1);
    }
});

test('logical ownership agrees with the mock reader on every sample', () => {
  const s = twoProps();
  const m = plan(s, {fps: 30, hz: 12, adapters: adapters(), mode: 'plan'}).manifest!;
  for (const a of ['koala', 'duck'] as const) for (const x of m.actors[a]!.samples) for (const p of ['leaf', 'pebble'])
    assert.equal(ownerAtMs(m, p, x.ms) === a, ownerAt(m, s.propOwners!, p, x.ms) === a);
});

test('a supported give is the world before pickup and after set-down', () => {
  const s = fixture('handoff');
  s.propOwners = {leaf: null};
  s.performances = s.performances!.filter(p => p.id !== 'dozlo.give_back');
  s.performances.find(p => p.action === 'give')!.support = {pickup: {ms: 1281, x: 670, y: 498, rotation: 0}, setDown: {ms: 7345, x: 512, y: 498, rotation: 0}};
  const m = plan(s, {fps: 30, hz: 12, adapters: adapters(), mode: 'plan'}).manifest!;
  assert.deepEqual([1280, 1281, 5099, 5100, 7344, 7345].map(ms => ownerAtMs(m, 'leaf', ms)), ['world', 'duck', 'duck', 'koala', 'koala', 'world']);
});

test('a supported give closes the giver\'s hand from pickup and frees the recipient\'s hand at set-down', () => {
  const s = fixture('handoff');
  s.propOwners = {leaf: null};
  s.performances = s.performances!.filter(p => p.id !== 'dozlo.give_back');
  s.performances.find(p => p.action === 'give')!.support = {pickup: {ms: 1281, x: 670, y: 498, rotation: 0}, setDown: {ms: 7345, x: 512, y: 498, rotation: 0}};
  const m = plan(s, {fps: 30, hz: 12, adapters: adapters(), mode: 'plan', mixer: true}).manifest!;
  const give = s.performances.find(p => p.action === 'give')!;
  assert.deepEqual(m.propHands!.leaf.map(c => [c.ms, c.actor]), [[0, null], [1281, 'duck'], [5100, 'koala'], [7345, null]]);
  assert.equal(m.propHands!.leaf[1].side, give.side ?? 'R');
});

test('heldPropPose follows each prop through all its handoffs and matches propPose on a single one', () => {
  const s = twoProps();
  const m = plan(s, {fps: 30, hz: 12, adapters: adapters(), mode: 'plan'}).manifest!;
  const v = validateResults(m, mockResults(m, s.propOwners!), {allowMock: true}).results!;
  const side = (_a: ActorId, prop: string) => prop === 'pebble' ? 'gripL' as const : 'gripR' as const;
  const first = m.handoffs.find(h => h.prop === 'leaf')!;
  for (let f = 0; f < 150; f++) {
    const a = heldPropPose(v, 'leaf', f, place, foot, side), b = propPose(v, first, f, place, foot, () => 'gripR');
    assert.deepEqual([a.owner, a.contact, a.pose], [b.owner, b.contact, b.pose], `frame ${f}`);
  }
  const at = (prop: string, ms: number) => heldPropPose(v, prop, Math.ceil(ms * 30 / 1000), place, foot, side);
  assert.deepEqual([at('pebble', 6500).owner, at('pebble', 6500).contact], ['koala', ['koala', 'duck']]);
  assert.equal(at('pebble', 7100).owner, 'duck');
  // Dippa's left grip (rig-local x < 360) lands right of her when mirrored; her right grip lands left.
  assert.ok(at('pebble', 7100).pose!.x > 700 && at('leaf', 3000).pose!.x < 700);
  assert.deepEqual([at('leaf', 9300).owner, at('leaf', 9300).handoff!.event], ['duck', 'dozlo.give_back']);
});

test('a supported give without a set-down: the recipient keeps the prop and its hand stays closed', () => {
  const s = fixture('handoff');
  s.propOwners = {leaf: null};
  s.performances = s.performances!.filter(p => p.id !== 'dozlo.give_back');
  s.performances.find(p => p.action === 'give')!.support = {pickup: {ms: 1281, x: 670, y: 498, rotation: 0}} as never;
  const m = plan(s, {fps: 30, hz: 12, adapters: adapters(), mode: 'plan', mixer: true}).manifest!;
  assert.deepEqual([1280, 1281, 5100, 9000].map(ms => ownerAtMs(m, 'leaf', ms)), ['world', 'duck', 'koala', 'koala']);
  assert.deepEqual(m.propHands!.leaf.map(c => c.actor), [null, 'duck', 'koala']);
});
