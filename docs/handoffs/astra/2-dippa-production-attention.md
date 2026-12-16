# Section 2 · Dippa production attention: gaze, blink, viewer, brows in the production duck rig

**Complete · December 16, 2026.** Todd approved the production gaze, blinks, lower brows and new frontal bill in [PR #27](https://github.com/Jad-KMC/cartoon/pull/27). See the [final handoff](../../native/dippa-attention/CLAUDE_HANDOFF.md) for the approved implementation and Claude’s next steps. The original brief below predates the requested frontal bill revision.

## Original brief

Read [README.md](README.md) first (shared context). Branch: `astra/dippa-attention` from `main` (after #23/#24 merge).
Output folder: `docs/native/dippa-attention/`. Tracker items: `P1-GAZE` (Dippa half), `P1-VIEWER`, `ART-EYES`, `ENG-PROBE-ATTN`, `ENG-FACE` (brows).

## Why
Everything Dippa's eyes do today (layered gaze, brow-preserving blink, viewer contact) was proven only on **disposable
probe projects** built by `tools/native/probe.py`. Production `rive-projects/duck` still swaps whole eye images. The engine
cannot drive gaze or blinks until the production rig has them. This section moves the proven probe setup into the
production generator so it survives regeneration.

## Read only these
| Path | Why |
| --- | --- |
| `tools/native/probe.py` (`head()`, the eye-layer build around lines 56–100, `attention()`) | The proven native wiring: HeadAim child, per-eye white/pupil/rim/lids, `<side>Lid<level>` bindings, gaze envelope |
| `art/eye_kit/duck/manifest.json`, `apertures.json` | Layers, registrations, pupil centres, gaze envelopes, lid steps (20 per eye) |
| `rive-projects/duck/build_duck_v3_rml.py` | The production generator (already has `headYaw`/`headTilt` and `beakPhoneme` 0–91); add the eye layers here |
| `docs/native/README.md` (Dippa parts) and `docs/native/duck.mp4` | What Todd approved natively |
| `git show origin/production/pip:docs/production-qa/dippa.md` (not on main) | Regression method (197 PNGs vs `docs/production-qa/sha256.txt`) |

Do not touch: the bill/mouth (`beakPhoneme`, `art/bill/dippa`), `performance-engine/`, `remotion-studio/`, Dozlo.

## What to build (production duck generator)
1. **Gaze**: two numbers on DuckRigVM, `gazeX` and `gazeY` (or pupil offsets in source px if that is cleaner: say which
   in `controls.json`). Pupils clipped by the vector apertures, catchlight attached, per-eye envelope from the kit.
   Default 0,0 must reproduce today's eyes byte for byte.
2. **Lids**: one number per eye, `lidL` and `lidR` (anatomical), 0 = open … 20 = closed, selecting the kit's 20 steps
   (the probe used 20 booleans per side; one number per side is easier to drive, but keep whatever is proven if the
   number version misbehaves and say so). Closed hides white and pupil. Brows untouched by blinks.
3. **Expressions** keep working: open, worried, sleepy use layered eyes; giggle stays a whole-image swap and declares
   gaze unavailable (note it in `controls.json`).
4. **Brows** (new, small): `browL`, `browR` as a vertical offset (suggest ±6 source px) plus a small rotation (±6°) about
   each brow's inner end. Stop and report if the brow art tears or detaches; brows are needed for the surprised,
   curious and thinking presets in ENG-TEST.
5. **Viewer pose** needs no new control: gaze (+0.35, 0). Show it in the review clip.

## Review clips for Todd (`docs/native/dippa-attention/`)
- `gaze.mp4`: 3×3 gaze sweep at rest, then while talking (use the committed Samantha line, `dippaSpeech` 36 px) and
  while turning the head (`headYaw` −1 → 0 → −1).
- `blink.mp4`: blink at rest, at viewer gaze and at one extreme gaze; worried → blink → worried.
- `brows.mp4`: both brows up, down, one up (curious), at rest and with the head turned.
- One contact sheet `sheet.png` of the extremes.
- Checks: pupils inside the eyes at every extreme, no white slit at full closure, no halo, no step jump, bill attached.

Then finish with the README's "Every section ends the same way" list.
