# Layered eye kit (ART-EYES)

Per-eye layers cut from the existing production eye sprites, so gaze, blinks
and brows can be driven continuously instead of by whole-image swaps.

**Status:** Dippa (duck) layers, vector apertures and references delivered;
Astra verified vector clipping natively. Dozlo (koala) layers, apertures and
references started 2026-12-15 with the same conventions (`koala/`). Nothing
here is wired into a `.riv` yet; native generator changes and rendered
validation are Astra's step.

## Source and preservation

- Source: `rive-projects/duck/assets/eyes_{open,worried,sleepy}.png` at main
  `fc1f5c4` (byte-identical to `production/pip c214db2`). SHA-256 of each source
  is in `duck/manifest.json`.
- The original sprites, the `EyesSolo` group and `eyes_giggle.png` are not
  changed. Giggle stays a whole-sprite swap (the eyes are closed arcs, so there
  is no gaze to drive).
- Every layer keeps the original 211×139 canvas, so it registers in Rive at the
  same position, scale and origin as the sprite it replaces.

## Layers per expression (`duck/<expression>/`)

Draw order, bottom to top, for each eye (`far` = screen-left, anatomical R;
`near` = screen-right, anatomical L):

| Layer | File | Notes |
| --- | --- | --- |
| White | `<eye>_white.png` | Original interior; pupil area repainted with a smooth fill |
| Pupil | `<eye>_pupil.png` | Dark core plus catchlight; this is what moves |
| Lid fix | `<eye>_lidfix.png` | Sleepy only: the sprite's painted lid, kept above the pupil |
| Lid | `<eye>_lid_005 … _100.png` | 20 closure steps, colour (238,202,129), line (135,106,77) |
| Rim | `<eye>_rim.png` | Outline ring; never moves |
| Brows | `brow_far.png`, `brow_near.png` | Separate, so raise/tilt can be bound |

`<eye>_aperture.png` is the clip mask for the pupil. Rive clips with vector
shapes, not image alpha, so the manifest also carries the same outline as
`aperturePath` (SVG path) and `aperturePoints`, for a ClippingShape.

`neutral_recomposite.png` is all layers at rest, for parity checks.

## Vector apertures (for Rive ClippingShapes)

Astra confirmed vector clipping on Dippa's RML generator with Rive 1.14.1
(Dec 15). `tools/eye_kit/export_apertures.py` writes:

