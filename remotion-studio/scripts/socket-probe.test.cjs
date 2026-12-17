const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {PNG} = require('pngjs');
const probe = require('./socket-probe.cjs');

const FIXTURE = path.resolve(__dirname, '../../performance-engine/fixtures/results/handoff/manifest.json');
const MAGENTA = [255, 0, 255];
const CYAN = [0, 255, 255];

function blank() {
  const png = new PNG({width: 720, height: 720});
  png.data.fill(0);
  return png;
}

function set(png, x, y, color) {
  const i = (y * png.width + x) * 4;
  png.data[i] = color[0];
  png.data[i + 1] = color[1];
  png.data[i + 2] = color[2];
  png.data[i + 3] = 255;
}

function square(png, left, top, color) {
  for (let dy = 0; dy < 7; dy++)
    for (let dx = 0; dx < 7; dx++) set(png, left + dx, top + dy, color);
}

function writePng(file, png) {
  fs.writeFileSync(file, PNG.sync.write(png));
}

test('socket measures magenta/cyan centroids and radians', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'socket-pixels-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));

  const flat = blank();
  square(flat, 100, 200, MAGENTA);
  square(flat, 124, 200, CYAN);
  const a = path.join(tmp, 'flat.png');
  writePng(a, flat);
  const s0 = probe.socket(a);
  assert.ok(Math.abs(s0.x - 103.5) < 1e-12);
  assert.ok(Math.abs(s0.y - 203.5) < 1e-12);
  assert.equal(s0.rotation, 0);

  // +y is down, so a downward pair is +pi/2 radians clockwise from +x.
  const down = blank();
  square(down, 100, 200, MAGENTA);
  square(down, 100, 224, CYAN);
  const b = path.join(tmp, 'down.png');
  writePng(b, down);
  const s1 = probe.socket(b);
  assert.ok(Math.abs(s1.rotation - Math.PI / 2) < 1e-12);

  // Integer-offset pair (20, 13): length 23.85 px is within the 24 px ±1.4 px check.
  const angled = blank();
  square(angled, 100, 200, MAGENTA);
  square(angled, 120, 213, CYAN);
  const c = path.join(tmp, 'angled.png');
  writePng(c, angled);
  const s2 = probe.socket(c);
  assert.ok(Math.abs(s2.rotation - Math.atan2(13, 20)) < 1e-12);
});

test('socket rejects missing and badly spaced markers', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'socket-errors-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));

  const missing = blank();
  square(missing, 100, 200, MAGENTA);
  const a = path.join(tmp, 'missing.png');
  writePng(a, missing);
  assert.throws(() => probe.socket(a), /Missing or ambiguous cyan marker/);

  const spaced = blank();
  square(spaced, 100, 200, MAGENTA);
  square(spaced, 130, 200, CYAN);
  const b = path.join(tmp, 'spaced.png');
  writePng(b, spaced);
  assert.throws(() => probe.socket(b), /Invalid marker spacing/);
});

