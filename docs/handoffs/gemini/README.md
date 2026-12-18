# Gemini handoff: Episode 1 world kit

**For:** Gemini (art and code), starting cold. You have never seen this repository, so everything you need is on this page, in `schemas/` and `examples/` beside it, and in the reference pack listed in section 3.
**From:** Claude, for Todd (the show's creator and the only person who approves creative calls).
**Date:** 17 December 2026.
**Repo:** `Jad-KMC/cartoon` on GitHub. If you can't reach GitHub, Todd will give you a zip that mirrors the same paths.

---

## 1. What you are building, in one paragraph

*Dozlo & Dippa* is a calm preschool cartoon (ages 2 to 5) about **Dozlo**, a slow, sleepy koala, and **Dippa**, a bouncy duckling who imprinted on him. Characters are 2D cut-out puppets rigged in **Rive** and composited in **Remotion** (React video). Claude and another agent (Astra) own the puppets and the animation engine. **You own the world**: every Episode 1 background, every prop, the missing Dippa artwork, a small preview page, and a style guide so later episodes match. You work in one new top-level folder, `world-kit/`, and nowhere else. Claude wires your files into the engine afterwards.

The four deliverables:

1. **Layered background plates** for every Episode 1 location (section 6), with a floor line, actor marks and crops in a `plate.json`.
2. **A prop library** (section 7) with grip points and hold angles in the exact format the engine's held-prop system reads.
3. **Dippa art the rig is missing** (section 8): a seated pose and the missing views, as layered cut-outs that match her existing parts.
4. **A preview page and a style guide** (section 9): `world-kit/viewer/index.html` and `world-kit/STYLE_GUIDE.md`, plus a checker script.

## 2. Rules that matter most

1. **Stay in `world-kit/`.** Do not edit anything in `performance-engine/`, `remotion-studio/`, `rive-projects/`, `tools/`, `scripts/`, `art/`, `reference-sheets/` or `docs/` (the one exception is the Episode 1 tracker, section 11). Those belong to Claude and Astra and are mid-flight.
2. **Todd approves the look.** Before you paint final layered plates, deliver one flat concept per location and the Dippa seated sketch, then stop for Todd's verdict (Phase 1, section 10).
3. **Ask Todd before spending money.** Your own built-in image generation inside Todd's Gemini plan is fine. Anything billed separately is not, until Todd says yes: paid image APIs billed per image, Higgsfield, kie.ai, Midjourney, paid upscalers, stock sites. When you ask, give the number of images and the estimated cost.
4. **No characters, no text in plates.** Plates are empty sets. No Dozlo, no Dippa, no animals (bee and butterfly are props), no letters, numbers, signs, signatures or watermarks anywhere.
5. **The colour rules of the story are hard rules** (section 5.3). Episode 1 is about finding red, blue and yellow. A stray yellow flower in the wrong plate breaks a viewer question.
6. **Clean cut-outs.** Transparent PNG, straight (unpremultiplied) alpha, no white or dark fringe, no drop shadows baked into props (the engine adds contact shadows).
7. **Never overwrite a delivered file.** New versions get `_v2`, `_v3`. Todd's standing rule.

## 3. What to read (reference pack)

Paths are repo paths. The zip Todd gives you has the same files at the same paths, plus `ref-boards/` (contact sheets made for you).

**Style and characters**

| File | Why |
|---|---|
| `reference-sheets/concept_koala_duckling.jpg` | Master style reference. Paint like this. Note: Dippa's red overalls here are **out of date** (see 4.2). |
| `ref-boards/approved-render-frame.png` | A 1280 × 720 frame from an approved render: the real rigs on the old playroom plate. The rigs are drawn at the same pixel size they have in a 1920 × 1080 frame (Dozlo about 495 px tall), so they look bigger in this smaller frame. |
| `reference-sheets/dippa/turn-v1.png` | Dippa's current head turnaround (front hemisphere only). From branch `production/pip`. |
| `reference-sheets/dippa/construction-v1.png` | Dippa head construction (sphere, bill placement). From branch `production/pip`. |
| `reference-sheets/koala_turnaround_master.jpg` | Dozlo turnaround. |
| `reference-sheets/duck_bandana_satchel_torso.jpg` | Dippa's bare torso, bandana and satchel. This is her current costume. |

**Existing backgrounds (style only)**

| File | Why |
|---|---|
| `reference-sheets/bg_woodland_trail_log.jpg` | The painting style we want. **Not** the flora: it has birch and pine, which are wrong for an Australian creek. |
| `reference-sheets/bg_playroom_empty.jpg` | The current interior. It is a playroom, not Dozlo's hollow. Keep the round window and warm wood; the rest changes (6.2). |

**Props (style and format)**

| File | Why |
|---|---|
| `reference-sheets/props_learning_nature.jpg`, `props_playroom_kitchen.jpg` | Prop painting style (soft outline, gentle shading, no cast shadow). |
| `remotion-studio/public/assets/props/learning_nature/blue_feather.png` | A real engine prop, 136 × 174 px. Worked example in 7.2. |
| `remotion-studio/public/assets/props/eng_test/pencil.png` | A real engine prop, 150 × 44 px. Worked example in 7.2. |
| `docs/native/grips/grip-keys-sheet.png` | How Dozlo's paw and Dippa's wing close around a held prop. |

**Dippa's rig parts (the scale and layout your Dippa art must match)**

All in `rive-projects/duck/assets/`, also shown with sizes on `ref-boards/dippa-rig-parts.png`:

| Part | Size (px) | Note |
|---|---|---|
| `head_blank_34.png` | 296 × 298 | Head with no eyes or bill (those are separate layers). |
| `torso_naked_34.png` | 332 × 469 | Bare fluffy body, three-quarter left. |
| `wing_left.png`, `wing_right.png` | 124 × 216, 126 × 226 | Resting wings. |
| `wing_arm_grip.png` | 230 × 194 | Wing closed around a prop. |
| `leg_left_v4.png`, `leg_right_v4.png` | 92 × 230, 92 × 232 | Legs. |
| `foot_flat_v4.png`, `foot_flat_front.png` | 164 × 154, 160 × 168 | Webbed feet. |
| `duck_tail.png` | 98 × 144 | Tail tuft. |
| `bandana_front.png`, `bandana_back.png` | 351 × 281 each | Bandana split into the layer in front of the neck and the layer behind it. |
| `satchel_front.png`, `satchel_back.png` | 316 × 371 each | Satchel split the same way (strap behind, bag in front). |

You do **not** need to read any code. Every format you must follow is written out on this page and in `schemas/`.

## 4. The show in brief

### 4.1 World

**Wattle Creek**, a gentle Australian bush valley: a slow creek, eucalyptus (gum) trees, golden wattle, mossy logs, and Dozlo's home, a hollow inside a big old gum tree with a **round green door**. Calm, warm, unhurried. Nothing scary: no dark corners, no sharp spiky silhouettes, no storms, no deep water.

Real flora to use: river red gums and smooth pale-trunked gums with peeling bark strips, sickle-shaped gum leaves (blue-green, with some turning red), golden wattle (fluffy round pompom flower clusters on feathery green foliage), tree ferns and soft ferns, mat-rush and tussock grass, lilly pilly, flat smooth river stones, fallen bark curls. Avoid pine, birch, oak, maple, autumn-orange European woods, and flowers that read as yellow except where 5.3 allows.

### 4.2 Characters (for scale and colour only; you don't draw them except Dippa's parts)

| | Dozlo (legacy id `koala`) | Dippa (legacy id `duck`) |
|---|---|---|
| Who | Slow, sleepy, kind big buddy, about 5 in spirit | Eager, bouncy, brave little buddy, about 3 |
| Look | Grey koala, teal Nordic knit cardigan | Bare yellow fluff, **rust-red knit bandana** and **tan leather satchel**. **No overalls** (old sheets show red overalls; that costume is retired) |
| Rig facing | Three-quarter, faces screen-right | Three-quarter, faces screen-left |
| Height on screen at scale 1 | about **495 px** (ear tip to sole) in a 1080-high frame | about **450 px** (crest to sole) at her usual scale 0.8 |

The engine places a character by the point between its feet, on the floor. That is why plates need a floor line and marks.

### 4.3 Story (Episode 1, "Where's Yellow?")

Dippa wants to surprise Dozlo by adding three colours from outside to his pencil drawing. She finds a **red gum leaf** on the trail, a **thin flat blue pebble** in the creek (rescued with a net from her satchel), and looks everywhere for **yellow**, until her reflection in a puddle shows her she was yellow all along. A tiny **yellow feather** of her own goes into the picture. The scene list with each location's needs is in section 6.

## 5. Style guide (start `world-kit/STYLE_GUIDE.md` from this)

### 5.1 Look

Tactile storybook painting: soft watercolour and gouache on textured paper, with fine coloured-pencil detail. Warm, sunlit, low contrast, gentle. Think *Puffin Rock* and *Elinor Wonders Why* backgrounds, painted rather than vector.

- **Line:** characters and props have a thin, soft outline in a **darker shade of the fill colour**, never black. Dozlo's fur line is about `#3c3631`, his cardigan line `#385b5b`, Dippa's line `#a37843`. Props follow the same rule: about 2 to 3 px at 1x, slightly broken, pencil-like.
- **Backgrounds** have almost no outlines. Shapes are defined by soft colour and value, getting softer and lighter with distance (aerial perspective). The **stage layer** (where feet go) is the sharpest; far layers are blurrier and paler.
- **Light:** warm morning sun from the **upper left** in every exterior and through the window in the interior. Soft shadows falling down-right. Keep this direction in every plate and prop so pieces match.
- **Texture:** visible paper grain and dry-brush edges at the same scale on every layer.
- **Shapes:** rounded, chunky, friendly. Leaves are readable as individual shapes in the foreground, massed further back.

### 5.2 Palette anchors

Sampled from the approved character art. Keep the world around these so the characters read.

| Swatch | Hex | Use |
|---|---|---|
| Dippa yellow | `#f7db86` (shade `#e2aa58`) | Reserved for Dippa (see 5.3) |
| Bill and feet orange | `#ee8d39` | Dippa only |
| Bandana rust-red | `#b95a45` | Dippa only |
| Satchel tan | `#b8875d` | Satchel |
| Dozlo grey | `#bbb9b5` | Dozlo |
| Cardigan teal | `#81a6a2` | Dozlo |

The world sits mostly in soft greens (sage, eucalyptus blue-green), warm creams, honeyed wood and bark browns, and a pale clean sky blue. Keep big background areas **less saturated than the characters**, so the characters always pop.

### 5.3 Colour rules of the story (hard rules)

| Plate | Rule | Why |
|---|---|---|
| Hollow interior (6.2) | The window view must clearly show **red** leaves, **blue** sky and **yellow** flowers. | Dippa names all three at 1:17. |
| Trail (6.3) | One **red** gum leaf is a prop; plate leaves stay green and brown, no red accents near the stage. | She chases the only red leaf. |
| Creek (6.4) | No bright blue except the sky's **reflection** and, later, the pebble prop. Stones are brown and grey. | "A little piece of blue" must be the only one. |
| Glade (6.5) | Golden wattle only in the **wattle corner** (a separate layer). The **canopy corner** has **zero yellow**: no flowers, no yellow-green highlights, no golden light patches. | At 5:25 "Can you see anything yellow?" Dippa must be the only yellow thing in sight. |
| Puddle bend (6.6) | **Zero yellow** anywhere. | Same reason: the reflection reveal. |
| All | No yellow flower, yellow-orange object or strong yellow light near where Dippa stands, unless the rule above allows it. | Keeps her the brightest yellow in frame. |

Warm sunlight is fine as long as it reads as light, not as yellow objects. The checker in 9.2 measures this.

## 6. Background plates

### 6.1 Format (every plate)

- **Canvas:** `2880 × 1620` px per layer (16:9). The default camera sees the centred `1920 × 1080` window (x 480 to 2400, y 270 to 1350). The extra margin is for pans, slow push-ins and 9:16 crops. 1 plate px = 1 screen px at the default camera.
- **Layers:** separate full-canvas PNGs, aligned, transparent outside their content (the sky layer is opaque). Typical stack, back to front:

| Layer | z | Parallax | Content |
|---|---|---|---|
| `sky` | -40 | 0.1 | Sky, far hills |
| `far` | -30 | 0.3 | Distant trees, far bank |
| `mid` | -20 | 0.6 | Middle trees, bushes |
| `stage` | -10 | 1.0 | The ground the characters stand on, and anything they stand behind or in front of at the same depth |
| `set_*` | -9 to -1 or 1 to 9 | 1.0 | Interactive pieces that change state or that a character goes behind or in front of (door, slot flap, cushion, table, log). One PNG each, own z |
| `front` | 10 | 1.3 | Foreground leaves and grass that pass in front of the characters. Keep it to the edges and bottom; never cover the marks |
| `light` | 20 | 1.0 | Optional light rays or dappled light, blended with `screen` |

Characters are drawn at z = 0. Negative z is behind them, positive in front.

- **Masks** (white on transparent, same canvas): `water` for any water surface (creek, puddle), so reflections and ripples can be added later. `shadow_catch` is optional, for where contact shadows should be strongest.
- **Perspective:** a low, child-height camera, horizon about 40 to 48 % down the 1080 window. A flat, readable **staging band** of ground in the lower part of the window where feet sit; the main mark's feet at about y = 960 in the window (y = 1230 on the canvas).
- **`plate.json`** describes it all (schema: `schemas/plate.schema.json`, worked example: `examples/plate.example.json`): layers, floor line (a polyline in canvas px, the line feet sit on), marks, a depth-scale rule (marks further back get a smaller character scale), named camera crops (default 16:9, 9:16 portrait, inserts) and the scenes it serves.
- **Depth scale:** `depthScale` gives a **multiplier on each character's base scale** (Dozlo 1.0, Dippa 0.8) by foot height: 1.0 at the front of the staging band, smaller further back. A Dippa mark where the multiplier is 0.9 means she renders at 0.8 × 0.9.
- **Variants** (a different time of day or a state change of a whole layer) are extra layer files listed under `variants` in `plate.json`, not new plates.

### 6.2 Plate list

Scene numbers and times are from the screenplay (`docs/episodes/ep01_screenplay.md`, 13 scenes, 9:17). **S1–S7** mark moments that are also cut into short social clips, so those plates need a good **9:16 portrait crop** (`crops.portrait`, 608 × 1080 equivalent, containing the action).

#### P01 `hollow_ext`: Hollow exterior, the round green door (scenes 1 and 2; S1)

What happens: morning. Dippa patters past the door, doubles back, knocks three times. Dozlo's single sleepy eye appears in the **mail slot**, the slot clicks shut, opens again lower. Then the door opens into sunlight for the theme song, and they walk off.

Needs:
- The base of a big old gum tree with a **round green wooden door** set into the trunk, a doorstep, a little path leading off screen-right, soft morning light.
- A horizontal **mail slot** in the door at about Dozlo's eye height when he is lying just inside, so a little lower than a standing adult's eye: about 330 px above the doorstep in plate px. Dippa must be able to knock on the door with her wing (lower door panel at 150 to 250 px above the step).
- `set_door_closed`, `set_door_open` (door swung inward, warm sunlit interior glimpse beyond), `set_slot_flap` (just the hinged flap, with its hinge pivot in `plate.json` → `pivots`), and the dark slot opening painted on the door under the flap. **Do not draw Dozlo's eye**; Claude adds it.
- Marks: `dippa_knock` (beside the door, facing the door), `dippa_viewer` (faces camera, door behind), `dozlo_doorstep`, `walk_off` exit.
- Inserts: **`insert_slot`**, a 1920 × 1080 close-up of the mail slot and the surrounding door (separate files `insert_slot_door.png` and `insert_slot_flap.png`, flap pivot given).

#### P02 `hollow_int`: Inside the hollow (scenes 3, 12, 13; S2, S3)

What happens: Dozlo sits at a **low drawing table** sketching Dippa, who poses on a **cushion** beside it. She patters off across the room. He fetches breakfast from the **pantry**. She finds his picture on a stiff board, looks out of the **round window** at red leaves, blue sky and yellow flowers, then hides the board **behind the cushion**. At the end they hang the finished picture **above the cushion** on a **peg**, and she falls asleep standing beside him in warm late light.

Needs:
- The inside of a big gum tree: curved, warm wooden walls showing the tree's growth rings and grain, cosy and round. Keep the approved **round window** and the honey-wood floor from `bg_playroom_empty.jpg` for continuity; lose the flat green plank wall, bookcase and rug-as-centre.
- Window view (its own layer `window_view`, behind the frame): a red-leafed gum branch, clean blue sky and a golden wattle bush (5.3).
- `set_table` (low table, z +2: seated Dozlo's legs go behind it), `set_cushion` (z +1, Dippa sits on it; the board hides behind it), `set_pantry` (a nook or shelf with bundles of gum leaves), `set_peg` (a small wooden peg on the wall above the cushion, empty), `set_peg_spot` empty wall area above the cushion big enough for a 380 × 270 px board.
- Room for "across the room": a clear floor area screen-right where Dippa can be seen small and far.
- Variants: `morning` (default) and `golden` (warm late-afternoon light, lower sun through the window, for scenes 12 and 13).
- Marks: `dozlo_table` (seated, facing right toward the cushion), `dippa_cushion` (seated, facing left), `dippa_across` (far, small), `pantry`, `window` (Dippa looking out).
- Inserts: **`insert_board_table`**, a top-down or close view of the tabletop for drawing close-ups (empty; the board is a prop).

#### P03 `trail`: The woodland trail (scene 4, and the walk home at the end of scene 11; S4)

What happens: Dippa trots after Dozlo. He waits by a **fallen log**, steps over a **stone**; she steps exactly where he stepped. A red leaf drifts down and she chases it (left, right). He lifts a **prickly branch** out of her path. The creek comes into earshot. Later they walk home side by side.

Needs:
- A gently winding dirt path through gums and ferns, long enough for a walk across the full 2880 canvas (the camera may pan).
- `set_log` (a fallen log beside the path, Dozlo can wait beside it), a stone on the path to step over (part of `stage`, or `set_stone`), a branch over the path where the prickly-branch prop sits (leave a gap; the branch itself is prop `prickly_branch`).
- A visible branch above Dippa's mark that the red leaf can fall from.
- Marks: `log_wait`, `stone_step`, `leaf_chase_left`, `leaf_chase_right`, `branch_lift`, `walk_pair` (two marks side by side for the ending walk).
- Overscan matters most here: paint the full canvas width for pans.

#### P04 `creek_bend`: The creek bend (scenes 5, 6, 7; S5, S6)

What happens: the blue sky ripples in the creek. A cloud passes across the reflection; one bright patch stays put: a thin blue pebble among brown stones. It slips into the shallows. Dozlo slides a bark boat into the current, which sails off. Dippa's satchel produces a net, a cup and an enormous spoon. Dozlo holds the net flat on the creek bed from the **bank**; Dippa waddles round in **ankle-deep water** and nudges the stone in with her bill. They lift it together; she shakes and soaks him.

Needs:
- A grassy, gently sloping **bank** on one side (Dozlo's ground), a sandy-pebbly **shallows** zone (Dippa ankle-deep), slow clear water beyond. Brown and grey stones in the shallows, one obvious gap among them where the pebble prop goes.
- A large calm water area that reflects the sky (`water` mask; reflection painted softly in the plate; the moving cloud reflection is an effect Claude adds).
- A river red gum leaning over the water for shade and a curl of loose bark on the bank (the bark boat is a prop).
- Marks: `dozlo_bank` (feet on the bank, facing the water), `dozlo_bank_far_side` (he changes sides), `dippa_shallows` (feet in the water; `inWater: true`, so the engine hides her feet below the waterline), `pebble_spot`, `net_rim` (where the net touches the creek bed).
- Inserts: **`insert_tools_overhead`**, a top-down view of grass and bank edge for the overhead shot where the net, cup and spoon are fanned out (3:49), with the water gap visible at one side so "only the net spans the gap" reads.

#### P05 `glade`: The gum and the fallen log by the creek (scenes 8 and 9; S7)

What happens: Dozlo hugs a cool **gum tree trunk** to dry off. Dippa checks her treasures **behind the log**. **Golden wattle** bobs just beyond the log; a bee feeds in a bloom. Under a **green canopy** she flips a leaf. Then a yellow butterfly lands on the **end of a fallen log**; Dippa hops onto its **raised end**, level with Dozlo's head, then onto his head as he stands up, "flying" against the sky. The butterfly sails off across the creek.

Needs:
- A smooth, pale, huggable gum trunk at the stage depth (`set_hug_tree`, its front surface at Dozlo's arm span, about 260 px wide at the hug height).
- A fallen log that **slopes**: its low end near the ground, its raised end about 480 px above the ground (Dozlo's head height), sturdy enough to look safe. `set_log` with `front` parts for any branch stubs that pass in front.
- **Wattle corner** (its own layer `set_wattle`, beyond the log, can be hidden) and **canopy corner** (low green leaves overhead, zero yellow, 5.3). They must be framable separately: give crops `wattle` and `canopy`.
- The creek visible in the distance (the butterfly crosses it).
- Marks: `hug_tree`, `log_low` (Dozlo crouched), `log_high` (Dippa standing on the raised end), `behind_log` (Dippa partly hidden), `wattle`, `canopy`.
- Inserts: **`insert_sky_track`**, a tall sky strip (1920 × 3240, three screens high) with soft clouds and gum-leaf tips at the very bottom, for following Dippa's "flight" upward and back down.

#### P06 `puddle_bend`: The path bend and the puddle (scenes 10 and 11)

What happens: the quiet heart of the episode. Dozlo wanders round the **bend** out of earshot; Dippa sits by a **shallow still puddle** and tells the viewer she just wanted to make him something nice. He comes back and sits beside her. Three clues later, she leans over the puddle and meets her own reflection.

Needs:
- A path that bends out of sight behind bushes (Dozlo can exit and return), a low spray of leaves he sniffs at the bend, the creek small in the distance.
- A **puddle** at the stage depth, wide enough (about 520 × 120 px) that a seated Dippa and her full reflection fit side by side, still and mirror-like, with a soft rim of mud and grass. `water` mask exact to the water surface.
- Space for both to sit side by side beside the puddle, leaving room for the satchel between them.
- **Zero yellow** in the whole plate (5.3). Soft, slightly cooler, quieter light than elsewhere, but still warm and safe.
- Marks: `dippa_puddle` (seated, facing the puddle), `dozlo_puddle` (seated beside her), `bend_exit`, `sniff_leaves`.
- Inserts: **`insert_reflection`**, a close, slightly high view of the puddle surface and its rim, empty, for the reflection close-up.

### 6.3 Folder layout for plates

```
world-kit/plates/ep01/<plate_id>/
  plate.json
  concept_v1.png            # Phase 1 flat concept, 1920 × 1080
  layers/<layer_name>.png   # 2880 × 1620 each
  masks/water.png
  variants/<variant>/<layer_name>.png
  inserts/<insert_id>/...   # their own small plate.json is optional; list them in the parent plate.json
  preview.png               # all layers flattened, default crop, 1920 × 1080
```

## 7. Prop library

### 7.1 Format (must match the engine exactly)

The engine draws a prop as a PNG sprite. When a character holds it, the engine puts the prop's **grip point** on the character's hand socket and turns it by the socket's angle plus the prop's **hold angle**. These are the fields the engine reads (the `SceneProp` type in `remotion-studio/src/types/episode.ts`, compositor in `remotion-studio/src/lib/held-props.ts`):

| Field | Type | Meaning |
|---|---|---|
| `id` | string | Unique, `snake_case`. |
| `spritePath` | string | Where the PNG will live **under `remotion-studio/public/assets/`** once integrated. Use `props/ep01/<id>.png`. You put the file in `world-kit/props/ep01/` (Claude copies it). |
| `size` | `[w, h]` | The sprite's pixel size. Must equal the PNG's real size. Grip points and angles are in these pixels. |
| `grips` | `{"koala"?: [x, y], "duck"?: [x, y]}` | The sprite pixel each character's hand closes on, measured from the **top-left** of the PNG, y downward. Use the legacy ids: `koala` = Dozlo, `duck` = Dippa. Omit a character that never holds it. Default if absent: sprite centre. |
| `holdAngle` | number, **radians** | For a prop that is never passed between characters: the angle of the sprite's +x axis relative to the hand socket, positive = clockwise (screen y points down). A starting value; Claude tunes it in a render. |
| `keyframes` | list | Where the prop sits when nobody holds it. Scene-specific, so Claude writes them; you give `restPoint` instead (below). |

Extra fields only the kit uses (Claude reads them during integration; the engine ignores them):

| Field | Meaning |
|---|---|
| `restPoint` `[x, y]` | Sprite pixel that touches the ground or table when the prop is lying down (for contact shadows and placing it on a plate). |
| `handleAxis` `[[x1, y1], [x2, y2]]` | Two sprite pixels along the handle or long axis, from the grip end toward the tip. |
| `states` | Other drawings of the same prop, e.g. `{"bitten": "gum_leaf_a_bitten.png"}`. Each state PNG has the **same canvas size and grip point** as the main one, so swapping never jumps. |
| `scale1x` | Always `1`: the PNG is drawn at its intended on-screen size next to a scale-1 Dozlo (section 4.2). Deliver a `@2x` copy too (`<id>@2x.png`). |
| `scenes` | Scene numbers that use it. |
| `notes` | Anything Claude should know. |

Props for the episode live in `world-kit/props/ep01/props.json` plus one file per new prop in `world-kit/props/ep01/props.d/<id>.json` (each file is one prop object from schema `schemas/props.schema.json`, example `examples/props.example.json`). Add new props as `props.d/` files, not to the end of `props.json`.

**Painting props for grips:** leave the gripped part of the prop clear of fussy detail and make it 14 to 24 px thick at 1x, so the drawn paw or wing (a separate "grip key" image drawn on top) covers it believably. Paint the prop as if lying flat to the camera; don't paint fingers. No cast shadow.

### 7.2 Worked examples (real, from the engine today)

**The pencil**, held by Dozlo only, never passed:

```json
{"id": "pencil", "spritePath": "props/eng_test/pencil.png", "size": [150, 44],
 "grips": {"koala": [60, 22]}, "holdAngle": 0.82}
```

The PNG is 150 × 44, point at the right. Dozlo grips it at pixel (60, 22), a little behind the middle, on the centre line. A hold angle of 0.82 rad (about 47° clockwise) tips the point down toward the paper in his paw.

**The blue feather**, passed from Dippa to Dozlo:

```json
{"id": "feather", "spritePath": "props/learning_nature/blue_feather.png", "size": [136, 174],
 "grips": {"koala": [19, 146], "duck": [84, 56]}}
```

Two grips, **far apart**, so both can hold it at the moment of the handoff: Dozlo takes the quill end near the bottom-left (19, 146), Dippa holds the middle of the vane (84, 56). A prop that is passed has no `holdAngle`: the engine lines it up between the two hands during the handoff.

### 7.3 Prop list

Sizes are 1x targets, about right next to Dozlo at 495 px tall. "Held by" says which `grips` to give.

| id | Scenes | Held by | Size target (1x) | Notes |
|---|---|---|---|---|
| `drawing_board` | 3, 8, 12 | both, passed | 380 × 270 | Light, stiff board with a **string hanging loop** at the top. See 7.4 for its layers and stages. Dippa hides it behind her back with both ends sticking out, so it must be wider than her body (~200 px). Give a `back` state (the plain back of the board). Grips: Dippa at the lower edge centre, Dozlo at a top corner. |
| `gum_leaf_a`, `gum_leaf_b` | 3 | Dozlo | 90 long | Two **nearly identical** breakfast gum leaves with stems (sickle shape, blue-green). `gum_leaf_b` has a `bitten` state. |
| `red_leaf` | 4, 12 | Dippa | 70 long | The one **red** gum leaf. States: `flat` (lying on her head or the board), `edge` (drifting edge-on). Its red must read clearly against green and against her yellow head. |
| `blue_pebble` | 5, 7, 12 | Dippa, Dozlo (tips it), passed | 42 × 26 | **Thin, flat, smooth, clear blue**, the only bright blue thing in the creek. States: `edge` (8 px thick, seen side-on), `wet` (with a highlight). |
| `brown_stones` | 5, 7 | none | 30–60 each | 4 or 5 separate creek stones, brown and grey, `brown_stone_1.png`… One must be slightly larger, for the stone the net "nudges away" (4:12). |
| `bark_boat` | 5 | Dozlo | 150 × 50 | A curved curl of gum bark, concave side up. States: `floating` (lower half darkened and softened by water). |
| `twig` | 5 | Dozlo | 120 long | Balanced across the boat, then used to steer. |
| `net` | 6, 7 | Dozlo | handle 420, hoop 110 | **Long-handled** child's dip net. States: `pebble` (blue pebble resting in the mesh), `dripping`. Must clearly be the only tool long enough to span the gap. |
| `cup` | 6 | Dippa | 50 | Small cup that rolls into the net's hoop. Match the soft style of `pastel_cup.png` but smaller and plainer. *(An earlier beat sheet said "pinecone"; the newer screenplay says cup. Paint the cup.)* |
| `spoon` | 6 | Dippa | 260 overall, bowl 170 wide, handle 90 | Wooden spoon with a **huge bowl and a short handle**, comically big (bowl wider than Dippa's head). It is saved for a future "soup" joke, so make it lovable. |
| `prickly_branch` | 4 | Dozlo | 300 | A low branch with prickly-looking but soft-shaped leaves (think hakea or prickly moses, not thorns). Grip near the thick end. |
| `wattle_branch` | 8 | Dippa | 250 | Golden wattle sprig with pompom blooms. State `bee`: same sprig, one bloom with the bee's face buried in it and dusty legs sticking out (cute, not buggy). |
| `canopy_leaf` | 8 | Dippa | 80 | Green gum leaf with `front` and `back` states (both green; back slightly paler). |
| `yellow_feather` | 11, 12 | Dippa, passed to Dozlo | 45 long | **Tiny** loose yellow down feather, Dippa's own colour `#f7db86`. Fluffy, curled tip. |
| `butterfly` | 9 | none | 60 wingspan | Yellow butterfly, soft and round-winged. Frames: `open`, `half`, `closed` (side), `glide`. All share one canvas and body centre so they can be swapped. |
| `bee` | 8 | none | 30 | Fluffy round bee, for the wide shot (the close-up is the `wattle_branch` `bee` state). Frames `wings_a`, `wings_b`. |
| `water_fx` | 5, 7, 11 | none | various | Optional art for effects Claude will animate: `drop_s`, `drop_m`, `splash_1..3`, `ring` (a single thin ellipse ripple), `spray_1..3` (shake spray). Pale, translucent-looking, painted. |

The stubby pencil already exists (Claude owns it); don't redo it.

### 7.4 The drawing board in stages

The board is the heart of the episode. Dozlo draws in pencil: simple, skilled, affectionate lines (a grown-up's careful drawing for a child, not scribbles). Deliver at 1x (a 380 × 270 board on a 380 × 290 canvas, the extra 20 px for the string loop) **and** a close-up master at 1600 px wide for insert shots, both as aligned layers on the same canvas:

| Layer | Content |
|---|---|
| `board_base` | The board: pale card, slightly warm, softly worn edges, the string loop at the top. |
| `lines_base` | Pencil drawing: the hollow's round door in the gum tree, a big gum tree with an **empty crown outline**, a creek with one **wide bend**, and Dozlo standing. Beside him, an **empty space** with only a small pencil **curl**. |
| `lines_dippa` | Dippa drawn into that space, standing, **one wing raised** (a separate layer, so it can be revealed stroke by stroke). Her tummy area left open for the feather. |
| `slot_leaf`, `slot_pebble`, `slot_feather` | Not images: points in `props.json` → `drawing_board.attach` giving where the red leaf (crown of the tree), the blue pebble (on the bend) and the yellow feather (Dippa's drawn tummy) are pressed on, in board pixels, with the angle and scale each prop should have there. |

## 8. Dippa art the rig is missing

Dippa's rig is a three-quarter **left-facing** cut-out puppet. The rig can mirror her to face right, but then her bandana knot and satchel strap jump to the wrong side, and it has no seated body, no back, and no bare-fluff side view. You paint those parts. Astra rigs them later.

### 8.1 How to paint parts

- **Same pixel scale as the existing parts** in section 3: match the head width of `head_blank_34.png` and the body width of `torso_naked_34.png`. Do not match screen size.
- Same fluff texture, same line colour `#a37843`, same light from the upper left.
- **Overlap at every joint**: extend fluff 20 to 30 px under where the next part covers it (neck under head, hips under legs, wing roots), so nothing gaps when parts rotate.
- **No eyes, no bill** on heads (the rig has its own eye and bill layers). Keep the soft cheek blush, as `head_blank_34.png` does.
- Bandana and satchel each split into a `front` and `back` layer, like the existing ones.
- For every part, give pivot points in `parts.json` (schema `schemas/dippa-parts.schema.json`): `neck` (where the head's base sits), `shoulderL`/`shoulderR`, `hipL`/`hipR`, `tailRoot`, `bandanaAnchor`, `satchelAnchor`, and for seated parts `seatContact` (the point that touches the ground).
- Deliver a **fit preview** for each set: the new parts assembled with the existing head and wings, on a light grey background, so Todd can judge it at a glance.

### 8.2 What to paint, in priority order

| Priority | Set | Parts | Used in |
|---|---|---|---|
| 1 | **Seated, three-quarter left** (`seated_34`) | `torso_seated_34` (round bottom on the ground, tail tuft behind, fluff squashed slightly), `leg_seated_near`, `leg_seated_far` (short, folded), `foot_seated_near`, `foot_seated_far` (webbed feet sticking forward, soles partly visible), `satchel_ground` (the satchel set down beside her, strap slack). Reuses the existing head, wings, bandana. | Posing on the cushion (3, 12), by the puddle (10, 11), leaning on Dozlo (10, 13). |
| 2 | **Three-quarter right accessories** (`acc_34R`) | `bandana_34R_front/back`, `satchel_34R_front/back`, painted for a mirrored body so the knot and the bag stay on her **same anatomical side** as on the left-facing rig. Paint them **already mirrored-correct**: Claude will place them on the mirrored body without flipping them. | Changing sides at the creek (5), turning in a circle (4). |
| 3 | **Rear three-quarter** (`rear_34`) | `head_rear_34` (back of the head, crest tuft, a sliver of cheek and bill tip showing), `torso_rear_34`, `tail_rear_34`, `bandana_rear_34_front/back` (knot visible), `satchel_rear_34_front/back`. Reuse legs and feet where they fit; paint new feet if they don't. | Turning in a circle (4), walking away home (11). |
| 4 | **Front, straight on** (`front`) | `torso_front`, `wing_front_left`, `wing_front_right`, `leg_front_left`, `leg_front_right`, `bandana_front_view_front/back`, `satchel_front_view_front/back` (strap across her chest). Use `foot_flat_front.png` for feet. The front head already exists in `turn-v1.png` (middle row, centre): repaint it cleanly at `head_blank_34.png` scale without eyes and bill as `head_front`. | Goodbye to camera (13), direct viewer questions. |
| 5 | **Side profile, bare** (`side`) | `torso_side_bare` (the existing `torso_side.png` still wears the retired overalls; repaint as bare fluff), plus `bandana_side_front/back`, `satchel_side_front/back`. | Profile looks (5, 11). |
| 6 | **Full back** (`back`) | `head_back`, `torso_back`, `tail_back`, `wing_back_left/right`, bandana knot and satchel strap layers. | Not needed in Ep 1; paint last or skip. |
| 7 (optional) | **Satchel states** (`satchel_states`) | `satchel_open_front` (flap up, dark opening), `satchel_bulge_front` (stretched round as the spoon rises), `satchel_check` (flap half open). Same canvas and anchor as `satchel_front.png`. | Satchel ritual (6), tucking treasures in (4, 7, 8, 12). |

### 8.3 Folder layout

```
world-kit/characters/dippa/<set>/
  parts/<part>.png
  parts.json
  fit_preview.png
  sketch_v1.png        # Phase 1 only, for seated_34
```

## Avoiding merge conflicts (December 18, 2026)

Several world-kit PRs are often open at once. Shared files that every PR appends to made them conflict, so:

- **Never commit** `world-kit/contact_sheet.png` or `world-kit/kit.index.json`. `check_kit.py` builds both and `.gitignore` keeps them out. Put review images in `world-kit/review/<checkpoint>/` instead.
- **New character set:** just add `world-kit/characters/<dippa|dozlo>/<set>/parts.json` with a `"title"` field. Don't add it to `kit.json`; `check_kit.py` finds it.
- **New plate:** add `world-kit/plates/ep01/<id>/plate.json` with a `"title"`. Don't add it to `kit.json`.
- **New prop:** add `world-kit/props/ep01/props.d/<id>.json` (one prop object). Don't append to `props.json`. Editing an existing prop in `props.json` is fine.
- **Tracker:** edit only `docs/episodes/ep01_tracker/items/<ID>.json` and add a log file (`python3 scripts/ep01_tracker.py log ...`); see the tracker HANDOFF.md.

## 9. Preview page, checker and style guide

### 9.1 `world-kit/viewer/index.html`

One static page, plain HTML, CSS and JavaScript, **no build step and no network**: it must work with `python3 -m http.server` run from `world-kit/` and opening `http://localhost:8000/viewer/`. It reads `world-kit/kit.index.json`, which `check_kit.py` builds from `kit.json` plus every plate, prop and character set it finds on disk (see "Avoiding merge conflicts" below).

Must have:
1. Plate picker; layer list with show/hide toggles; variant switch (e.g. morning/golden).
2. Camera: the 1920 × 1080 window drawn over the 2880 × 1620 canvas, a horizontal pan slider that moves layers by their parallax factor, a zoom slider, and the plate's named crops (16:9, 9:16, inserts) as overlays.
3. Overlays toggle: floor line, marks (labelled), `water` mask tint, safe-frame lines.
4. Character standees: grey rounded silhouettes at the true heights (Dozlo 495 px at scale 1; Dippa 450 px at scale 0.8) placed on the marks, scaled by the plate's depth-scale rule, facing as the mark says. Draggable.
5. Props: pick any prop from `props.json`, drop it on the plate at 1x, drag it; show its grip points as dots and `handleAxis` as a line; a "held" toggle that hangs it from a dummy hand socket (a small arrow you can rotate) using the exact rule in 7.1, so a wrong `grips` or `holdAngle` is obvious.
6. Dippa sets: show each `fit_preview.png` and the parts with their pivots.
7. A "screenshot" button that downloads the current view as PNG.

### 9.2 `world-kit/tools/check_kit.py`

Python 3 with only Pillow. Run `python3 world-kit/tools/check_kit.py` from the repo root. It exits non-zero on any failure and prints one line per problem. It must check:

- Every JSON file parses and has every required field from the schemas in `docs/handoffs/gemini/schemas/` (hand-written checks are fine; no `jsonschema` dependency).
- Every referenced file exists. Layer PNGs are exactly 2880 × 1620 (inserts: their stated size), RGBA, and the `sky` layer is fully opaque.
- Each prop PNG's real size equals `size`; `@2x` exists and is exactly double; every grip, `restPoint`, `handleAxis` point and board attach point lies inside the sprite; every state PNG has the same size.
- Alpha edges: no semi-transparent pixel whose colour is near white or near black (fringe check) beyond a small tolerance.
- Marks sit within 12 px of the floor line (unless marked `offFloor: true`, e.g. `log_high`), and each mark's scale matches the depth-scale rule within 0.05 (unless `scale` is set on purpose and `note` says why).
- **Colour rules (5.3):** inside the crops `glade.canopy` and every crop of `puddle_bend`, the share of strongly yellow pixels (hue 40°–65°, saturation > 0.45, value > 0.55) is below 0.2 %. Print the measured share for every crop of every plate.
- Writes `world-kit/contact_sheet.png` with every plate preview and every prop at 1x on a grey background, and `world-kit/kit.index.json` for the viewer. Both are git-ignored: never commit them.

### 9.3 `world-kit/STYLE_GUIDE.md`

Start from section 5. Add: the final palette you used (with swatches as a PNG), the brushes and paper texture you settled on, a light-direction diagram, the layer stack, flora do's and don'ts with small painted examples, and the prompt templates you used for generated art (so a later episode can reuse them). Keep it short and visual; it's for the next artist, human or AI.

## 10. Order of work and review gates

**Phase 0: setup** (no art yet)
- `world-kit/` skeleton, `kit.json`, the viewer and the checker working on placeholder images (grey rectangles with labels). One PR.

**Phase 1: concepts → stop for Todd**
- One flat concept per plate, 1920 × 1080, `concept_v1.png`, painted in the final style but not layered. Annotate a copy with the marks and floor line (`concept_v1_marks.png`).
- `seated_34` sketch for Dippa and one finished sample prop (`blue_pebble`) to lock the prop style.
- The first `STYLE_GUIDE.md`.
- Hand to Todd and **wait** for his notes. Paint nothing final until he says go. He may want changes to individual plates; apply them as `concept_v2`.

**Phase 2: final plates**, in this order: `hollow_int`, `creek_bend`, `hollow_ext`, `trail`, `glade`, `puddle_bend`. One PR per two plates is a good size.

**Phase 3: props** (all of 7.3, then the board stages).

**Phase 4: Dippa parts** in the priority order of 8.2.

Each phase ends with `check_kit.py` passing and the contact sheet updated.

## 11. How to deliver

- **With GitHub access:** branch from `main` as `gemini/ep01-world-kit-<phase>` (for example `gemini/ep01-world-kit-p1-concepts`). Commit only inside `world-kit/` (plus the tracker rows below). Open a pull request into `main`, titled `World kit: <phase>`, and in its body list what's in it, the `check_kit.py` output, and the contact sheet. Never push to `main` or to anyone else's branch. Don't merge; Todd merges.
- **Without GitHub access:** give Todd a zip whose top folder is `world-kit/`, exactly as it would sit in the repo, plus a short note with the same contents as the PR body. Claude will commit it to a `gemini/*` branch for you.
- **Large files:** keep each PNG under 15 MB (optimise with a lossless PNG compressor). If a layer can't fit, tell Todd rather than lowering the canvas size.
- **The Episode 1 tracker** (`docs/episodes/ep01_tracker/tracker.json`) has rows for this work with `lead: "Gemini"`: `BG-EXT`, `BG-INT`, `BG-TRAIL`, `BG-CREEK`, `BG-GLADE`, `BG-PUDDLE`, `BG-LAYERS`, `BG-INSERTS`, every `PR-` row except `PR-PENCIL`, and `ART-DIPPA-KIT`. If you can commit: when you start an item set `status: "in_progress"` and `owner: "Gemini"`; when you stop set `status` (`partial` or `built`; only Todd sets `done` on a look), `where`, `next`, `notes`, `updated`, append one entry to `log`, then run `python3 scripts/ep01_tracker.py status` and commit `tracker.json` with the regenerated `STATUS.md`. If you can't, list those updates in your note and Claude will apply them.

## 12. What not to touch, and what to ask about

Don't touch: `performance-engine/`, `remotion-studio/` (including `public/assets/`: Claude copies your props there), `rive-projects/`, `tools/`, `scripts/` (except running the tracker script), `art/`, `reference-sheets/`, other `docs/`, `.github/`, any branch you didn't create.

Ask Todd (through your note or PR) before:
- spending money on image generation or any service (rule 2.3);
- changing a character's design, colours or proportions;
- adding a location, character or creature that isn't in the screenplay;
- deviating from a colour rule in 5.3.

When unsure about the engine format (grips, angles, layer order), choose the simplest reading, say so in the PR, and Claude will adjust during integration. Asking Claude is also fine: Todd will relay.

## 13. Definition of done (for the whole kit)

- Six plates with all layers, masks, variants, inserts and a `plate.json` each; Todd has approved every concept.
- Every prop in 7.3 with `props.json` entries, 1x and @2x, states and board stages.
- Dippa sets 1 to 5 with parts, `parts.json` and fit previews.
- The viewer shows all of it; `check_kit.py` passes.
- `STYLE_GUIDE.md` is written.
- Tracker rows updated.
