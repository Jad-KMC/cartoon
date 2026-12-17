# Gemini brief 4 · Code: the Episode 1 timed animatic

**Your next code job after brief 3 Part B.** No image generation. The same file rules as brief 3 apply: stay out of
`performance-engine/`, `rive-projects/`, `tools/`, `art/`, `reference-sheets/`, the rig adapters
(`remotion-studio/src/lib/rig.ts`, `capture-load.ts`, `held-props.ts`, `drawn-line.ts`, `dippa-*.ts`, `dozlo-*.ts`),
`capture.cjs`, existing tests and existing episode JSONs.

## Goal

Todd wants to judge Episode 1's **timing and staging** before every move is animated. Build a timed animatic
(tracker `PREP-ANIMATIC`) for the whole 9:17 episode from `docs/episodes/ep01_screenplay.md`. It uses your plates and
marks, grey stand-in characters, free stand-in voices and on-screen move labels. It's a planning tool, not the show:
nothing in it needs the Rive rigs.

## Part A · Scratch voices (tracker `PREP-SCRATCH`)

- `remotion-studio/scripts/animatic/make-voices.py`: one wav per spoken line in the screenplay, made with espeak-ng
  the same way `remotion-studio/scripts/eng-test/make-voices.py` does (copy its voice settings: Dippa `en-us+f4`,
  high pitch, quicker; Dozlo `en-us+m3`, low, slow). Sung lines (scene 2 theme, scene 6 chant) can be spoken. Write
  `public/audio/animatic/<line_id>.wav` and `scripts/animatic/lines.json` (`id, scene, speaker, text, cueSec,
  durationSec`). `cueSec` comes from the screenplay's timestamps.
- Don't commit generated audio over 20 MB total. If it's larger, commit the script and `lines.json` only, and say so.

## Part B · Animatic scenes and composition

- `remotion-studio/src/episodes/animatic/ep01_animatic.json`: 13 scenes in the existing `EpisodeScene` format, each
  with `plate` (your plate per scene: hollow_ext 1–2, hollow_int 3, 12, 13, trail 4, creek_bend 5–7, glade 8–9,
  puddle_bend 10–11), `camera` crops, and character keyframes on **marks** where a mark exists (raw x, y only where no
  mark fits). Timing follows the screenplay's cue times exactly; leave the written holds and silences in.
- `remotion-studio/src/components/animatic/`: an `AnimaticComposition` that renders a scene with `WorldPlate` back and
  front, grey silhouettes for Dozlo and Dippa (reuse PlatePreview's, facing from `flipX`), the voice audio, a caption of
  the current line, and a small label naming the **move IDs** happening right now (from Todd's move list, for example
  `A1 waddle`, `P10 knock`). Keep the labels in the scene JSON as an optional `animaticNotes: [{sec, text}]` field
  (add it to `episode.ts` as optional).
- Composition `Ep01Animatic` in `Root.tsx`, npm script `render:animatic`. It must **not** use `EpisodeComposition` or
  `RivePuppet` (the animatic has no captures).
- Effects from brief 3 Part B (leaf, butterfly, ripple, drop) go where the screenplay has them.

## Move IDs for the labels

Use the IDs from Todd's doc. The ones you'll need most: A1 waddle, A2 patter, A3 start/stop, A4 turn round, A8 hop,
A10 Dozlo walk, A15/A16 sit/stand, H5/H6 look at viewer, H14 look over shoulder, P3 pick up, P4 put down, P5 hand
over, P7 draw, P10 knock, P13 raise one wing, P14 cup wings, P19 hold board, P21 satchel, P22 net, B5 shake dry, B7
flutter, B12 head as a step, B14 lean on arm. When unsure, describe the action in plain words without an ID.

## Checks

- `npm run typecheck`, `npm run test:plates` and `npm run test:rig` pass, and existing compositions render the same.
- A test `scripts/animatic/animatic.test.cjs` (npm script `test:animatic`) checks that every spoken screenplay line
  has a wav and a cue, scene start times match the screenplay headings, and every `mark` used exists on its plate.
- Render the full animatic (about 9 minutes) to `docs/world-kit-previews/ep01-animatic.mp4` at 960×540 to keep it
  small (pass `--scale=0.5`).

## Deliver

Branch `gemini/ep01-animatic` from the latest `main`, one PR into `main` titled `Episode 1 animatic`. Tracker: set
`PREP-ANIMATIC` and `PREP-SCRATCH` as the main brief's section 11 says. Keep `tracker.json` in its current format
(2-space indent, same key order) and change only your rows and one log entry.
