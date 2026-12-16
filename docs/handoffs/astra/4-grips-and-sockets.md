# Section 4 · Production grips and sockets

Read [README.md](README.md) first (shared context). Start after sections 2 and 3 are merged.
Branch: `astra/grips` from `main`. Output folder: `docs/native/grips/`.
Tracker items: `P1-GRIP`, `P1-ATTACH`, `ENG-IK`, `ENG-PROBE-XFER` (follow-up), `PIPE-PROPS` (native half).

## Why
The transfer matrix Todd approved ran on **diagnostic** projects (`remotion-studio/scripts/grip-probe.cjs`, generated marker
projects, right grips only, probe mode only). Claude has now built many-props ownership and a pose reader for any number of
props and handoffs (`performance-engine/src/props.ts`: `heldPropPose`), but it needs a **measured socket on every captured
sample** from the production rigs. ENG-TEST needs: Dozlo's pencil grip, Dippa picking up and presenting one prop, and a
handoff to Dozlo.

## Build (both production generators)
1. **Reach** as production controls: `reachRX`, `reachRY`, `reachRWeight` and the same three for L (artboard px + 0..1), using
   the TranslationConstraint strength binding you proved (key 172). Weight 0 must reproduce the accepted renders byte for byte.
   Release back to the underlying action while it keeps playing.
2. **Grip drawings** for both sides (the nine-key `gripKey0..8` set you verified for R; add L), selectable by one number per side.
3. **Socket markers** for `gripR` and `gripL` in the production rigs, hidden in the beauty pass, measured the way
   `grip-probe.cjs` measures today (two markers per socket). Put the measuring function in
   `remotion-studio/scripts/socket-probe.cjs` exporting `measure(manifest, pass, workDir) -> (sample) -> {sockets}` in results v1
   shape. **Claude wires it into `capture.cjs`**; you only provide and test the module (call it from a small test script).
4. **Built-in prop sprites**: keep Dozlo's feather and Dippa's triangle working on the legacy `heldBy` route, but add a way to
   hide them for scenes that use independently drawn props (FINAL_PLAN: no duplicate native sprites).

## Read only these
`docs/native/matrix/README.md` and `report.json`; `remotion-studio/scripts/grip-probe.cjs`, `grip-keys.cjs`;
`tools/native/grip_projects.py`; `performance-engine/src/results.ts` (sockets) and `src/props.ts` (how sockets are used);
`docs/performance_engine/FINAL_PLAN.md` section 6 (contact error ≤ 4 px at 1280×720).

## Review (`docs/native/grips/`)
`reach.mp4` (both sides, both rigs: weight 0 → 0.5 → 1 → 0 while idling and waving), `sockets.png` (marker vs measured
socket overlay on 12 samples), `report.json` (max socket error in px, per rig and side). Then the README's closing list.
