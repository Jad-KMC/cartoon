# ENG-TEST: 40-second Dozlo and Dippa test scene (script, as built)

Plain-text copy of the Claude Doc (https://claude.ai/artifact/D62MQJobAhejzSXfMpY1Q5), so agents without a sign-in can read it. The scene file is `remotion-studio/src/episodes/eng_test.json`.

## What this test proves
The gate before Episode 1 animation. In 40 seconds both real rigs show: sitting and drawing, eyes leading the head, an entrance, two-way dialogue with different reactions, one prop handed from Dippa to Dozlo, a shared offscreen look with different timing, and a direct look at the viewer. Everything is free: code-drawn art, stand-in voices. Nothing here is final art or casting.

## Setting
Inside the hollow. An easel with paper on it, and a blue feather standing on a low side table just to its right. Dozlo sits at the easel on a cushion, three-quarter view facing screen right (x486). Dippa starts in the room at the right (x1350), walks to x810, and later steps in to x715 for the handoff (scale 0.8). The side table with the feather is just left of that spot.

## Beats
| Time | What happens | Line |
| --- | --- | --- |
| 0-5 s | Dozlo draws a slow curved leaf outline with the pencil in his right paw. Eyes follow the pencil tip, head a beat later, he breathes. | none |
| 2-10 s | Dippa waddles over from the right at the pace her planted foot allows (90 px/s, no foot slide), arrives at 8 s, spots the feather, brows up, leans in. | Dippa: "Ooh!" |
| 10-15 s | Dippa turns to Dozlo and talks fast (bouncing). Dozlo keeps his eyes on the pencil and finishes the stroke (13.6 s). Only then he lifts the pencil, slow-blinks, looks up at her. | Dippa: "Dozlo! Dozlo! Look!" |
| 15-20 s | Dozlo, slow and warm. Dippa bounces, brows lift, then steps in toward the side table (16.8-17.8 s). Dozlo listens with a small head tilt; he does not mirror her. | Dozlo: "Hmm... what did you find?" |
| 20-25 s | Dippa picks up the feather with her right wing and holds it out to Dozlo. | Dippa: "A treasure! For you!" |
| 25-30 s | Dozlo keeps the pencil in his right paw, reaches with his left paw, and takes the feather. One clean handoff: both grips touch, then she lets go with no snap. He keeps the feather to the end. | Dozlo: "Thank you, Dippa." |
| 30-35 s | A buzz from offscreen right. Dippa snaps eyes and head to it at once. Dozlo notices 450 ms later: eyes first. His head turn is not wired yet, so only his eyes move. | (buzz sound) |
| 35-40 s | Dippa turns to the viewer (the approved +0.35 look) and holds it. | Dippa, stage whisper: "It's the bee. She's having breakfast." |

## Why these choices
- The bee line reuses the joke picked for Episode 1, so the test also checks whether it lands.
- Dippa picks the feather up from the side table, not the floor, so she needs no crouch. She steps in to x715 first: from x810 the hands could not meet 105 px apart (Dozlo's seated left arm reaches 158 px from his shoulder, her wing 99 px).
- Dozlo keeps the pencil in his right paw and takes the feather with his left, because the engine cannot put the pencil down mid-scene. That gives him one prop in each hand. He keeps the feather after the take: the table is out of his left arm's reach from the easel.

## Assets (all free)
- Pencil: stubby yellow pencil drawn in code, on Dozlo's measured grip socket (key 5).
- Feather: the existing blue feather prop, drawn separately so the rig's built-in one is hidden.
- Background: code-drawn hollow plate (warm wall, round window, easel with paper, low side table, cushion). The painted master plate (BG-INT) comes later.
- Drawing line: the leaf outline, drawn progressively under the measured pencil tip.
- Voices: espeak stand-ins, timing only, not casting. Astra may redo them with Mac voices.
- Buzz: a short synthesized buzz.

## For Todd
1. Do the beats and lines work, especially the bee line as the closer?
2. Is the code-drawn plate fine for this gate, or do you want the painted hollow first (paid image credits, quoted first)?
3. Anything you want to see that is not here, like a yawn or Dozlo's rumble?
