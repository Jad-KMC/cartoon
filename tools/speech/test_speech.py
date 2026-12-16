"""Speech diagnostic tests: shared cue lookup, curve rules, jaw drawings.

    python3 -m unittest discover -s tools/speech -p 'test_*.py'
"""
import json
import random
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import cues as C  # noqa: E402
import curve as K  # noqa: E402
import jaw as J  # noqa: E402

FPS = 30
FRAME = 1 / FPS
# "Ooh, a treasure!" re-derived with Rhubarb 1.14.0 from the PR 16 native clip audio
OOH = json.loads((HERE / 'fixtures/ooh-a-treasure.json').read_text())['mouthCues']
EVERY = [dict(start=0.00, end=0.10, value='X'), dict(start=0.10, end=0.18, value='A'),
         dict(start=0.18, end=0.30, value='B'), dict(start=0.30, end=0.36, value='C'),
         dict(start=0.36, end=0.52, value='D'), dict(start=0.52, end=0.61, value='E'),
         dict(start=0.61, end=0.74, value='F'), dict(start=0.74, end=0.80, value='G'),
         dict(start=0.80, end=0.93, value='H'), dict(start=0.93, end=0.99, value='A'),
         dict(start=0.99, end=1.01, value='C'), dict(start=1.01, end=1.31, value='D'),
         dict(start=1.45, end=1.52, value='B'), dict(start=1.52, end=2.60, value='E')]  # gap, held vowel
CASES = {'ooh': OOH, 'every': EVERY}


def samples(curve, n=120, fps=FPS, offset=0.0):
    return [curve.value(offset + i / fps) for i in range(n)]


class CueLookup(unittest.TestCase):
    def test_studio_table_is_the_adapter(self):
        self.assertEqual(C.STUDIO['duck'], {'X': 1, 'A': 1, 'B': 0, 'C': 2, 'D': 2, 'E': 3, 'F': 3, 'G': 4, 'H': 4})
        self.assertEqual(C.STUDIO['koala'], C.LEGACY_PROBE['koala'])

    def test_pr16_probe_swap_is_only_a_b(self):
        diff = {k for k in C.SYMBOLS if C.STUDIO['duck'][k] != C.LEGACY_PROBE['duck'][k]}
        self.assertEqual(diff, {'A', 'B'})

    def test_probes_use_the_shared_table(self):
        for f in ('probe.py', 'bill_render.py'):
            text = (HERE.parent / 'native' / f).read_text()
            self.assertNotIn("zip('XABCDEFGH'", text, f)
            self.assertIn('STUDIO', text, f)

    @unittest.skipUnless(shutil.which('node'), 'node not installed')
    def test_lookup_matches_studio_adapter(self):
        times = [round(-0.2 + i * 0.0137, 4) for i in range(160)] + [c['start'] for c in EVERY] + [c['end'] for c in EVERY]
        line = dict(id='t', speaker='duck', startSec=0, endSec=9, rhubarb=dict(mouthCues=EVERY))
        script = (f"import {{getPhonemeAtTime}} from '{C.REPO / 'remotion-studio/src/lib/rhubarb.ts'}';"
                  f"const line={json.dumps(line)};"
                  f"console.log(JSON.stringify({json.dumps(times)}.map(t=>getPhonemeAtTime([line],'duck',t).phoneme)))")
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / 'probe.mts'
            p.write_text(script)
            res = subprocess.run(['node', '--experimental-strip-types', '--no-warnings', str(p)],
                                 capture_output=True, text=True)
        if res.returncode:
            self.skipTest('node cannot strip types here: ' + res.stderr[-200:])
        studio = json.loads(res.stdout)
        # outside the line the adapter has no active line and returns X's slot, like cue_at
        ours = [C.STUDIO['duck'][C.cue_at(EVERY, t)] if 0 <= t < 9 else C.STUDIO['duck']['X'] for t in times]
        self.assertEqual(studio, ours)


