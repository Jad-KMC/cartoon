// ENG-TEST scene: plans on the performance route with no errors (including out-of-reach goals), the beats are in
// order, the stand-in voices and cues line up with the dialogue, and the compositor holds the feather and draws the
// pencil line on sockets stood in by the reach goals (the native render supplies the measured ones).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {planScene, adapters} = require('../.rig/lib/rig');
const {heldProp} = require('../.rig/lib/held-props');
const {tipPath} = require('../.rig/lib/drawn-line');
const {plan, isError, format, checkManifest, passRecord, validateResults, logicalOwnership} = require('@wattle/performance-engine');
const script = require('../src/episodes/eng_test.json');
const scene = script.scenes[0], fps = script.fps, hz = script.steppedCharacterFps;
const root = path.join(__dirname, '..', 'public');

// Planning: no errors, no out-of-reach goal.
const {diagnostics} = plan(scene, {fps, hz, adapters, mode: 'probe', mixer: true});
assert.deepEqual(diagnostics.filter(isError).map(format), []);
assert.ok(!diagnostics.some(d => d.code === 'E_REACH' || d.code === 'W_REACH'), 'every hand goal is within reach');
const m = planScene(scene, fps, hz, 'probe');
assert.deepEqual(checkManifest(m), []);
assert.equal(script.fps, 30); assert.equal(hz, 30, 'Dippa speaks: speech-curve-2 needs 30 fps native sampling');
assert.equal(scene.durationSec, 40);

// Beats in order: pickup < approach < contact < transfer < set-down < buzz; Dozlo keeps the pencil, takes with his left paw.
const h = m.handoffs[0];
assert.ok(h.support.pickup.ms < h.approachStartMs && h.approachStartMs < h.contactMs && h.contactMs < h.transferMs && h.transferMs < h.support.setDown.ms);
const buzz = scene.sfx.find(s => s.id === 'buzz').startSec * 1000;
assert.ok(h.support.setDown.ms < buzz && buzz < 35000);
assert.equal(m.propHands.feather.find(c => c.actor === 'koala').side, 'L');
assert.deepEqual(m.propHands.pencil, [{ms: 0, actor: 'koala', side: 'R'}], 'the pencil never changes hands');
const at = (a, ms) => m.actors[a].samples.filter(s => s.ms <= ms).at(-1).data;
assert.equal(at('koala', h.transferMs + 500).gripL, 8, 'Dozlo holds the feather in his left paw');
assert.equal(at('koala', h.transferMs + 500).gripR, 5, 'and the pencil in his right');
assert.equal(at('duck', h.support.pickup.ms + 500).gripR, 8, 'Dippa closes on the feather from pickup');
assert.ok(at('koala', h.support.setDown.ms + 500).gripL < 8, 'Dozlo opens his hand after set-down');

// Dialogue: per speaker in order and not overlapping; audio files exist; cues span the line.
for (const who of ['koala', 'duck']) {
  const lines = scene.dialogue.filter(l => l.speaker === who).sort((a, b) => a.startSec - b.startSec);
  lines.forEach((l, i) => { if (i) assert.ok(l.startSec >= lines[i - 1].endSec, l.id + ' overlaps'); });
}
for (const l of scene.dialogue) {
  assert.ok(l.endSec <= scene.durationSec, l.id + ' ends inside the scene');
  assert.ok(fs.existsSync(path.join(root, l.audioFile)), 'missing ' + l.audioFile);
  const cues = l.rhubarb.mouthCues;
  assert.equal(cues[0].start, 0);
  assert.ok(Math.abs(cues.at(-1).end - (l.endSec - l.startSec)) < 0.011, l.id + ' cues span the line');
  cues.forEach((c, i) => { assert.ok(c.end > c.start); if (i) assert.equal(c.start, cues[i - 1].end); });
}
assert.ok(fs.existsSync(path.join(root, scene.sfx[0].audioFile)));
assert.ok(fs.existsSync(path.join(root, 'assets', scene.backgroundPath)));
assert.ok(scene.dialogue.filter(l => l.speaker === 'duck').every(l => l.endSec <= 38.6), 'the closing line is not cut by the end');

