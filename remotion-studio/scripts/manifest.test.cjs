// The wired pipeline (one frame manifest per scene) against the accepted pipeline fb18c1a,
// which ../performance-engine/scripts/stage-oracle.sh stages from git as an independent oracle.
// Native capture runs against a fake `rive` that records the command bytes it receives.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {PNG} = require('pngjs');
const {captureFile, captures, planScene, tick, ownsProp} = require('../.rig/lib/rig');
const {loadCapture} = require('../.rig/lib/capture-load');
const {sampleAt, ownershipAt, validateResults, ownerAtMs} = require('@wattle/performance-engine');
const {render} = require('./capture.cjs');

const ENGINE = path.resolve(__dirname, '../../performance-engine');
const ORACLE = path.join(ENGINE, '.oracle/remotion-studio');
if (!fs.existsSync(path.join(ORACLE, '.rig/lib/rig.js'))) throw Error('Oracle missing: npm --prefix ../performance-engine run oracle');
assert.equal(fs.readFileSync(path.join(ENGINE, '.oracle/REVISION'), 'utf8').trim(), 'fb18c1afd1ba0edc2f3f03b07a747f8700f13a83', 'oracle must be pipeline fb18c1a');
const o = require(path.join(ORACLE, '.rig/lib/rig.js'));
const oCommands = require(path.join(ORACLE, 'scripts/capture.cjs')).commands;
const FPS = 30, HZ = 12;
const fixture = n => JSON.parse(fs.readFileSync(path.join(ENGINE, 'fixtures/scenes', n + '.json'), 'utf8'));
const strip = s => { s = JSON.parse(JSON.stringify(s)); for (const k of ['performanceVersion','seed','markers','propOwners','performances']) delete s[k]; return s; };
const keys = [{sec:0,locomotion:'walk_calm'},{sec:3.2,locomotion:'idle_stand'},{sec:8,locomotion:'reach_grab'}].map(k=>({...k,x:360,y:700}));
const legacyScenes = [
  {id:'pipeline_test',durationSec:12,backgroundPath:'bg.png',characters:{koala:keys,duck:keys.slice(0,1)}},
  ...['drawing','interruption','handoff'].map(n => ({...strip(fixture(n)), backgroundPath:'bg.png', props:[]})),
];
let checks = 0;

// 1. Pure wiring: frame selection, capture data, command bytes and file lookup.
for (const scene of legacyScenes) {
  const m = planScene(scene, FPS, HZ);
  assert.equal(m.route, 'legacy');
  for (const id of ['koala','duck']) {
    const legacy = o.captures(scene, id, FPS, HZ);
    assert.deepEqual(captures(scene, id, FPS, HZ), legacy, scene.id + ' ' + id + ' samples');
    const passes = m.passes.filter(p => p.actor === id);
    assert.equal(passes.length, 1);
    assert.equal(m.actors[id].commands[passes[0].id], oCommands(legacy), scene.id + ' ' + id + ' command bytes');
    for (let f = 0; f < m.durationFrames; f++) {
      const old = o.tick(scene, id, f, FPS, HZ);
      assert.equal(Math.round(tick(scene, id, f, FPS, HZ).sec * 1000), Math.round(old.sec * 1000));
      assert.equal(tick(scene, id, f, FPS, HZ).key, old.key);
      for (const fg of [false, true])
        assert.equal(captureFile(m, id, f, fg), ['captures', scene.id, id, (fg ? 'front-' : '') + Math.round(old.sec * 1000) + '.png'].join('/'));
      checks++;
    }
  }
}

// 2. An off-grid boundary the old tick() misses. Plan mode only: headTilt is not verified,
//    so production planning (and capture) must refuse it.
const tilt = {id:'nod',actor:'koala',start:{atMs:1090},durationMs:400,action:'gesture',overrides:[{channel:'headTilt',value:0.2}]};
const offGrid = {id:'off_grid',durationSec:3,backgroundPath:'bg.png',
  characters:{koala:[{sec:0,x:500,y:640,locomotion:'idle_stand'}],duck:[{sec:0,x:800,y:650,locomotion:'idle_stand'}]},
  performanceVersion:1,seed:1,performances:[tilt]};
