// PIPE-PROPS compositor: props ride the measured sockets, switch owner at transfer without a
// jump, span both grips during contact, and get the front grip key over the holding hand.
// Sockets here are a stand-in (the reach target while reaching, else a fixed rest point);
// the native render supplies the real ones.
const assert = require('node:assert/strict');
const {planScene} = require('../.rig/lib/rig');
const {heldProp, gripOverlays} = require('../.rig/lib/held-props');
const {passRecord, validateResults, logicalOwnership} = require('@wattle/performance-engine');
const ep = require('../src/episodes/hands_posture_probe.json');

function fake(m) {
  const records = [];
  for (const pass of m.passes) {
    const sock = s => {
      // A solved capture: at full weight the socket is on its goal; easing, near the IK target.
      const goal = k => m.reachGoals?.[pass.actor]?.find(g => g.ms === s.ms && g.side === k);
      const side = k => goal(k) ? {x: goal(k).x, y: goal(k).y, rotation: 0.3}
        : s.data['reach' + k + 'Weight'] > 0.5 ? {x: s.data['reach' + k + 'X'], y: s.data['reach' + k + 'Y'], rotation: 0.3}
        : {x: k === 'R' ? 450 : 270, y: 520, rotation: 1.4};
      return {ownership: logicalOwnership(m, pass.actor, s.ms), sockets: {gripR: side('R'), gripL: side('L')}};
    };
    records.push(passRecord(m, pass, sock, pass.dependsOn.map(d => records.find(r => r.pass === d)), {calibration: {revision: 'test', method: 'stand-in'}}));
  }
  const {results, errors} = validateResults(m, records);
  assert.ok(results, errors.join('\n'));
  return results;
}

{ // The handoff.
  const scene = ep.scenes[1], fps = ep.fps;
  const m = planScene(scene, fps, ep.steppedCharacterFps, 'probe');
  const v = fake(m);
  const prop = scene.props[0];
  const h = m.handoffs[0];
  let prev, owners = new Set();
  for (let f = 0; f < m.durationFrames; f++) {
    const s = heldProp(v, scene, prop, prop.size, f, fps, 0.95);
    assert.ok(s, 'the feather is always in a hand at ' + f);
    const ms = f * 1000 / fps;
    if (ms < h.contactMs || ms >= h.transferMs) owners.add(s.anchor.join()); // inside contact the held point slides between grips
    if (prev && Math.abs(ms - h.transferMs) < 1000 / fps) {
      // At the switch the sprite's own geometry is continuous: compare where the koala grip point is drawn.
      const at = (sp, g) => {
        const k = sp.scaleX, dx = (g[0] - sp.anchor[0]) * k, dy = (g[1] - sp.anchor[1]) * sp.scaleY;
        return [sp.x + dx * Math.cos(sp.rotation) - dy * Math.sin(sp.rotation), sp.y + dx * Math.sin(sp.rotation) + dy * Math.cos(sp.rotation)];
      };
      const [a, b] = [at(prev, prop.grips.koala), at(s, prop.grips.koala)];
      assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 3, 'no jump at transfer ' + JSON.stringify([a, b]));
    }
    prev = s;
  }
  assert.equal(owners.size, 2, 'held first by Dippa (duck grip point), then by Dozlo');
  const contact = Math.ceil(((h.contactMs + h.transferMs) / 2) * fps / 1000);
  const ov = gripOverlays(v, scene, contact, fps);
  assert.equal(ov.length, 2, 'both hands show their front grip key during contact');
  assert.ok(ov.every(o => o.src.endsWith('front8.png')));
}
{ // The pencil never changes hands: it keeps holdAngle to the socket and the pencil key.
  const scene = ep.scenes[0], fps = ep.fps;
  const m = planScene(scene, fps, ep.steppedCharacterFps, 'probe');
  const v = fake(m);
  const prop = scene.props[0];
  const f = 60;
  const s = heldProp(v, scene, prop, prop.size, f, fps, 0.55);
  assert.ok(Math.abs(s.rotation - (0.3 + 0.82)) < 1e-9, 'socket rotation + holdAngle');
  const ov = gripOverlays(v, scene, f, fps);
  assert.deepEqual(ov.map(o => o.src), ['assets/grip_keys/koala_front5.png']);
}
{ // Astra's Dec 17 native capture (round 2): the measured paws were 139 px apart for a 100 px grip
  // span, and the feather jumped 33 px at the owner switch. The blend across the contact window
  // must carry it over with no step bigger than the hands' own motion.
  const fs = require('node:fs'), path = require('node:path');
  const dir = path.join(__dirname, 'fixtures/hands-round2');
  const old = require(dir + '/probe-round2.json'), scene = old.scenes[1], prop = scene.props[0];
  const m = JSON.parse(fs.readFileSync(dir + '/hands_give/manifest.json', 'utf8'));
  const recs = fs.readdirSync(dir + '/hands_give/results').map(f => JSON.parse(fs.readFileSync(path.join(dir, 'hands_give/results', f), 'utf8')));
  const {results: v, errors} = validateResults(m, recs);
  assert.ok(v, errors.join('\n'));
  const h = m.handoffs[0];
  const at = (sp, g) => {
    const dx = (g[0] - sp.anchor[0]) * sp.scaleX, dy = (g[1] - sp.anchor[1]) * sp.scaleY;
    return [sp.x + dx * Math.cos(sp.rotation) - dy * Math.sin(sp.rotation), sp.y + dx * Math.sin(sp.rotation) + dy * Math.cos(sp.rotation)];
  };
  let prev, worst = 0;
  const from = Math.floor(h.contactMs * old.fps / 1000) - 3, to = Math.ceil(h.transferMs * old.fps / 1000) + 6;
  for (let f = from; f <= to; f++) {
    const c = at(heldProp(v, scene, prop, prop.size, f, old.fps, 0.95), [68, 87]);
    if (prev) worst = Math.max(worst, Math.hypot(c[0] - prev[0], c[1] - prev[1]));
    prev = c;
  }
  assert.ok(worst < 6, 'largest frame step through the handoff ' + worst.toFixed(1) + ' px');
}
console.log('Held props: feather rides Dippa then Dozlo with no jump at transfer (also on Astra\'s Dec 17 native capture), both grip keys in contact, pencil holds its angle and key 5');
