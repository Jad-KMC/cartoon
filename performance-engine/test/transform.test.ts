import {test} from 'node:test';
import assert from 'node:assert/strict';
import {localToWorld, screenToWorld, screenXToRig, worldToLocal, worldToScreen} from '../src/transform';
import {foot} from '../src/contract';

const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);
const placements = [
  {x: 520, y: 640}, {x: 820, y: 650, flipX: true}, {x: 300.5, y: 700, scale: 0.62},
  {x: 1100, y: 610, scale: 1.37, flipX: true}, {x: -40, y: 655, scale: 0.9},
];

test('feet are read from the rig contract', () => {
  assert.equal(foot('koala'), 644);
  assert.equal(foot('duck'), 669);
});

test('world <-> local round trips for flipped, scaled and moving actors', () => {
  for (const actor of ['koala', 'duck'] as const) for (const p of placements) for (const w of [{x: 0, y: 0}, {x: 640, y: 360}, {x: 1279.5, y: 719}]) {
    const back = localToWorld(worldToLocal(w, p, foot(actor)), p, foot(actor));
    close(back.x, w.x, 1e-9); close(back.y, w.y, 1e-9);
  }
});

test('matches RivePuppet CSS: left = x - 360, top = y - foot, origin (360, foot), scale(+-s, s)', () => {
  for (const actor of ['koala', 'duck'] as const) for (const p of placements) {
    const f = foot(actor), s = p.scale ?? 1, sx = p.flipX ? -s : s;
    for (const l of [{x: 360, y: f}, {x: 495, y: 455}, {x: 10, y: 700}]) {
      // CSS: element box at (left, top); point = box + origin + S * (l - origin).
      const css = {x: (p.x - 360) + 360 + sx * (l.x - 360), y: (p.y - f) + f + s * (l.y - f)};
      const w = localToWorld(l, p, f);
      close(w.x, css.x); close(w.y, css.y);
    }
  }
});

test('the plan\'s formula: local X = 360 + (worldX - actorX) / signedScale, local Y = foot + (worldY - actorY) / scale', () => {
  const l = worldToLocal({x: 700, y: 500}, {x: 820, y: 650, scale: 0.8, flipX: true}, 669);
  close(l.x, 360 + (700 - 820) / -0.8); close(l.y, 669 + (500 - 650) / 0.8);
});

test('camera round trips and stays out of world solving', () => {
  const size = {width: 1280, height: 720};
  for (const cam of [{zoom: 1, panX: 0, panY: 0}, {zoom: 1.4, panX: -120, panY: 35}, {zoom: 0.8, panX: 60, panY: -20}])
    for (const w of [{x: 0, y: 0}, {x: 640, y: 360}, {x: 1000, y: 650}]) {
      const back = screenToWorld(worldToScreen(w, cam, size), cam, size);
      close(back.x, w.x, 1e-9); close(back.y, w.y, 1e-9);
    }
  // Identity camera leaves world points alone.
  const p = worldToScreen({x: 123, y: 456}, {zoom: 1, panX: 0, panY: 0}, size);
  close(p.x, 123); close(p.y, 456);
});

test('the mirror is applied exactly once', () => {
  const flipped = {x: 820, y: 650, flipX: true};
  // A target to the actor's screen right is positive in screen space and negative in rig space.
  assert.equal(screenXToRig(0.5, flipped), -0.5);
  assert.equal(screenXToRig(screenXToRig(0.5, flipped), flipped), 0.5);
  assert.equal(screenXToRig(0.5, {x: 0, y: 0}), 0.5);
  // A world point to the right of a flipped actor lands on the artboard's left.
  assert.ok(worldToLocal({x: 900, y: 650}, flipped, 669).x < 360);
});
