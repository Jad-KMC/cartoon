# Gemini brief 2 · Character art for the Episode 1 move list

**Read this after the main brief (`README.md` in this folder).** Everything in the main brief still applies: work only
in `world-kit/`, `gemini/*` branches, PR into `main`, Todd merges, `check_kit.py` must pass, ask Todd before anything
that costs money.

## Why this brief exists

On Dec 17 Todd paused full-scene animation tests. Every Episode 1 move is now built and checked on its own in a short
test clip (Todd's doc "Episode 1 move list and filming guide", move IDs like A16 or V3). Many moves are blocked only
because **character art doesn't exist yet**. Todd's rule: anything that needs new art comes to you. Astra (Rive) rigs
your parts afterwards, and Claude wires them into the engine.

This brief **reorders and extends section 8** of the main brief. The plates and props (Phases 2 and 3) still matter;
the order below says where the character art fits between them.

## Order of work

0. **Gate:** Todd's verdict on Phase 1b (concepts v2, golden variant, Dippa `seated_34` sketch_v2). Apply his notes
   first. If he has already said go, carry on.
1. **Dippa `seated_34`, final** (moves A16, B14, B15; scenes 3, 10, 11, 12, 13). Finish the parts already started in
   `world-kit/characters/dippa/seated_34/` at final quality, per main brief 8.1. Add a second fit preview with her head
   turned to the frontal bill (`art/bill/dippa`, the approved bill) so Todd can see her seated and facing camera.
2. **Phase 2 plate `hollow_int`** (scenes 3, 12, 13: the first scenes that will be re-tested).
3. **Dippa `satchel_states`** (move P21; scenes 4, 6, 7, 8, 12). Moved up from optional: the satchel is used in five
   scenes. Parts: `satchel_open_front` (flap up, dark opening), `satchel_bulge_front` (stretched round as the spoon
   rises), `satchel_check` (flap half open), `satchel_flap_open_back` (the flap's inside, for layering a hand or wing
   reaching in). Same canvas and anchor as the rig's `satchel_front.png`.
4. **Dippa `acc_34R`, `rear_34`, `front`, `side`** in that order (moves V1, V2, V3, V4), exactly as main brief 8.2
   rows 2–5.
5. **New: Dozlo views** (moves V2, V3, V4; scenes 4, 5, 11, 13). See the section below.
6. **New: two small extras.** See below.
7. Then the rest of Phase 2 (plates) and Phase 3 (props) as the main brief orders them.

One PR per numbered step is a good size. Each ends with `check_kit.py` passing and the contact sheet updated.

## Dozlo views (new)

Dozlo's rig is a three-quarter **right-facing** cut-out puppet in a teal knitted cardigan with a fair-isle band and
buttons. It already has a drawn **front head** (`dozlo_front_base.png`, `dozlo_front_earL/R.png`,
`dozlo_front_nose.png`) and three-quarter body parts. It has no side, rear or front **body**.

- **Existing parts to match** (all in `rive-projects/koala/assets/` on `main`; read only, don't copy them into
  `world-kit/`): `head_blank_34.png`, `head_blank_front.png`, `dozlo_34_base.png`, `torso_stand.png`,
  `pelvis_sit.png`, `sleeve_left.png`, `sleeve_right.png` (+ `_back` versions), `leg_left.png`, `leg_right.png`,
  `foot_left.png`, `foot_right.png`, `hand_relaxed.png`.
- **References** (in `reference-sheets/` on `main`): `koala_turnaround_master.jpg` (front, side, back),
  `koala_side_profile_rig.jpg`, `koala_rig_body_limbs_34.jpg`, `koala_34_perspective_fix.jpg`,
  `koala_face_hands_sheet.jpg`.
- **Scale:** match the head width of `head_blank_34.png` and the body width of `torso_stand.png`, not screen size.
- **Rules from 8.1 apply:** overlap 20–30 px under every joint, no eyes, no nose on heads (the rig has its own layers;
  exception: the rear head shows only ear backs and fur), same line colour and fur texture as the existing parts, light
  from the upper left. The cardigan pattern must line up across the torso and both sleeves.

| Priority | Set | Parts | Used in |
| --- | --- | --- | --- |
| 1 | `front` | `torso_front` (cardigan open at the top, buttons down the middle), `sleeve_front_left`, `sleeve_front_right`, `leg_front_left`, `leg_front_right`, `foot_front_left`, `foot_front_right`. Reuses `head_blank_front.png` and the front ears and nose. | Goodbye wave to camera (13), direct looks at the viewer |
| 2 | `side` (facing screen right) | `head_side` (no eye, no nose; ear shape seen from the side), `torso_side`, `sleeve_side_near`, `sleeve_side_far`, `leg_side_near`, `leg_side_far`, `foot_side_near`, `foot_side_far` | Changing sides at the creek (5), the walk home (11) |
| 3 | `rear_34` (walking away, toward screen left) | `head_rear_34` (back of the head, both ear backs, a sliver of cheek), `torso_rear_34`, `sleeve_rear_34_near/far`, `leg_rear_34_near/far`, `foot_rear_34_near/far` | Walking away up the trail (4, 11) |

Deliver to `world-kit/characters/dozlo/<set>/` with `parts/`, `parts.json` and `fit_preview.png`, the same format as
Dippa's sets (`docs/handoffs/gemini/schemas/dippa-parts.schema.json`; `set` = the set name above, `view` = `front`,
`side` or `rear34`). Pivots for Dozlo: `neck`, `shoulderL`, `shoulderR`, `elbowL`, `elbowR`, `hipL`, `hipR`, `kneeL`,
`kneeR`, `ankleL`, `ankleR`. If the checker only looks at `characters/dippa/`, extend it to check `characters/dozlo/` too.

**Opposite three-quarter (V1) for Dozlo:** before painting anything, check whether simply mirroring the current
three-quarter parts looks right (the cardigan buttons and fair-isle band may give it away). Put a mirrored fit preview
in `world-kit/characters/dozlo/mirror_check.png` and say in the PR whether a repaint is needed. Don't repaint it
unless Todd asks.

## Two small extras (new)

- **Dozlo's eye in the mail slot (move E13, scene 1).** Add to the `hollow_ext` insert `insert_slot`: layers that sit
  behind the flap opening, showing one enormous sleepy koala eye and a little grey fur around it, in four states:
  `slot_eye_open`, `slot_eye_half`, `slot_eye_droop` (the eye a little lower in the slot, lid heavy),
  `slot_eye_closed`. Match the style of the rig's eye art (`rive-projects/koala/assets/eyes_open.png`,
  `eyes_sleepy.png`, and the `open_*` / `*_lid_*` layers). Same canvas as `insert_slot_door.png`.
- **Red leaf draped over Dippa's beak (move E12, scene 4).** Add a state `draped` to the `red_leaf` prop: the same leaf
  bent across a bill, with a `beakAnchor` point. Paint it against the approved bill (`art/bill/dippa` on `main`) so
  it fits, but deliver only the leaf.

## Not yours

Don't animate anything, don't touch `rive-projects/`, `remotion-studio/`, `performance-engine/`, `tools/`, `art/` or
`reference-sheets/`. Water ripples, the butterfly, the bee, the falling leaf and other effects are not in this brief.

## Tracker

Rows: `ART-DIPPA-KIT` (steps 1, 3, 4), `BG-INT` (step 2), `ART-DOZLO-VIEWS` (step 5, new), `BG-INSERTS` (slot eye),
`PR-LEAVES` (draped leaf). Follow the main brief's section 11 for updating `tracker.json` and `STATUS.md`.
