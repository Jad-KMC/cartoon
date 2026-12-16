#!/usr/bin/env node
'use strict';

/*
 * Build the straight-on (front) Dippa bill speech sprite family.
 *
 * Input:  art/bill/dippa/front/rest.png (1706x922, transparent RGBA)
 * Output: rive-projects/duck/assets/front_jawNN_rRRR.png on a 142x141 canvas,
 *         with the area-sampled bill occupying rows 0..76 (142x77 at y=0).
 *
 * Only pngjs is used.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const { PNG } = require(require.resolve('pngjs', { paths: [path.join(ROOT, 'remotion-studio')] }));
const SRC_PATH = path.join(ROOT, 'art', 'bill', 'dippa', 'front', 'rest.png');
const OUT_DIR = path.join(ROOT, 'rive-projects', 'duck', 'assets');

const OUT_W = 142;
const OUT_H = 141;
const SRC_W = 1706;
const SRC_H = 922;
const SCALE = SRC_W / OUT_W;            // 12.014... source px per output canvas px
const CENTRE_X = 850;
const CORNER_L = 200;
const CORNER_R = 1500;
const ROUND_WIDTH = 0.62;
const MAX_JAW = 36;
const ROUND_CAPS = [36, 23, 23];         // regular, half round, full round

// ---------------------------------------------------------------------------
// Load the source artwork into premultiplied form.
// ---------------------------------------------------------------------------
const srcImg = PNG.sync.read(fs.readFileSync(SRC_PATH));
if (srcImg.width !== SRC_W || srcImg.height !== SRC_H) {
  throw new Error(`unexpected front bill size ${srcImg.width}x${srcImg.height}`);
}
const srcData = srcImg.data;

// Premultiplied RGBA: RGB in 0..255, alpha in 0..1.
const srcPrem = new Float32Array(SRC_W * SRC_H * 4);
// Painted dark stroke pigment around the smile line, also premultiplied.
const strokePrem = new Float32Array(SRC_W * SRC_H * 4);
for (let i = 0, p = 0; i < srcData.length; i += 4, p += 4) {
  const r = srcData[i], g = srcData[i + 1], b = srcData[i + 2];
  const a = srcData[i + 3] / 255;
  srcPrem[p] = r * a;
  srcPrem[p + 1] = g * a;
  srcPrem[p + 2] = b * a;
  srcPrem[p + 3] = a;

  if (a > 0) {
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    let dark = (120 - lum) / 45;
    if (dark < 0) dark = 0; else if (dark > 1) dark = 1;
    if (dark > 0) {
      strokePrem[p] = r * a * dark;
      strokePrem[p + 1] = g * a * dark;
      strokePrem[p + 2] = b * a * dark;
      strokePrem[p + 3] = a * dark;
    }
  }
}

function srcShift(x, y) {
  return (y * SRC_W + x) * 4;
}

// ---------------------------------------------------------------------------
// Trace the symmetric smile seam from the darkest orange stroke near the
// guide curve (200,575) -> (850,697) -> (1500,575).
// ---------------------------------------------------------------------------
function guideY(x) {
  const t = (x - CENTRE_X) / 650;
  return 575 + 122 * (1 - t * t);
}

function sampleRawSeam(x) {
  const gy = Math.round(guideY(x));
  let sumW = 0, sumY = 0;
  for (let y = Math.max(0, gy - 36); y <= Math.min(SRC_H - 1, gy + 36); y++) {
    const p = srcShift(x, y);
    const a = srcData[p + 3];
    if (a < 128) continue;
    const r = srcData[p], g = srcData[p + 1], b = srcData[p + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (r < 218 && g < 132 && lum < 125) {
      const w = (138 - lum) * (a / 255);
      if (w > 0) { sumW += w; sumY += w * y; }
    }
  }
  return sumW > 0 ? sumY / sumW : guideY(x);
}

// Raw symmetric measurements across the smile.
const rawSeam = new Float32Array(SRC_W);
for (let x = CORNER_L; x <= CORNER_R; x++) {
  const mx = 2 * CENTRE_X - x;
  const a = sampleRawSeam(x);
  const b = sampleRawSeam(mx);
  rawSeam[x] = (a + b) / 2;
}

// Smooth with a Gaussian kernel over x.
function smoothSymmetric(arr, sigma) {
  const radius = Math.ceil(sigma * 3);
  const kernel = new Float64Array(radius * 2 + 1);
  let ksum = 0;
  for (let k = -radius; k <= radius; k++) {
    const v = Math.exp(-0.5 * (k / sigma) * (k / sigma));
    kernel[k + radius] = v;
    ksum += v;
  }
  for (let k = 0; k < kernel.length; k++) kernel[k] /= ksum;
  const out = new Float32Array(SRC_W);
  for (let x = CORNER_L; x <= CORNER_R; x++) {
    let s = 0, w = 0;
    for (let k = -radius; k <= radius; k++) {
      let xx = x + k;
      if (xx < CORNER_L) xx = CORNER_L + (CORNER_L - xx);
      if (xx > CORNER_R) xx = CORNER_R - (xx - CORNER_R);
      xx = Math.max(CORNER_L, Math.min(CORNER_R, xx));
      const wt = kernel[k + radius];
      s += arr[xx] * wt;
      w += wt;
    }
    out[x] = s / w;
  }
  return out;
}

const smoothRaw = smoothSymmetric(rawSeam, 11);

// Re-anchor the traced curve so it passes exactly through the three stated
// guide points while retaining the traced painted-stroke path in between.
const seam = new Float32Array(SRC_W);
const gyA = guideY(CORNER_L), gyM = guideY(CENTRE_X);
const rA = smoothRaw[CORNER_L] - gyA;
const rM = smoothRaw[CENTRE_X] - gyM;
function anchorResidual(x) {
  // A single outer anchor suffices because the trace is symmetric.
  const t = (x - CENTRE_X) / 650;
  return rM + (rA - rM) * t * t;
}
for (let x = CORNER_L; x <= CORNER_R; x++) {
  seam[x] = smoothRaw[x] - anchorResidual(x);
  // smoothRaw minus the anchor residual = guide + the traced stroke deviation.
}
seam[CORNER_L] = 575;
seam[CENTRE_X] = 697;
seam[CORNER_R] = 575;

// Ensure exact symmetry after anchoring.
for (let x = CORNER_L; x <= CORNER_R; x++) {
  const mx = 2 * CENTRE_X - x;
  const v = (seam[x] + seam[mx]) / 2;
  seam[x] = v;
}

// ---------------------------------------------------------------------------
// Drop profile (wide), rounded mouth width, and per-pose column drops.
// ---------------------------------------------------------------------------
function wideProfile(x) {
  const t = (x - CENTRE_X) / 650;
  if (t <= -1 || t >= 1) return 0;
  return 1 - t * t;
}

function dropForColumn(x, jaw, k) {
  // Match jaw.py: narrowing the opening about its centre, keeping full depth.
  const xsrc = CENTRE_X + (x - CENTRE_X) / k;
  return jaw * SCALE * wideProfile(xsrc);
}

// Canvas depth (in output px) at which the curved tongue first peeks into view.
const TONGUE_START_JAW = 23.0;          // visible sliver from jaw 25 onward
const TONGUE_HALF_SRC = 310;            // half width in source px
const TONGUE_CURVE = 4.5;               // canvas px rise toward the sides

function smoothstep(a, b, v) {
  let t = (v - a) / (b - a);
  if (t < 0) t = 0; else if (t > 1) t = 1;
  return t * t * (3 - 2 * t);
}

// ---------------------------------------------------------------------------
// High-resolution canvas (same 1706 width, extended downward so the lowered
// jaw fits) rendered per pose and then area-sampled down to 142x141.
// ---------------------------------------------------------------------------
const HR_W = SRC_W;
const HR_H = Math.ceil(865 + MAX_JAW * SCALE + 4); // enough for the deepest jaw
const hr = new Float32Array(HR_W * HR_H * 4);

// Area-sampling weights for the uniform scale SCALE.
const xWeights = new Array(OUT_W);
for (let ox = 0; ox < OUT_W; ox++) {
  const a = ox * SCALE, b = (ox + 1) * SCALE;
  const list = [];
  const i0 = Math.max(0, Math.floor(a));
  const i1 = Math.min(HR_W - 1, Math.ceil(b) - 1);
  for (let i = i0; i <= i1; i++) {
    const w = Math.min(b, i + 1) - Math.max(a, i);
    if (w > 0) list.push(i, w);
  }
  xWeights[ox] = list;
}
function yWeightsFor(oy) {
  const a = oy * SCALE, b = Math.min(HR_H, (oy + 1) * SCALE);
  if (b <= a) return null;
  const list = [];
  const i0 = Math.max(0, Math.floor(a));
  const i1 = Math.min(HR_H - 1, Math.ceil(b) - 1);
  for (let i = i0; i <= i1; i++) {
    const w = Math.min(b, i + 1) - Math.max(a, i);
    if (w > 0) list.push(i, w);
  }
  return list;
}
const yWeights = new Array(OUT_H);
for (let oy = 0; oy < OUT_H; oy++) yWeights[oy] = yWeightsFor(oy);

function areaSampleHr() {
  const out = new Uint8ClampedArray(OUT_W * OUT_H * 4);
  const cellArea = SCALE * SCALE;
  for (let oy = 0; oy < OUT_H; oy++) {
    const yw = yWeights[oy];
    if (!yw) continue;
    for (let ox = 0; ox < OUT_W; ox++) {
      const xw = xWeights[ox];
      let sr = 0, sg = 0, sb = 0, sa = 0;
      for (let yi = 0; yi < yw.length; yi += 2) {
        const sy = yw[yi], wy = yw[yi + 1];
        const rowBase = sy * HR_W;
        for (let xi = 0; xi < xw.length; xi += 2) {
          const sx = xw[xi], wx = xw[xi + 1];
          const w = wx * wy;
          const p = (rowBase + sx) * 4;
          const a = hr[p + 3];
          if (a === 0) continue;
          sa += a * w;
          sr += hr[p] * w;
          sg += hr[p + 1] * w;
          sb += hr[p + 2] * w;
        }
      }
      if (sa <= 1e-9) continue;
      const o = (oy * OUT_W + ox) * 4;
      out[o]     = Math.round(sr / sa);
      out[o + 1] = Math.round(sg / sa);
      out[o + 2] = Math.round(sb / sa);
      out[o + 3] = Math.round((sa / cellArea) * 255);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Render one pose into hr.
// ---------------------------------------------------------------------------
const colDrop = new Float32Array(HR_W);
const colSeam = new Float32Array(HR_W);
const colLowerStart = new Int32Array(HR_W);
const colXsrc = new Float32Array(HR_W);

function renderRestHr() {
  hr.fill(0);
  for (let y = 0; y < SRC_H && y < HR_H; y++) {
    const row = y * SRC_W * 4;
    hr.set(srcPrem.subarray(row, row + SRC_W * 4), row);
  }
}

function renderPose(jaw, rnd) {
  hr.fill(0);
  const k = 1 - (1 - ROUND_WIDTH) * rnd;
  let maxD = 0;
  for (let x = 0; x < HR_W; x++) {
    let d = 0;
    if (x >= CORNER_L && x <= CORNER_R) {
      d = dropForColumn(x, jaw, k);
      if (d < 1e-5) d = 0;
    }
    colDrop[x] = d;
    if (d > maxD) maxD = d;
    const sx = (x >= CORNER_L && x <= CORNER_R) ? seam[x] : 0;
    colSeam[x] = sx;
    colLowerStart[x] = Math.ceil(sx - 0.5);
    colXsrc[x] = (x + 0.5 - CENTRE_X) / k + CENTRE_X;
  }
  const maxY = Math.min(HR_H - 1, Math.ceil(865 + maxD + 2));
  const STROKE_BAND = 24;

  for (let y = 0; y <= maxY; y++) {
    const yc = y + 0.5;
    const outRow = y * HR_W * 4;

    for (let x = 0; x < HR_W; x++) {
      const p = outRow + x * 4;
      const d = colDrop[x];

      if (d === 0) {
        if (y < SRC_H) {
          const sp = (y * SRC_W + x) * 4;
          hr[p] = srcPrem[sp];
          hr[p + 1] = srcPrem[sp + 1];
          hr[p + 2] = srcPrem[sp + 2];
          hr[p + 3] = srcPrem[sp + 3];
        }
        continue;
      }

      const sm = colSeam[x];
      if (yc < sm) {
        if (y < SRC_H) {
          const sp = (y * SRC_W + x) * 4;
          hr[p] = srcPrem[sp];
          hr[p + 1] = srcPrem[sp + 1];
          hr[p + 2] = srcPrem[sp + 2];
          hr[p + 3] = srcPrem[sp + 3];
        }
        continue;
      }

      // Destination pixel starts transparent.
      let or = 0, og = 0, ob = 0, oa = 0;
      const depth = yc - sm;

      // 1. Painted cavity (warm deep red, darker top shadow, curved pink tongue).
      if (depth <= d + 1.0) {
        const xsrc = colXsrc[x];
        const u = (xsrc - CENTRE_X) / 650;
        const dc = depth / SCALE;

        // Top shadow under the upper bill.
        const topMix = smoothstep(0, 5.5, dc);
        let cr = 78 + (156 - 78) * topMix;
        let cg = 21 + (52 - 21) * topMix;
        let cb = 15 + (33 - 15) * topMix;

        // Deeper centre cavity and gentle side vignette.
        const deepMix = smoothstep(17, 36, dc) * 0.45;
        cr += (132 - cr) * deepMix;
        cg += (41 - cg) * deepMix;
        cb += (27 - cb) * deepMix;
        const side = smoothstep(0.52, 1.0, Math.abs(u)) * 0.35;
        cr += (102 - cr) * side;
        cg += (30 - cg) * side;
        cb += (22 - cb) * side;

        // Subtle occlusion just above the lower lip.
        if (d > 1) {
          const bot = smoothstep(0, 3.5, (d - depth) / SCALE) * 0.28;
          cr += (92 - cr) * bot;
          cg += (25 - cg) * bot;
          cb += (19 - cb) * bot;
        }

        // Curved tongue emerging from jaw 25.
        const ut = (xsrc - CENTRE_X) / TONGUE_HALF_SRC;
        if (Math.abs(ut) <= 1) {
          const topDepth = (TONGUE_START_JAW + TONGUE_CURVE * ut * ut) * SCALE;
          if (depth >= topDepth) {
            const vc = (depth - topDepth) / SCALE;
            const t1 = smoothstep(0, 6, vc);
            const t2 = smoothstep(6, 17, vc);
            // Light pink highlight -> mid pink -> deeper rose.
            let tr = 249 + (236 - 249) * t1;
            let tg = 176 + (144 - 176) * t1;
            let tb = 148 + (116 - 148) * t1;
            tr += (207 - tr) * t2;
            tg += (101 - tg) * t2;
            tb += (79 - tb) * t2;

            const tside = smoothstep(0.45, 1.0, Math.abs(ut)) * 0.55;
            tr += (198 - tr) * tside;
            tg += (96 - tg) * tside;
            tb += (76 - tb) * tside;

            // Soft painted rim along the curved top edge.
            if (vc < 1.0) {
              const rim = (1 - vc) * 0.42;
              tr += (178 - tr) * rim;
              tg += (77 - tg) * rim;
              tb += (59 - tb) * rim;
            }
            cr = tr; cg = tg; cb = tb;
          }
        }

        or = cr; og = cg; ob = cb; oa = 1;
      }

      // 2. Lower mandible: rest pixels below the seam, translated downward.
      const sy = yc - d;
      if (sy > colLowerStart[x] - 0.5 && sy < SRC_H + 1) {
        const t = sy - 0.5;
        const r0 = Math.floor(t);
        const f = t - r0;
        const r1 = r0 + 1;
        const ls = colLowerStart[x];

        let lr0 = 0, lg0 = 0, lb0 = 0, la0 = 0;
        let lr1 = 0, lg1 = 0, lb1 = 0, la1 = 0;
        if (r0 >= ls && r0 >= 0 && r0 < SRC_H) {
          const sp = (r0 * SRC_W + x) * 4;
          lr0 = srcPrem[sp]; lg0 = srcPrem[sp + 1]; lb0 = srcPrem[sp + 2]; la0 = srcPrem[sp + 3];
        }
        if (r1 >= ls && r1 >= 0 && r1 < SRC_H) {
          const sp = (r1 * SRC_W + x) * 4;
          lr1 = srcPrem[sp]; lg1 = srcPrem[sp + 1]; lb1 = srcPrem[sp + 2]; la1 = srcPrem[sp + 3];
        }
        const mr = lr0 + (lr1 - lr0) * f;
        const mg = lg0 + (lg1 - lg0) * f;
        const mb = lb0 + (lb1 - lb0) * f;
        const ma = la0 + (la1 - la0) * f;
        if (ma > 0) {
          const inv = 1 - ma;
          or = mr + or * inv;
          og = mg + og * inv;
          ob = mb + ob * inv;
          oa = ma + oa * inv;
        }
      }

      // 3. Painted rim: a copy of the smile's dark painted stroke carried down
      //    with the lower lip top edge, never painted above the seam.
      if (sy > 0 && sy < SRC_H + 1 && Math.abs(sy - sm) <= STROKE_BAND && d > 0.05) {
        const t = sy - 0.5;
        const r0 = Math.floor(t);
        const f = t - r0;
        const r1 = r0 + 1;
        let sr0 = 0, sg0 = 0, sb0 = 0, sa0 = 0;
        let sr1 = 0, sg1 = 0, sb1 = 0, sa1 = 0;
        if (r0 >= 0 && r0 < SRC_H) {
          const sp = (r0 * SRC_W + x) * 4;
          sr0 = strokePrem[sp]; sg0 = strokePrem[sp + 1]; sb0 = strokePrem[sp + 2]; sa0 = strokePrem[sp + 3];
        }
        if (r1 >= 0 && r1 < SRC_H) {
          const sp = (r1 * SRC_W + x) * 4;
          sr1 = strokePrem[sp]; sg1 = strokePrem[sp + 1]; sb1 = strokePrem[sp + 2]; sa1 = strokePrem[sp + 3];
        }
        let fade = d / (2 * SCALE);
        if (fade > 1) fade = 1;
        const mr = (sr0 + (sr1 - sr0) * f) * fade;
        const mg = (sg0 + (sg1 - sg0) * f) * fade;
        const mb = (sb0 + (sb1 - sb0) * f) * fade;
        const ma = (sa0 + (sa1 - sa0) * f) * fade;
        if (ma > 0) {
          const inv = 1 - ma;
          or = mr + or * inv;
          og = mg + og * inv;
          ob = mb + ob * inv;
          oa = ma + oa * inv;
        }
      }

      hr[p] = or;
      hr[p + 1] = og;
      hr[p + 2] = ob;
      hr[p + 3] = oa;
    }
  }
}

function writeSprite(file, rgba) {
  const png = new PNG({ width: OUT_W, height: OUT_H });
  png.data.set(rgba);
  fs.writeFileSync(file, PNG.sync.write(png));
}

function key(jaw, rnd) {
  return `front_jaw${String(jaw).padStart(2, '0')}_r${String(Math.round(rnd * 100)).padStart(3, '0')}.png`;
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const rounds = [0, 0.5, 1];
  let count = 0;

  // Jaw zero is exactly the area-sampled rest artwork, identical for every round.
  renderRestHr();
  const restSprite = areaSampleHr();
  for (let r = 0; r < rounds.length; r++) {
    writeSprite(path.join(OUT_DIR, key(0, rounds[r])), restSprite);
    count++;
  }

  for (let ri = 0; ri < rounds.length; ri++) {
    const rnd = rounds[ri];
    const cap = ROUND_CAPS[ri];
    for (let jaw = 1; jaw <= cap; jaw++) {
      renderPose(jaw, rnd);
      const rgba = areaSampleHr();
      writeSprite(path.join(OUT_DIR, key(jaw, rnd)), rgba);
      count++;
    }
  }
  console.log(`wrote ${count} front bill speech sprites to ${path.relative(ROOT, OUT_DIR)}`);
}

main();
