# Handoff for Astra: Dippa talking mouth, Todd's pick = 36 px on speech-curve-2

Dec 16, 2026. You are starting fresh, so this note tells you where everything lives. **You do not need
to search the whole repository.** Read only the files listed below.

## What Todd decided

- Dippa's lower jaw opens to a **36 px cap** (source px on the 142 × 141 bill canvas), driven by the
  **new sound table `speech-curve-2`**. This replaces the earlier 34 px pick. 34 px looked like it
  "barely moved" because the old table (`speech-curve-1`) only let "ah" reach the cap, so speech peaked
  at about 16 px.
- The opening is capped by anatomy: at 38 px the jaw's lowest edge reaches the chin line, and from about
  42 px it crosses onto the neck. That was the rejected 50 px look. **Never go above 38 px.**
- The approved bill angle (turnaround-cut bill, rotation 0, `placement.json`) and Dippa's approved gaze stay
  exactly as they are.

Sound table (fraction of the cap, `tools/speech/curve.py` → `FRACTION_V2`):

| Shape | Sounds | Jaw at 36 px |
| --- | --- | --- |
| D | "ah" (father, Dozlo, wants, start of "wow"/"five", stressed "a") | 36 px, tongue shows |
| C | "eh", "a", "uh" | 26 px |
| E | "aw", "er", look (half round) | 20 px |
| H | L | 16 px |
| F | "oo", W (round) | 13 px |
| B | "ee", most consonants | 8 px |
| G | F, V | 4 px |
| A, X | M B P, rest | 0 px (closed) |

## Read only these

| Path | Why |
| --- | --- |
| `docs/native/speech/README.md` | Round 4 section at the top only. **Ignore its older "For Astra: native run" block**: those are the superseded 34 px / curve-1 commands (`--winner` alone still means 34 px) |
| `docs/native/speech/stages/` | What Todd reviewed: `stages.mp4`, `shape-sheet.png`, `trace-v2-36.json` (the per-sample truth) |
| `tools/speech/curve.py` | `speech-curve-2` table and `compile_line(..., version=)` |
| `tools/speech/jaw.py` | The jaw drawing family (any jaw 0–38, round 0/0.5/1) |
| `tools/speech/phonemes.py` | Sound → shape table used for the test line |
| `tools/speech/fixtures/dippa-range.*` | Test line: `.ssml` text, `.wav` stand-in voice, `.json` cues |
| `tools/native/speech_render.py` | The native route; now takes `--curve` and `--winner-cap` |
| `art/bill/dippa/` | Approved bill drawings + `placement.json` (do not edit) |
| `docs/native/README.md` lines 25–40 | Bench setup (`build/native/bench`) if it is not on the Mac already |
| `docs/episodes/ep01_tracker/HANDOFF.md` + `tracker.json` | Claim and log against `ENG-FACE` |

Do not touch: `rive-projects/duck` (no production rig change in this step), `remotion-studio/src/lib/rhubarb.ts`
(production cue mapping), `performance-engine/`, the 12 Hz fixtures, `production-qa.sh`.

## What to do

Branch: PR 21 (`claude/project-thread-bfenh0`, based on `main`; PR 19 is already merged into main).
Check it out, then from the repository root. Always pass `--winner-cap 36 --curve speech-curve-2`:

```sh
set -e
python3 -m unittest discover -s tools/speech -p 'test_*.py'      # 27 tests

# 1. Native render of Todd's pick on the test line (stand-in voice and cues already in the repo)
python3 tools/native/speech_render.py tools/speech/fixtures/dippa-range.json tools/speech/fixtures/dippa-range.wav \
  --line dippa-range --frames 420 --winner --winner-cap 36 --curve speech-curve-2

# 2. Same line with a natural macOS voice, cues from Rhubarb (fine on a real voice)
b=build/native/bench
say -v Samantha -r 175 -o $b/public/range.wav --data-format=LEI16@22050 \
  'Ha ha! Dozlo, look at that apple! [[slnc 400]] Oh, wow. Who wants a blue balloon? [[slnc 400]] Me, me! Please, please, pick me! [[slnc 400]] Five fluffy yellow feathers, all for you.'
printf 'Ha ha! Dozlo, look at that apple! Oh, wow. Who wants a blue balloon? Me, me! Please, please, pick me! Five fluffy yellow feathers, all for you.\n' > $b/out/range.txt
rhubarb -f json -d $b/out/range.txt -o $b/out/range.json $b/public/range.wav
python3 tools/native/speech_render.py $b/out/range.json $b/public/range.wav \
  --line dippa-range-say --frames 450 --winner --winner-cap 36 --curve speech-curve-2
```

Outputs land in `docs/native/speech/` as `native-<line>-winner.mp4`, `speech-mapping-<line>-winner.json` and
`native-timings-<line>-winner.json`. Set `--frames` to cover the audio plus about 1.5 s (30 per second).

## Checks before showing Todd

- Run 1 matches `docs/native/speech/stages/trace-v2-36.json` sample for sample (same jaw/round pick).
- Every M/B/P contact is fully closed; silence is the exact rest drawing.
- No double outline at the seam; the jaw never crosses the chin line; bill angle unchanged.
- Cold replay gives identical frames.
- Rhubarb on the `say` voice should now produce real D cues ("ah"). Note how many and where.

## Then

Give Todd both clips (run 2 is the one that matters, since it has a real voice). **Only after he approves the native
clip** does 36 px + `speech-curve-2` move toward the production rig. That is a separate, explicit step. Log your
handoff in `tracker.json` (`ENG-FACE`) when you stop.
