# Section 7b · Packet capture handoff

Branch `astra/packet-capture`, native captures based on main `672fc19` (PR #62), then fast-forwarded to `a31a1af`.

## Changes

- `remotion-studio/scripts/packet/attach.cjs` inserts the section 7 prototype's `ScriptAsset` and `ScriptedDrawable` into the temporary source, with two unique ids supplied by the fixture. The asset immediately precedes the artboard and the drawable is its first child. The fixture is ready for opt-in packet capture on both rigs.
- The obsolete fixture refusal test now checks actual node placement, id linkage, allocation on both rigs, preservation of the remaining source, and rejection of missing or ambiguous artboards.
- `remotion-studio/src/episodes/capture_timing_probe.json` contains two 10 s, 30 fps calm scenes, with moving gaze, right reach and lean, plus Dozlo's sit at 7.2 s. The other actor is offscreen in each scene because the existing capture preflight requires opening poses for both actor ids. Dippa's tail-wag cue is blocked (see below).
- No new production controls. `controls.json` is empty. Packet timing remains opt-in.

## Native evidence for Todd

| Clip | Review |
| --- | --- |
| [Dozlo legacy vs packet](koala-legacy-vs-packet.mp4) | Sit at 7.2 s and the continuous controls |
| [Dippa legacy vs packet](duck-legacy-vs-packet.mp4) | Continuous controls and idle clock |
| [Butterfly and calm breath](gaze-breath.mp4) | Existing 34 s probe, with the butterfly at 16–24 s and breath at 24–34 s |
| [Contact sheet](contact-sheet.jpg) | Comparison at 7.33 s shows the sit timing difference |

All ten-second native packet tracks captured exactly 300 frames, with zero packet lag. The measured section 7 cost of one 60 Hz tick per data write gives the following clock reconstruction from the actual emitted capture streams. PNGs and the visual sit comparison confirm the corrected progression. The 5.5 s authored idle duration is 330 native ticks, which maps to exactly 165 display frames in packet mode; an independent visible idle marker was present in the section 7 prototype only. Here the continuous gaze, reach, lean and breath also affect the images. A supplemental scratch packet probe fixed all engine gaze, lid, brow, lean and breath channels at zero. For both standing rigs, the rendered 180 px comparisons across lags 140–189 had their unique minimum mean pixel differences at 165 frames (5.500 s). This independently measures the visible native idle period. The seated Dozlo variant was visually static after initialization.

| Track | Legacy relative native ticks across 299 display intervals | Packet relative native ticks | Maximum packet tick error |
| --- | ---: | ---: | ---: |
| Dozlo | 2504 | 598 | 0 |
| Dippa | 2505 | 598 | 0 |

Dozlo's 36-tick authored sit interval begins at display frame 216. The first screenshot at or after the endpoint is frame 219 in legacy (3 frames, 0.100 s) and frame 234 in packet (18 frames, 0.600 s). The clip shows the legacy sit rushing into the seated pose while the packet sit is still standing at roughly 7.33 s. The original prototype measured four legacy frames with its continuous seven-write stream. This probe's authored easing varies the number of changed bindings per frame and therefore the legacy clock rate. The packet clock is independent of that variation.

The existing `gaze_breath_probe.json` captured all four scenes in packet mode, with zero packet lag and zero reconstructed native tick error. In the calm scene, Dozlo's `breath` peaks at 0.90 and 5.50 s (period 4.60 s); Dippa's at 1.40, 4.80 and 8.20 s (period 3.40 s). Those are the engine's breath-control periods, separate from the authored 5.5 s native idle. The rendered butterfly is visible through its path and both actors respond. Todd's visual approval is pending.

## Checks

- `npm run test:rig` passed twice, including the five packet fixture subtests, most recently on main `a31a1af`. All eight tested plans produced identical native commands, seeds and control samples before and after that fast-forward.
- Rive 1.14.1 verified both production rigs with 0 errors and 0 warnings.
- The acceptance guide's pinned two-matte helper produced 127/127 matching accepted Dozlo PNGs and 173/197 accepted Dippa PNGs (300/324 official hashes). All 324 outputs match the previous section 7 scratch regression byte for byte, including the same 24 Dippa walking differences. The current main helper with its existing walk-clock workaround matched 294/324 official hashes (127 Dozlo, 167 Dippa). The unchanged rig, matte, fixture and accepted hash files were verified against main. These walking differences predate section 7b. The requested 324/324 official hash gate remains open.
- Timed-motion packet cold replay matched 1,200/1,200 PNGs (600 per scene, including the required offscreen character).
- Gaze/breath packet cold replay matched 2,040/2,040 PNGs across all four scenes.
- No `E_PACKET_TIMING` errors on any successful capture. No new art was needed or created.

## For Claude

1. The native Dippa `tailWag` cue is missing from the performance engine contract/adapter. An explicit `tailWag` override at 7,200 ms in probe mode is rejected with `E_UNKNOWN_CHANNEL` (`duck has no continuous channel "tailWag"`). Wire the appropriate one-shot at 7.2 s, then rerun the two modes and verify the 2.000 s wag (60 display frames in packet mode). No engine changes were made in this section.
2. Investigate the existing official Dippa walk hash mismatch and restore the 324/324 acceptance gate. The prior section 7 scratch evidence agrees with the current pinned-helper render, so section 7b introduces no default drift against that run.
3. Todd should review all three clips and the contact sheet. Keep packet opt-in and `ENG-TEST` paused until the remaining native checks and Todd's review pass. Claude owns contract status changes.
4. Refresh the visual tracker dashboard from the merged tracker; the Claude artifact upload/write tools are unavailable in this chat.
