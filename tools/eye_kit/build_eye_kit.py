#!/usr/bin/env python3
"""Build a reversible layered eye kit from a rig's production eye PNGs.

The original sprites are never modified. Every layer is written on the
original registered canvas, so a layer can be placed in Rive with exactly the
same Image x, y and scale as the sprite it came from.

Per expression and per eye the kit contains:
  white   reconstructed sclera, extended under the pupil and 1 px under the rim
  pupil   original pupil pixels with their catchlight (moves with gaze)
  rim     fixed outline and any fixed lid line (drawn above the pupil)
  lidfix  the fixed sleepy lid, when the expression has one
  lid_XX  procedural blink lid at closure XX/100 (stepped fallback for Rive)
  aperture.png + an SVG path (Rive clips with vector shapes, not image alpha)
plus one brow layer per side. manifest.json records sources, hashes, pivots,
gaze envelopes, draw order and the parity check against the original.

Usage: python3 -I tools/eye_kit/build_eye_kit.py <assets_dir> <out_dir> [--rig duck]
"""
import argparse
import hashlib
import json
import math
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd

RIGS = {
    # expressions whose eyes can track; 'swap' expressions stay whole sprites.
    # interiorLum: the opening is everything lighter than this (the outline is darker).
    #   Dippa's outline is brown (~100); Dozlo's is a light grey ring (~150-200), so his
    #   opening is the near-white sclera only.
    # lid: how a painted fixed lid is found. 'yellow' = Dippa's yellow lid colour;
    #   'band' = Dozlo's grey lid ending in a dark lid line that touches the pupil, so the
    #   lid is everything down to the bottom of that line, per column.
    # screenLeft: which eye is on screen-left. Both rigs are 3/4 views, so screen-left is
    #   always the anatomical right eye; Dippa faces screen-left (that eye is far), Dozlo
    #   faces screen-right (that eye is near, and larger in his sprites).
    # rimUnmix: Dozlo's sclera fades into a light grey ring over 2-3 px. Those pixels are part
    #   white, part ring, so on the rim layer they would paint a jagged white edge over a pupil
    #   that reaches the outline. Unmixed, the white goes to the white layer (and the clip),
    #   and the rim keeps only the ring with partial alpha, so the pupil shows through.
    # closed: expressions whose eyes are closed arcs, cut into per-eye arcs + brows so a
    #   closed eye can be shown under any brow expression (Dozlo's slow_blink uses laugh).
    'duck': {'track': ['open', 'worried', 'sleepy'], 'swap': ['giggle'], 'interiorLum': 140, 'screenLeft': 'far',
             'lid': {'sleepy': 'yellow', 'open': 'yellow', 'worried': 'yellow'}},
    'koala': {'track': ['open', 'worried', 'sleepy'], 'swap': [], 'closed': ['laugh'], 'interiorLum': 222,
              'screenLeft': 'near', 'lid': {'sleepy': 'band'}, 'rimUnmix': True},
}
LID_STEPS = [i / 20 for i in range(21)]
ENVELOPE_INSIDE = 0.80  # share of the pupil that must stay inside the eye opening
DIRECTIONS = 24


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def classify(a):
    r, g, b, al = [a[..., i].astype(float) for i in range(4)]
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    sat = (mx - mn) / (mx + 1)
    solid = al > 20
    white = solid & (lum > 150) & (sat < 0.2)
    dark = solid & (lum < 62)
    yellow = solid & (r > 175) & (g > 135) & (b < 150) & (sat > 0.22)
    return solid, white, dark, yellow, lum


def components(solid):
    lab, n = nd.label(solid)
    comps = []
    for i in range(1, n + 1):
        m = lab == i
        ys, xs = np.where(m)
        comps.append({'mask': m, 'n': len(xs), 'bbox': [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())],
                      'cx': float(xs.mean()), 'cy': float(ys.mean())})
    comps.sort(key=lambda c: -c['n'])
    eyes = sorted(comps[:2], key=lambda c: c['cx'])
    brows = sorted(comps[2:4], key=lambda c: c['cx'])
    if len(comps) != 4 or min(e['cy'] for e in eyes) < max(b['cy'] for b in brows):
        raise SystemExit('Expected two brows above two eyes, found %d parts' % len(comps))
    return eyes, brows


