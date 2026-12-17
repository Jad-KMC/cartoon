// Standalone native QA replay for section 4 (production grips, reach and sockets).
// Run from the repository root:
//   node remotion-studio/scripts/grip-review.cjs
// Only this script's outputs are written:
//   docs/native/grips/reach.mp4, sockets.png, report.json
// Disposable captures and cold-replay folders stay under build/grip-review/.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {PNG} = require('pngjs');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRATCH = path.join(ROOT, 'build', 'grip-review');
const OUT = path.join(ROOT, 'docs', 'native', 'grips');
const RIG_ROOT = path.join(ROOT, 'rive-projects');
const FFMPEG_DIR = path.join(ROOT, 'remotion-studio', 'node_modules', '@remotion', 'compositor-darwin-arm64');

const {capture: matteCapture} = require('./matte.cjs');
const socketProbe = require('./socket-probe.cjs');

const ACTORS = ['koala', 'duck'];
const SIDES = ['R', 'L'];
const SOCKET_NAMES = {R: 'gripR', L: 'gripL'};
const ACTIONS = ['idle', 'wave'];

const HZ = 12;
const FPS = 30;
const SWEEP_N = 24;
const SOCKET_N = 12;
const SWEEP_FRAMES = 60; // 24 samples at 12 Hz displayed at 30 fps = 2 s
const TITLE_FRAMES = 30;
const KEY_GALLERY_FRAMES = 45;
const SOCKET_LIMIT_PX = 1.5;
const MARKER_SPACING = 24;
const NEUTRAL_INDICES = [0, 2, 5, 8, 11, 14, 17, 20, 23];

const RIGS = {
  koala: {
    wave: 3,
    phoneme: 'mouthPhoneme',
    phonemeValue: 0,
    // Outward from the neutral reach targets (450,514) and (266,514).
    targets: {R: [491, 418], L: [222, 425]},
  },
  duck: {
    wave: 7,
    phoneme: 'beakPhoneme',
    phonemeValue: 7,
    // Outward from the neutral reach targets (422,516) and (274,512).
    targets: {R: [506, 372], L: [190, 320]},
  },
};

const REQUIRED_PROPS = [
  'reachRX', 'reachRY', 'reachRWeight',
  'reachLX', 'reachLY', 'reachLWeight',
  'gripR', 'gripL', 'hideNativeProps', 'socketPass',
];

