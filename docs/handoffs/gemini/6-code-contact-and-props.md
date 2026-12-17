# Gemini brief 6 · B11/B13 contact and prop fixes P3/P5/P7 (engine + compositor, code only)

Branch `gemini/contact-props`. Starts after brief 5 merges (both touch `mixer.ts`). Ask Todd for the move-list rows B11, B13, P3, P5, P7 if unclear.

## Read only
`performance-engine/src/{mixer,props,reach}.ts`, `docs/performance_engine/REACH_SOLVE.md`, `remotion-studio/src/lib/held-props.ts`,
`remotion-studio/src/components/HeldProps.tsx`, `remotion-studio/scripts/reach-solve.test.cjs`, `held-props.test.cjs`.

## Do
1. **B11/B13 contact** (a paw/wing resting on the other character or an object and staying put): a performance `contact: {target: {kind:'actor'|'prop', id, anchor}, holdMs}` that becomes a reach goal at the target's socket/anchor every sample, weight eased 150 ms in/out. Goals out of reach -> `E_REACH` (existing). Contact must not slide more than 3 px while held (test it on the existing reach calibration).
2. **P3 pickup jump:** the prop must not jump when ownership switches at pickup; blend from rest point to grip socket over the existing contact window (`held-props.ts`). Test: max frame-to-frame prop move at pickup <= 6 px on the fixture `remotion-studio/scripts/fixtures/hands-round2`.
3. **P5 handoff snap:** same at a give: no frame where the prop moves > 6 px between hands.
4. **P7 pencil line off the paper:** clip `DrawnLine` strokes to the drawing board rect and fail the plan-check if > 5% of a stroke falls outside.
5. `npm test` (engine) and `npm run test:rig` (remotion-studio) pass; add your tests to `test:rig`.

## Don't
Rigs, `capture.cjs`, packet timing, contract statuses. Tracker + STATUS as usual.
