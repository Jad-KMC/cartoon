#!/usr/bin/env python3
"""Dozlo's painted blink lids: every kit lid step from Astra's fitted lid field.

Astra's package (art/eye_kit/koala/painted_lids/source: paint.png, fit.cjs, README)
paints three keys per expression (quarter, half, closed) by sampling paint.png at
fixed (u, v) coordinates inside each eye's 4x opening and placing a soft lid edge on
an analytic curve. This script evaluates the same field at ANY closure p in [0, 1]:

  * the fur is always sampled at the same paint coordinates, so the pattern never
    slides and no two keys are crossfaded;
  * 0 -> 0.25 -> 0.5: the upper lid edge (curve, tilt, thickness) is interpolated
    between the fitted keys (p=0 sits wholly above the opening);
  * 0.5 -> 1: the edge descends onto the relaxed closed arc, its line thins and fades
    at the ends exactly as the closed key does, while the lower field closes up
    behind the arc, so the last step has no white slit and no jump;
  * at p = 0.25, 0.5 and 1 the output reproduces Astra's key PNGs (checked here).

Lids are written on the original 4x canvas (place at scale 0.25 on the kit canvas),
one file per eye (split at the canvas midline, canvas not trimmed). Coverage reaches
the widened rimUnmix clip, so at full closure no white or pupil bleeds at the rim.

Usage: python3 -I tools/eye_kit/koala_painted_lids.py <kit_dir> <masks_dir>
  masks_dir holds mask_opening_<expr>_4x.png (the Gemini lid brief folder).
"""
import hashlib
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

EXPRS = ['open', 'worried']
KEYS = {'quarter': 0.25, 'half': 0.5, 'closed': 1.0}
CURVE_VERSION = 'painted-lids-v1'


def clamp(x):
    return np.clip(x, 0.0, 1.0)


def lerp(a, b, t):
    return a + (b - a) * t


def upper_params(e, p):
    """Edge curve parameters (base, z^2, tilt, thickness z^2 factor, thick, fade on)."""
    zz = 0.14 if e == 'open' else 0.105
    q, h = (0.233, 0.435) if e == 'open' else (0.273, 0.465)
    tq, th = (0.0, 0.0) if e == 'open' else (0.19, 0.105)
    b0 = -0.2 if e == 'open' else -0.4  # wholly above the opening (tilted ends included)
    if p <= 0.25:
        t = p / 0.25
        return dict(base=lerp(b0, q, t), zz=zz, tilt=tq, thick=6.6, tz=0.31, s=0.0)
    if p <= 0.5:
        t = (p - 0.25) / 0.25
        return dict(base=lerp(q, h, t), zz=zz, tilt=lerp(tq, th, t), thick=6.6, tz=0.31, s=0.0)
    s = (p - 0.5) / 0.5
    return dict(base=lerp(h, 0.697, s), zz=lerp(zz, 0.105, s), tilt=lerp(th, 0.0, s),
                thick=lerp(6.6, 8.6, s), tz=lerp(0.31, 0.92, s), s=s)


