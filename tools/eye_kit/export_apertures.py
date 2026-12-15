#!/usr/bin/env python3
"""Export vector eye apertures and PNG references for native clipping checks.

For each expression and eye this writes:
  <expr>/<eye>_aperture.svg   smooth sub-pixel aperture outline on the eye canvas
and one apertures.json with the same outline in three spaces:
  canvasPx      eye sprite pixels, origin top-left (as the PNG layers)
  imageLocal    Rive Image local units, origin at the sprite centre (before the Image's scale)
  headVisual    HeadVisual units, after the Eyes Image's x, y and scale from the rig
plus how closely the vector outline matches the raster aperture.

reference/<expr>/*.png are the expected eye stacks (white, pupil and lid clipped by
the aperture, lid fix, rim, brows) at fixed gaze and lid values, with the exact pupil
offsets in reference.json, so a native render can be compared pixel for pixel.

Usage: python3 -I tools/eye_kit/export_apertures.py art/eye_kit/duck
"""
import json
import math
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from render_sheets import PLACE  # noqa: E402

UP = 8  # supersampling for the outline


def smooth_outline(mask):
    m = mask.astype(np.float32)
    up = cv2.resize(m, None, fx=UP, fy=UP, interpolation=cv2.INTER_LINEAR)
    up = cv2.GaussianBlur(up, (0, 0), UP * 0.6)
    cs, _ = cv2.findContours((up >= 0.5).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=cv2.contourArea)
    c = cv2.approxPolyDP(c, UP * 0.25, True)[:, 0, :].astype(float)
    # Contour pixel centres at UP scale -> canvas pixel coordinates.
    return [[(x + 0.5) / UP, (y + 0.5) / UP] for x, y in c]


def fidelity(points, mask):
    h, w = mask.shape
    im = Image.new('L', (w * UP, h * UP), 0)
    ImageDraw.Draw(im).polygon([(x * UP, y * UP) for x, y in points], fill=255)
    poly = np.array(im.resize((w, h), Image.BOX)) / 255.0
    ref = mask.astype(float)
    inter = np.minimum(poly, ref).sum()
    union = np.maximum(poly, ref).sum()
    return {'iou': round(float(inter / union), 4),
            'maxPixelCoverageDiff': round(float(np.abs(poly - ref).max()), 3),
            'pixelsOverHalf': int((np.abs(poly - ref) > 0.5).sum())}


def svg(points, w, h):
    d = 'M' + ' L'.join('%.3f %.3f' % (x, y) for x, y in points) + ' Z'
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">'
            '<path d="%s" fill="#000"/></svg>\n' % (w, h, w, h, d)), d


def over(dst, src):
    sa = src[..., 3:4] / 255.0
    da = dst[..., 3:4] / 255.0
    oa = sa + da * (1 - sa)
    rgb = np.where(oa > 0, (src[..., :3] * sa + dst[..., :3] * da * (1 - sa)) / np.maximum(oa, 1e-6), 0)
    dst[..., :3] = rgb
    dst[..., 3:4] = oa * 255


def shifted(img, dx, dy):
    m = np.float32([[1, 0, dx], [0, 1, dy]])
    return cv2.warpAffine(img, m, (img.shape[1], img.shape[0]), flags=cv2.INTER_LINEAR,
                          borderMode=cv2.BORDER_CONSTANT, borderValue=0)


def gaze_offset(radii, gx, gy):
    r = min(math.hypot(gx, gy), 1.0)
    if r < 1e-9:
        return 0.0, 0.0
    a = math.atan2(gy, gx) % (2 * math.pi)
    n = len(radii)
    k = a / (2 * math.pi) * n
    i0 = int(math.floor(k)) % n
    t = k - math.floor(k)
    rad = radii[i0] * (1 - t) + radii[(i0 + 1) % n] * t
    return math.cos(a) * rad * r, math.sin(a) * rad * r


def stack(d, rec, gx, gy, lid):
    w, h = rec['canvas']
    out = np.zeros((h, w, 4), np.float64)
    offsets = {}
    for side, e in rec['eyes'].items():
        f = e['files']
        load = lambda n: np.array(Image.open(d / n).convert('RGBA')).astype(np.float64)
        over(out, load(f['white']))
        dx, dy = gaze_offset(e['gazeEnvelope']['radiiPx'], gx, gy)
        offsets[side] = [round(dx, 3), round(dy, 3)]
        inner = shifted(load(f['pupil']), dx, dy)
        step = round(lid * 20)
        if step:
            over(inner, load(f['lids'][step - 1]))
        ap = np.array(Image.open(d / f['aperture']).convert('L')).astype(np.float64) / 255.0
        inner[..., 3] *= ap
        over(out, inner)
        if 'lidfix' in f:
            over(out, load(f['lidfix']))
        over(out, load(f['rim']))
    for b in rec['brows'].values():
        over(out, np.array(Image.open(d / b['file']).convert('RGBA')).astype(np.float64))
    return np.clip(np.round(out), 0, 255).astype(np.uint8), offsets


