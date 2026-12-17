# Gemini brief 7 · One probe clip per move, and the move-review page (code only)

Branch `gemini/move-clips`. Can run alongside brief 6.

Todd's rule: every Ep 1 move gets its own 3-5 s clip that he passes; full scenes wait. Astra renders natively; you prepare.

## Read only
`docs/episodes/ep01_tracker/tracker.json`, `HANDOFF.md`, existing probes in `remotion-studio/src/episodes/*_probe.json`,
`remotion-studio/src/Root.tsx`, `remotion-studio/package.json`.

## Do
1. For every tracker item whose status is `built` or `partial` and that names a Dozlo/Dippa move, write a 3-5 s probe scene in
   `remotion-studio/src/episodes/moves/<ITEM-ID>.json` (performance route, mode probe, staging koala x486 / duck x810 at 0.8, 30 fps). One scene per move. Skip moves that need Todd's reference video (say which in the PR).
2. One script `remotion-studio/scripts/moves/plan-all.cjs` (`npm run plan:moves`) that plans every move file and fails on any error diagnostic, and lists the capture commands Astra runs (`node scripts/capture.cjs src/episodes/moves/<id>.json --mode=probe`).
3. A `MoveReel` Remotion composition that plays the captured moves in order with the item id burned in a corner (review only).
4. A markdown checklist `docs/native/moves/REVIEW.md`: one row per move, columns id, clip, Todd pass/fail, notes.

## Don't
Rigs, engine source, capture timing. Tracker: add `where` = the move file for each item you covered.
