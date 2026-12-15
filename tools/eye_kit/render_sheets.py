#!/usr/bin/env python3
"""Render review sheets for a layered eye kit on the rig's actual face.

Placement comes from the rig's RML (HeadVisual children: image centre x, y and
scale), so the sheets show the eyes where Rive puts them. This is a 2D preview,
not native Rive evidence. Bills are drawn through their c214db2 meshes (beaks.py),
as Rive does; the main-branch RML predates those meshes.

Usage: python3 -I tools/eye_kit/render_sheets.py <assets_dir> <kit_dir> <out_dir>
"""
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from beaks import rig_rml, warped_beaks  # noqa: E402

# duck c214db2 rive-projects/duck/scene.rml, HeadVisual (0:320)
PLACE = {
    'head': ('head_blank_34.png', -8, -68, 0.86),
    'eyes': (None, -22, -66, 0.82),
    'eyes_giggle': ('eyes_giggle.png', -22, -64, 0.82),
    'beak': ('beak_smile_34.png', -48, 5, 0.80),
}
_beaks = {}


def BEAKS(assets):
    if not _beaks:
        _beaks.update(warped_beaks(assets, rig_rml()))
    return _beaks


SS = 3  # supersample before downscaling to the review size


def load(p):
    return Image.open(p).convert('RGBA')


def place(canvas, img, x, y, s, origin):
    w, h = img.size
    im = img.resize((max(1, round(w * s * SS)), max(1, round(h * s * SS))), Image.LANCZOS)
    cx, cy = origin
    canvas.alpha_composite(im, (round((cx + x) * SS - im.width / 2), round((cy + y) * SS - im.height / 2)))


def shift(img, dx, dy):
    out = Image.new('RGBA', img.size)
    out.alpha_composite(img, (int(round(dx)), int(round(dy))))
    return out


def clip(img, mask):
    a = np.array(img)
    a[..., 3] = (a[..., 3].astype(int) * (np.array(mask) > 127)).astype(np.uint8)
    return Image.fromarray(a)


def gaze_offset(env, gx, gy):
    """Map a gaze vector in the unit disc to a pixel offset inside the envelope."""
    r = math.hypot(gx, gy)
    if r < 1e-6:
        return 0.0, 0.0
    r = min(r, 1.0)
    ang = math.atan2(gy, gx) % (2 * math.pi)
    radii = env['radiiPx']
    k = ang / (2 * math.pi) * len(radii)
    i0 = int(k) % len(radii)
    i1 = (i0 + 1) % len(radii)
    t = k - int(k)
    rad = radii[i0] * (1 - t) + radii[i1] * t
    return math.cos(ang) * rad * r, math.sin(ang) * rad * r


def eyes_layer(kit, man, expr, gaze=(0, 0), lids=(0, 0), brow=(0, 0, 0, 0)):
    """brow = (far raise px, far tilt deg, near raise px, near tilt deg); raise is up."""
    e = man['expressions'][expr]
    d = kit / expr
    w, h = e['canvas']
    out = Image.new('RGBA', (w, h))
    for side, lid in (('far', lids[0]), ('near', lids[1])):
        info = e['eyes'][side]
        f = info['files']
        ap = Image.open(d / f['aperture'])
        out.alpha_composite(load(d / f['white']))
        dx, dy = gaze_offset(info['gazeEnvelope'], *gaze)
        out.alpha_composite(clip(shift(load(d / f['pupil']), dx, dy), ap))
        step = round(lid * 20)
        if step > 0:
            out.alpha_composite(clip(load(d / f['lids'][step - 1]), ap))
        if 'lidfix' in f:
            out.alpha_composite(load(d / f['lidfix']))
        out.alpha_composite(load(d / f['rim']))
    for i, side in enumerate(('far', 'near')):
        b = e['brows'][side]
        img = load(d / b['file'])
        px, py = b['pivot']
        rot = img.rotate(-brow[i * 2 + 1] if side == 'near' else brow[i * 2 + 1], center=(px, py), resample=Image.BICUBIC)
        out.alpha_composite(shift(rot, 0, -brow[i * 2]))
    return out