def convex_fill(mask):
    pts = np.argwhere(mask)[:, ::-1].astype(np.int32)
    out = np.zeros(mask.shape, np.uint8)
    cv2.fillConvexPoly(out, cv2.convexHull(pts), 1)
    return out.astype(bool)


def layer(src, mask, alpha=None):
    out = np.zeros_like(src)
    out[mask] = src[mask]
    if alpha is not None:
        out[..., 3] = np.where(mask, alpha, 0)
    return out


def over(dst, src):
    """Straight-alpha source-over, in place, on uint8 RGBA."""
    sa = src[..., 3:4].astype(float) / 255
    da = dst[..., 3:4].astype(float) / 255
    oa = sa + da * (1 - sa)
    rgb = (src[..., :3] * sa + dst[..., :3] * da * (1 - sa)) / np.maximum(oa, 1e-6)
    dst[..., :3] = np.clip(np.round(rgb), 0, 255).astype(np.uint8)
    dst[..., 3] = np.clip(np.round(oa[..., 0] * 255), 0, 255).astype(np.uint8)


def contour_path(mask):
    cs, _ = cv2.findContours(mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=cv2.contourArea)
    c = cv2.approxPolyDP(c, 0.6, True)[:, 0, :]
    pts = [[float(x) + 0.5, float(y) + 0.5] for x, y in c]
    d = 'M' + ' L'.join('%.1f %.1f' % (x, y) for x, y in pts) + ' Z'
    return pts, d


def lid_bounds(visible):
    cols = np.where(visible.any(0))[0]
    top = {int(x): int(np.where(visible[:, x])[0].min()) for x in cols}
    bot = {int(x): int(np.where(visible[:, x])[0].max()) for x in cols}
    return cols, top, bot


def draw_lid(shape, interior, visible, closure, lid_rgb, line_rgb, ss=4):
    """Lid covering the visible opening from its top edge down to closure (0..1).

    Drawn at ss x resolution with a smooth lid line, then reduced; the result is
    clipped by the aperture at composite time (pupil and lids share one clip)."""
    from PIL import ImageDraw
    h, w = shape
    if closure <= 0:
        return np.zeros((h, w, 4), np.uint8)
    cols, top, bot = lid_bounds(visible)
    xs = np.arange(cols.min(), cols.max() + 1)
    t = np.array([top.get(int(x), np.nan) for x in xs], float)
    b = np.array([bot.get(int(x), np.nan) for x in xs], float)
    ok = ~np.isnan(t)
    t = np.interp(xs, xs[ok], t[ok])
    b = np.interp(xs, xs[ok], b[ok])
    edge = t + closure * (b - 2.0 - t)  # at 1.0 the lid line sits just inside the lower rim
    k = np.ones(7) / 7
    edge = np.convolve(np.pad(edge, 3, mode='edge'), k, mode='valid')
    img = Image.new('RGBA', (w * ss, h * ss))
    d = ImageDraw.Draw(img)
    poly = [((x - 1) * ss, (ty - 3) * ss) for x, ty in zip(xs, t)]
    poly += [((x + 1) * ss, (ey + 0.5) * ss) for x, ey in list(zip(xs, edge))[::-1]]
    d.polygon(poly, fill=tuple(int(v) for v in lid_rgb) + (255,))
    # soft shading toward the lid edge
    arr = np.array(img).astype(float)
    yy = np.arange(h * ss)[:, None] / ss
    shade = np.clip((yy - t.min()) / max(1.0, edge.max() - t.min()), 0, 1)
    arr[..., :3] *= (1.04 - 0.10 * shade)[..., None]
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    line = [(x * ss, (ey + 0.5) * ss) for x, ey in zip(xs, edge)]
    d.line(line, fill=tuple(int(v) for v in line_rgb) + (255,), width=int(2.2 * ss), joint='curve')
    img = img.resize((w, h), Image.LANCZOS)
    return np.array(img)


