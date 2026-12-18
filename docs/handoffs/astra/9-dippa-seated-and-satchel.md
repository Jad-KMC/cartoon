# Section 9 · Dippa sits: rig Gemini's seated parts and satchel states

**Fresh chat? Read [README.md](README.md) first (2 minutes), then only this file.**

- **Start:** after Todd passes Gemini's `seated_34` parts (`world-kit/characters/dippa/seated_34/fit_preview.png` and
  `fit_preview_front_bill.png`). The satchel half waits for Gemini's `satchel_states` checkpoint (CP0) to merge; do the
  seated half first if it hasn't.
- **Branch:** `astra/dippa-seated` from the latest `main`. **Output folder:** `docs/native/dippa-seated/`.
- **Reserved ids:** view-model `0:100`–`0:109`, objects `0:80000`–`0:84999`. Check they are free on the duck rig first;
  if not, take the next free block and say which in the handoff.
- **Moves:** A16 (Dippa sits down and stands up), B14, B15 (seated on the cushion and by the puddle), P21 (satchel
  open, check, bulge). Scenes 3, 6, 10, 11, 12, 13.

## Inputs (read only)

- `world-kit/characters/dippa/seated_34/parts/*.png` + `parts.json` (pivots `neck`, `shoulderL/R`, `hipL/R`, `tailRoot`,
  `bandanaAnchor`, `satchelAnchor`, `seatContact`; sizes match the rig's part scale).
- `world-kit/characters/dippa/satchel_states/` (after CP0): `satchel_open_front`, `satchel_bulge_front`,
  `satchel_check`, `satchel_flap_open_back`, same canvas and anchor as `satchel_front.png`.
- Rig: `rive-projects/duck/` (`build_duck_v3_rml.py`, `prep_duck_assets.py`, `scene.rml`).

## Do

1. **Seated body.** Copy the parts into `rive-projects/duck/assets/` (keep Gemini's names). A `seated` posture that swaps
   the standing torso, legs and feet for the seated set, keeps the existing head, wings, bandana and tail, and puts
   `seatContact` on the floor. Transition sit ↔ stand over 0.5–0.7 s (Dippa is quicker than Dozlo's 0.6 s sit). Head
   yaw, gaze, blinks, bill and wings must keep working while seated.
2. **Calm base while seated.** No sway: reuse section 6's `calmIdle` (0:80) and breath (0:81) on the seated body.
3. **Satchel states.** A satchel state control (0 closed, 1 check, 2 open, 3 bulge) that swaps the front layer, with
   `satchel_flap_open_back` behind a wing for reach-in. `satchel_ground` as a separate toggle for the satchel set down
   beside her while seated.
4. **Clips** (3–5 s each): sit down, seated idle 5 s, seated head turn to camera with the frontal bill, stand up,
   satchel closed → check → open → bulge → closed (standing), satchel set down while seated. One contact sheet.

## Checks before showing Todd

README closing list. Default regression byte for byte: every new control at its neutral value must reproduce the
accepted renders. No gap at any joint during the sit (check the overlap at the hips and tail root at the lowest point).

## Don't

Repaint Gemini's parts (list problems in the handoff instead; Gemini fixes them as `_v2`), change Dozlo, change
`performance-engine/` or the contract statuses, go above 38 px on the jaw.

## Finish

README closing list, `controls.json` for the posture and satchel controls. Tracker: `P1-SIT`, `P1-SEATED` (Dippa half),
`P2-P-SATCHEL`, `ART-DIPPA-KIT` (note). `docs/native/dippa-seated/CLAUDE_HANDOFF.md`.
