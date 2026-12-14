# Multi-Angle Character Rig Plan — Straight-On Front, 3/4, and Back Views

For a toddler/preschool show (where characters regularly look **straight at the viewer** to ask questions like *"Can you count with me?"* or walk **away into the closet** for the Closet Mayhem gag), we should plan for **3 core views per hero character**—the exact studio standard used by *Daniel Tiger*, *Bluey*, and *Elinor Wonders Why*.

---

## 1. The 3-View Studio Standard (Zero 3D Turning Needed)

Characters in 2D broadcast rigs don't smoothly spin 360°. Instead, we switch cleanly between discrete view rigs on a cut, step, or blink:

| View Rig | Share of Episode | When It's Used | Mirrorable? |
| :--- | :---: | :--- | :--- |
| **`3/4` View** *(Built for Koala!)* | ~70% | Walking, talking to each other, grabbing props, climbing, playing, reacting | **Yes** (`scaleX = -1` flips 3/4-Right ↔ 3/4-Left cleanly!) |
| **`Front` (Straight-On)** | ~20% | Direct-to-camera preschool prompts (*"Which one is blue?"*, *"Smell the flower, blow the pinwheel"*), mirror toothbrushing (Ep #6), waving hello/goodbye | Symmetric (no mirror needed) |
| **`Back` (Rear View)** | ~10% | Walking **into the mayhem closet** before closing the doors, looking away at clouds/pond/bugs with camera over-the-shoulder (Ep #10, #11, #15) | Symmetric / mirrorable |

> [!TIP]
> **Why Front & Back are much faster than 3/4:** You already solved every hard rigging problem on Koala's 3/4 rig (soft-mesh weighting, front/back cuff sandwiches, split hats/boots, prop-in-hand grip, seamless ankle borders). Front view is symmetric, and **Back view has ZERO facial rigging** (no eyes, no mouths, no lip-sync, no buttons, no pockets!).

---

## 2. Asset Audit — What We Already Have vs. What's Needed

### Koala Straight-On Front View (~75% Already Done!)
- **Already in our asset kit:**
  - `head_blank_front.png` (`444×286`, already sliced in `rig_v2`)
  - Original front-facing sleeveless `torso_stand.png` (from `wave1c` — buttons dead-center at `50%`!)
  - Original symmetric front eyes (`eyes_open`, `eyes_laugh`, `eyes_worried`, `eyes_sleepy`) & all 6 Rhubarb mouths
  - Both soft-mesh split-cuff sleeves (`Cardigan`, `Raincoat`, `Pajamas`), both soft-mesh legs, and all 6 hands
- **Only 1 small supplement needed (`wave1j_koala_front_back_pack`):**
  - Front-facing bare feet (toes pointing toward camera, matching the left figure of `wave1a_koala_turnaround_master`)
  - Front-facing split red rain boots & symmetric front/back yellow rain hat
  - Front-facing sleeveless raincoat & pajama vests (buttons centered at `50%`)

### Koala Back View (Super Compact — Same 1 Sheet!)
Can share the **exact same single generation sheet** (`wave1j_koala_front_back_pack`) alongside the Front extras:
- Back of Koala's fluffy grey head (smooth grey back of skull + backs of both round ears + top fur tuft)
- Back of sleeveless Cardigan (continuous horizontal Nordic knit band, zero buttons), Yellow Raincoat (hood resting flat on upper back), and Star Pajamas (blue star back) + Koala's tiny cute rump/tail curve
- Rear-facing bare heels & rear-facing red rain boots (reuses our exact same soft-mesh sleeves & legs!)

*(Same 1-sheet pattern applies to Baby Duck: `wave1k_duck_front_back_pack` adds Duck's straight-on overalls/raincoat/pajamas + back of yellow head/tail/overall straps!)*

---

## 3. Rive Architecture — Multi-Artboard Single File (`scene.rml`)

Instead of cramming 3 different body geometries into one fragile mega-Solo, each character lives in **one single Rive project** (`rive-projects/koala/scene.rml`) with **3 dedicated Artboards sharing the exact same embedded `<ImageAsset>`s and `KoalaRigVM` ViewModel**:

```text
rive-projects/koala/scene.rml
├── Shared <ImageAsset> library (loaded once — zero duplication!)
├── Shared <ViewModel name="KoalaRigVM"> (locomotionState, emotionState, mouthPhoneme, outfitId)
├── <Artboard name="Koala_34">     ← Already built & locked (v4.4 HD!)
├── <Artboard name="Koala_Front">  ← Symmetric shoulders/hips, front head/eyes/torso, 4th-wall wave/talk/breathe
└── <Artboard name="Koala_Back">   ← Flipped z-order (head back over collar, hood/tail on top of torso/legs), walk-away & open-closet animations
```

### Why Multi-Artboard Beats One Giant Solo
1. **Exact bone & z-order accuracy per angle:** Front view has symmetric hips/ankles, 3/4 view has offset 3/4 perspective, and Back view reverses layer depth (e.g. raincoat hood sits on the back of the coat, hands swing in front of the torso when walking away, no face layers needed).
2. **Identical scripting API for episodes:** In `ep01_woods_colors.json`, every shot simply specifies:
   ```json
   { "character": "koala", "view": "front", "locomotionState": 3, "emotionState": 1, "outfitId": 0 }
   ```
   Headless Rive renders `--artboard Koala_Front`, `--artboard Koala_34` (or mirrored for `34_left`), or `--artboard Koala_Back` with the exact same `data` commands!
3. **Zero impact on our locked `Koala_34` rig:** Adding `Koala_Front` and `Koala_Back` never risks breaking a single pixel of `Koala_34`.

---

## 4. Recommended Build Order

1. **Step 1 (Next):** Lock Koala `3/4` (`Koala_34`) after your review of `v4.5 HD`, then build **Baby Duck `3/4` (`Duck_34`)** using `rive-2d-puppet-rigging` so both leads are rigged and tested side-by-side.
2. **Step 2:** Generate the 2 compact Front+Back supplement sheets (`wave1j_koala_front_back_pack` and `wave1k_duck_front_back_pack`) and add `Koala_Front`, `Koala_Back`, `Duck_Front`, and `Duck_Back` artboards into their respective `scene.rml` files.
3. **Step 3:** Generate the remaining 4 Wave 3 empty backgrounds (`3C–3F`: Backyard Garden, Cozy Kitchen, Bathroom/Bedtime Nook, Woodland Pond) and assemble our first multi-angle scene test (including Koala talking straight to camera + walking into the mayhem closet from behind!).
