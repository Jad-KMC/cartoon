"""Native QA driver for Dippa's production attention (section 2).

Run from the repository root on Apple Silicon with Rive 1.14.1, Pillow and
imageio-ffmpeg. Reads, never edits, rive-projects/duck. Copies the production
project into build/dippa-attention for warm and separate cold captures, then
writes the three 30 fps review clips, sheet.png and JSON evidence under
docs/native/dippa-attention/.
"""
import json
import math
import shutil
import subprocess
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
from probe import envelope  # noqa: E402  (the approved per-eye gaze envelope)

FPS = 30
WARMUP = 6
VIEWER = (0.35, 0.0)
REST_YAW = -1.0
REST_PHONEME = 7
PROD = ROOT / 'rive-projects/duck'
KIT = ROOT / 'art/eye_kit/duck'
MAPPING = ROOT / 'docs/native/speech/speech-mapping-dippa-range-say-rest-winner.json'
SPEECH_MP4 = ROOT / 'docs/native/speech/production-dippa-samantha.mp4'
BUILD = ROOT / 'build/dippa-attention'
OUT = ROOT / 'docs/native/dippa-attention'

# Production beakPhoneme slots: 7..43 = round 0 jaw 0..36,
# 44..67 = round 0.5 jaw 0..23, 68..91 = round 1.0 jaw 0..23.
ROUND_BINS = {0.0: (0, 36), 0.5: (37, 23), 1.0: (61, 23)}
EMOTION_EXPR = {0: 'open', 2: 'worried', 3: 'sleepy'}
# Approved speech attention blink profile in 5% steps (tools/speech/attention.py).
BLINK_STEPS = [35, 75, 'closed', 'closed', 75, 35, 10]


def smooth(u):
    u = min(1.0, max(0.0, u))
    return u * u * (3.0 - 2.0 * u)


BLINK_LIDS = ([round(20 * smooth(k / 5)) for k in range(1, 6)] + [20, 20]
              + [round(20 * (1 - smooth(k / 5))) for k in range(1, 6)])
TURN_START, TURN_TOP, TURN_DOWN, TURN_END = 288, 330, 366, 408

KEYS = (
    'locomotionState', 'outfitId', 'emotionState', 'headTilt', 'headYaw', 'beakPhoneme',
    'farPupilX', 'farPupilY', 'nearPupilX', 'nearPupilY', 'lidL', 'lidR', 'browL', 'browR',
    'browDrop',
)
REQUIRED_CONTROLS = {
    'emotionState', 'headYaw', 'beakPhoneme', 'farPupilX', 'farPupilY',
    'nearPupilX', 'nearPupilY', 'lidL', 'lidR', 'browL', 'browR', 'browDrop',
}

SHEET_ENTRIES = [
    ('gaze viewer (+0.35, 0)', 'gaze', 'gaze_viewer'),
    ('gaze -1, -1', 'gaze', 'gaze_up_left'),
    ('gaze +1, -1', 'gaze', 'gaze_up_right'),
    ('gaze -1, +1', 'gaze', 'gaze_down_left'),
    ('gaze +1, +1', 'gaze', 'gaze_down_right'),
    ('gaze turn front', 'gaze', 'gaze_talk_turn_front'),
    ('blink rest open', 'blink', 'blink_rest_open'),
    ('blink rest closed', 'blink', 'blink_rest_closed'),
    ('blink viewer open', 'blink', 'blink_viewer_open'),
    ('blink viewer closed', 'blink', 'blink_viewer_closed'),
    ('blink extreme open', 'blink', 'blink_extreme_open'),
    ('blink extreme closed', 'blink', 'blink_extreme_closed'),
    ('blink worried open', 'blink', 'blink_worried_open'),
    ('blink worried closed', 'blink', 'blink_worried_closed'),
    ('brows rest up', 'brows', 'brows_rest_up'),
    ('brows rest down', 'brows', 'brows_rest_down'),
    ('brows rest curious', 'brows', 'brows_rest_curious'),
    ('brows turned up', 'brows', 'brows_turned_up'),
    ('brows turned down', 'brows', 'brows_turned_down'),
    ('brows turned curious', 'brows', 'brows_turned_curious'),
]