function sha256File(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function sha256Text(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

function rel(file) {
  return path.relative(ROOT, file).split(path.sep).join('/');
}

function round6(value) {
  return Math.round(value * 1e6) / 1e6;
}

function pad3(value) {
  return String(value).padStart(3, '0');
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function smooth(t) {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
}

function sampleMs(index) {
  return Math.round(index * 1000 / HZ);
}

function wrapAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function sweepWeight(index) {
  if (index <= 1) return 0;
  if (index <= 5) return round6(0.5 * smooth((index - 1) / 4));
  if (index <= 6) return 0.5;
  if (index <= 10) return round6(0.5 + 0.5 * smooth((index - 6) / 4));
  if (index <= 12) return 1;
  if (index <= 16) return round6(1 - 0.5 * smooth((index - 12) / 4));
  if (index <= 17) return 0.5;
  if (index <= 21) return round6(0.5 * (1 - smooth((index - 17) / 4)));
  return 0;
}

function legacyData(actor, locomotionState) {
  const rig = RIGS[actor];
  return {
    locomotionState,
    emotionState: 0,
    outfitId: 0,
    [rig.phoneme]: rig.phonemeValue,
  };
}

function controlsData(actor, {
  locomotionState,
  hideNativeProps = 1,
  reachRWeight = 0,
  reachLWeight = 0,
  gripR = -1,
  gripL = -1,
}) {
  const rig = RIGS[actor];
  const target = rig.targets;
  return {
    ...legacyData(actor, locomotionState),
    reachRX: target.R[0],
    reachRY: target.R[1],
    reachRWeight: round6(reachRWeight),
    reachLX: target.L[0],
    reachLY: target.L[1],
    reachLWeight: round6(reachLWeight),
    gripR,
    gripL,
    hideNativeProps,
  };
}

function actionState(actor, action) {
  return action === 'idle' ? 0 : RIGS[actor].wave;
}

function serialize(samples, shoot = () => true) {
  const lines = ['advance 0ms'];
  let last = 0;
  for (let index = 0; index < samples.length; index++) {
    const sample = samples[index];
    if (sample.ms > last) lines.push(`advance ${sample.ms - last}ms`);
    // Dirty both IK constraints even on a stationary target. This untimed
    // strength is below float32 position precision. Restore the exact
    // requested weight before any screenshot or timed advance.
    lines.push('data reachRWeight=1e-30', 'data reachLWeight=1e-30', 'advance 0ms');
    for (const [key, value] of Object.entries(sample.data)) lines.push(`data ${key}=${value}`);
    lines.push('advance 0ms');
    if (shoot(sample, index)) lines.push(`screenshot ${sample.file}`);
    last = sample.ms;
  }
  return lines.join('\n') + '\n';
}

function validateRig(actor) {
  const project = path.join(RIG_ROOT, actor);
  const scene = path.join(project, 'scene.rml');
  const rml = fs.readFileSync(scene, 'utf8');
  for (const name of REQUIRED_PROPS) {
    if (!rml.includes(`name="${name}"`)) throw Error(`${actor}: production rig is missing ViewModel input ${name}`);
  }
  return {project, revision: sha256File(scene)};
}

function buildSweepSamples(actor, side, action, weights) {
  const state = actionState(actor, action);
  return weights.map((weight, index) => {
    const data = controlsData(actor, {
      locomotionState: state,
      hideNativeProps: 1,
      reachRWeight: side === 'R' ? weight : 0,
      reachLWeight: side === 'L' ? weight : 0,
      gripR: -1,
      gripL: -1,
    });
    return {
      id: `${actor}@${sampleMs(index)}`,
      ms: sampleMs(index),
      file: `s${pad3(index)}.png`,
      data,
    };
  });
}

function buildLiveSamples(actor, action) {
  const state = actionState(actor, action);
  const data = controlsData(actor, {locomotionState: state, hideNativeProps: 0});
  return Array.from({length: SWEEP_N}, (_, index) => ({
    id: `${actor}@${sampleMs(index)}`,
    ms: sampleMs(index),
    file: `s${pad3(index)}.png`,
    data,
  }));
}

function buildNeutralSamples(actor, action) {
  const state = actionState(actor, action);
  const data = controlsData(actor, {
    locomotionState: state,
    hideNativeProps: 0,
    reachRWeight: 0,
    reachLWeight: 0,
    gripR: -1,
    gripL: -1,
  });
  return Array.from({length: SWEEP_N}, (_, index) => ({
    id: `${actor}@${sampleMs(index)}`,
    ms: sampleMs(index),
    file: `s${pad3(index)}.png`,
    data,
  }));
}

function buildSocketSamples(actor) {
  const rig = RIGS[actor];
  const weightsR = [0, 0.25, 0.5, 0.75, 1, 0.5, 0, 0.25, 0.5, 0.75, 1, 0];
  const weightsL = [0, 0.5, 1, 0.75, 0.5, 0, 0, 0.25, 0.5, 0.75, 1, 0.25];
  return Array.from({length: SOCKET_N}, (_, index) => {
    const locomotionState = index < 6 ? 0 : rig.wave;
    const data = controlsData(actor, {
      locomotionState,
      hideNativeProps: 1,
      reachRWeight: weightsR[index],
      reachLWeight: weightsL[index],
      gripR: index === 0 ? -1 : index % 9,
      gripL: index === 0 ? -1 : (index + 3) % 9,
    });
    return {
      id: `${actor}@${sampleMs(index)}`,
      ms: sampleMs(index),
      file: `s${pad3(index)}.png`,
      data,
    };
  });
}

function buildKeySamples(actor) {
  const samples = [];
  let index = 0;
  for (const side of SIDES) {
    for (let key = 0; key <= 8; key++) {
      const data = controlsData(actor, {
        locomotionState: 0,
        hideNativeProps: 1,
        reachRWeight: 0,
        reachLWeight: 0,
        gripR: side === 'R' ? key : -1,
        gripL: side === 'L' ? key : -1,
      });
      samples.push({
        id: `${actor}@key-${side}${key}`,
        ms: 0,
        file: `k${pad3(index)}.png`,
        data,
        key: {side, key},
      });
      index++;
    }
  }
  return samples;
}

function captureBeauty(actor, tag, samples, shoot = () => true, runDir, sourceProject) {
  const dest = path.join(runDir, actor, 'frames', tag);
  fs.mkdirSync(dest, {recursive: true});
  const batch = serialize(samples, shoot);
  matteCapture(sourceProject, dest, batch);
  const frames = [];
  for (let index = 0; index < samples.length; index++) {
    if (!shoot(samples[index], index)) continue;
    const file = samples[index].file;
    const filePath = path.join(dest, file);
    assert.ok(fs.existsSync(filePath), `Missing matte output ${filePath}`);
    const image = PNG.sync.read(fs.readFileSync(filePath));
    assert.equal(image.width, 720, `${filePath} width`);
    assert.equal(image.height, 720, `${filePath} height`);
    frames.push({
      index,
      ms: samples[index].ms,
      file,
      path: filePath,
      data: samples[index].data,
      key: samples[index].key,
    });
  }
  return {tag, dir: dest, batch, frames};
}

function socketManifest(actor, passId, samples, batch) {
  const pass = {
    id: passId,
    actor,
    fromMs: 0,
    toMs: samples.at(-1).ms + 1,
    replayFromMs: 0,
    dependsOn: [],
    needs: [],
  };
  const manifest = {
    manifestVersion: 1,
    planId: 'sha256:' + sha256Text(JSON.stringify({actor, passId, batch})),
    sceneDigest: 'sha256:' + sha256Text(actor),
    scene: 'grip-review-sockets',
    route: 'legacy',
    mode: 'probe',
    fps: FPS,
    hz: HZ,
    durationMs: samples.at(-1).ms,
    durationFrames: samples.length,
    rounding: 'boundary shows from the first display frame at or after it',
    handoffs: [],
    passes: [pass],
    actors: {
      [actor]: {
        actor,
        samples: samples.map((sample, index) => ({
          id: sample.id,
          ms: sample.ms,
          file: sample.file,
          pass: passId,
          data: sample.data,
          changed: Object.keys(sample.data).filter(key => index === 0 || samples[index - 1].data[key] !== sample.data[key]),
          reasons: ['review'],
        })),
        frames: samples.map((_, index) => index),
        commands: {[passId]: batch},
      },
    },
  };
  return {manifest, pass};
}

function independentMarkerSocket(file) {
  const {width, height, data} = PNG.sync.read(fs.readFileSync(file));
  assert.equal(width, 720, `Expected 720px marker frame ${file}`);
  assert.equal(height, 720, `Expected 720px marker frame ${file}`);
  const marks = [
    {count: 0, minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity},
    {count: 0, minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity},
  ];
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    // Exact transfer.py/socket-probe pure colours: magenta first, cyan second.
    if (b !== 255 || r + g !== 255 || (r !== 0 && r !== 255)) continue;
    const mark = marks[r === 255 ? 0 : 1];
    const px = i / 4;
    const x = px % width;
    const y = Math.floor(px / width);
    mark.count++;
    if (x < mark.minX) mark.minX = x;
    if (x > mark.maxX) mark.maxX = x;
    if (y < mark.minY) mark.minY = y;
    if (y > mark.maxY) mark.maxY = y;
  }
  for (const [name, mark] of [['magenta', marks[0]], ['cyan', marks[1]]]) {
    assert.ok(mark.count >= 20 && mark.count <= 70, `Missing or ambiguous ${name} marker in ${file} (${mark.count} px)`);
  }
  const center = mark => ({
    x: (mark.minX + mark.maxX + 1) / 2,
    y: (mark.minY + mark.maxY + 1) / 2,
    pixels: mark.count,
    bbox: {minX: mark.minX, maxX: mark.maxX, minY: mark.minY, maxY: mark.maxY},
  });
  const magenta = center(marks[0]);
  const cyan = center(marks[1]);
  const spacingPx = Math.hypot(cyan.x - magenta.x, cyan.y - magenta.y);
  assert.ok(Math.abs(spacingPx - MARKER_SPACING) < 1.4, `Invalid marker spacing ${spacingPx.toFixed(3)} px in ${file}`);
  return {
    x: magenta.x,
    y: magenta.y,
    rotation: Math.atan2(cyan.y - magenta.y, cyan.x - magenta.x),
    spacingPx,
    magenta,
    cyan,
  };
}

// A correct centroid is insufficient if a marker replay started a frame late.
// Compare opaque beauty pixels outside both squares with the raw Metal render.
function assertRegistration(beautyFile, markerFile, pair) {
  const beauty = PNG.sync.read(fs.readFileSync(beautyFile)).data;
  const raw = PNG.sync.read(fs.readFileSync(markerFile)).data;
  let peak = 0;
  for (let i = 0; i < beauty.length; i += 4) {
    if (beauty[i + 3] !== 255) continue;
    const x = (i / 4) % 720 + .5, y = Math.floor(i / 2880) + .5;
    if (Math.hypot(x - pair.magenta.x, y - pair.magenta.y) < 7 ||
        Math.hypot(x - pair.cyan.x, y - pair.cyan.y) < 7) continue;
    for (let c = 0; c < 3; c++) peak = Math.max(peak, Math.abs(beauty[i+c] - raw[i+c]));
  }
  assert.ok(peak <= 1, 'Marker replay out of sync with beauty: ' + markerFile);
  return peak;
}

function compareSockets(measured, independent) {
  const positionErrorPx = Math.hypot(measured.x - independent.x, measured.y - independent.y);
  const rotationErrorRad = Math.abs(wrapAngle(measured.rotation - independent.rotation));
  return {positionErrorPx, rotationErrorRad};
}

function comparePngFiles(fileA, fileB) {
  const rawA = fs.readFileSync(fileA);
  const rawB = fs.readFileSync(fileB);
  if (rawA.equals(rawB)) return {byteIdentical: true, pixelIdentical: true, diffPixels: 0, maxChannelDiff: 0};
  const a = PNG.sync.read(rawA);
  const b = PNG.sync.read(rawB);
  assert.equal(a.width, b.width, `Width mismatch ${fileA} / ${fileB}`);
  assert.equal(a.height, b.height, `Height mismatch ${fileA} / ${fileB}`);
  let diffPixels = 0;
  let maxChannelDiff = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    let d = 0;
    for (let c = 0; c < 4; c++) d = Math.max(d, Math.abs(a.data[i + c] - b.data[i + c]));
    if (d) {
      diffPixels++;
      if (d > maxChannelDiff) maxChannelDiff = d;
    }
  }
  return {byteIdentical: false, pixelIdentical: diffPixels === 0, diffPixels, maxChannelDiff};
}

function socketMeasurementSnapshot(run) {
  const snapshot = {};
  for (const actor of ACTORS) {
    snapshot[actor] = run.actors[actor].sockets.samples.map(sample => ({
      ms: sample.ms,
      file: sample.file,
      measured: sample.measured,
      independent: sample.independent,
      error: sample.error,
      spacingPx: sample.spacingPx,
    }));
  }
  return snapshot;
}

function captureRun(runName, rigInfo) {
  const runDir = path.join(SCRATCH, runName);
  fs.mkdirSync(runDir, {recursive: true});
  const run = {name: runName, dir: runDir, actors: {}};
  const weights = Array.from({length: SWEEP_N}, (_, index) => sweepWeight(index));
  const socketProbeSha = sha256File(path.join(__dirname, 'socket-probe.cjs'));

  for (const actor of ACTORS) {
    const info = rigInfo[actor];
    const actorDir = {tags: {}, sockets: null, keys: null};
    run.actors[actor] = actorDir;
    const log = message => console.log(`[${runName}] ${actor} ${message}`);

    // Pin the same command schedule with zero reach and legacy drawings.
    for (const action of ACTIONS) {
      log(`live ${action}`);
      const samples = buildLiveSamples(actor, action);
      actorDir.tags[`live-${action}`] = captureBeauty(actor, `live-${action}`, samples, () => true, runDir, info.project);
    }

    // Explicit neutral restore: shifted targets, weight 0, legacy grip restored, native props shown.
    for (const action of ACTIONS) {
      log(`neutral restore ${action}`);
      const samples = buildNeutralSamples(actor, action);
      const shoot = (sample, index) => NEUTRAL_INDICES.includes(index);
      actorDir.tags[`neutral-${action}`] = captureBeauty(actor, `neutral-${action}`, samples, shoot, runDir, info.project);
    }

    // Reach sweeps: independent left/right, idle/wave, smooth 0 -> 0.5 -> 1 -> 0.5 -> 0.
    for (const side of SIDES) {
      for (const action of ACTIONS) {
        const tag = `reach-${side}-${action}`;
        log(`reach ${side} ${action}`);
        const samples = buildSweepSamples(actor, side, action, weights);
        actorDir.tags[tag] = captureBeauty(actor, tag, samples, () => true, runDir, info.project);
      }
    }

    // Socket measurement: beauty plus socket-probe's two marker replays per pass.
    log('socket beauty + socket-probe measure');
    const socketSamples = buildSocketSamples(actor);
    const beautyTag = 'socket-beauty';
    const beauty = captureBeauty(actor, beautyTag, socketSamples, () => true, runDir, info.project);
    actorDir.tags[beautyTag] = beauty;
    const batch = beauty.batch;
    assert.ok(!/^data\s+socketPass\b/m.test(batch), 'Socket batch must not set socketPass');
    const passId = `${actor}#review`;
    const {manifest, pass} = socketManifest(actor, passId, socketSamples, batch);
    const workDir = path.join(runDir, actor, 'socket-work');
    const measured = socketProbe.measure(manifest, pass, workDir);
    assert.equal(typeof measured, 'function', 'socket-probe.measure must return a sampler');
    assert.equal(measured.revision, info.revision, 'socket-probe calibration revision mismatch');
    const samples = [];
    for (const sample of socketSamples) {
      const result = measured(sample);
      assert.deepEqual(Object.keys(result.sockets).sort(), ['gripL', 'gripR']);
      const independent = {
        gripR: independentMarkerSocket(path.join(workDir, 'socket-R', sample.file)),
        gripL: independentMarkerSocket(path.join(workDir, 'socket-L', sample.file)),
      };
      const registration = {};
      for (const side of SIDES) {
        const name = SOCKET_NAMES[side];
        registration[name] = assertRegistration(path.join(beauty.dir, sample.file),
          path.join(workDir, 'socket-' + side, sample.file), independent[name]);
      }
      const error = {
        gripR: compareSockets(result.sockets.gripR, independent.gripR),
        gripL: compareSockets(result.sockets.gripL, independent.gripL),
      };
      samples.push({
        ms: sample.ms,
        file: sample.file,
        data: sample.data,
        registration,
        measured: result.sockets,
        independent: {
          gripR: {x: independent.gripR.x, y: independent.gripR.y, rotation: independent.gripR.rotation, spacingPx: independent.gripR.spacingPx},
          gripL: {x: independent.gripL.x, y: independent.gripL.y, rotation: independent.gripL.rotation, spacingPx: independent.gripL.spacingPx},
        },
        error,
        spacingPx: {gripR: independent.gripR.spacingPx, gripL: independent.gripL.spacingPx},
      });
    }
    actorDir.sockets = {
      passId,
      workDir,
      revision: measured.revision,
      probeModuleSha256: socketProbeSha,
      samples,
    };

    // All nine closure keys per side, selected by the single gripR / gripL input.
    log('closure keys');
    const keySamples = buildKeySamples(actor);
    const keyTag = 'keys';
    const keys = captureBeauty(actor, keyTag, keySamples, () => true, runDir, info.project);
    actorDir.tags[keyTag] = keys;
    const keySummary = {gripR: [], gripL: []};
    for (const frame of keys.frames) {
      const side = frame.key.side;
      keySummary[SOCKET_NAMES[side]].push({
        key: frame.key.key,
        file: rel(frame.path),
        sha256: sha256File(frame.path),
      });
    }
    for (const side of SIDES) {
      const name = SOCKET_NAMES[side];
      keySummary[name].sort((a, b) => a.key - b.key);
      keySummary[`${name}Distinct`] = new Set(keySummary[name].map(k => k.sha256)).size;
    }
    actorDir.keys = keySummary;
  }
  return run;
}

function walkComparable(dir, base = dir, result = []) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      // Copied rig assets and Rive log folders are not replay outputs.
      if (entry.name === 'assets' || entry.name === 'build') continue;
      walkComparable(full, base, result);
    } else {
      if (entry.name.endsWith('.log')) continue;
      result.push(path.relative(base, full).split(path.sep).join('/'));
    }
  }
  return result;
}

