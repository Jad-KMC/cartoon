# Section 5 · Sit, seated idle, lean, pencil grip

Read [README.md](README.md) first (shared context). Start after section 3 is merged (section 4 can run in parallel if you
keep to different generator functions). Branch: `astra/seated` from `main`. Output folder: `docs/native/seated/`.
Tracker items: `P1-SIT`, `P1-SEATED`, `P1-LEAN`, `P2-D-DRAW` (grip only), `P1-TWOHAND` (note only).

## Why
ENG-TEST opens with **Dozlo sitting at a low table, drawing, eyes following the pencil**. Todd also wants a reusable pose
system, gaze and sitting first. This is the first batch of new poses.

## Build
1. **Dozlo (required for ENG-TEST)**: `sit_down` and `stand_up` one-shots, `seated_idle` loop with gentle breathing (it can
   carry the `breath` channel if you expose it: 0..1 chest rise), and a seated right-hand **pencil grip** with a `tip` socket
   (same marker method as section 4). His seat and feet stay planted while the arm draws. Use existing limb IK where possible.
2. **Lean**: a continuous `bodyLean` (−1..1, positive toward the character's facing direction) on both rigs, standing and
   seated, if the torso chain allows it; otherwise `lean_forward`/`lean_back` actions and say so in `controls.json`.
3. **Dippa**: `sit_down`, `seated_idle`, `stand_up` only if the art supports it cleanly; ENG-TEST does not need Dippa seated.
4. If any pose needs art the rig does not have (folded legs, seat contact, a seated far arm), **stop at the cleanest range
   and list the missing art** with a screenshot. Claude can prepare reference art. No paid generation without Todd's OK.

## Read only these
The two production generators on main; `reference-sheets/koala_rig_body_limbs_34.jpg`, `koala_side_profile_rig.jpg`,
`koala_face_hands_sheet.jpg` (and the duck equivalents only if doing step 3); the `crouch` action in the koala generator
(closest existing pose to sitting); `docs/handoffs/astra/4-grips-and-sockets.md` for the socket method.

## Review (`docs/native/seated/`)
`dozlo-sit.mp4` (stand → sit → seated idle 6 s → draw stroke with the pencil tip socket overlaid → stand), `lean.mp4`
(both rigs), `sheet.png`, `missing-art.md` if any. Then the README's closing list.