def load_mapping():
    data = json.loads(MAPPING.read_text())
    assert data['line'] == 'dippa-range-say-rest' and data['variant'] == 'winner'
    assert data['cap'] == 36 and data['sampleRate'] == FPS and data['curveVersion'] == 'speech-curve-2'
    assert data['holdRest'] is True and len(data['samples']) == 420
    for i, row in enumerate(data['samples']):
        assert row['i'] == i and abs(row['t'] - round(i / FPS, 6)) < 1e-9
    return data


def load_manifest():
    return json.loads((KIT / 'manifest.json').read_text())


def production_phoneme(row, index):
    jaw, rnd = row['pick']
    rnd = float(rnd)
    assert isinstance(jaw, int) and 0 <= jaw <= 36
    nearest = min(ROUND_BINS, key=lambda b: abs(b - float(row['round'])))
    assert abs(nearest - rnd) < 1e-9, row       # pick uses the 0 / 0.5 / 1 round bins
    assert jaw == int(round(float(row['jaw']))), row
    offset, limit = ROUND_BINS[rnd]
    assert 0 <= jaw <= limit, row
    key = f'jaw{jaw:02d}_r{int(round(rnd * 100)):03d}'
    assert key in index, key                    # mapping index key agrees with pick
    state = REST_PHONEME + offset + jaw
    assert 7 <= state <= 91
    return state


def make_frame(manifest, gaze, emotion=0, yaw=REST_YAW, phoneme=REST_PHONEME,
               lid=0, browL=0.0, browR=0.0, tilt=0.0, browDrop=16.0):
    gx, gy = map(float, gaze)
    assert emotion in EMOTION_EXPR, emotion
    assert -1.0 <= gx <= 1.0 and -1.0 <= gy <= 1.0
    assert -1.0 <= yaw <= 1.0, yaw
    assert 7 <= phoneme <= 91, phoneme
    assert isinstance(lid, int) and 0 <= lid <= 20, lid
    assert -1.0 <= browL <= 1.0 and -1.0 <= browR <= 1.0
    assert isinstance(browDrop, (int, float)) and not isinstance(browDrop, bool)
    assert 0 <= browDrop <= 16, browDrop
    expr = manifest['expressions'][EMOTION_EXPR[emotion]]['eyes']
    frame = {
        'locomotionState': 0,
        'outfitId': 0,
        'emotionState': int(emotion),
        'headTilt': float(tilt),
        'headYaw': float(yaw),
        'beakPhoneme': int(phoneme),
        'lidL': int(lid),
        'lidR': int(lid),
        'browL': float(browL),
        'browR': float(browR),
        'browDrop': float(browDrop),
    }
    for side in ('far', 'near'):
        x, y = envelope(expr[side]['gazeEnvelope']['radiiPx'], gx, gy)
        # The sleepy kit envelope includes area concealed by the painted lid.
        # Limit upward displacement along the same ray, preserving easing.
        if emotion == 3 and y < 0:
            scale = min(1.0, 8 * min(1.0, math.hypot(gx, gy)) / -y)
            x, y = x * scale, y * scale
        frame[side + 'PupilX'] = float(x)
        frame[side + 'PupilY'] = float(y)
    assert set(frame) == set(KEYS)
    return frame


def talk_lid(attention, t):
    pct = 0
    for b in attention['blinks']:
        k = int(math.floor((t - b) * FPS + 1e-6))
        if 0 <= k < len(BLINK_STEPS):
            step = BLINK_STEPS[k]
            pct = 100 if step == 'closed' else int(step)
    return int(round(pct / 5))


def talk_yaw(i):
    if i <= TURN_START:
        return REST_YAW
    if i <= TURN_TOP:
        return REST_YAW + (0.0 - REST_YAW) * smooth((i - TURN_START) / (TURN_TOP - TURN_START))
    if i <= TURN_DOWN:
        return 0.0
    if i <= TURN_END:
        return 0.0 + (REST_YAW - 0.0) * smooth((i - TURN_DOWN) / (TURN_END - TURN_DOWN))
    return REST_YAW