function compareColdReplay(runA, runB) {
  const filesA = walkComparable(runA.dir).sort();
  const filesB = walkComparable(runB.dir).sort();
  const setA = new Set(filesA);
  const setB = new Set(filesB);
  const mismatches = [];
  for (const file of filesA) if (!setB.has(file)) mismatches.push({file, reason: 'missing-in-run-b'});
  for (const file of filesB) if (!setA.has(file)) mismatches.push({file, reason: 'missing-in-run-a'});
  for (const file of filesA) {
    if (!setB.has(file)) continue;
    if (sha256File(path.join(runA.dir, file)) !== sha256File(path.join(runB.dir, file))) {
      mismatches.push({file, reason: 'content-mismatch'});
    }
  }
  const measurementA = JSON.stringify(socketMeasurementSnapshot(runA));
  const measurementB = JSON.stringify(socketMeasurementSnapshot(runB));
  const measurementIdentical = measurementA === measurementB;
  if (!measurementIdentical) mismatches.push({file: 'socket-measurements', reason: 'measurement-mismatch'});
  return {
    ok: mismatches.length === 0,
    directories: [rel(runA.dir), rel(runB.dir)],
    comparedFiles: filesA.length,
    mismatches: mismatches.slice(0, 40),
    mismatchCount: mismatches.length,
    measurementsIdentical: measurementIdentical,
  };
}

