# Koala & Baby Duck — Complete Character Sheet & Path B Production Plan

> [!IMPORTANT]
> **Goal:** Once image generation comes back online (~11:47 PM PT), generate a complete, style-locked, **Path B (Rive / Spine 2D mesh-rig)** asset library for **Koala** and **Baby Duck** that covers **all 15 episodes** and every movement (walking, running, climbing, flying, wading, puddle jumping, sitting, grabbing, and full emotional lip-sync) with **attached clothing, functional hands, and zero eye jitter**—without ever spending credits on video-gen again.

---

## 1. Visual Lock & Non-Negotiable Sheet Rules

Every image in Waves 1–3 MUST pass our locked reference still (`concept_daniel_koala_duckling_1797043626461.jpg`) + the character's Master Turnaround Sheet as image references so fur grain, teal knit texture, rust-red overalls fabric, and warm watercolor-paper edges stay 100% consistent.

### Lessons Learned (Baked Into Every Prompt)
1. **No whole-head swaps for lip-sync:** Generate **1 locked blank head** per view (`3/4`, `Front`, `Side`) + a dedicated sheet of **independent Eyes, Eyebrows, and 8 Rhubarb Mouths/Beaks** so eyes never jitter or resize.
2. **Mesh-ready attached clothing (Path B):** Generate full-length continuous sleeves and properly proportioned standing torsos + legs designed for **soft 2D mesh deformation** in Rive/Spine (keeping Koala's white Nordic knit band on the upper chest/upper arm—never across the elbow crease).
3. **Functional Hands & Grips:** Generate **6 distinct Koala hand poses** (`relaxed`, `open_wave`, `point`, `grip_handle`, `cup_block`, `pinch_small`) and **4 Duck wing states** (including **spread flying wings** and **prop-holding wing**) so characters genuinely grab toys, toothbrushes, acorns, and picnic items.
4. **Pure `#FFFFFF` extraction discipline:** Every character/prop sheet uses a flat pure white background, generous margin between separated pieces, zero drop shadows, and zero text/labels so our Python border flood-fill extractor slices every part cleanly with zero white halos.

---

## 2. Combinatorial Asset Matrix (Maximum Combinations from Finite Sheets)

Instead of generating one-off poses per episode, every character is assembled from **6 orthogonal swappable slots**:

| Rig Slot | Available Swaps per Character | Unlocks |
|---|---|---|
| **View Angle** | `3/4 View`, `Front View`, `True Side Profile` | Dialogue, direct-to-toddler camera address, natural sideways walking/running/climbing |
| **Eyes + Gaze** | `open`, `half-blink`, `closed`, `happy-laugh`, `wide-curious`, `worried`, `sleepy` + free `(pupilX, pupilY)` | All Big Feelings episodes (#7, #9, #10, #15) + tracking toys/bugs/clouds |
| **Eyebrows** | Independent L/R height & tilt | Multiplies 7 eye states × 4 brow tilts = **28+ clear toddler emotions** |
| **Mouth / Beak** | 8 Rhubarb Lip-Sync shapes (`rest`, `M`, `small`, `Ah`, `Oh`, `Ee`, `worried_gentle`, `blow_pinwheel`) | Automatic audio-driven lip-sync + Episode #9 deep breathing |
| **Hands / Wings** | Koala: 6 hand poses • Duck: relaxed, reach, grip, **spread flying wings** | Grabbing blocks/truck/acorns/toothbrush, waving, pointing, Duck flying |
| **Outfits & Lower Body** | `Standing Base` (2-bone mesh legs), `Sitting Base`, `Raincoat + Boots`, `Bedtime Pajamas` | All 15 episodes—including puddle jumping, water wading, brushing teeth, bedtime |

---

## 3. Three-Wave Generation Schedule (Quota-Safe)

Image generation operates in burst windows (~8–10 images per cycle). Grouping into **3 Waves** ensures you get a complete, riggable core cast immediately in Wave 1 without hitting mid-character cutoffs.

### Wave 1 — Core Character Turnarounds, Mesh Parts, Faces & Hands (8 Sheets)

> [!TIP]
> **Generation Order Matters:** Generate Sheets `1A` and `1B` *first*, inspect them visually, and lock them as the master reference images alongside the original playroom still for Sheets `1C`–`1H`.

| ID | Asset Sheet Name | Exact Contents on Pure `#FFFFFF` Background | Purpose in Rive / Spine |
|---|---|---|---|
| **1A** | `koala_turnaround_master` | Full-body **standing** Koala in 3 views (`Front`, `3/4 Right`, `True Side Profile`), wearing the teal patterned cardigan (white zigzag strictly on upper chest/upper sleeve, solid teal at elbows) with natural sturdy toddler legs & feet. | Master proportion & clothing-attachment reference for all Koala sheets. |
| **1B** | `duck_turnaround_master` | Full-body **standing** Baby Duck in 3 views (`Front`, `3/4 Left`, `True Side Profile`), wearing rust-red overalls with wooden buttons, cute yellow tail, and natural standing orange legs/webbed feet. | Master proportion & overalls-attachment reference for all Duck sheets. |
| **1C** | `koala_rig_body_limbs_34` | Exploded 3/4 mesh-ready parts: standing torso (attached cardigan + clean hip transition), sitting lower-body swap, straight full-length L/R sleeves (ready for soft elbow mesh bending), separated L/R standing legs (hip→ankle continuous for soft knee mesh), separated L/R feet. | Primary 3/4 walking, running, crouching, grabbing & sitting body rig. |
| **1D** | `duck_rig_body_limbs_34` | Exploded 3/4 mesh-ready parts: standing overalls torso + sitting overalls swap, continuous L/R yellow wings (relaxed + extended), **1 pair of wide spread-feather flying wings**, separated L/R orange legs + flat standing feet + lifted mid-step webbed feet. | Primary 3/4 walking, waddling, fluttering/flying, jumping & sitting body rig. |
| **1E** | `koala_face_hands_sheet` | **Locked blank head** (3/4 + Front, keeping dark oval nose, zero eyes/brows/mouth), 7 matched eye pairs, 8 Rhubarb mouth shapes, and **6 functional Koala paws** (`relaxed`, `open_wave`, `point`, `grip_cylinder`, `cup_block`, `pinch_tiny`). | Zero-jitter 3-channel face rig + truly functional prop-grabbing hands. |
| **1F** | `duck_face_wings_sheet` | **Locked blank head** (3/4 + Front, rosy cheeks & head tuft, zero eyes/brows/beak), 7 matched eye pairs, **8 right-side-up orange beak shapes** (`closed_smile`, `small_quack`, `wide_ah`, `round_oh`, `ee_grin`, `gentle_worried`, `gasp`, `blowing`), and 3 wingtip prop-grip swaps. | Zero-jitter Duck face + expressive beak lip-sync & prop holding. |
| **1G** | `koala_side_profile_rig` | True side-profile locked blank head, 4 side mouths, side torso, side full sleeve, side standing legs & feet. | Seamless side-scrolling walks, runs, climbing logs, and wading across streams. |
| **1H** | `duck_side_profile_rig` | True side-profile locked blank head, 4 side beaks, side overalls torso, side legs/feet, side flying wings (upstroke + downstroke). | Seamless side-view waddling, running, climbing, and true horizontal Duck flying. |

---

### Wave 2 — Episode Outfit Swaps & Master Prop Library (4 Sheets)

Run after Wave 1 is verified (next quota window if needed). Unlocks **100% of your 15-episode library**:

| ID | Asset Sheet Name | Exact Contents on Pure `#FFFFFF` Background | Episodes Unlocked |
|---|---|---|---|
| **2A** | `outfit_rainy_puddles` | Modular **yellow raincoat torso + hood/hat + rain sleeves + colorful rain boots** for BOTH Koala and Baby Duck (plus open umbrella prop). | #8 (*What Do We Wear When It Rains?*), #13 (*Walk*), puddle jumping & water wading |
| **2B** | `outfit_routines_bedtime` | Modular **cozy striped bedtime pajamas** for Koala & Duck + **toothbrush, toothpaste, rinse cup, washcloth, small adventure backpack**. | #6 (*Brush Our Teeth*), #10 (*Goodnight Pond*), #14 (*Picnic*), #15 (*Clouds*) |
| **2C** | `props_learning_nature` | Red berries, blue feather, acorns (single + neat piles), big/medium/small pumpkins & flower pots, watering can, sprout/flower stages, ladybug, ant, worm, pinwheel, dandelion/flower. | #1, #2, #3, #5, #9, #11, #12 |
| **2D** | `props_playroom_kitchen` | Exact matching **red wooden dump truck**, painted wooden blocks (red/blue/green/yellow × circle/square/triangle), woven toy/picnic basket, round plates, square napkins, triangle sandwiches, red apples, cups. | #4 (*Kitchen Shapes*), #7 (*Red Truck*), #9 (*Block Tower*), #14 (*Picnic*) |

---

### Wave 3 — Static Layered Environment Plates (5 New Locations)

Paired with our **already-completed `bg_playroom_empty`** plate, these **6 static master locations** cover every single one of your 15 episodes (daytime, rainy, and bedtime lighting variants handled procedurally via code tinting, rain streaks, fireflies, and foreground water masks—zero extra image-gen needed!):

| ID | Location Plate (16:9 Clean Empty Stage) | Foreground Parallax / Mask Layers | Episodes Covered |
|---|---|---|---|
| **3A** | **Cozy Playroom** *(Already complete!)* | Rug contact zone, sunbeam dust motes | #7, #9 |
| **3B** | **Sunlit Woodland Trail & Fallen Mossy Log** | Separate foreground fern/grass strip + climbable mossy log layer | #1, #2, #11, #13 |
| **3C** | **Backyard Garden & Raised Flower Bed** | Soft soil bed layer (for planting seeds & sorting pots) | #3, #12, #14 |
| **3D** | **Warm Kids Kitchen & Snack Table** | Separate foreground table edge so characters stand/sit behind it | #4, #14 |
| **3E** | **Cozy Bathroom Sink & Bedtime Window Nook** | Step-stool + sink faucet foreground layer (for toothbrushing & water splash) | #6, #15 |
| **3F** | **Calm Woodland Pond & Shallow Stream Bank** | **Code-driven translucent water surface mask** (wading) + puddle reflection zone (puddle jumps) + twilight firefly tint | #8, #10, #15 |

---

## 4. Automated Post-Generation Pipeline (Path B: Sheets → Rive/Spine → Remotion MP4)

```mermaid
flowchart LR
  A["Wave 1-3 Sheets<br/>(Pure #FFFFFF)"] --> B["Python Slicer & QA<br/>(Border Flood-Fill +<br/>Contact Sheet Check)"]
  B --> C["Rive (.riv) / Spine Rig<br/>(Soft Mesh Sleeves/Legs +<br/>2-Bone IK + Hand/Face Slots)"]
  C --> D["Reusable Motion Library<br/>(walk, run, climb, fly,<br/>wade, jump, grab, sit)"]
  E["Episode Script + VO"] --> F["Rhubarb Lip Sync<br/>(Phoneme JSON)"]
  D --> G["Remotion Renderer<br/>(Code Director + Camera +<br/>Rain/Water/Splash FX)"]
  F --> G
  G --> H["1080p / 4K MP4<br/>($0 per episode)"]
```

### Reusable Animation State Machine to Wire Once in Rive / Spine
Once Wave 1 sprites are cleanly sliced into `/home/antigravity/koala-duck-studio/rig_v2/`:
1. **Locomotion:** `idle_stand`, `idle_sit`, `walk_calm`, `run_excited`, `wade_water_step`, `climb_up`, `jump_puddle_arc`, `duck_flutter_fly`
2. **Object Interaction:** `reach_low_grab`, `reach_mid_handoff`, `carry_two_hands`, `point_at_target`, `brush_teeth_loop`, `deep_breath_blow`
3. **Face & Audio Channels:** `gaze_x / gaze_y` continuous inputs, `emotion_state` (7 presets), `mouth_phoneme` (0–7 bound directly to Rhubarb Lip Sync JSON).

---

## 5. Quality Gates (No Compromises Before Advancing)

Before moving from one wave to the next, every generated sheet passes a strict visual check:
- [ ] **Style & Palette Match:** Identical paper/fabric texture and palette to the approved Koala & Baby Duck still.
- [ ] **Clothing Integrity:** Sweaters and overalls sit naturally on standing anatomy with clean mesh-bendable sleeves/legs (no detached hems or floating joints).
- [ ] **Zero-Jitter Face Verification:** Blank head has zero leftover eye/mouth smudges; all 7 eye states and 8 mouths/beaks share exact scale and alignment.
- [ ] **Clean Alpha Extraction:** Zero white halos on dark sage checkerboard QA sheet before importing into Rive/Spine.

---

### Ready to Execute When Quota Resets
Once image generation is back online, we will start immediately with **Wave 1A & 1B (`koala_turnaround_master` + `duck_turnaround_master`)**, review them together to lock standing proportions and clothing fit, and then batch through **1C–1H** cleanly.
