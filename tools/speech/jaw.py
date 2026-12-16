"""Dippa shallow lower-jaw family (opt-in speech diagnostic, not production art).

Every drawing keeps the approved rest pixels above the traced seam, on the
approved 142x141 canvas and placement.json. Only the lower jaw moves: the rest
drawing's own lower mandible is lowered column by column (corners anchored, rim
thickness kept), the painted cavity from the approved open pose is revealed behind
it, and a copy of the painted mouth line marks the lower lip's top edge.

Two independent values pick a drawing:
  jaw   integer source-pixel drop at the deepest column (0 = rest exactly, up to 34;
        the painted tongue starts to show past about 26)
  round 0..1: narrows the opening about its centre; the upper bill never changes

Needs only NumPy and Pillow, so it runs the same on the Mac.

    python3 -I tools/speech/jaw.py OUT_DIR [--max 34] [--rounds 0,0.5,1]
"""
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
KIT = HERE.parent.parent / 'art' / 'bill' / 'dippa'
ROUND_WIDTH = 0.62   # opening width at round=1, as a fraction of the wide opening
STROKE_ROWS = (-2, 2)  # rows of the painted mouth line copied onto the lower lip top


def _load(name):
    return np.asarray(Image.open(KIT / f'dippa_bill_{name}.png').convert('RGBA')).astype(np.float32)


def _premul(x):
    return x[..., :3] * x[..., 3:] / 255


def _bottom(x):
    w = x.shape[1]
    return np.array([np.nonzero(x[:, c, 3] >= 128)[0].max() if (x[:, c, 3] >= 128).any() else -1
                     for c in range(w)], float)


def _smooth(v, s):
    k = np.exp(-0.5 * (np.arange(-3 * s, 3 * s + 1) / s) ** 2)
    k /= k.sum()
    pad = np.pad(v, 3 * s, mode='edge')
    return np.convolve(pad, k, mode='valid')


class Family:
    """Measured once from the approved PNGs; draws any (jaw, round) pair."""

    def __init__(self):
        self.rest, self.part, self.open = _load('rest'), _load('part'), _load('open')
        self.h, self.w = self.rest.shape[:2]
        # seam: first row (per column) where the approved talking poses differ from rest.
        # Everything above it is the locked upper bill, identical in part and open.
        diff = np.zeros((self.h, self.w), bool)
        for pose in (self.part, self.open):
            diff |= np.abs(_premul(pose) - _premul(self.rest)).max(2) > 1.5
            diff |= np.abs(pose[..., 3] - self.rest[..., 3]) > 1.5
        cols = np.nonzero(diff.any(0))[0]
        self.seam = np.full(self.w, -1)
        for c in cols:
            self.seam[c] = np.nonzero(diff[:, c])[0].min()
        self.corners = (int(cols.min()), int(cols.max()))
        # drop profile: how far the painted wide jaw falls below rest, per column, normalised
        prof = np.clip(_bottom(self.open) - _bottom(self.rest), 0, None)
        prof[:self.corners[0]] = 0
        prof[self.corners[1] + 1:] = 0
        prof = np.clip(_smooth(prof, 3), 0, None)
        self.profile = prof / prof.max()
        self.centre = float((self.profile * np.arange(self.w)).sum() / self.profile.sum())
        yy = np.arange(self.h)[:, None]
        self.upper_mask = yy < np.where(self.seam < 0, self.h, self.seam)[None, :]
        self.lower = self.rest.copy()
        self.lower[..., 3] *= ~self.upper_mask
        self.upper = self.rest.copy()
        self.upper[..., 3] *= self.upper_mask

    def drop(self, jaw, rnd):
        """Per-column drop in source px for a deepest-column drop `jaw`."""
        if rnd <= 0:
            return jaw * self.profile
        k = 1 - (1 - ROUND_WIDTH) * rnd
        x = self.centre + (np.arange(self.w) - self.centre) / k
        p = np.interp(x, np.arange(self.w), self.profile, left=0, right=0)
        # keep the depth: a rounded opening is narrower, not shallower
        return jaw * p / max(p.max(), 1e-6)

    def draw(self, jaw, rnd=0.0):
        if jaw == 0:
            return self.rest.copy()
        d = self.drop(jaw, rnd)
        h, w = self.h, self.w
        yy = np.arange(h, dtype=np.float32)[:, None] * np.ones((1, w), np.float32)
        out = np.zeros_like(self.rest)
        seam = np.where(self.seam < 0, 0, self.seam).astype(np.float32)
        # 1. cavity: the approved open pose's mouth inside, read at the same depth below the seam
        #    (no stretch, so the tongue stays hidden until the jaw is deep)
        depth = yy - seam[None, :]
        src_x = np.arange(w, dtype=np.float32)[None, :] * np.ones((h, 1), np.float32)
        if rnd > 0:
            k = 1 - (1 - ROUND_WIDTH) * rnd
            src_x = self.centre + (src_x - self.centre) / k
        src_x = np.clip(src_x, 0, w - 1)
        src_y = np.clip(np.interp(np.clip(src_x, 0, w - 1).ravel(), np.arange(w), seam).reshape(h, w) + depth + 1, 0, h - 1)
        cav = _bilinear(self.open, src_x, src_y)
        inside = np.clip(d[None, :] + 1 - depth, 0, 1) * (depth >= 0) * (d[None, :] > 0)
        cav[..., 3] = 255 * inside
        out = _over(cav, out)
        # 2. lower mandible from rest, lowered per column (bilinear, vertical only)
        low = _bilinear(self.lower, np.arange(w, dtype=np.float32)[None, :] * np.ones((h, 1), np.float32),
                        yy - d[None, :].astype(np.float32))
        out = _over(low, out)
        # 3. lower-lip top edge: a copy of the painted mouth line, lowered with the jaw
        band = (depth >= STROKE_ROWS[0]) & (depth <= STROKE_ROWS[1])
        stroke = self.rest.copy()
        lum = stroke[..., :3] @ np.array([.299, .587, .114], np.float32)
        dark = np.clip((200 - lum) / 80, 0, 1)
        stroke[..., 3] *= band * dark * np.clip(d[None, :] / 2, 0, 1)
        stroke = _bilinear(stroke, np.arange(w, dtype=np.float32)[None, :] * np.ones((h, 1), np.float32),
                           yy - d[None, :].astype(np.float32))
        stroke[..., 3] *= depth >= 0  # never paint above the seam: the upper bill stays exact
        out = _over(stroke, out)
        # 4. the locked upper bill, exact rest pixels
        out = _over(self.upper, out)
        return out


