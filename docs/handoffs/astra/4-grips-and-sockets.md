# Section 4 · Production grips, reach and sockets

**Fresh chat? Read [README.md](README.md) first (2 minutes), then only this file.** Don't search the whole repository:
every file you need is named below.

- **Start:** now. Sections 1–3 are merged on `main` (PRs #27, #30, #31–#34).
- **Branch:** `astra/grips` from the latest `main`. **Output folder:** `docs/native/grips/`.
- **Tracker items:** `P1-GRIP`, `P1-ATTACH`, `ENG-IK`, `ENG-PROBE-XFER` (follow-up), `PIPE-PROPS` (native half).
- **Runs alongside section 5** (see README "Running 4 and 5 at the same time"). You own reach, grip drawings and sockets;
  section 5 owns body poses. Use only your reserved ids.

## Already done and approved (don't redo, don't ask Todd again)

- **Both production rigs are on `main`:** Dozlo = `rive-projects/koala` (template `production.rml.in` + generator
  `build_koala.py`, drawn front / right three-quarter head turn via `headYaw`), Dippa = `rive-projects/duck` (generator
  `build_duck_v3_rml.py`, head yaw/tilt, 36 px mouth on `beakPhoneme` 7–91, resting bill at 7).
- **Verified controls (Todd approved Dec 16, contract marks them `verified`):** gaze, lids and brows on both rigs; Dippa
  `browDrop` = 16; viewer gaze Dippa (+0.35, 0), Dozlo (−0.35, 0). Evidence: `docs/native/dippa-attention/`,
  `docs/native/dozlo-production/` (`attention-probe.mp4` in each).
- **The transfer matrix (Todd approved):** `docs/native/matrix/transfers.mp4`. It ran on **diagnostic copies** of the old rigs
  (generated marker projects, right grips only, probe mode only). Peak shared contact error 0.69 px; the limit is 4 px at
  1280×720. Nothing from it is in the production generators yet. That is this section.

## Why

Claude's engine already handles any number of props and handoffs (`performance-engine/src/props.ts`, `heldPropPose`), and
the compositor will draw held props from **measured sockets**. It needs those sockets on every captured sample from the
**production** rigs, for both hands. ENG-TEST needs: Dippa picks up and presents one prop, hands it to Dozlo, and Dozlo
holds a pencil (seated, in section 5).

## Build (both production generators)

1. **Reach as production controls.** View-model numbers `reachRX`, `reachRY`, `reachRWeight` and `reachLX`, `reachLY`,
   `reachLWeight` (artboard px, weight 0..1), driving the existing limb IK (`HandTarget` on Dozlo, `WingTarget` on Dippa)
   through the TranslationConstraint strength binding you proved in the matrix (property key 172). Weight 0 must reproduce
   the accepted renders **byte for byte**. When the weight goes back to 0 the arm returns to the underlying action while that
   action keeps playing (no pop). The diagnostic version is `rig.reach()` in `tools/native/probe.py`.
2. **Grip drawings, both hands.** The nine-key closure set `gripKey0..8` you verified for the right hand (see
   `tools/native/matrix.py` and `docs/native/matrix/keys.png`). The 36 key PNGs are committed in
   `rive-projects/{koala,duck}/assets/grip_keys/` (`{actor}_body0..8`, `{actor}_front0..8`). They are the output of
   `remotion-studio/scripts/grip-keys.cjs` on the base cuts, a deterministic pixel warp, the same bank the approved
   matrix used. That is not new art; you may re-run the script. Make them made selectable by **one number per side** (`gripR`,
   `gripL`, 0..8) instead of nine one-hot inputs. Add the left hand. The legacy `handPose` input on Dozlo keeps working.
3. **Socket markers** `gripR` and `gripL` in both production rigs. Same method as `tools/native/transfer.py` `mark()` /
   `socket()`: two 7 px squares 24 px apart, rendered only in a separate marker replay, never in the beauty pass. Put the
   measuring code in a new `remotion-studio/scripts/socket-probe.cjs` that exports
   `measure(manifest, pass, workDir) -> (sample) -> {sockets}` returning results v1 shape (below). Test it from a small script
   of your own. **Claude wires it into `capture.cjs`**, so don't edit `capture.cjs`.
4. **Built-in prop sprites.** Dozlo's feather and Dippa's triangle stay working on the legacy `heldBy` route. Add one input
   that hides them for scenes that draw props separately (FINAL_PLAN: no duplicate native sprites). Default = shown.

### Results format (what `measure` returns)

`{sockets: {gripR: {x, y, rotation}, gripL: {x, y, rotation}}}` in **720 artboard px, unmirrored** (rig-local, before any
flip), `rotation` in **radians**, clockwise from +x (+y is down, so this is `atan2(dy, dx)` as in `transfer.py` `socket()`), along the marker pair. Socket names are rig suffixes, not screen sides.
Results files also need `calibration.revision` (the rig RML hash) when sockets are present. Read
`performance-engine/src/results.ts` (`validateResults`, `socketAt`) and the mock example in
`performance-engine/fixtures/results/handoff/` before you write it.

## Where to look on GitHub (all on `main`)

| What | Path |
| --- | --- |
| Dozlo production rig | `rive-projects/koala/production.rml.in`, `build_koala.py`, `check_milo.py`, `assets/` |
| Dippa production rig | `rive-projects/duck/build_duck_v3_rml.py`, `check_pip.py`, `assets/` |
| Approved matrix and method | `docs/native/matrix/README.md`, `report.json`, `weights.json`, `keys.png`, `anchors.png` |
| Diagnostic code to promote | `tools/native/probe.py` (`reach`), `transfer.py` (`mark`, `socket`, `configure`), `matrix.py` (grip keys), `grip_projects.py`, `run_matrix.sh` |
| Marker capture in Node | `remotion-studio/scripts/grip-probe.cjs`, `grip-keys.cjs` |
| Engine side (read only) | `performance-engine/src/results.ts`, `src/props.ts`, `contract/rig-contract.json` |
| Acceptance numbers | `docs/performance_engine/FINAL_PLAN.md` section 6 |

## Character sheets and art

- **Dozlo hands:** `reference-sheets/koala_face_hands_sheet.jpg` (row 2: relaxed, wave, point, C-grip, cup, thumbs up). Cut
  drawings already in `rive-projects/koala/assets/`: `hand_grip.png`, `hand_grip_thumb_front.png`, `hand_cup.png`.
- **Dippa wings:** `reference-sheets/duck_wing_hands_overalls.jpg`, `duck_rig_body_limbs_34.jpg`. Cut drawings:
  `rive-projects/duck/assets/wing_arm_grip.png`, `wing_arm_grip_thumb_front.png`, `wing_cup.png`.
- **Left hands:** no sheet has separate left-hand grips. Start from the right-hand drawings mirrored (free). If the far hand
  reads wrong at three-quarter, stop, take a screenshot and list what's missing in `docs/native/grips/missing-art.md`. Claude
  prepares references for free; **no paid image generation without Todd's OK**.
- **Test props:** `rive-projects/koala/assets/blue_feather.png` and the daisy from `reference-sheets/props_learning_nature.jpg`
  (what the matrix used). There is no pencil on any sheet; Claude makes it (`PR-PENCIL`). You don't need it here.

## Checks

- Reach: weight 0 → 0.5 → 1 → 0 while idling and while waving, both sides, both rigs. Weight 0 is byte-identical.
- Sockets: marker vs measured socket on 12 samples per rig and side. Max error **≤ 1.5 px** (matrix got 0.69 px), well under
  the 4 px contact limit.
- Cold replay identical (separate clean output folders).
- The README's closing list (verify, default regression, controls.json, tracker, PR, CLAUDE_HANDOFF.md).

## Don't touch

`performance-engine/`, `remotion-studio/src/`, `capture.cjs`, the head, eyes, lids, brows, bill and mouth layers, and the
verified controls. Don't mark anything `verified` or edit the contract; Claude does that after Todd reviews. Body poses
(sit, lean, breath) belong to section 5.

## Review files (`docs/native/grips/`)

`reach.mp4` (both rigs, both sides, weight sweep while idling and waving), `sockets.png` (marker vs measured overlay, 12
samples), `report.json` (max socket error per rig and side, regression results), `controls.json` (every new input:
`{name, propertyId, type, neutral, range, units, sign, notes}`), `CLAUDE_HANDOFF.md`, and `missing-art.md` only if needed.
