"""Deterministic speech preview (NOT native Rive evidence).

Composites the bill drawings onto the native Dippa rest frame from PR 16
(docs/native/bill-rest.png, bill located there by a least-squares fit) and renders
original vs two jaw caps (default 28 and 34 px; the first round was 16 and 22) with identical audio and framing, at normal and half speed.

    python3 -I tools/speech/preview.py CUES.json AUDIO.wav OUT_DIR [--line NAME] [--caps 28,34] [--frames 120]

Writes OUT_DIR/{compare.mp4, compare-half.mp4, face-sheet.png, trace-<variant>.json,
mapping.json, timings.json}. Audio starts at 1 s, 30 samples/s, 120 samples.
"""
import json
import subprocess
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cues as cuelib  # noqa: E402
from curve import compile_line, sample, round_cap_for, CURVE_VERSION  # noqa: E402
from jaw import Family, key, art_hash  # noqa: E402

REPO = cuelib.REPO
NATIVE_REST = REPO / 'docs/native/bill-rest.png'
# bill canvas px -> native 720 frame px, fitted to the approved rest bill in bill-rest.png
# (mean abs RGB error 1.35/255 over opaque bill pixels)
FIT = dict(scale=0.755, x=267.0, y=251.5)
FPS, FRAMES, ONSET = 30, 120, 1.0
LEGACY = ('part', 'rest', 'open', 'round', 'part', 'rest', 'round')  # tools/native/bill.py slots
OOH = dict(start=0.03, end=0.17, jaw=0.75, round=1.0, note='Ooh (Rhubarb D, held rounded vowel)')
CAPS = (28, 34)  # Todd, Dec 15: 16 and 22 px were too small, the original 50 px too big
WINNER = 34      # Todd, Dec 16: 34 px picked


def variants(caps=CAPS):
    return [('original', 'Original (4 drawings)', None)] + [(f'cap{c}', f'Jaw cap {c} px', c) for c in caps]


VARIANTS = variants()
FACE = (232, 195, 412, 365)   # crop of the 720 frame around the bill and eyes
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'


def font(size):
    try:
        return ImageFont.truetype(FONT, size)
    except OSError:
        return ImageFont.load_default()


def place(bill, size=(720, 720)):
    s = FIT['scale']
    t = (1 / s, 0, -FIT['x'] / s, 0, 1 / s, -FIT['y'] / s)
    return bill.convert('RGBa').transform(size, Image.Transform.AFFINE, t, Image.Resampling.BICUBIC).convert('RGBA')


def fill(img, m):
    """Diffusion-fill the pixels in mask m from their surroundings."""
    frame = np.asarray(img).astype(np.float32).copy()
    ys, xs = np.nonzero(m)
    y0, y1, x0, x1 = ys.min() - 2, ys.max() + 3, xs.min() - 2, xs.max() + 3
    win = frame[y0:y1, x0:x1].copy()
    mm = m[y0:y1, x0:x1]
    win[mm] = win[~mm].mean(0)
    for _ in range(400):
        avg = (np.roll(win, 1, 0) + np.roll(win, -1, 0) + np.roll(win, 1, 1) + np.roll(win, -1, 1)) / 4
        win[mm] = avg[mm]
    frame[y0:y1, x0:x1] = win
    return Image.fromarray(np.clip(frame, 0, 255).astype(np.uint8), img.mode)


def billless_frame():
    """Native rest frame with the old bill filled in from the surrounding head, so any drawing can sit on it."""
    frame = np.asarray(Image.open(NATIVE_REST).convert('RGBA')).astype(np.float32)
    rest = Image.open(REPO / 'art/bill/dippa/dippa_bill_rest.png')
    a = np.asarray(place(rest))[..., 3] > 4
    m = a.copy()
    for _ in range(3):
        m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
    ys, xs = np.nonzero(m)
    y0, y1, x0, x1 = ys.min() - 2, ys.max() + 3, xs.min() - 2, xs.max() + 3
    win = frame[y0:y1, x0:x1].copy()
    mm = m[y0:y1, x0:x1]
    win[mm] = win[~mm].mean(0)
    for _ in range(400):  # diffusion fill from the boundary
        avg = (np.roll(win, 1, 0) + np.roll(win, -1, 0) + np.roll(win, 1, 1) + np.roll(win, -1, 1)) / 4
        win[mm] = avg[mm]
    frame[y0:y1, x0:x1] = win
    return Image.fromarray(np.clip(frame, 0, 255).astype(np.uint8), 'RGBA')


