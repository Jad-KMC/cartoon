"""Deterministic 24 fps native frame data for Dozlo's blink, head and talk jobs."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'speech'))
from cues import STUDIO, cue_at

FPS = 24
REST_YAW = 1.0
VIEWER_GAZE = (-0.35, 0.0)
EXTREME_GAZE = (1.0, 0.0)
OPEN_STATE = 0
WORRIED_STATE = 2
# The 95% / 100% / 95% plateau makes each blink's closing arc explicit.
BLINK_PATTERN = (0.0, 0.2, 0.55, 0.85, 0.95, 1.0, 0.95, 0.7, 0.35, 0.1, 0.0)


def _smooth(u):
    u = min(1.0, max(0.0, u))
    return u * u * (3.0 - 2.0 * u)


def _table():
    return STUDIO['koala']


def _closed_phoneme():
    return _table().get('X', 0)


def _mouth_cues(cues):
    if isinstance(cues, dict):
        return cues.get('mouthCues') or []
    return list(cues or [])


def _frame(emotion, phoneme, yaw, tilt, gaze, closure):
    return {
        'headYaw': float(yaw),
        'headTilt': float(tilt),
        'emotionState': int(emotion),
        'mouthPhoneme': phoneme,
        'gazeX': float(gaze[0]),
        'gazeY': float(gaze[1]),
        'closure': float(min(1.0, max(0.0, closure))),
    }


def _blink_frames():
    frames = []
    closed = _closed_phoneme()
    segments = (
        (OPEN_STATE, (0., 0.)),
        (OPEN_STATE, VIEWER_GAZE),
        (OPEN_STATE, EXTREME_GAZE),
        (WORRIED_STATE, (0., 0.)),
        (WORRIED_STATE, VIEWER_GAZE),
        (WORRIED_STATE, EXTREME_GAZE),
    )
    for emotion, gaze in segments:
        for i in range(30):
            j = i - 10
            closure = BLINK_PATTERN[j] if 0 <= j < len(BLINK_PATTERN) else 0.0
            frames.append(_frame(emotion, closed, REST_YAW, 0.0, gaze, closure))
    return frames


def _head_frames():
    frames = []
    closed = _closed_phoneme()
    steps = 72
    for i in range(steps + 1):
        u = i / steps
        if u <= 0.5:
            yaw = REST_YAW - 2.0 * _smooth(u * 2.0)
        else:
            yaw = -1.0 + 2.0 * _smooth((u - 0.5) * 2.0)
        tilt = -math.sin(2.0 * math.pi * u)
        if abs(tilt) < 1e-12:
            tilt = 0.0
        frames.append(_frame(OPEN_STATE, closed, yaw, tilt, VIEWER_GAZE, 0.0))
    return frames


def _talk_duration(cues):
    items = _mouth_cues(cues)
    ends = [float(c['end']) for c in items if 'end' in c]
    last = max(ends) if ends else 0.0
    meta = cues.get('metadata', {}) if isinstance(cues, dict) else {}
    try:
        meta_duration = float(meta.get('duration', 0.0) or 0.0)
    except (TypeError, ValueError):
        meta_duration = 0.0
    return max(last, meta_duration)


def _talk_frames(cues):
    items = _mouth_cues(cues)
    duration = _talk_duration(cues)
    if duration <= 0.0:
        return []
    count = max(1, int(math.ceil(duration * FPS - 1e-9)))
    closure = [0.0] * count

    if count >= len(BLINK_PATTERN):
        start = min(12, count - len(BLINK_PATTERN))
        while start + len(BLINK_PATTERN) <= count:
            for j, value in enumerate(BLINK_PATTERN):
                closure[start + j] = max(closure[start + j], value)
            start += 48
    elif count >= 3:
        start = (count - 3) // 2
        for j, value in enumerate((0.95, 1.0, 0.95)):
            closure[start + j] = value

    table = _table()
    frames = []
    for i in range(count):
        t = i / FPS
        u = i / max(1, count - 1)
        yaw = REST_YAW - 1.35 * math.sin(math.pi * u) ** 2
        tilt = 0.18 * math.sin(2.0 * math.pi * u)
        phoneme = table[cue_at(items, t)]
        frames.append(_frame(OPEN_STATE, phoneme, yaw, tilt, VIEWER_GAZE, closure[i]))
    return frames


def frames(job, cues):
    """Return frame dictionaries at 24 fps for the requested native job."""
    if job == 'blink':
        return _blink_frames()
    if job == 'head':
        return _head_frames()
    if job == 'talk':
        return _talk_frames(cues)
    raise ValueError('unknown job: ' + str(job))
