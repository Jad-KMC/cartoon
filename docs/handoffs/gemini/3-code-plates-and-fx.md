# Gemini brief 3 · Code: world plates and effects in Remotion

**Your second job, alongside the art in brief 2.** Your image generation has a daily limit, so when it runs out, work on
this. It's code only: no images to generate. Read the main brief (`README.md`) for the show and the plate format, but
**this brief replaces its "only `world-kit/`" rule for the files named below.**

## Goal

Get your world kit on screen. Today every scene is one flat background image (`scene.backgroundPath`). Your plates are
layered, with parallax, characters standing between layers, marks and a depth scale. Build the Remotion side that
renders them, then the code-drawn effects Episode 1 needs (a drifting leaf, a butterfly, ripples and drops) so the
characters can look at them and follow them as they move (move H15 in Todd's move list).

## Who else is working, and where you must not go

- **Astra** (Codex on Todd's Mac) is changing the Rive rigs (`rive-projects/`, `tools/native/`, `docs/native/`): calm
  idles, the seated arm, and Dippa's waddle from a reference video. Don't touch any of that.
- **Claude** owns `performance-engine/` and the rig adapters. Don't touch `performance-engine/`,
  `remotion-studio/src/lib/rig.ts`, `capture-load.ts`, `held-props.ts`, `drawn-line.ts`, `dippa-*.ts`, `dozlo-*.ts`,
  `remotion-studio/scripts/capture.cjs`, any existing test, or any existing episode JSON (`src/episodes/*.json`).
- **You may create** new files under `remotion-studio/src/lib/world/`, `remotion-studio/src/components/world/`,
  `remotion-studio/src/episodes/previews/`, `remotion-studio/scripts/world/`, and `remotion-studio/public/assets/plates/`.
- **You may edit** only `remotion-studio/src/types/episode.ts` (add optional fields), `remotion-studio/src/Root.tsx`
  (add compositions), `remotion-studio/src/components/EpisodeComposition.tsx` (the small hook in part A3), and
  `remotion-studio/package.json` (add scripts). Every existing scene must render exactly as before.

## Facts from the code (checked Dec 17)

- Compositions take their size from the episode JSON (`width`, `height`, `fps`); every episode today is **1920 × 1080
  at 30 fps**. Plates are **2880 × 1620** canvas px with a 1920 × 1080 `wide` crop, so a `wide` crop maps canvas px to
  screen px 1:1. Don't hard-code the size: read it from the scene's episode.
- `EpisodeComposition.tsx` draws, inside one camera transform: the background `<Img>`, then `RivePuppet` for `koala`
  (Dozlo) and `duck` (Dippa), then props, effects and the drawn line. Characters are placed by `CharacterKeyframe`
  `{sec, x, y, scale?, flipX?}` in screen px, with `y` = feet.
- Base character scale: Dozlo 1.0, Dippa 0.8. A plate's `depthScale` multiplies that base by foot y. Dozlo's art faces
  screen right and Dippa's faces screen left, so `facing` turns into `flipX` differently for each.
- Static files load with `staticFile('assets/...')` from `remotion-studio/public/assets/`.
- Plate format: `docs/handoffs/gemini/schemas/plate.schema.json`; real example: `world-kit/plates/ep01/hollow_int/plate.json`.
- Local render that works in the cloud: `npx remotion render src/index.ts <Id> out/<file>.mp4 --codec=h264 --crf=18`
  (add `--browser-executable=<chromium path>` if your machine needs it).

## Part A · World plates (do first)

1. **Sync script** `remotion-studio/scripts/world/sync-plates.cjs` (npm script `sync:plates`): copies each
   `world-kit/plates/ep01/<id>/` (`plate.json`, `layers/`, `variants/`, `masks/`, `inserts/`) to
   `remotion-studio/public/assets/plates/<id>/`. It fails loudly if a layer file named in `plate.json` is missing.
   Commit the copied files for plates that have final layers; skip concept-only plates and say which.
2. **Pure maths** `remotion-studio/src/lib/world/plate.ts` (no React, no Remotion imports, so Node tests can load it):
   - `cropTransform(crop, comp)` (comp = the episode's `[width, height]`): canvas px → screen px for a crop `[x, y, w, h]`.
   - `layerOffset(layer, cameraCrop, restCrop)`: how far a layer shifts on screen when the camera moves from the rest
     crop to another crop. `parallax` 1.0 moves with the stage, 0.1 barely moves.
   - `floorYAt(plate, x)`: the floor-line y at canvas x (linear between points).
   - `scaleAt(plate, footY, who)`: base scale × depth scale (linear between the two samples, clamped).
   - `markPose(plate, markId, crop)`: `{x, y, scale, flipX}` in screen px for a character standing on a mark, using
     `who` and `facing` from the mark.
   - `resolveMarks(scene, plate)`: returns a **copy** of the scene where any character keyframe with a `mark` gets its
     `x`, `y`, `scale` and `flipX` filled in. It doesn't change keyframes without a `mark`.
3. **Rendering**: `remotion-studio/src/components/world/WorldPlate.tsx` with a `side: 'back' | 'front'` prop. `back`
   draws layers with `z < 0`, and `front` draws layers with `z > 0`. It applies the parallax offsets, `blend`, `visible`,
   the chosen `variant`, and layer show/hide keyframes over time. In `EpisodeComposition.tsx`, add the smallest
   possible hook: when `scene.plate` is set, draw `<WorldPlate side="back">` instead of the background `<Img>`, and
   `<WorldPlate side="front">` after the characters and props. Without `scene.plate`, nothing changes.
4. **Types** in `episode.ts`, all optional: `EpisodeScene.plate?: {id: string; variant?: string; crop?: string;
   camera?: Array<{sec: number; crop: string | [number, number, number, number]}>; layers?: Array<{sec: number;
   name: string; visible: boolean}>}` and `CharacterKeyframe.mark?: string`.
5. **Preview composition** `PlatePreview` (npm script `render:plates`): every plate with final layers for 6 s each. It
   starts on `wide`, eases to another crop and back so the parallax shows, draws the floor line and labelled marks as
   an overlay, and puts grey placeholder silhouettes (sized the way `RivePuppet.tsx` sizes each character at scale 1, read it, don't change it) on
   each mark using `markPose`. The overlay and silhouettes are for this preview only.
6. **Tests** `remotion-studio/scripts/world/plate.test.cjs` (npm script `test:plates`; compile `src/lib/world/*.ts`
   with `tsc` into a temp folder the way `build:rig` does): crop maths, parallax 1.0 vs 0.1, floor-line interpolation,
   depth-scale clamp, flipX for each character, `resolveMarks` leaves unmarked keyframes untouched, and every
   committed plate loads with all its layer files present.

## Part B · Effects the characters can track (after A merges)

For each effect: a pure function in `remotion-studio/src/lib/world/fx/<name>.ts` that returns the effect's state at a
time (position in screen px, rotation, scale, opacity), deterministic from a `seed`, plus a component in
`remotion-studio/src/components/world/fx/`. The position function matters most: Claude will point character gaze and
head at it.

| Effect | Scenes | What it does |
| --- | --- | --- |
| `driftingLeaf` | 4, 3 | A leaf falls with a side-to-side sway and a slow turn, and settles at a given end point (on a head, in wings, on the ground). Uses the `red_leaf` prop sprite when it exists, otherwise a placeholder. |
| `butterfly` | 9 | Flutters along a path through given points: wing open/close at about 6 Hz, landings that hold, a circle around a point. Code-drawn yellow wings are fine for now. |
| `ripple` | 5, 11 | An expanding, fading ring on a water mask, from a point and a time. |
| `drop` | 7 | One falling drop with a small splash: "plip" off Dozlo's nose. |

Scene JSON gets an optional `worldFx` list (add the type to `episode.ts`). Add a preview composition `FxPreview` and
tests for determinism (same seed gives the same positions) and end points (the leaf lands exactly on its end point).

## Checks before each PR

- `npm run typecheck` passes.
- `npm run test:plates` passes, and `npm run test:rig` still passes unchanged (proves you didn't break the pipeline).
- `npm run render:eng-test` gives the same frames as `main` for a few sample frames (proves existing scenes are
  untouched). Compare with `-ss` stills at 2 s, 20 s and 38 s.
- The preview mp4s are committed under `docs/world-kit-previews/`, so Todd can watch without running anything.

## Deliver

Branch `gemini/remotion-plates` for Part A, `gemini/remotion-fx` for Part B, from the latest `main`. Use one PR each
into `main`, titled `World kit code: plates in Remotion` and `World kit code: tracked effects`. In the body, list the
files, the test output and the preview mp4 path. Tracker: set `BG-LAYERS` (Part A) and `FX-LEAF`, `FX-BUTTERFLY`,
`FX-WATER` (Part B) as the main brief's section 11 says. Todd merges.
