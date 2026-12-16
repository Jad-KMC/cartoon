"""Staged jaw-opening comparison for Dippa (deterministic preview, NOT native Rive).

Same line, audio and framing in every panel:
  1. what Todd reviewed: 34 px cap, speech-curve-1 (open sounds peaked near half the cap)
  2-4. speech-curve-2 (open "ah" sounds reach the cap) at 34, 36 and 38 px.
38 px is where the jaw's lowest edge reaches the chin line; past ~40 px it crosses onto
the neck (the rejected 50 px look), so the stages stop there.

    python3 -I tools/speech/stages.py CUES.json AUDIO.wav OUT_DIR [--line NAME]

CUES.json may carry a "sound" per cue (tools/speech/phonemes.py); AUDIO.wav.ph.json words are shown.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import preview as pv  # noqa: E402
from curve import compile_line, sample, FRACTION, FRACTION_V2, round_cap_for  # noqa: E402

PICK = (36, 'speech-curve-2')  # Todd, Dec 16: "36 px is great"
STAGES = [('before', 'Before: 34 px, old table', 34, 'speech-curve-1'),
          ('v2-34', '34 px, new table', 34, 'speech-curve-2'),
          ('v2-36', '36 px, new table', 36, 'speech-curve-2'),
          ('v2-38', '38 px, new table', 38, 'speech-curve-2')]
SHAPES = 'XABGHFECD'
SHAPE_NAME = {'X': 'rest', 'A': 'M B P (closed)', 'B': 'most consonants, "ee"', 'G': 'F V',
              'H': 'L', 'F': '"oo", W', 'E': '"aw", "er", look', 'C': '"eh", "a", "uh"', 'D': '"ah" (wide)'}
CW, CH = 480, 453   # face crop 2.67x


def at(cues, t):
    for c in cues:
        if c['start'] <= t < c['end']:
            return c
    return None


def word_at(words, t):
    w = None
    for ms, txt in words:
        if ms / 1000 <= t + 1e-9:
            w = txt
    return w or ''


def main(argv):
    cues = json.loads(Path(argv[1]).read_text())['mouthCues']
    audio = Path(argv[2]).resolve()
    out = Path(argv[3])
    line = argv[argv.index('--line') + 1] if '--line' in argv else Path(argv[1]).stem
    ph = Path(str(audio) + '.ph.json')
    words = json.loads(ph.read_text())['words'] if ph.exists() else []
    end = max(c['end'] for c in cues)
    frames = int((pv.ONSET + end + 0.6) * pv.FPS)
    out.mkdir(parents=True, exist_ok=True)
    rend = pv.Renderer()
    tracks = {}
    for name, _, cap, ver in STAGES:
        curve = compile_line(cues, cap, start=pv.ONSET, clip=(0.0, frames / pv.FPS), version=ver)
        tracks[name] = dict(rows=sample(curve, pv.FPS, frames), targets=curve.targets(), settings=curve.settings)
        (out / f'trace-{name}.json').write_text(json.dumps(dict(line=line, cap=cap, version=ver, **tracks[name]), indent=0))
    crops = {}

    def crop(p):
        if p not in crops:
            crops[p] = rend.drawing(p).crop(pv.FACE).resize((CW, CH), Image.Resampling.LANCZOS)
        return crops[p]

    fd = out / 'frames'
    fd.mkdir(exist_ok=True)
    W, H = CW * len(STAGES), 44 + CH + 111
    peaks = {n: 0 for n in tracks}
    for i in range(frames):
        t = i / pv.FPS
        img = Image.new('RGB', (W, H), (28, 28, 30))
        d = ImageDraw.Draw(img)
        for k, (name, label, cap, _) in enumerate(STAGES):
            pick = tuple(tracks[name]['rows'][i]['pick'])
            peaks[name] = max(peaks[name], pick[0])
            img.paste(crop(pick), (k * CW, 44))
            d.text((k * CW + 12, 10), label, fill=(240, 236, 226), font=pv.font(21))
            d.text((k * CW + 12, 44 + CH + 6), f'jaw {pick[0]:2d} px' + (f'  round {pick[1]:g}' if pick[1] else ''),
                   fill=(200, 196, 186), font=pv.font(18))
        c = at(cues, t - pv.ONSET)
        cue = c['value'] if c else 'X'
        snd = c.get('sound', '') if c else ''
        d.text((12, 44 + CH + 40), f'"{word_at(words, t - pv.ONSET)}"   sound {snd or "-"}   shape {cue}: {SHAPE_NAME[cue]}',
               fill=(240, 236, 226), font=pv.font(24))
        d.text((12, H - 26), f'{line} · {t:5.2f}s · stand-in espeak voice · deterministic preview, not native Rive',
               fill=(150, 146, 138), font=pv.font(15))
        img.save(fd / f'f{i:04d}.png')
    pv.encode(fd, pv.FPS, audio, out / 'stages.mp4')
    half = out / 'frames-half'
    half.mkdir(exist_ok=True)
    for i in range(frames * 2):
        dst = half / f'f{i:04d}.png'
        if dst.exists() or dst.is_symlink():
            dst.unlink()
        dst.symlink_to((fd / f'f{i // 2:04d}.png').resolve())
    pv.encode(half, pv.FPS, audio, out / 'stages-half.mp4', tempo=0.5)
    sheet(rend, out / 'shape-sheet.png')
    (out / 'summary.json').write_text(json.dumps(dict(line=line, frames=frames, peakJawPx=peaks,
                                                      uniqueDrawings=len(crops)), indent=1))
    print(json.dumps(peaks))


def sheet(rend, path):
    """One row per mouth shape, one column per stage: the drawing each shape aims for."""
    cw, ch = 240, 226
    img = Image.new('RGB', (300 + cw * len(STAGES), 40 + ch * len(SHAPES)), (255, 255, 255))
    d = ImageDraw.Draw(img)
    for k, (_, label, cap, ver) in enumerate(STAGES):
        d.text((300 + k * cw + 6, 10), label, fill=(30, 30, 30), font=pv.font(15))
    for r, s in enumerate(SHAPES):
        y = 40 + r * ch
        d.text((8, y + ch // 2 - 20), f'{s}: {SHAPE_NAME[s]}', fill=(30, 30, 30), font=pv.font(17))
        for k, (_, _, cap, ver) in enumerate(STAGES):
            frac = (FRACTION if ver == 'speech-curve-1' else FRACTION_V2)[s]
            rnd = {'E': 0.5, 'F': 1.0}.get(s, 0.0)
            j = round(frac * cap)
            if rnd:
                j = min(j, round_cap_for(cap))
            img.paste(rend.drawing((j, rnd)).crop(pv.FACE).resize((cw, ch), Image.Resampling.LANCZOS), (300 + k * cw, y))
            d.rectangle((300 + k * cw, y, 300 + k * cw + 120, y + 24), fill=(28, 28, 30))
            d.text((300 + k * cw + 6, y + 4), f'{j} px' + (' tongue' if j >= 28 and not rnd else ''),
                   fill=(255, 255, 255), font=pv.font(15))
    img.save(path)


if __name__ == '__main__':
    main(sys.argv)
