import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validate} from '../src/schema';
import {curveDigest, mix} from '../src/mixer';
import {plan, checkManifest} from '../src/manifest';
import {ANCHORS, PERSONAS} from '../src/persona';
import {CONTRACT} from '../src/contract';
import {localToWorld, worldToLocal} from '../src/transform';
import {REACH_CALIBRATION, aim} from '../src/reach';
import type {PerformanceScene} from '../src/types';
import {adapters, fixture, strip} from './helpers';

const resolve = (s: PerformanceScene) => {
  const v = validate(s, {mode: 'plan'});
  assert.ok(v.resolved, JSON.stringify(v.diagnostics));
  return v.resolved!;
};
const run = (s: PerformanceScene, variation?: number) => mix(s, resolve(s), {mode: 'plan', variation});

/** Two actors facing each other, each makes the same look at the other at 1000 ms. */
function sameLook(intensity = 0.9): PerformanceScene {
  return {
    id: 'look_test', durationSec: 6,
    characters: {
      koala: [{sec: 0, x: 400, y: 640, locomotion: 'idle_stand'}],
      duck: [{sec: 0, x: 900, y: 650, locomotion: 'idle_stand'}],
    },
    performanceVersion: 1, seed: 7,
    performances: [
      {id: 'k.look', actor: 'koala', start: {atMs: 1000}, durationMs: 3000, action: 'look_at', intensity, target: {kind: 'actor', id: 'duck', anchor: 'eyes'}},
      {id: 'd.look', actor: 'duck', start: {atMs: 1000}, durationMs: 3000, action: 'look_at', intensity, target: {kind: 'actor', id: 'koala', anchor: 'eyes'}},
    ],
  };
}
const firstMove = (f: (ms: number) => number, from: number, eps = 1e-3) => {
  for (let ms = from; ms < 6000; ms++) if (Math.abs(f(ms) - f(from - 1)) > eps) return ms;
  return Infinity;
};
const arrive = (f: (ms: number) => number, from: number, to: number) => {
  const end = f(to);
  for (let ms = from; ms < to; ms++) if (Math.abs(f(ms) - end) < 0.1 * Math.abs(end - f(from))) return ms;
  return to;
};

test('a look leads with the eyes, then the head, then the body', () => {
  const m = run(sameLook(), 0);
  for (const a of ['koala', 'duck'] as const) {
    const c = m.actors[a]!;
    const eyes = firstMove(ms => c.valueAt(ms).gazeX, 1000);
    const head = firstMove(ms => c.valueAt(ms).headTurn, 1000);
    const body = firstMove(ms => c.valueAt(ms).bodyLean, 1000);
    assert.ok(eyes < head && head < body, `${a}: eyes ${eyes}, head ${head}, body ${body}`);
    const due = 1000 + PERSONAS[a].reactionDelayMs;
    assert.ok(eyes > due && eyes <= due + 10, `${a}: eyes move at ${eyes}, due ${due}`);
    assert.equal(c.valueAt(due).gazeX, c.valueAt(999).gazeX, 'nothing moves before the reaction delay');
  }
});

test('Dozlo is slower than Dippa on the same look, and Dippa overshoots', () => {
  const m = run(sameLook(), 0);
  const k = m.actors.koala!, d = m.actors.duck!;
  const kHead = arrive(ms => k.valueAt(ms).headTurn, 1000, 3900);
  const dHead = arrive(ms => d.valueAt(ms).headTurn, 1000, 3900);
  assert.ok(dHead + 300 < kHead, `Dippa ${dHead} ms, Dozlo ${kHead} ms`);
  const dEnd = d.valueAt(3900).headTurn;
  let peak = 0;
  for (let ms = 1000; ms < 3900; ms++) peak = Math.max(peak, Math.abs(d.valueAt(ms).headTurn));
  assert.ok(peak > Math.abs(dEnd) + 1e-3, 'overshoot past the held value');
  let kPeak = 0;
  for (let ms = 1000; ms < 3900; ms++) kPeak = Math.max(kPeak, Math.abs(k.valueAt(ms).headTurn));
  assert.ok(kPeak <= Math.abs(k.valueAt(3900).headTurn) + 1e-9, 'Dozlo settles without overshoot');
});

test('they look toward each other: Dozlo right, Dippa left', () => {
  const m = run(sameLook(), 0);
  assert.ok(m.actors.koala!.valueAt(3500).headTurn > 0.05);
  assert.ok(m.actors.duck!.valueAt(3500).headTurn < -0.05);
  assert.ok(m.actors.koala!.valueAt(3500).gazeX > 0);
  assert.ok(m.actors.duck!.valueAt(3500).gazeX < 0);
});

