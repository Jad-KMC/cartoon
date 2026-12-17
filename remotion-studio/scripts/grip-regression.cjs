const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {capture} = require('./matte.cjs');

const PNG_NAME = /^[-\w]+\.png$/;

function pad3(n) {
  return String(n).padStart(3, '0');
}

// Mirror the screenshot sequence built by rive-projects/duck/check_pip.py.
function duckCommands() {
  const commands = [];
  const data = args => {
    for (const [key, value] of Object.entries(args)) commands.push(`data ${key}=${value}`);
  };
  const shot = (dt, name) => {
    commands.push(`advance ${dt}ms`, `screenshot ${name}.png`);
  };
  const frames = (tag, samples) => {
    let prev = 0;
    for (const frame of samples) {
      // Never sample just before a discrete key, e.g. release at 583.333 ms.
      const ms = Math.floor((frame * 1000 + 23) / 24);
      shot(ms - prev, `${tag}_${pad3(frame)}`);
      prev = ms;
    }
  };

  for (let e = 0; e < 4; e++) {
    for (let b = 0; b < 7; b++) {
      data({emotionState: e, beakPhoneme: b});
      shot(200, `face_${e}${b}`);
    }
  }
  data({emotionState: 4, beakPhoneme: 1});
  frames('blink', [0, 1, 2, 3, 4, 5, 6]);

  // Preserve the Python dict insertion order: 5 precedes 4.
  const actions = [
    [1, [3, 6, 12, 18, 24]],
    [2, [6, 10, 15, 21, 24, 32]],
    [3, [0, 3, 9, 10, 11, 24, 48, 96]],
    [5, [0, 3, 13, 14, 15, 24]],
    [4, [3, 4, 8, 12, 15]],
    [6, [5, 12, 18, 25, 36]],
    [7, [3, 6, 12, 18, 24]],
    [8, [3, 8, 12]],
    [9, [3, 6, 12]]
  ];
  for (let outfit = 0; outfit < 3; outfit++) {
    data({outfitId: outfit, emotionState: 0});
    for (const [action, samples] of actions) {
      data({
        locomotionState: action,
        emotionState: action === 9 ? 1 : 0,
        beakPhoneme: action === 9 ? 4 : 1
      });
      frames(`o${outfit}_l${action}`, samples);
      if (action !== 3) {
        // Release must start in the held pose.
        data({locomotionState: 0, emotionState: 0, beakPhoneme: 1});
        commands.push('advance 200ms');
      }
    }
    for (const destination of [0, 1]) {
      data({locomotionState: 3});
      commands.push('advance 1200ms');
      data({locomotionState: destination});
      for (const [dt, t] of [[0, 0], [50, 50], [50, 100], [100, 200]]) {
        shot(dt, `cut${outfit}_${destination}_${pad3(t)}`);
      }
    }
  }
  return commands;
}

// Read rive-projects/koala/milo_qa.txt and strip output folders to local basenames.
function miloCommands(project) {
  const source = fs.readFileSync(path.join(project, 'milo_qa.txt'), 'utf8');
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  if (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines.map(line => {
    if (!line.startsWith('screenshot ')) return line;
    const target = line.slice('screenshot '.length).trim();
    const name = path.basename(target);
    if (name !== target || !PNG_NAME.test(name)) {
      throw Error(`milo_qa.txt has an unexpected screenshot target: ${line}`);
    }
    return `screenshot ${name}`;
  });
}

function screenshotNames(commands) {
  return commands
    .map(line => /^screenshot (.+)$/.exec(line))
    .filter(Boolean)
    .map(match => match[1]);
}

function loadManifest(root) {
  const file = path.join(root, 'docs', 'production-qa', 'sha256.txt');
  const entries = new Map();
  const lines = fs.readFileSync(file, 'utf8').replace(/\r\n?/g, '\n').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const match = /^([0-9a-f]{64})\s+(\S+)$/.exec(line);
    if (!match) throw Error(`Invalid sha256.txt line ${i + 1}: ${line}`);
    if (entries.has(match[2])) throw Error(`Duplicate sha256.txt basename: ${match[2]}`);
    entries.set(match[2], match[1]);
  }
  return entries;
}

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

const ROOT = path.resolve(__dirname, '..', '..');
const SCRATCH = path.join(ROOT, 'build', 'grip-regression');
const OUTPUT = path.join(ROOT, 'build', 'grip-regression.json');

