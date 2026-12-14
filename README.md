# Koala & Baby Duck — Complete Production Rive Rig Export

Self-contained handoff package containing both production 2D soft-mesh Rive puppets (**Koala v4.11 HD** and **Baby Duck v3.5 HD**), all layered PNG assets, generator/upgrade scripts, headless render command lists, standalone interactive HTML previews, HD demo videos, master character sheets, and rigging documentation.

---

## Package Structure

```text
koala_duck_production_export/
├── README.md                              # This handoff guide & ViewModel API reference
├── rive-projects/
│   ├── koala/                             # Koala 3/4-Right Rive Project (v4.11 HD)
│   │   ├── rive.yaml
│   │   ├── scene.rml                      # Verified Rive 1.14+ RML (0 errors, 0 warnings)
│   │   ├── demo_cmds.txt                  # 100-frame headless render script
│   │   ├── upgrade_koala_v49.py           # Mesh & walk-cycle reference generator
│   │   └── assets/                        # All 42+ layered PNG sprites & backgrounds
│   └── duck/                              # Baby Duck 3/4-Left Rive Project (v3.5 HD)
│       ├── rive.yaml
│       ├── scene.rml                      # Verified Rive 1.14+ RML (0 errors, 0 warnings)
│       ├── build_duck_v3_rml.py           # Full parametric RML generator script
│       ├── prep_duck_assets.py            # Sprite prep helper
│       ├── demo_v3_cmds.txt               # 100-frame headless render script
│       └── assets/                        # All layered PNG sprites (wings, beak, bandana, satchel, feet)
├── previews/
│   ├── koala_rive_rig_v4.html             # Standalone interactive browser preview (v4.11 HD)
│   ├── duck_v3_explorer.html              # Standalone interactive browser preview (v3.5 HD)
│   ├── koala_rive_demo.mp4                # 720×720 @ 12fps H.264 showcase video
│   └── duck_v3_explorer_demo.mp4          # 720×720 @ 12fps H.264 showcase video
├── reference-sheets/
│   ├── concept_koala_duckling.jpg         # Approved master style & pairing concept
│   ├── koala_*.jpg / duck_*.jpg           # Turnarounds, 3/4 & side sheets, face/hand/wing sheets
│   ├── outfits_*.jpg / props_*.jpg        # Rainy Day, Bedtime, Learning & Playroom props
│   ├── bg_*.jpg                           # Woodland Trail & Playroom backgrounds
│   └── qa/                                # High-zoom QA verification strips
└── docs/
    ├── rive_2d_puppet_rigging_guide.md    # Rive 1.14+ RML rules, mesh math & gotchas
    ├── multi_angle_rig_plan.md            # Roadmap for Front/Back/Side artboards
    └── EPISODE_PRODUCTION_IDEAS.md        # Show bible & recurring gags
```

---

## Quick Start (Rive CLI 1.14+)

Install the Rive CLI (`rive 1.14.1+`), then verify or render either character with zero extra setup:

```bash
# 1. Verify both projects (expects: 0 errors, 0 warnings)
cd rive-projects/koala && rive . --verify
cd ../duck && rive . --verify

# 2. Headless batch PNG render (transparent or studio-bg frames at 720x720)
cd ../koala
mkdir -p demo_frames
rive . --commands=demo_cmds.txt

cd ../duck
mkdir -p demo_v3_frames
rive . --commands=demo_v3_cmds.txt

# 3. Export MP4 via FFmpeg
ffmpeg -y -framerate 12 -i demo_frames/frame_%03d.png -c:v libx264 -pix_fmt yuv420p -crf 18 koala_demo.mp4

# 4. Build a signed .riv for Rive web/native runtimes (requires `rive login`)
rive . --publish
```

> **Note:** `previews/koala_rive_rig_v4.html` and `previews/duck_v3_explorer.html` are 100% self-contained single-file HTML viewers—open them directly in any modern browser to scrub frames, inspect beats, and view ViewModel states.

---

## ViewModel API Reference

### 1. Koala (`rive-projects/koala/scene.rml` — v4.11 HD)
- **Artboard:** `KoalaRig` (`720 × 720`, 3/4-Right mammal biped)
- **State Machine:** `MainRig` (4 parallel layers, default 60 fps)
- **ViewModel:** `KoalaRigVM`
  - `locomotionState`: `0` = `idle_stand` (120f, breathing + lateral weight shift), `1` = `walk_calm` (48f, non-crossing 3/4 lanes, 39-vertex knees, 2-bone flexing bare feet & rigid boots), `2` = `reach_grab` (90f, `+30px` crouch to grab blue feather), `3` = `wave_happy` (48f)
  - `emotionState`: `0` = `eyes_open`, `1` = `eyes_laugh`, `2` = `eyes_worried`, `3` = `eyes_sleepy`
  - `mouthPhoneme` (Rhubarb-ready): `0` = `smile`, `1` = `ah`, `2` = `oh`, `3` = `ee`, `4` = `frown`, `5` = `blow/yawn`
  - `outfitId`: `0` = `nordic_cardigan` (bare feet), `1` = `raincoat_boots` (yellow coat, split front/back rain hat, split rigid red boots with 3-tendon boot-tucked legs), `2` = `star_pajamas` (bare feet)

### 2. Baby Duck (`rive-projects/duck/scene.rml` — v3.5 HD)
- **Artboard:** `DuckRig` (`720 × 720`, 3/4-Left digitigrade avian biped)
- **State Machine:** `MainRig` (4 parallel layers, 24 fps)
- **ViewModel:** `DuckRigVM`
  - `locomotionState`: `0` = `idle_stand`, `1` = `waddle_walk` (calm toddler waddle), `2` = `hop_longjump` (true avian backward-bending bird-heel crouch, push-off, held airborne tuck, pre-landing reach & impact absorption), `3` = `wing_grab` (proportion-matched feathered wing-mitten block grab), `4` = `flutter_happy`
  - `emotionState`: `0` = `eyes_open`, `1` = `eyes_giggle`, `2` = `eyes_worried`, `3` = `eyes_sleepy`
  - `mouthPhoneme`: `0` = `beak_smile`, `1` = `beak_ah`, `2` = `beak_oh`, `3` = `beak_grin`, `4` = `beak_worried`, `5` = `beak_blow`
  - **Signature Outfit:** Bare butter-yellow fluffy torso + split front/back rust-red knit bandana + tan canvas explorer satchel.

---

## Key Rive 1.14+ Technical Notes for Downstream Engineers
- `<RootBone>` translation uses **`propertyKey="90"` (`x`) and `"91"` (`y`)** — NOT `<Node>`'s `13`/`14`.
- `<Mesh triangleIndexBytes="...">` encodes **unsigned 8-bit (`uint8`)** vertex indices (base64), not `uint16`.
- Full technical checklist is in `docs/rive_2d_puppet_rigging_guide.md`.
