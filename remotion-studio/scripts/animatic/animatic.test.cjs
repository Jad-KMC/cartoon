#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const STUDIO_ROOT = path.resolve(__dirname, '../..');
const REPO_ROOT = path.resolve(STUDIO_ROOT, '..');
const SCREENPLAY_PATH = path.join(REPO_ROOT, 'docs', 'episodes', 'ep01_screenplay.md');
const LINES_PATH = path.join(__dirname, 'lines.json');
const ANIMATIC_PATH = path.join(STUDIO_ROOT, 'src', 'episodes', 'animatic', 'ep01_animatic.json');
const PLATES_ROOT = path.join(STUDIO_ROOT, 'public', 'assets', 'plates');

function parseMmss(s) {
  const [m, sec] = s.split(':').map(Number);
  return m * 60 + sec;
}

function parseScreenplayMeta(mdText) {
  const sceneRe = /^##\s+(\d+)\s+·\s+(.+?)\s+\|\s+(\d+:\d+)[–-](\d+:\d+)/;
  const boldRe = /^\*\*(.+?)\*\*\s*(.*)$/;
  const scenes = [];
  let spokenCount = 0;

  for (const raw of mdText.split(/\r?\n/)) {
    const s = raw.trim();
    if (!s) continue;
    const sm = s.match(sceneRe);
    if (sm) {
      scenes.push({
        scene: Number(sm[1]),
        title: sm[2].trim(),
        startSec: parseMmss(sm[3]),
        endSec: parseMmss(sm[4]),
      });
      continue;
    }
    const bm = s.match(boldRe);
    if (!bm) continue;
    const parts = bm[1].split('·').map((p) => p.trim());
    const hasSpeaker = parts.some((p) => {
      const h = p.split(',')[0].trim().toUpperCase();
      return h === 'DIPPA' || h === 'DOZLO' || h === 'BOTH';
    });
    if (hasSpeaker && bm[2].trim().length > 0) {
      spokenCount += 1;
    }
  }
  return { scenes, spokenCount };
}

// 1. Parse screenplay headings & spoken line count
const md = fs.readFileSync(SCREENPLAY_PATH, 'utf8');
const { scenes: spScenes, spokenCount } = parseScreenplayMeta(md);
assert.equal(spScenes.length, 13, 'expected 13 scenes in screenplay');

// 2. Verify lines.json & WAV files
const linesDoc = JSON.parse(fs.readFileSync(LINES_PATH, 'utf8'));
assert.equal(linesDoc.lines.length, spokenCount, `lines.json count (${linesDoc.lines.length}) != screenplay spoken lines (${spokenCount})`);

let totalWavBytes = 0;
const lineMap = new Map();
for (const ln of linesDoc.lines) {
  assert.ok(ln.id && ln.text && ln.audioFile, `line missing metadata: ${JSON.stringify(ln)}`);
  assert.ok(ln.engine === 'espeak' || ln.engine === 'say', `invalid engine '${ln.engine}' on ${ln.id}`);
  assert.ok(typeof ln.voice === 'string' && ln.voice.length > 0, `missing voice on ${ln.id}`);
  assert.ok(ln.durationSec > 0.05, `line ${ln.id} has non-positive/empty durationSec=${ln.durationSec}`);
  const wavFull = path.join(STUDIO_ROOT, 'public', ln.audioFile);
  assert.ok(fs.existsSync(wavFull), `missing WAV file: ${wavFull}`);
  const st = fs.statSync(wavFull);
  assert.ok(st.size > 1000, `WAV file suspiciously small (${st.size} B): ${ln.audioFile}`);
  totalWavBytes += st.size;
  lineMap.set(ln.id, ln);
}
assert.ok(totalWavBytes <= 20 * 1024 * 1024, `audio total ${totalWavBytes} exceeds 20 MB limit`);

// 3. Verify ep01_animatic.json scene start times, cues, marks, and crops
const animatic = JSON.parse(fs.readFileSync(ANIMATIC_PATH, 'utf8'));
assert.equal(animatic.scenes.length, spScenes.length, 'animatic scene count != screenplay scene count');

let cursorSec = 0;
let cueCount = 0;
const seenCueIds = new Set();

for (let i = 0; i < animatic.scenes.length; i++) {
  const sc = animatic.scenes[i];
  const sp = spScenes[i];
  assert.equal(cursorSec, sp.startSec, `scene ${i + 1} startSec=${cursorSec} != screenplay ${sp.startSec}`);
  assert.equal(sc.durationSec, sp.endSec - sp.startSec, `scene ${i + 1} durationSec=${sc.durationSec} != ${sp.endSec - sp.startSec}`);
  cursorSec += sc.durationSec;

  // Plate exists and every mark & named crop exists on it
  assert.ok(sc.plate && sc.plate.id, `scene ${sc.id} missing plate`);
  const plateJsonPath = path.join(PLATES_ROOT, sc.plate.id, 'plate.json');
  assert.ok(fs.existsSync(plateJsonPath), `plate.json not found for ${sc.plate.id}`);
  const plate = JSON.parse(fs.readFileSync(plateJsonPath, 'utf8'));
  const markIds = new Set(plate.marks.map((m) => m.id));
  const cropIds = new Set(Object.keys(plate.crops));

  if (sc.plate.crop) {
    assert.ok(cropIds.has(sc.plate.crop), `scene ${sc.id} unknown crop '${sc.plate.crop}' on plate '${plate.id}'`);
  }
  for (const cam of sc.plate.camera || []) {
    if (typeof cam.crop === 'string') {
      assert.ok(cropIds.has(cam.crop), `scene ${sc.id} unknown camera crop '${cam.crop}' on plate '${plate.id}'`);
    }
  }
  for (const who of ['koala', 'duck']) {
    for (const kf of sc.characters[who] || []) {
      if (kf.mark) {
        assert.ok(markIds.has(kf.mark), `scene ${sc.id} ${who} unknown mark '${kf.mark}' on plate '${plate.id}'`);
      }
    }
  }

  // Dialogue cues match lines.json actual durations
  for (const d of sc.dialogue || []) {
    const src = lineMap.get(d.id);
    assert.ok(src, `unknown dialogue id '${d.id}' in ${sc.id}`);
    assert.equal(src.scene, sp.scene, `dialogue '${d.id}' in wrong scene`);
    assert.ok(Math.abs((d.endSec - d.startSec) - src.durationSec) <= 0.02, `cue '${d.id}' duration mismatch`);
    seenCueIds.add(d.id);
    cueCount += 1;
  }
}

assert.equal(cursorSec, 557, `total episode runtime ${cursorSec}s != 557s (9:17)`);
assert.equal(cueCount, spokenCount, `animatic cue count (${cueCount}) != screenplay spoken lines (${spokenCount})`);
assert.equal(seenCueIds.size, spokenCount, 'duplicate or missing spoken line IDs in animatic');

console.log(
  `animatic.test.cjs: 13 scenes (557s = 9:17), ${spokenCount} WAVs (${(totalWavBytes / (1024 * 1024)).toFixed(2)} MB, engine=${linesDoc.engine}), all marks & crops passed.`
);