function evaluateRun(run, rigInfo) {
  const rigs = {};
  const checks = {};
  let allOk = true;

  for (const actor of ACTORS) {
    const actorData = run.actors[actor];
    const rig = RIGS[actor];

    // Sockets.
    const socketReport = {};
    for (const side of SIDES) {
      const name = SOCKET_NAMES[side];
      const samples = actorData.sockets.samples.map((sample, index) => {
        const measured = sample.measured[name];
        const independent = sample.independent[name];
        const error = sample.error[name];
        return {
          index,
          ms: sample.ms,
          file: sample.file,
          measured: {x: measured.x, y: measured.y, rotation: measured.rotation},
          independent: {x: independent.x, y: independent.y, rotation: independent.rotation},
          peakOpaqueChannelDifference: sample.registration[name],
          errorPx: error.positionErrorPx,
          rotationErrorRad: error.rotationErrorRad,
          markerSpacingPx: sample.spacingPx[name],
          markerSpacingErrorPx: Math.abs(sample.spacingPx[name] - MARKER_SPACING),
        };
      });
      const maxErrorPx = Math.max(...samples.map(sample => sample.errorPx));
      const meanErrorPx = samples.reduce((sum, sample) => sum + sample.errorPx, 0) / samples.length;
      const maxRotationErrorRad = Math.max(...samples.map(sample => sample.rotationErrorRad));
      const maxSpacingErrorPx = Math.max(...samples.map(sample => sample.markerSpacingErrorPx));
      const ok = samples.length === SOCKET_N && maxErrorPx <= SOCKET_LIMIT_PX &&
        maxSpacingErrorPx < 1.4;
      if (!ok) allOk = false;
      socketReport[name] = {
        ok,
        sampleCount: samples.length,
        maxErrorPx,
        meanErrorPx,
        maxRotationErrorRad,
        maxSpacingErrorPx,
        limitPx: SOCKET_LIMIT_PX,
        samples,
      };
    }
    checks[`${actor}.socketProbeRevision`] = actorData.sockets.revision === rigInfo[actor].revision &&
      actorData.sockets.revision.length === 64;
    if (!checks[`${actor}.socketProbeRevision`]) allOk = false;

    // Reach.
    const reachReport = {sweeps: {}, live: {}, neutralRestore: {}};
    for (const action of ACTIONS) {
      const liveFrames = actorData.tags[`live-${action}`].frames;
      const liveByIndex = new Map(liveFrames.map(frame => [frame.index, frame]));
      reachReport.live[action] = {
        locomotionState: actionState(actor, action),
        frameCount: liveFrames.length,
        framesSha256: sha256Text(liveFrames.map(frame => sha256File(frame.path)).join('\n')),
        legacyGrip: true, pinnedZeroWeight: true,
      };
      const neutralFrames = actorData.tags[`neutral-${action}`].frames;
      const neutralMismatches = [];
      let neutralByteIdentical = true;
      let neutralPixelIdentical = true;
      for (const frame of neutralFrames) {
        const live = liveByIndex.get(frame.index);
        assert.ok(live, `Missing live frame ${actor} ${action} ${frame.index}`);
        const cmp = comparePngFiles(frame.path, live.path);
        if (!cmp.byteIdentical) neutralByteIdentical = false;
        if (!cmp.pixelIdentical) neutralPixelIdentical = false;
        if (!cmp.pixelIdentical || !cmp.byteIdentical) {
          neutralMismatches.push({index: frame.index, ...cmp});
        }
      }
      reachReport.neutralRestore[action] = {
        ok: neutralFrames.length === NEUTRAL_INDICES.length && neutralPixelIdentical && neutralByteIdentical,
        indices: neutralFrames.map(frame => frame.index),
        frameCount: neutralFrames.length,
        byteIdentical: neutralByteIdentical,
        pixelIdentical: neutralPixelIdentical,
        legacyGripRestored: {gripR: -1, gripL: -1},
        mismatches: neutralMismatches,
      };
      if (!reachReport.neutralRestore[action].ok) allOk = false;
    }
    let reachAllOk = true;
    for (const side of SIDES) {
      const sideKey = `reach${side}Weight`;
      const otherKey = `reach${side === 'R' ? 'L' : 'R'}Weight`;
      for (const action of ACTIONS) {
        const tag = `reach-${side}-${action}`;
        const frames = actorData.tags[tag].frames;
        const liveByIndex = new Map(actorData.tags[`live-${action}`].frames.map(frame => [frame.index, frame]));
        const weights = frames.map(frame => frame.data[sideKey]);
        const zeroIndices = [];
        const zeroMismatches = [];
        let zeroByteIdentical = true;
        let zeroPixelIdentical = true;
        let minNonZeroDiffPixels = Infinity;
        let halfMaxDiffPixels = 0;
        let fullMaxDiffPixels = 0;
        let otherSideWeightsZero = true;
        for (const frame of frames) {
          const weight = frame.data[sideKey];
          if (frame.data[otherKey] !== 0) otherSideWeightsZero = false;
          const live = liveByIndex.get(frame.index);
          assert.ok(live, `Missing live frame ${actor} ${action} ${frame.index}`);
          const cmp = comparePngFiles(frame.path, live.path);
          if (weight === 0) {
            zeroIndices.push(frame.index);
            if (!cmp.byteIdentical) zeroByteIdentical = false;
            if (!cmp.pixelIdentical) zeroPixelIdentical = false;
            if (!cmp.pixelIdentical || !cmp.byteIdentical) zeroMismatches.push({index: frame.index, ...cmp});
          } else {
            if (cmp.diffPixels < minNonZeroDiffPixels) minNonZeroDiffPixels = cmp.diffPixels;
            if (weight === 0.5) halfMaxDiffPixels = Math.max(halfMaxDiffPixels, cmp.diffPixels);
            if (weight === 1) fullMaxDiffPixels = Math.max(fullMaxDiffPixels, cmp.diffPixels);
          }
        }
        let maxStep = 0;
        for (let i = 1; i < weights.length; i++) maxStep = Math.max(maxStep, Math.abs(weights[i] - weights[i - 1]));
        const hasWeights = weights.includes(0) && weights.includes(0.5) && weights.includes(1);
        const smoothWeights = weights[0] === 0 && weights.at(-1) === 0 && hasWeights && maxStep <= 0.2;
        const moved = Number.isFinite(minNonZeroDiffPixels) && minNonZeroDiffPixels > 0 &&
          halfMaxDiffPixels > 50 && fullMaxDiffPixels > 50;
        const ok = frames.length === SWEEP_N && weights.length === SWEEP_N &&
          zeroPixelIdentical && zeroByteIdentical && zeroIndices.length > 0 &&
          smoothWeights && otherSideWeightsZero && moved;
        if (!ok) {
          reachAllOk = false;
          allOk = false;
        }
        reachReport.sweeps[`${side}_${action}`] = {
          ok,
          side,
          action,
          locomotionState: actionState(actor, action),
          target: rig.targets[side],
          otherSideWeight: 0,
          otherSideWeightsZero,
          weightSweep: weights,
          firstWeight: weights[0],
          lastWeight: weights.at(-1),
          hasHalf: weights.includes(0.5),
          hasFull: weights.includes(1),
          maxWeightStep: maxStep,
          smoothWeights,
          zeroIndices,
          zeroByteIdentical,
          zeroPixelIdentical,
          zeroMismatches,
          minNonZeroDiffPixels,
          halfMaxDiffPixels,
          fullMaxDiffPixels,
          moved,
          frames: frames.length,
          framesSha256: sha256Text(frames.map(frame => sha256File(frame.path)).join('\n')),
          legacyGripRestored: {gripR: -1, gripL: -1},
          hideNativeProps: 1,
        };
      }
    }
    checks[`${actor}.reachWeights`] = reachAllOk;

    // Closure keys.
    let keysOk = true;
    for (const side of SIDES) {
      const name = SOCKET_NAMES[side];
      if (actorData.keys[name].length !== 9 || actorData.keys[`${name}Distinct`] !== 9) keysOk = false;
    }
    if (!keysOk) allOk = false;
    checks[`${actor}.closureKeys`] = keysOk;

    rigs[actor] = {
      project: rel(path.join(RIG_ROOT, actor)),
      calibrationRevision: actorData.sockets.revision,
      locomotion: {idle: 0, wave: rig.wave},
      controls: {
        legacyGrip: -1,
        gripRange: [0, 8],
        hideNativeProps: 1,
        socketPass: {beauty: 0, gripR: 1, gripL: 2},
      },
      reachTargets: rig.targets,
      sockets: socketReport,
      reach: reachReport,
      closureKeys: {
        countPerSide: 9,
        gripRDistinct: actorData.keys.gripRDistinct,
        gripLDistinct: actorData.keys.gripLDistinct,
        gripR: actorData.keys.gripR.map(k => ({key: k.key, sha256: k.sha256})),
        gripL: actorData.keys.gripL.map(k => ({key: k.key, sha256: k.sha256})),
      },
    };
  }

  return {rigs, checks, allOk};
}

// ---------------------------------------------------------------------------
// Minimal 5x7 bitmap font and pngjs drawing helpers (no font or canvas deps).
// ---------------------------------------------------------------------------