test('measure replays fixture manifest commands with socketPass 1 and 2 on synthetic pixels', t => {
  const manifest = JSON.parse(fs.readFileSync(FIXTURE, 'utf8'));
  const pass = manifest.passes.find(p => p.id === 'koala#0');
  assert.ok(pass, 'fixture pass koala#0');
  const batch = manifest.actors.koala.commands[pass.id];
  assert.equal(typeof batch, 'string');
  const samples = manifest.actors.koala.samples.filter(s => s.pass === pass.id);
  assert.ok(samples.length >= 2);
  const chosen = [samples[0], samples[samples.length - 1]];

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'socket-probe-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  const root = path.join(tmp, 'rigs');
  const rig = path.join(root, 'koala');
  const rml = '<Rive><ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="0:69"/></Rive>\n';
  fs.mkdirSync(path.join(rig, 'assets'), {recursive: true});
  fs.writeFileSync(path.join(rig, 'scene.rml'), rml);

  const expected = {};
  expected[chosen[0].file] = {
    gripR: {x: 303.5, y: 203.5, rotation: 0},
    gripL: {x: 103.5, y: 403.5, rotation: 0},
  };
  expected[chosen[1].file] = {
    gripR: {x: 303.5, y: 203.5, rotation: Math.PI / 2},
    gripL: {x: 103.5, y: 403.5, rotation: -Math.PI / 2},
  };
  const specFile = path.join(tmp, 'spec.json');
  fs.writeFileSync(specFile, JSON.stringify(expected));
  const invocationsFile = path.join(tmp, 'invocations.jsonl');

  const fakeRive = path.join(tmp, 'fake-rive.cjs');
  fs.writeFileSync(fakeRive, `#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const {PNG} = require(${JSON.stringify(require.resolve('pngjs'))});
const spec = JSON.parse(fs.readFileSync(${JSON.stringify(specFile)}, 'utf8'));
const cwd = process.cwd();
const commands = fs.readFileSync(path.join(cwd, 'commands.txt'), 'utf8');
fs.appendFileSync(${JSON.stringify(invocationsFile)}, JSON.stringify({
  cwd: path.basename(cwd), args: process.argv.slice(2), commands
}) + '\\n');
const match = /propertyValue="([12])" viewModelPropertyId="0:69"/.exec(fs.readFileSync('scene.rml', 'utf8'));
if (!match) throw Error('Expected marker socketPass instance');
const socketName = match[1] === '1' ? 'gripR' : 'gripL';
function draw(png, cx, cy, color) {
  const left = Math.round(cx - 3.5), top = Math.round(cy - 3.5);
  for (let dy = 0; dy < 7; dy++) for (let dx = 0; dx < 7; dx++) {
    const i = ((top + dy) * png.width + left + dx) * 4;
    png.data[i] = color[0]; png.data[i + 1] = color[1]; png.data[i + 2] = color[2]; png.data[i + 3] = 255;
  }
}
for (const shot of commands.matchAll(/^screenshot (.+)$/gm)) {
  const pose = spec[shot[1]];
  if (!pose) continue;
  const t = pose[socketName];
  const png = new PNG({width: 720, height: 720});
  png.data.fill(0);
  draw(png, t.x, t.y, [255, 0, 255]);
  draw(png, t.x + 24 * Math.cos(t.rotation), t.y + 24 * Math.sin(t.rotation), [0, 255, 255]);
  fs.writeFileSync(path.join(cwd, shot[1]), PNG.sync.write(png));
}
`, {mode: 0o755});

  const work = path.join(tmp, 'work');
  const measure = probe.measure(manifest, pass, work, {root, rive: fakeRive});
  assert.equal(typeof measure, 'function');
  assert.equal(measure.revision, createHash('sha256').update(rml).digest('hex'));

  for (const sample of chosen) {
    const result = measure(sample);
    assert.deepEqual(Object.keys(result), ['sockets']);
    assert.deepEqual(Object.keys(result.sockets).sort(), ['gripL', 'gripR']);
    for (const name of ['gripR', 'gripL']) {
      const got = result.sockets[name], want = expected[sample.file][name];
      assert.ok(Math.abs(got.x - want.x) < 1e-9, name + ' x ' + got.x + ' vs ' + want.x);
      assert.ok(Math.abs(got.y - want.y) < 1e-9, name + ' y ' + got.y + ' vs ' + want.y);
      assert.ok(Math.abs(got.rotation - want.rotation) < 1e-9, name + ' rotation ' + got.rotation);
    }
  }

  for (const side of ['socket-R', 'socket-L']) {
    const value = side === 'socket-R' ? '1' : '2';
    assert.equal(fs.readFileSync(path.join(work, side, 'scene.rml'), 'utf8'),
      rml.replace('propertyValue="0"', 'propertyValue="' + value + '"'));
  }
  assert.equal(fs.readFileSync(path.join(rig, 'scene.rml'), 'utf8'), rml);

  const runs = fs.readFileSync(invocationsFile, 'utf8').trim().split('\n').map(JSON.parse);
  assert.equal(runs.length, 2);
  assert.deepEqual(runs.map(r => r.cwd).sort(), ['socket-L', 'socket-R']);
  for (const run of runs) assert.deepEqual(run.args, ['.', '--commands=commands.txt']);
  assert.ok(runs.every(r => r.commands === batch));

  const revision = createHash('sha256').update(rml).digest('hex');
  assert.equal(probe.calibrationRevision('koala', root), revision);
  assert.match(revision, /^[0-9a-f]{64}$/);
  assert.equal(probe.calibration('koala', root).revision, revision);
});

test('measure rejects a batch that already drives socketPass', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'socket-socketpass-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  const root = path.join(tmp, 'rigs');
  fs.mkdirSync(path.join(root, 'duck'), {recursive: true});
  fs.writeFileSync(path.join(root, 'duck', 'scene.rml'), '<Rive/>\n');
  const manifest = {
    actors: {
      duck: {
        commands: {'duck#0': 'data socketPass=0\nscreenshot 0.png\n'},
        samples: [{id: 'duck@0', file: '0.png', pass: 'duck#0'}],
      },
    },
  };
  assert.throws(
    () => probe.measure(manifest, {id: 'duck#0', actor: 'duck'}, path.join(tmp, 'work'), {root, rive: 'false'}),
    /already set socketPass/,
  );
});
