# Native transfer review · PR 16 base dd206b4

[Play the silent review](transfers.mp4) · [contact frames](contact.png) · [motion detail](motion.png) · [measurements](report.json)

| Time | Test |
| --- | --- |
| 0–12 s | Feather, low then middle then high |
| 12–24 s | Daisy, same order, with closer staging for the stem |
| 24–28 s | Dozlo gives the feather to Dippa |
| 28–32 s | Mirrored middle daisy, reusing the same capture |

The contact sheet shows the first six shots at 2 s each. The motion sheet shows opening, approach, release and departure for the middle feather, middle daisy, high daisy and reverse feather. The faces are held for hand review. The separate speech and eyelid changes are outside this branch.

## What was measured

Rive 1.14.1 on Mac. PR 16 probe rig pins are in tools/native/probe.py. Disposable projects use the native cup and grip drawings and remove embedded props. A separate marker replay measures the position and direction of each right grip. Six native contact samples include the transfer boundary. The report gives the stage-space separation error relative to the two chosen sprite anchors and the movement of a common point across the owner switch at display frame 65. The threshold for both is 4 px at 1280 × 720. This is a socket test. Review the actual artwork for finger overlap.

Each unique shot uses 48 samples per actor at 12 Hz, three dependency-ordered passes, one prop sprite and two foreground thumb layers. CaptureManifest, RivePuppet and the engine's validated reader drive the 30 fps Remotion composition. Each shot also checks shuffled frame reads, mirrored geometry, one owner, a stationary start and the open/closed input values. The separate test guard rejects missing sockets, competing or absent owners, duplicate sprites, native prop visibility and unreachable separation. The original low daisy test at 98 px horizontal separation exceeded tolerance at 4.67 px. With the characters now 63 px closer the equivalent failing delta is 35 px. This remains a negative check.

## Still open

- The presentation path uses a shoulder angle for Dippa, with Dozlo's IK calibrated to the measured meeting point. Reverse ownership is real but the choreography still starts with Dippa's path. A moving donor driving either recipient remains unproved.
- The initial prop is pinned to the first grasp location for 18 display frames. The giver owns it logically from frame zero. There is no table, world-to-hand ownership event or weight simulation.
- Both hands use opaque open and closed drawings. The first trial crossfaded them and left a translucent double hand. Intermediate finger art and tighter thumb masks should be reviewed before production. Orientation is choreographed, with different angles per height.
- This is a dedicated Remotion diagnostic. The production episode adapter, capability flags and shipped rigs are unchanged. Keep ENG-PROBE-XFER partial and retain P1-GRIP, P1-ATTACH and ENG-IK as follow-up work. Refresh the Claude dashboard from the tracker after integration.

## Reproduction

Install dependencies in performance-engine and remotion-studio, use the Python environment described in ../README.md and run `bash tools/native/run_matrix.sh` from the repo root. Set BROWSER_PATH if using an existing Chrome headless shell. The runner requires graphics. The capture fixtures in remotion-studio/src/matrix.json are deliberately limited to this staging. Regenerate the traces and captures together after changes. Each public/captures/matrix_* directory holds the manifest with every sampled input, results, thumb art and RGBA captures. Generated native projects and raw frames stay out of Git.
