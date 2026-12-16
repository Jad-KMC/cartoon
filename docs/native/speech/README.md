# Dippa speech pass · jaw comparison (opt-in diagnostic)

**Round 4 (Dec 16, new thread): why 34 px "barely moves", and staged opening. Todd picked 36 px on `speech-curve-2`.** Review `stages/stages.mp4`
(half speed: `stages-half.mp4`) and `stages/shape-sheet.png`.

- **Cause:** the 34 px cap was never reached in speech. `speech-curve-1` sends only the "ah" shape (D) to
  the full cap; everything else sits at 16-52 % of it (C "eh/a/uh" 0.52, E 0.45), and the stand-in voice
  produced no D at all, so speech peaked at 16 px.
- **`speech-curve-2`** (opt-in, `compile_line(..., version='speech-curve-2')`; curve 1 stays the default):
  X/A 0 · G 0.12 · B 0.22 · F 0.35 (round) · H 0.45 · E 0.55 (half round) · C 0.72 · D 1.0.
  Wide + tongue: "ah" (father, Dozlo, wants, the open start of "wow" and "five", stressed "a" in apple/that).
  Open, tongue edge at 36-38: "eh", "a", "uh". Medium: "aw", "er", look, L. Small and round: "oo", W, "oh" end.
  Small: "ee", most consonants. Closed: M, B, P. Lip on teeth: F, V.
- **Anatomical limit:** at 38 px the jaw's lowest edge reaches the chin line; from about 42 px it crosses
  onto the neck (the rejected 50 px look). So the stages are 34, 36 and 38 px, all on curve 2, next to
  what Todd reviewed (34 px, curve 1).
- **Test line** (`tools/speech/fixtures/dippa-range.*`): "Ha ha! Dozlo, look at that apple! / Oh, wow. Who wants
  a blue balloon? / Me, me! Please, please, pick me! / Five fluffy yellow feathers, all for you."
  Stand-in voice: espeak-ng through `espeakng-loader` (`tools/speech/tts/espeak_tts.py`). Rhubarb misread this
  robotic voice (most M/P contacts lost), so the test cues come from espeak's own phoneme timing mapped by
  `tools/speech/phonemes.py`. Production keeps Rhubarb on real recordings.
- Render: `python3 -I tools/speech/stages.py tools/speech/fixtures/dippa-range.json tools/speech/fixtures/dippa-range.wav OUT`
  (about 70 s on 2 cores). Peaks: before 29 px (this line has real "ah"s), curve 2: 34 / 36 / 38 px.

**Round 3 (Dec 16): Todd picked the 34 px cap.** Winner pass in `winner/` (deterministic preview, not native):

- `winner-ooh.mp4`, `winner-pip.mp4`: 34 px jaw with gaze (viewer +0.35 home, look left, look up-right),
  three blinks (lid 35/75, closed ×2 on eyes_giggle like the rig, 75/35/10) and a head tilt (+0.10, −0.08 rad),
  all from `tools/speech/attention.py` (one pure function of time shared with the native route). Eyes are
  rebuilt from `art/eye_kit/duck` with the vector apertures; the tilt rotates a soft head mask about the neck,
  so a faint line can show at the neck in the preview only.
- `pip-compare.mp4`, `pip-compare-half.mp4`: original vs 34 px on a second line: "Pip, bring me my blue boat."
  / held "Ooooooh." / fast "Look, look, a big red ball by the boat!" / 1 s silence. **Stand-in voice:**
  espeak-ng (robotic), Rhubarb 1.14.0 with the dialog text (`tools/speech/fixtures/pip-blue-boat.*`).
  Astra should regenerate it with macOS `say`.
- All four lip contacts (A) in line 2 have samples inside them and every one is closed (0 px). Peak jaw
  16 px; this voice gives no D cue, so the tongue (past ~28 px) does not show in speech yet, only at the cap.
  The held "Ooh" is F: round, 0.30 × 34 = 10 px.

Native winner (Mac): see the command block below (`--winner`).

