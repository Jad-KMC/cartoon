# Koala & Baby Duck — Complete Project Handoff & 15-Episode Production Plan

> **Purpose:** Complete briefing document for any agent or collaborator picking up the **Koala & Baby Duck** preschool YouTube show. Both main character rigs are **final, verified (0 errors / 0 warnings), and user-approved**. The next phase is producing **Episode 1** to production-grade quality.

> **Locked identity (Dec 14, 2026):** Koala = **Milo** (he), Baby Duck = **Pip** (she), world = **Wattle Creek** (Australian bush valley). Show title TBD. Premise: Pip imprinted on Milo at hatching. Full details are in `CHARACTER_BIBLE.md` (read it before scripting).

---

## 1. Show Vision, Aesthetic & Economic Model

- **Format:** Calm, low-stimulation preschool learning show (ages 2–5).
  - **Target runtime:** 8–10 minutes per episode, structured into clean modular acts so episodes can be remixed into **30–50 minute compilations**.
  - **Library goal:** 15-episode core library.
  - **Pacing & Audio:** Gentle camera pans/zooms, no rapid cuts or flashing, calm dialogue, soft foley/music mixed to **-14 LUFS**.
  - **YouTube / COPPA:** Set as "Made for Kids", with chapters, clean captions, and search-friendly toddler learning titles.
- **Visual Style Lock:** Tactile painted-paper / knitted storybook cutout aesthetic (Daniel Tiger warmth + Puffin Rock / Elinor Wonders Why fidelity). Master style reference: `reference-sheets/concept_koala_duckling.jpg`.
- **Production Pipeline (~$0/episode):**
  - Characters rigged in **Rive CLI (`rive 1.14.1`)** soft-mesh `.rml` → rendered headlessly to transparent/composited PNGs (`rive . --commands=...`) → composited in **Remotion / FFmpeg** with Rhubarb lip-sync, gentle camera moves, and procedural weather/lighting effects.

---

## 2. Final Character Rigs (Locked & Verified)

Both rigs are inside `koala_duck_production_export.zip` (and `rive-projects/`). Both pass `rive . --verify` with **0 errors, 0 warnings**.

### A. Koala — **v4.11 HD** (`rive-projects/koala/scene.rml`)
- **Species / View:** 3/4-Right mammal biped (forward-bending knees, soft fur continuity).
- **Artboard:** `KoalaRig` (`720 × 720`), **State Machine:** `MainRig` (4 parallel layers, 60 fps).
- **ViewModel (`KoalaRigVM`):**
  - `locomotionState`:
    - `0` = `idle_stand` (120f, breathing + subtle lateral weight shift)
    - `1` = `walk_calm` (48f, non-crossing 3/4 depth lanes, 39-vertex cosine-blended knees, 2-bone flexing bare feet & rigid boot roll, double-support ground contact)
    - `2` = `reach_grab` (90f, `+30px` crouch to pick up blue feather)
    - `3` = `wave_happy` (48f)
  - `emotionState`: `0` = `eyes_open`, `1` = `eyes_laugh`, `2` = `eyes_worried`, `3` = `eyes_sleepy`
  - `mouthPhoneme` (Rhubarb-ready): `0` = `smile`, `1` = `ah`, `2` = `oh`, `3` = `ee`, `4` = `frown`, `5` = `blow/yawn`
  - `outfitId`:
    - `0` = `nordic_cardigan` (teal patterned cardigan, bare feet with 3-tendon soft ankles)
    - `1` = `raincoat_boots` (yellow raincoat, split front/back rain hat, split rigid red boots with 3-tendon boot-tucked legs)
    - `2` = `star_pajamas` (bedtime pajamas, bare feet)
- **Preview & QA:** `koala_rive_rig_v4.html`, `koala_rive_demo.mp4`, `reference-sheets/qa/koala_v411_walk_bare_qa.png`, `koala_v411_ankles_qa.png`, `koala_v410_walk_boots_qa.png`.

### B. Baby Duck — **v3.5 HD** (`rive-projects/duck/scene.rml`)
- **Species / View:** 3/4-Left digitigrade avian biped (backward-bending bird-heel joint, hidden upper thigh inside belly fluff).
- **Artboard:** `DuckRig` (`720 × 720`), **State Machine:** `MainRig` (4 parallel layers, 24 fps).
- **ViewModel (`DuckRigVM`):**
  - `locomotionState`:
    - `0` = `idle_stand`
    - `1` = `waddle_walk` (calm toddler waddle)
    - `2` = `hop_longjump` (bird-heel crouch, push-off, held airborne tuck, pre-landing reach, impact absorption)
    - `3` = `wing_grab` (proportion-matched feathered wing-mitten block grab)
    - `4` = `flutter_happy`
  - `emotionState`: `0` = `eyes_open`, `1` = `eyes_giggle`, `2` = `eyes_worried`, `3` = `eyes_sleepy`
  - `mouthPhoneme`: `0` = `beak_smile`, `1` = `beak_ah`, `2` = `beak_oh`, `3` = `beak_grin`, `4` = `beak_worried`, `5` = `beak_blow`
  - **Signature Outfit:** Bare butter-yellow fluffy torso + split front/back rust-red knit bandana + tan canvas explorer satchel.