def _bilinear(img, x, y):
    h, w = img.shape[:2]
    x0 = np.floor(x).astype(int)
    y0 = np.floor(y).astype(int)
    fx = (x - x0)[..., None]
    fy = (y - y0)[..., None]
    pm = np.concatenate([_premul(img), img[..., 3:]], -1)

    def at(yi, xi):
        ok = ((yi >= 0) & (yi < h) & (xi >= 0) & (xi < w))[..., None]
        return pm[np.clip(yi, 0, h - 1), np.clip(xi, 0, w - 1)] * ok

    v = (at(y0, x0) * (1 - fx) * (1 - fy) + at(y0, x0 + 1) * fx * (1 - fy)
         + at(y0 + 1, x0) * (1 - fx) * fy + at(y0 + 1, x0 + 1) * fx * fy)
    a = v[..., 3:]
    rgb = np.where(a > 0, v[..., :3] * 255 / np.maximum(a, 1e-6), 0)
    return np.concatenate([rgb, a], -1).astype(np.float32)


def _over(top, bottom):
    a1 = top[..., 3:] / 255
    a0 = bottom[..., 3:] / 255
    ao = a1 + a0 * (1 - a1)
    rgb = (top[..., :3] * a1 + bottom[..., :3] * a0 * (1 - a1)) / np.maximum(ao, 1e-6)
    return np.concatenate([rgb, ao * 255], -1)


def to_png(arr, path):
    Image.fromarray(np.clip(np.rint(arr), 0, 255).astype(np.uint8), 'RGBA').save(path)


def key(jaw, rnd):
    return f'jaw{int(jaw):02d}_r{int(round(rnd * 100)):03d}'


def art_hash():
    h = hashlib.sha256()
    for name in ('rest', 'part', 'open', 'placement'):
        p = KIT / (f'dippa_bill_{name}.png' if name != 'placement' else 'placement.json')
        h.update(p.read_bytes())
    h.update((HERE / 'jaw.py').read_bytes())
    return h.hexdigest()[:16]


def main(argv):
    out = Path(argv[1])
    top = int(argv[argv.index('--max') + 1]) if '--max' in argv else 34
    rounds = [float(v) for v in argv[argv.index('--rounds') + 1].split(',')] if '--rounds' in argv else [0, .5, 1]
    out.mkdir(parents=True, exist_ok=True)
    fam = Family()
    for r in rounds:
        for j in range(top + 1):
            to_png(fam.draw(j, r), out / f'{key(j, r)}.png')
    (out / 'family.json').write_text(json.dumps({
        'canvasPx': [fam.w, fam.h], 'corners': fam.corners, 'centre': round(fam.centre, 2),
        'jaw': [0, top], 'rounds': rounds, 'artHash': art_hash()}, indent=1))
    print('wrote', out)


if __name__ == '__main__':
    main(sys.argv)