const FONT = {
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  'B': ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  'C': ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  'D': ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  'F': ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  'G': ['01111', '10000', '10000', '10011', '10001', '10001', '01111'],
  'H': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  'I': ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  'J': ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  'Q': ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  'U': ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  'V': ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  'W': ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  'X': ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  'Z': ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '/': ['00001', '00001', '00010', '00100', '01000', '10000', '10000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  ',': ['00000', '00000', '00000', '00000', '00110', '00100', '01000'],
  '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  '|': ['00100', '00100', '00100', '00100', '00100', '00100', '00100'],
  '#': ['01010', '01010', '11111', '01010', '11111', '01010', '01010'],
  '<': ['00010', '00100', '01000', '10000', '01000', '00100', '00010'],
  '>': ['01000', '00100', '00010', '00001', '00010', '00100', '01000'],
  '*': ['00000', '10101', '01110', '11111', '01110', '10101', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'],
};

function setPixel(img, x, y, color) {
  if (x < 0 || y < 0 || x >= img.width || y >= img.height) return;
  const i = (Math.floor(y) * img.width + Math.floor(x)) * 4;
  img.data[i] = color[0];
  img.data[i + 1] = color[1];
  img.data[i + 2] = color[2];
  img.data[i + 3] = color.length > 3 ? color[3] : 255;
}

function blendPixel(img, x, y, r, g, b, alpha) {
  if (x < 0 || y < 0 || x >= img.width || y >= img.height || alpha <= 0) return;
  const i = (Math.floor(y) * img.width + Math.floor(x)) * 4;
  const a = clamp(alpha, 0, 1);
  img.data[i] = Math.round(r * a + img.data[i] * (1 - a));
  img.data[i + 1] = Math.round(g * a + img.data[i + 1] * (1 - a));
  img.data[i + 2] = Math.round(b * a + img.data[i + 2] * (1 - a));
  img.data[i + 3] = 255;
}

function fillRect(img, x, y, w, h, color, alpha = 1) {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(img.width, Math.floor(x + w));
  const y1 = Math.min(img.height, Math.floor(y + h));
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      if (alpha >= 1) setPixel(img, px, py, color);
      else blendPixel(img, px, py, color[0], color[1], color[2], alpha);
    }
  }
}

function strokeRect(img, x, y, w, h, color) {
  fillRect(img, x, y, w, 1, color);
  fillRect(img, x, y + h - 1, w, 1, color);
  fillRect(img, x, y, 1, h, color);
  fillRect(img, x + w - 1, y, 1, h, color);
}

function drawText(img, text, x, y, scale, color) {
  const chars = String(text).toUpperCase();
  let cx = x;
  for (const ch of chars) {
    const glyph = FONT[ch] || FONT['?'];
    if (ch !== ' ') {
      for (let gy = 0; gy < 7; gy++) {
        for (let gx = 0; gx < 5; gx++) {
          if (glyph[gy][gx] === '1') fillRect(img, cx + gx * scale, y + gy * scale, scale, scale, color);
        }
      }
    }
    cx += 6 * scale;
  }
  return cx - x;
}

function drawLine(img, x0, y0, x1, y1, color, thickness = 1) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    const half = (thickness - 1) / 2;
    for (let dy = -half; dy <= half; dy++) {
      for (let dx = -half; dx <= half; dx++) setPixel(img, Math.round(x + dx), Math.round(y + dy), color);
    }
  }
}

function drawRing(img, cx, cy, radius, color, thickness = 1.5) {
  const minX = Math.floor(cx - radius - 2), maxX = Math.ceil(cx + radius + 2);
  const minY = Math.floor(cy - radius - 2), maxY = Math.ceil(cy + radius + 2);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (Math.abs(d - radius) <= thickness / 2) setPixel(img, x, y, color);
    }
  }
}

function drawCross(img, cx, cy, size, color) {
  const x = Math.round(cx - 0.5), y = Math.round(cy - 0.5);
  drawLine(img, x - size, y, x + size, y, color, 1);
  drawLine(img, x, y - size, x, y + size, color, 1);
}

function copyRect(src, dst, sx, sy, w, h, dx, dy) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = ((sy + y) * src.width + (sx + x)) * 4;
      const di = ((dy + y) * dst.width + (dx + x)) * 4;
      dst.data[di] = src.data[si];
      dst.data[di + 1] = src.data[si + 1];
      dst.data[di + 2] = src.data[si + 2];
      dst.data[di + 3] = src.data[si + 3];
    }
  }
}

function flattenPng(src, bg = [242, 239, 232]) {
  const out = new PNG({width: src.width, height: src.height});
  for (let i = 0; i < src.data.length; i += 4) {
    const a = src.data[i + 3] / 255;
    out.data[i] = Math.round(src.data[i] * a + bg[0] * (1 - a));
    out.data[i + 1] = Math.round(src.data[i + 1] * a + bg[1] * (1 - a));
    out.data[i + 2] = Math.round(src.data[i + 2] * a + bg[2] * (1 - a));
    out.data[i + 3] = 255;
  }
  return out;
}

function flattenFile(file, bg) {
  return flattenPng(PNG.sync.read(fs.readFileSync(file)), bg);
}

function compositeOverOpaque(dst, src, dx = 0, dy = 0) {
  for (let y = 0; y < src.height; y++) {
    const ty = y + dy;
    if (ty < 0 || ty >= dst.height) continue;
    for (let x = 0; x < src.width; x++) {
      const tx = x + dx;
      if (tx < 0 || tx >= dst.width) continue;
      const si = (y * src.width + x) * 4;
      const a = src.data[si + 3] / 255;
      if (a <= 0) continue;
      blendPixel(dst, tx, ty, src.data[si], src.data[si + 1], src.data[si + 2], a);
    }
  }
}

function overlayMarkerPixels(flat, markerPng) {
  for (let i = 0; i < markerPng.data.length; i += 4) {
    const a = markerPng.data[i + 3];
    if (a === 0) continue;
    const r = markerPng.data[i], g = markerPng.data[i + 1], b = markerPng.data[i + 2];
    const px = (i / 4) % flat.width;
    const py = Math.floor((i / 4) / flat.width);
    // Direct Rive marker passes use opaque #1d1d1d plus the full actor; key only
    // the magenta/cyan marker hue families (including antialiased edges).
    const magenta = r - g > 20 && b - g > 20;
    const cyan = g - r > 20 && b - r > 20;
    if (!magenta && !cyan) continue;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    let alpha = a / 255;
    if (alpha > 0.99) alpha = clamp(sat / 180, 0, 1);
    blendPixel(flat, px, py, r, g, b, alpha);
  }
}

function cropCentered(src, cx, cy, size) {
  const left = clamp(Math.round(cx - size / 2), 0, Math.max(0, src.width - size));
  const top = clamp(Math.round(cy - size / 2), 0, Math.max(0, src.height - size));
  const out = new PNG({width: size, height: size});
  copyRect(src, out, left, top, size, size, 0, 0);
  return out;
}

function framePath(run, actor, tag, file) {
  return path.join(run.dir, actor, 'frames', tag, file);
}

function markerPath(run, actor, side, file) {
  return path.join(run.dir, actor, 'socket-work', side === 'R' ? 'socket-R' : 'socket-L', file);
}

function socketSampleBeautyFrame(run, actor, file) {
  const tag = run.actors[actor].tags['socket-beauty'];
  const frame = tag.frames.find(item => item.file === file);
  assert.ok(frame, `Missing socket beauty frame ${actor} ${file}`);
  return frame;
}

function keyFrame(run, actor, side, key) {
  const tag = run.actors[actor].tags.keys;
  const frame = tag.frames.find(item => item.key && item.key.side === side && item.key.key === key);
  assert.ok(frame, `Missing closure key frame ${actor} ${side} ${key}`);
  return frame;
}