**Round 2 (Dec 15, evening):** Todd found 16 and 22 px too small (the original open drop is about 50 px).
`preview/` now compares the original, a **28 px** cap and a **34 px** cap. Rounded vowels keep the same
ratio (14/22): 18 px and 22 px. The painted tongue starts to show past about 28 px of drop. In this line the widest moment is the rounded "Ooh" (18 / 22 px), so the tongue
shows on the face sheet's 28 and 34 px columns, not in the clip. Round 1 (16 vs 22 px) is kept in `preview-16-22/`.

| Track | Unique drawings | Peak jaw | Largest step between samples |
| --- | --- | --- | --- |
| cap 28 | 15 | 18 px ("Ooh", rounded) | 11 px |
| cap 34 | 15 | 22 px ("Ooh", rounded) | 15 px |

## Round 1

Dec 15, 2026. Records against `ENG-FACE` and `ART-EYES`; both probes stay partial. No production rig
change, no capability promotion. The 12 Hz body, attention and handoff fixtures are untouched.

**Evidence level:** everything under `preview/` is a deterministic 2D preview, composited on PR 16's
native Dippa rest frame. It is **not** native Rive evidence. The native route below is written and
dry-run against a stub `rive`, but has not run on Rive 1.14.1 yet.

## What changed

- **Probe cue table fixed.** `tools/native/probe.py` and `bill_render.py` had their own
  `XABCDEFGH → 1,0,1,…` table, with A (lips closed) and B (slightly open) swapped against
  `remotion-studio/src/lib/rhubarb.ts`. Both now use `tools/speech/cues.py`, which reads the studio
  adapter itself. The production mapping is unchanged. `bill_render.py --legacy` rebuilds the old clip;
  the PR 16 render is archived at `baseline/bill-talk-pr16-12hz.mp4`.
- **Shallow jaw family** (`tools/speech/jaw.py`). Rest pixels above the traced seam are locked
  (tested ≤1/255; jaw 0 returns the rest PNG byte for byte). The lower jaw is the rest drawing's own
  mandible lowered column by column along the painted wide-open profile, corners anchored, rim
  thickness kept. The painted cavity from the approved open pose shows through at its own depth, so
  the tongue stays hidden in ordinary speech. Rounding narrows the opening about its centre; the upper
  bill never changes. 0–22 px at 1 px steps × round 0, 0.5, 1 (round capped at 14 px; the family now runs to 34 px). Same
  142 × 141 canvas and `placement.json` (−35.423, 14.808, 0.75819, rotation 0).
- **Curve compiler** (`tools/speech/curve.py`, `speech-curve-1`). Compiles the whole cue list once in
  absolute time into two curves, jaw and round. Targets are fractions of the cap: X/A 0, B 0.18,
  C 0.52, D 0.85, E 0.45, F 0.30, G 0.16, H 0.26; E round 0.5, F round 1. Vowels under 100 ms peak lower.
  One anchor inside every cue. Smoothstep between anchors, with no overshoot and no history. Openings
  start 50 ms early, releases ease over 75 ms, and A contacts hold exactly closed over the whole cue.
  Line overrides take cue, jaw, round and strength over a recorded time range.
- **"Ooh" override:** Rhubarb heard the opening "Ooh" as D (wide). Line-local override
  `0.03–0.17 s → jaw 0.75 × cap, round 1` (so 12 px at cap 16, 14 px at cap 22). Other D cues are untouched.
- **Sampling:** 30 samples/s, 120 unique sample times, 30 fps encode, audio onset 1 s. Nearest
  registered drawing after sampling; only the pairs the clip uses are emitted, in stable
  (round, jaw) order (`preview/mapping.json`).

## Review files

| File | What |
| --- | --- |
| `preview/compare.mp4` | Original (four drawings, studio table) vs cap 28 vs cap 34 (round 1: `preview-16-22/`), face crop + normal shot, same audio |
| `preview/compare-half.mp4` | Same 120 samples, each held 2 frames, audio at half speed |
| `preview/face-sheet.png` | Registered face sheet: jaw 0/6/12/18/22/28/34 × round 0/0.5/1, plus the original four |
| `preview/trace-*.json` | Targets, anchors, sampled curve and picked drawing per sample |
| `baseline/bill-talk-pr16-12hz.mp4` | The PR 16 native clip (12 Hz, A/B swapped), kept as the baseline |

