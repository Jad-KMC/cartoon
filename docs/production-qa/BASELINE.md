# Production native PNG baseline · 2026-12-18

Candidate reference for future Astra regressions, pending Todd's approval. The original [sha256.txt](sha256.txt) remains the historical accepted reference. The new [sha256-2026-12-18.txt](sha256-2026-12-18.txt) records current `main` at `a0745c46c5e9ac4d9f1c44eb161f214688112c39` (merge of [PR #68](https://github.com/Jad-KMC/cartoon/pull/68)). It covers the same 324 unique basenames as the old manifest.

## Reproduce

- Rive CLI 1.14.1 on macOS Metal, native 720 × 720 artboard. `pngjs` 5.0.0.
- Extract `remotion-studio/scripts/matte.cjs` from pinned pipeline commit [`fb18c1a`](https://github.com/Jad-KMC/cartoon/commit/fb18c1afd1ba0edc2f3f03b07a747f8700f13a83). Use its original `capture(project, dest, batch)` with no owner, black and white matte passes sequentially. The old guide is `git show origin/production/pip:docs/production-qa/dippa.md`.
- Run the 197 commands for screenshots in `rive-projects/duck/check_pip.py` (the sequence following the `--render` guard) and the 127 commands for screenshots in `rive-projects/koala/milo_qa.txt`. Preserve every data write, advance, screenshot order and basename. Strip output directory prefixes from screenshot commands for the helper. Use separate runs and avoid adding warmup shots or changing the replay clock in this historical QA sequence.
- Hash the resulting transparent PNG files by basename, compare to the dated manifest and repeat in separate cold runs. The current production capture helper includes a walk-clock workaround and packet support; it has its own capture timing. Use the pinned helper for this manifest.

Both rigs verified with zero errors and warnings. Independent cold regression matched 324/324 against the dated manifest, including 127/127 Dozlo and 197/197 Dippa. Relative to the old manifest, Dozlo matches 127/127 and Dippa matches 46/197.

## Walk hash bisect

The direct parent [`eb2fde4`](https://github.com/Jad-KMC/cartoon/commit/eb2fde4afa1f96ba0f96ee0094c1fd6f6d9ad451) reproduced 197/197 historical Dippa PNGs from an archived rig tree. Its child [`147eaa3`](https://github.com/Jad-KMC/cartoon/commit/147eaa378e94bf73838df0325f89004174dba139), merged in [PR #53](https://github.com/Jad-KMC/cartoon/pull/53), reproduced 173/197. The first changed commit for all 24 historical discrepancies is therefore the waddle revision. Every run used the same pinned helper and command batch.

The change is rig animation. Dippa's cycle went from 24 to 16 native frames at 24 fps (three steps per second), with new foot plant/swing, pitch, pelvis sway, head and tail counter-motion, wing targets and foot rotation resets. The 15 direct walk samples and nine cuts from the held pose to walk at 50, 100 and 200 ms change accordingly. The immediate cut at 0 ms is unchanged. The asset tree and helper remained identical.

| First changed commit | Affected screenshots | Cause |
| --- | --- | --- |
| `147eaa3` | `o0_l1_003.png`, `o0_l1_006.png`, `o0_l1_012.png`, `o0_l1_018.png`, `o0_l1_024.png` | Rig, walk cycle |
| `147eaa3` | `o1_l1_003.png`, `o1_l1_006.png`, `o1_l1_012.png`, `o1_l1_018.png`, `o1_l1_024.png` | Rig, walk cycle |
| `147eaa3` | `o2_l1_003.png`, `o2_l1_006.png`, `o2_l1_012.png`, `o2_l1_018.png`, `o2_l1_024.png` | Rig, walk cycle |
| `147eaa3` | `cut0_1_050.png`, `cut0_1_100.png`, `cut0_1_200.png` | Rig, release into new walk |
| `147eaa3` | `cut1_1_050.png`, `cut1_1_100.png`, `cut1_1_200.png` | Rig, release into new walk |
| `147eaa3` | `cut2_1_050.png`, `cut2_1_100.png`, `cut2_1_200.png` | Rig, release into new walk |

## Intended native changes since the historical reference

- Dippa independent yaw/pitch, 36 px native speech, attention and frontal bill, and the rest-bill adjustment ([#12](https://github.com/Jad-KMC/cartoon/pull/12), [#22](https://github.com/Jad-KMC/cartoon/pull/22), [#27](https://github.com/Jad-KMC/cartoon/pull/27), [#33](https://github.com/Jad-KMC/cartoon/pull/33)). These preserved the historical QA sequence on the pre-waddle rig.
- Dozlo's painted blink and drawn views, production attention, reach, grip banks, sit/breath/lean and ear lift ([#26](https://github.com/Jad-KMC/cartoon/pull/26), [#28](https://github.com/Jad-KMC/cartoon/pull/28), [#30](https://github.com/Jad-KMC/cartoon/pull/30), [#31](https://github.com/Jad-KMC/cartoon/pull/31), [#36](https://github.com/Jad-KMC/cartoon/pull/36), [#37](https://github.com/Jad-KMC/cartoon/pull/37), [#38](https://github.com/Jad-KMC/cartoon/pull/38), [#39](https://github.com/Jad-KMC/cartoon/pull/39), [#61](https://github.com/Jad-KMC/cartoon/pull/61)). Dozlo's original 127 hashes still match. Dippa's reach, grip and lean defaults also preserved the pre-waddle sequence.
- Dippa's short, weight-shifting waddle ([#53](https://github.com/Jad-KMC/cartoon/pull/53)), `147eaa3`: 24 Dippa PNGs changed, as detailed above.
- Calm standing and seated idle plus native stillness controls ([#56](https://github.com/Jad-KMC/cartoon/pull/56)), `1d243f4`: 0 additional changes in this historical default sequence. The controls are opt-in.
- Dippa seated body, feet and legs, satchel states and set-down ([#76](https://github.com/Jad-KMC/cartoon/pull/76)), `0863b0f`: 0 additional changes in the standing QA sequence before Todd's corrections. The subsequent `1f1211a` clears the ground satchel strap interiors and layers the existing bandana above the near wing. The latter intentionally changes standing overlap. See the comparison below.
- The packet timing pipeline ([#68](https://github.com/Jad-KMC/cartoon/pull/68)) is opt-in. The baseline uses the unchanged pinned legacy helper, so timing work does not affect these hashes.

## Sequential Dippa history replay

| Rig revision | Matches historical manifest | PNGs changed from preceding row |
| --- | ---: | ---: |
| `eb2fde4` (parent of waddle) | 197/197 | — |
| `147eaa3` (waddle) | 173/197 | 24 |
| `1d243f4` (calm idle) | 173/197 | 0 |
| `0863b0f` (seated/satchel) | 173/197 | 0 |
| `1f1211a` (bandana and ground satchel correction) | 46/197 | 143 |
| `a0745c4` (current main) | 46/197 | 0 |

All 54 remaining Dippa PNGs are identical to the pre-reorder run, including every satchel-only outfit (`o2_` and `cut2_`). Sixteen of the 24 waddle discrepancies also changed in the bandana reorder, yielding 151 unique historical differences. The new baseline makes the existing intended changes explicit. The old manifest commit `0afa0a3` stores the accepted hashes from the separate production rig branches. The same replay against its own Duck tree yielded 0/197, while the pre-waddle rig reproduced the complete accepted set.

Use the dated manifest in future sections once Todd approves the replacement and Claude updates the shared Astra README. Keep the prior manifest for historical comparisons.
