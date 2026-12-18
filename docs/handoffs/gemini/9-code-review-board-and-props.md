# Gemini brief 9 · Checkpoint review board and props on screen (code only)

Branch `gemini/review-board`. No image generation. Can run alongside brief 8 in a second chat. Read the main brief
(`README.md`) for the prop and plate formats, and brief 8 for the checkpoint loop this page serves.

## Part A · Review board for Todd's checkpoints (`world-kit/` only)

Todd passes or fails every brief 8 batch. Make that one page instead of a long chat.

1. `world-kit/tools/make_review.py <CP-id> <file>...` (Python 3 + Pillow only): builds `world-kit/review/<CP-id>/review.png`
   (numbered tiles: number, id, pixel size; props at 1x on mid grey and on their plate; plates as default and 9:16 crop;
   character sets as fit previews) and a starter `review.json` `[{n, id, file, check}]` with `check` left for Gemini to fill.
2. `world-kit/review/index.html`: static, no build, no network, same rules as the viewer
   (`python3 -m http.server` from `world-kit/`). Pick a checkpoint from `world-kit/review/index.json`; show each tile
   large with its `check` line; Pass / Redo buttons and a note box per tile; keyboard keys (P, R, arrows).
   "Copy verdict" puts a short text on the clipboard, e.g. `CP3: pass all except 2 (crest too tall), 6 (fringe)`, and
   "Download verdict" saves `verdict.json`. Verdicts kept in `localStorage` per checkpoint.
3. Extend `check_kit.py`: every `review.json` parses, every `file` exists, numbers are unique and match the tiles.
4. Try it on the existing kit: build `CP0-demo` from the approved `hollow_int` layers and the three pebble/net props.

## Part B · Props in Remotion, held by the real sockets

The engine reads props from `remotion-studio/public/assets/props/`. Today Claude copies them by hand.

1. `remotion-studio/scripts/sync-props.cjs` (`npm run sync:props`), modelled on `sync-plates`: copies
   `world-kit/props/ep01/*.png` to `remotion-studio/public/assets/props/ep01/`, and writes
   `remotion-studio/src/lib/world/props-ep01.ts` (typed `SceneProp` entries from `props.json`: `id`, `spritePath`,
   `size`, `grips`, `holdAngle`; kit-only fields kept in a separate `kitExtras` map). Never deletes files it didn't write.
2. A `PropPreview` composition (review only, 1920 × 1080, 30 fps): every prop for 2 s, first resting on the
   `hollow_int` floor line at its `restPoint`, then held by Dozlo's `gripR` and by Dippa's grip using the mock socket
   results in `performance-engine/fixtures/results/handoff/` through the existing compositor
   (`remotion-studio/src/lib/held-props.ts`). Prop id burned in a corner. States cycle once each.
3. `npm run test:props` (add it to `test:rig`): every synced prop's PNG size equals `size`, grips inside the sprite,
   every state the same size, and the held pose puts the grip pixel within 1 px of the socket.
4. A rendered `PropPreview` mp4 in the PR (draft quality is fine).

## Don't

Rigs, `performance-engine/src/`, `capture.cjs`, `matte.cjs`, packet timing, contract statuses, `held-props.ts`
behaviour (read it, don't change it; if it's wrong, say so in the PR). Tracker: `PIPE-PROPS` (note only, Claude owns the
row) and `BG-LAYERS`; follow HANDOFF.md "When you stop".
