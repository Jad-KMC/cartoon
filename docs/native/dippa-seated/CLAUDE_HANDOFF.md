# Dippa seated and satchel · Astra section 9 · Dec 18, 2026

Branch `astra/dippa-seated` from main `38ab60a` (Gemini's approved CP0 PR #75). Both halves are native review candidates for moves A16, B14, B15 and P21.

## Native controls

See [controls.json](controls.json). The requested VM block 0:100–109 was occupied by duck image assets. The new properties use 0:83–85, with the reserved 0:80000–84999 object block.

- `posture` (0:83) is an explicit numeric enum: 0 standing, 1 sit down (600 ms), 2 seated idle, 3 stand up (600 ms). Use locomotionState=0. Set 2 after the sit animation and set 0 after stand-up. The standing torso compresses during the bend and switches to Gemini's seated torso, feet and legs. The published seatContact is at artboard y=656. Tail and wing shoulders track the seated pivots; the head, bill, gaze, lids and reach controls continue to work. The seated base stays still with calmIdle=1. Drive the existing breath (0:81, 0..1) for up to 2 px of chest rise.
- `satchelState` (0:84) selects closed (0), check (1), open (2) or bulge (3). Open and bulge include the approved back flap behind the near wing. The worn states share Gemini's original strap registration, with a shorter rig transform while seated.
- `satchel_ground` (0:85) independently toggles worn (0) and set down (1). Use 1 while seated. The ground bag rests at y=656 beside Dippa. The engine can choreograph wing motion using the existing reach controls around the toggle.

All ten copied PNGs match the approved source bytes, including the three v3 front states and v2 back flap.

## Todd review

| Clip | Duration | Review |
| --- | --- | --- |
| [Sit down](sit-down.mp4) | 4 s | A16 descent, foot cut, hip and tail overlap |
| [Seated idle](seated-idle.mp4) | 5 s | B14/B15 seat planted, calm breath |
| [Seated head turn](seated-head-turn.mp4) | 4 s | Frontal bill, viewer gaze, blink, speech and wing reach |
| [Stand up](stand-up.mp4) | 4 s | A16 reverse transition |
| [Satchel states](satchel-states.mp4) | 5 s | P21 closed → check → open with reach → bulge → closed |
| [Satchel set down](satchel-set-down.mp4) | 4 s | P21 worn → beside the seated duck |

[Contact sheet](contact-sheet.jpg) includes the transition, frontal expression, reach and satchel states.

## Art follow-ups for Gemini

- `satchel_ground.png` has a different buckle/button, flap and slack-strap silhouette from the approved worn satchel v3. The change is apparent when the bag is set down. Match the worn bag design in a revision.
- The standing near-wing drawing forms a sharp fold at the inward seated reach (seated-head-turn.mp4, about 3.3 s). A seated bent-wing drawing would give a softer elbow silhouette.
- There is a visible one-frame foot cut at the deepest bend in both directions. A transitional foot/leg drawing could make the roll into the upturned sole continuous.

The approved PNGs are intact. Hip and tail-root overlap remains connected across all 32 inspected sit and stand transition samples, including at the lowest pose.

## Closing checks

- Both Rive verifies: zero errors and warnings. Duck generator reproduces scene.rml byte for byte; all IDs unique.
- Sequential two-matte regression using the guide's pinned helper from fb18c1a: 197/197 duck and 127/127 koala PNGs byte-identical to the previous main baseline recorded in the section 8 review. The rig trees on main are unchanged between that merge and 38ab60a. Against the historical accepted SHA manifest, koala matched 127/127 and duck 173/197. The same 24 walk and walk-cut hashes differ in the prior baseline. No new differences.
- Independent cold runs: all 324 default captures and all 624 native review frames byte-identical. Review clips were seeded in a capture copy, with zero-time advances and pinned warmup. Main's packet attachment still has the prototype stub, so the six reviews used legacy native data writes. All clips are 720×720 at 24 fps.
- Updated P1-SIT, P1-SEATED and P2-P-SATCHEL to built (native candidates); noted ART-DIPPA-KIT follow-ups. Tracker validation passed (119 items, 13 scenes).

Claude: after Todd passes the clips, wire the three controls through bind(), add the appropriate contract entries/statuses and update the move tests. Coordinate any art revisions with Gemini. Refresh the Claude dashboard from the merged tracker.json; Astra has no dashboard artifact connection in this chat. Full-scene ENG-TEST remains gated on the move reviews.
