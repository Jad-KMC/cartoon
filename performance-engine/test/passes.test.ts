import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planPasses} from '../src/passes';
import type {Handoff} from '../src/schema';
import {checkManifest, plan} from '../src/manifest';
import {adapters, fixture} from './helpers';

/** A 12 Hz legacy-style grid (rounded ms) plus extra boundaries. */
const grid = (durationMs: number, extra: number[] = []) =>
  [...new Set([...Array.from({length: Math.floor(durationMs * 12 / 1000) + 1}, (_, i) => Math.round(i * 1000 / 12)), ...extra])].sort((a, b) => a - b);
const both = (d: number, extra: number[] = []) => ({koala: grid(d, extra), duck: grid(d, extra)});
const h = (from: 'koala' | 'duck', to: 'koala' | 'duck', approachStartMs: number, contactMs: number, transferMs: number, event = 'g', prop = 'leaf'): Handoff =>
  ({prop, from, to, approachStartMs, contactMs, transferMs, event});

test('no transfers: one pass per actor in the legacy order', () => {
  const {passes} = planPasses('s', 5000, both(5000), []);
  assert.deepEqual(passes.map(p => p.id), ['koala#0', 'duck#0']);
});

test('the recipient segment starts at its first sample that needs measured donor data, not at contact', () => {
  const {passes} = planPasses('s', 8000, both(8000), [h('duck', 'koala', 3400, 3900, 5100)]);
  assert.deepEqual(passes.map(p => p.id), ['koala#0', 'duck#0', 'koala#1']);
  const k1 = passes[2];
  assert.deepEqual(k1.dependsOn, ['duck#0']);
  // 3400 is off the 12 Hz grid; the first koala sample at or after it is 3417.
  assert.deepEqual([k1.fromMs, k1.toMs], [3417, 8001]);
  assert.equal(passes[0].toMs, 3417);
  // contactMs and transferMs are carried separately from the approach.
  assert.deepEqual(k1.needs, [{pass: 'duck#0', actor: 'duck', prop: 'leaf', event: 'g', approachStartMs: 3400, contactMs: 3900, transferMs: 5100}]);
  assert.ok(passes.every(p => p.replayFromMs === 0));
});

test('an approach that lands exactly on a sample cuts there', () => {
  const {passes} = planPasses('s', 8000, both(8000, [3400]), [h('duck', 'koala', 3400, 3900, 5100)]);
  assert.equal(passes.find(p => p.id === 'koala#1')!.fromMs, 3400);
});

test('a moving donor: the recipient depends on every donor segment its approach overlaps', () => {
  // Dippa (donor) walks while Dozlo starts approaching at 1500; Dozlo later hands it back
  // during his own approach window, which splits Dippa's timeline too.
  const {passes, diagnostics} = planPasses('s', 12000, both(12000), [
    h('duck', 'koala', 1500, 3900, 5100, 'a'),
    h('koala', 'duck', 7400, 8000, 9200, 'b'),
  ]);
  assert.deepEqual(diagnostics, []);
  assert.deepEqual(passes.map(p => [p.id, p.fromMs, p.toMs, p.dependsOn.join()]), [
    ['koala#0', 0, 1500, ''],
    ['duck#0', 0, 7417, ''],
    ['koala#1', 1500, 12001, 'duck#0'],
    ['duck#1', 7417, 12001, 'koala#1'],
  ]);
});

test('reversed direction in the same scene: each transfer orders its own segments', () => {
  const {passes} = planPasses('s', 12000, both(12000), [
    h('duck', 'koala', 3400, 3900, 5100, 'a'),
    h('koala', 'duck', 7400, 8000, 9200, 'b'),
  ]);
  const order = passes.map(p => p.id);
  assert.deepEqual(order, ['koala#0', 'duck#0', 'koala#1', 'duck#1']);
  for (const p of passes) for (const d of p.dependsOn) assert.ok(order.indexOf(d) < order.indexOf(p.id), `${d} before ${p.id}`);
});

test('a donor timeline split by an earlier receipt: only overlapping donor segments are dependencies', () => {
  // Dozlo receives at 2000-3000, then gives at 9000-10000. The second transfer reads koala#1 only.
  const {passes} = planPasses('s', 12000, both(12000), [
    h('duck', 'koala', 1800, 2000, 3000, 'a'),
    h('koala', 'duck', 9000, 9500, 10000, 'b'),
  ]);
  assert.deepEqual(passes.find(p => p.id === 'duck#1')!.dependsOn, ['koala#1']);
});

test('transfers in both directions through the planner: ordered, replayed from 0, every sample once', () => {
  const {manifest, diagnostics} = plan(fixture('handoff'), {fps: 30, hz: 12, adapters: adapters(), mode: 'plan'});
  assert.deepEqual(diagnostics.filter(d => d.code.startsWith('E_')), []);
  const m = manifest!;
  assert.deepEqual(m.passes.map(p => p.id), ['koala#0', 'duck#0', 'koala#1', 'duck#1']);
  assert.deepEqual(m.passes.find(p => p.id === 'koala#1')!.dependsOn, ['duck#0']);
  assert.deepEqual(m.passes.find(p => p.id === 'duck#1')!.dependsOn, ['koala#1']);
  assert.equal(m.passes.find(p => p.id === 'koala#1')!.fromMs, 3400);
  assert.deepEqual(m.handoffs.map(x => [x.approachStartMs, x.contactMs, x.transferMs]), [[3400, 3900, 5100], [7400, 8000, 9200]]);
  assert.deepEqual(checkManifest(m), []);
  for (const actor of ['koala', 'duck'] as const) {
    const t = m.actors[actor]!;
    const shots = Object.values(t.commands).flatMap(c => [...c.matchAll(/^screenshot (.+)$/gm)].map(x => x[1]));
    assert.deepEqual([...shots].sort(), t.samples.map(s => s.file).sort());
    for (const c of Object.values(t.commands)) assert.ok(!/^advance -/m.test(c));
    for (const s of t.samples) {
      const p = m.passes.find(x => x.id === s.pass)!;
      assert.ok(p.fromMs <= s.ms && s.ms < p.toMs, `${s.id} inside ${p.id}`);
    }
  }
});

test('opposite transfers whose approach windows overlap cannot be ordered', () => {
  const {passes, diagnostics} = planPasses('s', 8000, both(8000), [
    h('duck', 'koala', 4000, 4000, 5200, 'a'),
    h('koala', 'duck', 4500, 4500, 5000, 'b', 'pebble'),
  ]);
  assert.deepEqual(passes, []);
  assert.equal(diagnostics[0].code, 'E_PASS_CYCLE');
});

test('an approach that starts earlier turns a stagger into a cycle', () => {
  // Without approaches these two transfers are staggered; a long approach makes them overlap.
  const a = h('duck', 'koala', 3000, 3000, 4000, 'a'), b = h('koala', 'duck', 4500, 4500, 5500, 'b', 'pebble');
  assert.deepEqual(planPasses('s', 8000, both(8000), [a, b]).diagnostics, []);
  const late = planPasses('s', 8000, both(8000), [{...a, approachStartMs: 3000}, {...b, approachStartMs: 3500}]);
  assert.equal(late.diagnostics[0]?.code, 'E_PASS_CYCLE');
});
