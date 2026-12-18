# Astra handoffs: finishing the character performance engine

Todd opens **one fresh Astra chat per section** to keep usage low. Each section is self-contained:
read this page (shared context, 2 minutes), then only your section file. **Do not search the whole repository.**

## Where things stand (Dec 17, 2026)

- **Dec 17 change:** full-scene tests are paused. Every Episode 1 move gets its own 3–5 s test clip that Todd passes,
  and the 40-second scene runs again only when all its moves pass (move IDs F/A/H/E/P/B/V from Todd's
  "Episode 1 move list and filming guide" doc). Moves that need Todd's reference video wait for it.
- **Goal:** pass the 40-second quality test (`ENG-TEST` in the Ep 1 tracker) with the real rigs. Todd must pass it
  before any Episode 1 scene animation starts. Beats are in `ENG-TEST`'s notes in `docs/episodes/ep01_tracker/items/ENG-TEST.json`.
- **Roles.** Astra (Codex, Todd's Mac, Rive CLI 1.14.1 + Metal): RML, generators, artwork in Rive, all native evidence.
  Claude (cloud, no Rive): `performance-engine/` (compiler, mixer, props), `remotion-studio/` adapters (`rig.ts` `bind()`),
  the rig contract (`performance-engine/contract/rig-contract.json`), tracker bookkeeping. Todd: creative calls and the gate.
- **On main:** both production rigs. Dippa = `rive-projects/duck` (head yaw/tilt, 36 px mouth on `beakPhoneme` 7–91,
  resting bill 7, eyes/lids/brows). Dozlo = `rive-projects/koala` (`production.rml.in` + `build_koala.py`, drawn front /
  right three-quarter head via `headYaw`, eyes/lids/brows). Gaze, lids and brows are wired in `rig.ts` and **verified** on
  both rigs (PR #34). The engine has the mixer, personas, seeded variation and many-props ownership.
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
| 1 | [Dozlo attention: painted blink, head turn, talking check](1-dozlo-attention.md) | — | Done (drawn two-view turn, #26/#28/#30) |
| 2 | [Dippa production attention](2-dippa-production-attention.md) | — | Done (#27) |
| 3 | [Dozlo production rig on main, with attention](3-dozlo-production-rig.md) | — | Done (#31), wired and verified (#32–#34) |
| 4 | [Production grips, reach and sockets](4-grips-and-sockets.md) | — | Done (#36, #37) |
| 5 | [Sit, seated idle, lean, pencil grip](5-sit-lean-draw.md) | — | Done (#38, #39) |
| — | ENG-TEST native render | — | Rendered twice (PRs #44, #48); failed. Full scenes paused, see below |
| 6 | [Stillness, rest pose and the no-clip review reel](6-stillness-and-rest-pose.md) | — | PR #56 |
| 7 | [Capture timing and Dozlo's ear lift](7-capture-timing-and-ears.md) | after #56 merges | PR #61 |
| 7b | [Packet timing in the real capture pipeline](7b-packet-capture.md) | after #61 and Claude's packet PR merge | PR #68 |
| 8 | [Probe render round: path copy, contact, move clips](8-probe-render-round.md) | — | Done (#74) |
| 9 | [Dippa sits: seated parts and satchel states](9-dippa-seated-and-satchel.md) | — | Done (#76) |
| 10 | [Dippa's other views and turns](10-dippa-views.md) | now | not started |
| 11 | [Surprised, thinking and sad faces](11-expression-presets.md) | now (alongside 10) | not started |
| 12 | [Resolution test and a clean Dippa baseline](12-resolution-and-baseline.md) | now (no rig changes) | not started |
| 13 | [Dozlo walking away: judge Gemini's CP8 rear art, keep what works](13-dozlo-rear34-salvage.md) | now (koala rig only; alongside 10) | not started |
| 14 | [Dozlo's walk, lean, yawn and ear lift from Todd's reference videos](14-dozlo-reference-moves.md) | now (koala rig only; needs Todd's videos) | not started |

## Running 4 and 5 at the same time

Two fresh chats can run 4 and 5 in parallel. Both edit the two generators, so keep out of each other's way:

- **Ids.** Section 4 uses view-model ids `0:60`–`0:69` and object ids `0:60000`–`0:64999`. Section 5 uses `0:70`–`0:79` and
  `0:65000`–`0:69999`. All are free on both rigs today. Add new state-machine layers rather than editing shared ones.
- **Ownership.** 4 owns reach, grip drawings, socket markers and `socket-probe.cjs`. 5 owns sit, seated idle, breath and
  lean. 5's pencil stroke uses 4's controls, so it waits for 4's PR to merge (5 can open its pose PR first).
- **Merge order.** Whichever PR merges second rebases onto `main` and re-runs the regression. Claude fixes tracker conflicts.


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
   `python3 scripts/ep01_tracker.py check`, commit only `items/` and `log/` (never `tracker.json` or `STATUS.md`).
7. Push a branch `astra/<section-name>` and open a PR against main. Write a short `CLAUDE_HANDOFF.md` in the same
   `docs/native/<section-name>/` folder: what changed, what Todd should review, what Claude should do next.
