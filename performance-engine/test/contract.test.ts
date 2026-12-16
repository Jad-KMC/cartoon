import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {execFileSync} from 'node:child_process';
import {CONTRACT} from '../src/contract';
import {ROOT} from './helpers';

// The git checkout holding the pinned rig revisions (the QA script sets REPO_ROOT for staged copies).
const REPO = process.env.REPO_ROOT ?? path.join(ROOT, '..');

const inv = (rig: string) => JSON.parse(fs.readFileSync(path.join(ROOT, 'contract', 'inventory', rig + '.json'), 'utf8'));

for (const rig of ['koala', 'duck'] as const) test(`${rig}: contract agrees with the RML inventory`, () => {
  const c = CONTRACT.rigs[rig], i = inv(rig);
  assert.equal(i.revision, c.revision);
  assert.deepEqual([i.artboard.width, i.artboard.height], [c.artboard.width, c.artboard.height]);
  for (const cap of c.capabilities) {
    if (cap.status === 'proposed') {
      // A proposed control must not already exist under that name (it would be wired).
      assert.ok(!(cap.nativeProperty && i.inputs[cap.nativeProperty]?.layer), `${cap.channel} is wired but marked proposed`);
      continue;
    }
    const bound = (prop: string) => i.dataBindings?.some((b: {property: string}) => b.property === prop);
    if (cap.nativeProperty === null) {
      // Adapter-owned (e.g. Dippa gaze -> four pupil offsets): every property it writes must exist and be bound.
      assert.ok(cap.status !== 'verified' || cap.nativeProperties?.length, `${cap.channel}: verified without native properties`);
      assert.ok(cap.nativeProperties?.length, `${cap.channel}: ${cap.status} but names no native properties`);
      for (const prop of cap.nativeProperties!) assert.ok(i.inputs[prop] && (i.inputs[prop].layer || bound(prop)), `${cap.channel}: ${prop} is not driven`);
      continue;
    }
    const input = i.inputs[cap.nativeProperty!];
    assert.ok(input && (input.layer || (cap.kind === 'continuous' && bound(cap.nativeProperty!))),
      `${cap.channel}: ${cap.nativeProperty} is not driven by a state machine layer or data binding`);
    if (cap.kind === 'discrete' && cap.channel !== 'mouth')
      for (const [name, v] of Object.entries(cap.values!)) assert.ok(String(v) in input.values, `${cap.channel}.${name}=${v} has no state`);
  }
});

test('koala handPose exists in the ViewModel but no layer reads it, so the contract does not offer it', () => {
  const i = inv('koala');
  assert.ok(i.inputs.handPose);
  assert.equal(i.inputs.handPose.layer, null);
  assert.ok(!CONTRACT.rigs.koala.capabilities.some(c => c.nativeProperty === 'handPose'));
});

test('limb IK targets are keyed by every action (dynamic reach must blend, not replace)', () => {
  for (const [rig, target] of [['koala', 'HandTargetR'], ['duck', 'WingTargetR']]) {
    const ik = inv(rig).ikChains.find((c: {target: string}) => c.target === target);
    assert.ok(ik.targetKeyedBy.length >= 9);
  }
});

test('inventory files are up to date with the pinned RML', {skip: !hasObjects()}, () => {
  const tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'inv-'));
  for (const rig of ['koala', 'duck']) {
    const rev = CONTRACT.rigs[rig as 'koala'].revision;
    execFileSync('python3', ['-I', path.join(ROOT, '..', 'tools', 'rig_inventory.py'), '--from-git', `${rev}:rive-projects/${rig}/scene.rml`, path.join(tmp, rig + '.json'), '--rig', rig],
      {cwd: REPO, stdio: 'pipe'});
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(tmp, rig + '.json'), 'utf8')), inv(rig));
  }
});

function hasObjects() {
  try {
    for (const rig of ['koala', 'duck'] as const) execFileSync('git', ['-C', REPO, 'cat-file', '-e', CONTRACT.rigs[rig].revision + '^{commit}'], {stdio: 'pipe'});
    return true;
  } catch { return false; }
}