const og = planScene(offGrid, FPS, HZ, 'plan');
assert.equal(Math.round(o.tick(offGrid,'koala',33,FPS,HZ).sec*1000), 1083);
assert.equal(captureFile(og,'koala',33), 'captures/off_grid/koala/1090.png');
assert.equal(captureFile(og,'koala',32), 'captures/off_grid/koala/1000.png');
// 1083 ms is never displayed (frame 32 = 1067 ms shows 1000, frame 33 = 1100 ms shows 1090), so it is not captured.
assert.match(og.actors.koala.commands['koala#0'], /screenshot 1000\.png\nadvance 90ms\ndata headTilt=0\.2\nadvance 0ms\nscreenshot 1090\.png\n/);
assert.doesNotMatch(og.actors.koala.commands['koala#0'], /screenshot 1083\.png/);
assert.throws(() => planScene(offGrid, FPS, HZ), /E_UNSUPPORTED|not verified|production/);

// 3. Native capture through the fake rive, in manifest pass order.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'manifest-capture-'));
const log = path.join(tmp, 'rive-log.jsonl');
const original = process.cwd();
try {
  fakeRive(tmp);
  process.env.PATH = path.join(tmp, 'bin') + path.delimiter + process.env.PATH;
  process.env.FAKE_RIVE_LOG = log;
  process.chdir(path.join(tmp, 'studio'));

  // 3a. Legacy scene with a held prop: bytes sent to rive, files on disk, ownership lookups.
  const held = {};
  o.captures(legacyScenes[0], 'koala', FPS, HZ).forEach((s, i) => { held[s.ms] = i % 4 === 1; });
  process.env.FAKE_HELD = JSON.stringify({koala: held});
  const withProp = {...legacyScenes[0], props:[{id:'feather',spritePath:'feather.png',heldBy:'koala',keyframes:[{sec:0,x:400,y:500}]}]};
  render({fps:FPS, scenes:[withProp]});
  const calls = readLog();
  assert.deepEqual(calls.map(c => c.actor), ['koala','koala','koala','duck','duck']);  // black, white, probe; black, white
  assert.equal(calls[0].commands, oCommands(o.captures(withProp,'koala',FPS,HZ)));
  // Replay identity: the black and white mattes and the ownership/marker pass get the identical
  // ordered stream of data writes, advances and screenshots.
  assert.equal(calls[1].commands, calls[0].commands);
  assert.equal(calls[2].commands, calls[0].commands);
  assert.equal(calls[4].commands, calls[3].commands);
  assert.equal(calls[3].commands, oCommands(o.captures(withProp,'duck',FPS,HZ)));
  const loaded = loadSync(withProp);
  for (let f = 0; f < loaded.manifest.durationFrames; f++) for (const id of ['koala','duck']) {
    for (const fg of id === 'koala' ? [false, true] : [false])
      assert.ok(fs.existsSync(path.join('public', captureFile(loaded.manifest, id, f, fg))), `frame ${f} ${id}`);
  }
  for (let f = 0; f < loaded.manifest.durationFrames; f++)
    assert.equal(ownershipAt(loaded.results,'koala','feather',f), o.ownsProp(withProp,'koala',f,FPS,HZ,held), `ownership frame ${f}`);
  assert.equal(ownsProp(withProp,'koala',100,FPS,HZ,held), o.ownsProp(withProp,'koala',100,FPS,HZ,held));

  // 3b. Stale capture: changing the scene after capture is refused before any lookup.
  assert.rejects(loadCapture({...withProp, durationSec: 11}, FPS, HZ, readPublic), /Stale capture/);

  // 3c. Off-grid boundary end to end: the 1090 ms frame is captured and found.
  fs.writeFileSync(log, '');
  render({fps:FPS, scenes:[offGrid]}, {mode:'plan'});
  assert.ok(fs.existsSync('public/captures/off_grid/koala/1090.png'));
  assert.match(readLog()[0].commands, /screenshot 1090\.png/);
  assert.throws(() => render({fps:FPS, scenes:[offGrid]}), /headTilt|E_UNSUPPORTED/);

  // 3d. Transfers both ways: passes run donor-first, each replays from 0, results validate.
  fs.writeFileSync(log, '');
  const handoff = {...fixture('handoff'), backgroundPath:'bg.png', props:[{id:'leaf',spritePath:'feather.png',keyframes:[{sec:0,x:700,y:560}]}]};
  render({fps:FPS, scenes:[handoff]}, {mode:'plan'});
  const passCalls = readLog().filter((_, i) => i % 2 === 0);   // black pass of each (no props held: no probe)
  const hm = JSON.parse(fs.readFileSync('public/captures/fixture_handoff/manifest.json','utf8'));
  assert.deepEqual(hm.passes.map(p => p.id), ['koala#0','duck#0','koala#1','duck#1']);
  assert.deepEqual(passCalls.map(c => c.actor), hm.passes.map(p => p.actor));
  // Rive receives the manifest commands through matte.cjs, which adds the warmup screenshots
  // the production bill needs (beakPhoneme >= 7: performance scenes rest Dippa on the approved bill).
  const {nativeBatch} = require('./matte.cjs');
  passCalls.forEach((c, i) => assert.equal(c.commands, nativeBatch(hm.actors[hm.passes[i].actor].commands[hm.passes[i].id])));
  for (const c of passCalls) assert.ok(!/^advance -/m.test(c.commands) && c.commands.startsWith('data '), 'replays from 0');
  for (const f of ['koala.0','duck.0','koala.1','duck.1']) assert.ok(fs.existsSync(`public/captures/fixture_handoff/results/${f}.json`));
  const hl = loadSync(handoff);
  for (let f = 0; f < hl.manifest.durationFrames; f++) for (const id of ['koala','duck'])
    assert.ok(fs.existsSync(path.join('public', captureFile(hl.manifest, id, f))), `handoff frame ${f} ${id}`);
  assert.equal(sampleAt(hl.manifest,'koala',102).ms, 3400);   // approach boundary, off the 12 Hz grid

  // 3e. Many props per character (PIPE-PROPS): independently drawn props are tracked logically in
  // every pass's results, through every handoff, and Dippa can hold two at once.
  fs.writeFileSync(log, '');
  const two = JSON.parse(JSON.stringify(handoff));
  two.id = 'fixture_two_props';
  two.props.push({id:'pebble',spritePath:'feather.png',keyframes:[{sec:0,x:540,y:560}]});
  two.propOwners = {leaf:'duck', pebble:'koala'};
  two.performances.push({id:'dozlo.give_pebble',actor:'koala',start:{atMs:6000},durationMs:1000,action:'give',side:'L',prop:'pebble',to:'duck',approachStartMs:5600});
  render({fps:FPS, scenes:[two]}, {mode:'plan'});
  const tl = loadSync(two);
  for (let f = 0; f < tl.manifest.durationFrames; f++) for (const id of ['koala','duck']) for (const prop of ['leaf','pebble'])
    assert.equal(ownershipAt(tl.results,id,prop,f), ownerAtMs(tl.manifest,prop,sampleAt(tl.manifest,id,f).ms)===id, `${prop} ${id} frame ${f}`);
  const last = tl.manifest.durationFrames - 1;
  assert.ok(ownershipAt(tl.results,'duck','leaf',last) && ownershipAt(tl.results,'duck','pebble',last));
  // The pixel-measured heldBy route keeps one built-in prop per rig, and says why.
  const twoHeld = {...withProp, id:'two_held', props:[...withProp.props, {id:'stick',spritePath:'feather.png',heldBy:'koala',keyframes:[{sec:0,x:0,y:0}]}]};
  assert.throws(() => render({fps:FPS, scenes:[twoHeld]}), /one built-in prop sprite/);
  // Optional: keep the fake captures for a browser render check (remotion still --public-dir).
  if (process.env.KEEP_CAPTURES) fs.cpSync('public', process.env.KEEP_CAPTURES, {recursive:true});
} finally {
  process.chdir(original);
  fs.rmSync(tmp, {recursive:true, force:true});
}
console.log(`Manifest wiring matches pipeline fb18c1a on ${legacyScenes.length} legacy scenes (${checks} actor-frames); off-grid boundary, stale-capture refusal, two-way transfer capture and two-prop ownership passed`);

