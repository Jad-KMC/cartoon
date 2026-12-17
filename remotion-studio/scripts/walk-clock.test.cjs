// Capture-only duck walk clock: 24 fps waddle phase, modulo 16 frames.
const assert = require('node:assert/strict');
const {clockBatch} = require('./walk-clock.cjs');

const pos = (lines, text) => {
  const i = lines.indexOf(text);
  assert.ok(i >= 0, 'missing ' + text);
  return i;
};
const phaseBefore = (batch, shot) => {
  const lines = batch.split('\n');
  const line = lines.slice(0, pos(lines, 'screenshot ' + shot))
    .filter(l => l.startsWith('data walkPhase=')).at(-1);
  assert.ok(line, 'missing walkPhase before ' + shot);
  return line.slice('data walkPhase='.length);
};

const walk = [
  'data locomotionState=1',
  'data emotionState=0',
  'data beakPhoneme=1',
  'advance 0ms',
  'screenshot 0.png',
  'advance 100ms',
  'data emotionState=2',
  'data beakPhoneme=7',
  'data farPupilX=0.4',
  'advance 0ms',
  'screenshot 100.png',
  'advance 900ms',
  'screenshot 1000.png',
  ''
].join('\n');
const out = clockBatch(walk);
assert.equal(typeof out, 'string');
const lines = out.split('\n');
const p0 = pos(lines, 'data walkPhase=0');
const p24 = pos(lines, 'data walkPhase=2.4');
const p8 = pos(lines, 'data walkPhase=8');
assert.ok(p0 > pos(lines, 'data beakPhoneme=1') && p0 < pos(lines, 'screenshot 0.png'));
for (const update of ['data emotionState=2', 'data beakPhoneme=7', 'data farPupilX=0.4'])
  assert.ok(p24 > pos(lines, update), 'walkPhase must follow ' + update);
assert.ok(p24 < pos(lines, 'screenshot 100.png'));
assert.ok(p8 < pos(lines, 'screenshot 1000.png'));
for (const line of lines.filter(l => l.startsWith('data walkPhase='))) {
  const phase = Number(line.slice('data walkPhase='.length));
  assert.ok(Number.isFinite(phase) && phase >= 0 && phase < 16, line);
}

const reentry = [
  'data locomotionState=1',
  'advance 0ms',
  'screenshot 0.png',
  'advance 100ms',
  'screenshot 100.png',
  'advance 100ms',
  'data locomotionState=0',
  'advance 0ms',
  'screenshot 200.png',
  'advance 100ms',
  'screenshot 300.png',
  'advance 100ms',
  'data locomotionState=1',
  'advance 0ms',
  'screenshot 400.png',
  'advance 100ms',
  'screenshot 500.png',
  ''
].join('\n');
const again = clockBatch(reentry);
assert.equal(phaseBefore(again, '0.png'), '0');
assert.equal(phaseBefore(again, '100.png'), '2.4');
assert.equal(phaseBefore(again, '400.png'), '0');
assert.equal(phaseBefore(again, '500.png'), '2.4');
const reentryLines = again.split('\n');
const idle = reentryLines.slice(pos(reentryLines, 'data locomotionState=0'),
  reentryLines.lastIndexOf('data locomotionState=1'));
assert.deepEqual(idle.filter(l => l.startsWith('data walkPhase=')), []);

const idleBatch = [
  'data locomotionState=0',
  'data emotionState=1',
  'advance 0ms',
  'screenshot 0.png',
  'advance 100ms',
  'screenshot 100.png',
  ''
].join('\n');
assert.equal(clockBatch(idleBatch), idleBatch);
console.log('Walk clock: entry phase 0, 24fps phase 2.4, facial updates, wrap, reentry reset and idle passed');

const stop = clockBatch('data locomotionState=1\nadvance 600ms\nscreenshot end.png\nadvance 67ms\ndata locomotionState=0\nscreenshot idle.png\n');
const landing = Number(phaseBefore(stop, 'end.png'));
assert.ok(landing > 43 && landing < 44);
