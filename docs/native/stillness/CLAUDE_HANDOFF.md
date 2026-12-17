# Section 6 · Stillness and rest pose

[Review reel](reel.mp4) · [Contact sheet](contact-sheet.jpg) · [Native controls](controls.json) · [Per-frame measurements](head-tracks.json)

## Todd review

- [F1](F1.mp4) and [F2](F2.mp4) show calm standing. Both head origins moved 2 px vertically and 0 px horizontally over 10 seconds. The planted ankles registered 0 px of displacement. Dippa’s tail stays quiet with the wag cue off.
- [F3](F3.mp4) shows the seated reach and stroke on the empty plate. Dozlo’s head registered 0 px of travel through the 15-second native test. [F4](F4.mp4) shows the seated rest. Both elbows measured about 15° of bend.
- [H2](H2.mp4), [H4](H4.mp4), [E3](E3.mp4), [E6](E6.mp4), [E10](E10.mp4), [B6](B6.mp4) and [B9](B9.mp4) use the existing facial and body moves. For B6, check whether the stock forward lean reads as dabbling. E3 gives each expression one second total across two passes so the clip stays under five seconds. E9 was optional and was skipped because the two mesh views need separate ear-pivot tuning.

## Stroke sway

The original ENG-TEST command stream replayed the two-second standing loop about every 13 display frames while Dozlo drew. In a stretch with seven changing bindings per frame, Rive CLI 1.14.1 runs about nine native 60 Hz ticks per 30 Hz display frame. Seven come from the data writes and two come from the serialized time advance. A 120-tick idle loop then takes about 13 display frames. The first 12 seconds of the saved Dozlo batch reproduced 15 px of horizontal drift on main and 0 px with the calm seated base. In a clock-budgeted native test, the old sway also occurred with reach disabled. Use the per-frame tracks named `eng-test-original`, `eng-test-calm`, `F3-main` and `F3-main-no-reach`.

## Claude handoff

- Wire `calmIdle` for idle beats on both rigs after Todd’s review. Use Dozlo’s existing posture sequence `1 → 2 → 3 → 0` for sit, hold, rise and standing. Preserve the existing reach and socket bindings.
- Drive Dozlo’s existing `breath` and Dippa’s new `breath` with a slow eased rise and release. The four-second probe measured about 2 px on standing Dozlo, 3 px on seated Dozlo, and 2 px on Dippa. Coordinate Dippa’s `tailWag` cue with calm idle.
- Budget Rive time spent on data writes in the capture path before using it for time-sensitive idle and body actions. Keep individual review clips as the gate for resuming full ENG-TEST.
- Refresh the tracker dashboard from the merged JSON. This workspace did not expose the Claude artifact tools.

## Closing checks

Both Rive projects verified with zero errors and warnings. The sequential two-matte regression reproduced all 324 PNGs from current main byte for byte. Against the older accepted manifest, 127 of 127 Dozlo PNGs and 173 of 197 Dippa PNGs matched. The 24 Dippa differences are `locomotionState=1` walk samples that already differed on main after PR #53.

The three native F1–F3 marker runs matched their cold replays byte for byte. The reported tracks use the centroid of a 7 px marker at the head visual’s origin in the 720 px artboard, at 30 fps. The short videos use 1280×720 native captures. Tracker updates cover P1-SEATED, P1-SIT, D-IDLE and P-IDLE. Review is pending.