function renderSocketsSheet(run, evaluation) {
  const W = 1280;
  const H = 3200;
  const sheet = new PNG({width: W, height: H});
  const bg = [18, 24, 32];
  fillRect(sheet, 0, 0, W, H, bg);
  const text = [230, 236, 242];
  const muted = [154, 168, 184];
  const yellow = [245, 197, 66];
  const green = [0, 230, 118];
  const white = [255, 255, 255];
  const tileBg = [242, 239, 232];

  let y = 22;
  drawText(sheet, 'SECTION 4 - PRODUCTION SOCKETS', 24, y, 3, yellow);
  y += 28;
  drawText(sheet, 'NATIVE PRODUCTION RIGS - 12 SAMPLES PER RIG AND SIDE - SOCKET-PROBE MEASURE VS INDEPENDENT MARKER BBOX CENTER', 24, y, 1, text);
  y += 12;
  drawText(sheet, 'MARKERS: MAGENTA + CYAN 7 PX SQUARES 24 PX APART (TRANSFER.PY). GREEN RING + LINE = MEASURED SOCKET. WHITE CROSS = INDEPENDENT BBOX CENTER. LIMIT 1.50 PX.', 24, y, 1, muted);
  y += 12;
  drawText(sheet, 'CLOSURE KEYS BELOW: GRIPR / GRIPL -1 LEGACY OR 0..8 - ALL NINE KEYS PER RIG AND SIDE - HIDE NATIVE PROPS 1.', 24, y, 1, muted);
  y += 22;

  const tile = 200;
  const gap = 6;
  const labelH = 12;
  const cellH = tile + labelH + 4;
  for (const actor of ACTORS) {
    const actorData = run.actors[actor];
    const rigEval = evaluation.rigs[actor];
    for (const side of SIDES) {
      const socketName = SOCKET_NAMES[side];
      const sideEval = rigEval.sockets[socketName];
      drawText(sheet, `${actor.toUpperCase()} - ${socketName} - 12 SAMPLES - MAX ERROR ${sideEval.maxErrorPx.toFixed(3)} PX - LIMIT ${SOCKET_LIMIT_PX.toFixed(2)} PX`, 24, y, 2, yellow);
      y += 22;
      for (let index = 0; index < actorData.sockets.samples.length; index++) {
        const sample = actorData.sockets.samples[index];
        const row = Math.floor(index / 6);
        const col = index % 6;
        const cellX = 24 + col * (tile + gap);
        const cellY = y + row * (cellH + gap);
        const measured = sample.measured[socketName];
        const independent = sample.independent[socketName];
        const errorPx = sample.error[socketName].positionErrorPx;
        drawText(sheet, `${socketName} ${pad3(index)} ${sample.ms}MS E${errorPx.toFixed(3)}`, cellX, cellY, 1, [200, 212, 224]);
        // Composite beauty with this side's raw marker replay, then crop around the measured socket.
        const beautyFile = socketSampleBeautyFrame(run, actor, sample.file).path;
        const flat = flattenFile(beautyFile, tileBg);
        const markerFile = markerPath(run, actor, side, sample.file);
        overlayMarkerPixels(flat, PNG.sync.read(fs.readFileSync(markerFile)));
        const left = clamp(Math.round(measured.x - tile / 2), 0, 720 - tile);
        const top = clamp(Math.round(measured.y - tile / 2), 0, 720 - tile);
        const crop = new PNG({width: tile, height: tile});
        copyRect(flat, crop, left, top, tile, tile, 0, 0);
        const mx = measured.x - left;
        const my = measured.y - top;
        drawRing(crop, mx, my, 11, green, 2);
        const dx = Math.cos(measured.rotation) * 34;
        const dy = Math.sin(measured.rotation) * 34;
        drawLine(crop, mx, my, mx + dx, my + dy, green, 2);
        drawCross(crop, independent.x - left, independent.y - top, 4, white);
        copyRect(crop, sheet, 0, 0, tile, tile, cellX, cellY + labelH);
        strokeRect(sheet, cellX - 1, cellY + labelH - 1, tile + 2, tile + 2, [65, 80, 96]);
      }
      y += 2 * cellH + gap + 10;
    }
  }

  y += 4;
  drawText(sheet, 'CLOSURE KEYS - GRIPR / GRIPL = 0..8 - 0 OPEN TO 8 CLOSED - HIDE NATIVE PROPS 1', 24, y, 2, yellow);
  y += 24;
  const keyTile = 130;
  const keyGap = 6;
  const keyRowH = keyTile + 12;
  for (const actor of ACTORS) {
    for (const side of SIDES) {
      const name = SOCKET_NAMES[side];
      const neutral = run.actors[actor].sockets.samples[0].measured[name];
      drawText(sheet, `${actor.toUpperCase()} - ${name} CLOSURE KEYS 0..8 - ALL 9 KEYS SHOWN - DISTINCT ${run.actors[actor].keys[`${name}Distinct`]}/9`, 24, y, 1, muted);
      y += 11;
      const startX = 31;
      for (let key = 0; key <= 8; key++) {
        const x = startX + key * (keyTile + keyGap);
        const frame = keyFrame(run, actor, side, key);
        const flat = flattenFile(frame.path, tileBg);
        const crop = cropCentered(flat, neutral.x, neutral.y, keyTile);
        copyRect(crop, sheet, 0, 0, keyTile, keyTile, x, y);
        strokeRect(sheet, x - 1, y - 1, keyTile + 2, keyTile + 2, [65, 80, 96]);
        drawText(sheet, `KEY ${key}`, x + 2, y + keyTile + 3, 1, text);
      }
      y += keyRowH + 9;
    }
  }

  const height = y + 16;
  const cropped = new PNG({width: W, height});
  copyRect(sheet, cropped, 0, 0, W, height, 0, 0);
  return cropped;
}

function composeTitleFrame() {
  const W = 1280, H = 720;
  const img = new PNG({width: W, height: H});
  fillRect(img, 0, 0, W, H, [16, 22, 30]);
  fillRect(img, 70, 108, 6, 500, [245, 197, 66]);
  const yellow = [245, 197, 66], white = [238, 242, 246], muted = [160, 174, 190];
  let y = 108;
  drawText(img, 'REACH REVIEW', 100, y, 5, yellow);
  y += 52;
  drawText(img, 'SECTION 4 - NATIVE PRODUCTION RIGS', 100, y, 3, white);
  y += 46;
  const lines = [
    'SERIAL NATIVE REPLAY - KOALA (DOZLO) AND DUCK (DIPPA)',
    'BOTH SIDES - LEFT AND RIGHT INDEPENDENT',
    'IDLE 0 AND WAVE (KOALA 3 / DUCK 7)',
    'SMOOTH WEIGHT SWEEP 0 -> 0.5 -> 1 -> 0.5 -> 0',
    'GRIP LEGACY -1 RESTORED - HIDE NATIVE PROPS 1',
    '12 HZ SAMPLES - 30 FPS DISPLAY - TARGETS IN ARTBOARD PX',
    'WEIGHT 0 COMPARED TO LIVE ACTION AT THE SAME TIME',
    'CLOSURE KEYS GRIPR / GRIPL 0..8 FOLLOW THE SWEEPS',
  ];
  for (const line of lines) {
    drawText(img, line, 100, y, 2, y === 126 ? white : muted);
    y += 34;
  }
  drawText(img, 'DOCS/NATIVE/GRIPS/REACH.MP4', 100, 640, 2, yellow);
  return img;
}