test('a low-intensity look is an eye-only glance', () => {
  const m = run(sameLook(0.05), 0);
  const c = m.actors.koala!;
  assert.ok(Math.abs(c.valueAt(3000).gazeX) > 0.1);
  for (let ms = 0; ms < 6000; ms += 10) {
    assert.ok(Math.abs(c.valueAt(ms).headTurn) < 1e-3);
    assert.ok(Math.abs(c.valueAt(ms).bodyLean) < 1e-3);
  }
});

test('the look releases back to rest after it ends', () => {
  const m = run(sameLook(), 0);
  const c = m.actors.koala!;
  const v = c.valueAt(5999);
  assert.ok(Math.abs(v.headTurn) < 1e-6 && Math.abs(v.gazeX) < 1e-6 && Math.abs(v.bodyLean) < 1e-6);
});

test('same seed gives identical curves; a new seed changes only idle variation', () => {
  const s = fixture('interruption');
  const a = curveDigest(run(s), 15000), b = curveDigest(run(s), 15000);
  assert.equal(a, b);
  const t = {...s, seed: s.seed! + 1};
  assert.notEqual(curveDigest(run(t), 15000), a);
  assert.equal(curveDigest(run(t, 0), 15000), curveDigest(run(s, 0), 15000), 'zero variation ignores the seed');
  // Inside the held look the head (an acting channel) does not depend on the seed.
  assert.equal(run(t).actors.koala!.valueAt(13000).headTurn, run(s).actors.koala!.valueAt(13000).headTurn);
});

test('order of performances, and the other actor\'s events, never reroll an actor', () => {
  const s = fixture('interruption');
  const base = run(s);
  const r = JSON.parse(JSON.stringify(s));
  r.performances.reverse();
  assert.equal(curveDigest(run(r), 15000), curveDigest(base, 15000));
  const extra = JSON.parse(JSON.stringify(s));
  extra.performances.push({id: 'dippa.extra_wave', actor: 'duck', start: {atMs: 2000}, durationMs: 500, action: 'gesture'});
  const k = (m: ReturnType<typeof run>) => Array.from({length: 1500}, (_, i) => m.actors.koala!.valueAt(i * 10));
  assert.deepEqual(k(run(extra)), k(base));
});

test('curves are a function of time, so the native sample rate cannot change them', () => {
  const s = fixture('interruption');
  const a = plan(s, {fps: 30, hz: 12, adapters: adapters(), mode: 'plan', mixer: true}).manifest!;
  const b = plan(s, {fps: 30, hz: 24, adapters: adapters(), mode: 'plan', mixer: true}).manifest!;
  const at = (m: typeof a) => new Map(m.actors.koala!.samples.map(x => [x.ms, x.data]));
  const A = at(a), B = at(b);
  let common = 0;
  for (const [ms, d] of A) if (B.has(ms)) { common++; assert.deepEqual(B.get(ms), d); }
  assert.ok(common > 50);
});

test('viewer contact uses the approved poses and is never blinked through', () => {
  const s: PerformanceScene = {
    id: 'viewer', durationSec: 8,
    characters: {koala: [{sec: 0, x: 400, y: 640, locomotion: 'idle_stand'}], duck: [{sec: 0, x: 900, y: 650, locomotion: 'idle_stand'}]},
    performanceVersion: 1, seed: 3,
    performances: [
      {id: 'k.viewer', actor: 'koala', start: {atMs: 500}, durationMs: 7000, action: 'look_at', target: {kind: 'viewer'}},
      {id: 'd.viewer', actor: 'duck', start: {atMs: 500}, durationMs: 7000, action: 'look_at', target: {kind: 'viewer'}},
    ],
  };
  const m = run(s);
  assert.deepEqual([m.actors.koala!.valueAt(4000).gazeX, m.actors.koala!.valueAt(4000).gazeY], [-0.35, 0]);
  assert.deepEqual([m.actors.duck!.valueAt(4000).gazeX, m.actors.duck!.valueAt(4000).gazeY], [0.35, 0]);
  for (const a of ['koala', 'duck'] as const) for (let ms = 500; ms < 7500; ms += 5)
    assert.equal(m.actors[a]!.valueAt(ms).lidL, 0, `${a} blinked at ${ms}`);
});

test('automatic blinks close fully, and the manifest samples the closed moment', () => {
  const s = fixture('interruption');
  const p = plan(s, {fps: 30, hz: 12, adapters: adapters(), mode: 'plan', mixer: true}).manifest!;
  const closed = p.actors.duck!.samples.filter(x => x.reasons.includes('blink-closed'));
  assert.ok(closed.length >= 3);
  for (const x of closed) assert.equal(x.data.lidL, 1);
  assert.deepEqual(checkManifest(p), []);
});

