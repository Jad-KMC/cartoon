# Section 3 · Dozlo's production rig on main, with attention

Read [README.md](README.md) first (shared context). **Start only after Todd approves the drawn head turn in PR #28**
(`astra/dozlo-drawn-turn`, evidence in `docs/native/dozlo-drawn-turn/`) and PRs #26 and #28 are merged.
Branch: `astra/dozlo-production` from `main`. Output folder: `docs/native/dozlo-production/`.
Tracker items: `PIPE-MERGE` (koala half), `P1-GAZE`, `P1-HEAD`, `P1-VIEWER` (Dozlo halves), `ART-EYES`, `ENG-FACE` (brows).

## What changed since this section was first written (Dec 16, Claude)

- Todd **rejected both warp sweeps** on `astra/dozlo-attention` (de09c6f, 6989796). Do **not** stage those commits. That
  branch stays as a regression fixture only.
- The head turn is now **two drawings** (front `head_blank_front` and right three-quarter `head_blank_34`) with small local
  mesh motion (at most ~18 source px, a visual cap) and a Solo swap at headYaw 0.5 under closed lids. PR #28 already stages
  the production koala from 0795ce1 on main, so step 1 below is done once #28 merges.
- Prior approvals stand: Dozlo painted blink (`blink.mp4`), talking check (`talk.mp4`), original still sheet (`head.jpg`),
  viewer gaze (−0.35, 0). No jaw pass requested.

## Why
The engine needs one production Dozlo on main with the same kinds of controls as Dippa after section 2. PR #28's attention
path is probe-shaped (`drawnAttention` switch, one-hot `nearLid5`… opacity inputs at 0:99xxx). This section turns it into
production controls.

## Steps
1. **Check the staged rig.** Confirm main's `rive-projects/koala` equals PR #28's head. Restore the generator
   (`upgrade_milo.py` from 0795ce1 is missing on #28) or fold its logic into one koala generator so the scene rebuilds
   from source, like `rive-projects/duck/build_duck_v3_rml.py`.
2. **Head turn as production.** Keep `headYaw` (0:47) 0 = front … 1 = right three-quarter, neutral +1, and `headTilt`
   (0:48). Make the drawn path the production path (no `drawnAttention` switch needed at runtime), as long as every
   default still reproduces the 127 accepted koala PNGs byte for byte. Left turns stay unsupported (clamp to front).
   Report the swap threshold and the blink window the shot controller must schedule around each crossing.
3. **Eye layers in the generator** (same shape as Dippa's section 2): `farPupilX/Y`, `nearPupilX/Y`, integer `lidL`,
   `lidR` (0 = open … 20 = closed) using the painted lids in `art/eye_kit/koala/painted_lids` for open and worried in
   **both** views (front and right). Step 20 hides white and pupil. Sleepy keeps its own lid; laugh stays a swap.
   Dozlo faces screen-right: screen-left eye = near = anatomical R. Viewer = (−0.35, 0). Report the front view's eye
   spacing and pupil registration (they differ from the right view).
4. **Brows**: `browL`, `browR`, same convention as Dippa (about ±6 source px + small rotation), on both views.
5. **Talking**: keep the existing mouth swaps on both views (no jaw pass).

## Read only these
`docs/native/dozlo-drawn-turn/` (CLAUDE handoff in `docs/handoffs/claude/CLAUDE_HANDOFF_2026-12-16_dozlo_head_turn.md`,
`controls.json`, `COMMANDS.md`); `tools/native/dozlo_drawn_*.py` and `dozlo_split.cjs`; `art/eye_kit/koala/manifest.json`,
`apertures.json`, `painted_lids/lids.json`; `docs/native/dozlo_painted_lids.md`; section 2's duck generator diff and
`docs/native/dippa-attention/controls.json` as the pattern.

## Review clips (`docs/native/dozlo-production/`)
`gaze.mp4` (3×3 sweep at rest, while talking, front and right views), `blink.mp4` (rest, viewer, extreme; worried → blink →
worried; a blink that covers a front↔right swap), `brows.mp4`, `sheet.png`. Then the README's closing list, including
`controls.json` in the Dippa shape (integer lids, pupil offsets, brows) so Claude can wire `bind()`.
