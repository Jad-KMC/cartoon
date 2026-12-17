# Probe · F5 breathing, H7 gaze lock, H15 moving look target

**Fresh chat? Read [README.md](README.md) (shared context), then only this file.** Nothing here changes a rig.

- **Start:** after PR #56 (`astra/stillness`, calm idles + Dippa `breath`) **and** this PR are on `main`. If #56 is not
  merged yet, run on a local branch that merges `astra/stillness` into this PR's branch (`claude/project-thread-tuvxlv`):
  the contract is pinned to your rig commit `1d243f4`, so it needs those inputs.
- **Branch:** `astra/gaze-breath-probe` from `main`. **Output folder:** `docs/native/gaze-breath/`.
- **Mode:** probe only. Nothing here is verified; don't mark anything verified.

## What Claude built (engine + Remotion, no rig changes)

| Move | What | Scene in `remotion-studio/src/episodes/gaze_breath_probe.json` |
| --- | --- | --- |
| H7 | `mixer: {"gazeLock": true}`. The eyes carry the part of a look the head can't show (Dozlo's `headTurn` is not lowered; Dippa's `headYaw` only turns toward camera), same-target gaps under the release time are bridged, and a planner check warns when a held look misses by more than 0.05 gaze units. | `gaze_lock_off` (old behaviour, for comparison) and `gaze_lock_on` |
| H15 | Look targets `{"kind":"fx","id":…}` (follows Gemini's `evaluateWorldFx`, the same function that draws the effect) and `{"kind":"path","keys":[{ms,x,y}…]}`. | `track_butterfly` |
| F5 | `mixer: {"calm": true}` writes your `calmIdle` = 1 whenever `locomotionState` is 0 (seated postures included) and lowers `breath` (Dozlo `0:71`, Dippa `0:81`): a slow cosine (Dozlo 4.6 s, 0..0.8; Dippa 3.4 s, 0..0.7), a fuller inhale before each line, let out while speaking. | `calm_breath` (10 s, no other acting) |

Staging is the approved ENG-TEST geometry (Dozlo seated x486, Dippa x810, scale 0.8).

## Run

```sh
cd remotion-studio
npm run test:rig                 # must pass first (includes scripts/gaze-breath.test.cjs)
npm run capture:gaze-probe       # node scripts/capture.cjs src/episodes/gaze_breath_probe.json --mode=probe
npm run render:gaze-probe        # Remotion composition GazeBreathProbe -> out/gaze_breath_probe.mp4
```

Render **through Remotion** (the butterfly is drawn by the composition's world FX layer, not the rig).

## Pass checks for Todd

| Clip | Pass |
| --- | --- |
| `H7-off-on.mp4` (`gaze_lock_off` then `gaze_lock_on`, or side by side) | With lock on, both pairs of eyes stay on the other character for the whole 7 s, including the gap at 3.8–4.3 s; no drift toward the viewer. |
| `H15.mp4` (`track_butterfly`) | Both follow the butterfly through the flight, the landing, the circle and the exit; pupils never stick, snap or go wall-eyed. |
| `F5.mp4` (`calm_breath`) | Only a slow chest rise of 1–3 px on both; no other motion beyond blinks and small eye wander; no double breathing on seated Dozlo. |

## Measure and report

- **Clock budget (your section 7 finding).** `breath` adds one changing write per sample on both rigs. With calm on,
  check that the calm idle and the blinks keep their real-time speed; report the native ticks per display frame you
  measure, so Claude can budget it in the engine with the section 7 fix.
- **F5:** per-frame chest-marker track (px) for each rig and its peak-to-peak range, in `head-tracks.json` style.
- **H7/H15:** a few stills with the pupils and the target, and anything that looks wrong at the eye envelope edge.
- If `calmIdle` should **not** stay 1 during any locomotion the adapter treats as rest, say which.

## Deliver

`docs/native/gaze-breath/`: the three mp4s, `tracks.json`, `CLAUDE_HANDOFF.md` (what passed natively, the clock numbers,
anything Claude should change). One PR against `main`. Don't edit `performance-engine/`, `remotion-studio/src/`, the
contract or the rigs. Tracker: add a log entry only.
