import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planPasses} from '../src/passes';
import {checkManifest, plan} from '../src/manifest';
import {adapters, fixture} from './helpers';

test('no transfers: one pass per actor in the legacy order', () => {
  const {passes} = planPasses('s', 5000, ['koala', 'duck'], []);
  assert.deepEqual(passes.map(p => p.id), ['koala#0', 'duck#0']);
});

test('duck to koala: Dippa\'s contact window is captured before Dozlo\'s receiving segment', () => {
  const {passes} = planPasses('s', 8000, ['koala', 'duck'], [{prop: 'leaf', from: 'duck', to: 'koala', contactMs: 3900, atMs: 5100, event: 'g'}]);
  assert.deepEqual(passes.map(p => p.id), ['koala#0', 'duck#0', 'koala#1']);
  assert.deepEqual(passes[2].dependsOn, ['duck#0']);
  assert.deepEqual([passes[2].fromMs, passes[2].toMs], [3900, 8001]);
});

test('transfers in both directions: ordered per segment, every dependency first', () => {
  const {manifest, diagnostics} = plan(fixture('handoff'), {fps: 30, hz: 12, adapters: adapters(), mode: 'plan'});
  assert.deepEqual(diagnostics.filter(d => d.code.startsWith('E_')), []);
  const m = manifest!;
  assert.deepEqual(m.passes.map(p => p.id), ['koala#0', 'duck#0', 'koala#1', 'duck#1']);
  assert.deepEqual(m.passes.find(p => p.id === 'koala#1')!.dependsOn, ['duck#0']);
  assert.deepEqual(m.passes.find(p => p.id === 'duck#1')!.dependsOn, ['koala#1']);
  assert.deepEqual(checkManifest(m), []);
  for (const actor of ['koala', 'duck'] as const) {
    const t = m.actors[actor]!;
    // Every pass replays from 0; together they screenshot every sample exactly once.
    const shots = Object.values(t.commands).flatMap(c => [...c.matchAll(/^screenshot (.+)$/gm)].map(x => x[1]));
    assert.deepEqual([...shots].sort(), t.samples.map(s => s.file).sort());
    for (const c of Object.values(t.commands)) assert.ok(!/^advance -/m.test(c));
  }
});

test('opposite transfers that overlap in time cannot be ordered', () => {
  const {passes, diagnostics} = planPasses('s', 8000, ['koala', 'duck'], [
    {prop: 'leaf', from: 'duck', to: 'koala', contactMs: 4000, atMs: 5200, event: 'a'},
    {prop: 'pebble', from: 'koala', to: 'duck', contactMs: 4500, atMs: 5000, event: 'b'},
  ]);
  assert.deepEqual(passes, []);
  assert.equal(diagnostics[0].code, 'E_PASS_CYCLE');
});
