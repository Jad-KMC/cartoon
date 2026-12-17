// PIPE-BIND for sections 4 and 5 (wired, not verified): reach and grips, built-in prop hiding,
// Dozlo's posture, lean and head pitch, Dippa's head turn onto headYaw.
const assert = require('node:assert/strict');
const {planScene} = require('../.rig/lib/rig');
const {lowerDippa} = require('../.rig/lib/dippa-attention');
const {checkManifest} = require('@wattle/performance-engine');

// Dippa's head: pitch -> headTilt; turn -> headYaw from -1 (three-quarter) to 0 (frontal), mirrored once.
assert.equal(lowerDippa({headTurn: 0.4, headPitch: 0.2}, false).headYaw, -0.6);
assert.equal(lowerDippa({headTurn: 0.4}, true).headYaw, -1, 'a mirrored Dippa turning screen right turns away: clamps at three-quarter');
assert.equal(lowerDippa({headPitch: 0.2}, false).headTilt, 0.2);

const scene = {id:'hands-posture', title:'t', durationSec:6, background:'', mixer:true, performanceVersion:1, seed:3,
  characters:{
    koala:[{sec:0, x:700, y:640, locomotion:'seated'}, {sec:4, x:700, y:640, locomotion:'stand_up'}, {sec:4.6, x:700, y:640, locomotion:'idle_stand'}],
    duck:[{sec:0, x:420, y:650, locomotion:'idle_stand'}]},
  props:[{id:'feather', spritePath:'props/learning_nature/blue_feather.png', keyframes:[{sec:0, x:560, y:560}]}],
  propOwners:{feather:'duck'},
  performances:[
    {id:'d.present', actor:'duck', start:{atMs:500}, durationMs:1500, action:'reach', side:'R', target:{kind:'point', x:500, y:470}},
    {id:'d.give', actor:'duck', start:{after:'d.present'}, durationMs:800, action:'give', side:'R', prop:'feather', to:'koala', approachStartMs:1200},
    {id:'k.take', actor:'koala', start:{atMs:1200}, durationMs:2200, action:'reach', side:'L', target:{kind:'point', x:500, y:470}}]};
const m = planScene(scene, 30, 12, 'probe');
assert.deepEqual(checkManifest(m), []);
const at = (a, ms) => m.actors[a].samples.filter(s => s.ms <= ms).at(-1).data;
for (const a of ['koala', 'duck']) assert.ok(m.actors[a].samples.every(s => s.data.hideNativeProps === 1), a + ' hides built-in props');
assert.equal(at('koala', 0).posture, 2); assert.equal(at('koala', 0).locomotionState, 0);
assert.equal(at('koala', 4200).posture, 3); assert.equal(at('koala', 5000).posture, 0);
assert.equal(at('duck', 1500).gripR, 8); assert.ok(at('duck', 1500).reachRWeight > 0.99);
assert.equal(at('koala', 2400).gripL, 8, 'Dozlo closes from contact');
assert.equal(at('koala', 3000).gripL, 8, 'and holds after transfer');
assert.equal(at('duck', 3000).gripR, -1, 'Dippa lets go');
assert.ok(!('reachRX' in at('koala', 0)) || at('koala', 0).reachLWeight === 0);
// Production refuses the wired hands.
assert.throws(() => planScene(scene, 30, 12, 'production'), /wired/);
// No posture or hand data on scenes that do not use them.
const plain = planScene({...scene, id:'plain', props:[], propOwners:undefined, performances:[{id:'v', actor:'duck', start:{atMs:0}, durationMs:1000, action:'hold_focus', target:{kind:'viewer'}}],
  characters:{...scene.characters, koala:[{sec:0, x:700, y:640, locomotion:'idle_stand'}]}}, 30, 12, 'probe');
for (const a of ['koala', 'duck']) for (const s of plain.actors[a].samples)
  for (const key of ['posture', 'reachRX', 'gripR', 'hideNativeProps']) assert.ok(!(key in s.data), a + ' ' + key);
console.log('Hands and posture: reach, grips through a give, built-in prop hiding, posture, Dippa head turn and production refusal passed');
