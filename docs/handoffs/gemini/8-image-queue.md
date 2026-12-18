# Gemini brief 8 · The Episode 1 image queue, with checkpoints for Todd

**Read this after the main brief (`README.md`) and brief 2 (`2-move-list-art.md`).** Everything in them still applies:
work only in `world-kit/`, `gemini/*` branches, PR into `main`, Todd merges, `check_kit.py` must pass, never overwrite
a delivered file (`_v2`, `_v3`).

**Date:** 18 December 2026. **From:** Claude, for Todd.

## Why this brief exists

You now generate images through kie.ai (`tools/kie/kie.py`, PR #66), so the daily limit of your built-in image tool no
longer sets the pace. Todd wants one long, ordered list you can work straight through, with **checkpoints** where you
stop and he passes or fails what you made. This page is that list. It replaces the loose "then the rest of Phase 2 and
Phase 3" at the end of brief 2's order of work; brief 2's steps 3 to 6 are folded in below in the same order.

## The loop for every batch

1. **Quote.** Before a batch, post in chat: number of images, model, size, estimated credits and dollars, and the
   current balance (`python3 tools/kie/kie.py balance`). Wait for Todd's "go". If Todd has given a standing cap
   ("go up to N credits a batch"), a batch under that cap needs no separate go; say so in the PR.
   Pass `--budget-usd` to match what Todd approved (the client's default is $1 per 24 h).
2. **Generate.** One try per image. Retry only when the image fails a check below, at most twice; after that, flag it
   in the PR instead of trying again. Always attach style references (see "References to attach").
3. **Cut and fit.** Clean straight alpha, no white or dark fringe, sizes exactly as the main brief says, `@2x` copies
   for props, state PNGs on the same canvas and grip as the main drawing. Add new props as `props.d/<id>.json`, new sets as
   `parts.json` with a `"title"` (no `kit.json` edit), and never commit the contact sheet (README, "Avoiding merge conflicts").
4. **Self-check** before showing Todd (fix or flag every miss):
   - `python3 world-kit/tools/check_kit.py` passes (sizes, alpha fringe, grips inside sprites, yellow share).
   - No letters, numbers, signatures, watermarks; no characters or animals in plates.
   - Colour rules (main brief 5.3): yellow only where the story allows it; the red leaf is the only red leaf; the blue
     pebble is the only bright blue thing in the creek.
   - Style matches the approved `hollow_int` final layers and `blue_pebble.png` (soft outline, gentle shading, no cast
     shadow on props, light from the upper left).
5. **Checkpoint PR.** One PR per checkpoint, titled `World kit: CP<n> <name>`. Include:
   - `world-kit/review/CP<n>/review.png`: every new image as a **numbered tile** (number, id, size). Props at 1x on mid
     grey **and** at 1x on the plate they belong to; held props also shown hanging from the viewer's dummy socket.
     Plates as the flattened default crop plus the 9:16 crop. Character parts as the fit preview.
   - `world-kit/review/CP<n>/review.json`: `[{n, id, file, check}]`, where `check` is one line saying what Todd should
     look at for that tile.
   - A spend table (image, model, size, credits, tries) and the `check_kit.py` output.
   - Tracker rows updated (main brief section 11).
6. **Stop.** Do not start the next batch until Todd answers. His answer looks like "pass all" or "pass except 3, 7:
   note". Redo only the failed tiles, as `_v2`, in a small follow-up commit on the same PR, then carry on.

## References to attach (kie.py `--ref`, up to 10)

- Always: `reference-sheets/concept_koala_duckling.jpg` and one approved plate layer (`world-kit/plates/ep01/hollow_int/layers/stage.png`).
- Props: `world-kit/props/ep01/blue_pebble.png` and `net.png` (the approved prop style), plus the plate concept the
  prop lives in.
- States and frames of one prop (bitten leaf, butterfly frames, satchel states): the **approved main drawing** of that
  prop, and say "same object, same canvas, same lighting" in the prompt.
- Character parts: the rig parts named in the brief for that set plus the set's fit preview so far.
- Plates: that plate's approved concept (`concept_v2` where one exists, else `concept_v1`).

## Model and size defaults (Todd's rules)

- Props, states, frames, small parts: `nano-banana-2` at **1K** (8 cr). `nano-banana-2-1` (4 cr) is fine for quick
  layout tries that won't ship.
- Character parts: `nano-banana-2` at **2K** (12 cr), cut down to the part size.
- Plate layers: `nano-banana-2` at **2K**; **4K** only for reusable master plates and zoom inserts (18 cr).
- `nano-banana-pro` only if a set keeps drifting off model after two tries; quote it first.

## The queue

Estimates count one try per image. Real spend runs about 20 % higher with retries. 1 credit ≈ $0.005.

### Already in progress

- **Brief 2 step 3: Dippa `satchel_states`** (`satchel_open_front`, `satchel_bulge_front`, `satchel_check`,
  `satchel_flap_open_back`). Treat its PR as **CP0**, using the review sheet format above.

### CP1 · Props for scenes 3 and 12 (the first scenes re-tested) · ~13 images, ~130 cr (~$0.65)

| # | Asset | Notes |
|---|---|---|
| 1–2 | `gum_leaf_a`, `gum_leaf_b` | Near-identical, sickle-shaped, blue-green, with stems. 90 px long. |
| 3 | `gum_leaf_b` state `bitten` | Same canvas and grip. One soft bite from the tip. |
| 4–6 | `red_leaf` + states `flat`, `edge` | The only red gum leaf. Reads against green and against Dippa's yellow. |
| 7 | `red_leaf` state `draped` | Brief 2 extra: bent across Dippa's bill, with `beakAnchor`. Fit it against `art/bill/dippa`. |
| 8–9 | `drawing_board` `board_base` + `back` | 380 × 270 on a 380 × 290 canvas (string loop). Main brief 7.4. |
| 10–11 | `lines_base`, `lines_dippa` | Pencil layers, aligned to the board. Careful grown-up drawing, not scribbles. Dippa's tummy left open for the feather. |
| 12–13 | 1600 px close-up master of `board_base` + both line layers (2K) | For insert shots. Same composition as the 1x. |

Also: `attach` points for leaf, pebble and feather in `props.json` → `drawing_board`.
**Todd checks:** the two breakfast leaves look like a pair; the red leaf is unmistakably red; the board drawing feels
affectionate and simple; Dippa's drawn pose has one wing raised.

### CP2 · Dippa three-quarter right accessories (brief 2 step 4, `acc_34R`) · ~4 images, ~50 cr

`bandana_34R_front/back`, `satchel_34R_front/back`, painted already correct for the mirrored body. Fit preview on the
mirrored rig body. **Todd checks:** the knot and bag stay on her same anatomical side after the turn.

### CP3 · Dippa rear three-quarter (`rear_34`) · ~8 images, ~100 cr

`head_rear_34`, `torso_rear_34`, `tail_rear_34`, `bandana_rear_34_front/back`, `satchel_rear_34_front/back`, new feet if
needed. **Todd checks:** reads as the same duckling walking away; crest tuft and a sliver of bill tip show.

### CP4 · Dippa front (`front`) · ~10 images, ~120 cr

`head_front`, `torso_front`, `wing_front_left/right`, `leg_front_left/right`, `bandana_front_view_front/back`,
`satchel_front_view_front/back`. **Todd checks:** goodbye-to-camera pose looks friendly and symmetrical; strap across
the chest.

### CP5 · Dippa side, bare (`side`) · ~5 images, ~60 cr

`torso_side_bare` (no overalls), `bandana_side_front/back`, `satchel_side_front/back`. **Todd checks:** no trace of the
retired overalls.

### CP6 · Dozlo mirror check (brief 2 step 5, free) and Dozlo `front` · ~7 images, ~85 cr

First `world-kit/characters/dozlo/mirror_check.png` (no generation: mirror the current three-quarter parts). Then the
`front` set from brief 2. **Todd checks:** the mirror verdict (repaint or not, he decides); cardigan pattern and buttons
line up across torso and sleeves in the front view.

### CP7 · Dozlo `side` · ~8 images, ~100 cr

Brief 2 list. **Todd checks:** ear shape from the side; the cardigan's fair-isle band continues around the body.

### CP8 · Dozlo `rear_34` · ~8 images, ~100 cr

Brief 2 list. **Todd checks:** reads as Dozlo walking away up the trail; ear backs and fur, no face.

### CP9 · The mail-slot eye (brief 2 step 6) · ~4 images, ~35 cr

`slot_eye_open`, `slot_eye_half`, `slot_eye_droop`, `slot_eye_closed`, on the `insert_slot_door.png` canvas, matching
the rig's eye art. **Todd checks:** one huge sleepy eye, cute not creepy; the droop sits lower in the slot.

### CP10 · Creek props · ~11 images, ~90 cr

`brown_stone_1`–`5` (one slightly larger, for the nudge), `bark_boat` + state `floating`, `twig`, `cup` (not a
pinecone), `spoon` (huge bowl, short handle, lovable). **Todd checks:** the stones are dull next to the blue pebble;
the spoon is funny-big (bowl wider than Dippa's head); the net is still clearly the only tool long enough.

### CP11 · Trail and glade props and the two creatures · ~14 images, ~115 cr

`prickly_branch` (soft prickles, no thorns), `wattle_branch` + state `bee`, `canopy_leaf` `front`/`back`,
`yellow_feather` (tiny, `#f7db86`), `butterfly` frames `open`/`half`/`closed`/`glide` (one canvas, one body centre),
`bee` frames `wings_a`/`wings_b`. Generate one master of each creature first, then the other frames as edits of it.
**Todd checks:** bee and butterfly are cute and round, not buggy; frames swap without jumping (Gemini shows a 4-frame
strip and a GIF in the PR).

### CP12 · Water effects art · ~9 images, ~70 cr

`water_fx`: `drop_s`, `drop_m`, `splash_1..3`, `ring`, `spray_1..3`. Pale and translucent-looking. **Todd checks:**
they look painted, like the plates, not like stock VFX.

### CP13 · Plate `creek_bend` final + insert `insert_tools_overhead` · ~8 images, ~120 cr

Layers per main brief 6.1 and P04, `water` mask, marks with `inWater` for Dippa, the stone gap for the pebble. Insert
at 4K if it doubles as a master. **Todd checks:** bank vs shallows reads at a glance; one obvious gap among the stones;
sky reflection only, nothing yellow.

### CP14 · Plate `hollow_ext` final + insert `insert_slot` · ~9 images, ~130 cr

Layers, `set_door_closed`, `set_door_open`, `set_slot_flap` with hinge pivot, `insert_slot_door.png`,
`insert_slot_flap.png`. Slot about 330 px above the doorstep; knock panel 150–250 px. **Todd checks:** the door matches
the approved concept_v2; slot and flap line up between the wide and the insert.

### CP15 · Plate `trail` final · ~6 images, ~95 cr

Full 2880 width for pans, `set_log`, the stone, the branch gap, the leaf branch above Dippa's mark. **Todd checks:**
Australian flora only (no birch or pine); the pan has no seams.

### CP16 · Plate `glade` final + insert `insert_sky_track` · ~9 images, ~140 cr

`set_hug_tree`, sloping `set_log` (raised end about 480 px up), `set_wattle`, canopy corner, crops `wattle` and
`canopy`, the 1920 × 3240 sky strip. **Todd checks:** the log looks safe to stand on; canopy crop has zero yellow.

### CP17 · Plate `puddle_bend` final + insert `insert_reflection` · ~7 images, ~105 cr

Puddle about 520 × 120 px, exact `water` mask, room for both seated with the satchel between them, zero yellow,
slightly cooler light. **Todd checks:** the quiet mood; the puddle is wide enough for Dippa and her full reflection.

### CP18 · Golden variants and leftovers · ~6 images, ~70 cr

Any `golden` variant still missing (scenes 12 and 13 already have `hollow_int`), `shadow_catch` masks where useful, the
`STYLE_GUIDE.md` refresh with the final prompt templates you used. **Todd checks:** style guide reads as a recipe the
next episode can reuse.

### Optional, only if Todd asks

- Dippa full `back` set (main brief 8.2 row 6; not needed in Ep 1).
- Thumbnail key art for the Episode 1 video: three no-text compositions using plates and props only (Claude composites
  the characters from real rig frames later).

## Totals

About 150 images for about 1,700 credits (~$8.50) before retries, ~$10 with them. Todd's kie balance was ~969 credits
after `hollow_int`, so the queue needs a top-up somewhere around CP10. Say so in that batch's quote.

## Don't

- Don't skip a checkpoint, even when a batch looks perfect.
- Don't generate characters inside plates, or paint eyes or bills on character heads.
- Don't touch `rive-projects/`, `remotion-studio/`, `performance-engine/`, `tools/` (except running `tools/kie/kie.py`),
  `art/` or `reference-sheets/`.
- Don't commit `tools/kie/ledger.jsonl` entries that contain anything but the fields the client writes.

## Tracker

Rows per batch: `PR-*` (props), `BG-*` (plates), `BG-INSERTS`, `ART-DIPPA-KIT`, `ART-DOZLO-VIEWS`. Status `built` when
the PR opens, `done` only after Todd passes the checkpoint. Follow `docs/episodes/ep01_tracker/HANDOFF.md` "When you
stop" and run `python3 scripts/ep01_tracker.py status`.
