# Section 11 · Surprised, thinking and sad faces from the art we have

**Fresh chat? Read [README.md](README.md) first (2 minutes), then only this file.** No image generation.

- **Start:** now. Can run alongside section 10 (different controls; merge order: whichever lands second rebases).
- **Branch:** `astra/expressions` from the latest `main`. **Output folder:** `docs/native/expressions/`.
- **Ids:** only if you need new inputs. Take the next free block on each rig after section 10's and say which.
- **Moves / items:** P1-SURPRISE, P1-THINK, P1-SAD for both characters. Lines they serve: Dozlo "Hmm. Let me think.",
  Dippa "Bye, yellow." and "I just wanted to make him something nice." (scenes 1, 4, 5, 10, 11).

## Goal

The tracker says to build these as **presets of the existing face controls** (brows, lids, gaze, head tilt/pitch,
mouth shapes), not as new fixed drawings. Find the best version of each face both rigs can already make, and show
Todd. Only if a face truly can't be made, list the missing art for Gemini.

## Do

1. For each character and each of surprise, think, sad: pick values for the controls that already exist (brows −1..1,
   lids, gaze, headTurn/tilt/pitch, Dozlo `eyes_*` and `mouth_*` swaps, Dippa bill/jaw within the 38 px cap,
   ears, `calmIdle`, breath). Make **two candidates per face** (for example "big surprise" and "small surprise").
   Think should include an eyes-up-and-aside gaze with a slow head tilt; sad should drop the head and brows and slow
   the breath.
2. Write them as data, not rig changes, if you can: `docs/native/expressions/presets.json`
   `{character, face, candidate, controls:{name:value}, onsetMs, holdMs, releaseMs, notes}` using native names and
   ranges (Claude maps them into the engine). Add rig inputs only where a preset needs a value no current input reaches.
3. **Clips** (3–4 s each): neutral → face → hold → back, per candidate, both characters (12 clips), plus one contact
   sheet of all 12 held frames. Add scratch audio of the matching line if you have it (optional).

## Checks before showing Todd

README closing list. If you added inputs, their neutral values must reproduce the accepted renders byte for byte.

## Don't

Draw new faces, change `performance-engine/`, mark anything verified, go above 38 px on Dippa's jaw.

## Finish

README closing list, `presets.json` + `controls.json` (if any inputs). Tracker: `P1-SURPRISE`, `P1-THINK`, `P1-SAD`,
`ENG-FACE` (note). `docs/native/expressions/CLAUDE_HANDOFF.md`, saying which candidate you'd pick and why.