function composeSweepFrame(run, actor, side, action, weights, sweepIndex, sweepCount, sampleIndex) {
  const W = 1280, H = 720;
  const img = new PNG({width: W, height: H});
  const bgLeft = [242, 239, 232];
  const panel = [20, 26, 34];
  fillRect(img, 0, 0, 720, H, bgLeft);
  fillRect(img, 720, 0, W - 720, H, panel);
  fillRect(img, 716, 0, 4, H, [245, 197, 66]);
  const tag = `reach-${side}-${action}`;
  const frame = run.actors[actor].tags[tag].frames[sampleIndex];
  const actorFlat = flattenFile(frame.path, bgLeft);
  copyRect(actorFlat, img, 0, 0, 720, 720, 0, 0);

  const x = 756;
  const yellow = [245, 197, 66], white = [238, 242, 246], muted = [160, 174, 190], cyan = [85, 221, 238];
  drawText(img, 'SECTION 4 - REACH SWEEP', x, 32, 1, yellow);
  drawText(img, `${actor} - ${side === 'R' ? 'RIGHT' : 'LEFT'} HAND`, x, 54, 3, white);
  drawText(img, `ACTION: ${action} - LOCOMOTION ${actionState(actor, action)}`, x, 96, 2, cyan);
  fillRect(img, x, 126, 460, 2, [65, 80, 96]);

  const weight = weights[sampleIndex];
  drawText(img, 'WEIGHT', x, 152, 2, muted);
  drawText(img, weight.toFixed(3), x, 178, 5, white);
  const barX = x, barY = 238, barW = 430, barH = 22;
  fillRect(img, barX, barY, barW, barH, [48, 60, 74]);
  fillRect(img, barX, barY, Math.round(barW * weight), barH, yellow);
  strokeRect(img, barX, barY, barW, barH, muted);
  for (const tick of [0, 0.5, 1]) {
    const tx = barX + Math.round(barW * tick);
    fillRect(img, tx - 1, barY - 5, 2, barH + 10, white);
    drawText(img, tick.toFixed(1), tx - 10, barY + barH + 8, 1, muted);
  }

  drawText(img, `SAMPLE ${String(sampleIndex + 1).padStart(2, '0')}/${SWEEP_N} - ${frame.ms} MS`, x, 300, 2, white);
  drawText(img, `TARGET ${RIGS[actor].targets[side][0]}, ${RIGS[actor].targets[side][1]} ARTBOARD PX`, x, 334, 1, muted);
  drawText(img, 'GRIP R -1 / L -1 - LEGACY DRAWINGS', x, 350, 1, muted);
  drawText(img, 'HIDE NATIVE PROPS 1 - SOCKET PASS 0 BEAUTY', x, 366, 1, muted);
  drawText(img, 'OTHER SIDE WEIGHT 0 - INDEPENDENT SWEEP', x, 382, 1, muted);
  fillRect(img, x, 414, 460, 2, [65, 80, 96]);
  drawText(img, '0 -> 0.5 -> 1 -> 0.5 -> 0', x, 438, 2, cyan);
  drawText(img, `SWEEP ${sweepIndex + 1}/${sweepCount} - ${actor} ${side} ${action}`, x, 474, 1, white);
  drawText(img, 'WEIGHT 0 = LIVE ACTION WITH LEGACY GRIP', x, 492, 1, muted);
  drawText(img, 'SERIAL CAPTURE - CLEAN FOLDER REPLAY', x, 640, 1, yellow);
  return img;
}

function composeKeyGalleryFrame(run, actor, side, evaluation) {
  const W = 1280, H = 720;
  const img = new PNG({width: W, height: H});
  fillRect(img, 0, 0, W, H, [18, 24, 32]);
  const yellow = [245, 197, 66], white = [238, 242, 246], muted = [160, 174, 190], cyan = [85, 221, 238];
  drawText(img, 'SECTION 4 - CLOSURE KEYS', 24, 18, 1, yellow);
  const name = SOCKET_NAMES[side];
  drawText(img, `${actor} - ${name} - ALL 9 KEYS`, 24, 36, 3, white);
  drawText(img, 'SINGLE NUMBER PER SIDE: -1 LEGACY OR 0..8', 24, 76, 1, muted);
  const neutral = run.actors[actor].sockets.samples[0].measured[name];
  const tile = 185;
  const labelH = 12;
  const colGap = 15, rowGap = 14;
  const gridX = 24, gridY = 94;
  for (let key = 0; key <= 8; key++) {
    const row = Math.floor(key / 3), col = key % 3;
    const x = gridX + col * (tile + colGap);
    const y = gridY + row * (tile + labelH + rowGap);
    drawText(img, `KEY ${key}`, x, y, 1, muted);
    const frame = keyFrame(run, actor, side, key);
    const flat = flattenFile(frame.path, [242, 239, 232]);
    const crop = cropCentered(flat, neutral.x, neutral.y, tile);
    copyRect(crop, img, 0, 0, tile, tile, x, y + labelH);
    strokeRect(img, x - 1, y + labelH - 1, tile + 2, tile + 2, [65, 80, 96]);
  }
  const px = 650;
  drawText(img, 'CLOSURE BANK', px, 112, 2, yellow);
  drawText(img, `${name} SELECTS A SINGLE`, px, 150, 2, white);
  drawText(img, 'REGISTERED DRAWING BANK', px, 174, 2, white);
  drawText(img, 'KEY 0 = OPEN', px, 216, 2, cyan);
  drawText(img, 'KEY 8 = CLOSED', px, 242, 2, cyan);
  drawText(img, 'SEVEN INTERMEDIATE KEYS 1..7', px, 282, 1, muted);
  drawText(img, 'LEGACY GRIP STILL AVAILABLE AT -1', px, 302, 1, muted);
  drawText(img, 'HIDE NATIVE PROPS = 1', px, 322, 1, muted);
  drawText(img, 'BOTH SIDES SHOWN SERIALLY', px, 342, 1, muted);
  const distinct = evaluation.rigs[actor].closureKeys[`${name}Distinct`];
  drawText(img, `DISTINCT NATIVE FRAMES: ${distinct}/9`, px, 382, 2, white);
  drawText(img, 'REACH WEIGHT 0 - IDLE POSE', px, 416, 1, muted);
  drawText(img, 'NATIVE PRODUCTION RIGS', px, 640, 1, yellow);
  return img;
}

function writeVideoFrames(run, evaluation, videoDir) {
  fs.rmSync(videoDir, {recursive: true, force: true});
  fs.mkdirSync(videoDir, {recursive: true});
  let frameNo = 1;
  const writeFrame = png => {
    const file = path.join(videoDir, `frame-${String(frameNo).padStart(4, '0')}.png`);
    fs.writeFileSync(file, PNG.sync.write(png));
    frameNo++;
  };
  const title = composeTitleFrame();
  const titleBuffer = PNG.sync.write(title);
  for (let i = 0; i < TITLE_FRAMES; i++) {
    fs.writeFileSync(path.join(videoDir, `frame-${String(frameNo).padStart(4, '0')}.png`), titleBuffer);
    frameNo++;
  }

  const weights = Array.from({length: SWEEP_N}, (_, index) => sweepWeight(index));
  const sweeps = [];
  for (const actor of ACTORS) for (const side of SIDES) for (const action of ACTIONS) sweeps.push({actor, side, action});
  for (let sweepIndex = 0; sweepIndex < sweeps.length; sweepIndex++) {
    const {actor, side, action} = sweeps[sweepIndex];
    let currentSample = -1;
    let currentBuffer = null;
    for (let j = 0; j < SWEEP_FRAMES; j++) {
      const sampleIndex = Math.floor(j * SWEEP_N / SWEEP_FRAMES);
      if (sampleIndex !== currentSample) {
        currentSample = sampleIndex;
        const frame = composeSweepFrame(run, actor, side, action, weights, sweepIndex, sweeps.length, sampleIndex);
        currentBuffer = PNG.sync.write(frame);
      }
      fs.writeFileSync(path.join(videoDir, `frame-${String(frameNo).padStart(4, '0')}.png`), currentBuffer);
      frameNo++;
    }
  }

  let galleryIndex = 0;
  for (const actor of ACTORS) for (const side of SIDES) {
    const frame = composeKeyGalleryFrame(run, actor, side, evaluation);
    const buffer = PNG.sync.write(frame);
    for (let i = 0; i < KEY_GALLERY_FRAMES; i++) {
      fs.writeFileSync(path.join(videoDir, `frame-${String(frameNo).padStart(4, '0')}.png`), buffer);
      frameNo++;
    }
    galleryIndex++;
  }
  return {
    frames: frameNo - 1,
    sweeps: sweeps.length,
    keyGalleries: galleryIndex,
    titleFrames: TITLE_FRAMES,
    framesPerSweep: SWEEP_FRAMES,
    framesPerKeyGallery: KEY_GALLERY_FRAMES,
    fps: FPS,
    width: 1280,
    height: 720,
  };
}

function encodeReachVideo(videoDir, frameCount, outFile) {
  fs.mkdirSync(path.dirname(outFile), {recursive: true});
  execFileSync('./ffmpeg', [
    '-loglevel', 'error', '-y',
    '-framerate', String(FPS),
    '-start_number', '1',
    '-i', path.join(videoDir, 'frame-%04d.png'),
    '-frames:v', String(frameCount),
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '16',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    outFile,
  ], {cwd: FFMPEG_DIR, stdio: ['ignore', 'pipe', 'pipe']});
}

