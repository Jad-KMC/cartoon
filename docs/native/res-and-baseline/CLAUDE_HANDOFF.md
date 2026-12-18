# Astra section 12 · Resolution and baseline · 2026-12-18

Branch `astra/res-and-baseline`, based on `main` at `a0745c4` (PR #68 merge). Section 12 concerns native evidence, with the existing production rigs and pipeline preserved.

## Todd review · PIPE-RES

- [Three-second native comparison](res-compare.mp4) (24 fps, 1920 × 1080 comparison canvas).
- [Comparison contact sheet](res-compare.png) with 200% insets from the actual 1920 × 1080 close-up crops. Columns show 720, 1440 and 2160 native viewport pixels.
- [Measurements and source asset dimensions](resolution-measurements.json).

Rive CLI 1.14.1 captured both authored 720 artboards directly at 720 × 720, 1440 × 1440 and 2160 × 2160 with `--fit=contain`. Each shot has identical control inputs, pinned calm initialization, zero-time advances and six Metal warmup draws. The nine 72-frame sequences use a controlled speech cycle or a still seated pencil grip. The on-screen 16:9 crop is fixed in artboard coordinates across resolutions: Dozlo face and shoulders 640 × 360, Dippa frontal bill 480 × 270, and Dozlo paw 256 × 144. Compositing resamples each crop to the same 1920 × 1080 framing for the still/insets and to the side-by-side panel size for the video.

The paw itself is rendered natively at every size. The existing pencil art and front grip key are composited on the measured native `gripR` socket with the same calibration as `held-props.ts`. The pencil and front overlay have their own source texture resolution, which is visible in the close-up. No new creative assets or controls were needed.

## Source art limits

| Close-up | Limiting source PNGs (full canvas dimensions) | Notes |
| --- | --- | --- |
| Dozlo face | `dozlo_front_base.png`, `dozlo_front_nose.png` and `dozlo_front_earL/R.png`, 444 × 286; eye rim/white/pupil `open_near_*` and `open_far_*`, 164 × 114; `mouth_ah.png` 91 × 61, `mouth_ee.png` 94 × 60, `mouth_oh.png` 40 × 58 | The near eye white has only 48 × 50 occupied source pixels and the pupil 33 × 36. Head base art scale is 0.84, about 2.5 screen pixels per source texel in this framing. |
| Dippa face | `head_blank_34.png`, 296 × 298; `eye_open_*` layered eyes, 211 × 139; `front_jaw*_r000.png` frontal bill bank, 142 × 141 | The near pupil occupies 42 × 46 px. At this crop the head base's 0.86 rig scale gives about 3.4 screen pixels per source texel. The bill's 0.76 × 0.80 scale gives about 3.0–3.2 screen pixels per source texel. |
| Dozlo paw | `grip_keys/koala_body5.png` and `grip_keys/koala_front5.png`, 150 × 150; `remotion-studio/public/assets/props/eng_test/pencil.png`, 150 × 44 | Body and front key scale 0.44. At this tight crop they reach about 3.3 screen pixels per source texel and the pencil at scale 0.55 reaches about 4.1. |

See [source texture metadata](resolution-measurements.json) for exact dimensions and occupied alpha bounds. Todd can decide which close-up assets merit higher-resolution paint. The larger viewports increase Rive's sampling density while the textures have finite painted detail.

## Resolution findings and timing

The 720 viewport produces visible stair-stepping and softer outlines around the fur, grip and sweater pattern in the close-ups. At 1440 the edge and texture sampling improve, especially the paw. The 2160 viewport adds a smaller improvement on edges. Both eyes and the frontal bill still look soft at 200%, and the painted grip and pencil edges remain texture-limited in the tightest framing. For moderate close-ups, 1440 is a useful quality/cost point. For extreme close-ups, consider higher-resolution source art for the eye elements, Dippa's bill and Dozlo's grip before relying on a 2160 render alone.

Mean steady capture time in milliseconds per output frame, from Rive's PNG completion timestamps (includes native render and PNG encoding, excludes setup and first frame):

| Shot | 720 | 1440 | 2160 |
| --- | ---: | ---: | ---: |
| Dozlo face | 41.7 | 179.7 | 428.6 |
| Dippa face | 38.2 | 172.2 | 404.6 |
| Dozlo pencil grip | 42.4 | 181.4 | 430.2 |

Including CLI setup and six warmup draws, wall time per output frame was 51–53 ms (720), 198–202 ms (1440), and 448–472 ms (2160). These are this Mac's sequential native capture times. All 648 native PNGs matched the independent cold replay byte for byte.

## Clean Dippa baseline · ENG-QA

- [New dated manifest](../../production-qa/sha256-2026-12-18.txt) and [provenance](../../production-qa/BASELINE.md), with 324 PNG basenames and all 324 identical on an independent cold replay.
- [Per-file bisect evidence](baseline-evidence.json). All 24 historical Dippa walk/release-to-walk differences first appeared in `147eaa3` (PR #53); its direct parent matched 197/197. The waddle animation changed with the assets and pinned capture helper held constant. Calm idle and seated/satchel defaults each changed 0. The later bandana reorder (PR #76) changed 143 frames, including 16 of the original 24 mismatches. Current main matches the pre-existing manifest in 127/127 Dozlo and 46/197 Dippa PNGs.

Claude: following Todd's approval, update the shared Astra closing regression step and the QA harness to use the dated baseline and pinned helper. Continue the existing tailWag/packet follow-ups and keep ENG-TEST paused until the move reviews pass. Refresh the Claude tracker dashboard from the merged tracker.json; the dashboard tools are unavailable here.

## Closing checks

- Both Rive verify commands passed with 0 errors and 0 warnings.
- Default regression: all 324 dated baseline hashes matched an independent cold replay. Native resolution comparison cold replay: 648/648 identical.
- Review comparison MP4, contact sheet, measurements and empty `controls.json` are in this folder.
- Tracker `PIPE-RES` is built pending Todd's review. `ENG-QA` remains partial pending baseline acceptance and prior pipeline follow-up. Tracker check passed with 119 items, 13 scenes and 76 log entries.