class Renderer:
    def __init__(self):
        self.base = billless_frame()
        self.fam = Family()
        self.cache = {}

    def drawing(self, pick):
        if pick not in self.cache:
            if isinstance(pick, str):
                img = Image.open(REPO / f'art/bill/dippa/dippa_bill_{pick}.png').convert('RGBA')
            else:
                arr = self.fam.draw(*pick)
                img = Image.fromarray(np.clip(np.rint(arr), 0, 255).astype(np.uint8), 'RGBA')
            frame = self.base.copy()
            frame.alpha_composite(place(img))
            self.cache[pick] = frame.convert('RGB')
        return self.cache[pick]


def tracks(cues, overrides, variants=VARIANTS):
    out = {}
    table = cuelib.STUDIO['duck']
    for name, _, cap in variants:
        if cap is None:
            rows = []
            for i in range(FRAMES):
                t = i / FPS
                c = cuelib.cue_at(cues, t - ONSET)
                rows.append(dict(i=i, t=round(t, 6), cue=c, slot=table[c], pick=LEGACY[table[c]]))
            out[name] = dict(rows=rows, targets=None)
        else:
            curve = compile_line(cues, cap, start=ONSET, overrides=overrides, clip=(0.0, FRAMES / FPS))
            rows = sample(curve, FPS, FRAMES)
            for r in rows:
                r['cue'] = cuelib.cue_at(cues, r['t'] - ONSET)
                r['pick'] = tuple(r['pick'])
            out[name] = dict(rows=rows, targets=curve.targets(), settings=curve.settings)
    return out


