# Gemini Overnight Review — Astra's 3D Motion Work (`astra/motion-3d-hands`)

> **Branch:** `gemini/motion-3d-review` (separate review worktree; no files edited, fixed, merged, or deleted on Astra's or Claude's branches).
> **Latest Astra commit reviewed:** `5035922` (`Stage the curl touch and seven prop pickups with local film review`)
> **Astra `motion-3d/astra/REPORT.md`:** Not present yet.
> **Viewing method:** I cannot play live `.mp4` video directly in this session, so for every move I rendered fresh 3-row contact sheets (`FRONT`, `SIDE` at yaw 72° / pitch 6° / zoom 1.35×, and `CLOSE` at yaw −18° / pitch 8° / zoom 1.85×) from Astra's exact commit using Playwright/Chromium + Three.js, inspected every sheet visually, and sampled 24 fps hand-to-prop distance, prop frame-to-frame jump, and wing scale metrics. Real-time motion feel between sampled contact-sheet frames is inferred from the 24 fps metrics rather than continuous video playback.

## Move-by-Move Review

### Batch 1 — Commit `5035922` (8 Astra moves staged)

| Move | Commit | Verdict | Summary |
| --- | --- | --- | --- |
| `P1p` | `5035922` | **pass** | Clear, calm touch on the curl; minor camera-angle note. |
| `P3d` | `5035922` | **pass** | Clean pencil pickup, planted feet, solid grip; tiny tip dip and blink timing note. |
| `P3d-bark` | `5035922` | **fix** | Bark rests on the trailing edge of the curled paw rather than feeling firmly held. |
| `P3d-net` | `5035922` | **fix** | One-handed lift from the very tail end of a long net looks front-heavy/awkward; blink timing softens read. |
| `P3p` | `5035922` | **fix** | Dippa's right wing bends/pinches tightly at the shoulder/wrist (`wingScale` hits `[0.94, 1.09]`) and the `3.56s` blink + raised brow reads grumpy. |
| `P3p-green` | `5035922` | **fix** | Same right-wing hook/pinch at the hold (`wingScale` hits `[0.94, 1.09]`) and grumpy `3.52s` blink + brow expression. |
| `P3p-red` | `5035922` | **fix** | Same right-wing hook/pinch at the hold (`wingScale` hits `[0.94, 1.09]`) and grumpy `3.52s` blink + brow expression. |
| `P3p-out` | `5035922` | **fix** | Same wing pinch + grumpy `3.52s` blink/brow, plus the stand-in cushion intersects the wooden box and overlaps the bottom of the board before lift. |

#### Detailed Notes

- **`P1p` — A finger on the curl** (`5035922`) — **PASS**
  - **What looks good:** Gentle, calm, easy to read for a 2-year-old. Eyes lead to the curl, head follows, planted feet stay still, satchel and face stay locked cleanly to the body, `wingScale` stays within `[0.956, 1.000]`, zero prop jumps.
  - **Minor note (`1.63s–2.27s`, `FRONT`):** From the front camera angle (`e:[.32,.84,2.97]`), Dippa's right wing tip is partly hidden behind the board's right edge, so the exact touch on the yellow curl reads more clearly in `CLOSE` than in `FRONT`.

- **`P3d` — Pick up the pencil** (`5035922`) — **PASS**
  - **What looks good:** Very clean transfer (`maxPickJmp` 0.0013 during `1.75s–2.00s`, locked `0.0000` to `dozloGrip` after contact). Smooth lift curve (`maxJump` 0.0178 at `2.46s` is normal eased lift velocity, not a pop). Feet stay planted, arm keeps full shape, ears/eyes/nose stay locked to the head.
  - **Minor notes:**
    - `2.20s` (`CLOSE`): Pencil tip briefly kisses/dips into the top surface of the green box as lift begins.
    - `0.37s` and `3.52s` (`SIDE` / `CLOSE`): `blink(.41, 3.57)` gives a slightly sleepy/stern half-lid right at the start and during the hold.

- **`P3d-bark` — Bark from the bank** (`5035922`) — **FIX**
  - **Pickup math:** Clean (`maxPickJmp` 0.0014, locked `0.0000` after contact). Feet stay planted, ears/face locked cleanly.
  - **`3.30s–4.03s` (`FRONT` and `SIDE`):** The bark boat is held flat from one trailing tip/edge, so it reads as perched on top of or hovering against the front of Dozlo's curled paw rather than clearly gripped/cradled. Bring the grip point closer to the center or tilt/cup the bark slightly into the paw.
  - **`3.52s` (`CLOSE`):** `blink(.41, 3.57)` lands mid-hold and reads slightly stern/squinty.

