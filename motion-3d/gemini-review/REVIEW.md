# Gemini Overnight Review — Astra's 3D Motion Work (`astra/motion-3d-hands`)

> **Branch:** `gemini/motion-3d-review` (separate review worktree; no files edited, fixed, merged, or deleted on Astra's or Claude's branches).
> **Latest Astra commit reviewed:** `c845819` (`Place three treasures on the drawing and animate Dozlo biting the second leaf`)
> **Astra `motion-3d/astra/REPORT.md`:** Not present yet.
> **Total Astra moves reviewed:** 35 (`P1p`, `P1p-wattle`, `P3d`, `P3d-bark`, `P3d-net`, `P3p`, `P3p-green`, `P3p-red`, `P3p-out`, `P4d`, `P4d-bark`, `P4d-twig`, `P4p`, `P4p-release`, `P5p`, `P6d`, `P6d-leaves`, `P7d`, `P7d-wing`, `P8d`, `P8p`, `P8p-feather`, `P9d`, `P10p`, `P11p`, `P13p`, `P19d`, `P19p`, `P19p-hide`, `P20d`, `P20p`, `P27d`, `P27p`, `P27p-stone`, `P28d`).
> **Viewing method:** I cannot play live `.mp4` video directly in this session, so for every move I rendered fresh 3-row contact sheets (`FRONT`, `SIDE` at yaw 72° / pitch 6° / zoom 1.35×, and `CLOSE` at yaw −18° / pitch 8° / zoom 1.85×) from Astra's exact commit using Playwright/Chromium + Three.js, inspected every sheet visually, and sampled 24 fps hand-to-prop distance, prop frame-to-frame jump, and wing scale metrics. Real-time motion feel between sampled contact-sheet frames is inferred from the 24 fps metrics rather than continuous video playback.

## Move-by-Move Review (latest state at `c845819`)

| Move | Commit | Verdict | Change vs `5035922` | Summary |
| --- | --- | --- | --- | --- |
| `P1p` | `c845819` | **pass** | unchanged | Calm, clear touch on the curl; tiny front-camera occlusion note. |
| `P1p-wattle` | `c845819` | **fix** | new | Wing bends downward slightly at `1.05s` and `2.10s–2.80s` (`wingScale` hits `1.09`) and reaches behind the flowers. |
| `P3d` | `c845819` | **pass** | unchanged | Clean pencil pickup, planted feet, solid grip. |
| `P3d-bark` | `c845819` | **pass** | **fixed** | Bark now gripped cleanly near the center; `3.52s` stern blink removed. |
| `P3d-net` | `c845819` | **pass** | **fixed** | Grip moved further along the shaft (balanced lift); `3.52s` blink removed. |
| `P3p` | `c845819` | **pass** | **fixed** | Wing volume much fuller/softer; grumpy `3.52s` blink/brow completely gone. |
| `P3p-green` | `c845819` | **pass** | **fixed** | Wing volume fuller/softer; grumpy `3.52s` blink/brow gone; clean pickup. |
| `P3p-red` | `c845819` | **pass** | **fixed** | Wing volume fuller/softer; grumpy `3.52s` blink/brow gone; clean pickup. |
| `P3p-out` | `c845819` | **pass** | **fixed** | Cushion now cleanly separated from the wooden box; wing fuller; grumpy blink gone. |
| `P4d` | `c845819` | **pass** | new | Smooth, gentle pencil set-down with zero pop. |
| `P4d-bark` | `c845819` | **pass** | new | Clean bark placement flat on the brown block. |
| `P4d-twig` | `c845819` | **pass** | new | Cute twig placement along the bark boat edge; thin dark twig slightly subtle at wide shot. |
| `P4p` | `c845819` | **pass** | new | Clean reverse of `P3p-out`; board settles cleanly behind the separated cushion. |
| `P4p-release` | `c845819` | **pass** | new | Charming release and spring-back; minor cheek-proximity note in `SIDE`. |
| `P5p` | `c845819` | **fix** | new | Sweet feather handover; Dozlo's paw meets the vane slightly high above the quill at `2.24s–3.36s`. |
| `P6d` | `c845819` | **pass** | new | Warm, calm talking hold while lowering the pencil. |
| `P6d-leaves` | `c845819` | **pass** | new | Clean hold of two fanned gum leaves. |
| `P7d` | `c845819` | **pass** | new | Pencil tip traces the yellow curl directly on the board surface. |
| `P7d-wing` | `c845819` | **pass** | new | Pencil tip traces the wing outline cleanly next to the curl. |
| `P8d` | `c845819` | **pass** | new | Clear, calm point at the creek; feet planted, full arm shape. |
| `P8p` | `c845819` | **pass** | new | Clear, readable point at the red leaf on the board. |
| `P8p-feather` | `c845819` | **pass** | new | Clear, readable point at the feather on the board. |
| `P9d` | `c845819` | **pass** | new (Astra) | Warm, gentle left-paw wave replacing Claude's example. |
| `P10p` | `c845819` | **recheck** | new | Posture/wing/face look great; contact sheet sampled between peak taps (`1.5s, 2.5s, 3.5s`) — couldn't verify exact door touch yet. |
| `P11p` | `c845819` | **pass** | new | Sweet, clear wing-to-beak shh (`1.75s–2.45s`). |
| `P13p` | `c845819` | **pass** | new | Proud, gentle wing raise with full plump silhouette. |
| `P19d` | `c845819` | **pass** | new | Rock-solid two-paw board hold. |
| `P19p` | `c845819` | **pass** | new | Cute, solid two-wing board hold with big warm smile. |
| `P19p-hide` | `c845819` | **pass** | new | Clear hiding arc behind her back; minor wing stretch (`wingScale` `1.09`) at `1.88s–2.35s`. |
| `P20d` | `c845819` | **pass** | new | Clean collaborative board lift and hang onto the peg. |
| `P20p` | `c845819` | **pass** | new | Clean collaborative board lift and hang onto the peg. |
| `P27d` | `c845819` | **pass** | new | Gentle, accurate press of the feather onto the board. |
| `P27p` | `c845819` | **fix** | new | Red leaf presses nicely, but a tiny stray yellow feather spike hangs under the right wing at `3.25s` (`wingScale` `[0.935, 1.09]`) with a sleepy half-blink. |
| `P27p-stone` | `c845819` | **fix** | new | Pebble presses nicely, same tiny downward wing-feather spike at `3.25s` (`wingScale` `[0.935, 1.09]`) and sleepy half-blink. |
| `P28d` | `c845819` | **pass** | new | Adorable, clear nibble of the second gum leaf (`2.08s–3.12s`). |

