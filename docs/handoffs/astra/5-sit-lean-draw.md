# Section 5 · Sit, seated idle, lean, pencil grip

**Fresh chat? Read [README.md](README.md) first (2 minutes), then only this file.** Don't search the whole repository:
every file you need is named below.

- **Start:** now for parts A and B. Part C (the drawing stroke) waits until section 4's PR merges.
- **Branch:** `astra/seated` from the latest `main`. **Output folder:** `docs/native/seated/`.
- **Tracker items:** `P1-SIT`, `P1-SEATED`, `P1-LEAN`, `P2-D-DRAW` (grip only), `P1-TWOHAND` (note only).
- **Runs alongside section 4** (see README "Running 4 and 5 at the same time"). You own body poses; section 4 owns reach,
  grip drawings and sockets. Use only your reserved ids.

## Already done and approved (don't redo, don't ask Todd again)

- **Both production rigs are on `main`:** Dozlo = `rive-projects/koala` (template `production.rml.in` + generator
  `build_koala.py`, drawn front / right three-quarter head via `headYaw`), Dippa = `rive-projects/duck`
  (`build_duck_v3_rml.py`).
- **Verified controls:** gaze, lids and brows on both rigs; viewer gaze Dippa (+0.35, 0), Dozlo (−0.35, 0); Dippa resting
  bill and 36 px mouth. Evidence: `docs/native/dippa-attention/`, `docs/native/dozlo-production/`.
- **Dozlo head-turn rule:** a front ↔ three-quarter swap needs both lids at 20 for three frames at 24 fps. Keep that working
  while seated.

## Why

ENG-TEST opens with **Dozlo sitting at a low table, drawing, his eyes following the pencil tip** (FINAL_PLAN section 7,
0–15 s). Todd also wants a reusable pose system, sitting first. This is the first batch of new body poses.

## Build

**A. Dozlo seated (required for ENG-TEST).** `sit_down` and `stand_up` one-shots and a `seated_idle` loop with gentle
breathing, chosen through `locomotionState` (new values, existing values unchanged) or a new input. Expose `breath` (0..1
chest rise) if the torso allows it. Seat and feet stay planted while arms and head move. The `crouch` action in
`production.rml.in` is the closest existing pose; reuse the limb IK.

**B. Lean.** A continuous `bodyLean` (−1..1, positive toward the facing direction) on both rigs, standing and seated, if
the torso chain allows it. Otherwise `lean_forward` / `lean_back` actions, and say so in `controls.json`.

**C. Pencil grip (after section 4 merges).** A seated right-hand grip that holds a stubby pencil, picked through section 4's
`gripR` input (add a key if none of the nine fits), plus a short drawing stroke driven by section 4's `reachR*` controls.
**Don't add a new socket:** the pencil is a separate prop the compositor draws on the measured `gripR` socket, and Claude
computes the tip from the pencil's own geometry. Measure `gripR` with section 4's `socket-probe.cjs` while seated.

**D. Dippa seated: skip.** ENG-TEST doesn't need it, and no sheet has seated duck art.

If a pose needs art the rig doesn't have (folded legs, seat contact, a seated far arm), **stop at the cleanest range** and
list it in `docs/native/seated/missing-art.md` with a screenshot. Claude prepares free references; **no paid image
generation without Todd's OK**.

## Where to look on GitHub (all on `main`)

| What | Path |
| --- | --- |
| Dozlo rig | `rive-projects/koala/production.rml.in` (see `crouch`, id 0:917), `build_koala.py`, `check_milo.py`, `assets/` |
| Dippa rig (lean only) | `rive-projects/duck/build_duck_v3_rml.py`, `check_pip.py` |
| Reach code and socket method | section 4's PR (`socket-probe.cjs`), then `tools/native/probe.py`, `transfer.py` |
| Film beats | `docs/performance_engine/FINAL_PLAN.md` section 7, `ENG-TEST` notes in `docs/episodes/ep01_tracker/tracker.json` |

## Character sheets and art

- **Seated body:** `reference-sheets/koala_rig_body_limbs_34.jpg` (top right: seated pelvis, legs forward). It is **already
  cut** as `rive-projects/koala/assets/pelvis_sit.png` (326×236) and is not used by the generator yet. Free, start here. It is
  drawn fairly frontal, so check it against the three-quarter torso (`torso_stand.png`).
- **Silhouette and lean:** `reference-sheets/koala_side_profile_rig.jpg`, `koala_turnaround_master.jpg`,
  `koala_34_perspective_fix.jpg`; for Dippa's lean `duck_side_profile_rig.jpg`, `duck_turnaround_master.jpg`.
- **Hands:** `reference-sheets/koala_face_hands_sheet.jpg`, `assets/hand_grip.png`, `hand_grip_thumb_front.png`.
- **Pencil:** no sheet has one. Claude makes it (`PR-PENCIL`). Use a plain grey placeholder bar about 60 × 10 px in your
  review and label it as a placeholder.
- **Table and cushion:** come with the hollow interior (`BG-INT`, Claude). Use a flat seat line in the review.

## Checks

- Every existing default and action unchanged byte for byte (README closing list, default regression).
- Seat and feet stay within 1 px through `seated_idle` and the drawing stroke.
- Cold replay identical.

## Don't touch

`performance-engine/`, `remotion-studio/src/`, `capture.cjs`, head, eyes, lids, brows, bill, mouth, and section 4's reach,
grip and socket code (use it, don't change it). Don't edit the contract or mark anything `verified`.

## Review files (`docs/native/seated/`)

`dozlo-sit.mp4` (stand → sit → seated idle 6 s → drawing stroke with the measured `gripR` socket overlaid → stand),
`lean.mp4` (both rigs, standing and seated), `sheet.png`, `controls.json`, `CLAUDE_HANDOFF.md`, and `missing-art.md` if
needed. Parts A and B can go in a first PR if section 4 is still open; part C follows in a second.