- `duck/<expression>/<eye>_aperture.svg`: smooth sub-pixel outline, eye canvas pixels.
- `duck/apertures.json`: the same outline as `canvasPx`, `imageLocal` (origin at
  the sprite centre, before the Image's scale) and `headVisual` (after the
  Eyes Image's x -22, y -66, scale 0.82), plus how closely it matches the PNG
  mask (IoU 0.987-0.991, no pixel off by more than 0.75 coverage).
- `duck/reference/<expression>/*.png` + `reference/reference.json`: expected eye
  stacks at neutral, eight gaze extremes, the viewer value and half/closed lids,
  with the exact pupil offsets, so a native render can be diffed pixel for pixel.

The aperture PNGs stay as the raster reference.

## Measured results

Neutral parity (premultiplied RGB, recomposite vs original sprite):

| Expression | px > 2/255 | max | px > 16 |
| --- | --- | --- | --- |
| open | 11 | 49 | 1 |
| worried | 5 | 6 | 0 |
| sleepy | 196 | 55 | 6 |

The few larger values are single anti-aliased edge pixels where the pupil meets
the rim. At final face scale the max difference is 14 (open), 2 (worried),
12 (sleepy) on 0–255.

`gazeEnvelope` in the manifest gives, for each eye, the pupil travel (source
pixels) in 24 directions that keeps at least 80% of the pupil inside the
aperture. Open, for example: near eye 23 right / 11.5 left, far eye 9.5 right /
19 left (the outer side of each eye has more room). The compiler should clamp
gaze to this envelope.

## Review material

- `duck/review/neutral_vs_original.png`: overlay and ×8 difference.
- `duck/review/gaze_3x3_{open,worried,sleepy}.png`: 3×3 gaze sheet on the face.
- `duck/review/blinks.png`: open, half, full, and worried → blink → worried.
- `duck/review/viewer_candidates.png`: "look at viewer" options for the 3/4 pose.
- `duck/preview.html`: self-contained interactive preview (gaze, lids, blink at
  12 Hz, brows, beak, headTurn parallax, original / split / difference / flicker).

headTurn parallax in the preview (a 2D proposal for the rig's head turn): at
headTurn = 1 the far eye and brow move 5 head units, the near eye and brow 8,
the bill 11; the far eye widens 12% and the near eye narrows 6% about their
pupils. Gaze is applied inside each eye before this, so it stays independent.

## Bills in the review material

In duck c214db2 every bill is drawn through a mesh that projects it to the
left (commit "Project all seven bills left"). The sheets and preview bake each
bill through that mesh (`tools/eye_kit/beaks.py`, reading the RML at c214db2),
so the face matches the accepted rig. The main-branch RML predates those meshes.

## Rebuild

```sh
pip install numpy pillow opencv-python-headless scipy
python3 -I tools/eye_kit/build_eye_kit.py rive-projects/duck/assets art/eye_kit/duck --rig duck \
  --source-rev "main fc1f5c4 rive-projects/duck/assets (identical to production/pip c214db2)"
python3 -I tools/eye_kit/render_sheets.py rive-projects/duck/assets art/eye_kit/duck art/eye_kit/duck/review
python3 -I tools/eye_kit/make_preview.py rive-projects/duck/assets art/eye_kit/duck art/eye_kit/duck/preview.html
```

## Open items (not decided here)

- Viewer gaze for Dippa's 3/4 pose: approved by Todd on Dec 15 as gazeX 0.35, gazeY 0.
- Astra to check speech (beak) and mirrored (`scale(-s, s)`) playback in native
  capture.

## Dozlo (`koala/`)

Same build, layer names, draw order, canvases and manifest shape as Dippa,
from `rive-projects/koala/assets/eyes_{open,worried,sleepy,laugh}.png`
(byte-identical to `production/milo 0795ce1`; hashes in `koala/manifest.json`).
Rebuild:

    git show 0795ce1:rive-projects/koala/scene.rml > /tmp/koala.rml
    python3 -I tools/eye_kit/build_eye_kit.py rive-projects/koala/assets art/eye_kit/koala --rig koala \
      --source-rev "..." --rml /tmp/koala.rml --rml-label "production/milo 0795ce1 rive-projects/koala/scene.rml"
    python3 -I tools/eye_kit/export_apertures.py art/eye_kit/koala
    python3 -I tools/eye_kit/make_koala_preview.py rive-projects/koala/assets art/eye_kit/koala art/eye_kit/koala/preview.html

- **Sides.** Dozlo faces screen-right, so his screen-left eye is the *near*
  eye (anatomical R, the larger one in every sprite) and his screen-right eye is
  *far* (anatomical L). Dippa is the mirror case. Every eye and brow records
  `anatomical` and `screen`.
- **Registration.** Read from the rig RML: every `Eyes_*` image sits at
  EyesSolo x 42, y -62 (inside HeadUpright, which is x -8 rotated pi/2 inside
  HeadVisual) with its own scale 1.00 x 0.96, placed by its centre. Each
  expression keeps its own canvas (open 164x114, worried 166x107, sleepy
  166x106, laugh 154x92), and `manifest.json` / `apertures.json` carry the
  registration per expression. Aperture vertices are given in `eyesParent`
  space (HeadUpright before its rotation).
- **Opening.** His outline is a light grey ring, so the opening is the
  near-white sclera only (`interiorLum` 222; Dippa 140).
- **Sleepy lid.** Grey, ending in a dark lid line that touches the pupil. The
  lid is cut per column down to the bottom of that line, the pupil's hidden top
  is completed as a fitted ellipse, and the clip is the visible opening plus
  2 px under the lid line, so the pupil never shows above the lid.
- **Closed arc (`laugh/`).** His `slow_blink` shows `Eyes_Laugh` as the closed
  eye, which also swaps in laugh's brows. The kit cuts laugh into `near_arc`,
  `far_arc` and two brows, so a closed eye can sit under any expression's brows.
  `reference/laugh/arcs_with_<expr>_brows.png` shows each pairing on that
  expression's canvas (arcs shifted by half the canvas size difference, as the
  shared registration implies).
- **Blink lids** use his lid grey (196,192,186) and lid line (32,30,25).
- **Pupil-to-ring edge (`rimUnmix`).** Dozlo's sclera fades into his grey ring
  over 2-3 px, and his pupil mask is grown 1 px. Left as they were, those
  pixels painted a jagged white edge over a pupil that reached the outline
  (Todd, Dec 15). The kit now splits them: the white part goes to the white
  layer and the clip, the ring keeps only its own colour at partial alpha, and
  the pupil's outline is the pupil colour at partial alpha. At rest the stack
  still reproduces the original sprite; in motion the eye is white where there
  is no pupil and pupil-dark where there is.
- **Viewer gaze.** Approved by Todd on Dec 15 on the face preview
  (`preview.html`). Not a copy of Dippa's approved (0.35, 0): it is derived per
  eye as the same share of each eye's opening as Dippa's approved shift, away
  from Dozlo's own facing, through his gaze envelope. With the rimUnmix opening
  that is gazeX -0.35, gazeY 0 (`reference/reference.json`); the near eye's
  pupil sits where it did in the reviewed -0.43 on the previous opening
  (6.1 px vs 6.2 px), the far eye 0.7 px further.

Parity against the originals (premultiplied, pixels over 16 levels): open 1,
worried 0, sleepy 0, laugh 0. Aperture vector fidelity IoU 0.982 to 0.988.
