import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {validate} from '../src/schema';
import {ROOT, fixture, setPath} from './helpers';

const FIXTURES = ['drawing', 'interruption', 'handoff'];

for (const name of FIXTURES) test(`fixture ${name} validates in plan mode`, () => {
  const {diagnostics, resolved} = validate(fixture(name), {mode: 'plan'});
  assert.deepEqual(diagnostics.filter(d => d.code.startsWith('E_')), []);
  assert.ok(resolved);
});

for (const name of FIXTURES) test(`fixture ${name} is rejected in production mode until the rig controls are verified`, () => {
  const {diagnostics, resolved} = validate(fixture(name), {mode: 'production'});
  assert.equal(resolved, undefined);
  const unsupported = diagnostics.filter(d => d.code === 'E_UNSUPPORTED');
  assert.ok(unsupported.length > 0);
  for (const d of unsupported) assert.ok(d.event && d.actor && d.field && d.fix, 'diagnostic names event, actor, field and a fix');
});

test('the plan\'s interruption example spans [10900, 14100) ms', () => {
  const {resolved} = validate(fixture('interruption'), {mode: 'plan'});
  const e = resolved!.events.find(x => x.id === 'dozlo.look_up')!;
  assert.deepEqual([e.startMs, e.endMs], [10900, 14100]);
  // Event references resolve to the event's end.
  const s = fixture('interruption');
  s.performances![3].start = {after: 'dozlo.look_up', offsetMs: -500};
  const r = validate(s, {mode: 'plan'}).resolved!;
  assert.equal(r.events.find(x => x.id === 'dippa.wait')!.startMs, 13600);
});

test('resolution does not depend on the order performances are written', () => {
  const a = validate(fixture('interruption'), {mode: 'plan'}).resolved!;
  const s = fixture('interruption');
  s.performances!.reverse();
  const b = validate(s, {mode: 'plan'}).resolved!;
  const spans = (r: typeof a) => Object.fromEntries(r.events.map(e => [e.id, [e.startMs, e.endMs]]));
  assert.deepEqual(spans(a), spans(b));
});

test('handoffs follow ownership in time order', () => {
  const {resolved} = validate(fixture('handoff'), {mode: 'plan'});
  assert.deepEqual(resolved!.handoffs.map(h => [h.from, h.to, h.approachStartMs, h.contactMs, h.transferMs]), [['duck', 'koala', 3400, 3900, 5100], ['koala', 'duck', 7400, 8000, 9200]]);
});

const invalidDir = path.join(ROOT, 'fixtures', 'invalid');
for (const file of fs.readdirSync(invalidDir).sort()) test(`invalid fixture ${file}`, () => {
  const spec = JSON.parse(fs.readFileSync(path.join(invalidDir, file), 'utf8'));
  const scene = fixture(spec.base) as unknown as Record<string, unknown>;
  for (const [p, v] of spec.set) setPath(scene, p, v);
  const {diagnostics, resolved} = validate(scene as never, {mode: spec.mode});
  assert.equal(resolved, undefined, 'must not resolve');
  const codes = new Set(diagnostics.map(d => d.code));
  for (const c of spec.expect) assert.ok(codes.has(c), `expected ${c}, got ${[...codes].join(', ')}`);
});