def smooth_fill(a, sample, target, deg=3, clamp=False):
    """Fill target pixels with a smooth polynomial fit of the sample pixels' colour.

    Inpainting smears the pupil's grey edge into streaks; a low-order fit keeps
    the sclera's soft shading and nothing else."""
    ys, xs = np.where(sample)
    cx, cy, sc = xs.mean(), ys.mean(), max(np.ptp(xs), np.ptp(ys)) / 2 + 1
    def basis(x, y):
        x = (x - cx) / sc
        y = (y - cy) / sc
        return np.stack([x ** i * y ** j for i in range(deg + 1) for j in range(deg + 1 - i)], -1)
    A = basis(xs.astype(float), ys.astype(float))
    out = a[..., :3].astype(float).copy()
    ty, tx = np.where(target)
    B = basis(tx.astype(float), ty.astype(float))
    for ch in range(3):
        coef, *_ = np.linalg.lstsq(A, a[ys, xs, ch].astype(float), rcond=None)
        out[ty, tx, ch] = B @ coef
        if clamp:  # a large target (Dozlo's whole lid) must not extrapolate past the sclera's own colours
            lo, hi = np.percentile(a[ys, xs, ch], [5, 100])
            out[ty, tx, ch] = np.clip(out[ty, tx, ch], lo, hi)
    return np.clip(out, 0, 255).astype(np.uint8)


def envelope(pupil, interior):
    ys, xs = np.where(pupil)
    area = len(xs)
    h, w = interior.shape
    radii = []
    for k in range(DIRECTIONS):
        ang = 2 * math.pi * k / DIRECTIONS
        dx, dy = math.cos(ang), math.sin(ang)
        best = 0.0
        for step in np.arange(0.5, 40, 0.5):
            px = np.clip(np.round(xs + dx * step).astype(int), 0, w - 1)
            py = np.clip(np.round(ys + dy * step).astype(int), 0, h - 1)
            inside = interior[py, px].sum() / area
            if inside < ENVELOPE_INSIDE:
                break
            best = float(step)
        radii.append(best)
    return radii


def lid_band(dark, filled):
    """Dozlo's painted lid: grey above a dark lid line that runs edge to edge and touches
    the pupil. Per column the lid ends at the bottom of that line. The line's thickness is
    measured where nothing dark sits below it (the eye's outer columns)."""
    h, w = dark.shape
    cols = [x for x in range(w) if dark[:, x].any()]
    top = {x: int(np.where(dark[:, x])[0].min()) for x in cols}
    run = {}
    for x in cols:
        y = top[x]
        while y < h and dark[y, x]:
            y += 1
        run[x] = y - top[x]
    thin = [r for r in run.values() if r <= 8]
    if len(thin) < 4:
        raise SystemExit('lid band: no clean lid line found')
    t = int(np.median(thin))
    xs = np.array(cols)
    bottom = nd.median_filter(np.array([top[x] + t - 1 for x in cols]), size=5)
    yy = np.arange(h)[:, None]
    limit = np.full(w, -1)
    limit[xs] = bottom
    return filled & (limit[None, :] >= 0) & (yy <= limit[None, :])


def sides(screen_left, parts):
    """(side, part, anatomical, screen) for the screen-left then screen-right part."""
    left, right = parts
    other = 'near' if screen_left == 'far' else 'far'
    return ((screen_left, left, 'R', 'left'), (other, right, 'L', 'right'))