test('overlapping looks at different things are a conflict; the same thing is fine', () => {
  const s = sameLook();
  s.performances!.push({id: 'k.other', actor: 'koala', start: {atMs: 2000}, durationMs: 500, action: 'look_at', target: {kind: 'viewer'}});
  const m = run(s);
  assert.equal(m.diagnostics.filter(d => d.code === 'E_ATTENTION_CONFLICT').length, 1);
  assert.equal(run(fixture('drawing')).diagnostics.filter(d => d.code.startsWith('E_')).length, 0);
  const p = plan(s, {fps: 30, hz: 12, adapters: adapters(), mode: 'plan', mixer: true});
  assert.equal(p.manifest, undefined);
});

test('an authored override wins over the acting layer and eases back to it', () => {
  const s = fixture('interruption');
  const c = run(s).actors.koala!;
  // dozlo.look_up overrides headTilt to 0.2 over [10900, 14100) with eases 150/200.
  assert.equal(c.valueAt(12000).headTilt, 0.2);
  assert.equal(c.ownerAt(12000).headTilt, 'override:dozlo.look_up');
  assert.notEqual(c.ownerAt(14200).headTilt, 'override:dozlo.look_up');
});

test('dialogue owns the mouth: no smile curve while the actor speaks', () => {
  const s = fixture('interruption');
  s.performances!.push({id: 'dippa.happy', actor: 'duck', start: {atMs: 8500}, durationMs: 2500, action: 'react', emotion: 'happy'});
  const c = run(s).actors.duck!;
  assert.ok(c.valueAt(8900).mouthCurve > 0.1);
  for (let ms = 9000; ms < 10200; ms += 10) {
    assert.equal(c.valueAt(ms).mouthCurve, 0);
    assert.equal(c.ownerAt(ms).mouthCurve, 'speech');
  }
});

test('every value stays inside the contract range', () => {
  for (const name of ['drawing', 'interruption', 'handoff']) {
    const m = run(fixture(name));
    for (const c of Object.values(m.actors)) for (let ms = 0; ms < 15000; ms += 20) {
      const v = c!.valueAt(ms);
      for (const [k, x] of Object.entries(v)) {
        assert.ok(Number.isFinite(x), `${name} ${k} ${ms}`);
        if (k.startsWith('lid') || k === 'breath' || k.endsWith('Weight')) assert.ok(x >= 0 && x <= 1);
        else if (/^reach[RL][XY]$/.test(k)) assert.ok(x >= 0 && x <= 720, `${name} ${k}=${x}`);
        else if (k.startsWith('grip')) assert.ok(Number.isInteger(x) && x >= -1 && x <= 8, `${name} ${k}=${x}`);
        else assert.ok(x >= -1 && x <= 1, `${name} ${c!.actor} ${k}=${x} at ${ms}`);
      }
    }
  }
});

test('production mode lowers nothing that is not verified, and says what it skipped', () => {
  const s = sameLook();
  s.performances = [];
  const p = plan(s, {fps: 30, hz: 12, adapters: adapters(), mode: 'production', mixer: true}).manifest!;
  // headTurn and bodyLean are still proposed on both rigs; gaze, lids and brows are verified (Dec 16).
  for (const a of ['koala', 'duck'] as const) {
    assert.ok(p.acting!.skipped[a]!.includes('headTurn') && p.acting!.skipped[a]!.includes('bodyLean'));
    assert.ok(!p.acting!.skipped[a]!.includes('gazeX') && !p.acting!.skipped[a]!.includes('lidL'));
    for (const x of p.actors[a]!.samples) assert.equal('headTurn' in x.data || 'bodyLean' in x.data, false);
    assert.ok(p.actors[a]!.samples.every(x => 'gazeX' in x.data && 'lidL' in x.data));
  }
});

test('the mixer leaves the legacy route alone', () => {
  const s = strip(fixture('interruption'));
  const a = plan(s, {fps: 30, hz: 12, adapters: adapters()}).manifest!;
  const b = plan(s, {fps: 30, hz: 12, adapters: adapters(), mixer: true}).manifest!;
  assert.deepEqual(b, a);
});

test('reach overrides still reach the rig when the mixer runs', () => {
  const p = plan(fixture('handoff'), {fps: 30, hz: 12, adapters: adapters(), mode: 'plan', mixer: true}).manifest!;
  assert.ok(p.actors.duck!.samples.some(x => x.data.reachRWeight === 1));
});