const RIGS = [
  {
    name: 'duck',
    project: path.join(ROOT, 'rive-projects', 'duck'),
    source: 'rive-projects/duck/check_pip.py',
    expectedScreenshots: 197,
    commands: () => duckCommands()
  },
  {
    name: 'koala',
    project: path.join(ROOT, 'rive-projects', 'koala'),
    source: 'rive-projects/koala/check_milo.py + milo_qa.txt',
    expectedScreenshots: 127,
    commands: () => miloCommands(path.join(ROOT, 'rive-projects', 'koala'))
  }
];

function runRig(rig, manifest) {
  const commands = rig.commands();
  const names = screenshotNames(commands);
  const unique = new Set(names);
  if (names.length !== rig.expectedScreenshots || unique.size !== names.length) {
    throw Error(`${rig.name}: expected ${rig.expectedScreenshots} unique screenshots, got ${names.length} (${unique.size} unique)`);
  }
  const invalid = names.find(name => !PNG_NAME.test(name));
  if (invalid) throw Error(`${rig.name}: invalid screenshot name ${invalid}`);

  const dest = path.join(SCRATCH, rig.name);
  fs.mkdirSync(dest, {recursive: true});
  const started = Date.now();
  capture(rig.project, dest, commands.join('\n') + '\n');
  const elapsedMs = Date.now() - started;

  const rendered = fs.readdirSync(dest).filter(name => name.endsWith('.png')).sort();
  const renderedSet = new Set(rendered);
  const mismatches = [];
  const missingOutputs = [];
  const missingManifest = [];
  let matched = 0;

  for (const name of names) {
    const expected = manifest.has(name) ? manifest.get(name) : null;
    if (expected === null) missingManifest.push(name);
    if (!renderedSet.has(name)) {
      missingOutputs.push(name);
      mismatches.push({
        file: name,
        reason: expected === null ? 'missing-manifest-and-output' : 'missing-output',
        expected,
        actual: null
      });
      continue;
    }
    const actual = sha256(path.join(dest, name));
    if (expected === null) {
      mismatches.push({file: name, reason: 'missing-manifest', expected: null, actual});
    } else if (actual !== expected) {
      mismatches.push({file: name, reason: 'hash-mismatch', expected, actual});
    } else {
      matched++;
    }
  }

  const unexpectedOutputs = rendered.filter(name => !unique.has(name));
  const ok = mismatches.length === 0 && missingManifest.length === 0 &&
    missingOutputs.length === 0 && unexpectedOutputs.length === 0;

  return {
    ok,
    project: path.relative(ROOT, rig.project),
    source: rig.source,
    dest: path.relative(ROOT, dest),
    elapsedMs,
    counts: {
      expectedScreenshots: names.length,
      uniqueScreenshots: unique.size,
      renderedPngs: rendered.length,
      manifestEntriesForRig: names.length - missingManifest.length,
      matched,
      mismatched: mismatches.length,
      missingOutputs: missingOutputs.length,
      missingManifest: missingManifest.length,
      unexpectedOutputs: unexpectedOutputs.length
    },
    missingOutputs,
    missingManifest,
    unexpectedOutputs,
    mismatches
  };
}

function main() {
  const manifest = loadManifest(ROOT);
  fs.rmSync(SCRATCH, {recursive: true, force: true});
  fs.mkdirSync(SCRATCH, {recursive: true});

  const report = {
    tool: 'remotion-studio/scripts/grip-regression.cjs',
    scratch: path.relative(ROOT, SCRATCH),
    manifest: 'docs/production-qa/sha256.txt',
    manifestEntries: manifest.size,
    ok: true,
    rigs: {}
  };

  // Separate sequential runs, one fresh output folder per rig.
  for (const rig of RIGS) {
    try {
      const result = runRig(rig, manifest);
      report.rigs[rig.name] = result;
      if (!result.ok) report.ok = false;
      console.log(`${rig.name}: ${result.counts.matched}/${result.counts.expectedScreenshots} matched, ` +
        `${result.counts.mismatched} mismatched`);
    } catch (error) {
      report.ok = false;
      report.rigs[rig.name] = {
        ok: false,
        project: path.relative(ROOT, rig.project),
        source: rig.source,
        dest: path.relative(ROOT, path.join(SCRATCH, rig.name)),
        error: error && error.stack ? error.stack : String(error)
      };
      console.error(`${rig.name}: FAILED ${error && error.message ? error.message : error}`);
    }
  }

  fs.mkdirSync(path.dirname(OUTPUT), {recursive: true});
  fs.writeFileSync(OUTPUT, JSON.stringify(report, null, 2) + '\n');
  console.log(`Wrote ${path.relative(ROOT, OUTPUT)} (${report.ok ? 'PASS' : 'FAIL'})`);
  if (!report.ok) process.exitCode = 1;
}

main();
