"""Deterministic 24 fps drawn frame data for Dozlo's two-line head-turn shot."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'speech'))
from cues import STUDIO, cue_at

FPS = 24
PAD_FRAMES = 8
TURN_FRAMES = 36
FRONT_YAW = 0.0
RIGHT_YAW = 1.0
CENTER_GAZE = (0.0, 0.0)
VIEWER_GAZE = (-0.35, 0.0)
OPEN_STATE = 0
# Same natural full blink as dozlo_frames, with a short fallback for tiny lines.
BLINK_PATTERN = (0.0, 0.2, 0.55, 0.85, 0.95, 1.0, 0.95, 0.7, 0.35, 0.1, 0.0)
BLINK_SHORT = (0.95, 1.0, 0.95)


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


def _speech_count(cues):
    items = _mouth_cues(cues)
    ends = [float(c['end']) for c in items if 'end' in c]
    last = max(ends) if ends else 0.0
    meta = cues.get('metadata', {}) if isinstance(cues, dict) else {}
    try:
        meta_duration = float(meta.get('duration', 0.0) or 0.0)
    except (TypeError, ValueError):
        meta_duration = 0.0
    duration = max(last, meta_duration)
    if duration <= 0.0:
        return 0
    return max(1, int(math.ceil(duration * FPS - 1e-9)))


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


def _line_closures(count):
    closures = [0.0] * count
    if count >= len(BLINK_PATTERN):
        start = min(12, count - len(BLINK_PATTERN))
        for j, value in enumerate(BLINK_PATTERN):
            closures[start + j] = value
    elif count >= len(BLINK_SHORT):
        start = (count - len(BLINK_SHORT)) // 2
        for j, value in enumerate(BLINK_SHORT):
            closures[start + j] = value
    elif count:
        closures[count // 2] = 1.0
    return closures


def _pad_gaze(k):
    """Ease centered gaze to the viewer across the eight leading pad frames."""
    if PAD_FRAMES <= 1:
        return VIEWER_GAZE
    u = _smooth(k / (PAD_FRAMES - 1))
    return (CENTER_GAZE[0] + (VIEWER_GAZE[0] - CENTER_GAZE[0]) * u,
            CENTER_GAZE[1] + (VIEWER_GAZE[1] - CENTER_GAZE[1]) * u)


def _forward_turn():
    """36-frame front-to-right turn; frames 16-18 cross 0.4 -> 0.5 -> 0.6."""
    turn = []
    for i in range(TURN_FRAMES):
        if i <= 16:
            yaw = 0.4 * _smooth(i / 16.0)
        elif i == 17:
            yaw = 0.5
        elif i == 18:
            yaw = 0.6
        else:
            yaw = 0.6 + 0.4 * _smooth((i - 18) / 17.0)
        closure = {12: .15, 13: .4, 14: .75, 15: .95, 16: 1., 17: 1., 18: 1., 19: .95, 20: .75, 21: .4, 22: .15}.get(i, 0.)
        turn.append((yaw, closure))
    return turn


def _pad_frames(yaw, closed):
    return [
        _frame(OPEN_STATE, closed, yaw, 0.0, _pad_gaze(k), 0.0)
        for k in range(PAD_FRAMES)
    ]


def _line_frames(cues, yaw, closed):
    items = _mouth_cues(cues)
    count = _speech_count(cues)
    closures = _line_closures(count)
    table = _table()
    out = []
    for k in range(count):
        phoneme = table[cue_at(items, k / FPS)]
        out.append(_frame(OPEN_STATE, phoneme, yaw, 0.0, VIEWER_GAZE, closures[k]))
    return out


def _hold_frames(yaw, closed):
    return [
        _frame(OPEN_STATE, closed, yaw, 0.0, VIEWER_GAZE, 0.0)
        for _ in range(PAD_FRAMES)
    ]


def _turn_frames(turn):
    closed = _closed_phoneme()
    return [
        _frame(OPEN_STATE, closed, yaw, 0.0, VIEWER_GAZE, closure)
        for yaw, closure in turn
    ]


def frames(first, second):
    """Return (frames, first_start_frame, second_start_frame) at 24 fps."""
    closed = _closed_phoneme()
    forward = _forward_turn()
    out = []

    out.extend(_pad_frames(FRONT_YAW, closed))
    first_start = len(out)
    out.extend(_line_frames(first, FRONT_YAW, closed))
    out.extend(_hold_frames(FRONT_YAW, closed))
    out.extend(_turn_frames(forward))

    out.extend(_pad_frames(RIGHT_YAW, closed))
    second_start = len(out)
    out.extend(_line_frames(second, RIGHT_YAW, closed))
    out.extend(_hold_frames(RIGHT_YAW, closed))
    out.extend(_turn_frames(reversed(forward)))

    return out, first_start, second_start
