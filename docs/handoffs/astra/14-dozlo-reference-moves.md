# Section 14 · Dozlo's walk, lean, yawn and ear lift from Todd's reference videos

**Fresh chat? Read [README.md](README.md) first (2 minutes), then only this file.** No AI image generation.

- **Goal (Todd, Dec 18):** Todd failed these four Dozlo move clips in the Dec 18 review and has now filmed himself doing
  each one. Use his videos to rebuild the motion so each move passes on its own.
- **Moves:** `D-WALK` (A10 calm walk), `P1-LEAN` (B1, **Dozlo half only**), `D-YAWN` (E6), `P2-D-EARLIFT` (E9).
- **Branch:** `astra/dozlo-reference-moves` from the latest `main`. **Output folder:** `docs/native/dozlo-reference-moves/`.
- **Rig:** koala only (`rive-projects/koala`: `production.rml.in` + `build_koala.py`). Don't touch the duck rig.
- **Ids (reserved, free on both rigs today):** view-model `0:180`–`0:189`, objects `0:100000`–`0:104999`. Check again
  in both `scene.rml` files before you use them.

## Todd's reference videos

Todd will give you the folder or drop the files into the chat. They are named by move ID, for example
`D-WALK_take1.mp4`, `P1-LEAN_take1.mp4`, `D-YAWN_take1.mp4`, `P2-D-EARLIFT_take1.mp4` (two takes each: natural, then
slower and bigger). He faces camera-right, like Dozlo, and starts and ends each take standing still for 2 s.

Use them for **timing, key poses, which part moves first, and how much each part moves**. Don't trace him frame by
frame, and **don't commit the videos or any frame of them** (they show Todd). Commit only the numbers you take from them
(`reference-notes.json`, see Finish) and renders of the rig.

## What Todd said about each failed clip (Dec 18, `docs/native/moves/REVIEW.md`)

| Move | Todd's verdict | Why it went wrong (Claude's read of the repo) |
| --- | --- | --- |
| `D-WALK` | Fail, no detail | The probe plays the rig's stock `walk_calm` (`0:801`, 48 frames). Like Dippa's old waddle, it is a short eased loop, so planted feet slide and the body rocks in sync. |
| `P1-LEAN` | Fail: "appears to have gotten wrong instructions" | Right: `remotion-studio/src/episodes/moves/P1-LEAN.json` drives Dozlo with a `reach`, not a lean. The engine has no explicit lean action yet; `bodyLean` only moves as a side effect of looks and reaches. |
| `D-YAWN` | Fail, no detail | The probe fires the stock `yawn` one-shot (`0:921`, 72 frames) on top of the standing idle with `"mixer": true` (calm idle off). |
| `P2-D-EARLIFT` | Fail: whole body wiggles; the ear lift itself was approved in PR #63 | The probe never drives `earR`/`earL`; it runs a `hold_focus` with calm idle off, so the body sways and leans. |

## Already done (don't redo or break)

