# Section 10 · Dippa's other views: turn her around

**Fresh chat? Read [README.md](README.md) first (2 minutes), then only this file.** No image generation in this section.

- **Start:** after PR #80 merges. Gemini's Dippa view art came in with PR #73; PR #80 replaced the satchel layers in all
  four views with the approved pouches (Todd approved #80 on Dec 18 and closed Gemini's competing #79, so ignore any
  `acc_34R` `_v2` files if you see them).
- **Branch:** `astra/dippa-views` from the latest `main`. **Output folder:** `docs/native/dippa-views/`.
- **Ids:** take the next free view-model block on the duck rig (section 9 found `0:100`–`0:109` taken by image assets and
  used `0:83`–`0:85`). Use objects `0:85000`–`0:89999`. Say which ids you used in the handoff.
- **Moves:** V1 opposite three-quarter (P3-OPP34), V3 front (P3-FRONT), V2 rear three-quarter (P3-REAR34), V4 side
  (P3-SIDE), and the turns between them (P3-TRANS). Scenes 4, 5, 11, 13.

## Inputs (read only)

`world-kit/characters/dippa/<set>/parts/*.png` + `parts.json` + `fit_preview.png` for `acc_34R`, `rear_34`, `front`,
`side`. Use the satchel files exactly as PR #80 left them (same filenames, new art, attachment coordinates updated in
each `parts.json`; straps run from Dippa's right shoulder to her left hip). PR #80 notes that the rear preview masks a
detached fragment of the existing torso: check that in the rig and list it if it shows. Plan notes: `docs/multi_angle_rig_plan.md` (multi-artboard vs one artboard with view swaps; your call, explain
it). Existing rig: `rive-projects/duck/` (generator `build_duck_v3_rml.py`).

## Do

1. **A `view` control** on the duck rig: 0 = current three-quarter left (default, byte-identical), 1 = three-quarter right
   (mirrored body with `acc_34R` bandana and satchel, which are painted already mirror-correct: don't flip them),
   2 = front, 3 = rear three-quarter, 4 = side (bare torso + side accessories; reuse existing head side art if the rig
   has it, otherwise list what's missing).
2. Per view, make what applies keep working: gaze, blinks, bill and speech on views with a face; wings and reach where
   the art allows; `satchelState` and `calmIdle`/breath everywhere. List anything that can't work in a view (for
   example, no bill on the rear view) in `controls.json` notes.
3. **Turns.** A short turn between neighbouring views (34L → front → 34R, 34L → rear34) that hides the swap: a 2–3 frame
   squash or a head-first, body-follows swap. Accessories must never jump sides (Todd's P3-TRANS note).
4. **Clips** (3–5 s each): every view holding still with a blink; Dippa turning a full circle (34L → front → 34R →
   rear34 → 34L); front view goodbye wave; side view walk-past if walking works in side view (if not, say so). One
   contact sheet with all five views side by side at the same scale.

## Checks before showing Todd

README closing list. `view` = 0 must reproduce the accepted renders byte for byte (compare against section 9's baseline,
since the bandana reorder changed the defaults). Scale check: head width matches across views within 3 %.

## Don't

Repaint Gemini's parts (list problems; Gemini fixes them as `_v2`), touch Dozlo, change `performance-engine/`, mark
anything verified.

## Finish

README closing list, `controls.json`. Tracker: `P3-OPP34`, `P3-FRONT`, `P3-REAR34`, `P3-SIDE`, `P3-TRANS` (Dippa half;
note that Dozlo's views wait for Gemini CP6–CP8). `docs/native/dippa-views/CLAUDE_HANDOFF.md`.
