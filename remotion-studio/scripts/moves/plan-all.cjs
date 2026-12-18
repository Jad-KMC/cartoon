// Plans every move probe in src/episodes/moves/*.json on the performance route (probe mode),
// fails (exit 1) on any error diagnostic or non-performance route, and prints the capture commands
// Astra runs for each move.
// Usage (after npm run build:rig): node scripts/moves/plan-all.cjs [ITEM-ID ...]
const fs = require('node:fs');
const path = require('node:path');
const rig = require('../../.rig/lib/rig');
const {checkDrawLineBounds} = require('../../.rig/lib/drawn-line');
const {plan, format, isError, checkManifest} = require('@wattle/performance-engine');

const movesDir = path.resolve(__dirname, '../../src/episodes/moves');
const filter = new Set(process.argv.slice(2).map((s) => s.replace(/\.json$/i, '')));

const files = fs
  .readdirSync(movesDir)
  .filter((f) => f.endsWith('.json'))
  .sort()
  .filter((f) => filter.size === 0 || filter.has(f.replace(/\.json$/i, '')));

if (files.length === 0) {
  console.error('No move probe JSON files found in ' + movesDir);
  process.exit(1);
}

let bad = 0;
const captureCommands = [];

for (const file of files) {
  const id = file.replace(/\.json$/i, '');
  const abs = path.join(movesDir, file);
  const rel = path.posix.join('src/episodes/moves', file);
  let script;
  try {
    script = JSON.parse(fs.readFileSync(abs, 'utf8'));
  } catch (e) {
    console.log('PARSE ERROR in ' + rel + ': ' + e.message);
    bad++;
    continue;
  }

  if (!Array.isArray(script.scenes) || script.scenes.length !== 1) {
    console.log('ERROR ' + id + ': expected exactly 1 scene, got ' + (script.scenes ? script.scenes.length : 0));
    bad++;
    continue;
  }

  const scene = script.scenes[0];
  const hz = script.steppedCharacterFps ?? 30;
  let m;
  try {
    m = rig.planScene(scene, script.fps, hz, 'probe');
  } catch (e) {
    console.log('PLAN ERROR in ' + id + ' (' + scene.id + '):\n' + e.message);
    bad++;
    continue;
  }

  if (m.route !== 'performance') {
    console.log('ERROR ' + id + ': expected performance route, got ' + m.route);
    bad++;
  }

  const probs = checkManifest(m);
  if (probs.length) {
    console.log('MANIFEST ERROR in ' + id + ':\n' + probs.join('\n'));
    bad++;
  }

  const {diagnostics} = plan(scene, {
    fps: script.fps,
    hz,
    adapters: rig.adapters,
    mode: 'probe',
    mixer: rig.mixerOptions(scene),
  });
  for (const d of diagnostics) {
    console.log((isError(d) ? 'ERROR ' : 'warn  ') + id + ': ' + format(d));
  }
  if (diagnostics.some(isError)) bad++;

  const bounds = checkDrawLineBounds(scene);
  if (!bounds.ok) {
    console.log('ERROR P7_DRAW_BOUNDS in ' + id + ': ' + bounds.message);
    bad++;
  }

  console.log(
    id +
      ': route ' +
      m.route +
      ', ' +
      m.durationFrames +
      ' frames (' +
      scene.durationSec +
      's @ ' +
      script.fps +
      'fps), handoffs ' +
      m.handoffs.length +
      ', diagnostics ' +
      diagnostics.length
  );
  captureCommands.push('node scripts/capture.cjs ' + rel + ' --mode=probe');
}

console.log('');
console.log('Summary: ' + files.length + ' move(s) checked, ' + bad + ' error(s).');
console.log('');
console.log('Astra capture commands (run from remotion-studio/ after npm run build:rig):');
for (const cmd of captureCommands) {
  console.log('  ' + cmd);
}

process.exit(bad ? 1 : 0);