def build_expression(name, src_path, out_dir, lid_rgb, line_rgb, interior_lum=140, lid_mode=None, screen_left='far',
                     rim_unmix=False):
    a = np.array(Image.open(src_path).convert('RGBA'))
    solid, white, dark, yellow, lum = classify(a)
    eyes, brows = components(solid)
    h, w = solid.shape
    faint = a[..., 3] > 0
    for c in eyes + brows:
        c['mask'] = nd.binary_dilation(c['mask'], iterations=3) & faint
    out_dir.mkdir(parents=True, exist_ok=True)
    rec = {'source': src_path.name, 'sha256': sha(src_path), 'canvas': [w, h], 'eyes': {}, 'brows': {}}
    neutral = np.zeros_like(a)

    # screen-left eye is anatomical R; whether it is far or near depends on the rig's facing
    for side, e, anat, screen in sides(screen_left, eyes):
        m = e['mask']
        filled = nd.binary_fill_holes(m)
        dk = dark & m
        band = None
        if lid_mode == 'band':
            band = lid_band(dk, filled)
            dk = dk & ~band
        lab, n = nd.label(dk)
        if n == 0:
            raise SystemExit('%s %s: no pupil found' % (name, side))
        core = lab == (np.argmax(nd.sum(dk, lab, range(1, n + 1))) + 1)
        pupil = nd.binary_dilation(convex_fill(core), iterations=1) & m
        if band is not None:
            pupil &= ~band
        yl = (yellow & m) if lid_mode == 'yellow' else (band if band is not None else np.zeros_like(m))
        # the opening is everything lighter than the outline, smoothed so
        # the clip edge is a clean curve rather than a pixel-classification edge
        core_int = (m & (lum > interior_lum) & (a[..., 3] > 200)) | pupil | yl
        interior = nd.binary_fill_holes(nd.binary_closing(core_int, iterations=2)) & filled
        interior = (nd.gaussian_filter(interior.astype(float), 1.6) > 0.5) & filled
        lab2, n2 = nd.label(interior)
        if n2 > 1:
            interior = lab2 == (np.argmax(nd.sum(interior, lab2, range(1, n2 + 1))) + 1)
        # the opening used to clip pupil and lids sits 1 px inside the outline
        interior = nd.binary_erosion(interior, iterations=1)
        rim = m & ~interior
        lidfix = np.zeros_like(m)
        if band is not None:
            lidfix = band & interior
        elif lid_mode == 'yellow' and yl.sum() > 0.08 * m.sum():  # a real fixed lid, not the tan inner rim
            lowest = np.full(w, -1)
            for x in np.where(yl.any(0))[0]:
                lowest[x] = np.where(yl[:, x])[0].max()
            yy = np.arange(h)[:, None]
            have = lowest >= 0
            lowest = np.where(have, nd.median_filter(np.where(have, lowest, lowest[have].max()), size=9), -1)
            lidfix = filled & (lowest[None, :] >= 0) & (yy <= lowest[None, :] + 3)
            lidfix = nd.binary_closing(lidfix, iterations=1) & filled & interior
        visible = interior & ~lidfix
        # Clip for pupil and lids. Dozlo's painted lid is opaque and fixed, so his clip is the
        # visible opening plus 2 px under the lid line; the pupil can never show above the lid.
        clip = interior
        if band is not None:
            clip = visible | (nd.binary_dilation(visible, structure=np.ones((5, 1), bool)) & lidfix)

        ringedge = np.zeros_like(m)
        if rim_unmix:
            # the sclera-to-ring transition just outside the opening (never next to a fixed lid)
            near = nd.binary_dilation(interior, iterations=3) & m & ~interior
            ring_px = m & ~interior & ~near & (a[..., 3] == 255) & nd.binary_dilation(near, iterations=2)
            ring_lum = np.median(lum[ring_px]) if ring_px.any() else 60
            # only pixels lighter than the ring itself: the ring stays opaque and stops the pupil
            ringedge = near & (lum > ring_lum + 8)
            if band is not None:
                ringedge &= ~nd.binary_dilation(band | lidfix, iterations=3)
            # smooth, so the vector clip Rive uses follows the ring rather than the pixel classes
            clip = (nd.gaussian_filter((clip | ringedge).astype(float), 1.2) > 0.5) & filled
        # white: the original eye with only the pupil (and any fixed lid) painted out,
        # so the neutral recomposite is the original pixel for pixel
        paint = pupil | lidfix | ringedge
        inp = smooth_fill(a, (white & m & interior) & ~nd.binary_dilation(paint, iterations=2), paint,
                          deg=1 if band is not None else 3, clamp=lid_mode != 'yellow')
        white_rgba = np.zeros_like(a)
        white_rgba[m & interior] = a[m & interior]
        white_rgba[ringedge, 3] = a[ringedge, 3]
        white_rgba[paint, :3] = inp[paint]
        white_rgba[paint, 3] = a[paint, 3]
        if band is not None:
            # Dozlo's lid edge is anti-aliased onto the fur; the fixed lid alone carries those pixels.
            white_rgba[lidfix & (a[..., 3] < 255), 3] = 0

        pupil_rgba = layer(a, pupil)
        if band is not None:
            # The lid hides the pupil's top. Complete it as the ellipse fitted to the visible
            # outline (lid edge excluded), in the pupil's own dark colour, so a downward gaze
            # never shows a flat cut. Hidden pixels only: visible ones stay original.
            edge = pupil & ~nd.binary_erosion(pupil) & ~nd.binary_dilation(band, iterations=2)
            pts = np.argwhere(edge)[:, ::-1].astype(np.float32)
            if len(pts) >= 5:
                (ex, ey), (ew, eh), ang = cv2.fitEllipse(pts)
                ell = np.zeros(pupil.shape, np.uint8)
                cv2.ellipse(ell, ((ex, ey), (ew, eh), ang), 1, -1)
                hidden = ell.astype(bool) & band & interior & ~pupil & (a[..., 3] == 255)
                pupil_rgba[hidden, :3] = np.median(a[pupil & dark][:, :3], 0).astype(np.uint8)
                pupil_rgba[hidden, 3] = 255
                pupil = pupil | hidden
        rim_rgba = layer(a, rim)
        pedge = np.zeros_like(m)
        if rim_unmix:
            # The pupil mask is grown 1 px, so its outline carries sclera-coloured pixels that would
            # travel with the pupil as a white fringe. Re-express the outline as the dark pupil
            # colour at partial alpha over the white layer (same pixels at rest).
            pedge = pupil & ~nd.binary_erosion(pupil, iterations=2)
            core_px = pupil & (lum < np.percentile(lum[pupil], 30))
            if pedge.any() and core_px.any():
                P = np.median(a[core_px][:, :3], 0).astype(float)
                C = a[pedge, :3].astype(float)
                Wp = np.maximum(white_rgba[pedge, :3].astype(float), C)
                lw = Wp @ [0.299, 0.587, 0.114]
                ap = np.clip((lw - C @ [0.299, 0.587, 0.114]) / np.maximum(lw - P @ [0.299, 0.587, 0.114], 1.0), 0, 1)
                need = np.where(C < Wp, (Wp - C) / np.maximum(Wp, 1), 0).max(1)  # keep the solved colour >= 0
                ap = np.clip(np.maximum(ap, need), 0, 1)
                pcol = (C - (1 - ap[:, None]) * Wp) / np.maximum(ap[:, None], 1e-3)
                pupil_rgba[pedge, :3] = np.where(ap[:, None] > 1e-3, np.clip(pcol, 0, 255), P).astype(np.uint8)
                pupil_rgba[pedge, 3] = np.round(ap * a[pedge, 3]).astype(np.uint8)
                white_rgba[pedge, :3] = np.round(Wp).astype(np.uint8)
                white_rgba[pedge, 3] = a[pedge, 3]
                rim_rgba[pedge] = 0  # the pupil's own outline pixels; never drawn over the pupil
                ringedge = ringedge & ~pedge
        if ringedge.any():
            # C = al*L + (1-al)*W  ->  al from luminance, L the ring colour seen through al
            C = a[ringedge, :3].astype(float)
            # a pixel lighter than the fitted sclera belongs to the sclera: lift the white, not the rim
            W = np.maximum(inp[ringedge].astype(float), C)
            white_rgba[ringedge, :3] = np.round(W).astype(np.uint8)
            ring = rim & ~ringedge & nd.binary_dilation(ringedge, iterations=3) & (a[..., 3] == 255)
            L = np.median(a[ring][:, :3], 0).astype(float) if ring.any() else C.min(0)
            lw = W @ [0.299, 0.587, 0.114]
            lc = C @ [0.299, 0.587, 0.114]
            al = np.clip((lw - lc) / np.maximum(lw - L @ [0.299, 0.587, 0.114], 1.0), 0, 1)
            # smallest alpha that keeps the solved colour in range, so white + rim == original
            need = np.where(C < W, (W - C) / np.maximum(W, 1), (C - W) / np.maximum(255 - W, 1)).max(1)
            al = np.clip(np.maximum(al, need), 0, 1)
            col = (C - (1 - al[:, None]) * W) / np.maximum(al[:, None], 1e-3)
            col = np.where(al[:, None] > 1e-3, np.clip(col, 0, 255), L)
            rim_rgba[ringedge, :3] = np.round(col).astype(np.uint8)
            ar = al * a[ringedge, 3] / 255.0
            rim_rgba[ringedge, 3] = np.round(ar * 255).astype(np.uint8)
            # white under the rim: alpha chosen so rim-over-white keeps the original alpha
            aw = (a[ringedge, 3] / 255.0 - ar) / np.maximum(1 - ar, 1e-3)
            white_rgba[ringedge, 3] = np.round(np.clip(aw, 0, 1) * 255).astype(np.uint8)
        lidfix_rgba = layer(a, lidfix)
        files = {}
        for key, img in (('white', white_rgba), ('pupil', pupil_rgba), ('rim', rim_rgba)):
            fn = '%s_%s.png' % (side, key)
            Image.fromarray(img).save(out_dir / fn)
            files[key] = fn
        if lidfix.any():
            fn = '%s_lidfix.png' % side
            Image.fromarray(lidfix_rgba).save(out_dir / fn)
            files['lidfix'] = fn
        Image.fromarray((clip * 255).astype(np.uint8)).save(out_dir / ('%s_aperture.png' % side))
        files['aperture'] = '%s_aperture.png' % side
        lids = []
        for c in LID_STEPS[1:]:
            # the lid must cover the whole clip, which rimUnmix widens past the visible opening
            img = draw_lid((h, w), interior, (visible | (clip & ~lidfix)) if rim_unmix else visible, c, lid_rgb, line_rgb)
            fn = '%s_lid_%03d.png' % (side, round(c * 100))
            Image.fromarray(img).save(out_dir / fn)
            lids.append(fn)
        files['lids'] = lids
        pts, d = contour_path(clip)
        ys, xs = np.where(pupil)
        radii = envelope(pupil & clip if band is not None else pupil, clip)

        # neutral recomposite: white, pupil, fixed lid, rim
        for img in (white_rgba, pupil_rgba, lidfix_rgba, rim_rgba):
            over(neutral, img)
        rec['eyes'][side] = {
            'anatomical': anat, 'screen': screen, 'files': files,
            'pupilCenter': [float(xs.mean()), float(ys.mean())], 'pupilArea': int(len(xs)),
            'aperturePath': d, 'aperturePoints': pts,
            'gazeEnvelope': {'directions': DIRECTIONS, 'radiiPx': radii, 'minInside': ENVELOPE_INSIDE,
                             'note': 'radius per direction, 0 = +x (screen right), clockwise in image space'},
        }
    for side, b, anat, screen in sides(screen_left, brows):
        fn = 'brow_%s.png' % side
        Image.fromarray(layer(a, b['mask'])).save(out_dir / fn)
        rec['brows'][side] = {'anatomical': anat, 'screen': screen, 'file': fn, 'pivot': [b['cx'], b['cy']], 'bbox': b['bbox']}
        over(neutral, layer(a, b['mask']))
    Image.fromarray(neutral).save(out_dir / 'neutral_recomposite.png')
    pm = lambda x: x[..., :3].astype(float) * x[..., 3:4] / 255
    diff = np.abs(pm(neutral) - pm(a))
    rec['parity'] = {'maxAbsDiff': int(diff.max()), 'pixelsOver2': int((diff.max(-1) > 2).sum()), 'note': 'premultiplied RGB difference vs the original sprite',
                     'pixelsOver16': int((diff.max(-1) > 16).sum())}
    rec['drawOrder'] = ['white', 'pupil (clipped by aperture)', 'lid_XX (clipped by aperture)', 'lidfix', 'rim', 'brow']
    return rec