function main() {
  fs.rmSync(SCRATCH, {recursive: true, force: true});
  fs.mkdirSync(SCRATCH, {recursive: true});
  fs.mkdirSync(OUT, {recursive: true});

  const rigInfo = {};
  for (const actor of ACTORS) rigInfo[actor] = validateRig(actor);
  const socketProbeSha = sha256File(path.join(__dirname, 'socket-probe.cjs'));

  console.log('Capturing run-a (clean folder)...');
  const runA = captureRun('run-a', rigInfo);
  console.log('Capturing run-b (cold clean folder)...');
  const runB = captureRun('run-b', rigInfo);

  const evaluation = evaluateRun(runA, rigInfo);
  const coldReplay = compareColdReplay(runA, runB);
  assert.ok(runB.actors.koala && runB.actors.duck, 'Cold replay did not capture both rigs');

  const socketMaxErrorPx = {};
  for (const actor of ACTORS) {
    socketMaxErrorPx[actor] = {
      gripR: evaluation.rigs[actor].sockets.gripR.maxErrorPx,
      gripL: evaluation.rigs[actor].sockets.gripL.maxErrorPx,
    };
  }
  const socketWithinLimit = Object.values(socketMaxErrorPx).every(side => side.gripR <= SOCKET_LIMIT_PX && side.gripL <= SOCKET_LIMIT_PX);
  const socketProbeRevisionOk = ACTORS.every(actor => runA.actors[actor].sockets.revision === rigInfo[actor].revision &&
    runB.actors[actor].sockets.revision === rigInfo[actor].revision);
  const closureKeysDistinct = ACTORS.every(actor => SIDES.every(side => {
    const name = SOCKET_NAMES[side];
    return runA.actors[actor].keys[`${name}Distinct`] === 9 && runA.actors[actor].keys[name].length === 9;
  }));
  const reachNeutralOk = ACTORS.every(actor => ACTIONS.every(action => evaluation.rigs[actor].reach.neutralRestore[action].ok));
  const reachSweepsOk = ACTORS.every(actor => Object.values(evaluation.rigs[actor].reach.sweeps).every(sweep => sweep.ok));
  const reachZeroMatchesLiveAction = ACTORS.every(actor => Object.values(evaluation.rigs[actor].reach.sweeps).every(sweep =>
    sweep.zeroByteIdentical && sweep.zeroPixelIdentical && sweep.zeroMismatches.length === 0));
  const allChecks = {
    socketProbeUsed: socketProbe && typeof socketProbe.measure === 'function',
    socketProbeRevisionMatchesRig: socketProbeRevisionOk,
    socketMaxErrorPx: socketMaxErrorPx,
    socketLimitPx: SOCKET_LIMIT_PX,
    socketWithinLimit,
    reachWeightsSmooth: reachSweepsOk,
    reachZeroMatchesLiveAction,
    neutralRestoreMatchesLiveAction: reachNeutralOk,
    coldReplayIdentical: coldReplay.ok,
    closureKeysAllDistinct: closureKeysDistinct,
  };

  // Build review sheet and clip from the cold-replay-verified first run.
  console.log('Rendering sockets.png...');
  const socketsSheet = renderSocketsSheet(runA, evaluation);
  const socketsFile = path.join(OUT, 'sockets.png');
  fs.writeFileSync(socketsFile, PNG.sync.write(socketsSheet));

  console.log('Rendering reach.mp4 frames...');
  const videoDir = path.join(SCRATCH, 'video-frames');
  const videoInfo = writeVideoFrames(runA, evaluation, videoDir);
  console.log(`Encoding reach.mp4 (${videoInfo.frames} frames)...`);
  const reachFile = path.join(OUT, 'reach.mp4');
  encodeReachVideo(videoDir, videoInfo.frames, reachFile);

  // Merge regression evidence if build/grip-regression.json already exists.
  let regression = null;
  let regressionError = null;
  const regressionFile = path.join(ROOT, 'build', 'grip-regression.json');
  if (fs.existsSync(regressionFile)) {
    try {
      regression = JSON.parse(fs.readFileSync(regressionFile, 'utf8'));
    } catch (error) {
      regressionError = String(error && error.message ? error.message : error);
    }
  }

  const ownOk = Object.values(allChecks).every(value => typeof value !== 'boolean' || value === true) &&
    Object.values(socketMaxErrorPx).every(side => side.gripR <= SOCKET_LIMIT_PX && side.gripL <= SOCKET_LIMIT_PX) &&
    evaluation.allOk;
  const regressionOk = regression?.ok === true;
  const ok = ownOk && regressionOk && regressionError === null;

  const report = {
    tool: 'remotion-studio/scripts/grip-review.cjs',
    command: 'node remotion-studio/scripts/grip-review.cjs',
    scratch: rel(SCRATCH),
    serial: true,
    outputs: {
      reach: rel(reachFile),
      sockets: rel(socketsFile),
      report: rel(path.join(OUT, 'report.json')),
    },
    socketProbe: {
      file: rel(path.join(__dirname, 'socket-probe.cjs')),
      sha256: socketProbeSha,
      interface: 'measure(manifest, pass, workDir) -> (sample) => {sockets}',
      markerReplay: {gripR: 1, gripL: 2, beauty: 0},
      markerColors: {magenta: 'FFFF00FF', cyan: 'FF00FFFF'},
      markerSpacingPx: MARKER_SPACING,
      independentCheck: 'exact-colour bbox centre per marker',
      revisions: Object.fromEntries(ACTORS.map(actor => [actor, rigInfo[actor].revision])),
    },
    socketMaxErrorPx,
    checks: allChecks,
    rigs: evaluation.rigs,
    coldReplay,
    reachClip: {
      ...videoInfo,
      file: rel(reachFile),
      bytes: fs.statSync(reachFile).size,
      sha256: sha256File(reachFile),
      weights: Array.from({length: SWEEP_N}, (_, index) => sweepWeight(index)),
      sweepOrder: ACTORS.flatMap(actor => SIDES.flatMap(side => ACTIONS.map(action => `${actor}:${side}:${action}`))),
      keyGalleryOrder: ACTORS.flatMap(actor => SIDES.map(side => `${actor}:${SOCKET_NAMES[side]}`)),
    },
    socketsSheet: {
      file: rel(socketsFile),
      bytes: fs.statSync(socketsFile).size,
      sha256: sha256File(socketsFile),
      width: socketsSheet.width,
      height: socketsSheet.height,
      tilesPerRigAndSide: SOCKET_N,
      closureKeyTiles: ACTORS.length * SIDES.length * 9,
    },
    regression,
    regressionError,
    ok,
  };
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2) + '\n');

  console.log('Summary:');
  for (const actor of ACTORS) {
    console.log(`  ${actor} sockets: gripR ${socketMaxErrorPx[actor].gripR.toFixed(3)} px, gripL ${socketMaxErrorPx[actor].gripL.toFixed(3)} px (limit ${SOCKET_LIMIT_PX})`);
    console.log(`  ${actor} reach sweeps: ${Object.values(evaluation.rigs[actor].reach.sweeps).every(s => s.ok) ? 'PASS' : 'FAIL'}`);
  }
  console.log(`  cold replay: ${coldReplay.ok ? 'IDENTICAL' : 'MISMATCH'} (${coldReplay.comparedFiles} files)`);
  console.log(`  closure keys: ${closureKeysDistinct ? '9/9 distinct per side' : 'FAIL'}`);
  console.log(`  regression merged: ${regression ? (regression.ok ? 'PASS' : 'FAIL') : 'not available'}`);
  console.log(`  report: ${rel(path.join(OUT, 'report.json'))} (${ok ? 'PASS' : 'FAIL'})`);
  if (!ok) process.exitCode = 1;
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(error && error.stack ? error.stack : error);
    process.exitCode = 1;
  }
}

module.exports = {
  sweepWeight,
  buildSweepSamples,
  buildLiveSamples,
  buildNeutralSamples,
  buildSocketSamples,
  buildKeySamples,
  serialize,
  independentMarkerSocket,
  compareSockets,
  comparePngFiles,
};