test('hands: reach targets are rig-local, weight eases in and releases, grips follow ownership', () => {
  const s = fixture('handoff');
  const duck = run(s, 0).actors.duck!;
  // Before the reach the hand rests at the native neutral with zero weight and the live grip.
  const rest = duck.valueAt(1000);
  assert.equal(rest.reachRWeight, 0);
  assert.equal(rest.gripR, 8, 'Dippa owns the leaf from the start, so her R hand holds it');
  // Mid-reach: full weight, target = Dozlo's hand anchor in Dippa's (mirrored) rig space.
  const mid = duck.valueAt(3200);
  assert.ok(mid.reachRWeight > 0.99);
  const kHand = localToWorld(ANCHORS.koala.hand, s.characters.koala[0], CONTRACT.rigs.koala.foot);
  const local = worldToLocal(kHand, {...s.characters.duck[1]}, CONTRACT.rigs.duck.foot);
  // That is the socket's goal; the IK target is aimed through the learned calibration.
  const goal = duck.goalAt(3200).find(g => g.side === 'R')!;
  assert.ok(Math.abs(goal.x - local.x) < 1e-3 && Math.abs(goal.y - local.y) < 1e-3);
  const aimed = aim(REACH_CALIBRATION, 'duck.R.standing', goal).target;
  assert.ok(Math.abs(mid.reachRX - aimed.x) < 1e-6 && Math.abs(mid.reachRY - aimed.y) < 1e-6);
  // The give ends at transfer (5100 ms): Dippa opens, Dozlo closes from contact.
  assert.equal(duck.valueAt(4000).gripR, 8);
  const koala = run(s, 0).actors.koala!;
  assert.equal(koala.valueAt(3000).gripR, -1);
  assert.equal(koala.valueAt(5200).gripR, 8, 'Dozlo holds the leaf after transfer');
  assert.equal(duck.valueAt(5200).gripR, -1, 'Dippa lets go and returns to the live action');
});

test('hands: draw_stroke uses the pencil key and channels are written only by actors with hand events', () => {
  const s = fixture('drawing');
  const m = run(s, 0);
  for (const c of Object.values(m.actors)) {
    const hand = s.performances!.some(p => p.actor === c!.actor && ['reach', 'give', 'draw_stroke'].includes(p.action));
    assert.equal(c!.channels.includes('reachRX'), hand, c!.actor);
  }
  const stroke = resolve(s).events.find(e => e.action === 'draw_stroke')!;
  const at = (stroke.startMs + stroke.endMs) / 2;
  assert.equal(m.actors[stroke.actor]!.valueAt(at).gripR, 5);
});

test('hands: a handoff puts each hand on its own grip of the prop, the grip span apart and level', () => {
  const s: PerformanceScene = {
    id: 'grips', durationSec: 6, performanceVersion: 1, seed: 1,
    characters: {koala: [{sec: 0, x: 800, y: 660, locomotion: 'idle_stand'}], duck: [{sec: 0, x: 1100, y: 660, scale: 0.8, locomotion: 'idle_stand'}]},
    props: [{id: 'feather', spritePath: 'x.png', size: [136, 174], grips: {koala: [19, 146], duck: [84, 56]}, keyframes: [{sec: 0, x: 1000, y: 520, scale: 0.95}]}],
    propOwners: {feather: 'duck'},
    performances: [
      {id: 'offer', actor: 'duck', start: {atMs: 600}, durationMs: 2400, action: 'reach', side: 'R', target: {kind: 'point', x: 1020, y: 455}},
      {id: 'give', actor: 'duck', start: {atMs: 2200}, durationMs: 600, action: 'give', side: 'R', prop: 'feather', to: 'koala', approachStartMs: 1400},
      {id: 'take', actor: 'koala', start: {atMs: 1400}, durationMs: 2600, action: 'reach', side: 'R', target: {kind: 'prop', id: 'feather'}},
    ],
  } as PerformanceScene;
  const m = run(s, 0);
  const world = (a: 'koala' | 'duck', ms: number) => {
    const g = m.actors[a]!.goalAt(ms).find(x => x.side === 'R')!;
    return localToWorld(g, s.characters[a][0], CONTRACT.rigs[a].foot);
  };
  const k = world('koala', 2500), d = world('duck', 2500);
  const span = 0.95 * Math.hypot(84 - 19, 56 - 146);
  assert.ok(Math.abs(Math.hypot(d.x - k.x, d.y - k.y) - span) < 0.01, 'the hands are exactly the scaled grip span apart');
  assert.ok(Math.abs(d.y - k.y) < 0.01 && d.x > k.x, 'level, giver (on the right) holding the right-hand grip');
  assert.ok(Math.abs((k.x + d.x) / 2 - 1020) < 0.01 && Math.abs(k.y - 455) < 0.01, 'the grips straddle the presented point');
  // Out of reach: Dippa staged far away fails the capture plan with how far to move.
  const far = JSON.parse(JSON.stringify(s));
  far.characters.duck[0].x = 1400;
  const {diagnostics} = plan(far, {fps: 30, hz: 12, adapters: adapters(), mode: 'probe', mixer: true});
  const e = diagnostics.find(x => x.code === 'E_REACH');
  assert.ok(e && /px closer/.test(e.fix ?? ''), JSON.stringify(diagnostics.map(x => x.code)));
});
