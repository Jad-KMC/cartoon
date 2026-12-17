# Astra: render the ENG-TEST 40-second scene

This is the gate before Episode 1 scene production. Todd passes or fails it from your render. Everything in it is free: a code-drawn plate, a pencil drawn in code, espeak stand-in voices and a synthesized buzz. Nothing is final art or casting.

Beats (full script, no sign-in needed: docs/performance_engine/ENG_TEST_SCRIPT.md):
- 0-14 s: Dozlo sits at the easel and draws a leaf outline with the pencil in his right paw. The pencil line must appear under the pencil tip.
- 2-10 s: Dippa waddles over from the right (x1350 to x810, slow, 90 px/s so her feet do not slide), spots the feather, brows up, leans in. "Ooh!"
- 10-20 s: Dippa and Dozlo talk. Dozlo finishes the stroke, slow-blinks, looks up, small head tilt.
- 16.8-17.8 s: Dippa steps in to x715 (hands must meet 105 px apart). 20-30 s: Dippa lifts the feather off the table, presents it. Dozlo takes it with his LEFT paw (the pencil stays in his right), says thanks, and keeps it.
- 30-35 s: buzz from offscreen right. Dippa snaps eyes and head; Dozlo's eyes go first (his head does not turn yet, it is not wired).
- 35-40 s: Dippa looks at the viewer (+0.35) and says "It's the bee. She's having breakfast."

Before you run anything, read the scene and the plan for staging mistakes. Report anything that looks wrong instead of working around it. Do not mark anything verified. Todd reviews first.

## Run
    cd /Users/todd/Documents/cartoon
    git fetch origin claude/project-thread-0glf2g && git checkout claude/project-thread-0glf2g
    cd remotion-studio && npm ci && npm run build:rig
    npm run plan:eng-test            # no errors; warnings allowed: look saturation, and W_REACH_UNLEARNED for Dozlo's left arm (first capture aims blind)
    npm run capture:eng-test         # = node scripts/capture.cjs src/episodes/eng_test.json --mode=probe
    npm run render:eng-test          # writes out/eng_test.mp4 with the voices and the buzz

The capture loops (reach solve): it prints "reach round N" lines, each is a full re-capture, and 2 or 3 rounds is normal. The scene runs at 30 Hz native sampling because Dippa speaks (speech-curve-2), so the capture is bigger than the round-3 probe: expect it to take a while.

Staging: Dozlo seated at x486, Dippa x810 at scale 0.8, stepping in to x715 for the handoff (324 px was too far for his seated left arm; the planner now says so). If the plan fails with E_REACH, send the full message; it names how far to move things.

## Contact sheet
Make one PNG with a frame at each of these seconds (ffmpeg tile, 4 columns, label each with its second): 2, 6, 8.5, 12, 14.5, 17, 21, 23, 25, 27, 29.5, 31, 33, 36, 38.5, 39.9.
    for t in 2 6 8.5 12 14.5 17 21 23 25 27 29.5 31 33 36 38.5 39.9; do ffmpeg -y -ss $t -i out/eng_test.mp4 -frames:v 1 -vf scale=480:-1 /tmp/cs_$t.png; done
    (then tile them, e.g. ffmpeg -pattern_type glob -i '/tmp/cs_*.png' ... or montage)

## Report
- The reach lines (worst px per round) and whether any scene printed "stopped improving".
- Commit these on a branch and tell Todd the branch: out/eng_test.mp4, the contact sheet, public/captures/eng_test/reach-report.json and performance-engine/contract/reach-calibration.json (capture updated it).
- What you see, short, for each:
  1. Does the pencil line grow under the tip along the leaf, and does it stay on the paper (paper is x565-755, y455-575, and the line must not cross Dozlo)?
  1b. Where is Dippa looking while they talk (should be at Dozlo)?
  2. Dippa's walk (x1350 to x810, then x715): do the planted feet still slide? Does the cycle itself look natural at this pace? (The cycle is the rig's own; if it still reads badly, say so and we will look at time-scaling the cycle.)
  3. Feather: lift off the table (it should glide to her wing over 0.3 s, no jump), presentation, Dozlo's left paw on the quill, no jump at transfer. It stays in his hand to the end.
  4. Do the mouths match the stand-in voices? (Voices are espeak, so judge timing only.)
  5. The buzz look and the final look at the viewer.
- Known limits (do not fix, just confirm): Dozlo's head turn and tilt are not wired (tilt uses headPitch), so his buzz reaction is eyes only; Dippa cannot turn her head farther screen right, so her buzz look is eyes plus the head turning toward frontal; the plate is code-drawn.
