#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const STUDIO_ROOT = path.resolve(__dirname, '../..');
const {
  cropTransform,
  canvasToScreen,
  layerOffset,
  floorYAt,
  scaleAt,
  depthScaleAt,
  flipXForFacing,
  markPose,
  resolveMarks,
} = require(path.join(STUDIO_ROOT, '.world', 'lib', 'world', 'plate.js'));

function approx(a, b, eps = 1e-6) {
  assert.ok(Math.abs(a - b) <= eps, `expected ${a} ≈ ${b} (eps ${eps})`);
}

// 1. cropTransform: 1:1 wide crop on 1920x1080 + zoomed crop
{
  const wide = [480, 270, 1920, 1080];
  const t = cropTransform(wide, [1920, 1080]);
  approx(t.scaleX, 1);
  approx(t.scaleY, 1);
  approx(t.offsetX, -480);
  approx(t.offsetY, -270);
  const [sx, sy] = canvasToScreen([1440, 810], wide, [1920, 1080]);
  approx(sx, 960);
  approx(sy, 540);

  const zoomed = [960, 540, 960, 540];
  const tz = cropTransform(zoomed, [1920, 1080]);
  approx(tz.scaleX, 2);
  approx(tz.scaleY, 2);
  const [zsx, zsy] = canvasToScreen([1440, 810], zoomed, [1920, 1080]);
  approx(zsx, 960);
  approx(zsy, 540);
}

// 2. layerOffset: parallax 1.0 vs 0.1 vs 1.3 and zero at rest
{
  const rest = [480, 270, 1920, 1080];
  const panned = [680, 270, 1920, 1080]; // camera panned +200px right
  const atRest = layerOffset({ parallax: 1.0 }, rest, rest);
  approx(atRest.x, 0);
  approx(atRest.y, 0);

  const stage = layerOffset({ parallax: 1.0 }, panned, rest);
  const sky = layerOffset({ parallax: 0.1 }, panned, rest);
  const front = layerOffset({ parallax: 1.3 }, panned, rest);
  approx(stage.x, -200);
  approx(sky.x, -20);
  approx(front.x, -260);
  assert.ok(Math.abs(sky.x) < Math.abs(stage.x) && Math.abs(stage.x) < Math.abs(front.x));
}

// 3. floorYAt: linear interpolation and clamping
{
  const plate = {
    floorLine: [
      [0, 1200],
      [1440, 1140],
      [2880, 1180],
    ],
  };
  approx(floorYAt(plate, -100), 1200);
  approx(floorYAt(plate, 720), 1170);
  approx(floorYAt(plate, 2160), 1160);
  approx(floorYAt(plate, 3200), 1180);
}

// 4. depthScaleAt & scaleAt: base scales (koala 1.0, duck 0.8) and clamping
{
  const plate = {
    depthScale: { y0: 1230, s0: 1.0, y1: 1030, s1: 0.8 },
  };
  approx(depthScaleAt(plate.depthScale, 1230), 1.0);
  approx(depthScaleAt(plate.depthScale, 1130), 0.9);
  approx(depthScaleAt(plate.depthScale, 1030), 0.8);
  // Clamp beyond both bounds
  approx(depthScaleAt(plate.depthScale, 1500), 1.0);
  approx(depthScaleAt(plate.depthScale, 800), 0.8);

  approx(scaleAt(plate, 1130, 'koala'), 0.9);
  approx(scaleAt(plate, 1130, 'duck'), 0.72);
}