def face(assets, eyes_img, size=300, origin=(150, 200), eyes_key='eyes', bg=(243, 239, 228, 255), turn=0.0):
    c = Image.new('RGBA', (size * SS, size * SS), bg)
    hf, hx, hy, hs = PLACE['head']
    place(c, load(assets / hf), hx, hy, hs, origin)
    _, ex, ey, es = PLACE[eyes_key]
    place(c, eyes_img, ex + turn * 6, ey, es, origin)
    img, bx, by, bs = BEAKS(assets)['beak_smile_34']
    place(c, img, bx + turn * 9, by, bs, origin)
    return c.resize((size, size), Image.LANCZOS)


def label(img, text):
    d = ImageDraw.Draw(img)
    d.text((8, 6), text, fill=(60, 50, 40, 255))
    return img


def grid(cells, cols):
    w, h = cells[0].size
    rows = math.ceil(len(cells) / cols)
    out = Image.new('RGBA', (w * cols, h * rows), (255, 255, 255, 255))
    for i, c in enumerate(cells):
        out.paste(c, ((i % cols) * w, (i // cols) * h))
    return out


def main():
    assets, kit, out = map(Path, sys.argv[1:4])
    out.mkdir(parents=True, exist_ok=True)
    man = json.loads((kit / 'manifest.json').read_text())
    orig = lambda e: face(assets, load(assets / ('eyes_%s.png' % e)))
    # 1. neutral overlay and difference against the original, per expression
    cells = []
    for e in man['expressions']:
        a = orig(e)
        b = face(assets, eyes_layer(kit, man, e))
        diff = np.abs(np.array(a, int)[..., :3] - np.array(b, int)[..., :3]).max(-1)
        dimg = Image.fromarray(np.clip(diff * 8, 0, 255).astype(np.uint8)).convert('RGBA')
        cells += [label(a, e + ': original'), label(b, e + ': layered, neutral'),
                  label(dimg, '%s: difference x8 (max %d)' % (e, diff.max()))]
    grid(cells, 3).convert('RGB').save(out / 'neutral_vs_original.png')
    # 2. 3x3 gaze sheet per tracking expression
    for e in man['expressions']:
        cells = []
        for gy in (-1, 0, 1):
            for gx in (-1, 0, 1):
                cells.append(label(face(assets, eyes_layer(kit, man, e, gaze=(gx, gy))), '%s gaze %+d,%+d' % (e, gx, gy)))
        grid(cells, 3).convert('RGB').save(out / ('gaze_3x3_%s.png' % e))
    # 3. blinks: half, full, and worried -> blink -> worried
    cells = [label(face(assets, eyes_layer(kit, man, 'open', lids=(l, l))), 'open lid %.2f' % l) for l in (0, 0.5, 1)]
    cells += [label(face(assets, eyes_layer(kit, man, 'worried', lids=(l, l))), 'worried lid %.2f' % l) for l in (0, 0.5, 1)]
    cells += [label(face(assets, eyes_layer(kit, man, 'worried', lids=(l, l))), 'worried blink %.2f' % l) for l in (0.5, 0)]
    cells += [label(face(assets, eyes_layer(kit, man, 'sleepy', lids=(l, l))), 'sleepy lid %.2f' % l) for l in (0.6,)]
    grid(cells, 3).convert('RGB').save(out / 'blinks.png')
    # 4. viewer pose candidates (three-quarter eye contact)
    cells = []
    for gx, gy in ((0, 0), (0.35, 0), (0.6, 0.05), (0.85, 0.1), (1, 0.15), (0.6, -0.1)):
        cells.append(label(face(assets, eyes_layer(kit, man, 'open', gaze=(gx, gy))), 'viewer? gaze %.2f,%.2f' % (gx, gy)))
    grid(cells, 3).convert('RGB').save(out / 'viewer_candidates.png')
    print('wrote', sorted(p.name for p in out.iterdir()))


if __name__ == '__main__':
    main()