class Curves(unittest.TestCase):
    def compiled(self, cues, cap=16, overrides=()):
        return K.compile_line(cues, cap, start=1.0, overrides=overrides, clip=(0.0, 4.0))

    def test_bounded_and_round_in_range(self):
        for name, cues in CASES.items():
            for cap in (16, 22, 28, 34):
                for j, r in samples(self.compiled(cues, cap), 400, 100):
                    self.assertGreaterEqual(j, 0, name)
                    self.assertLessEqual(j, cap * K.FRACTION['D'] + 1e-9, name)
                    self.assertTrue(0 <= r <= 1)

    def test_rounded_cap(self):
        self.assertEqual([K.round_cap_for(c) for c in (16, 22, 28, 34)], [10, 14, 18, 22])
        for cap in (22, 28, 34):
            c = self.compiled(OOH, cap, [dict(start=0.03, end=0.17, jaw=0.9, round=1.0)])
            rc = K.round_cap_for(cap)
            for j, r in samples(c, 400, 100):
                if r > 0.999:
                    self.assertLessEqual(j, rc + 1e-9)
            for row in K.sample(c, FPS, 120):
                if row['pick'][1] > 0:
                    self.assertLessEqual(row['pick'][0], rc)

    def test_closed_at_every_representable_contact(self):
        for name, cues in CASES.items():
            c = self.compiled(cues)
            for cue in cues:
                if cue['value'] != 'A':
                    continue
                inside = [i for i in range(120) if cue['start'] <= i / FPS - 1.0 < cue['end']]
                for i in inside:
                    self.assertEqual(K.select(*c.value(i / FPS), 16)[0], 0, (name, cue, i))
            report = contact_report(cues)
            self.assertEqual(report['unrepresentable'], [c for c in report['all'] if not c['samples']])

    def test_silence_returns_exactly_to_rest(self):
        c = self.compiled(OOH)
        self.assertEqual(c.value(3.5), (0.0, 0.0))
        self.assertEqual(K.select(*c.value(3.99), 16), (0, 0.0))
        self.assertEqual(c.value(0.0), (0.0, 0.0))

    def test_no_jump_from_rest_to_maximum(self):
        for name, cues in CASES.items():
            for cap in (16, 22, 28, 34):
                s = samples(self.compiled(cues, cap))
                for a, b in zip(s, s[1:]):
                    self.assertLess(abs(b[0] - a[0]), 0.62 * cap, name)
                    if a[0] < 0.5:
                        self.assertLess(b[0], 0.8 * cap, name)

    def test_timing_within_one_frame(self):
        """The halfway point of every change lies within one 30 fps frame of its cue boundary."""
        for name, cues in CASES.items():
            c = self.compiled(cues)
            segs = c.segments
            for a, b in zip(segs, segs[1:]):
                if abs(a.jaw - b.jaw) < 1e-6:
                    continue
                mid = (a.jaw + b.jaw) / 2
                ts = np.arange(a.a1, b.a0 + 0.0005, 0.0005)
                vals = np.array([c.value(t)[0] for t in ts])
                cross = ts[np.argmax(vals >= mid)] if b.jaw > a.jaw else ts[np.argmax(vals <= mid)]
                self.assertLessEqual(abs(cross - b.t0), FRAME + 1e-6, (name, a.cue, b.cue, b.t0))

    def test_no_overshoot_between_targets(self):
        c = self.compiled(EVERY)
        segs = c.segments
        for a, b in zip(segs, segs[1:]):
            lo, hi = min(a.jaw, b.jaw), max(a.jaw, b.jaw)
            for t in np.linspace(a.a1, b.a0, 50):
                self.assertTrue(lo - 1e-9 <= c.value(t)[0] <= hi + 1e-9)

    def test_anchor_inside_every_segment(self):
        for cues in CASES.values():
            for s in self.compiled(cues).segments:
                self.assertTrue(s.t0 <= s.a0 <= s.a1 <= s.t1, s)

    def test_sub_frame_and_off_grid_cues_still_move(self):
        cues = [dict(start=0.0, end=0.013, value='D'), dict(start=0.013, end=0.2, value='X')]
        c = self.compiled(cues)
        self.assertGreater(max(j for j, _ in samples(c, 400, 1000, offset=0.9)), 0)
        for off in (0.0, 0.004, 0.017, 0.031):
            c = K.compile_line(OOH, 16, start=1.0 + off, clip=(0.0, 4.0))
            self.assertEqual(K.select(*c.value(3.9), 16), (0, 0.0))

    def test_line_boundaries_and_merge(self):
        two = K.compile_line(OOH, 16, start=1.0, clip=(0.0, 4.0))
        self.assertEqual(two.segments[0].cue, 'X')
        self.assertEqual(two.segments[-1].cue, 'X')
        for a, b in zip(two.segments, two.segments[1:]):
            self.assertAlmostEqual(a.t1, b.t0)
            self.assertFalse(abs(a.jaw - b.jaw) < 1e-9 and a.rnd == b.rnd and 'A' not in (a.cue, b.cue))

    def test_seek_shuffle_and_cold_replay_identical(self):
        times = [i / FPS for i in range(120)]
        a = K.compile_line(OOH, 22, start=1.0, overrides=[dict(start=0.03, end=0.17, jaw=0.75, round=1.0)])
        first = [a.value(t) for t in times]
        shuffled = times[:]
        random.Random(7).shuffle(shuffled)
        seek = dict((t, a.value(t)) for t in shuffled)
        self.assertEqual(first, [seek[t] for t in times])
        b = K.compile_line(OOH, 22, start=1.0, overrides=[dict(start=0.03, end=0.17, jaw=0.75, round=1.0)])
        self.assertEqual(first, [b.value(t) for t in times])

    def test_override_is_line_local(self):
        ov = [dict(start=0.03, end=0.17, jaw=0.75, round=1.0, note='Ooh')]
        c = self.compiled(OOH, 16, ov)
        src = [s for s in c.segments if s.source.startswith('override')]
        self.assertEqual(len(src), 1)
        self.assertAlmostEqual(src[0].t0, 1.03)
        self.assertAlmostEqual(src[0].t1, 1.17)
        later = self.compiled(EVERY, 16, ov)
        d = [s for s in later.segments if s.cue == 'D' and s.source == 'cue']
        self.assertTrue(d and all(s.rnd == 0 for s in d))


