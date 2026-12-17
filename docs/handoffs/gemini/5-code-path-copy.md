# Gemini brief 5 · A14 path copy (engine, code only)

Claude ran out of usage; you pick up its engine items. Branch `gemini/path-copy`, PR against main.

**Move A14 (Ep 1 move list):** one character walks the same route another just walked (follow-the-leader / retracing steps). Ask Todd for the move-list row text if anything below is unclear.

## Read only
`performance-engine/src/mixer.ts` (look targets `{kind:'path', keys}` and `pathAt`), `src/types.ts`, `src/schema.ts`,
`test/gaze-breath.test.ts` (test style), `docs/performance_engine/GAZE_LOCK_AND_BREATH.md`, `remotion-studio/src/lib/rig.ts` (`mixerOptions`).

## Do
1. Add an opt-in performance field so a walk can say `path: {copyOf: '<performance id>', delayMs, offset?: {x,y}}`: the follower's keyframed x/y over time = the leader's placement curve, delayed, plus offset.
2. Validation: unknown id, a leader that is not a walk, copying yourself, or a follower that would overlap the leader (< 120 px apart at scale 0.8) are diagnostics (`E_PATH_COPY`, `W_PATH_OVERLAP`) with a fix string.
3. Walk speed must keep the measured stride (reuse the existing `E_FOOT_SLIDE`/`W_FOOT_SLIDE` checks; do not invent a new speed).
4. Tests in `performance-engine/test/path-copy.test.ts`; `npm test` passes, legacy route byte-identical (the oracle tests).
5. A probe episode `remotion-studio/src/episodes/path_copy_probe.json` (3-5 s, Dippa copies Dozlo's walk with 600 ms delay) for Astra to render.

## Don't
Touch rigs, `capture.cjs`, `matte.cjs`, the contract statuses, or packet timing. Update tracker (HANDOFF.md "When you stop") and run `python3 scripts/ep01_tracker.py status`.