// 5. flipX for Dozlo (faces right) vs Dippa (faces left) and markPose
{
  assert.equal(flipXForFacing('koala', 'right'), false);
  assert.equal(flipXForFacing('koala', 'left'), true);
  assert.equal(flipXForFacing('duck', 'left'), false);
  assert.equal(flipXForFacing('duck', 'right'), true);

  const samplePlate = {
    id: 'test_plate',
    title: 'Test',
    scenes: [1],
    canvas: [2880, 1620],
    defaultCrop: 'wide',
    layers: [],
    floorLine: [
      [0, 1140],
      [2880, 1140],
    ],
    depthScale: { y0: 1230, s0: 1.0, y1: 1030, s1: 0.8 },
    crops: { wide: [480, 270, 1920, 1080] },
    marks: [
      { id: 'dozlo_left', x: 1080, y: 1130, who: 'dozlo', facing: 'left' },
      { id: 'dippa_right', x: 1680, y: 1130, who: 'dippa', facing: 'right' },
    ],
  };

  const dPose = markPose(samplePlate, 'dozlo_left', 'wide', [1920, 1080]);
  approx(dPose.x, 600);
  approx(dPose.y, 860);
  approx(dPose.scale, 0.9);
  assert.equal(dPose.flipX, true);

  const pPose = markPose(samplePlate, 'dippa_right', 'wide', [1920, 1080]);
  approx(pPose.x, 1200);
  approx(pPose.y, 860);
  approx(pPose.scale, 0.72);
  assert.equal(pPose.flipX, true);

  // 6. resolveMarks leaves unmarked keyframes untouched and does not mutate input
  const scene = {
    id: 's1',
    title: 'S1',
    durationSec: 4,
    backgroundPath: '',
    plate: { id: 'test_plate', crop: 'wide' },
    characters: {
      koala: [
        { sec: 0, x: 0, y: 0, locomotion: 'idle_stand', mark: 'dozlo_left' },
        { sec: 2, x: 777, y: 888, scale: 0.95, flipX: false, locomotion: 'idle_stand' },
      ],
      duck: [
        { sec: 0, x: 0, y: 0, locomotion: 'idle_stand', mark: 'dippa_right' },
      ],
    },
  };
  const resolved = resolveMarks(scene, samplePlate, [1920, 1080]);
  // Input untouched
  assert.equal(scene.characters.koala[0].x, 0);
  // Marked keyframe resolved
  approx(resolved.characters.koala[0].x, 600);
  approx(resolved.characters.koala[0].y, 860);
  approx(resolved.characters.koala[0].scale, 0.9);
  assert.equal(resolved.characters.koala[0].flipX, true);
  // Unmarked keyframe untouched
  assert.equal(resolved.characters.koala[1].x, 777);
  assert.equal(resolved.characters.koala[1].y, 888);
  assert.equal(resolved.characters.koala[1].scale, 0.95);
  assert.equal(resolved.characters.koala[1].flipX, false);
  // Duck marked keyframe resolved
  approx(resolved.characters.duck[0].x, 1200);
  approx(resolved.characters.duck[0].scale, 0.72);
  assert.equal(resolved.characters.duck[0].flipX, true);
}

// 7. Every committed plate loads with all its layer/variant/mask/insert files present
{
  const platesRoot = path.join(STUDIO_ROOT, 'public', 'assets', 'plates');
  assert.ok(fs.existsSync(platesRoot), `plates directory missing: ${platesRoot}`);
  const dirs = fs
    .readdirSync(platesRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  assert.ok(dirs.length > 0, 'expected at least one synced plate in public/assets/plates/');

  for (const id of dirs) {
    const pdir = path.join(platesRoot, id);
    const pj = path.join(pdir, 'plate.json');
    assert.ok(fs.existsSync(pj), `${id}: missing plate.json`);
    const plate = JSON.parse(fs.readFileSync(pj, 'utf8'));
    assert.equal(plate.id, id);
    assert.ok(Array.isArray(plate.layers) && plate.layers.length > 0, `${id}: no layers`);
    for (const layer of plate.layers) {
      assert.ok(fs.existsSync(path.join(pdir, layer.file)), `${id}: missing layer ${layer.file}`);
    }
    for (const [vname, vmap] of Object.entries(plate.variants || {})) {
      for (const [lname, rel] of Object.entries(vmap || {})) {
        assert.ok(fs.existsSync(path.join(pdir, rel)), `${id}: missing variant ${vname}/${lname} -> ${rel}`);
      }
    }
    for (const [mname, rel] of Object.entries(plate.masks || {})) {
      assert.ok(fs.existsSync(path.join(pdir, rel)), `${id}: missing mask ${mname} -> ${rel}`);
    }
    for (const ins of plate.inserts || []) {
      for (const [fk, rel] of Object.entries(ins.files || {})) {
        assert.ok(fs.existsSync(path.join(pdir, rel)), `${id}: missing insert ${ins.id}/${fk} -> ${rel}`);
      }
    }
    // Exercise markPose for every mark on the plate
    for (const mark of plate.marks || []) {
      const pose = markPose(plate, mark.id);
      assert.ok(Number.isFinite(pose.x) && Number.isFinite(pose.y) && pose.scale > 0);
    }
  }
  console.log(`plate.test.cjs: all unit checks + ${dirs.length} committed plate(s) passed.`);
}