def build_gaze_clip(mapping, manifest):
    frames, marks = [], {}
    grid = [
        ('gaze_up_left', (-1.0, -1.0)), ('gaze_up', (0.0, -1.0)), ('gaze_up_right', (1.0, -1.0)),
        ('gaze_left', (-1.0, 0.0)), ('gaze_center', (0.0, 0.0)), ('gaze_right', (1.0, 0.0)),
        ('gaze_down_left', (-1.0, 1.0)), ('gaze_down', (0.0, 1.0)), ('gaze_down_right', (1.0, 1.0)),
    ]
    steps = [('gaze_viewer', VIEWER)] + grid + [('gaze_viewer_return', VIEWER)]
    hold, move = 6, 6
    # Use identical sweeps at rest, during speech and through the turn.
    sweep = [VIEWER] * hold
    marks['gaze_viewer'] = 0
    for (_, a), (label, b) in zip(steps, steps[1:]):
        for k in range(1, move + 1):
            sweep.append(tuple(x + (y-x)*smooth(k/move) for x, y in zip(a, b)))
        marks[label] = len(sweep)
        sweep.extend([b] * hold)
    frames = [make_frame(manifest, gaze) for gaze in sweep]
    talk_start = len(frames)
    best_turn, best_jaw = TURN_TOP, -1
    for i, row in enumerate(mapping['samples']):
        t = row['t']
        phoneme = production_phoneme(row, mapping['index'])
        gx, gy = VIEWER
        for start in (42, TURN_START):
            if 0 <= i-start < len(sweep):
                gx, gy = sweep[i-start]
        lid = talk_lid(mapping['attention'], t)
        frames.append(make_frame(manifest, (gx, gy), yaw=talk_yaw(i), phoneme=phoneme, lid=lid))
        if TURN_TOP <= i <= TURN_DOWN and row['pick'][0] > best_jaw:
            best_turn, best_jaw = i, row['pick'][0]
    marks['gaze_talk_turn_front'] = talk_start + best_turn
    return {'frames': frames, 'marks': marks, 'talk_start': talk_start,
            'audio_offset': talk_start / FPS, 'phonemes': [
                production_phoneme(row, mapping['index']) for row in mapping['samples']]}


def build_blink_clip(manifest):
    frames, marks = [], {}

    def add(gaze, emotion, yaw, lid=0):
        frames.append(make_frame(manifest, gaze, emotion=emotion, yaw=yaw, lid=lid))

    def hold(n, gaze, emotion, yaw, mark=None):
        if mark:
            marks[mark] = len(frames)
        for _ in range(n):
            add(gaze, emotion, yaw)

    def blink(gaze, emotion, yaw, mark):
        start = len(frames)
        for lid in BLINK_LIDS:
            add(gaze, emotion, yaw, lid)
        marks[mark] = start + BLINK_LIDS.index(20)

    def move(a, b, n, emotion, yaw):
        for k in range(1, n + 1):
            u = smooth(k / n)
            add((a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u), emotion, yaw)

    rest, viewer, extreme = (0.0, 0.0), VIEWER, (1.0, 1.0)
    hold(8, rest, 0, REST_YAW, 'blink_rest_open')
    blink(rest, 0, REST_YAW, 'blink_rest_closed')
    hold(8, rest, 0, REST_YAW)
    move(rest, viewer, 6, 0, REST_YAW)
    hold(8, viewer, 0, REST_YAW, 'blink_viewer_open')
    blink(viewer, 0, REST_YAW, 'blink_viewer_closed')
    hold(8, viewer, 0, REST_YAW)
    move(viewer, extreme, 8, 0, REST_YAW)
    hold(8, extreme, 0, REST_YAW, 'blink_extreme_open')
    blink(extreme, 0, REST_YAW, 'blink_extreme_closed')
    hold(8, extreme, 0, REST_YAW)
    move(extreme, rest, 8, 0, REST_YAW)
    hold(8, rest, 2, REST_YAW, 'blink_worried_open')
    blink(rest, 2, REST_YAW, 'blink_worried_closed')
    hold(8, rest, 2, REST_YAW, 'blink_worried_after')
    return {'frames': frames, 'marks': marks}


def build_brows_clip(manifest):
    frames, marks = [], {}
    move_n, hold_n, turn_n = 6, 8, 10
    targets = [
        ('up', (1.0, 1.0)), ('neutral', (0.0, 0.0)), ('down', (-1.0, -1.0)),
        ('neutral', (0.0, 0.0)), ('curious', (1.0, 0.0)), ('neutral', (0.0, 0.0)),
    ]

    def add(yaw, browL, browR):
        frames.append(make_frame(manifest, (0.0, 0.0), yaw=yaw, browL=browL, browR=browR))

    def hold(yaw, brow, mark=None):
        if mark:
            marks[mark] = len(frames)
        for _ in range(hold_n):
            add(yaw, *brow)

    def section(yaw, prefix, initial_hold):
        current = (0.0, 0.0)
        if initial_hold:
            hold(yaw, current, f'brows_{prefix}_neutral')
        for label, target in targets:
            for k in range(1, move_n + 1):
                u = smooth(k / move_n)
                brow = (current[0] + (target[0] - current[0]) * u,
                        current[1] + (target[1] - current[1]) * u)
                add(yaw, *brow)
            hold(yaw, target, f'brows_{prefix}_{label}' if label != 'neutral' else None)
            current = target

    section(REST_YAW, 'rest', True)
    for k in range(1, turn_n + 1):
        add(REST_YAW + (0.0 - REST_YAW) * smooth(k / turn_n), 0.0, 0.0)
    section(0.0, 'turned', True)
    for k in range(1, turn_n + 1):
        add(0.0 + (REST_YAW - 0.0) * smooth(k / turn_n), 0.0, 0.0)
    return {'frames': frames, 'marks': marks}


