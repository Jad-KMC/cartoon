# Gemini Overnight Review — Astra's 3D Motion Work (`astra/motion-3d-hands`)

> **Branch:** `gemini/motion-3d-review` (separate review worktree; no files edited, fixed, merged, or deleted on Astra's or Claude's branches).
> **Latest Astra commit reviewed:** `4a9d813` (`Open an empty wing, catch and miss, and inspect both faces of the leaf`)
> **Astra `motion-3d/astra/REPORT.md`:** Not present yet.
> **Total Astra moves reviewed:** 55 (50 **pass**, 5 **fix**).
> **Viewing method:** I cannot play live `.mp4` video directly in this session, so for every move I rendered fresh 3-row contact sheets (`FRONT`, `SIDE` at yaw 72° / pitch 6° / zoom 1.35×, and `CLOSE` at yaw −18° / pitch 8° / zoom 1.85×) from Astra's exact commit using Playwright/Chromium + Three.js, inspected every sheet visually, and sampled 24 fps hand-to-prop distance, prop frame-to-frame jump, and wing scale metrics. For `P10p`, I also rendered a dedicated sheet at the exact tap peaks (`1.50s, 2.50s, 3.50s`).

## Recheck of Batch 2 (`c845819`) Issues in `4a9d813`
- **`P1p-wattle` (was fix → now pass):** `wingScale` dropped to `[0.940, 1.000]`; full plump wing reaches gently into the yellow blossoms.
- **`P5p` (was fix → now pass):** Dozlo's paw now sits lower and cleanly on the feather shaft beside Dippa's wing (`2.80s–3.36s`), with a smooth pull-back.
- **`P10p` (was recheck → now pass):** Verified directly at the exact tap peaks (`1.50s, 2.50s, 3.50s` vs retracted `1.34s, 2.34s, 3.34s`) — the wing visibly moves forward and knocks cleanly against the green door each time.
- **`P27p` & `P27p-stone` (were fix → now pass):** The stray downward yellow feather spike and sleepy half-blink at `3.25s` are completely gone (`wingScale` `[0.899, 1.040]`).

## Move-by-Move Review (latest state at `4a9d813`)

