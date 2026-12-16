# Astra handoffs: finishing the character performance engine

Todd opens **one fresh Astra chat per section** to keep usage low. Each section is self-contained:
read this page (shared context, 2 minutes), then only your section file. **Do not search the whole repository.**

## Where things stand (Dec 16, 2026)

- **Goal:** pass the 40-second quality test (`ENG-TEST` in the Ep 1 tracker) with the real rigs. Todd must pass it
  before any Episode 1 scene animation starts. Beats are in `ENG-TEST`'s notes in `docs/episodes/ep01_tracker/tracker.json`.
- **Roles.** Astra (Codex, Todd's Mac, Rive CLI 1.14.1 + Metal): RML, generators, artwork in Rive, all native evidence.
  Claude (cloud, no Rive): `performance-engine/` (compiler, mixer, props), `remotion-studio/` adapters (`rig.ts` `bind()`),
  the rig contract (`performance-engine/contract/rig-contract.json`), tracker bookkeeping. Todd: creative calls and the gate.
- **On main after PRs #23 and #24:** production Dippa rig (`rive-projects/duck`, production/pip bacda74 head yaw/tilt + the
  approved 36 px `speech-curve-2` mouth via `beakPhoneme` 7–91); performance-engine with the layer mixer, personas,
  seeded variation and many-props ownership; Dippa and Dozlo eye kits (`art/eye_kit/duck`, `art/eye_kit/koala`, incl.
  Dozlo's painted lids). **Dozlo's production rig is still only on `origin/production/milo` (0795ce1)**; main has the starter koala until PR #28 (drawn two-view head turn) merges.
- **Approved by Todd (do not ask again):** Dippa production gaze, blinks, lowered brows (browDrop=16), frontal bill and viewer gaze (+0.35, 0); Dozlo viewer gaze (−0.35, 0); Dippa bill art
  (`art/bill/dippa`, zero rotation) and 36 px mouth on speech-curve-2; Dozlo painted blink (2D preview); headTurn
  parallax with independent gaze; native transfer matrix (`docs/native/matrix/transfers.mp4`); the mixer.
- **Engine conventions (Claude's adapter converts; you just report native names and ranges):** gazeX/gazeY −1..1,
  positive = screen right/down; headTurn −1..1 positive screen right; headTilt/headPitch −1..1; lids 0..1 closure,
  anatomical L/R; brows −1..1 positive lift; reach X/Y in 720 artboard px + weight 0..1; sockets `gripR`/`gripL`
  `{x, y, rotation}` in 720 artboard px, unmirrored, rotation clockwise from +x (results v1, `performance-engine/src/results.ts`).
- **House rules:** keep legacy rig ids (`koala` = Dozlo, `duck` = Dippa); default values must reproduce accepted renders
  byte for byte; never mark a control `verified` in the contract yourself (Claude does it after Todd reviews your clips);
  keep the full Remotion pipeline and `performance-engine/` untouched unless the section says otherwise; pin initialization
  and zero-time advances in every pass (replay identity); never go above 38 px on Dippa's jaw.

## Sections, in order

| # | Section | Can start | Status |
| --- | --- | --- | --- |
| 1 | [Dozlo attention: painted blink, head turn, talking check](1-dozlo-attention.md) | — | Blink, talk and still sheet approved; warp sweeps rejected; drawn two-view turn in PR #28 awaits Todd |
| 2 | [Dippa production attention: gaze, blink, viewer, brows in the production duck rig](2-dippa-production-attention.md) | — | [Approved and merged in #27](../../native/dippa-attention/CLAUDE_HANDOFF.md) |
| 3 | [Dozlo production rig on main, with attention](3-dozlo-production-rig.md) | after Todd approves PR #28 and #26/#28 merge | not started |
| 4 | [Production grips and sockets (left grips, calibrated gripR/gripL)](4-grips-and-sockets.md) | after 2 and 3 merge | not started |
| 5 | [Sit, seated idle, lean, pencil grip](5-sit-lean-draw.md) | after 3 merges | not started |
| 6 | ENG-TEST native render (Claude writes this file when 1–5 pass) | after 5 | not started |

Claude, between sections: forwards new controls through `bind()` (PIPE-BIND), updates the contract to `wired`/`verified`
after Todd's review, builds the props compositor on your sockets, makes the test assets (background, pencil, scratch voices)
and writes the ENG-TEST scene.

## Every section ends the same way

1. `rive rive-projects/koala --verify` and `rive rive-projects/duck --verify`: zero errors and warnings.
2. Default regression byte for byte against the accepted PNGs. The guide is **not on main**: read it with
   `git show origin/production/pip:docs/production-qa/dippa.md` ("For default regression" paragraph). In short: replay the
   197 screenshot commands from `rive-projects/duck/check_pip.py` through the two-matte capture helper
   (`remotion-studio/scripts/matte.cjs`) and compare PNGs by basename with `docs/production-qa/sha256.txt` (on main).
   Use separate sequential runs. Same idea for Dozlo with his check script.
3. Cold replay identical.
4. Short review clips + one contact sheet for Todd, committed under `docs/native/<section-name>/`.
5. A JSON of every new native control: `{name, property id, type, neutral, range, units, sign, notes}` in
   `docs/native/<section-name>/controls.json`. Claude wires `bind()` from this.
6. Tracker: follow `docs/episodes/ep01_tracker/HANDOFF.md` "When you stop" (items named in your section), run
   `python3 scripts/ep01_tracker.py status`, commit `tracker.json` + `STATUS.md` together.
7. Push a branch `astra/<section-name>` and open a PR against main. Write a short `CLAUDE_HANDOFF.md` in the same
   `docs/native/<section-name>/` folder: what changed, what Todd should review, what Claude should do next.