function readPublic(file) { return Promise.resolve(JSON.parse(fs.readFileSync(path.join('public', file), 'utf8'))); }
function loadSync(scene) {
  // loadCapture is async for fetch; with a synchronous reader it settles in microtasks. Mirror it here.
  const m = JSON.parse(fs.readFileSync(`public/captures/${scene.id}/manifest.json`,'utf8'));
  const records = m.passes.map(p => JSON.parse(fs.readFileSync(`public/captures/${scene.id}/results/${p.id.replace('#','.')}.json`,'utf8')));
  const {results, errors} = validateResults(m, records);
  assert.deepEqual(errors, []);
  return {manifest: m, results};
}
function readLog() { return fs.readFileSync(log,'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)); }

function fakeRive(root) {
  const png = (w, h) => { const p = new PNG({width:w,height:h}); p.data.fill(255); return PNG.sync.write(p); };
  for (const [id, names] of Object.entries({koala:['blue_feather.png','hand_relaxed.png','hand_grip_thumb_front.png'],
                                            duck:['prop_blue_triangle.png','wing_right.png','wing_arm_grip_thumb_front.png']})) {
    const dir = path.join(root, 'rive-projects', id);
    fs.mkdirSync(path.join(dir, 'assets'), {recursive:true});
    fs.writeFileSync(path.join(dir, 'rive.yaml'), 'name: ' + id + '\n');
    fs.writeFileSync(path.join(dir, 'scene.rml'), '<Artboard><Shape x="360" y="600" name="GroundShadow"><Ellipse/></Shape></Artboard>');
    for (const n of names) fs.writeFileSync(path.join(dir, 'assets', n), png(2, 2));
  }
  fs.mkdirSync(path.join(root, 'studio/public/assets'), {recursive:true});
  for (const n of ['bg.png','feather.png']) fs.writeFileSync(path.join(root, 'studio/public/assets', n), png(4, 4));
  fs.mkdirSync(path.join(root, 'bin'));
  const bin = path.join(root, 'bin/rive');
  fs.writeFileSync(bin, `#!/usr/bin/env node
const fs=require('fs');const {PNG}=require(${JSON.stringify(require.resolve('pngjs'))});
const actor=fs.readFileSync('rive.yaml','utf8').match(/name: (\\w+)/)[1];
const commands=fs.readFileSync(process.argv[3].slice(11),'utf8');
const n=(fs.existsSync('.calls')?+fs.readFileSync('.calls','utf8'):0)+1; fs.writeFileSync('.calls',String(n));
const probe=n===3, matte=probe?'000000':fs.readFileSync('scene.rml','utf8').match(/name="Matte".*?colorValue="FF(\\w{6})"/)[1];
fs.appendFileSync(process.env.FAKE_RIVE_LOG,JSON.stringify({actor,call:n,commands})+'\\n');
const held=JSON.parse(process.env.FAKE_HELD||'{}')[actor]||{};
for(const [,name] of commands.matchAll(/^screenshot (.+)$/gm)){
  const p=new PNG({width:720,height:720});const bg=parseInt(matte.slice(0,2),16);
  for(let i=0;i<p.data.length;i+=4){p.data[i]=p.data[i+1]=p.data[i+2]=bg;p.data[i+3]=255;}
  for(let y=300;y<400;y++)for(let x=300;x<400;x++){const i=4*(y*720+x);
    if(probe){p.data[i]=255;p.data[i+1]=held[name.slice(0,-4)]?255:0;p.data[i+2]=0;}else p.data[i]=p.data[i+1]=p.data[i+2]=128;}
  fs.writeFileSync(name,PNG.sync.write(p));
}
`);
  fs.chmodSync(bin, 0o755);
}