class Field:
    """Per-eye fixed sampling of paint.png, as in fit.cjs."""

    def __init__(self, paint, mask, cover, right):
        h, w = mask.shape
        xs = slice(w // 2, w) if right else slice(0, w // 2)
        ys, xs_ = np.nonzero(mask[:, xs] > 0)
        x0 = xs.start
        self.l, self.r = xs_.min() + x0, xs_.max() + x0
        self.t, self.b = ys.min(), ys.max()
        self.right = right
        region = np.zeros_like(mask, bool)
        region[:, xs] = cover[:, xs]
        self.region = region
        yy, xx = np.nonzero(region)
        self.yy, self.xx = yy, xx
        u = (xx - self.l) / (self.r - self.l)
        v = (yy - self.t) / (self.b - self.t)
        self.u, self.v, self.z = u, v, u * 2 - 1
        sx = np.clip(np.round(912 + u * 695 + right * 112).astype(int), 0, paint.shape[1] - 1)
        sy = np.clip(np.round(40 + v * 791 + right * 37).astype(int), 0, paint.shape[0] - 1)
        px = paint[sy, sx].astype(np.float64)
        self.grain = px[:, 0] * .25 + px[:, 1] * .65 + px[:, 2] * .1 - 212
        self.shape = mask.shape

    def render(self, e, p):
        out = np.zeros(self.shape + (4,), np.uint8)
        if p <= 0:
            return out
        z, v, grain, H = self.z, self.v, self.grain, self.b - self.t
        k = upper_params(e, p)
        d_ = -1 if self.right else 1
        curve = k['base'] + k['zz'] * z * z - (k['tilt'] * d_ * z if e == 'worried' else 0)
        d = (v - curve) * H + grain * .033
        s = k['s']
        thick = k['thick'] * (1 - k['tz'] * z * z)
        fade = lerp(1.0, clamp((.836 - np.abs(z)) / .167), s)
        ink = clamp(.5 + (thick - np.abs(d)) / 5.6) * fade
        a = clamp(.5 + (thick - d) / 3.6)
        if s > 0:
            # the lower field rises to meet the arc: covered below `low`, reaching the
            # closed curve together with the upper edge at s = 1
            closed_curve = .697 + .105 * z * z
            low = lerp(1.0 + 12.0 / H, closed_curve, s)
            a = np.maximum(a, clamp(.5 + ((v - low) * H + grain * .033) / 3.6))
        if p >= 1:
            a = np.ones_like(a)
        shade = 1.14 * grain + 6 - 9 * z * z - 15 * np.exp(-np.abs(d) / 21) * fade
        lid_c = np.array([197, 194, 190], float)
        ink_c = np.array([43, 40, 36], float)
        rgb = (lid_c[None] + shade[:, None]) * (1 - ink[:, None]) + (ink_c[None] + grain[:, None] * .39) * ink[:, None]
        rgb = np.round(255 * clamp(rgb / 255)).astype(np.uint8)
        A = np.round(255 * a).astype(np.uint8)
        rgb[A == 0] = 0
        out[self.yy, self.xx, :3] = rgb
        out[self.yy, self.xx, 3] = A
        return out


def coverage(fields, mask, e, q):
    tot = 0.0
    for f in fields.values():
        o = f.region & mask
        tot += (f.render(e, q)[..., 3][o] / 255).mean()
    return tot / len(fields)


def first_segment_map(fields, mask, e, ps):
    target_q = coverage(fields, mask, e, 0.25)
    out = {}
    for p in ps:
        want, lo, hi = target_q * p / 0.25, 0.0, 0.25
        for _ in range(30):
            mid = (lo + hi) / 2
            if coverage(fields, mask, e, mid) < want:
                lo = mid
            else:
                hi = mid
        out[p] = (lo + hi) / 2
    return out


def clip_mask_4x(path_d, shape):
    """Rasterise the kit's (1x) vector clip at 4x, slightly dilated for its anti-aliasing."""
    pts = []
    for tok in path_d.replace('M', ' ').replace('L', ' ').replace('Z', ' ').split():
        pts.append(float(tok))
    poly = (np.array(pts).reshape(-1, 2) * 4).round().astype(np.int32)
    m = np.zeros(shape, np.uint8)
    cv2.fillPoly(m, [poly], 255)
    return cv2.dilate(m, np.ones((9, 9), np.uint8)) > 0


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def main():
    kit, masks = Path(sys.argv[1]), Path(sys.argv[2])
    src = kit / 'painted_lids' / 'source'
    paint = np.array(Image.open(src / 'paint.png').convert('RGB'))
    man = json.loads((kit / 'manifest.json').read_text())
    aps = json.loads((kit / 'apertures.json').read_text())['expressions']
    steps = man['lidSteps'][1:]
    report = {'curveVersion': CURVE_VERSION, 'paintSha256': sha(src / 'paint.png'), 'expressions': {}}
    for e in EXPRS:
        mpath = masks / ('mask_opening_%s_4x.png' % e)
        mask = np.array(Image.open(mpath).convert('L')) > 0
        rec = man['expressions'][e]
        cw, ch = rec['canvas']
        assert mask.shape == (ch * 4, cw * 4), (e, mask.shape)
        out_dir = kit / 'painted_lids' / e
        out_dir.mkdir(parents=True, exist_ok=True)
        erep = {'mask': mpath.name, 'maskSha256': sha(mpath), 'canvas4x': [cw * 4, ch * 4], 'eyes': {}, 'keyCheck': {}}
        fields = {}
        for side in ('near', 'far'):
            right = 0 if rec['eyes'][side]['screen'] == 'left' else 1
            clip = clip_mask_4x(aps[e]['eyes'][side]['path'], mask.shape)
            fields[side] = Field(paint, mask, mask | clip, right)
        # reproduce Astra's keys (inside the opening; both eyes in one canvas)
        for name, p in KEYS.items():
            key = np.array(Image.open(src.parent / 'keys' / ('lid_%s_%s.png' % (e, name))).convert('RGBA')).astype(int)
            mine = fields['near'].render(e, p).astype(int) + fields['far'].render(e, p).astype(int)
            inside = mask
            da = np.abs(mine[..., 3] - key[..., 3])[inside]
            vis = (key[..., 3] > 0) & inside
            dc = np.abs(mine[..., :3] - key[..., :3])[vis]
            erep['keyCheck'][name] = {'maxAlphaDiff': int(da.max()), 'maxRgbDiff': int(dc.max()) if dc.size else 0}
            assert da.max() <= 1 and (dc.max() if dc.size else 0) <= 1, (e, name, da.max(), dc.max())
        # 0 -> 0.25 starts wholly above the opening, so the edge spends its first steps
        # out of sight. Re-time that segment so coverage grows evenly (keys unchanged).
        qmap = first_segment_map(fields, mask, e, [p for p in steps if p < 0.25])
        erep['firstSegmentMap'] = {str(p): round(q, 5) for p, q in qmap.items()}
        for side, f in fields.items():
            files, cover = [], []
            opening = f.region & mask
            for p in steps:
                img = f.render(e, qmap.get(p, p))
                fn = '%s_lid_%03d.png' % (side, round(p * 100))
                Image.fromarray(img).save(out_dir / fn)
                files.append(fn)
                cover.append(round(float((img[..., 3][opening] / 255).mean()), 4))
            full = f.render(e, 1.0)[..., 3]
            assert (full[f.region] == 255).all(), 'closed lid must cover the whole widened clip'
            erep['eyes'][side] = {'files': files, 'coverage': cover, 'coverageNote': 'alpha-weighted share of the opening per step'}
        report['expressions'][e] = erep
    (kit / 'painted_lids' / 'lids.json').write_text(json.dumps(report, indent=1))
    print(json.dumps({e: r['keyCheck'] for e, r in report['expressions'].items()}))
    for e, r in report['expressions'].items():
        for s, x in r['eyes'].items():
            print(e, s, x['coverage'])


if __name__ == '__main__':
    main()