### Recheck of Batch 1 (`5035922`) Fixes in `c845819`
- **`P3d-bark` (was fix → now pass):** Dozlo now grips near the center of the bark boat instead of the trailing edge, and the `3.52s` stern blink is gone.
- **`P3d-net` (was fix → now pass):** Grip shifted further along the handle for a balanced lift, and the `3.52s` blink is gone.
- **`P3p`, `P3p-green`, `P3p-red`, `P3p-out` (were fix → now pass):** Dippa's right wing holds a much fuller, softer silhouette instead of pinching into a sharp hook, and the furrowed/grumpy `3.52s` blink/brow is gone. In `P3p-out`, the cushion is now cleanly separated from the wooden box in `SIDE` view.

### Detailed Notes on New / Open Issues (`c845819`)

- **`P1p-wattle` (`c845819`) — FIX (minor)**
  - `1.05s` and `2.10s–2.80s` (`CLOSE`): Dippa's right wing bends downward slightly with `wingScale` reaching `1.09`.
  - `1.46s–3.21s` (`FRONT`): Wing tip reaches behind the yellow blossoms rather than visibly touching the front/nearest flower cluster.

- **`P5p` (`c845819`) — FIX (minor)**
  - `2.24s–3.36s` (`CLOSE`): Dozlo's paw meets the feather vane slightly high/above the quill while Dippa's wing holds the base. Pulling the paw down slightly onto the lower shaft will make the handover grip unmistakable.
  - `4.08s`: `maxPropJump` 0.0225 is smooth pull-back velocity as Dozlo draws the feather back (no pop seen visually).

- **`P10p` (`c845819`) — RECHECK (sampling gap)**
  - Posture, planted feet, wing fullness (`[0.992, 1.064]`), and face all look great.
  - In `11-gestures.js`, the three tap peaks occur at `1.50s`, `2.50s`, and `3.50s`. My contact sheet sampled `1.30s, 2.17s, 3.03s, 3.90s` (between taps), showing a gap to the door. I cannot confirm whether the wing visibly touches the door at the three exact peaks until I sample `1.50s / 2.50s / 3.50s` directly on the next pass.

- **`P27p` & `P27p-stone` (`c845819`) — FIX (minor)**
  - `3.25s` (`CLOSE`): A tiny stray downward yellow feather spike hangs beneath Dippa's right wing as she pulls away from the board (`wingScale` reaches `[0.935, 1.090]`), paired with a sleepy half-blink.
  - The actual press of the red leaf and blue pebble onto the board (`1.16s–2.71s`) reads clearly.

- **Minor polish notes on passing moves:**
  - `P4d-twig`: Thin dark twig on the brown bark is slightly subtle in the wide `FRONT` shot.
  - `P4p-release`: In `SIDE` (`1.63s–3.57s`), the sprung-back wattle branch passes close to Dippa's cheek/bill.
  - `P19p-hide`: Slight wing stretch (`wingScale` `1.09`) during the swing around her side at `1.88s–2.35s`.
  - `P20d` / `P20p`: At `0.49s` (`FRONT`), the board sits slightly below the peg with the post visible behind it.
  - `P28d`: `FRONT 3.90s` catches a normal mid-blink.

## Five Worst Problems (through `c845819`)

1. **Stray downward wing-feather spike & `wingScale` clamp hit in `P27p` and `P27p-stone` (`3.25s`, `CLOSE`).** As Dippa lowers her wing after pressing the treasure onto the board, a thin stray feather hangs down underneath (`[0.935, 1.090]`), paired with a sleepy half-blink.
2. **Slight downward wing bend & reach-behind in `P1p-wattle` (`1.05s`, `2.10s–2.80s`).** `wingScale` hits `1.09` and the tip reaches behind the blossoms instead of cleanly touching the front cluster.
3. **Feather handover grip offset in `P5p` (`2.24s–3.36s`, `CLOSE`).** Dozlo's paw meets the vane slightly high above the quill while Dippa holds the base.
4. **Unverified door contact at tap peaks in `P10p` (`1.50s, 2.50s, 3.50s`).** Needs exact-peak frames checked to confirm the wing taps visibly touch the green door rather than stopping short.
5. **Minor wing stretch during side swing in `P19p-hide` (`1.88s–2.35s`, `CLOSE`).** `wingScale` hits `1.09` briefly as the board passes around Dippa's side behind her back.