| Move | Commit | Verdict | Change vs `c845819` | Summary |
| --- | --- | --- | --- | --- |
| `P1p` | `4a9d813` | **pass** | unchanged | Calm, clear touch on the curl; tiny front-camera occlusion note. |
| `P1p-wattle` | `4a9d813` | **pass** | **fixed** | Full plump wing (`[0.940, 1.000]`), clean reach into the blossoms. |
| `P3d` | `4a9d813` | **pass** | unchanged | Clean pencil pickup, planted feet, solid grip. |
| `P3d-bark` | `4a9d813` | **pass** | unchanged | Clean center grip on the bark boat. |
| `P3d-net` | `4a9d813` | **pass** | unchanged | Balanced grip along the net shaft. |
| `P3p` | `4a9d813` | **pass** | unchanged | Full, soft wing silhouette; gentle expression. |
| `P3p-green` | `4a9d813` | **pass** | unchanged | Clean pickup, full wing, gentle expression. |
| `P3p-red` | `4a9d813` | **pass** | unchanged | Clean pickup, full wing, gentle expression. |
| `P3p-out` | `4a9d813` | **pass** | unchanged | Cushion cleanly separated from the wooden box; full wing. |
| `P4d` | `4a9d813` | **pass** | unchanged | Smooth, gentle pencil set-down. |
| `P4d-bark` | `4a9d813` | **pass** | unchanged | Clean bark placement flat on the block. |
| `P4d-twig` | `4a9d813` | **pass** | unchanged | Cute twig balance along the bark edge; slightly subtle at wide shot. |
| `P4p` | `4a9d813` | **pass** | unchanged | Clean reverse of `P3p-out`. |
| `P4p-release` | `4a9d813` | **pass** | unchanged | Charming release and spring-back (`wingScale` `[0.940, 1.051]`). |
| `P5p` | `4a9d813` | **pass** | **fixed** | Paw sits cleanly on the feather shaft beside Dippa's wing (`2.80s–3.36s`). |
| `P6d` | `4a9d813` | **pass** | unchanged | Warm talking hold while lowering the pencil. |
| `P6d-leaves` | `4a9d813` | **pass** | unchanged | Clean hold of two fanned gum leaves. |
| `P7d` | `4a9d813` | **pass** | unchanged | Pencil tip traces the yellow curl directly on the board. |
| `P7d-wing` | `4a9d813` | **pass** | unchanged | Pencil tip traces the wing outline cleanly next to the curl. |
| `P8d` | `4a9d813` | **pass** | unchanged | Clear, calm point at the creek. |
| `P8p` | `4a9d813` | **pass** | unchanged | Clear point at the red leaf on the board. |
| `P8p-feather` | `4a9d813` | **pass** | unchanged | Clear point at the feather on the board. |
| `P9d` | `4a9d813` | **pass** | unchanged | Warm, gentle left-paw wave. |
| `P10p` | `4a9d813` | **pass** | **verified peaks** | Confirmed visible knocks against the door at `1.50s, 2.50s, 3.50s`. |
| `P11p` | `4a9d813` | **pass** | unchanged | Sweet wing-to-beak shh. |
| `P12p` | `4a9d813` | **pass** | new | Wide, plump empty wing opened toward the viewer with a gentle smile. |
| `P13p` | `4a9d813` | **pass** | unchanged | Proud, gentle wing raise. |
| `P14p` | `4a9d813` | **pass** | new | Catches the fluttering yellow feather right in her cupped wings (`2.77s–5.09s`). |
| `P14p-miss` | `4a9d813` | **pass** | new | Red leaf drifts softly past her cupped wings onto the ground (`3.24s–5.09s`). |
| `P15p` | `4a9d813` | **pass** | new | Clean, gentle pinch of the blue pebble off the stone (`1.90s–2.65s`). |
| `P16p` | `4a9d813` | **pass** | new | Smooth, readable green-leaf flip over and back (`2.17s–4.78s`). |
| `P19d` | `4a9d813` | **pass** | unchanged | Rock-solid two-paw board hold. |
| `P19p` | `4a9d813` | **pass** | unchanged | Cute two-wing board hold. |
| `P19p-hide` | `4a9d813` | **pass** | unchanged | Clear hiding arc behind her back; minor wing stretch (`1.09`) at `1.88s–2.35s`. |
| `P20d` | `4a9d813` | **pass** | unchanged | Clean collaborative board lift and hang onto the peg. |
| `P20p` | `4a9d813` | **pass** | unchanged | Clean collaborative board lift and hang onto the peg. |
| `P21d` | `4a9d813` | **pass** | new | Dozlo tips the net cleanly so the blue pebble drops right into the satchel (`3.24s`). |
| `P21p-check` | `4a9d813` | **pass** | new | Holds open satchel showing the red leaf and blue pebble inside (`wingScale` `[1, 1]`). |
| `P21p-cup` | `4a9d813` | **fix** | new | Cup drops cleanly into the bag, but `CLOSE 3.84s` has a grumpy side-eye blink/brow. |
| `P21p-down` | `4a9d813` | **fix** | new | **Satchel strap stretches into a giant vertical hoop floating above her head at `1.90s`.** |
| `P21p-foot` | `4a9d813` | **pass** | new | Hilarious, clear orange foot pushing the giant spoon down into the satchel. |
| `P21p-open` | `4a9d813` | **pass** | new | Right wing lifts the satchel flap cleanly open (`1.88s–4.13s`). |
| `P21p-shake` | `4a9d813` | **pass** | new | Gentle two-shake chant, happy open bill, zero wing stretch. |
| `P21p-tools` | `4a9d813` | **fix** | new | Spoon lands overlapping the net handle at `10.45s`; grumpy blink/brow at `CLOSE 6.84s`. |
| `P21p-tuck` | `4a9d813` | **fix** | new | Red leaf tucks cleanly into the bag, but `CLOSE 3.84s` has a grumpy side-eye blink/brow. |
| `P22d` | `4a9d813` | **pass** | new | Extends the net cleanly across the creek to scoop the blue pebble. |
| `P22d-flat` | `4a9d813` | **pass** | new | Levels the net rim flat and steady on the creek bed. |
| `P22d-lift` | `4a9d813` | **pass** | new | Collaborative net lift; rim clears cleanly with the pebble inside. |
| `P22p` | `4a9d813` | **pass** | new | Dippa steadies the net side gently during the shared lift. |
| `P23d` | `4a9d813` | **fix** | new | Boat slides in cleanly, but the steering twig slightly floats beside the left paw at `0.54s–2.69s`. |
| `P25d` | `4a9d813` | **pass** | new | Calm, clear trace of the gap between the creek stones. |
| `P27d` | `4a9d813` | **pass** | unchanged | Gentle, accurate press of the feather onto the board. |
| `P27p` | `4a9d813` | **pass** | **fixed** | Stray feather spike and sleepy half-blink at `3.25s` are gone. |
| `P27p-stone` | `4a9d813` | **pass** | **fixed** | Stray feather spike and sleepy half-blink at `3.25s` are gone. |
| `P28d` | `4a9d813` | **pass** | unchanged | Adorable nibble of the second gum leaf (`2.08s–3.12s`). |

