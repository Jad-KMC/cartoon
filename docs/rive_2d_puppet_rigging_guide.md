---
name: rive-2d-puppet-rigging
description: End-to-end production rules, do's & don'ts, asset-prep scripts, and Rive CLI (1.14+) soft-mesh RML templates for rigging illustrated 2D storybook/preschool characters (like Koala & Baby Duck) with zero cutout seams, zero eye jitter, accurate 3/4 perspective, hands genuinely inside sleeves, split front/back hats, and bulletproof interactive HTML previews. Activate whenever building, auditing, or fixing a 2D Rive character rig or generating rig character sheets.
---

# Rive 2D Illustrated Puppet Rigging — Do's, Don'ts & Whys

Use this skill whenever designing character sheets, preparing sliced PNG limbs/outfits, authoring Rive `.rml` soft-mesh rigs, or publishing interactive preview players for 2D illustrated puppets.

Bundled resources:
- [scripts/rig_prep_tools.py](./scripts/rig_prep_tools.py) — CLI toolkit for front/back curve splits (sleeve cuffs & hat brims), 3/4 eye foreshortening, ruler diagnostics, and GPU-safe WebP preview packing.
- [references/rml_rig_templates.md](./references/rml_rig_templates.md) — Verified Rive 1.14.1 soft-mesh `triangleIndexBytes`, 1-based `<Weight>` bitpacking, nested `RootBone` coordinate math, front-to-back draw order, and state-reset rules.

---

## 1. Perspective Lock (Single Unified View Angle)

- **DO** lock every single part of a rig (head, eyes, mouth/beak, torso, belly, buttons/pockets, outfits, feet) to the **exact same view angle** (e.g. `3/4-right` or `3/4-left`) matching the approved turnaround sheet.
- **DO** generate all outfit torsos (sweater, raincoat, pajamas, overalls) as **sleeveless 3/4 vests** with buttons, zippers, or bib pockets shifted **~60–65% toward the facing side** and with the **exact same lower belly contour** so legs tuck consistently behind every outfit.
- **DO** measure exact **Eye Height (% of head height)**, **Inter-Ocular Spacing (% of head width)**, **Eyebrow Lift**, and **Mouth/Beak Y** directly against the approved Master Concept Art! When foreshortening the far eye horizontally (`84–86%`), **preserve full concept-art eye height, lift brows cleanly above the eyes, and keep a wide, open inter-ocular bridge** — NEVER pull the far eye inward toward the nose/beak center!
- **DON'T** paste a straight front-facing torso (buttons dead-center at 50%) onto a 3/4 head, **DON'T** squeeze eyes inward when foreshortening (causes a pinched/squished face!), and **DON'T** mirror a 3/4-left outfit without verifying button/pocket direction.
- **WHY:** Viewers instantly sense perspective conflict—even a crisp illustration looks "pasted on" or twisted when the chest buttons face forward while the nose and feet point 3/4 to the side.

---

## 2. Anatomical Handedness (Palm vs. Back-of-Hand)

- **DO** track **anatomical left vs. right**, not just screen-left vs. screen-right! On a character facing 3/4-right, the **near (screen-left) arm is their anatomical RIGHT arm**, and the **far (screen-right) arm is their anatomical LEFT arm**.
- **DO** generate and wire **both palm-facing and back-of-hand variants** for pointing, waving, and reaching hands:
  - Near arm pointing across the body toward the facing direction → **back of hand** faces the viewer (smooth fur/knuckles, curled fingers tucked behind).
  - Far arm reaching out to grip or wave → **palm / C-grip** faces naturally inward/viewer-side.
- **DON'T** reuse a palm-outward left-hand pointing sprite on an anatomical right arm pointing across the chest.
- **WHY:** Reusing a palm-facing sprite on the near arm makes the character's wrist appear twisted backward 180° ("two left hands").

---

## 3. Front/Back Sandwich Layering for Real 3D Depth

### Sleeves & Hands (Hands *Inside* Cuffs, Never *Behind* Sleeves)
- **DO** split every hollow-cuff sleeve along its exact curved **front cuff lip** using `rig_prep_tools.py split-curve` (after measuring exact pixels with `diag-grid`) into:
  1. `sleeve_front.png` (above the front lip; dark inner cavity cut transparent)
  2. `sleeve_back.png` (exact same canvas dimensions; ONLY the dark inner cuff cavity + `6–8px` upward overlap)