// Compositor on stand-in sockets (the reach goal while reaching, else a rest point).
const records = [];
for (const pass of m.passes) {
  const sock = s => {
    const goal = k => m.reachGoals?.[pass.actor]?.find(g => g.ms === s.ms && g.side === k);
    const side = k => goal(k) ? {x: goal(k).x, y: goal(k).y, rotation: 0.3}
      : s.data['reach' + k + 'Weight'] > 0.5 ? {x: s.data['reach' + k + 'X'], y: s.data['reach' + k + 'Y'], rotation: 0.3}
      : {x: k === 'R' ? 450 : 270, y: 520, rotation: 1.4};
    return {ownership: logicalOwnership(m, pass.actor, s.ms), sockets: {gripR: side('R'), gripL: side('L')}};
  };
  records.push(passRecord(m, pass, sock, pass.dependsOn.map(d => records.find(r => r.pass === d)), {calibration: {revision: 'test', method: 'stand-in'}}));
}
const {results: v, errors} = validateResults(m, records);
assert.ok(v, (errors ?? []).join('\n'));
const feather = scene.props.find(p => p.id === 'feather');
const frameOf = ms => Math.ceil(ms * fps / 1000);
assert.equal(heldProp(v, scene, feather, feather.size, frameOf(h.support.pickup.ms) - 2, fps, 0.95), undefined, 'the feather stands on the table before pickup');
assert.ok(heldProp(v, scene, feather, feather.size, frameOf(h.support.pickup.ms) + 2, fps, 0.95), 'Dippa has it after pickup');
assert.ok(heldProp(v, scene, feather, feather.size, frameOf(h.transferMs) + 5, fps, 0.95), 'Dozlo has it after transfer');
assert.equal(heldProp(v, scene, feather, feather.size, frameOf(h.support.setDown.ms) + 2, fps, 0.95), undefined, 'and it is back on the table after set-down');
{ // At pickup the quill's duck grip point is where Dippa's wing already is: the sprite does not jump.
  const k = feather.keyframes[0], g = feather.grips.duck, pf = frameOf(h.support.pickup.ms);
  const s = heldProp(v, scene, feather, feather.size, pf, fps, 0.95);
  const world = [k.x + (g[0] - feather.size[0] / 2) * k.scale, k.y + (g[1] - feather.size[1] / 2) * k.scale];
  const jump = Math.hypot(s.x - world[0], s.y - world[1]);
  assert.ok(jump < 5, 'no jump at pickup: ' + jump);
  // Rotation eases from the table's (0) to the hand's over 300 ms: no snap on the first frame, settled after.
  assert.ok(Math.abs(s.rotation) < 0.05, 'upright on the pickup frame: ' + s.rotation);
  const late = heldProp(v, scene, feather, feather.size, pf + 12, fps, 0.95);
  assert.ok(Math.abs(late.rotation) > 0.5, 'turned to the hand after 300 ms');
  const sd = frameOf(h.support.setDown.ms), end = heldProp(v, scene, feather, feather.size, sd - 1, fps, 0.95);
  assert.ok(Math.abs(end.rotation) < 0.05, 'upright again as it is set down: ' + end.rotation);
}
const pencil = scene.props.find(p => p.id === 'pencil');
for (let f = 0; f < m.durationFrames; f += 7) assert.ok(heldProp(v, scene, pencil, pencil.size, f, fps, 0.55), 'pencil in hand at ' + f);

const tip = tipPath(v, scene, scene.drawLine, fps);
assert.ok(tip.length > 300, 'one tip point per frame of the stroke');
assert.ok(tip[0].frame >= frameOf(scene.drawLine.startMs) && tip.at(-1).frame < frameOf(scene.drawLine.endMs));
assert.ok(tip.every(p => Number.isFinite(p.x) && Number.isFinite(p.y)));
console.log('ENG-TEST scene: plan with no out-of-reach goals, beats, grips, voices and cues, feather pickup and set-down, drawn line passed');
