"""Sound -> mouth shape table for Dippa's speech tests (opt-in diagnostic).

Turns the phoneme timing that espeak-ng reports while it speaks a test line into
Rhubarb mouth cues (A-H, X), using the same shape letters as production
(remotion-studio/src/lib/rhubarb.ts). The robotic stand-in voice made Rhubarb's own
recogniser miss most sounds ("Me, me! Please, please, pick me!" came back as B and X),
so the test cues come from the synthesiser's exact phonemes instead. Production keeps
Rhubarb on real voice recordings; this table only drives the comparison clips.

Shapes (Rhubarb): A closed (M B P) · B small, teeth (most consonants, "ee") ·
C open ("eh", "a" in cat, "uh") · D wide open ("ah") · E slightly round ("aw", "er", "oo" in look) ·
F puckered ("oo", W) · G lip on teeth (F V) · H tongue up (long L) · X rest.
"""
# espeak-ng en-us mnemonic (stress marks stripped) -> shape; tuples are diphthongs (split 60/40)
VOWELS = {
    'A:': 'D', '0': 'D', 'O2': 'D', 'aa': 'D',          # father, Dozlo, wants: widest, tongue shows
    'a': 'C', 'a#': 'C', 'V': 'C', 'E': 'C',            # apple, that, fluffy, yellow
    'I': 'B', 'i:': 'B', 'i': 'B', '@': 'B',            # pick, me, please, the
    'U': 'E', 'O:': 'E', 'O@': 'E', '3': 'E', '3:': 'E',  # look, all, or, feathers
    'u:': 'F', 'U@': 'F',                               # who, blue, you
    'oU': ('E', 'F'), 'aU': ('D', 'F'), 'aI': ('D', 'B'), 'eI': ('C', 'B'), 'OI': ('E', 'B'),
    '@L': ('B', 'H'),
}
CONSONANTS = {'p': 'A', 'b': 'A', 'm': 'A', 'f': 'G', 'v': 'G', 'l': 'H', 'w': 'F', 'r': 'E', 'r-': 'E'}
PAUSE = {'_', '_:', '_!', '_|'}
# a vowel stressed in espeak gets the wide version of its shape when it is the open "a"
STRESSED_WIDE = {'a': 'D'}


def shape_of(ph):
    stressed = ph[:1] in "'"
    base = ph.lstrip("',%=")
    if base in PAUSE:
        return 'X'
    if stressed and base in STRESSED_WIDE:
        return STRESSED_WIDE[base]
    if base in VOWELS:
        return VOWELS[base]
    return CONSONANTS.get(base, 'B')


def cues_from_events(events, end_ms):
    """events: [(ms, sample, phoneme)] from tts.py. Returns Rhubarb-style mouthCues (seconds)."""
    ph = [(ms, p) for ms, _, p in events if not p.startswith('#')]
    out = []
    for i, (ms, p) in enumerate(ph):
        nxt = ph[i + 1][0] if i + 1 < len(ph) else end_ms
        if nxt <= ms:
            continue
        s = shape_of(p)
        if p.lstrip("',%=") == 'h':  # h takes the shape of the vowel it breathes into
            s = next((shape_of(q) for _, q in ph[i + 1:] if q.lstrip("',%=") != 'h'), 'B')
            s = s[0] if isinstance(s, tuple) else s
        parts = s if isinstance(s, tuple) else (s,)
        cut = ms + (nxt - ms) * 0.6
        spans = [(ms, cut), (cut, nxt)] if len(parts) == 2 else [(ms, nxt)]
        for (a, b), v in zip(spans, parts):
            if out and out[-1]['value'] == v and abs(out[-1]['end'] - a / 1000) < 1e-6:
                out[-1]['end'] = round(b / 1000, 3)
            else:
                out.append(dict(start=round(a / 1000, 3), end=round(b / 1000, 3), value=v, sound=p.lstrip("',%=")))
    return out
