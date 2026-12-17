import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {FrameManifest, plan, sampleAt} from '../src/manifest';
import {mockResults} from '../src/mock';
import {NativeResults, gripWorld, ownershipAt, passInputDigest, propPose, resultsFile, socketAt, validateResults} from '../src/results';
import {localToWorld} from '../src/transform';
import {ActorId} from '../src/types';
import {ROOT, adapters, fixture} from './helpers';

const made = plan(fixture('handoff'), {fps: 30, hz: 12, adapters: adapters(), mode: 'plan'});
const m = made.manifest!;
const fresh = () => JSON.parse(JSON.stringify(mockResults(m, {leaf: 'duck'}))) as NativeResults[];
const errorsOf = (records: NativeResults[], allowMock = true) => validateResults(m, records, {allowMock}).errors;
const rec = (rs: NativeResults[], pass: string) => rs.find(r => r.pass === pass)!;
const firstId = (r: NativeResults) => Object.keys(r.samples)[0];
/** Recompute digests after a deliberate edit, so only the edit under test is wrong. */
function redigest(rs: NativeResults[]) {
  for (const p of m.passes) {
    const r = rs.find(x => x.pass === p.id);
    const donors = p.dependsOn.map(d => rs.find(x => x.pass === d));
    if (r && donors.every(Boolean)) r.inputDigest = passInputDigest(m, p, donors as NativeResults[]);
  }
  return rs;
}

test('mock results for both transfers validate only when mocks are allowed', () => {
  assert.deepEqual(errorsOf(fresh()), []);
  const e = errorsOf(fresh(), false);
  assert.equal(e.length, m.passes.length);
  assert.ok(e.every(x => /mock results are not native evidence/.test(x)));
});