- **DO** bind BOTH `SleeveFront` and `SleeveBack` to the **exact same 21-vertex `<Mesh>` + `<Skin>` + `<Tendon>`** and sandwich `HandVisual` directly between them (`SleeveFront` → `HandVisual` → `SleeveBack`).
- **DON'T** place `HandVisual` behind an unsplit sleeve.
- **WHY:** Hollow sleeves include a drawn dark interior oval at the cuff. Putting the hand behind the whole sleeve paints that dark hollow oval *on top* of the wrist, making the hand look glued behind the sleeve instead of emerging from inside it. Using identical soft-mesh skins for front and back guarantees `0.0px` drift at every bend angle.

### Hats & Hoods (Split Around the Head, No Awkward Ear Holes)
- **DO** split hats cleanly along the **lower edge of the front curved brim** (preserving the crisp dark hand-painted outline via `--rim-rgba`) into `hat_front.png` (crown + front brim, IN FRONT of `HeadBlank`) and `hat_back.png` (shaded underside back brim, BEHIND `HeadBlank`).
- **DON'T** cut a small ear-hole notch in the hat crown unless the ear is strictly pixel-locked to it, and **DON'T** place the shaded inner bowl of a hat in front of the character's forehead.
- **WHY:** Putting the entire hat in front leaves the dark underside covering the forehead; cutting too high slices off the front brim's outline; unaligned ear notches expose background gaps.

### Props Held Inside Grip Hands (Front Thumb → Prop → Back Palm/Fingers)
- **DO** split `hand_grip.png` to extract a front gripping thumb/finger overlay (`hand_grip_thumb_front.png`) and sandwich any held prop (`HeldFeather`, paintbrush, toothbrush, umbrella) **inside the exact C-grip cavity** (`HandGripThumbFront` → `HeldProp` → `HandSolo`) inside a `<Node>` matching the grip hand's exact local position & rotation, syncing the thumb overlay's opacity (`propertyKey="18"`) with the prop.
- **DON'T** place a held prop behind the entire grip hand sprite (it looks glued to the back of the knuckles while leaving the C-grip cavity visibly empty!).
- **WHY:** Making the character's thumb/fingers wrap visibly across the front of the prop handle makes grabbing look physically grounded and natural.

### Collars, Armholes, Seamless Ankles & Boots
- **DO** seat the chin cleanly **in front of** the torso collar (`HeadVisual` above `TorsoVisual` in RML) so hollow neck openings vanish.
- **DO** fill dark inner armhole sockets on sleeveless torsos with matching garment color so wide arm swings never expose dark empty holes.
- **DO** eliminate horizontal ankle seams & step-out mismatches on bare feet WITHOUT erasing side borders by: (1) measuring the exact rendered world-pixel left/right edges and center X of each lower leg (`LegL`/`LegR`) at the ankle join, (2) resampling the upper ankle stalk of `foot_*.png` row-by-row so its scaled width matches the leg width to **±0.3px** while keeping BOTH left & right dark charcoal side outlines 100% crisp, (3) removing ONLY the center bottom horizontal stroke of `leg_*.png` and feathering interior fur while keeping the left & right leg borders solid, (4) positioning `FootL_Bare`/`FootR_Bare` at exact sub-pixel `x` offsets so outer borders form one continuous unbroken line, and (5) setting `<RotationConstraint targetId="AnkleNode" strength="0.82"/>` on `FootVisual` (prevents lifted-heel corner poke during bent-knee walk lifts) and verifying at **250% zoomed crop** across Idle, Walk Stride, Walk High Lift, and Boots.
- **DO** split hollow **rain boots / shoes** along their front curved upper rim into **`boot_front.png`** (IN FRONT of `LegMeshImg`) and **`boot_back.png`** (dark hollow inside-back opening, BEHIND `LegMeshImg`, sharing the exact same `AnkleNode` constraints) so legs genuinely go *inside* the boots!

---

## 4. Zero-Jitter Face & Lip-Sync Architecture

- **DO** keep **1 single locked blank head** (`head_blank_34.png`) that NEVER swaps during speech or emotion changes.
- **DO** layer independent `EyesSolo` (4+ emotions: Open, Laugh, Worried, Sleepy) and `MouthSolo` / `BeakSolo` (6–7 right-side-up Rhubarb phonemes) anchored from measured nose/beak pixel coordinates.
- **DON'T** swap 4+ full illustrated heads for talking or blinking, and **DON'T** flip a smile upside-down to fake a worried beak/mouth.
- **WHY:** Full-head swaps cause eye-size popping and outline jitter every frame; inverted smiles create upside-down beaks.

---

## 5. Soft-Mesh Weighting, 2-Bone IK & Rive RML Rules

