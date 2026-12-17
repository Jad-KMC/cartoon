# Section 7b · Packet timing in the real capture pipeline

**Goal.** Make your section 7 timing fix work in the production capture route, so native time equals scene time in
every capture (Todd: "the wiggle runs too fast"). Claude has already built everything except the Rive script nodes,
which only your prototype has.

**Starts after** PR #61 (section 7) and Claude's packet-timing PR are merged. Branch: `astra/packet-capture`.

## Already done (don't redo)

- Your measurements and fixture: `docs/native/capture-timing/PROPOSAL.md`, `timing.json`.
- Engine (Claude): `performance-engine/src/manifest.ts` `serializePackets()` and `plan({timing: 'packet'})`.
  Ticks are counted from absolute scene time at 60 Hz. A sample with changes is written as `advance (gap − 1)`,
  then one `data capturePacket=[["name",value],…]`, then `advance 0ms`. A sample without changes is `advance gap`, then `advance 0ms`.
  The 0 ms values are not written. They are the track's `packetSeed`, and the manifest gets `timing: {mode: 'packet', …}`.
  Two boundaries inside one tick land one tick late (reported as `maxLagTicks`). A third is rejected.
- Capture (Claude): `node scripts/capture.cjs <episode> --mode=probe --timing=packet`.
  - `scripts/packet-fixture.cjs` patches the temporary capture copy (never the rig) for beauty, matte, ownership and socket replays.
  - The patch adds the `capturePacket` string property and its `[]` instance value next to the rig's numbers, with ids above every existing id.
  - It writes the seeded opening values into the default instance.
  - It appends `scripting: wasm` to `rive.yaml` and copies `scripts/packet/packet.as` (your script, verbatim) next to `scene.rml`.
  - Seeded or packet names the rig lacks fail before any native run. The script's `Invalid capture` console errors fail the run.
- Under packet timing `walk-clock` is skipped, because the real walk now gets the real clock. Default (`legacy`) capture is unchanged byte for byte.

## Read only these

`docs/native/capture-timing/PROPOSAL.md`, `remotion-studio/scripts/packet-fixture.cjs`, `remotion-studio/scripts/packet/attach.cjs`,
`remotion-studio/scripts/packet-fixture.test.cjs`, `remotion-studio/scripts/matte.cjs`. Don't search the rest of the repo.

## Steps

1. **Fill in `remotion-studio/scripts/packet/attach.cjs`.** Put in the `ScriptAsset` (for `packet.as`) and the one `ScriptedDrawable`
   from your prototype. `attach(source, {nextId})` gets the patched `scene.rml` text plus a function that hands out free `0:N` ids,
   and returns the text. Set `ready: true`. Keep it free of rig-specific ids so both rigs work. This is the only code change.
2. Run `npm run test:rig` in `remotion-studio`. It must pass. The fixture test stubs `attach`, so add a check of your nodes if you like.
3. **Timed-motion QA, through the pipeline.** Rebuild your two 10 s comparisons as a probe episode,
   `remotion-studio/src/episodes/capture_timing_probe.json`. Make one scene per rig, 30 fps, `steppedCharacterFps` 30, `mixer: {calm: true}`.
   Each scene has a gaze sweep, a moving right reach, a lean, and the one-shot cue at 7.2 s (Dozlo sit, Dippa `tailWag`).
   Capture it with `--timing=legacy` and with `--timing=packet`.
   - **Expected:** packet shows the 0.600 s sit, the 2.000 s wag and the 5.5 s idle within 1 frame.
   - **Expected:** legacy reproduces your "before" numbers.
4. Capture `src/episodes/gaze_breath_probe.json` (PR #60's probe) with `--timing=packet` too, and check the breath period and the butterfly track.
5. If a probe fails with `E_PACKET_TIMING`, report the scene and time rather than changing the engine.

## Checks before showing Todd

- Rive verify on both rigs: zero errors and warnings.
- Default regression: 324/324 PNGs byte for byte. Legacy capture must be untouched.
- Cold replay of the packet captures: identical.
- Review clips under `docs/native/packet-capture/`:
  - legacy vs packet side by side for each rig;
  - the gaze/breath probe;
  - one contact sheet.

## Don't

- Mark controls verified.
- Change `performance-engine/`, `capture.cjs`, `matte.cjs`, `packet-fixture.cjs` or the rigs. If one of them is wrong, say so in the handoff and Claude fixes it.
- Make packet the default. Claude flips it once Todd passes the clips.

## Finish

README closing list. Tracker items: `ENG-QA` (and `ENG-TEST` stays paused). `docs/native/packet-capture/CLAUDE_HANDOFF.md`.
