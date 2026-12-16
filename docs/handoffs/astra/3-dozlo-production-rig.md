# Section 3 · Dozlo's production rig on main, with attention

Read [README.md](README.md) first (shared context). Start after Todd has reviewed section 1's clips.
Branch: `astra/dozlo-production` from `main`. Output folder: `docs/native/dozlo-production/`.
Tracker items: `PIPE-MERGE` (koala half), `P1-GAZE`, `P1-HEAD`, `P1-VIEWER` (Dozlo halves), `ART-EYES`, `ENG-FACE` (brows).

## Why
Main still has the starter koala. The accepted Dozlo rig lives on `origin/production/milo` (0795ce1) and section 1 adds
his head turn on `astra/dozlo-attention`. The engine needs one production Dozlo on main with the same kinds of controls as
Dippa after section 2.

## Steps
1. **Stage the accepted koala on main** exactly the way commit 13b869d staged the duck: only `rive-projects/koala` from
   `origin/production/milo` at 0795ce1, plus section 1's head-turn commits from `astra/dozlo-attention`. Leave every other
   path alone. Record the staged revisions in `docs/native/dozlo-production/CLAUDE_HANDOFF.md`.
2. **Eye layers in the generator** (same shape as Dippa's section 2): `gazeX`, `gazeY`, `lidL`, `lidR` (0 = open … 20 =
   closed) using the **painted** lids in `art/eye_kit/koala/painted_lids` for open and worried (`docs/native/dozlo_painted_lids.md`:
   scale 0.25, draw order, step 20 hides white and pupil). Sleepy keeps its own lid; laugh stays a swap (gaze unavailable).
   Dozlo faces screen-right: his screen-left eye is the near eye (anatomical R). Viewer = (−0.35, 0).
3. **Brows**: `browL`, `browR`, same convention as Dippa (vertical offset about ±6 source px + small rotation).
4. **Talking**: keep the existing 7 mouth swaps unless Todd asked for a jaw pass after section 1. If he did, stop and
   ask Claude for a `speech-curve` plan first.

## Read only these
`docs/handoffs/astra/1-dozlo-attention.md` and its results in `docs/native/dozlo-attention/`; `art/eye_kit/koala/manifest.json`,
`apertures.json`, `painted_lids/lids.json`; `docs/native/dozlo_painted_lids.md`; `tools/native/probe.py` (eye build and
`head()`); the koala generator on `origin/production/milo`; your section 2 duck generator diff as the pattern.

## Review clips (`docs/native/dozlo-production/`)
`gaze.mp4` (3×3 sweep at rest, while talking, while turning), `blink.mp4` (rest, viewer, extreme; worried → blink → worried),
`brows.mp4`, `sheet.png`. Same checks as section 2. Then the README's closing list. Accepted koala PNGs must still match
byte for byte with every new control at its default.
