"""Opt-in native speech diagnostic for Dippa: 30 real Rive samples/s, 120 samples, 30 fps encode.

Leaves the 12 Hz probes, body and handoff fixtures alone (Rig.capture and compose.movie
default to 12). Disposable projects only; the production rig is never edited.

  original  approved four drawings, studio cue table (remotion-studio/src/lib/rhubarb.ts)
  cap28     jaw family, curve capped at 28 px (rounded vowels 18 px)
  cap34     same, capped at 34 px (rounded 22 px). Pass --caps 16,22 for the first round.

For the capped variants the BeakSolo slots are emptied and one SpeechBill node (placement.json,
rotation 0) holds only the unique (jaw, round) drawings the clip uses, in the stable
order of speech-mapping-<variant>.json. One speechPoseNN opacity per drawing; exactly one
is 1 at each sample. The cache key covers sample rate, mapping, art hash, overrides and
curve version, so a changed input never reuses old frames.

    python3 tools/native/speech_render.py [cues.json] [voice.wav] [--caps 28,34]
    Todd's pick (Dec 16): --winner --winner-cap 36 --curve speech-curve-2
(defaults: build/native/bench/out/duck.json and build/native/bench/public/duck.wav)
"""
import hashlib
import json
import sys
import time
import xml.etree.ElementTree as E
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'speech'))
from probe import Rig, root, add, STUDIO, cue_at  # noqa: E402
from compose import movie, bench, out  # noqa: E402
from curve import compile_line, sample, CURVE_VERSION  # noqa: E402
import jaw  # noqa: E402
import preview  # noqa: E402
import attention as att  # noqa: E402

FPS, FRAMES, ONSET = 30, 120, 1.0
CURVE = CURVE_VERSION  # --curve speech-curve-2 for Todd's Dec 16 pick (36 px)
HOLD_REST = False  # --hold-rest keeps ramps out of silence
WARMUP = 6
LEGACY_SLOTS = preview.LEGACY


def overrides_for(line):
    return [preview.OOH] if line == 'ooh-a-treasure' else []


def picks_for(name, cap, cues, line='ooh-a-treasure'):
    if cap is None:
        rows = [dict(i=i, t=i / FPS, cue=cue_at(cues, i / FPS - ONSET)) for i in range(FRAMES)]
        for r in rows:
            r['beakPhoneme'] = STUDIO['duck'][r['cue']]
        return rows, None
    curve = compile_line(cues, cap, start=ONSET, overrides=overrides_for(line), clip=(0.0, FRAMES / FPS),
                         version=CURVE, hold_rest=HOLD_REST)
    rows = sample(curve, FPS, FRAMES)
    return rows, curve


def cache_key(name, cap, rows, line='ooh-a-treasure'):
    blob = json.dumps(dict(variant=name, warmup=WARMUP, cap=cap, fps=FPS, frames=FRAMES, onset=ONSET, curve=CURVE,
                           art=jaw.art_hash(), overrides=overrides_for(line), mapping=rows, line=line,
                           studio=STUDIO['duck']), sort_keys=True)
    return hashlib.sha256(blob.encode()).hexdigest()[:12]


def attention_data(t):
    """Gaze, blink and tilt for one sample, in the attention probe's controls (open expression)."""
    a = att.at(t)
    man = json.loads((Path('art/eye_kit/duck') / 'manifest.json').read_text())['expressions']['open']['eyes']
    d = dict(emotionState=0, headTiltRad=a['tilt'], billShift=0)
    for side in ('far', 'near'):
        x, y = att.envelope(man[side]['gazeEnvelope']['radiiPx'], a['gx'], a['gy'])
        d.update({side + 'PupilX': x, side + 'PupilY': y, side + 'Shift': 0, side + 'Scale': 1})
        for level in att.LID_LEVELS:
            d[side + 'Lid' + str(level)] = int(not a['closed'] and a['lid'] == level)
        d[side + 'Closed'] = int(a['closed'])
        d[side + 'Visible'] = 1 - d[side + 'Closed']
    return d