CASES = [('neutral', 0, 0, 0), ('right', 1, 0, 0), ('left', -1, 0, 0), ('up', 0, -1, 0), ('down', 0, 1, 0),
         ('up_right', .7071, -.7071, 0), ('down_left', -.7071, .7071, 0), ('viewer', .35, 0, 0),
         ('lid_half', 0, 0, .5), ('lid_closed', 0, 0, 1)]


def main():
    kit = Path(sys.argv[1])
    man = json.loads((kit / 'manifest.json').read_text())
    if man['rig'] == 'koala':
        # Dozlo: Eyes_* images (scaleX 1.00, scaleY 0.96) sit at the EyesSolo origin, x 42 y -62
        # inside HeadUpright, which is HeadVisual's child at x -8 rotated by pi/2.
        ex, ey, sx, sy, space = 42, -62, 1.0, 0.96, 'headUpright'
        eyes_image = {'node': 'Eyes_<Expression> under EyesSolo', 'x': ex, 'y': ey, 'scaleX': sx, 'scaleY': sy,
                      'note': 'from koala 0795ce1: EyesSolo (x 42, y -62) under HeadUpright (x -8, rotation 1.5707963 '
                              'inside HeadVisual); Rive places images by their centre'}
        space_note = 'imageLocal * (scaleX, scaleY) + (x, y), in HeadUpright before its rotation'
    else:
        _, ex, ey, es = PLACE['eyes']
        sx = sy = es
        space = 'headVisual'
        eyes_image = {'node': 'Eyes_<Expression> under EyesSolo', 'x': ex, 'y': ey, 'scale': es,
                      'note': 'from duck c214db2 HeadVisual; Rive places images by their centre'}
        space_note = 'imageLocal * scale + (x, y)'
    out = {'version': 1, 'rig': man['rig'], 'sourceRev': man['sourceRev'],
           'eyesImage': eyes_image,
           'spaces': {'canvasPx': 'eye sprite pixels, origin top-left', 'imageLocal': 'canvasPx minus half the canvas size',
                      space: space_note},
           'expressions': {}}
    ref = {'version': 1, 'note': 'Expected eye stacks for native clipping checks. Offsets are pupil shifts in canvas pixels.',
           'cases': []}
    for expr, rec in man['expressions'].items():
        d = kit / expr
        w, h = rec['canvas']
        eyes = {}
        for side, e in rec['eyes'].items():
            mask = np.array(Image.open(d / e['files']['aperture']).convert('L')) > 127
            pts = smooth_outline(mask)
            text, path = svg(pts, w, h)
            (d / ('%s_aperture.svg' % side)).write_text(text)
            loc = [[round(x - w / 2, 3), round(y - h / 2, 3)] for x, y in pts]
            eyes[side] = {
                'anatomical': e['anatomical'], 'svg': '%s/%s_aperture.svg' % (expr, side),
                'png': '%s/%s' % (expr, e['files']['aperture']), 'path': path, 'vertexCount': len(pts),
                'canvasPx': [[round(x, 3), round(y, 3)] for x, y in pts], 'imageLocal': loc,
                space: [[round(x * sx + ex, 3), round(y * sy + ey, 3)] for x, y in loc],
                'fidelity': fidelity(pts, mask),
            }
        out['expressions'][expr] = {'canvas': [w, h], 'eyes': eyes}
        rd = kit / 'reference' / expr
        rd.mkdir(parents=True, exist_ok=True)
        for name, gx, gy, lid in CASES:
            if name == 'viewer' and man['rig'] != 'duck':
                # (0.35, 0) is approved for Dippa only; for other rigs it is a starting point to review.
                name = 'viewer_unapproved'
            img, offsets = stack(d, rec, gx, gy, lid)
            fn = '%s.png' % name
            Image.fromarray(img).save(rd / fn)
            ref['cases'].append({'expression': expr, 'file': 'reference/%s/%s' % (expr, fn), 'gazeX': gx, 'gazeY': gy,
                                 'lid': lid, 'pupilOffsetPx': offsets})
    (kit / 'apertures.json').write_text(json.dumps(out, indent=1) + '\n')
    (kit / 'reference' / 'reference.json').write_text(json.dumps(ref, indent=1) + '\n')
    for expr, r in out['expressions'].items():
        for side, e in r['eyes'].items():
            print(expr, side, e['vertexCount'], 'vertices', e['fidelity'])


if __name__ == '__main__':
    main()
