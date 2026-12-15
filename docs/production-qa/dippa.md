# Dippa · continuous head controls

Use the numeric properties on DuckRigVM. The existing action, outfit, emotion and speech indices are unchanged.

| Property | −1 | 0 | +1 | Default |
| --- | --- | --- | --- | --- |
| headYaw | three-quarter left | front | three-quarter right | −1 |
| headTilt | up | level | down | 0 |

Both axes interpolate independently. Preserve the default yaw when a shot omits it. PIPE-BIND still needs to forward both numbers through bind() on production/pipeline. The reference sheet covers the front hemisphere only.

## Review

| outfitId | Up | Level | Down | Expressions | Actions |
| --- | --- | --- | --- | --- | --- |
| 0 · both | [up](dippa-0-up.jpg) | [level](dippa-0-level.jpg) | [down](dippa-0-down.jpg) | [face](dippa-0-face.jpg) | [body](dippa-0-action.jpg) |
| 1 · bandana | [up](dippa-1-up.jpg) | [level](dippa-1-level.jpg) | [down](dippa-1-down.jpg) | [face](dippa-1-face.jpg) | [body](dippa-1-action.jpg) |
| 2 · satchel | [up](dippa-2-up.jpg) | [level](dippa-2-level.jpg) | [down](dippa-2-down.jpg) | [face](dippa-2-face.jpg) | [body](dippa-2-action.jpg) |

The [additional pitch sweep](dippa-pitch.jpg) samples nine tilt values across seven intermediate yaw settings for beakPhoneme 6. Its rows show yaw and columns show pitch.

Run `python3 rive-projects/duck/build_duck_v3_rml.py`, `python3 rive-projects/duck/check_pip.py` and `python3 rive-projects/duck/head_qa.py` with Rive 1.14.1, Metal and Pillow. The last command generates 660 native frames under build/head and refreshes these contact sheets.

For default regression, replay the 197 commands for screenshots from check_pip.py through the two-matte capture helper at production/pipeline fb18c1a. Compare the resulting PNGs by basename with docs/production-qa/sha256.txt at production/master-qa 0afa0a3. Raw Metal captures have an opaque charcoal background and cannot be compared directly to that transparent set.

## Findings

Both projects verified with zero errors and warnings. All 197 accepted Dippa PNGs matched byte for byte in the final sequential replay. A concurrent diagnostic run had a matte mismatch, so use separate runs for comparison.

Reviewed all 660 frames in the sheets. No mesh tears, detached brows, drifting eye placements across phonemes or missing outfit pieces were visible. The pucker has a softened, doubled inner contour around frontal yaw as the two readings of the same painting overlap. Open bills retain some left-facing asymmetry on right turns. Pitch moves the features and crest but does not reveal a newly painted underside or independently redirect the pupils. Suggested art follow-up is a frontal pucker, matched right-facing open bills and up/down pupil and underside details. No source art was repainted.
