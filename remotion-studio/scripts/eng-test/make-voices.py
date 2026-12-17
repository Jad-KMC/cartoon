#!/usr/bin/env python3
"""ENG-TEST stand-in voices + mouth cues. Free: espeak-ng for speech, numpy for the buzz.

Usage: python3 make-voices.py   (writes public/audio/eng_test/*.wav and scripts/eng-test/cues.json)

Mouth cues are Rhubarb-style (A..H, X) derived from the audio itself (energy, zero crossings, spectral
centroid), so the stand-in voices can drive the real lip-sync path without Rhubarb. These are timing
stand-ins for judging acting and mouth timing, not final casting or final lip sync.
"""
import json, subprocess, sys, wave
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / 'public' / 'audio' / 'eng_test'
OUT.mkdir(parents=True, exist_ok=True)
SR = 22050

LINES = {
    # id: (voice args, text)
    'dippa_ooh':      (['-v', 'en-us+f4', '-s', '150', '-p', '88'], 'Ooh!'),
    'dippa_look':     (['-v', 'en-us+f4', '-s', '175', '-p', '88'], 'Dozlo! Dozlo! Look!'),
    'dozlo_what':     (['-v', 'en-us+m3', '-s', '115', '-p', '28'], 'Hmm... what did you find?'),
    'dippa_treasure': (['-v', 'en-us+f4', '-s', '150', '-p', '90'], 'A treasure! For you!'),
    'dozlo_thanks':   (['-v', 'en-us+m3', '-s', '110', '-p', '28'], 'Thank you, Dippa.'),
    'dippa_bee':      (['-v', 'en-us+f4', '-s', '140', '-p', '80', '-a', '70'], "It's the bee. She's having breakfast."),
}

def read(path):
    with wave.open(str(path)) as w:
        raw = w.readframes(w.getnframes())
        return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768, w.getframerate()

def cues_from(x, sr, hop=0.01, win=0.025):
    n, h = int(sr * win), int(sr * hop)
    frames = [x[i:i + n] for i in range(0, max(1, len(x) - n), h)]
    w = np.hanning(n)
    feats = []
    for f in frames:
        f = np.pad(f, (0, n - len(f)))
        e = float(np.sqrt(np.mean(f ** 2)) + 1e-9)
        zc = float(np.mean(np.abs(np.diff(np.sign(f))) > 0))
        s = np.abs(np.fft.rfft(f * w))
        fr = np.fft.rfftfreq(n, 1 / sr)
        cen = float((s * fr).sum() / (s.sum() + 1e-9))
        feats.append((e, zc, cen))
    e = np.array([f[0] for f in feats]); peak = np.percentile(e, 98)
    labels = []
    for (en, zc, cen) in feats:
        r = en / peak
        if r < 0.07: labels.append('X')
        elif zc > 0.28 and cen > 2500: labels.append('B')          # s, sh, f (teeth, narrow)
        elif r < 0.2: labels.append('C')                           # soft: half open
        elif cen < 700: labels.append('F')                         # oo / w: rounded
        elif cen < 1000: labels.append('E')                        # oh
        elif r > 0.6: labels.append('D')                           # ah: wide
        else: labels.append('C')
    # Brief dips between sounds close the mouth (A) so consonants read; leading/trailing silence stays X.
    first = next((i for i, l in enumerate(labels) if l != 'X'), len(labels))
    last = len(labels) - next((i for i, l in enumerate(reversed(labels)) if l != 'X'), len(labels))
    for i in range(first, last):
        if labels[i] == 'X': labels[i] = 'A'
    # Merge runs and drop anything shorter than 50 ms into its neighbour.
    runs = []
    for i, l in enumerate(labels):
        if runs and runs[-1][0] == l: runs[-1][2] = (i + 1) * hop
        else: runs.append([l, i * hop, (i + 1) * hop])
    changed = True
    while changed:
        changed = False
        for i, (l, a, b) in enumerate(runs):
            if b - a < 0.05 and len(runs) > 1 and l not in 'A':
                j = i - 1 if i else i + 1
                runs[j][1] = min(runs[j][1], a); runs[j][2] = max(runs[j][2], b)
                del runs[i]; changed = True; break
        merged = []
        for r in runs:
            if merged and merged[-1][0] == r[0]: merged[-1][2] = r[2]
            else: merged.append(r)
        runs = merged
    dur = len(x) / sr
    out = [{'start': round(a, 2), 'end': round(b, 2), 'value': l} for l, a, b in runs]
    out[0]['start'] = 0.0; out[-1]['end'] = round(dur, 2)
    for p, q in zip(out, out[1:]): q['start'] = p['end']
    return [c for c in out if c['end'] > c['start']], dur

def write(path, x):
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())

def buzz(seconds=1.6):
    t = np.arange(int(SR * seconds)) / SR
    f = 190 + 25 * np.sin(2 * np.pi * 7 * t)                      # wobbling pitch, like wings
    ph = 2 * np.pi * np.cumsum(f) / SR
    saw = sum(np.sin(k * ph) / k for k in range(1, 8))
    am = 0.55 + 0.45 * np.sin(2 * np.pi * 31 * t)                 # fast flutter
    env = np.minimum(1, np.minimum(t / 0.25, (seconds - t) / 0.4)) # fly in, fly out
    return (0.28 * saw * am * env / 2).astype(np.float32)

if __name__ == '__main__':
    result = {}
    for lid, (args, text) in LINES.items():
        wav = OUT / (lid + '.wav')
        subprocess.run(['espeak-ng', *args, '-w', str(wav), text], check=True)
        x, sr = read(wav)
        # Trim trailing silence to 150 ms so line ends are tight.
        idx = np.where(np.abs(x) > 0.01)[0]
        x = x[:min(len(x), idx[-1] + int(sr * 0.15))] if len(idx) else x
        if sr != SR: sys.exit('unexpected sample rate %d' % sr)
        write(wav, x)
        cues, dur = cues_from(x, sr)
        result[lid] = {'text': text, 'durationSec': round(dur, 2), 'mouthCues': cues}
        print(lid, round(dur, 2), 's', len(cues), 'cues')
    b = buzz(); write(OUT / 'buzz.wav', b)
    result['buzz'] = {'durationSec': round(len(b) / SR, 2)}
    (HERE / 'cues.json').write_text(json.dumps(result, indent=1) + '\n')
