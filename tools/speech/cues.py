"""One cue lookup for the native probes, read from the studio adapter itself.

remotion-studio/src/lib/rhubarb.ts is the production mapping. The PR 16 probes kept
their own copy (XABCDEFGH -> 1,0,1,...) with A and B swapped for Dippa. Both probes
now import STUDIO from here; LEGACY_PROBE is kept only to rebuild the old baseline.
"""
import re
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
SYMBOLS = 'XABCDEFGH'
# The PR 16 probe table (duck), kept so the archived baseline can be reproduced exactly.
LEGACY_PROBE = {'duck': dict(zip(SYMBOLS, [1, 0, 1, 2, 2, 3, 3, 4, 4])),
                'koala': dict(zip(SYMBOLS, [0, 0, 3, 1, 1, 2, 2, 3, 3]))}


def studio_table(path=REPO / 'remotion-studio/src/lib/rhubarb.ts'):
    text = Path(path).read_text()
    out = {}
    for actor in ('koala', 'duck'):
        body = re.search(actor + r'\s*:\s*\{([^}]*)\}', text).group(1)
        out[actor] = {k: int(v) for k, v in re.findall(r'([A-HX])\s*:\s*(\d+)', body)}
        assert sorted(out[actor]) == sorted(SYMBOLS), (actor, out[actor])
    return out


STUDIO = studio_table()


def cue_at(cues, t):
    """Same half-open rule as getPhonemeAtTime (start <= t < end, 1e-9 slack). X outside."""
    for c in cues:
        if t + 1e-9 >= c['start'] and t + 1e-9 < c['end']:
            return c['value']
    return 'X'


def phoneme_at(actor, cues, t, table=None):
    return (table or STUDIO)[actor][cue_at(cues, t)]
