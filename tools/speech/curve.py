"""Compile a Rhubarb cue list into two continuous speech curves: jaw (source px) and round (0..1).

Deterministic and stateless: the value at time t depends only on the cue list, the
overrides and the settings, never on which times were sampled before. That is what
makes cold replays, random seeks and shuffled reads identical.

Model (all times absolute, in seconds of the clip):
  1. Cues are placed at line start + cue time. Gaps and the space around the line are X.
  2. Line overrides replace a recorded time range with a cue, or an explicit target.
  3. Each segment gets a target: jaw = fraction[cue] x cap x strength (short vowels
     peak lower), round = ROUND[cue]. Rounded targets are capped at round_cap_for(cap) px
     (14 px at the 22 px cap, same ratio at other caps).
  4. Equal neighbouring targets merge.
  5. Every segment gets an anchor interval inside it. Opening ramps start LEAD_OPEN
     before the boundary, releases ease out over LEAD_CLOSE + LAG_CLOSE. Lip contacts
     (A) hold exactly closed over their whole cue: ramps into and out of them stay in
     the neighbours, so any sample inside an A cue is closed.
  6. Between anchors the value follows a smoothstep: bounded, monotone, no overshoot.
"""
import math
from dataclasses import dataclass, field

CURVE_VERSION = 'speech-curve-1'
FRACTION = {'X': 0.0, 'A': 0.0, 'B': 0.18, 'C': 0.52, 'D': 0.85, 'E': 0.45, 'F': 0.30, 'G': 0.16, 'H': 0.26}
ROUND = {'E': 0.5, 'F': 1.0}
VOWELS = set('CDEFH')
ROUND_CAP = 14.0          # rounded vowels at the 22 px cap
ROUND_SHARE = ROUND_CAP / 22  # other caps keep the same rounded-to-wide ratio (28 -> 18, 34 -> 22)


def round_cap_for(cap):
    return round(cap * ROUND_SHARE)
SHORT = 0.10              # vowels shorter than this peak lower
SHORT_FLOOR = 0.6         # peak scale for a vanishingly short vowel
LEAD_OPEN, LAG_OPEN = 0.050, 0.020
LEAD_CLOSE, LAG_CLOSE = 0.030, 0.045
CONTACT_RAMP = 0.040      # into / out of an A contact, kept inside the neighbour


@dataclass
class Segment:
    t0: float
    t1: float
    cue: str
    jaw: float
    rnd: float
    source: str = 'cue'
    a0: float = 0.0
    a1: float = 0.0


@dataclass
class Curve:
    segments: list
    cap: float
    settings: dict = field(default_factory=dict)

    def _seg(self, t):
        lo, hi = 0, len(self.segments) - 1
        while lo < hi:
            mid = (lo + hi + 1) // 2
            if self.segments[mid].a0 <= t:
                lo = mid
            else:
                hi = mid - 1
        return lo

    def value(self, t):
        """(jaw px, round) at absolute time t. Pure function of t."""
        s = self.segments
        i = self._seg(t)
        a = s[i]
        if t <= a.a1 or i == len(s) - 1:
            if t < a.a0:  # before the first anchor
                return a.jaw, a.rnd
            return a.jaw, a.rnd
        b = s[i + 1]
        u = (t - a.a1) / max(b.a0 - a.a1, 1e-9)
        u = min(1.0, max(0.0, u))
        k = u * u * (3 - 2 * u)
        return a.jaw + (b.jaw - a.jaw) * k, a.rnd + (b.rnd - a.rnd) * k

    def targets(self):
        return [dict(t0=round(x.t0, 4), t1=round(x.t1, 4), cue=x.cue, jaw=round(x.jaw, 3), round=x.rnd,
                     anchor=[round(x.a0, 4), round(x.a1, 4)], source=x.source) for x in self.segments]


# speech-curve-2 (Dec 16, opt-in): open vowels reach the cap. In curve 1 the widest cue that
# real lines produce (C, E) sat near half the cap, so a 34 px cap peaked at ~16 px in speech.
FRACTION_V2 = {'X': 0.0, 'A': 0.0, 'B': 0.22, 'C': 0.72, 'D': 1.0, 'E': 0.55, 'F': 0.35, 'G': 0.12, 'H': 0.45}
TABLES = {'speech-curve-1': FRACTION, 'speech-curve-2': FRACTION_V2}


def _target(cue, cap, strength=1.0, dur=1.0, jaw=None, rnd=None, rcap=ROUND_CAP, table=FRACTION):
    frac = table[cue] if jaw is None else jaw
    r = ROUND.get(cue, 0.0) if rnd is None else rnd
    if cue in VOWELS and jaw is None and dur < SHORT:
        frac *= SHORT_FLOOR + (1 - SHORT_FLOOR) * dur / SHORT
    j = frac * cap * strength
    if r > 0:
        j = min(j, rcap)
    return j, r