- **Preview & QA:** `duck_v3_explorer.html`, `duck_v3_explorer_demo.mp4`, `reference-sheets/qa/duck_v35_final_qa.png`.

---

## 3. Critical Rive CLI 1.14+ Technical Rules (Do Not Break These)

1. **`<RootBone>` translation:** Uses `propertyKey="90"` (`x`) and `propertyKey="91"` (`y`). `<Node>`'s `13`/`14` are silently ignored on `RootBone`.
2. **Mesh indices:** `<Mesh triangleIndexBytes="...">` encodes **unsigned 8-bit (`uint8`)** vertex indices (base64), **NOT `uint16`**.
3. **Key property keys:** `RotationConstraint` strength = `172`, `Node` rotation = `15`, opacity = `18`, `Solo` active = `296`.
4. **Headless CLI rendering:** Use `rive . --commands=file.txt` with `data name=value`, `advance Nms`, `screenshot path.png`. (`rive render` and `--width` do not exist in 1.14.1.)
5. **State machine transition timing:** Default 120 ms transition delays destination animation start (e.g., advance ~920 ms to hit walk frame 0 cleanly).
6. **Always preserve `id="0:..."`** on existing RML elements, run `rive . --verify` (must be `0 errors, 0 warnings`), and visually inspect rendered PNGs before shipping.
7. **Full guide:** See `rive_2d_puppet_rigging_guide.md` in `docs/`.

---

## 4. The 15-Episode Core Library & Master Plan

> **Note on reconstruction:** The original 15-episode title table from early chat was compacted before this handoff doc was written. Below is the complete 15-episode map preserved from `koala_duck_sheet_production_plan.md`, `EPISODE_PRODUCTION_IDEAS.md`, `multi_angle_rig_plan.md`, and `ep01_woods_colors.json`. Confirm any unquoted/placeholder titles with the user before locking scripts.

### Master Locations (6 Static 16:9 Plates)
1. **3A — Cozy Playroom** *(Already complete: `bg_playroom_empty.jpg`)* — Ep #7, #9
2. **3B — Sunlit Woodland Trail & Fallen Mossy Log** *(Already complete: `bg_woodland_trail_log.jpg`)* — Ep #1, #2, #11, #13
3. **3C — Backyard Garden & Raised Flower Bed** *(Planned)* — Ep #3, #12, #14
4. **3D — Warm Kids Kitchen & Snack Table** *(Planned)* — Ep #4, #14
5. **3E — Cozy Bathroom Sink & Bedtime Window Nook** *(Planned)* — Ep #6, #15
6. **3F — Calm Woodland Pond & Shallow Stream Bank** *(Planned; procedural water mask & fireflies)* — Ep #8, #10, #15

