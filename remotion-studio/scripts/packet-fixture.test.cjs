// Packet capture fixture (Astra section 7): the capture copy gets the capturePacket property, the seeded
// opening values, scripting and the script; the production rigs and the legacy path stay untouched.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const RIGS = path.resolve(__dirname, '../../rive-projects');
const attachPath = require.resolve('./packet/attach.cjs');
// The script nodes come from Astra's prototype; stand in a marker so the rest can be tested here.
require.cache[attachPath] = {id: attachPath, filename: attachPath, loaded: true,
  exports: {ready: true, attach: (source, {nextId}) => source.replace('</Artboard>', '<!-- script ' + nextId() + ' --></Artboard>')}};
const fixture = require('./packet-fixture.cjs');
const {nativeBatch, capture} = require('./matte.cjs');
const E = require('@wattle/performance-engine');

const rml = rig => fs.readFileSync(path.join(RIGS, rig, 'scene.rml'), 'utf8');
const instanceValue = (source, name) => {
  const id = new RegExp('<ViewModelPropertyNumber\\b[^>]*name="' + name + '"[^>]*id="([^"]+)"').exec(source)[1];
  return new RegExp('<ViewModelInstanceNumber propertyValue="([^"]*)" viewModelPropertyId="' + id + '"').exec(source)[1];
};

test('seeds the opening values and adds capturePacket on both rigs, ids above every existing id', () => {
  for (const [rig, seed] of [['koala', {calmIdle: 1, breath: 0.25, locomotionState: 0}], ['duck', {calmIdle: 1, tailWag: 0.5, beakPhoneme: 7}]]) {
    const source = rml(rig);
    const out = fixture.patchSource(source, seed);
    for (const [k, v] of Object.entries(seed)) assert.equal(instanceValue(out, k), String(v), rig + ' ' + k);
    const prop = /<ViewModelPropertyString name="capturePacket" id="0:(\d+)" \/>/.exec(out);
    assert.ok(prop, rig);
    const max = Math.max(...[...source.matchAll(/\bid="0:(\d+)"/g)].map(m => Number(m[1])));
    assert.equal(Number(prop[1]), max + 1);
    assert.match(out, new RegExp('<ViewModelInstanceString propertyValue="\\[\\]" viewModelPropertyId="0:' + prop[1] + '" />'));
    assert.match(out, new RegExp('<!-- script 0:' + (max + 2) + ' -->'));
    // Nothing else changes: removing the additions and the seeds gives back the rig.
    assert.equal(fixture.patchSource(source, {}).replace(/\n\s*<ViewModel(Property|Instance)String[^>]*>|<!-- script [^>]*-->/g, ''), source);
  }
});

test('unknown seeded or packet names fail before any native run', () => {
  assert.throws(() => fixture.patchSource(rml('koala'), {noSuchControl: 1}), /number property noSuchControl/);
  assert.throws(() => fixture.patchSource(rml('koala'), {calmIdle: 0}, 'data capturePacket=[["typo",1]]\n'), /number property typo/);
  assert.throws(() => fixture.patchSource(rml('koala'), {calmIdle: NaN}), /finite/);
  assert.throws(() => fixture.checkRun('Invalid capture field: typo', ''), /rejected/);
});

test('Metal warmup still triggers when the opening beakPhoneme is seeded or arrives in a packet', () => {
  const stream = 'advance 0ms\nscreenshot 0.png\n';
  assert.equal(nativeBatch(stream, {beakPhoneme: 3}), stream);
  assert.equal(nativeBatch(stream, {beakPhoneme: 7}).split('warmup').length - 1, 6);
  const later = stream + 'advance 1\ndata capturePacket=[["beakPhoneme",8]]\nadvance 0ms\nscreenshot 33.png\n';
  assert.equal(nativeBatch(later, {beakPhoneme: 0}).split('warmup').length - 1, 6);
});