const cases: Array<[string, (rs: NativeResults[]) => void, RegExp]> = [
  ['resultsVersion', rs => { rs[0].resultsVersion = 2; }, /resultsVersion 2, expected 1/],
  ['planId', rs => { rs[0].planId = 'sha256:other'; }, /planId .* does not match/],
  ['scene', rs => { rs[0].scene = 'other'; }, /scene other, expected fixture_handoff/],
  ['actor', rs => { rec(rs, 'koala#0').actor = 'duck'; }, /actor duck, pass belongs to koala/],
  ['pass', rs => { rs[0].pass = 'koala#9'; }, /no such pass/],
  ['sample id', rs => { const r = rec(rs, 'koala#0'); r.samples['koala:99999'] = Object.values(r.samples)[0]; }, /koala:99999: not a sample of this pass/],
  ['sample from another pass', rs => { const r1 = rec(rs, 'koala#1'); const r0 = rec(rs, 'koala#0'); r0.samples[firstId(r1)] = r1.samples[firstId(r1)]; }, /not a sample of this pass/],
  ['file', rs => { const r = rs[0]; r.samples[firstId(r)].file = 'x.png'; }, /file x.png, expected/],
  ['non-finite socket', rs => { const r = rs[0]; r.samples[firstId(r)].sockets!.gripR!.x = NaN; }, /socket gripR needs finite x, y and rotation/],
  ['infinite rotation', rs => { const r = rs[0]; r.samples[firstId(r)].sockets!.gripL!.rotation = Infinity; }, /socket gripL needs finite/],
  ['unknown socket', rs => { const r = rs[0]; (r.samples[firstId(r)].sockets as any).handR = {x: 0, y: 0, rotation: 0}; }, /unknown socket handR/],
  ['non-boolean ownership', rs => { const r = rs[0]; (r.samples[firstId(r)].ownership as any).leaf = 1; }, /ownership.leaf must be true or false/],
  ['missing calibration', rs => { delete rs[0].calibration; }, /sockets need calibration.revision/],
  ['duplicate record', rs => { rs.push(JSON.parse(JSON.stringify(rs[0]))); }, /duplicate record for this pass/],
  ['missing donor', rs => { rs.splice(rs.findIndex(r => r.pass === 'duck#0'), 1); }, /koala#1: donor results missing for duck#0/],
];
for (const [name, edit, expected] of cases) test(`rejects ${name}`, () => {
  const rs = fresh();
  edit(rs);
  redigest(rs);
  const e = errorsOf(rs);
  assert.ok(e.some(x => expected.test(x)), e.join('\n'));
  assert.equal(validateResults(m, rs, {allowMock: true}).results, undefined);
});

test('rejects a stale donor: the recipient was captured against different donor results', () => {
  const rs = fresh();
  const donor = rec(rs, 'duck#0');
  donor.samples[firstId(donor)].sockets!.gripR!.x += 1;   // donor re-captured after koala#1 was
  const e = errorsOf(rs);
  assert.ok(e.some(x => /results koala#1: inputDigest is stale/.test(x)), e.join('\n'));
  // duck#0 itself has no donors, so its own digest is still current.
  assert.ok(!e.some(x => /results duck#0:/.test(x)));
});

test('lookups refuse unvalidated results', () => {
  assert.throws(() => ownershipAt(fresh() as never, 'koala', 'leaf', 0), /Validate results/);
  assert.throws(() => socketAt({} as never, 'koala', 'gripR', 0), /Validate results/);
});

test('ownership and sockets come from the pass that captured the displayed sample', () => {
  const v = validateResults(m, fresh(), {allowMock: true}).results!;
  for (const f of [0, 100, 120, 153, 154, 200, 275, 276, 359]) {
    const s = sampleAt(m, 'koala', f);
    assert.equal(socketAt(v, 'koala', 'gripR', f).x, 470 + s.ms / 1000);
    assert.equal(ownershipAt(v, 'koala', 'leaf', f), s.ms >= 5100 && s.ms < 9200, `frame ${f} (${s.ms} ms)`);
  }
});

test('visibility is kept separate from logical ownership', () => {
  const rs = fresh();
  const r = rec(rs, 'koala#1');
  for (const s of Object.values(r.samples)) s.visible = {leaf: false};   // held but hidden behind the paw
  redigest(rs);
  const v = validateResults(m, rs, {allowMock: true}).results!;
  const f = 170;  // 5667 ms, Dozlo holds the leaf
  assert.equal(ownershipAt(v, 'koala', 'leaf', f), true);
});

test('gripWorld: the mirror is applied once, at the displayed actor transform', () => {
  const t = {x: 470, y: 400, rotation: 0.3};
  const plain = gripWorld(t, {x: 500, y: 640, scale: 1}, 644);
  const w = localToWorld(t, {x: 500, y: 640, scale: 1}, 644);
  assert.deepEqual([plain.x, plain.y], [w.x, w.y]);
  assert.ok(Math.abs(plain.rotation - 0.3) < 1e-12);
  const flipped = gripWorld(t, {x: 700, y: 650, scale: 0.5, flipX: true}, 669);
  assert.equal(flipped.x, 700 - 0.5 * 110);
  assert.equal(flipped.y, 650 + 0.5 * (400 - 669));
  // A grip pointing right and slightly down (clockwise) points left and slightly down when mirrored.
  assert.ok(Math.abs(flipped.rotation - (Math.PI - 0.3)) < 1e-12);
  // gripR stays gripR: the suffix names the rig's hand, not a screen side.
  assert.ok(flipped.x < 700);
});

test('propPose: one transform owner that changes at transferMs; both grips touch from contactMs', () => {
  const v = validateResults(m, fresh(), {allowMock: true}).results!;
  const h = m.handoffs[0];   // duck -> koala, contact 3900, transfer 5100
  const placement = (a: ActorId) => a === 'koala' ? {x: 520, y: 640} : {x: 700, y: 650, flipX: true};
  const foot = (a: ActorId) => a === 'koala' ? 644 : 669;
  const side = () => 'gripR' as const;
  const at = (ms: number) => propPose(v, h, Math.ceil(ms * 30 / 1000), placement, foot, side);
  assert.deepEqual([at(3000).owner, at(3000).contact], ['duck', ['duck']]);
  assert.deepEqual([at(3900).owner, at(3900).contact], ['duck', ['duck', 'koala']]);
  assert.deepEqual([at(5050).owner, at(5050).contact], ['duck', ['duck', 'koala']]);
  assert.deepEqual([at(5100).owner, at(5100).contact], ['koala', ['koala']]);
  // Before transfer the pose is Dippa's mirrored grip; after it, Dozlo's.
  assert.ok(at(4000).pose.x < 700 && Math.abs(at(4000).pose.rotation - (Math.PI - 0.1)) < 1e-12);
  assert.ok(at(5100).pose.x > 520 && Math.abs(at(5100).pose.rotation - 0.1) < 1e-12);
});

test('the committed Mac integration fixture matches this plan and validates as a mock', () => {
  const dir = path.join(ROOT, 'fixtures', 'results', 'handoff');
  const manifest: FrameManifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  assert.deepEqual(manifest, JSON.parse(JSON.stringify(m)), 'regenerate with npm run example-results');
  const records = m.passes.map(p => JSON.parse(fs.readFileSync(path.join(dir, resultsFile(p.id)), 'utf8')) as NativeResults);
  assert.ok(records.every(r => r.mock === true));
  assert.deepEqual(validateResults(manifest, records, {allowMock: true}).errors, []);
  assert.ok(validateResults(manifest, records).errors.length > 0);
});

function supported() {
  const scene = fixture('handoff');
  scene.propOwners = {leaf:null};
  scene.performances = scene.performances!.filter(p=>p.id!=='dozlo.give_back');
  const give = scene.performances.find(p=>p.action==='give')!;
  give.support = {pickup:{ms:1281,x:670,y:498,rotation:0},setDown:{ms:7345,x:512,y:498,rotation:0}};
  return {scene,give};
}

test('off-grid world rests bracket a give in manifest, results and displayed samples',()=>{
  const {scene,give} = supported();
  const {manifest:m,diagnostics} = plan(scene,{fps:30,hz:12,adapters:adapters(),mode:'plan'});
  assert.ok(m,JSON.stringify(diagnostics));
  for (const actor of ['duck','koala'] as const) for(const t of Object.values(give.support!))
    assert.ok(m.actors[actor]!.samples.some(s=>s.ms===t.ms));
  const v=validateResults(m,mockResults(m,scene.propOwners!),{allowMock:true}).results!;
  for(const [frame,owner] of [[0,'world'],[38,'world'],[39,'duck'],[153,'koala'],[220,'koala'],[221,'world']] as const){
    const p=propPose(v,m.handoffs[0],frame,()=>({x:0,y:0}),()=>0,()=> 'gripR');
    assert.equal(p.owner,owner);
    if(owner==='world'){
      assert.deepEqual(p.contact,[]);
      assert.equal(p.pose.x,frame<40?670:512);
    }
    for(const actor of ['duck','koala'] as const)assert.equal(ownershipAt(v,actor,'leaf',frame),owner===actor);
  }
});

test('supported gives reject conflicting initial ownership, bad timing and malformed world poses',()=>{
  for(const change of ['owned','late','early','nan','production']){
    const {scene,give}=supported();
    if(change==='owned')scene.propOwners!.leaf='duck';
    if(change==='late')give.support!.pickup.ms=3901;
    if(change==='early')give.support!.setDown!.ms=5100;
    if(change==='nan')give.support!.pickup.x=NaN;
    const result=plan(scene,{fps:30,hz:12,adapters:adapters(),mode:change==='production'?'production':'plan'});
    assert.ok(result.diagnostics.some(d=>d.field==='support'),change);
  }
});
