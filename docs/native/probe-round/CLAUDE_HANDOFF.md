# Astra 8 · Native probe render round

Dec 17, 2026 · `astra/probe-round` · Capture base `e3b44c2` (PR #70 merged); PR 71 tracker update reconciled before opening the review.

## Part 1 · Path copy and prop contact

Both rigs used the native legacy capture route. PR #68 was still open when the round began, so packet timing was gated. `eng_test.json` was captured once with the existing calibration (`--no-reach-solve`), and the short excerpts were rendered at 1920 × 1080, 30 fps from that same validated capture. The full 40-second scene remains paused for review. The pencil was already held at scene start, and the feather is the sole pickup and handoff in this scene.

[Part 1 contact sheet](contact-sheet.jpg) · [Measurements](measurements.json)

| Clip | Source time | Native evidence |
| --- | --- | --- |
| [A14 path copy](A14-path-copy-legacy.mp4) | 0–4.5 s | Dippa enters walk at 1.1 s, 600 ms behind Dozlo, but remains at x=290 in the compositor. Planted-foot drift reaches 32.8 scene px. |
| [B11 pencil stroke 1](B11-pencil-stroke-01.mp4) | 0–4.8 s | Early stroke, including 12.53 px pencil-center step at 1.0 s. |
| [B11 pencil stroke 2](B11-pencil-stroke-02.mp4) | 4.8–9.6 s | Mid-stroke, including 9.68 px step at 7.033 s. |
| [B11 pencil stroke 3](B11-pencil-stroke-03.mp4) | 9.6–14.4 s | End of stroke, including 3.25 px step at 10.633 s. |
| [P3 feather pickup](P3-feather-pickup.mp4) | 18.6–23.0 s | Support pickup at 20.0 s, with a 59.80 px center jump at 20.6 s. |
| [B13/P5/P7 feather handoff](B13-P5-P7-feather-handoff.mp4) | 23.2–27.8 s | Contact at 24.6 s and transfer at 25.4 s. Largest center step 0.69 px. |

### Measurements at actual display-frame time

| Event | Largest center step | Largest sprite-corner step | 6 px center criterion |
| --- | ---: | ---: | --- |
| Feather pickup, 20.0–20.8 s | 59.80 px | 78.27 px | Fails |
| Feather handoff, 24.6–25.4 s | 0.69 px | 1.45 px | Meets target |

Measurement uses the compositor's `heldProp()` drawing pose from the validated native socket results, including its sprite origin, rotation, mirrored scale and the world fallback. Event windows include one display frame on either side. These are 1920 × 1080 scene pixels. The longest connected planted orange foot run in the A14 capture moved 41 native artboard px (32.8 scene px at scale 0.8). The planned 90 px/s mirrored walk translation would nearly cancel that drift during stable middle stances.

Todd can use the clips for creative review. Claude should connect the resolved A14 placement to the compositor (`EpisodeComposition.tsx` currently samples the original `characters.duck` keyframes), examine the P3 reach/action transition at 20.6 s, and check B11 pencil contact, including the jumps at 1.0 s and 7.033 s. Preserve the smooth handoff when correcting pickup and contact. The 6 px result only establishes the measured handoff motion criterion.

## Part 2 · Episode 1 move review

PR #70 merged before planning and capture. All 32 probe plans completed with zero errors. Every printed capture command completed, and independent manifest/result validation covered 65 native passes and 8,130 captured PNGs. The reach solver used a separate scratch calibration copy for each move. Review evidence is 32 individually verified 4.0–5.0 s, 1920 × 1080 clips plus the 135.5 s [MoveReel](MoveReel.mp4) (4,065 frames, 30 fps).

Todd: open the [move review checklist](../moves/REVIEW.md) for individual clip links and enter pass/fail one move at a time. The [capture results](move-results.json) record all native pass counts and diagnostics.

| Move | Diagnostic |
| --- | --- |
| `ENG-IK` | Reach solve stopped improving after round 2; worst 15.9 px (74 of 148 full-reach samples missed the 3 px tolerance). |
| `P1-ATTACH` | Reach solve stopped improving after round 2; worst 16.4 px (80 of 160 misses). |
| `P1-GRIP` | Planner `W_REACH_UNLEARNED` on Dozlo R at 2050 ms; reach solve stopped improving after round 2, worst 27.8 px (53 of 121 misses). |
| `P2-D-DRAW` | Reach solve converged on round 3, worst 2.1 px. |
| `P2-D-EARLIFT` | PR #70 supplies a placeholder clip while the ear action awaits performance schema exposure; existing creative approval is recorded in PR #63. |

Claude should stage or recalibrate the three out-of-reach moves and supply the missing ear action before requesting another native review as appropriate. Todd owns the creative decisions. The move capture report demonstrates successful capture, with the reach warnings above.

## Closing checks

- Rive CLI verified both production projects with **0 errors and 0 warnings**.
- Default regression through the acceptance guide's pinned two-matte helper (`fb18c1a`) matched Dozlo 127/127 and Dippa 173/197 accepted PNGs. Using main's current helper, Dozlo matched 127/127 and Dippa 167/197. The historical Dippa walk/release differences (24 with the pinned helper, 30 with current main) reproduce PR #68's baseline report. Historical hash equality therefore remains incomplete. The mismatch filenames are in [QA summary](qa-summary.json).
- Cold replay matched all 324 default PNGs byte for byte across independent sequential passes. A14 also matched all 273 captured files (270 PNGs and 3 JSON records) on cold replay. The ENG-TEST capture was performed once as requested.
- Six Part 1 clips, one contact sheet, 32 individual move clips, and the reel are in this folder. [Controls](controls.json) is an empty inventory because this section creates no native inputs.
- The Episode 1 tracker and generated status accompany this evidence. Claude should refresh the visual tracker from the updated JSON; the artifact dashboard upload and database tools are unavailable in this session.

## Todd review · Dec 18, 2026

Todd passed 20 of the 32 move clips and failed 12. His exact feedback and the individual verdicts are in the [move review checklist](../moves/REVIEW.md) and Episode 1 tracker. The failed items wait for Todd’s reference videos: 13 demonstrations in total, including two giggle variants. The earlier PR #63 ear-lift approval stands; the new whole-body-wiggle placeholder failed. Claude and Astra should use the references to correct and rerender the failed moves, while completing the independent technical tasks recorded on the seven broader approved items. Refresh the visual tracker from the updated JSON.