def run_variant(name, cap, cues, wav, fam, timings, line='ooh-a-treasure', attend=False):
    rows, curve = picks_for(name, cap, cues, line)
    used = sorted({tuple(r['pick']) for r in rows}, key=lambda p: (p[1], p[0])) if curve else []
    keyhash = cache_key(name + ('+attention' if attend else ''), cap, rows, line)
    folder = root / f'duck-speech-{name}-{keyhash}'
    if (folder / f'f{FRAMES - 1:03}.png').exists() and (folder / 'cache-key.txt').exists():
        # checked before Rig(), which re-extracts the pinned project over the folder
        timings[name] = dict(cached=True, key=keyhash)
        return type('Cached', (), {'path': folder})(), rows, used, keyhash
    rig = Rig('duck', f'speech-{name}-{keyhash}')
    t0 = time.time()
    if attend:
        rig.head()  # layered eyes, HeadAim tilt and billShift, as in the attention probe
    if curve is None:
        frames = [dict(locomotionState=0, beakPhoneme=r['beakPhoneme']) for r in rows]
    else:
        placement = json.loads((jaw.KIT / 'placement.json').read_text())['headVisual']
        solo = rig.get(340)
        for n in range(341, 348):  # empty the approved four-drawing slots for this route only
            for child in list(rig.get(n)):
                rig.get(n).remove(child)
        parent = next(p for p in rig.tree.iter() if solo in list(p))
        node = E.Element('Node', {'id': rig.uid(), 'name': 'SpeechBill', 'x': str(placement['x']),
                                  'y': str(placement['y']), 'scaleX': str(placement['scale']),
                                  'scaleY': str(placement['scale']), 'rotation': '0'})
        parent.insert(list(parent).index(solo) + 1, node)
        art = rig.path / 'speech'
        art.mkdir(exist_ok=True)
        for k, p in enumerate(used):
            src = art / f'{jaw.key(*p)}.png'
            jaw.to_png(fam.draw(*p), src)
            img = rig.image(node, src)
            rig.bind(img, 18, f'speechPose{k:02d}', 1 if p == (0, 0.0) else 0)
        index = {p: k for k, p in enumerate(used)}
        frames = []
        for r in rows:
            k = index[tuple(r['pick'])]
            d = dict(locomotionState=0, beakPhoneme=STUDIO['duck']['X'])
            if attend:
                d.update(attention_data(r['t']))
            d.update({f'speechPose{j:02d}': int(j == k) for j in range(len(used))})
            frames.append(d)
    rig.save()
    t1 = time.time()
    rig.capture(frames, fps=FPS, warmup=WARMUP)
    t2 = time.time()
    (rig.path / 'cache-key.txt').write_text(keyhash + '\n')
    pngs = list(rig.path.glob('f*.png'))
    timings[name] = dict(key=keyhash, build_s=round(t1 - t0, 2), capture_s=round(t2 - t1, 2),
                         samples=len(pngs), bytes=sum(p.stat().st_size for p in pngs), drawings=len(used))
    return rig, rows, used, keyhash


def main(argv):
    global FRAMES, CURVE, HOLD_REST
    HOLD_REST = '--hold-rest' in argv
    opt = lambda k, d: argv[argv.index(k) + 1] if k in argv else d
    caps = tuple(int(c) for c in opt('--caps', ','.join(map(str, preview.CAPS))).split(','))
    FRAMES = int(opt('--frames', FRAMES))
    line = opt('--line', 'ooh-a-treasure')
    winner = '--winner' in argv
    CURVE = opt('--curve', CURVE_VERSION)
    wcap = int(opt('--winner-cap', preview.WINNER))
    pos = [a for i, a in enumerate(argv[1:], 1) if not a.startswith('--') and argv[i - 1] not in ('--caps', '--frames', '--line', '--curve', '--winner-cap')]
    cues_path = Path(pos[0]) if pos else bench / 'out/duck.json'
    wav = Path(pos[1]) if len(pos) > 1 else bench / 'public/duck.wav'
    vs = [('winner', f'Jaw cap {wcap} px ({CURVE}) + gaze, blink, tilt', wcap)] if winner else preview.variants(caps)
    cues = json.loads(cues_path.read_text())['mouthCues']
    dest = out / 'speech'
    dest.mkdir(parents=True, exist_ok=True)
    fam = jaw.Family()
    timings = {}
    results = {}
    for name, _, cap in vs:
        rig, rows, used, keyhash = run_variant(name, cap, cues, wav, fam, timings, line, attend=winner)
        results[name] = rig
        tag = f'{line}-{name}'
        (dest / f'speech-mapping-{tag}.json').write_text(json.dumps(dict(
            line=line, variant=name, cap=cap, cacheKey=keyhash, sampleRate=FPS, curveVersion=CURVE,
            holdRest=HOLD_REST, artHash=jaw.art_hash(), overrides=overrides_for(line) if cap else [],
            attention=dict(gaze=att.GAZE, tilt=att.TILT, blinks=att.BLINKS) if winner else None,
            index={jaw.key(*p): k for k, p in enumerate(used)},
            samples=[dict(r, pick=list(r['pick'])) if 'pick' in r else r for r in rows]), indent=0))
        movie(rig.path, f'speech/native-{tag}.mp4', wav, fps=FPS)
    if winner:
        (dest / f'native-timings-{line}-winner.json').write_text(json.dumps(timings, indent=1))
        print(json.dumps(timings, indent=1))
        return
    # side by side, same framing as the deterministic preview
    side = root / f'speech-compare-{line}'
    side.mkdir(exist_ok=True)
    labels = [lab for _, lab, _ in vs]
    t0 = time.time()
    for i in range(FRAMES):
        frames = [preview.Image.open(results[n].path / f'f{i:03}.png').convert('RGB') for n, _, _ in vs]
        preview.panel_frame(frames, labels, f'native Rive 1.14.1 · sample {i + 1}/{FRAMES} at {FPS}/s').save(
            side / f'f{i:03}.png')
    movie(side, f'speech/native-compare-{line}.mp4', wav, fps=FPS)
    timings['compare_s'] = round(time.time() - t0, 2)
    try:
        import resource
        timings['max_rss_mb'] = round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / (1 << 20 if sys.platform == 'darwin' else 1 << 10), 1)
    except ImportError:
        pass
    (dest / f'native-timings-{line}.json').write_text(json.dumps(timings, indent=1))
    print(json.dumps(timings, indent=1))


if __name__ == '__main__':
    main(sys.argv)
