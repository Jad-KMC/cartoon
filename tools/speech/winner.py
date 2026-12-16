"""Winner preview: the 34 px jaw with gaze, blinks and a head tilt (deterministic, NOT native Rive).

Eyes are rebuilt from art/eye_kit/duck (open expression: white, pupil and lids clipped by
the aperture, rim, brow) at the rig's EyesSolo registration (-22, -66) x0.82, fitted on
PR 16's native rest frame (mean abs RGB error 3.96/255). The head tilt rotates everything
inside a soft ellipse around the head about a neck pivot; the native route does the same move with headTiltRad.

    python3 -I tools/speech/winner.py CUES.json AUDIO.wav OUT.mp4 [--line NAME] [--frames N] [--cap 34]
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import attention as att  # noqa: E402
import preview as pv  # noqa: E402
from curve import compile_line, sample  # noqa: E402

KIT = pv.REPO / 'art/eye_kit/duck'
EYE_FIT = dict(scale=0.82, x=247.48, y=167.26)  # eye canvas px -> native 720 frame px
PIVOT = (350.0, 334.0)  # neck, frame px


class Eyes:
    def __init__(self):
        man = json.loads((KIT / 'manifest.json').read_text())['expressions']['open']['eyes']
        self.man = man
        L = lambda n: Image.open(KIT / 'open' / n).convert('RGBA')
        self.img = {side: dict(white=L(f'{side}_white.png'), pupil=L(f'{side}_pupil.png'), rim=L(f'{side}_rim.png'),
                               aperture=self._poly(man[side]['aperturePoints']),
                               lids={lv: L(f'{side}_lid_{lv:03d}.png') for lv in att.LID_LEVELS},
                               brow=L(f'brow_{side}.png')) for side in ('far', 'near')}
        self.giggle = Image.open(pv.REPO / 'rive-projects/duck/assets/eyes_giggle.png').convert('RGBA')
        self.cache = {}

    @staticmethod
    def _poly(points, k=4):
        """The vector aperture the native rig clips with (aperturePoints), antialiased."""
        m = Image.new('L', (211 * k, 139 * k), 0)
        ImageDraw.Draw(m).polygon([(x * k, y * k) for x, y in points], fill=255)
        return np.asarray(m.resize((211, 139), Image.Resampling.BOX)).astype(np.float32) / 255

    def erase(self, base):
        """Fill the native frame's own eyes from the surrounding head, so a closed eye shows no old pupil."""
        c = Image.new('RGBA', (211, 139), (0, 0, 0, 0))
        for side in ('far', 'near'):
            for k in ('white', 'rim'):
                c.alpha_composite(self.img[side][k])
        m = np.asarray(self.place(c))[..., 3] > 4
        for _ in range(3):
            m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
        return pv.fill(base, m)

    def canvas(self, gx, gy, lid):
        key = (round(gx, 3), round(gy, 3), lid)
        if key in self.cache:
            return self.cache[key]
        c = Image.new('RGBA', (211, 139), (0, 0, 0, 0))
        for side in ('far', 'near'):
            e = self.img[side]
            if lid == 'closed':
                # native: interior hidden, eyes_giggle clipped to this eye's half, 2 HeadVisual px lower
                # giggle (205x110) shares the eyes' image centre; in the eye canvas it sits at
                # (105.5, 69.5 + 2/.82) by its own centre
                ox = 105.5 - self.giggle.width / 2
                oy = 69.5 + 2 / .82 - self.giggle.height / 2
                g = self.giggle.transform(c.size, Image.Transform.AFFINE, (1, 0, -ox, 0, 1, -oy), Image.Resampling.BICUBIC)
                arr = np.asarray(g).copy()
                if side == 'far':
                    arr[:, 106:, 3] = 0
                else:
                    arr[:, :106, 3] = 0
                c.alpha_composite(Image.fromarray(arr, 'RGBA'))
                c.alpha_composite(e['brow'])
                continue
            c.alpha_composite(e['white'])
            x, y = att.envelope(self.man[side]['gazeEnvelope']['radiiPx'], gx, gy)
            clip = Image.new('RGBA', c.size, (0, 0, 0, 0))
            clip.alpha_composite(e['pupil'].transform(c.size, Image.Transform.AFFINE, (1, 0, -x, 0, 1, -y),
                                                      Image.Resampling.BICUBIC))
            if lid:
                clip.alpha_composite(e['lids'][lid])
            arr = np.asarray(clip).astype(np.float32)
            arr[..., 3] *= e['aperture']
            c.alpha_composite(Image.fromarray(arr.astype(np.uint8), 'RGBA'))
            c.alpha_composite(e['rim'])
            c.alpha_composite(e['brow'])
        if len(self.cache) < 400:
            self.cache[key] = c
        return c

    def place(self, c, size=(720, 720)):
        s = EYE_FIT['scale']
        t = (1 / s, 0, -EYE_FIT['x'] / s, 0, 1 / s, -EYE_FIT['y'] / s)
        return c.convert('RGBa').transform(size, Image.Transform.AFFINE, t, Image.Resampling.BICUBIC).convert('RGBA')


