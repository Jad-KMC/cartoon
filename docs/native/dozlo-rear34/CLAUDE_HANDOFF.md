# Astra 13 · Dozlo rear walk-away · 18 Dec 2026

Branch `astra/dozlo-rear34` from main `9ac174d`. CP8 third attempt `7fc61e9` was examined first, followed by the original v1 and v2 commits; the CP8 tip carries the redo artwork under additional aliases. Main already had these files: GitHub reports PR #91 merged and closed. Astra did not merge or check out Gemini's branch.

## Outcome

- [VERDICT.md](VERDICT.md) gives a keep/fix/discard verdict for all paintings, previews, review boards and metadata across the three historical attempts; [verdict-sheet.jpg](verdict-sheet.jpg) is the numbered source comparison. The historical v2 stock-photo panel is excluded.
- The [same-scale v3 rear fit](../../../world-kit/characters/dozlo/rear_34/fit_preview_v3.png) uses untouched redo_v2 head and cardigan, shortened redo_v2 sleeve/paw pair, and shortened leg/foot pair cropped using production thigh alpha. The leg heights now satisfy the raw part ratio tolerance. `parts.json` records measured pivots, sizes, z-order and native scales. The four new v3 PNGs and [salvage.py](salvage.py) are reproducible from existing pixels.
- [Joint-check.jpg](joint-check.jpg) shows the actual ±20° test, including enlarged hip details for both shortening-only and thigh-mask trials. The mask removes the visible outer hip flap, but the spread pose exposes the incomplete, faded crotch. This is missing opaque rear pelvis and upper-thigh overlap art. The static fit is credible at trail distance; a cheek sliver is still needed for a closer true rear three-quarter.
- Stop at step 2. Todd should review the neutral comparison and enlarged hip failures. The detailed replacement artwork list in [VERDICT.md](VERDICT.md#exact-missing-artwork-for-the-next-art-pass) includes dimensions, pivots and overlap requirements. After the art pass, Astra should rerun the fit and integrate one native view group for view 3 only when the hip test passes. There is no native rear view, animated rear walk or turn clip yet.
- PR #91 is already closed. The section 13 PR supersedes its rear-set selection and records the art stop. Old images already on main remain as historical files; the selected manifest references only the salvage parts.

## README closing checks

1. Both `rive rive-projects/koala --verify` and `rive rive-projects/duck --verify` passed with **0 errors / 0 warnings**, before and after the salvage work.
2. Sequential two-matte replay of the exact historical QA commands through pinned helper `fb18c1a` matched the dated Dec 18 reference **127/127 Dozlo and 197/197 Dippa**. Against the historical accepted `sha256.txt`, Dozlo matched **127/127** and Dippa **46/197**. The 151 historical Dippa differences are pre-existing and documented in `docs/production-qa/BASELINE.md`; the entire dated baseline matches. Neither rig was edited.
3. Independent sequential cold replay produced **324/324 byte-identical PNGs** relative to the first pass and dated reference. No rear control exists to replay. `python3 world-kit/tools/check_kit.py` passed (6 plates, 21 props, 6 Dippa sets, 3 Dozlo sets).
4. Numbered verdict sheet, same-scale v3 fit, and six enlarged hip trial panels are committed. No native rear breath, walking or turn clips were made because the hip art failed the required movement overlap check. The three static poses are diagnostic evidence, not walk motion.
5. [controls.json](controls.json) is an empty array. Claude should defer view=3 binding and contract work until native integration resumes.
6. `ART-DOZLO-VIEWS` is partial and `P3-REAR34` is blocked (Dippa and Dozlo blockers retained). Tracker item and log changes only, `python3 scripts/ep01_tracker.py check` passed. Claude should refresh the dashboard using the tracker handoff; no dashboard artifact connection was used here.
7. PR against main, titled **Astra 13: Dozlo rear view from CP8 salvage**. Claude can coordinate the listed art corrections; Todd should review the still fit before approving its direction. Astra resumes native motion and the gated clip review when the art arrives.

DeepSeek Flash was started for the bounded Pillow script under the project workflow, but produced no file or implementation output before being interrupted. Codex reviewed the clean worker diff and implemented the scripts directly. No AI image generation or paid image API was used.
