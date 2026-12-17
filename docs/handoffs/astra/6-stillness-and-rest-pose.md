# Section 6 · Stillness, rest pose and the no-clip review reel

**Fresh chat? Read [README.md](README.md) first (2 minutes), then only this file.** Don't search the whole repository:
every file you need is named below.

- **Start:** now. Nothing waits on another section.
- **Branch:** `astra/stillness` from the latest `main`. **Output folder:** `docs/native/stillness/`.
- **Reserved ids:** view-model `0:80`–`0:89`, objects `0:70000`–`0:74999` (free on both rigs today). Sections 4 and 5
  ids stay untouched.
- **Move IDs** come from Todd's Episode 1 move list (Claude Doc "Episode 1 move list and filming guide"): this section
  covers F1–F4 and the native half of F5, the seated arm, plus review clips for moves that need no reference video.

## Goal (Todd)

The 40-second test failed partly because "they wiggle so much: it looks like the memes of people mimicking a Grand Theft
Auto character where they're constantly bouncing," and "I don't like that Dozlo's resting arm is as bent as it is."
Make both characters able to **stand and sit still** like real people, with the resting arm hanging naturally. Then
render short clips of the moves that already exist, on the calm base, so Todd can pass them one by one.

Full 40-second scenes are paused. Every move now gets its own 3–5 s test clip; the 40 s scene runs again only after every
move in it passes.

## What is wrong, measured (Claude, Dec 17, from the RML and the ENG-TEST video)

The engine's channels are smooth and slow. The bounce comes from the rigs' stock loops:

1. **Dozlo seated still runs the standing idle underneath.** `docs/native/seated/controls.json` says to keep
   `locomotionState` 0 while seated, so `idle_stand` (`rive-projects/koala/production.rml.in` line ~1977, id `0:800`,
   120 frames at 60 fps = 2 s) keeps playing: PelvisBone x 360 → 354 → 360 → 365 (11 px), y 514 → 519, TorsoBone ±0.018
   rad, HeadBone ±0.025 rad. The Posture layer keys only PelvisBone y, so the sideways sway survives. On screen his head
   swings about 19 px every 2 s while he sits.
2. **A second, faster sway on Dozlo while he draws:** his head shifts back and forth about twice a second (roughly 13
   frames per cycle at 30 fps) during the pencil strokes in the first 12 s of ENG-TEST. The planned `reachRX/RY` inputs
   move smoothly and slowly (about 1.4 px per 33 ms, one direction), so this comes from the native side. **Find it**:
   render a seated stroke with the standing idle removed and see if it's still there (a constraint on HeadVisual or
   TorsoVisual, IK pull, a state-machine blend restarting, or replay cadence).
3. **Dippa's idle is a 2 s metronome.** `idle_talk` in `rive-projects/duck/build_duck_v3_rml.py` (~line 482, id `0:500`,
   48 frames at 24 fps): pelvis y 504 ↔ 508, head −0.04 … +0.03 rad, tail ±0.16 rad, wing targets 6 px, all nonstop
   and in sync.
4. **Dozlo's bent resting arm.** In `rive-projects/koala/build_koala.py` (Posture layer, ~line 175) the paw targets move
   `514 + y*.84` while the pelvis moves `514 + y`. Seated, the pelvis drops 46 px but the paws only 38.6 px, so the
   shoulder is 132.5 px from the paw on a 142 px arm (UpperArm 79 + Forearm 63) and the elbow folds about 40°.
   Standing, the same arm is 141.7 / 142 px, nearly straight.

## Build

**A. Calm idle bases (F1, F2).** Add a calm idle for each rig, chosen by a **new** view-model input in your reserved range
(suggested `calmIdle`, 0 = legacy, 1 = calm, default 0 so every accepted render stays byte for byte). Calm idle:

- 5–6 s cycle; hips about 2 px, torso and head under 0.01 rad; no visible loop point (offset the channels' periods so
  they don't all peak together).
- Breathing is the only steady motion (see C). Feet locked (F6 check: planted foot under 2 px).
- Dippa: tail and wings still. Keep the old wag as a separate one-shot accent (a new input or a `locomotionState` value
  in your range is fine) so the engine can cue it.

**B. Seated base (F3).** While `posture` is 1–3, Dozlo must not inherit the standing sway: hold PelvisBone x, TorsoBone
and HeadBone at neutral underneath the seated poses when `calmIdle` is 1 (or always for posture ≥ 1, if that leaves
every default render unchanged: posture defaults to 0). Then fix the fast stroke sway from point 2.

**C. Breathing (native half of F5).** Dozlo already has `breath` (id `0:71`, up to 3 px). Check it reads as a slow chest
rise when driven 0 → 1 → 0 over about 4 s, standing and seated. Give Dippa the same kind of `breath` input in your range
(about 2 px, chest and shoulders only). Claude drives both from the mixer afterwards.

**D. Resting arm (F4).** Change the seated paw factor from `.84` to `1.0` (or rest the free paw on the thigh, whichever
looks more natural against the seated pelvis art). Pass: resting elbow bend under 20°, elbow pointing back, not out.
Standing rest stays as it is. This changes only seated renders (no accepted default render is seated).

**E. Review reel of moves that need no reference video.** On the calm base, render one 3–5 s clip per move for Todd to
pass or fail. Each clip: the move once on an empty plate, then once more; a plain title card with the move ID and its
pass check (title card for the test only). Moves:

| ID | Move | Rig | Pass check |
| --- | --- | --- | --- |
| F1 | Calm standing idle, 10 s | Dozlo | head under 3 px apart from breathing, no visible loop |
| F2 | Calm standing idle, 10 s | Dippa | same, tail still |
| F3 | Seated idle 10 s, then 5 s of strokes | Dozlo | head under 3 px over the whole clip |
| F4 | Seated, resting arm | Dozlo | elbow bend under 20° |
| H2 | Gaze sweep (left, right, up, down, back to centre) | Dozlo | pupils land, no wall-eye |
| H4 | Two blinks | Dozlo | full close, no flash |
| E3 | Happy, giggle, worried, sleepy faces, 1 s each | both | each reads at phone size |
| E6 | Yawn | Dozlo | reads as a yawn |
| E10 | Slow contented blink | Dozlo | slow close, hold, slow open |
| B6 | Dabble, tail up beak down | Dippa | reads as a duck dabbling |
| B9 | Giggle | Dippa | body shakes a little on the laugh |

Also **E9 (Dozlo ear lift)** if it's cheap: the ears are separate parts (`dozlo_34_earL.png`, `dozlo_34_earR.png`, and
front versions in `rive-projects/koala/assets/`). A small rotation lift and settle per ear is enough. Skip it if it
needs new art, and say so.

Render the reel at 1280×720 through Remotion if the composition route is easy; raw capture frames on a plain backdrop
are fine for this section.

## Rules

- Default values reproduce accepted renders byte for byte (README closing list). The calm idle must be **opt-in**.
- Don't change `performance-engine/`, `remotion-studio/src/`, `capture.cjs`, the contract, the head, eyes, lids, brows,
  bill or mouth. Don't mark anything verified.
- **Not in this section:** Dippa's walk (A1). It waits for Todd's waddle reference video (clip W1). Don't touch
  `waddle_walk`.
- No new art generation. If a fix needs art, stop and list it in `docs/native/stillness/missing-art.md`.

## Where to look (all on `main`)

| What | Path |
| --- | --- |
| Dozlo template and generator | `rive-projects/koala/production.rml.in` (`idle_stand` 0:800), `build_koala.py` (Posture, breath, lean) |
| Dippa generator | `rive-projects/duck/build_duck_v3_rml.py` (`idle_talk` 0:500, `axis('bodyLean', …)` ~line 808) |
| Seated controls and stroke | `docs/native/seated/controls.json`, `stroke.json`, `tools/native/seated_stroke.cjs`, `seated_regression.cjs` |
| ENG-TEST scene (for the stroke sway) | `remotion-studio/src/episodes/eng_test.json`, `npm run capture:eng-test` |

## Checks before showing Todd

- Both `--verify` runs clean; default regression byte for byte; cold replay identical.
- For F1–F3: print the per-frame head-centre track (px) over the 10 s and its peak-to-peak range in the clip folder.
  A test pattern that snaps between extremes is not the real motion.

## Review files (`docs/native/stillness/`)

One mp4 per move ID above (`F1.mp4`, `F3.mp4`, …), `reel.mp4` with all of them back to back, `head-tracks.json`,
`controls.json` (every new input: name, property id, type, neutral, range, units, sign, notes), `CLAUDE_HANDOFF.md`
(what changed, what the fast stroke sway turned out to be, what Claude should wire), and `missing-art.md` if needed.

Then the README closing list: tracker items `P1-SEATED`, `P1-SIT` and `D-IDLE`/`P-IDLE` notes, branch
`astra/stillness`, one PR against main.