def _head_mask():
    """Soft ellipse around the head plus the chin band down to the neck line (frame px).
    Outside it is the uniform background or the body, so the rotation leaves no ghost."""
    yy, xx = np.mgrid[0:720, 0:720].astype(np.float32)
    r = np.hypot((xx - HEAD[0]) / HEAD[2], (yy - HEAD[1]) / HEAD[3])
    ell = np.clip((1.0 - r) * HEAD[3] / 4, 0, 1)
    band = np.clip((CHIN[1] - yy) / 3, 0, 1) * np.clip((CHIN[0] - np.abs(xx - HEAD[0])) / 4, 0, 1)
    return Image.fromarray((np.maximum(ell, band) * 255).astype(np.uint8), 'L')


HEAD = (348.0, 215.0, 150.0, 130.0)  # centre x, y, radius x, y
CHIN = (118.0, 348.0)  # half width, bottom row of the chin band
_MASK = None


def tilt(frame, rad):
    global _MASK
    if abs(rad) < 1e-4:
        return frame
    bg = (29, 29, 29)
    _MASK = _MASK or _head_mask()
    head = frame.rotate(np.degrees(rad), Image.Resampling.BICUBIC, center=PIVOT, fillcolor=bg)
    out = frame.copy()
    out.paste(Image.new('RGB', frame.size, bg), (0, 0), _MASK)
    out.paste(head, (0, 0), _MASK)
    return out


def main(argv):
    cues = json.loads(Path(argv[1]).read_text())['mouthCues']
    audio = Path(argv[2]).resolve()
    out = Path(argv[3])
    line = argv[argv.index('--line') + 1] if '--line' in argv else 'ooh-a-treasure'
    frames = int(argv[argv.index('--frames') + 1]) if '--frames' in argv else 120
    cap = int(argv[argv.index('--cap') + 1]) if '--cap' in argv else pv.WINNER
    curve = compile_line(cues, cap, start=pv.ONSET, overrides=[pv.OOH] if line == 'ooh-a-treasure' else [],
                         clip=(0.0, frames / pv.FPS))
    rows = sample(curve, pv.FPS, frames)
    rend = pv.Renderer()
    eyes = Eyes()
    rend.base = eyes.erase(rend.base)
    tmp = out.parent / (out.stem + '-frames')
    tmp.mkdir(parents=True, exist_ok=True)
    trace = []
    for r in rows:
        a = att.at(r['t'])
        fr = rend.drawing(tuple(r['pick'])).convert('RGBA')
        fr.alpha_composite(eyes.place(eyes.canvas(a['gx'], a['gy'], 'closed' if a['closed'] else a['lid'])))
        fr = tilt(fr.convert('RGB'), a['tilt'])
        cw, ch = 720, 680
        img = Image.new('RGB', (cw + 400, ch + 40), (28, 28, 30))
        img.paste(fr.crop((222, 150, 462, 377)).resize((cw, ch), Image.Resampling.LANCZOS), (0, 40))
        img.paste(fr.resize((400, 400), Image.Resampling.LANCZOS), (cw, 40 + (ch - 400) // 2))
        d = ImageDraw.Draw(img)
        d.text((12, 8), f'Jaw cap {cap} px with gaze, blink and head tilt', fill=(240, 236, 226), font=pv.font(22))
        d.text((cw + 10, 46), f'{line}\nsample {r["i"] + 1}/{frames} at 30/s\njaw {r["pick"][0]} px, round {r["pick"][1]:g}\n'
                              f'gaze ({a["gx"]:+.2f}, {a["gy"]:+.2f})  tilt {a["tilt"]:+.3f} rad\nlid {"closed" if a["closed"] else a["lid"]}\n'
                              'deterministic preview, not native Rive', fill=(170, 166, 158), font=pv.font(15))
        img.save(tmp / f'f{r["i"]:04d}.png')
        trace.append(dict(r, **a))
    pv.encode(tmp, pv.FPS, audio, out)
    out.with_suffix('.json').write_text(json.dumps(dict(line=line, cap=cap, attention=dict(
        viewer=att.VIEWER, gaze=att.GAZE, tilt=att.TILT, blinks=att.BLINKS, steps=att.BLINK_STEPS),
        targets=curve.targets(), samples=trace), indent=0))
    print('wrote', out)


if __name__ == '__main__':
    main(sys.argv)
