# Section 8 · Probe render round: path copy, contact and the move clips

**Fresh chat? Read [README.md](README.md) first (2 minutes), then only this file.**

- **Start:** now for part 1; part 2 after Gemini's brief 7 (PR #70, 32 move probes) merges.
- **Branch:** `astra/probe-round` from the latest `main`. **Output folder:** `docs/native/probe-round/`.
- **Reserved ids:** none. This section renders; it adds no rig controls.

## Goal

Gemini built engine features that only exist on paper until you render them natively: A14 walk path copy (PR #65) and
B11/B13 contact plus the pickup and handoff smoothing P3/P5/P7 (PR #67). Gemini's brief 7 adds one 3–5 s probe scene
per Ep 1 move. Todd passes moves one clip at a time, so render them all, in one sitting, the same way.

## Do

1. **Part 1 (now):**
   - Capture and render `remotion-studio/src/episodes/path_copy_probe.json` (Dippa copies Dozlo's walk, 600 ms late).
     Use `--mode=probe` and both `--timing=legacy` and `--timing=packet` if PR #68 has merged; legacy only otherwise.
   - Capture `remotion-studio/src/episodes/eng_test.json` once and cut 3–5 s excerpts around each prop pickup, each
     handoff and each pencil stroke (the moments PR #67 changed). Do not render the full 40 s for review.
   - Measure, from your capture results: the largest frame-to-frame prop move at each pickup and handoff (target ≤ 6 px),
     and whether any foot slides while Dippa follows the path (report px).
2. **Part 2 (after PR #70 merges):** run `npm run plan:moves`, then every capture command it prints, then render the
   `MoveReel` composition. One clip per move under `docs/native/probe-round/moves/<ITEM-ID>.mp4` and the reel.
   Fill the "clip" column of `docs/native/moves/REVIEW.md`; leave Todd's pass/fail column empty.
3. Any move that fails to plan or capture: list it with the diagnostic, don't fix the engine.

## Checks before showing Todd

README closing list, items 1–3 (verify both rigs, default regression, cold replay). Plus one contact sheet of part 1.

## Don't

Change rigs, `performance-engine/`, `capture.cjs`, `matte.cjs` or episode JSON other than to cut excerpts in a scratch
copy. Mark nothing verified.

## Finish

README closing list. Tracker: `ENG-LAYERS` note for A14/B11/B13, `PIPE-PROPS` note for P3/P5/P7, the move items you
rendered (note only). `docs/native/probe-round/CLAUDE_HANDOFF.md`.
