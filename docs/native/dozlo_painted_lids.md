# Dozlo painted blink lids — status and native check

Status: **preview for Todd's approval. Not wired in Rive.** ART-EYES stays partial.

## What is in the kit
- `art/eye_kit/koala/painted_lids/source/` — Astra's package as delivered (paint.png, fit.cjs, README, coverage.json, review.png). `keys/` holds the six key PNGs.
- `art/eye_kit/koala/painted_lids/{open,worried}/{near,far}_lid_005..100.png` — 20 steps per eye on the original 4x canvas (656×456 open, 664×428 worried). Place at scale 0.25 with the same registration as the expression's eye layers. Split at the canvas midline; canvas not trimmed. Near = screen left.
- `painted_lids/lids.json` — curve version, paint/mask hashes, key check, per-step coverage, first-segment timing map.
- Generator: `python3 -I tools/eye_kit/koala_painted_lids.py art/eye_kit/koala <dir with mask_opening_*_4x.png>` (the masks are the Gemini brief masks, hashes in lids.json).

## How the steps are made
The fur is sampled at the same paint coordinates at every step (Astra's fit.cjs field evaluated continuously), so the pattern never slides and no keys are crossfaded. 0→25→50%: the edge curve, tilt and line thickness interpolate between the fitted keys (the first segment is re-timed so coverage grows evenly). 50→100%: the edge descends onto the relaxed arc while its line thins and fades at the ends, and the lower field rises to meet it behind the arc. At 25, 50 and 100% the output reproduces Astra's keys (max alpha diff 0, max RGB diff 1).

## Draw order
white → pupil (clipped) → painted lid step (clipped) → rim → brows. At 100% hide white and pupil; the closed lid alone covers the widened rimUnmix clip (checked: every pixel of the clip region is alpha 255). Laugh keeps its own arcs; sleepy and Dippa unchanged. The old procedural lids stay in the kit as a fallback.

## Checks done (2D preview)
- 0 near-white pixels in the eye region at 95% and 100% for open and worried at gazes viewer (−0.35, 0), far left, far right, up and down.
- Step sheet and video: `/mnt/project-files/koala-duck/dozlo-blink/`.

## For Astra after Todd approves (native)
1. Wire the painted steps in place of the procedural `lid_XX` images for open and worried (same Image x, y as the eye layers, scale 0.25), hide white/pupil at step 20.
2. `rive rive-projects/koala --verify` and `rive rive-projects/duck --verify`.
3. Render the two native attention clips with blinks at rest gaze, viewer gaze (−0.35, 0) and an extreme gaze; compare against the 2D preview frames; check for a white slit at the last step, halos at the rim and any jump between steps 19 and 20.