def build_clips():
    mapping = load_mapping()
    manifest = load_manifest()
    return {
        'gaze': build_gaze_clip(mapping, manifest),
        'blink': build_blink_clip(manifest),
        'brows': build_brows_clip(manifest),
    }


def check_production_controls():
    tree = ET.parse(PROD / 'scene.rml')
    vm = tree.getroot().find('.//ViewModel')
    assert vm is not None
    names = {p.get('name') for p in vm.findall('ViewModelPropertyNumber')}
    missing = REQUIRED_CONTROLS - names
    if missing:
        raise RuntimeError(f'production duck rig is missing controls: {sorted(missing)}')
    return sorted(names)


def verify_production():
    res = subprocess.run(['rive', str(PROD), '--verify'], cwd=ROOT, capture_output=True, text=True)
    BUILD.mkdir(parents=True, exist_ok=True)
    (BUILD / 'verify.log').write_text(res.stdout + res.stderr)
    if res.returncode or any(line.startswith('err ') for line in res.stdout.splitlines()):
        raise RuntimeError('production duck verify failed:\n' + (res.stdout + res.stderr)[-1600:])


def copy_project(dest):
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copytree(PROD, dest, dirs_exist_ok=True, ignore=shutil.ignore_patterns('__pycache__', 'pip-qa-*', 'build'))


def fmt(value):
    if isinstance(value, bool):
        raise TypeError('boolean control value')
    if isinstance(value, int):
        return str(value)
    return f'{float(value):.6f}'


def write_commands(frames, folder):
    lines = []
    last_ms = 0
    for i, frame in enumerate(frames):
        ms = round(i * 1000 / FPS)
        if ms != last_ms:
            lines.append(f'advance {ms - last_ms}ms')
            last_ms = ms
        for key in KEYS:
            lines.append(f'data {key}={fmt(frame[key])}')
        lines.append('advance 0ms')
        if i == 0:
            lines.extend(f'screenshot scratch{j}.png' for j in range(WARMUP))
        lines.append(f'screenshot f{i:03}.png')
    (folder / 'commands.txt').write_text('\n'.join(lines) + '\n')
    (folder / 'trace.json').write_text(json.dumps(frames, indent=1) + '\n')


def run_rive(folder, log_name):
    res = subprocess.run(['rive', '.', '--commands=commands.txt'], cwd=folder, capture_output=True, text=True)
    (folder / log_name).write_text(res.stdout + res.stderr)
    if res.returncode or any(line.startswith('err ') for line in res.stdout.splitlines()):
        raise RuntimeError(f'rive capture failed in {folder}:\n' + (res.stdout + res.stderr)[-1600:])


def capture_clip(name, frames):
    warm = BUILD / name
    cold = BUILD / 'cold' / name
    copy_project(warm)
    copy_project(cold)
    write_commands(frames, warm)
    shutil.copy2(warm / 'commands.txt', cold / 'commands.txt')
    run_rive(warm, 'render.log')
    run_rive(cold, 'cold.log')
    assert len(list(warm.glob('scratch*.png'))) == WARMUP
    warm_pngs = sorted(warm.glob('f[0-9][0-9][0-9].png'))
    cold_pngs = sorted(cold.glob('f[0-9][0-9][0-9].png'))
    assert len(warm_pngs) == len(cold_pngs) == len(frames), (name, len(warm_pngs), len(frames))
    assert [p.name for p in warm_pngs] == [p.name for p in cold_pngs]
    for wp, cp in zip(warm_pngs, cold_pngs):
        assert wp.read_bytes()[:8] == b'\x89PNG\r\n\x1a\n', wp
        assert wp.read_bytes() == cp.read_bytes(), f'cold replay differs: {name}/{wp.name}'
    return {'warm': str(warm.relative_to(ROOT)), 'cold': str(cold.relative_to(ROOT)),
            'frames': len(frames), 'coldReplayIdentical': True}