## Detailed Notes on Open Issues (`4a9d813`)

- **`P21p-down` (`4a9d813`) — FIX (major visual bug)**
  - `1.90s` (`FRONT` and `SIDE`): As Dippa lifts the satchel off over her head, the leather strap stretches into a **giant vertical hoop floating far above her head**, and at `CLOSE 2.28s` swings sharply out to her right side before settling back down at `3.04s–6.97s`. The set-down pose itself (`3.17s–6.97s`) is very cute.

- **`P21p-tools` (`4a9d813`) — FIX (minor)**
  - `10.45s` (`FRONT`): After unpacking all three tools, the spoon lies sideways on the ground overlapping the end of the long net handle. Separating their final landing X/Z spots will keep all three silhouettes clear.
  - `6.84s` (`CLOSE`): Brief furrowed/side-eye blink + brow between the cup and spoon reads slightly annoyed.

- **`P21p-tuck` & `P21p-cup` (`4a9d813`) — FIX (minor face)**
  - `3.84s` (`CLOSE`): Both moves share the same furrowed/grumpy side-eye blink/brow right after dropping the item inside, mirroring the earlier `P3p*` timing issue. The tuck/drop contact (`1.20s–2.80s`) is very clean and cute.

- **`P23d` (`4a9d813`) — FIX (minor grip)**
  - `0.54s–2.69s` (`SIDE` and `CLOSE 1.94s–3.23s`): While Dozlo sets the bark boat into the creek with his right paw, the vertical steering twig sits slightly beside/floating near his left paw rather than centered inside `dozloGrip(1)`.

## Five Worst Problems (through `4a9d813`)

1. **Giant stretched satchel strap hoop in `P21p-down` (`1.90s`, `FRONT` and `SIDE`).** Lifting the bag off creates an oversized loop floating above Dippa's head and shooting out to her side at `2.28s`.
2. **Grumpy/furrowed side-eye blink/brow in `P21p-tuck` and `P21p-cup` (`3.84s`, `CLOSE`).** Same brow + blink overlap that affected `P3p*` in Batch 1.
3. **Unpacked spoon overlaps the net handle in `P21p-tools` (`10.45s`, `FRONT`).** Plus a brief furrowed side-eye blink/brow at `6.84s` (`CLOSE`).
4. **Steering twig slightly floats beside Dozlo's left paw in `P23d` (`0.54s–2.69s`, `SIDE`/`CLOSE`).** Should sit centered inside his grip before steering starts.
5. **Minor wing stretch during side swing in `P19p-hide` (`1.88s–2.35s`, `CLOSE`).** `wingScale` briefly hits `1.09` as the board passes around Dippa's side behind her back.