def build_closed(name, src_path, out_dir, screen_left):
    """Closed-eye arcs and brows as separate layers on the original canvas."""
    a = np.array(Image.open(src_path).convert('RGBA'))
    solid = a[..., 3] > 20
    lab, n = nd.label(solid)
    comps = []
    for i in range(1, n + 1):
        m = lab == i
        ys, xs = np.where(m)
        comps.append({'mask': m, 'n': len(xs), 'cx': float(xs.mean()), 'cy': float(ys.mean()),
                      'bbox': [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]})
    if len(comps) != 4:
        raise SystemExit('%s: expected two brows above two arcs, found %d parts' % (name, len(comps)))
    comps.sort(key=lambda c: c['cy'])
    brows, arcs = sorted(comps[:2], key=lambda c: c['cx']), sorted(comps[2:], key=lambda c: c['cx'])
    faint = a[..., 3] > 0
    out_dir.mkdir(parents=True, exist_ok=True)
    rec = {'source': src_path.name, 'sha256': sha(src_path), 'canvas': [a.shape[1], a.shape[0]], 'arcs': {}, 'brows': {},
           'note': 'closed eyes: arcs are independent of the brows, so a blink can keep the current brow expression'}
    neutral = np.zeros_like(a)
    for kind, parts, key in (('arc', arcs, 'arcs'), ('brow', brows, 'brows')):
        for side, c, anat, screen in sides(screen_left, parts):
            m = nd.binary_dilation(c['mask'], iterations=3) & faint
            fn = '%s_%s.png' % (side, kind) if kind == 'arc' else 'brow_%s.png' % side
            img = layer(a, m)
            Image.fromarray(img).save(out_dir / fn)
            over(neutral, img)
            rec[key][side] = {'anatomical': anat, 'screen': screen, 'file': fn, 'pivot': [c['cx'], c['cy']], 'bbox': c['bbox']}
    Image.fromarray(neutral).save(out_dir / 'neutral_recomposite.png')
    pm = lambda x: x[..., :3].astype(float) * x[..., 3:4] / 255
    diff = np.abs(pm(neutral) - pm(a))
    rec['parity'] = {'maxAbsDiff': int(diff.max()), 'pixelsOver2': int((diff.max(-1) > 2).sum()),
                     'pixelsOver16': int((diff.max(-1) > 16).sum()), 'note': 'premultiplied RGB difference vs the original sprite'}
    rec['drawOrder'] = ['arc', 'brow']
    return rec