def compile_line(cues, cap, start=1.0, overrides=(), clip=(0.0, 4.0), round_cap=None, version=CURVE_VERSION,
                 hold_rest=False):
    """cues: Rhubarb mouthCues (line-local). overrides: dicts with line-local start/end and
    either value (a cue symbol) or jaw (fraction of cap) / round, optional strength and note.
    hold_rest keeps both ramps inside speech, leaving every X and gap at exact rest."""
    rcap = round_cap_for(cap) if round_cap is None else round_cap
    table = TABLES[version]
    # 1. absolute, gap-filled cue list
    raw = []
    t = clip[0]
    for c in sorted(cues, key=lambda c: c['start']):
        a, b = start + c['start'], start + c['end']
        if a > t + 1e-9:
            raw.append([t, a, 'X', 'gap'])
        raw.append([max(a, t), b, c['value'], 'cue'])
        t = b
    if t < clip[1]:
        raw.append([t, clip[1], 'X', 'gap'])
    # 2. overrides cut their range out and insert one segment
    segs = []
    for o in overrides:
        a, b = start + o['start'], start + o['end']
        cut = []
        for r in raw:
            if r[1] <= a or r[0] >= b:
                cut.append(r)
                continue
            if r[0] < a:
                cut.append([r[0], a] + r[2:])
            if r[1] > b:
                cut.append([b, r[1]] + r[2:])
        cut.append([a, b, o.get('value', 'X'), 'override', o])
        raw = sorted(cut, key=lambda r: r[0])
    for r in raw:
        o = r[4] if len(r) > 4 else {}
        j, rd = _target(r[2], cap, o.get('strength', 1.0), r[1] - r[0], o.get('jaw'), o.get('round'), rcap, table)
        src = 'override:' + o.get('note', '') if o else r[3]
        segs.append(Segment(r[0], r[1], r[2], j, rd, src))
    # 4. merge equal neighbours (contacts never merge, so each stays a recorded closure)
    merged = [segs[0]]
    for s in segs[1:]:
        p = merged[-1]
        if abs(p.jaw - s.jaw) < 1e-9 and p.rnd == s.rnd and 'A' not in (p.cue, s.cue):
            p.t1 = s.t1
        else:
            merged.append(s)
    # 5. anchors
    n = len(merged)
    lead = [0.0] * n   # ramp before this segment's start, taken from the previous one
    lag = [0.0] * n    # ramp after this segment's start, taken from this one
    locked = {"A", "X"} if hold_rest else {"A"}
    for i in range(1, n):
        p, s = merged[i - 1], merged[i]
        if s.cue in locked:
            lead[i], lag[i] = CONTACT_RAMP, 0.0
        elif p.cue in locked:
            lead[i], lag[i] = 0.0, CONTACT_RAMP
        elif s.jaw > p.jaw:
            lead[i], lag[i] = LEAD_OPEN, LAG_OPEN
        else:
            lead[i], lag[i] = LEAD_CLOSE, LAG_CLOSE
    for i, s in enumerate(merged):
        head = lag[i] if i else 0.0
        tail = lead[i + 1] if i + 1 < n else 0.0
        dur = s.t1 - s.t0
        if s.cue in locked:
            head = tail = 0.0
        if head + tail > dur * 0.9:  # neighbours do not allow full ramps: keep a point anchor inside
            k = dur * 0.9 / (head + tail)
            head, tail = head * k, tail * k
        s.a0, s.a1 = s.t0 + head, s.t1 - tail
    return Curve(merged, cap, dict(version=version, fraction=table, round=ROUND, roundCap=rcap,
                                   leadOpen=LEAD_OPEN, lagOpen=LAG_OPEN, leadClose=LEAD_CLOSE,
                                   lagClose=LAG_CLOSE, contactRamp=CONTACT_RAMP, short=SHORT))


ROUND_LEVELS = (0.0, 0.5, 1.0)


def select(jaw, rnd, cap, round_cap=None):
    """Nearest registered drawing for a sampled (jaw, round)."""
    r = min(ROUND_LEVELS, key=lambda v: (abs(v - rnd), v))
    j = int(math.floor(min(max(jaw, 0.0), cap) + 0.5))
    if r > 0:
        j = min(j, int(round_cap_for(cap) if round_cap is None else round_cap))
    return j, r


def sample(curve, fps=30, frames=120):
    rows = []
    for i in range(frames):
        t = i / fps
        jaw, rnd = curve.value(t)
        j, r = select(jaw, rnd, curve.cap, curve.settings.get('roundCap'))
        rows.append(dict(i=i, t=round(t, 6), jaw=round(jaw, 4), round=round(rnd, 4), pick=[j, r]))
    return rows