- **`P3d-net` — Lift the long handle** (`5035922`) — **FIX**
  - **Pickup math:** Clean (`maxPickJmp` 0.0010, locked `0.0000` after contact). The net hoop clears the blocks cleanly on lift.
  - **`2.57s–4.03s` (`FRONT` and `SIDE`):** Holding the long net one-handed near the very tail end of the shaft leaves the heavy hoop cantilevered far out to the side, reading slightly awkward/front-heavy. Either grip slightly further along the handle or support/steady the angle so the lift reads effortlessly and gently for a 2-year-old.
  - **`0.37s–1.83s` (`FRONT` and `SIDE`):** Two separate green blocks sit under the net; harmless for a stand-in, though the handle slightly grazes the front block edge before lift.
  - **`3.52s` (`CLOSE`):** Same mid-hold half-blink from `blink(.41, 3.57)`.

- **`P3p` — Find the drawing** (`5035922`) — **FIX**
  - **`3.30s–4.03s` (`SIDE` and `FRONT`):** Dippa's right wing curves/hooks tightly at the wrist/shoulder instead of holding its full, soft silhouette; `wingScale` hits both hard clamp limits (`[0.940, 1.090]`).
  - **`3.30s–4.03s` (`FRONT`) & `2.64s–3.52s` (`CLOSE`):** The board is held at its top-right corner with the wing edge tucking behind/into the board frame.
  - **`3.52s` (`CLOSE`):** `blink(.35, 3.56)` combined with `brow:.44*grip` gives Dippa a furrowed, grumpy expression right during the hold, which clashes with the gentle, curious preschool tone.

- **`P3p-green` — Green leaf from a low root** (`5035922`) — **FIX**
  - **`3.30s–4.03s` (`SIDE`):** Same tight right-wing hook/pinch; `wingScale` hits both clamp limits (`[0.940, 1.090]`).
  - **`3.52s` (`CLOSE`):** Same furrowed/grumpy expression caused by `blink(.35, 3.56)` overlapping `brow:.44*grip`.
  - **What looks good:** Pickup contact is tight (`maxPickJmp` 0.0014, locked `0.0000`), feet stay planted, head/eyes/satchel stay fixed nicely.

- **`P3p-red` — Lift the red leaf free** (`5035922`) — **FIX**
  - **`3.30s–4.03s` (`SIDE`):** Same tight right-wing hook/pinch; `wingScale` hits both clamp limits (`[0.940, 1.090]`).
  - **`3.52s` (`CLOSE`):** Same furrowed/grumpy expression caused by `blink(.35, 3.56)` overlapping `brow:.44*grip`.
  - **What looks good:** Pickup contact is tight (`maxPickJmp` 0.0008, locked `0.0000`), feet stay planted, head/eyes/satchel stay fixed nicely.

- **`P3p-out` — Retrieve the hidden board** (`5035922`) — **FIX**
  - **`0.37s–1.83s` (`FRONT` and `SIDE`):** The stand-in cushion (`k.cushion(-.572,.35,.356,.57)`) intersects/overlaps the front of the wooden box and sits across the bottom edge of the board.
  - **`3.30s–4.03s` (`SIDE`):** Same tight right-wing hook/pinch; `wingScale` hits both clamp limits (`[0.940, 1.090]`).
  - **`3.52s` (`CLOSE`):** Same furrowed/grumpy expression from `blink(.35, 3.56)` overlapping `brow:.44*grip`.

### Notes on moves not yet on Astra's list in `5035922`
- `P9d` currently loaded in the stage is still Claude's example from `moves/claude/000-examples.js` (Astra's replacement is not committed yet).
- The remaining moves from `ASTRA-BRIEF.md` (Core `P4/P6/P8/P9/P10`, Scenes 3 & 12, Satchel `P21*`, Creek, and the rest) are not committed yet.

## Five Worst Problems (so far, through `5035922`)

1. **Dippa's right wing pinches/hooks and hits scale clamps (`[0.94, 1.09]`) during `P3p`, `P3p-green`, `P3p-red`, and `P3p-out` (`3.30s–4.03s`).** The silhouette breaks from soft/plump into a sharp curved hook when lifting props up near chest/shoulder height.
2. **Grumpy/furrowed mid-hold face on all four `P3p*` moves (`3.52s`).** `blink(.35, 3.56)` overlapping `brow:.44*grip` reads annoyed instead of gentle and happy for a 2-year-old.
3. **Stand-in cushion intersects the wooden box and board in `P3p-out` (`0.37s–1.83s`).** Clear overlap visible from both `FRONT` and `SIDE`.
4. **Edge-perched bark grip in `P3d-bark` (`3.30s–4.03s`).** The bark boat hangs off one trailing edge/tip of Dozlo's paw instead of reading securely held/cradled.
5. **Front-heavy one-handed tail grip on the long net in `P3d-net` (`2.57s–4.03s`).** Combined with the mid-hold half-blink at `3.52s` (shared across `P3d*`), the lift looks awkward rather than effortless.