- Calm idle `calmIdle` `0:80` (section 6, PR #56) and approved `D-IDLE`; seated pose and sit/stand (`P1-SIT`,
  `P1-SEATED` passed). Ears `earR` `0:90` / `earL` `0:91` (section 7, PRs #61, #63; ear shape approved, keep it).
- `bodyLean` (section 5, `docs/native/seated/controls.json`): native spine offset up to 0.12 rad either way, positive
  leans toward the facing direction.
- Head turn, gaze, blink, faces, crouch, wave, point, reach: passed. Don't change their keys.
- Dippa's waddle is the model for the walk rebuild: `waddle_walk` (`0:501`) in `rive-projects/duck/scene.rml`, approved
  Dec 17 (`P-WADDLE`). Read it for the key layout; don't edit it.

## Read only these

`docs/native/moves/REVIEW.md`, the four probe files in `remotion-studio/src/episodes/moves/` (`D-WALK`, `P1-LEAN`,
`D-YAWN`, `P2-D-EARLIFT`), `rive-projects/koala/production.rml.in` (`walk_calm`, `yawn`, `calmIdle`, `bodyLean`, ear
layers), `build_koala.py`, `docs/native/seated/controls.json`, `docs/native/capture-timing/controls.json`,
`docs/native/stillness/CLAUDE_HANDOFF.md`, and `rive-projects/duck/scene.rml` around `waddle_walk` only. Don't search the
rest of the repo.

## Do

1. **Read the videos.** For each move, write down from Todd's takes: duration of each phase, key-pose times, which body
   part leads and by how many ms, and how far each part moves (use the 2 s still at the start as neutral and scale by
   Todd's height to Dozlo's). Put it in `reference-notes.json`.
2. **D-WALK: new calm walk cycle.** Rebuild `walk_calm` in place (keep its name and id `0:801` so the engine needs no
   change). Real contact, down, passing and up poses taken from Todd's stride; **linear, held stance on the planted foot**
   (no easing on planted `FootTarget` keys) so the foot stays still; slow and heavy; small body bob; hips, torso and head
   **not** rocking in sync. Report the stride length in artboard px and the body speed that matches it, so Claude can set
   the walk speed in the engine. Pass check: planted foot moves under 2 px; no visible loop pop.
3. **P1-LEAN (Dozlo): a real lean.** Drive `bodyLean` directly (calm idle on, standing, feet planted) with the timing
   from Todd's video: lean in, hold about 2 s, lean back. If Todd's lean is clearly bigger than 0.12 rad at the hips, you
   may raise the native range (neutral stays 0, so defaults don't change) and say so in `controls.json`. If his head
   counter-rotates to keep his eyes on the target, report the head pitch per lean amount. Pass check: bends at the hips,
   feet move under 2 px, no wiggle.
4. **D-YAWN: rekey the yawn.** Rekey `yawn` (`0:921`) from Todd's timing: mouth opens wide, head tips back a little,
   eyes squeeze, shoulders lift, then settle. Render it with calm idle on. Use the existing mouth and face art; if the
   mouth can't open wide enough with what's there, stop and list the missing art instead of drawing any.
5. **P2-D-EARLIFT: ears perk, body still.** Calm idle on. Drive `earR`/`earL` together (keep the approved hinge and
   amounts), plus brows up and a tiny head lift (`headPitch`) only as much as Todd's video shows. Nothing else moves.
   Pass check: apart from the head lift and breathing, the head moves under 3 px over the clip.
6. **Render one 4–5 s review clip per move** at the standard staging (koala `x=486` at scale 0.8, 30 fps, through
   Remotion as in section 8), plain plate first, then once in context on `bg_woodland_trail_log.jpg`. Burn the move ID in
   the corner. Put the numbers each pass check needs (foot slide px, head drift px) in `checks.json`.

## Checks before showing Todd

README closing list items 1–3. **Expected default differences:** the walk and yawn rekeys change every frame that plays
`walk_calm` or `yawn`. List those PNGs by name in `CLAUDE_HANDOFF.md`; every other default PNG must still match byte for
byte. Cold replay identical. A test pattern that snaps between extremes is not the real motion: the review clips must
use the timing from Todd's video.

## Don't

Change `performance-engine/`, `rig.ts`, `capture.cjs`, `matte.cjs`, `production-qa.sh`, the duck rig, or the probe JSON
in `remotion-studio/src/episodes/moves/` (Claude fixes the probes so they plan a real lean, calm idle and the ears).
Mark nothing verified. No new art.

## Finish

README closing list. In `docs/native/dozlo-reference-moves/`: the four clips, a contact sheet, `reference-notes.json`
(per move: phases with start/end ms, leading part and lead in ms, amounts in artboard px or rad), `checks.json`,
`controls.json` (any control whose range or keys changed, in the README format) and `CLAUDE_HANDOFF.md` (what changed,
what Todd should review, what Claude should change in the probes and engine: the lean action shape, walk speed, ear and
yawn timing). Tracker notes on `D-WALK`, `P1-LEAN`, `D-YAWN`, `P2-D-EARLIFT` (leave them `blocked` → set to `built`
with "Todd reviews section 14 clips"; never `done`).
