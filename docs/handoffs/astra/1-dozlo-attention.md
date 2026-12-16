# Section 1 · Dozlo attention: painted blink, head turn, talking check

Read [README.md](README.md) first (shared context). Branch: `astra/dozlo-attention` from `origin/production/milo` for the rig
work; evidence and tracker changes go in the PR against main. Output folder: `docs/native/dozlo-attention/`.

Dec 16, 2026. Pull `main` for the tools and eye kits (`tools/native/probe.py` builds disposable projects for the blink
clips); do rig edits for the head turn on the branch from `origin/production/milo`.
**Do not search the whole repository.** Read only the files listed below.

## What Todd decided today

- **Dozlo's look-at-viewer gaze is approved at (−0.35, 0)**, the value in `docs/native/koala.mp4`. Dippa's stays (+0.35, 0).
- **Dozlo's painted blink (2D) is approved** (Dec 15). It is on main in `art/eye_kit/koala/painted_lids`.
- **Transfer matrix approved** (`docs/native/matrix/transfers.mp4`).
- The engine core (mixer, timing, personas, many props) is on main. Do not edit `performance-engine/` or
  `remotion-studio/` in this step.

## Three jobs, in this order

### 1. Dozlo's painted blink in Rive
Read: `docs/native/dozlo_painted_lids.md` ("For Astra" section), `art/eye_kit/koala/painted_lids/lids.json`.
- Wire the 20 painted steps per eye for **open** and **worried** in place of the procedural `lid_XX` images
  (same Image x, y as the eye layers, scale 0.25). Hide white and pupil at step 20. Laugh, sleepy and Dippa unchanged.
  Keep the procedural lids as a fallback.
- Check: white slit at the last step, halo at the rim, jump between steps 19 and 20.

### 2. Dozlo's head turn and tilt (same as Dippa's bacda74, for the koala)
Read: `docs/production-qa/dippa.md` on `origin/production/pip` (your own Dippa notes) and
`rive-projects/koala/` on `origin/production/milo` (0795ce1).
- Add `headYaw` (−1 three-quarter left, 0 front, +1 three-quarter right) and `headTilt` (−1 up, 0 level, +1 down)
  to Dozlo, blended independently, same sign conventions as Dippa. **Default must reproduce the accepted renders
  byte for byte** (Dozlo faces screen-right today, so check which yaw value is his current default and record it).
- Eyes keep independent gaze on top of the turn (Todd approved headTurn parallax with independent gaze).
- Only the front hemisphere. No new painted art: if a turn needs art Dozlo doesn't have (e.g. far ear, nose side),
  stop at the largest clean range and list the missing art instead.
- Work on `astra/dozlo-attention` from `origin/production/milo`, not on main. Section 3 brings that rig to main.

### 3. Dozlo talking check (no new art)
Dozlo's mouth is the existing 7 swaps (`mouthPhoneme` 0–6: smile, ah, oh, ee, frown, blow, yawn).
- Render one line through Rhubarb with a macOS voice (e.g. `say -v Alex -r 165 'Hmm. Slow and see. Look, a bee is having breakfast.'`)
  with blinks and the viewer gaze in the same clip, at normal speed.
- Just report: do the swaps read as talking, any pops or seams, does the mouth stay attached during the head turn.
  Todd will decide if Dozlo needs a jaw pass like Dippa's. Do not build one now.

## Verify before showing Todd
- `rive rive-projects/koala --verify` and `rive rive-projects/duck --verify`: zero errors and warnings.
- Default regression: Dozlo's accepted PNGs match byte for byte (same method as your Dippa 197-PNG check).
- Cold replay gives identical frames.
- One review clip per job (blink at rest / viewer / extreme gaze; head sweep with gaze held on viewer; talking line),
  plus one contact sheet of the head sweep.

## When you stop
Follow `docs/episodes/ep01_tracker/HANDOFF.md` "When you stop". Log under `ART-EYES` (blink), `P1-HEAD` (Dozlo half),
`ENG-PROBE-ATTN`, and add the talking result to `ENG-FACE` notes. Keep them `partial` until Todd reviews the clips.
Do not mark any control verified in `performance-engine/contract/rig-contract.json`; Claude does that after Todd's review.