def contact_report(cues, onset=1.0, n=120):
    out = []
    for c in cues:
        if c['value'] == 'A':
            s = [i for i in range(n) if c['start'] <= i / FPS - onset < c['end']]
            out.append(dict(start=c['start'], end=c['end'], samples=s))
    return dict(all=out, unrepresentable=[c for c in out if not c['samples']])


class Drawings(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.fam = J.Family()

    def test_canvas_and_placement_unchanged(self):
        p = json.loads((J.KIT / 'placement.json').read_text())
        self.assertEqual(p['canvasPx'], [142, 141])
        self.assertEqual(p['headVisual'], {'x': -35.423, 'y': 14.808, 'scale': 0.75819, 'rotation': 0})
        self.assertEqual([self.fam.w, self.fam.h], p['canvasPx'])

    def test_rest_is_exact(self):
        for r in K.ROUND_LEVELS:
            self.assertTrue(np.array_equal(self.fam.draw(0, r), self.fam.rest))

    def test_upper_bill_locked(self):
        m = self.fam.upper_mask & (self.fam.rest[..., 3] > 0)
        for j in (1, 5, 10, 14, 16, 18, 22, 28, 34):
            for r in K.ROUND_LEVELS:
                d = np.rint(self.fam.draw(j, r))
                self.assertLessEqual(np.abs(d[m] - self.fam.rest[m]).max(), 1.0, (j, r))

    def test_drop_caps_and_monotone(self):
        bottom = lambda a: np.nonzero((a[..., 3] >= 128).any(1))[0].max()
        base = bottom(self.fam.rest)
        prev = base
        for j in range(0, 35):
            b = bottom(self.fam.draw(j, 0))
            self.assertLessEqual(b - base, j + 1)
            self.assertGreaterEqual(b, prev)
            prev = b
        self.assertLessEqual(bottom(self.fam.draw(14, 1.0)) - base, 15)

    def test_tongue_only_when_wide(self):
        tongue = lambda a: ((a[..., 0] > 200) & (a[..., 1] < 190) & (a[..., 2] > 85)
                            & (a[..., 3] > 200) & ~self.fam.upper_mask).sum()
        self.assertLess(tongue(self.fam.draw(16, 0)), 10)
        self.assertGreater(tongue(self.fam.draw(34, 0)), 80)

    def test_corners_anchored(self):
        l, r = self.fam.corners
        for j in (10, 22, 34):
            d = self.fam.draw(j, 0)
            for c in (l, l + 1, r - 1, r):
                self.assertLessEqual(np.abs(d[:, c, 3] - self.fam.rest[:, c, 3]).max(), 32, (j, c))

    def test_round_narrows_opening(self):
        cav = lambda a: (a[..., 1] < 60) & (a[..., 0] > 110) & (a[..., 3] > 200) & ~self.fam.upper_mask
        wide = cav(self.fam.draw(14, 0)).any(0).sum()
        narrow = cav(self.fam.draw(14, 1.0)).any(0).sum()
        self.assertLess(narrow, wide * 0.8)


class Attention(unittest.TestCase):
    def test_blinks_close_and_reopen(self):
        import attention as A
        for b in A.BLINKS:
            seq = [A.at(b + (i + 0.5) / FPS) for i in range(len(A.BLINK_STEPS) + 1)]
            self.assertEqual(sum(s['closed'] for s in seq), 2)
            self.assertEqual(seq[-1]['lid'], 0)
            self.assertTrue(all(s['lid'] in [0] + A.LID_LEVELS for s in seq))

    def test_pure_function_and_home_gaze(self):
        import attention as A
        ts = [i / FPS for i in range(270)]
        a = [A.at(t) for t in ts]
        self.assertEqual(a, [A.at(t) for t in ts])
        self.assertEqual((a[0]['gx'], a[0]['gy'], a[0]['tilt']), (A.VIEWER[0], A.VIEWER[1], 0.0))
        self.assertAlmostEqual(A.at(8.0)['tilt'], 0.0)
        self.assertTrue(max(abs(x['tilt']) for x in a) <= 0.1 + 1e-9)


class CurveTwoAndSounds(unittest.TestCase):
    def test_curve2_open_vowels_reach_cap_and_contacts_close(self):
        from curve import compile_line
        cues = [dict(start=0, end=.3, value='D'), dict(start=.3, end=.5, value='A'), dict(start=.5, end=.8, value='C')]
        c = compile_line(cues, 38, start=0, clip=(0, 1), version='speech-curve-2')
        self.assertAlmostEqual(c.value(.15)[0], 38)
        self.assertEqual(c.value(.4)[0], 0)
        self.assertAlmostEqual(c.value(.65)[0], .72 * 38)
        self.assertEqual(compile_line(cues, 38, start=0, clip=(0, 1)).settings['version'], 'speech-curve-1')

    def test_hold_rest_keeps_ramps_inside_speech(self):
        cues = [dict(start=0, end=.2, value='D'), dict(start=.2, end=.3, value='X'),
                dict(start=.3, end=.5, value='F')]
        curve = K.compile_line(cues, 36, version='speech-curve-2', hold_rest=True)
        for t in (.99, 1.2, 1.29, 1.51):
            self.assertEqual(curve.value(t), (0, 0))
        self.assertEqual(curve.value(1.1), (36, 0))
        self.assertTrue(0 < curve.value(1.02)[0] < 36)
        self.assertGreater(K.compile_line(cues, 36).value(.99)[0], 0)

    def test_sound_table(self):
        import phonemes as P
        self.assertEqual([P.shape_of(p) for p in ("'A:", 'm', 'f', 'l', 'u:', "'a", 'a', 'i:', '_:')],
                         ['D', 'A', 'G', 'H', 'F', 'D', 'C', 'B', 'X'])
        cues = P.cues_from_events([[0, 0, 'h'], [50, 0, "'A:"], [200, 0, 'm'], [260, 0, '_']], 400)
        self.assertEqual([c['value'] for c in cues], ['D', 'A', 'X'])


if __name__ == '__main__':
    unittest.main()
