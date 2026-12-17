# Gaze lock (H7), moving look targets (H15) and the breathing drive (F5)

All three are **probe-only** scene opt-ins (production mode refuses them with `E_UNSUPPORTED`) until Astra's native
probe ([handoff](../handoffs/astra/probe-F5-H7-H15.md)) and Todd's review. A scene with `"mixer": true` plans exactly as
before.

```json
"mixer": {"gazeLock": true, "calm": true}
```

## H7 · gaze lock

**Why ENG-TEST drifted to the audience.** The mixer splits a look between eyes and head (Dozlo's head takes 60%) and
subtracts the head from the eyes. Dozlo's `headTurn` is still *proposed*, so it is never lowered: the head never turns,
and his eyes showed only about 40% of each look (gaze 0.17 against a wanted 0.42). Dippa's head turn lowers to
`headYaw = -1 + clamp(turn, 0, 1)`: turning toward Dozlo (away from camera) clamps to the three-quarter view, so her eyes
also fell short. A 500 ms gap between two looks at Dippa (k.up → k.dippa) released his eyes to rest.

**With `gazeLock`:**

- The eyes counter the head **as the rig shows it**: 0 for a head channel this mode does not lower, else clamped to the
  contract's `aimRange` (rig space; Dippa `headTurn` = `[0, 1]`). Authored head overrides are included.
- Looks at one target separated by less than the persona's release time are one look.
- `ActorCurves.aimAt(ms)` gives the shown and wanted aim; the planner warns `W_GAZE_LOCK` when a held look misses by more
  than `GAZE_LOCK_TOLERANCE` (0.05 gaze units, about 20 px at Dozlo's range), e.g. ENG-TEST's off-screen buzz at x1600.

## H15 · moving look targets

- `{"kind": "path", "keys": [{"ms": 0, "x": 600, "y": 300}, …]}`: world px at absolute scene ms, Catmull-Rom through
  every key, held before the first and after the last.
- `{"kind": "fx", "id": "fly"}`: an entry of `scene.worldFx`. `remotion-studio/src/lib/rig.ts` `mixerOptions()` passes
  `fxAt(id, ms)` = `evaluateWorldFx(item, ms / 1000)` x/y, the function that draws the effect, so the eyes and the
  drawing can't disagree. The engine refuses an fx look when no positions are supplied.
- Only `look_at` and `hold_focus` take them. Eyes follow live once they arrive (the head follows through its own lag).

## F5 · breathing drive

- Lowered only with `calm` (the legacy idles and `seated_idle` breathe on their own). `rig.ts` also writes Astra's
  `calmIdle` = 1 whenever `locomotionState` is 0 (seated postures included), 0 otherwise.
- `breath` (contract: wired; native `0:71` Dozlo, `0:81` Dippa, 1.0 ≈ 2 px standing, 3 px seated Dozlo): slow cosine
  from the persona (Dozlo 4.6 s, depth 0.8; Dippa 3.4 s, depth 0.7), a fuller inhale over 600 ms before each of the
  actor's lines, let out to 15% over the line (up to 3 s), back to the cycle over 800 ms.

## Tests

`performance-engine/test/gaze-breath.test.ts` (engine) and `remotion-studio/scripts/gaze-breath.test.cjs` (in
`npm run test:rig`, against the probe episode). Regenerate the probe with
`python3 remotion-studio/scripts/gaze-breath/build-probe.py`.