Line: "Ooh, a treasure!" Cues were re-derived with Rhubarb 1.14.0 (Linux) from the audio of PR 16's
`bill-talk.mp4` (`tools/speech/fixtures/`). They match Astra's sequence except one 12 Hz sample.

| Track | Unique drawings | Peak jaw | Largest step between samples |
| --- | --- | --- | --- |
| cap 16 | 11 | 12 px ("Ooh", rounded) | 8 px |
| cap 22 | 13 | 14 px ("Ooh", rounded) | 9 px |

This line never reaches an unrounded D after the override, so the two caps differ only on "trea-"
(7 vs 9–10 px) and "-sure" (7 vs 10 px). It has no lip contact (A). Contacts, gaps, sub-frame and off-grid
cues, line edges, silence, seeks and shuffled reads are covered by `tools/speech/test_speech.py`.
The second line ("Pip, bring me my blue boat", with B/M/B contacts), a held vowel, a fast phrase and
silence come with the winner pass, together with gaze, blink and a head tilt.

Preview cost (cloud, 2 cores): 21 s for 120 three-panel frames, 21 unique composites, 5 s to encode
both clips, 290 KB and 350 KB.

## Tests

    python3 -m unittest discover -s tools/speech -p 'test_*.py'   # 25 tests, incl. node vs rhubarb.ts
    (cd performance-engine && npm test)                            # 87
    (cd remotion-studio && npm run test:rig && npm run typecheck)

## For Astra: native run (Apple Silicon, Rive 1.14.1)

> **Superseded (Dec 16):** these are the round 1-3 commands (34 px, speech-curve-1). For Todd's current pick
> (36 px, speech-curve-2) use `ASTRA_HANDOFF_36px.md` in this folder.

From the repository root of this branch, after the PR 16 bench setup in `docs/native/README.md`
(`build/native/bench` with `out/duck.json` and `public/duck.wav`):

```sh
set -e
python3 -m unittest discover -s tools/speech -p 'test_*.py'
python3 tools/native/speech_render.py build/native/bench/out/duck.json build/native/bench/public/duck.wav --caps 28,34
# winner: 34 px + gaze, blink, tilt on the attention probe's controls, on both lines
python3 tools/native/speech_render.py build/native/bench/out/duck.json build/native/bench/public/duck.wav --winner
say -v Samantha -r 180 -o build/native/bench/public/pip.wav --data-format=LEI16@22050 \
  'Pip, bring me my blue boat. [[slnc 300]] Ooooooh. [[slnc 300]] [[rate 260]] Look, look, a big red ball by the boat! [[slnc 1000]]'
printf 'Pip, bring me my blue boat. Ooooooh. Look, look, a big red ball by the boat!\n' > build/native/bench/out/pip.txt
rhubarb -f json -d build/native/bench/out/pip.txt -o build/native/bench/out/pip.json build/native/bench/public/pip.wav
python3 tools/native/speech_render.py build/native/bench/out/pip.json build/native/bench/public/pip.wav \
  --line pip-blue-boat --frames 270 --winner
python3 tools/native/bill_render.py            # 12 Hz four-drawing clip, now with the studio table
python3 tools/native/bill_render.py --legacy   # optional: rebuilds the PR 16 baseline
```

`speech_render.py` writes `docs/native/speech/native-<line>-<variant>.mp4`,
`native-compare-<line>.mp4` (the preview's framing), `speech-mapping-<line>-<variant>.json` (cache key,
mapping, samples) and `native-timings-<line>*.json` (build/capture seconds, PNG bytes, peak RSS).
`--winner` adds `Rig.head()` (layered eyes, HeadAim) and writes gaze, lids, closure and `headTiltRad` per
sample from `tools/speech/attention.py`; `billShift` stays 0. Each variant is a disposable
project at `build/native/duck-speech-<variant>-<key>`; the key covers sample rate, mapping, art hash,
overrides and curve version. For the capped variants the BeakSolo slots are emptied, and a `SpeechBill` node
at the placement holds only the drawings used, each with its own `speechPoseNN` opacity. Exactly one is 1 per sample.
To use Astra's own cues instead of the re-derived ones, pass `build/native/bench/out/duck.json`, as above.
Please check: every frame matches the preview at the same sample, exact rest at silence, no double
outline at the seam, cold replay identical.