### 15-Episode Map
| Ep # | Saved Title / Focus | Location | Key Outfits & Props | Notes |
|---|---|---|---|---|
| **#1** | **"Finding Red, Blue, and Yellow in the Woods"** *(starter JSON exists: `ep01_woods_colors.json`)* | 3B Woodland Trail | Default outfits; red berries, blue feather, woven basket | Best candidate for **first full episode** (background & rigs already ready!) |
| **#2** | Woodland Nature / Counting & Sorting *(exact title TBD)* | 3B Woodland Trail | Default outfits; acorns (single & piles), nature props | Uses `props_learning_nature` |
| **#3** | Backyard Garden / Planting & Growing *(exact title TBD)* | 3C Backyard Garden | Default outfits; watering can, flower pots (big/med/small), sprout/flower stages | Uses `props_learning_nature` |
| **#4** | **"Kitchen Shapes"** | 3D Kids Kitchen | Default outfits; round plates, square napkins, triangle sandwiches, red apples, cups | Uses `props_playroom_kitchen` |
| **#5** | Sizes & Nature / Pumpkins & Acorns *(exact title TBD)* | 3C Garden / 3B Trail | Default outfits; big/medium/small pumpkins & pots, acorns | Uses `props_learning_nature` |
| **#6** | **"Brush Our Teeth"** | 3E Bathroom Sink | Bedtime pajamas; toothbrush, toothpaste, rinse cup, washcloth | Front-view mirror toothbrushing noted in `multi_angle_rig_plan.md` |
| **#7** | **"Red Truck"** *(Sharing & Taking Turns / Big Feelings)* | 3A Cozy Playroom | Default outfits; red wooden dump truck | Background & red truck prop already exist! |
| **#8** | **"What Do We Wear When It Rains?"** | 3F Woodland Pond | Yellow raincoat + boots + umbrella | Features **"Closet Mayhem"** outfit-change gag |
| **#9** | **"Block Tower"** *(Patience & Deep Breathing / Big Feelings)* | 3A Cozy Playroom | Default outfits; painted wooden blocks (circle/square/triangle), pinwheel | Uses `blow_pinwheel` mouth shape for deep breathing |
| **#10** | **"Goodnight, Little Pond"** *(Bedtime Wind-Down / Big Feelings)* | 3F Woodland Pond (twilight) | Bedtime pajamas; twilight firefly tint | Features **"Closet Mayhem"** gag + optional Back view |
| **#11** | Woodland Bugs & Crawlies *(exact title TBD)* | 3B Woodland Trail | Default outfits; ladybug, ant, worm | Optional Back view looking at bugs |
| **#12** | Garden / Flower & Dandelion Discovery *(exact title TBD)* | 3C Backyard Garden | Default outfits; dandelion/flower, watering can, nature props | Uses `props_learning_nature` |
| **#13** | **"Walk"** *(Rainy Trail & Puddle Jumping)* | 3B Woodland Trail (rainy) | Raincoat + boots; puddle jumping & water wading | Procedural rain streaks |
| **#14** | **"Picnic"** | 3C Garden / 3D Kitchen | Adventure backpack; woven picnic basket, plates, napkins, triangle sandwiches, apples, cups | Uses `props_playroom_kitchen` + `outfits_routines_bedtime` |
| **#15** | **"Clouds"** *(Calm Observation / Bedtime / Big Feelings)* | 3E Window Nook / 3F Pond | Bedtime pajamas | Optional Back view looking up at clouds |

### Signature Running Gag: "Closet Mayhem" (`EPISODE_PRODUCTION_IDEAS.md`)
- Whenever a character changes outfits (Ep #8 Raincoat, Ep #10 Pajamas, etc.):
  1. Character calmly walks into a closet and closes the door.
  2. Door shakes/rattles with cartoon dust puffs & playful muffled foley (thumps, hanger clinks, zipper, gentle *boing*).
  3. Beat of silence → door opens smoothly → character steps out serene in the new outfit (`outfitId` swap).
  4. **Deadpan rule:** Neither character ever acknowledges the mayhem.

---

## 5. Existing Workspace & Pipeline Status

- **Rive Rigs:** `/home/antigravity/koala-duck-studio/rive-projects/koala` & `duck` (final & verified).
- **Remotion Scaffold:** `/home/antigravity/koala-duck-studio/remotion-studio/`
  - Contains `src/Root.tsx`, `src/episodes/ep01_woods_colors.json` (12s Scene 1 starter), `src/types/episode.ts`, `scripts/generate_lipsync.sh` (Rhubarb wrapper).
  - Note: Needs wiring to batch-render Rive PNG sequences from shot JSONs + composite over 16:9 backgrounds with FFmpeg/Remotion.
- **Optional Future Rig Upgrades (only build if Episode 1 script needs them):**
  - `multi_angle_rig_plan.md`: Front & Back artboards inside the same `.rml` files.
  - Duck Raincoat & Bedtime Pajama outfit swaps (assets exist in `rive-projects/duck/assets/`, not yet wired into `DuckRigVM` like Koala's `outfitId`).

---

## 6. Recommended Next Steps for Episode 1

1. **Confirm Episode 1 choice & lock script:** Recommend **Ep #1 ("Finding Red, Blue, and Yellow in the Woods")** or **Ep #7 ("Red Truck")** since both already have finished backgrounds (`bg_woodland_trail_log.jpg`, `bg_playroom_empty.jpg`) and default character outfits. Write an 8–10 minute beat sheet + full timed script.
2. **Asset Gap Audit:** List exact props/poses needed by the script vs. what already exists.
3. **Storyboard / Animatic:** Rough frames timed to placeholder TTS audio to verify calm pacing.
4. **Parallel Subagent Workstreams (recommended by user to keep context small):**
   - *Subagent 1 — Assets:* Slice/prep any missing props or poses.
   - *Subagent 2 — Voice & Lip-Sync:* Generate/ingest VO audio + run Rhubarb (`generate_lipsync.sh`) to map phonemes to `mouthPhoneme` `0–5`.
   - *Subagent 3 — Compositor:* Build shot-list → Rive `--commands` renderer + Remotion/FFmpeg 1080p compositor.
   - *Subagent 4 — Audio & QA:* Mix calm music/foley to `-14 LUFS`, run visual QA on 1080p master, prepare YouTube packaging (captions, chapters, thumbnail, COPPA).
