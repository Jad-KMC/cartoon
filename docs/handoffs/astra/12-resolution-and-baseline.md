# Section 12 · Resolution test and a clean Dippa baseline

**Fresh chat? Read [README.md](README.md) first (2 minutes), then only this file.** No image generation, no rig changes.

- **Start:** now. Safe to run alongside sections 10 and 11 (it changes no rig files).
- **Branch:** `astra/res-and-baseline` from the latest `main`. **Output folder:** `docs/native/res-and-baseline/`.
- **Items:** `PIPE-RES`, `ENG-QA`.

## Part A · Resolution test (PIPE-RES)

Both artboards are 720 × 720. Episodes are 1920 × 1080, and close-ups scale the rigs up. Find out where they go soft.

1. Render the same three close-ups natively at 720, 1440 and 2160 (Rive render scale, not upscaling afterwards):
   Dozlo head and shoulders talking, Dippa head with the frontal bill talking, Dozlo's paw holding the pencil.
   3 s each.
2. Crop each to the same on-screen framing a 1920 × 1080 close-up would use and put them side by side (`res-compare.mp4`,
   `res-compare.png` with 200 % zoom insets on eyes, fur edge, bill edge and paw).
3. Note which source PNGs are the limit (the art itself, not Rive) and their pixel sizes, so Todd can decide whether any
   parts need higher-resolution art. Measure render time per frame at each size.

## Part B · Clean Dippa baseline (ENG-QA)

Sections 7b, 8 and 9 each report the same 24–30 historical Dippa walk/release PNGs that no longer match
`docs/production-qa/sha256.txt`, and section 9's bandana reorder changed 143 default renders on purpose. Every later
section needs one trusted baseline.

1. For each of the 24 walk/release mismatches, find which commit first changed it (bisect over the duck rig history with
   the pinned helper) and say why (art, rig, or helper).
2. Write a new manifest `docs/production-qa/sha256-2026-12-18.txt` for both rigs from current main (keep the old one;
   never overwrite), with a short `BASELINE.md`: commit, helper used, and every intended change since the old manifest
   (bandana reorder, satchel, calm idle) linked to its PR.
3. Update the README's "Every section ends the same way" step 2 text **only in your PR description** as a proposal;
   Claude edits the README after Todd agrees.

## Don't

Change rigs, capture scripts, `performance-engine/`, or PR #68's branch.

## Finish

README closing list (verify, cold replay; regression is this section's subject). Tracker notes on `PIPE-RES` and
`ENG-QA`. `docs/native/res-and-baseline/CLAUDE_HANDOFF.md`.