def extract_audio(dest):
    import imageio_ffmpeg
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    subprocess.run([
        ffmpeg, '-y', '-loglevel', 'error', '-i', str(SPEECH_MP4), '-vn',
        '-af', 'aresample=async=1:first_pts=0', '-acodec', 'pcm_s16le',
        '-ar', '48000', '-ac', '2', str(dest),
    ], check=True)


def encode_movie(folder, dest, audio=None, audio_offset=0.0):
    import imageio_ffmpeg
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    args = [ffmpeg, '-loglevel', 'error', '-y', '-framerate', str(FPS),
            '-i', str(folder / 'f%03d.png')]
    if audio is not None:
        if audio_offset:
            args += ['-itsoffset', f'{audio_offset:.6f}']
        args += ['-i', str(audio), '-c:a', 'aac', '-af', 'apad', '-shortest']
    args += ['-filter_complex', 'color=c=0xf5efe3:s=720x720:r=30[bg];[bg][0:v]overlay=shortest=1:format=auto[out]', '-map', '[out]']
    if audio is not None:
        args += ['-map', '1:a']
    args += ['-c:v', 'libx264', '-crf', '15', '-pix_fmt', 'yuv420p',
             '-movflags', '+faststart', str(dest)]
    subprocess.run(args, check=True)