test('attach.cjs adds packet.as and CapturePacket around the single artboard with fresh linked ids', () => {
  const stock = fs.readFileSync(attachPath, 'utf8');
  const m = {exports: {}};
  new Function('module', 'require', stock)(m, require);
  assert.equal(m.exports.ready, true);
  for (const rig of ['koala', 'duck']) {
    const source = rml(rig);
    const max = Math.max(...[...source.matchAll(/\bid="0:(\d+)"/g)].map(x => Number(x[1])));
    let next = max + 1;
    const issued = [];
    const out = m.exports.attach(source, {nextId: () => {
      const id = '0:' + next++;
      issued.push(id);
      return id;
    }});
    assert.deepEqual(issued, ['0:' + (max + 1), '0:' + (max + 2)], rig);
    const [assetId, drawableId] = issued;
    const asset = `<ScriptAsset file="packet.as" name="packet" id="${assetId}"/>`;
    const drawable = `<ScriptedDrawable scriptAssetId="${assetId}" id="${drawableId}" name="CapturePacket"/>`;
    const artboard = /<Artboard\b[^>]*>/.exec(source)[0];
    const at = out.indexOf(artboard);
    assert.ok(at >= 0, rig + ' artboard');
    assert.equal(out.slice(at - asset.length, at), asset, rig + ' ScriptAsset before Artboard');
    assert.equal(out.slice(at + artboard.length, at + artboard.length + drawable.length), drawable,
      rig + ' ScriptedDrawable after Artboard opening');
    assert.notEqual(assetId, drawableId, rig + ' separate ids');
    assert.equal(out.replace(asset, '').replace(drawable, ''), source, rig + ' only the script nodes change');
  }
  assert.throws(() => m.exports.attach('<Rive></Rive>', {nextId: () => '0:1'}), /Artboard/);
  assert.throws(() => m.exports.attach('<Artboard></Artboard><Artboard></Artboard>', {nextId: () => '0:1'}), /Artboard/);
});

test('matte capture replays a packet stream on a fixture copy (fake rive), and refuses one without its seed', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'packet-'));
  try {
    const bin = path.join(tmp, 'bin');
    fs.mkdirSync(bin);
    // Fake CLI: records what it was given, then writes each screenshot over the matte colour.
    fs.writeFileSync(path.join(bin, 'rive'), `#!/usr/bin/env node
const fs=require('fs'),{PNG}=require('pngjs');
const src=fs.readFileSync('scene.rml','utf8'), cmds=fs.readFileSync('frames.txt','utf8');
fs.appendFileSync(${JSON.stringify(path.join(tmp, 'log.json'))}, JSON.stringify({
  yaml:fs.readFileSync('rive.yaml','utf8'), script:fs.existsSync('packet.as'), packet:/name="capturePacket"/.test(src), cmds})+'\\n');
const white=src.includes('colorValue="FFFFFFFF"');
for (const m of cmds.matchAll(/^screenshot (.+)$/gm)) {
  const p=new PNG({width:720,height:720}); for(let i=0;i<p.data.length;i+=4){p.data.fill(white?255:0,i,i+3);p.data[i+3]=255;}
  fs.writeFileSync(m[1],PNG.sync.write(p));
}`);
    fs.chmodSync(path.join(bin, 'rive'), 0o755);
    const env = {PATH: bin + path.delimiter + process.env.PATH, NODE_PATH: path.resolve(__dirname, '../node_modules')};
    const samples = [0, 100, 200].map((ms, i) => ({ms, data: {calmIdle: 1, breath: i / 4}}));
    const {commands, seed} = E.serializePackets(samples);
    const dest = path.join(tmp, 'out');
    fs.mkdirSync(dest);
    const script = `const {capture}=require(${JSON.stringify(path.join(__dirname, 'matte.cjs'))});
      require.cache[${JSON.stringify(attachPath)}]={id:'a',filename:'a',loaded:true,exports:{ready:true,attach:s=>s}};
      capture(${JSON.stringify(path.join(RIGS, 'koala'))}, ${JSON.stringify(dest)}, ${JSON.stringify(commands)}, undefined, {seed:${JSON.stringify(seed)}});`;
    const run = spawnSync(process.execPath, ['-e', script], {env: {...process.env, ...env}, encoding: 'utf8'});
    assert.equal(run.status, 0, run.stderr);
    const log = fs.readFileSync(path.join(tmp, 'log.json'), 'utf8').trim().split('\n').map(JSON.parse);
    assert.equal(log.length, 2, 'black and white replays');
    for (const l of log) {
      assert.match(l.yaml, /^scripting: wasm$/m);
      assert.ok(l.script && l.packet);
      assert.equal(l.cmds, commands);
    }
    assert.deepEqual(fs.readdirSync(dest).sort(), ['0.png', '100.png', '200.png']);
    assert.throws(() => capture(path.join(RIGS, 'koala'), dest, commands), /packetSeed/);
  } finally {
    fs.rmSync(tmp, {recursive: true, force: true});
  }
});
