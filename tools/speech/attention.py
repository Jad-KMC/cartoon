"""Deterministic gaze, blink and head-tilt track for the speech winner clip (Dippa).

A pure function of absolute time, shared by the preview and the native route, so both
show the same performance. Gaze uses Dippa's approved viewer look (+0.35, 0) as home.
"""
import math

VIEWER = (0.35, 0.0)
# (start s, end s, gaze x, gaze y): eased moves; held in between
GAZE = [(1.15, 1.30, -0.90, 0.30), (2.55, 2.72, VIEWER[0], VIEWER[1]),
        (4.10, 4.27, 0.80, -0.45), (5.60, 5.77, VIEWER[0], VIEWER[1])]
TILT = [(2.20, 2.70, 0.10), (4.40, 4.95, -0.08), (6.40, 6.90, 0.0)]  # radians, eased
BLINKS = [0.60, 3.30, 6.80]  # start of each blink
# per 30 fps sample inside a blink: lid level (percent closed, 5-step) or 'closed'
BLINK_STEPS = [35, 75, 'closed', 'closed', 75, 35, 10]
LID_LEVELS = list(range(5, 101, 5))


def _ease(u):
    u = min(1.0, max(0.0, u))
    return u * u * (3 - 2 * u)


def _track(keys, t, start):
    v = start
    for a, b, *target in keys:
        k = _ease((t - a) / (b - a))
        v = tuple(x + (y - x) * k for x, y in zip(v, target)) if isinstance(v, tuple) else v + (target[0] - v) * k
    return v


def at(t, fps=30):
    gx, gy = _track(GAZE, t, VIEWER)
    tilt = _track(TILT, t, 0.0)
    lid, closed = 0, False
    for b in BLINKS:
        i = int(math.floor((t - b) * fps + 1e-6))
        if 0 <= i < len(BLINK_STEPS):
            step = BLINK_STEPS[i]
            closed = step == 'closed'
            lid = 100 if closed else step
    return dict(gx=gx, gy=gy, tilt=tilt, lid=lid, closed=closed)


def envelope(radii, x, y):
    """Same as tools/native/probe.py: scale a gaze direction to the eye's measured radius."""
    k = math.atan2(y, x) * len(radii) / (2 * math.pi) % len(radii)
    i = int(k) % len(radii)
    d = radii[i] + (radii[(i + 1) % len(radii)] - radii[i]) * (k - int(k))
    return [v * d / max(1, math.hypot(x, y)) for v in (x, y)]