def registrations(rml_text, rml_label):
    """Each Eyes_* image's registration in the rig: parent EyesSolo translation and the
    image's own (possibly nonuniform) scale. Rive places an image by its centre."""
    import re
    assets = {m.group(2): m.group(1) for m in re.finditer(r'<ImageAsset file="assets/([^"]+)"[^>]*id="([^"]+)"', rml_text)}
    solo = re.search(r'<Solo ([^>]*name="EyesSolo"[^>]*)>(.*?)</Solo>', rml_text, re.S)
    attr = lambda t, k, d: float(re.search(r'\b%s="([^"]+)"' % k, t).group(1)) if re.search(r'\b%s="' % k, t) else d
    out = {}
    for img in re.finditer(r'<Image ([^>]*)/>', solo.group(2)):
        t = img.group(1)
        f = assets[re.search(r'assetId="([^"]+)"', t).group(1)]
        out[f[:-4].replace('eyes_', '')] = {
            'node': re.search(r'name="([^"]+)"', t).group(1), 'asset': f, 'parent': 'EyesSolo',
            'soloX': attr(solo.group(1), 'x', 0.0), 'soloY': attr(solo.group(1), 'y', 0.0),
            'x': attr(t, 'x', 0.0), 'y': attr(t, 'y', 0.0), 'scaleX': attr(t, 'scaleX', 1.0), 'scaleY': attr(t, 'scaleY', 1.0),
            'rotation': attr(t, 'rotation', 0.0), 'placedBy': 'image centre', 'from': rml_label}
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('assets', type=Path)
    ap.add_argument('out', type=Path)
    ap.add_argument('--rig', default='duck')
    ap.add_argument('--source-rev', default='')
    ap.add_argument('--rml', default='', help='rig scene.rml, to record each expression\'s registration')
    ap.add_argument('--rml-label', default='')
    args = ap.parse_args()
    cfg = RIGS[args.rig]
    # lid colour comes from the approved sleepy sprite; line colour from the rim
    s = np.array(Image.open(args.assets / 'eyes_sleepy.png').convert('RGBA'))
    if cfg['lid'].get('sleepy') == 'band':
        # Dozlo: lid colour = the painted grey lid, line colour = its dark lid line
        solid, wh, dk, ye, lum = classify(s)
        eyes, _ = components(solid)
        band = np.zeros(solid.shape, bool)
        for e in eyes:
            band |= lid_band(dk & e['mask'], nd.binary_fill_holes(e['mask']))
        lid_rgb = s[band & (lum > 140) & (s[..., 3] > 240)][:, :3].mean(0)
        line_rgb = s[band & dk & (s[..., 3] > 240)][:, :3].mean(0)
    else:
        _, wh, dk, ye, _ = classify(s)
        lid_rgb = s[ye][:, :3].mean(0)
        o = np.array(Image.open(args.assets / 'eyes_open.png').convert('RGBA'))
        solid, wh, dk, ye, lum = classify(o)
        brownish = solid & ~wh & ~dk & (lum > 80) & (lum < 140) & (o[..., 3] > 240)
        line_rgb = o[brownish][:, :3].mean(0)
    manifest = {'rig': args.rig, 'sourceRev': args.source_rev, 'lidRGB': [int(v) for v in lid_rgb],
                'lineRGB': [int(v) for v in line_rgb], 'lidSteps': LID_STEPS, 'expressions': {}, 'swap': {}}
    for name in cfg['track']:
        p = args.assets / ('eyes_%s.png' % name)
        manifest['expressions'][name] = build_expression(name, p, args.out / name, lid_rgb, line_rgb,
                                                         cfg['interiorLum'], cfg['lid'].get(name), cfg['screenLeft'],
                                                         cfg.get('rimUnmix', False))
    for name in cfg.get('closed', []):
        manifest.setdefault('closed', {})[name] = build_closed(name, args.assets / ('eyes_%s.png' % name), args.out / name,
                                                               cfg['screenLeft'])
    if args.rml:
        reg = registrations(Path(args.rml).read_text(), args.rml_label or args.rml)
        for group in ('expressions', 'closed'):
            for name, rec in manifest.get(group, {}).items():
                rec['registration'] = reg[name]
    for name in cfg['swap']:
        p = args.assets / ('eyes_%s.png' % name)
        manifest['swap'][name] = {'source': p.name, 'sha256': sha(p), 'gaze': 'unavailable (eyes closed)'}
    (args.out / 'manifest.json').write_text(json.dumps(manifest, indent=1))
    for k, v in manifest['expressions'].items():
        print(k, v['parity'], {s: [round(r, 1) for r in e['gazeEnvelope']['radiiPx'][::6]] for s, e in v['eyes'].items()})


if __name__ == '__main__':
    main()
