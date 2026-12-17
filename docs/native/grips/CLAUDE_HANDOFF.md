# Section 4 production grips

PR #37 supplied 18 registered PNGs per actor. PR #36 adds the production controls, markers and native checks. Todd's review is pending.

## Review

Watch [reach.mp4](reach.mp4) for the return to idle and wave on each side, especially Dippa's far wing. Check the mirrored drawings and grip gaps in [sockets.png](sockets.png). The sheet compares the measured centers against marker bounds. It does not measure world-space handoff error. [report.json](report.json) records the sweeps, cold replay, RML revisions and default regression.

### Dozlo left wrist

[Native frames 002–005](dozlo-left-wrist.png) show the previous grip above the corrected grip at identical times and crops.

The left bank mirrors the drawing and its mounting angle. The local center is (10, 7) at −0.61 radians, with the same transform on the markers. Recalibrate from the new RML before reusing any socket data. The compositor still uses the same socket-relative offset. The cuff check samples five points on the painted wrist under the teal knit and one exposed palm point across all nine keys.

## Capture and binding

Use [controls.json](controls.json) for both rigs. Forward the six reach numbers, integer grip selectors and native prop switch. Preserve `-1` for the live action and Dozlo's handPose. Keys 0 through 8 select open through closed. With external props, set `hideNativeProps=1`. Targets drive IK. The measured socket gives the actual grip location.

Keep `socketPass` out of beauty commands. Call `measure(manifest, pass, workDir)` from `remotion-studio/scripts/socket-probe.cjs` with a clean directory per pass. Use the returned function as the sample callback to `passRecord` and pass `{calibration: calibration(pass.actor)}` as its final argument. The revision is SHA-256 of scene.rml. Each replay sets socketPass on a disposable copy of the default instance. An extra CLI data command can shift the first pose. The review checks opaque pixels outside both markers against beauty. Coordinates are unmirrored 720 artboard pixels. Rotation is clockwise in radians from +x. Apply the actor transform once.

For reach sequences, use the same initialization, input order and advances in beauty and marker passes. See `serialize` in `grip-review.cjs`. Start with `advance 0ms`. After advancing to the sample time, set both weights to `1e-30`, advance zero ms, then write the full sample including the exact weights and advance zero ms before capture. This refreshes the IK constraints at float32 subpixel precision without advancing the action. Skipping the refresh produced one-level color differences on Dozlo's stationary arm after releasing a wave. Leave existing legacy-only command streams unchanged.

## Compositor

Draw the prop over the selected body key, then overlay the matching `assets/grip_keys/{actor}_front{key}.png`. In socket space rotate by the measured angle and reflect local Y for L. The image center relative to the socket before reflection is (-9, 6) for Dozlo and (50.2, -8) for Dippa. Scale the centered image by (0.44, 0.44) and (0.62, 0.54) respectively. Use the masks only for selected keys.

Claude owns adapter and capture wiring, compositor checks, contract status after review and the dashboard refresh from tracker.json. The dashboard was unavailable here.

## Reproduce from the repository root

Run each command separately in order with Rive and the studio dependencies installed on Apple Silicon.

```sh
python3 rive-projects/koala/build_koala.py
python3 rive-projects/duck/build_duck_v3_rml.py
rive rive-projects/koala --verify
rive rive-projects/duck --verify
node --test remotion-studio/scripts/socket-probe.test.cjs
python3 tools/native/grip_checks.py
node remotion-studio/scripts/grip-regression.cjs
node remotion-studio/scripts/grip-review.cjs
node remotion-studio/scripts/grip-cuff.cjs
```