def panel_frame(frames, labels, sub):
    """frames: full 720x720 RGB frames, one per variant, same framing."""
    cw, ch = 540, 510  # face crop, 3x
    nw = 300           # normal shot width
    W = cw * len(frames)
    H = 40 + ch + nw + 36
    img = Image.new('RGB', (W, H), (28, 28, 30))
    d = ImageDraw.Draw(img)
    for k, (fr, label) in enumerate(zip(frames, labels)):
        img.paste(fr.crop(FACE).resize((cw, ch), Image.Resampling.LANCZOS), (k * cw, 40))
        img.paste(fr.resize((nw, nw), Image.Resampling.LANCZOS), (k * cw + (cw - nw) // 2, 40 + ch))
        d.text((k * cw + 12, 8), label, fill=(240, 236, 226), font=font(22))
    d.text((12, H - 28), sub, fill=(170, 166, 158), font=font(16))
    return img


def encode(folder, fps, audio, out, tempo=1.0):
    args = ['ffmpeg', '-loglevel', 'error', '-y', '-framerate', str(fps), '-i', str(folder / 'f%04d.png')]
    if audio:
        af = 'apad' if tempo == 1 else f'atempo={tempo},apad'
        args += ['-itsoffset', str(ONSET / tempo), '-i', str(audio), '-c:a', 'aac', '-af', af, '-shortest']
    args += ['-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', str(fps), '-movflags', '+faststart', str(out)]
    subprocess.run(args, check=True)


def main(argv):
    cues = json.loads(Path(argv[1]).read_text())['mouthCues']
    audio = Path(argv[2]).resolve()
    out = Path(argv[3])
    line = argv[argv.index('--line') + 1] if '--line' in argv else 'ooh-a-treasure'
    overrides = [OOH] if line == 'ooh-a-treasure' else []
    caps = tuple(int(c) for c in argv[argv.index('--caps') + 1].split(',')) if '--caps' in argv else CAPS
    global FRAMES
    FRAMES = int(argv[argv.index('--frames') + 1]) if '--frames' in argv else FRAMES
    vs = variants(caps)
    out.mkdir(parents=True, exist_ok=True)
    timings = {}
    t0 = time.time()
    rend = Renderer()
    timings['setup_s'] = round(time.time() - t0, 2)
    tr = tracks(cues, overrides, vs)
    used = sorted({r['pick'] for v in tr.values() if v['targets'] is not None for r in v['rows']},
                  key=lambda p: (p[1], p[0]))
    mapping = {key(*p): i for i, p in enumerate(used)}
    (out / 'mapping.json').write_text(json.dumps(dict(
        note='Unique (jaw px, round) drawings used by the capped tracks, stable order (round, jaw).',
        curveVersion=CURVE_VERSION, artHash=art_hash(), sampleRate=FPS, overrides=overrides,
        index=mapping), indent=1))
    for name, v in tr.items():
        rows = [dict(r, pick=list(r['pick']) if isinstance(r['pick'], tuple) else r['pick']) for r in v['rows']]
        (out / f'trace-{name}.json').write_text(json.dumps(dict(line=line, variant=name, sampleRate=FPS,
                                                               onset=ONSET, targets=v['targets'],
                                                               settings=v.get('settings'), samples=rows), indent=0))
    labels = [lab for _, lab, _ in vs]
    frames = out / 'frames'
    frames.mkdir(exist_ok=True)
    t1 = time.time()
    for i in range(FRAMES):
        picks = [tr[name]['rows'][i]['pick'] for name, _, _ in vs]
        sub = (f'{line}  ·  sample {i + 1}/{FRAMES} at {FPS}/s  ·  t={i / FPS:.3f}s  ·  cue {tr[vs[1][0]]["rows"][i]["cue"]}'
               f'  ·  deterministic preview, not native Rive')
        panel_frame([rend.drawing(p) for p in picks], labels, sub).save(frames / f'f{i:04d}.png')
    timings['frames_s'] = round(time.time() - t1, 2)
    t2 = time.time()
    encode(frames, FPS, audio, out / 'compare.mp4')
    # half speed: the same 120 samples, each held for two frames, audio slowed with pitch kept
    half = out / 'frames-half'
    half.mkdir(exist_ok=True)
    for i in range(FRAMES * 2):
        src = frames / f'f{i // 2:04d}.png'
        dst = half / f'f{i:04d}.png'
        if dst.exists() or dst.is_symlink():
            dst.unlink()
        dst.symlink_to(src.resolve())
    encode(half, FPS, audio, out / 'compare-half.mp4', tempo=0.5)
    timings['encode_s'] = round(time.time() - t2, 2)
    timings['unique_drawings'] = len(rend.cache)
    timings['bytes'] = {p.name: p.stat().st_size for p in out.glob('*.mp4')}
    (out / 'timings.json').write_text(json.dumps(timings, indent=1))
    print(json.dumps(timings))


def face_sheet(out_png, drops=(0, 6, 12, 18, 22, 28, 34), rounds=(0.0, 0.5, 1.0)):
    rend = Renderer()
    cw, ch = 300, 283
    img = Image.new('RGB', (80 + cw * len(drops), 40 + (ch + 6) * (len(rounds) + 1)), (255, 255, 255))
    d = ImageDraw.Draw(img)
    for c, j in enumerate(drops):
        d.text((80 + c * cw + 8, 10), f'jaw {j} px', fill=(30, 30, 30), font=font(18))
    for r, rnd in enumerate(rounds):
        d.text((6, 40 + r * (ch + 6) + ch // 2), f'round {rnd:g}', fill=(30, 30, 30), font=font(15))
        for c, j in enumerate(drops):
            if rnd > 0 and j > round_cap_for(max(CAPS)):
                continue  # rounded vowels stop at the round cap
            img.paste(rend.drawing((j, rnd)).crop(FACE).resize((cw, ch), Image.Resampling.LANCZOS),
                      (80 + c * cw, 40 + r * (ch + 6)))
    y = 40 + len(rounds) * (ch + 6)
    d.text((6, y + ch // 2), 'original', fill=(30, 30, 30), font=font(15))
    for c, p in enumerate(['rest', 'part', 'open', 'round']):
        img.paste(rend.drawing(p).crop(FACE).resize((cw, ch), Image.Resampling.LANCZOS), (80 + c * cw, y))
        d.text((80 + c * cw + 8, y + 6), p, fill=(255, 255, 255), font=font(16))
    img.save(out_png)


if __name__ == '__main__':
    if sys.argv[1] == '--sheet':
        face_sheet(sys.argv[2])
    else:
        main(sys.argv)
