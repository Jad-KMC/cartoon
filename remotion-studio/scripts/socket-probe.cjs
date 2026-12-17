// Measure production grip sockets from two marker replays. The production rigs expose a
// numeric ViewModel input `socketPass`: 0 = beauty, 1 = gripR markers, 2 = gripL markers.
// Marker colours/order and the 7 px squares 24 px apart match tools/native/transfer.py
// (`FFFF00FF` magenta first, `FF00FFFF` cyan second; RGB scan magenta then cyan).
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {spawnSync} = require('node:child_process');
const {PNG} = require('pngjs');

const RIG_ROOT = path.resolve(__dirname, '../../rive-projects');
const SOCKET_PASS = Object.freeze({beauty: 0, gripR: 1, gripL: 2});
const MARKER_SPACING = 24;
const SPACING_TOLERANCE = 1.4;

function project(actor, root = RIG_ROOT) {
  if (typeof actor !== 'string' || !/^[a-z0-9_-]+$/.test(actor))
    throw Error('Unsafe rig actor ' + actor);
  return path.join(root, actor);
}

/** SHA-256 of the rig RML (`scene.rml`), the calibration revision for measured sockets. */
function calibrationRevision(actor, root = RIG_ROOT) {
  const file = path.join(project(actor, root), 'scene.rml');
  return createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function calibration(actor, root = RIG_ROOT) {
  return {revision: calibrationRevision(actor, root), method: 'Rive two-marker 24px gripR/gripL'};
}

/** Measure one marker PNG. Returns artboard px and rotation in radians (clockwise from +x). */
function socket(file, scale = 1) {
  assert.ok(Number.isFinite(scale) && scale > 0, 'Invalid marker scale ' + scale);
  const {width, height, data} = PNG.sync.read(fs.readFileSync(file));
  assert.equal(width, 720, 'Expected 720x720 socket replay ' + file);
  assert.equal(height, 720, 'Expected 720x720 socket replay ' + file);
  const marks = [[0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < data.length; i += 4) {
    // Exact RGB match for magenta (255,0,255) or cyan (0,255,255); alpha is ignored as in transfer.py.
    if (data[i + 2] !== 255 || data[i] + data[i + 1] !== 255 || ![0, 255].includes(data[i])) continue;
    const mark = marks[data[i] === 255 ? 0 : 1], px = i / 4;
    mark[0] += px % width + .5;
    mark[1] += Math.floor(px / width) + .5;
    mark[2]++;
  }
  const min = 20 * scale * scale, max = 70 * scale * scale;
  const [[mx, my, mn], [cx, cy, cn]] = marks;
  assert.ok(mn >= min && mn <= max, 'Missing or ambiguous magenta marker ' + file + ' (' + mn + ' px)');
  assert.ok(cn >= min && cn <= max, 'Missing or ambiguous cyan marker ' + file + ' (' + cn + ' px)');
  const x = mx / mn, y = my / mn, u = cx / cn, v = cy / cn;
  const spacing = Math.hypot(u - x, v - y);
  assert.ok(Math.abs(spacing - MARKER_SPACING * scale) < SPACING_TOLERANCE,
    'Invalid marker spacing ' + spacing.toFixed(3) + ' px in ' + file);
  return {x, y, rotation: Math.atan2(v - y, u - x)};
}

function replay(actor, pass, workDir, root, rive, side, value, batch, seed) {
  if (/^data\s+socketPass\b/m.test(batch))
    throw Error('Manifest commands already set socketPass; cannot replay exactly for ' + pass.id);
  const cwd = path.join(workDir, 'socket-' + side);
  fs.cpSync(project(actor, root), cwd, {recursive: true});
  // An extra CLI data command changes the initial pose on Rive 1.14.
  // Select the pass on a disposable instance, then replay the identical
  // beauty commands, including the studio's Metal warmup screenshots.
  const file = path.join(cwd, 'scene.rml');
  const source = fs.readFileSync(file, 'utf8');
  const neutral = 'propertyValue="0" viewModelPropertyId="0:69"';
  assert.equal(source.split(neutral).length, 2, 'Expected one neutral socketPass instance');
  let marked = source.replace(neutral, `propertyValue="${value}" viewModelPropertyId="0:69"`);
  // Packet timing (Astra section 7): the same capture fixture as the beauty pass, so timing matches.
  const fixture = require('./packet-fixture.cjs');
  if (seed) {
    marked = fixture.patchSource(marked, seed, batch);
    fixture.prepareDir(cwd);
  } else if (fixture.isPacket(batch)) throw Error('Packet commands need the track\'s packetSeed for ' + pass.id);
  fs.writeFileSync(file, marked);
  fs.writeFileSync(path.join(cwd, 'commands.txt'), require('./matte.cjs').nativeBatch(batch, seed));
  const run = spawnSync(rive, ['.', '--commands=commands.txt'], {
    cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
  });
  if (run.error) throw run.error;
  if (run.status !== 0 || /^err /m.test(run.stdout))
    throw Error(run.stderr + run.stdout || 'Marker replay failed for ' + pass.id + ' socketPass=' + value);
  if (seed) fixture.checkRun(run.stdout, run.stderr);
  return cwd;
}

/**
 * Replay a pass's manifest commands twice (socketPass 1 for gripR, 2 for gripL) and return
 * a sample measurer producing the results v1 shape: `{sockets: {gripR, gripL}}`.
 * Optional `opts.root` / `opts.rive` exist for tests; production callers pass three args.
 */
function measure(manifest, pass, workDir, opts = {}) {
  const root = opts.root ?? RIG_ROOT;
  const rive = opts.rive ?? 'rive';
  if (!pass || typeof pass !== 'object') throw Error('Missing pass');
  const track = manifest?.actors?.[pass.actor];
  const batch = track?.commands?.[pass.id];
  if (typeof batch !== 'string' || !batch) throw Error('No manifest commands for pass ' + pass.id);
  fs.mkdirSync(workDir, {recursive: true});
  const dirs = {
    gripR: replay(pass.actor, pass, workDir, root, rive, 'R', SOCKET_PASS.gripR, batch, track.packetSeed),
    gripL: replay(pass.actor, pass, workDir, root, rive, 'L', SOCKET_PASS.gripL, batch, track.packetSeed),
  };
  const measured = sample => {
    if (!sample || typeof sample.file !== 'string' || path.basename(sample.file) !== sample.file)
      throw Error('Invalid socket sample file ' + sample?.file);
    return {
      sockets: {
        gripR: socket(path.join(dirs.gripR, sample.file)),
        gripL: socket(path.join(dirs.gripL, sample.file)),
      },
    };
  };
  measured.revision = calibrationRevision(pass.actor, root);
  return measured;
}

module.exports = {measure, socket, project, calibrationRevision, calibration, SOCKET_PASS};