def make_sheet(dest, marks_by_clip):
    from PIL import Image, ImageDraw, ImageFont
    cols, cw, ch, label_h = 5, 240, 200, 24
    crop_box = (156, 86, 516, 386)
    rows = (len(SHEET_ENTRIES) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * cw, rows * (ch + label_h)), (24, 24, 24))
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.load_default(size=13)
    except TypeError:
        font = ImageFont.load_default()
    for idx, (label, clip, mark) in enumerate(SHEET_ENTRIES):
        frame_idx = marks_by_clip[clip][mark]
        path = BUILD / clip / f'f{frame_idx:03}.png'
        with Image.open(path) as img:
            base = Image.new('RGB', img.size, '#f5efe3')
            base.paste(img, mask=img.getchannel('A'))
            crop = base.crop(crop_box).resize((cw, ch), Image.Resampling.LANCZOS)
        x, y = (idx % cols) * cw, (idx // cols) * (ch + label_h)
        sheet.paste(crop, (x, y))
        draw.rectangle((x, y + ch, x + cw, y + ch + label_h), fill=(18, 18, 18))
        draw.text((x + 4, y + ch + 5), label, fill=(240, 240, 240), font=font)
    sheet.save(dest)


BROWS_BEFORE = ROOT / 'build/pr27/brows'
BROWS_AFTER = BUILD / 'brows'
BROWS_COMPARISON = BUILD / 'brows_comparison.png'
BROWS_COMPARISON_ENTRIES = (
    ('frontal raised', 'brows_turned_up'),
    ('frontal down', 'brows_turned_down'),
    ('frontal curious', 'brows_turned_curious'),
)


def brows_comparison_plan(marks):
    return tuple((label, marks[mark]) for label, mark in BROWS_COMPARISON_ENTRIES)


def make_brows_comparison(original_dir=BROWS_BEFORE, new_dir=BROWS_AFTER,
                          dest=BROWS_COMPARISON, marks=None):
    """Write a frontal comparison of the original, translated and new painted bills."""
    from PIL import Image, ImageDraw, ImageFont
    if marks is None:
        marks = build_brows_clip(load_manifest())['marks']
    plan = brows_comparison_plan(marks)
    original_dir, new_dir, dest = map(Path, (original_dir, new_dir, dest))
    cols, cw, ch, label_h = 3, 360, 300, 28
    crop_box = (156, 86, 516, 386)
    views = [('Original', original_dir), ('Centered', BUILD.parent / 'translated/brows'),
             ('Front view', new_dir)]
    sheet = Image.new('RGB', (cols * cw, len(views) * (ch + label_h)), (24, 24, 24))
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.load_default(size=13)
    except TypeError:
        font = ImageFont.load_default()
    for row, (phase, folder) in enumerate(views):
        for col, (label, frame_idx) in enumerate(plan):
            path = folder / f'f{frame_idx:03}.png'
            with Image.open(path) as img:
                base = Image.new('RGB', img.size, '#f5efe3')
                base.paste(img, mask=img.getchannel('A'))
                crop = base.crop(crop_box).resize((cw, ch), Image.Resampling.LANCZOS)
            x, y = col * cw, row * (ch + label_h)
            sheet.paste(crop, (x, y))
            draw.rectangle((x, y + ch, x + cw, y + ch + label_h), fill=(18, 18, 18))
            draw.text((x + 4, y + ch + 5), f'{phase} · {label}', fill=(240, 240, 240), font=font)
    dest.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(dest)
    return dest


def check_expression_matrix():
    """Compare at matching sample indices so idle motion cancels out."""
    from PIL import Image
    manifest = load_manifest()
    grid = [make_frame(manifest, (x, y), emotion=e)
            for e in (0, 2, 3) for y in (-1, 0, 1) for x in (-1, 0, 1)]
    lids = [dict(make_frame(manifest, VIEWER, lid=i), lidR=20-i) for i in range(21)]
    for direction in (-1, 1):
        closed = [make_frame(manifest, (direction, -direction), emotion=e, lid=20)
                  for e in (0, 2, 3)]
        giggle = dict(make_frame(manifest, (direction, direction),
                                 lid=20 if direction > 0 else 0), emotionState=1)
        folder = BUILD / f'matrix{direction}'
        copy_project(folder)
        write_commands(grid + lids + closed + [giggle], folder)
        run_rive(folder, 'render.log')
    for i in range(52):
        frame = f'f{i:03}.png'
        assert (BUILD / 'matrix-1' / frame).read_bytes() == (BUILD / 'matrix1' / frame).read_bytes(), frame
    for box in [(235, 205, 310, 273), (335, 205, 425, 273)]:
        samples = set()
        for i in range(27, 48):
            with Image.open(BUILD / 'matrix1' / f'f{i:03}.png') as im:
                samples.add(im.crop(box).tobytes())
        assert len(samples) == 21
    return {'expressionGrid': 27, 'opposingLidSteps': 21, 'gazeInvariantClosedAndGiggle': 4}


def main():
    BUILD.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    controls = check_production_controls()
    verify_production()
    clips = build_clips()
    marks_by_clip = {name: clip['marks'] for name, clip in clips.items()}
    for _, clip_name, mark in SHEET_ENTRIES:
        assert mark in marks_by_clip[clip_name], (clip_name, mark)

    audio_wav = BUILD / 'samantha.wav'
    extract_audio(audio_wav)
    report = {'clips': {}, 'controls': controls, 'fps': FPS, 'warmup': WARMUP}
    for name in ('gaze', 'blink', 'brows'):
        clip = clips[name]
        info = capture_clip(name, clip['frames'])
        info['seconds'] = round(len(clip['frames']) / FPS, 4)
        info['marks'] = clip['marks']
        if 'audio_offset' in clip:
            info['audio_offset'] = clip['audio_offset']
            info['speech_frames'] = 420
            info['speech_phoneme_range'] = [min(clip['phonemes']), max(clip['phonemes'])]
        report['clips'][name] = info

    report['matrix'] = check_expression_matrix()
    make_sheet(OUT / 'sheet.png', marks_by_clip)
    encode_movie(BUILD / 'gaze', OUT / 'gaze.mp4', audio=audio_wav,
                 audio_offset=clips['gaze']['audio_offset'])
    encode_movie(BUILD / 'blink', OUT / 'blink.mp4')
    encode_movie(BUILD / 'brows', OUT / 'brows.mp4')

    report['sheet'] = [{'label': label, 'clip': clip, 'mark': mark,
                        'frame': clips[clip]['marks'][mark]}
                       for label, clip, mark in SHEET_ENTRIES]
    report['speechMapping'] = str(MAPPING.relative_to(ROOT))
    report['speechAudio'] = str(SPEECH_MP4.relative_to(ROOT))
    report['roundBinsChecked'] = True
    (BUILD / 'trace.json').write_text(json.dumps(
        {name: clip['frames'] for name, clip in clips.items()}, indent=1) + '\n')
    (OUT / 'evidence.json').write_text(json.dumps(report, indent=1) + '\n')
    print(json.dumps({k: {kk: v[kk] for kk in ('frames', 'seconds', 'coldReplayIdentical')}
                      for k, v in report['clips'].items()}, indent=1))


if __name__ == '__main__':
    main()