- **DO** read [references/rml_rig_templates.md](./references/rml_rig_templates.md) before authoring `.rml`.
- **DO** place patterned sweater stripes (e.g., Nordic zigzags) strictly on the **upper sleeve** so the **50/50 elbow hinge bends across solid fabric** below the pattern.
- **DO** nest hip `RootBone`s under `PelvisBone` and shoulder `RootBone`s under `TorsoBone` so arms and legs move with breathing, walking bounce, and crouching.
- **DO** set `WristNode` to `rotation="0"` on `ForearmBone` so local `+X` ALWAYS exits straight out of the sleeve cuff at any angle.
- **DO** remember Rive RML draw order: **TOP child in XML renders IN FRONT, BOTTOM child renders BEHIND** (put `GroundShadow` at the very bottom!).
- **DO** use **`propertyKey="90"` (`x`) and `propertyKey="91"` (`y`)** when keying `<RootBone>` translation (e.g., `PelvisBone`) — NEVER `<Node>`'s `13`/`14`! (`RootBone` inherits from `Bone`, not `Node`, so `13`/`14` are silently ignored by the Rive runtime with `0 errors, 0 warnings` — freezing crouch/jump vertical body movement completely!). Always verify exact property keys with `rive schema <TypeName>` and validate crouch/jump vertical travel with horizontal red head-top & green floor reference lines!
- **DO** nest `<CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/>` inside EVERY `interpolationType="cubic"` keyframe, and include **frame-0 reset keys** on every locomotion timeline (`idle`, `walk`, `grab`, `wave`) for feet, hands, torso rotation, and held-prop opacity.
- **DON'T** overwrite `.rml` with a generator script that drops `id="0:..."` attributes, and **DON'T** omit units on `rive --commands` `advance` (always write `advance 83ms` or `advance 0.25s`, never bare `0.25`).
- **WHY:** Missing interpolators fail `rive --verify` (`interpolator-mismatch`); wrong `RootBone` keys silently break gravity/squat/jump vertical travel; missing frame-0 reset keys leave bent legs or floating props stuck across state transitions.

---

## 6. Mandatory Visual QA Loop (Before Showing the User)

1. Run `export PATH="$HOME/.rive/bin:$PATH" && rive . --verify && rive inspect . --summary` — confirm **0 errors, 0 warnings, `"problems": []`**.
2. Run a headless `rive . --commands` diagnostic batch capturing **Idle**, **Walk Contact**, **Walk Passing**, **Crouch/Reach**, **Grab/Point**, **Wave/Laugh**, and **EVERY Outfit Swap**.
3. Visually inspect **every** rendered PNG via `view_file` against this 7-point check:
   - [ ] Perspective lock: nose, eyes, mouth, chest buttons/pocket, belly, and feet all face the exact same 3/4 angle.
   - [ ] Anatomical handedness: near hand shows back-of-hand when pointing across chest; far hand grips/waves naturally.
   - [ ] Hands sit *inside* hollow cuffs (front lip over wrist, dark cavity behind wrist).
   - [ ] Hats sit *around* the head (front brim with finished brown outline in front; back brim behind head/ears).
   - [ ] Zero ankle spurs, zero neck collar gaps, zero armhole gaps, zero elbow/knee cutout seams.
   - [ ] Zero lingering pose/prop bleed when transitioning between states.
   - [ ] Zero eye jitter across all Rhubarb mouth phonemes.

---

## 7. Bulletproof Interactive HTML Preview Delivery

- **DO** pack rendered headless Rive PNG frames into **4 crisp GPU-safe WebP sprite sheets** (`<= 2200×2200 px`, `5×5` grid of `440×440` cells, quality `88`, `method=5`) using `rig_prep_tools.py pack-preview` so previews match native HD crispness with zero graininess while staying well under the `4096px` mobile/WebView GPU texture limit.
- **DO** decode sheets eagerly in JavaScript via `new Image()` (`im.onload = ...; im.onerror = ...; im.src = src`), verify JS with `node --check`, and **ALWAYS finish with a native `replace_file_content` call on the HTML artifact AFTER any Python base64 injection** (so the platform artifact viewer snapshots the final embedded file rather than stale placeholder tokens!).
- **DON'T** embed a single `> 4096px` sprite sheet (silently exceeds mobile/WebView GPU texture limits!), **DON'T** put `<img>` tags inside `<div style="display:none">` (causes browser decode races leaving a blank canvas!), **DON'T** over-compress preview frames below `380px` / quality `82` (causes visible graininess), and **DON'T** rely on a raw Python script edit after `write_to_file` without a final `replace_file_content` sync.
- **WHY:** Delivers razor-sharp HD previews across desktop and mobile Safari/Chrome/WebViews without stale placeholder snapshots or GPU texture failures.
