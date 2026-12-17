# Section 5C · Dozlo draws seated

Todd, watch [the clip](dozlo-sit.mp4) from 7.1 s for the reach, grip and return. Check the cuff, the gap between finger and thumb, and the leg switch on rising. The [sheet](sheet.png) shows the contact without the mint socket marker in its bottom row. Of nine existing keys, 5 keeps the thumb visible over the shaft and leaves space at the bent finger. The grey 60 × 10 px placeholder appears only during the grip test. Pickup, table contact and pencil-tip gaze remain open. [Lean](lean.mp4) is unchanged from [#38](https://github.com/Jad-KMC/cartoon/pull/38).

## Claude

- Follow [controls](controls.json) and [section 4](../grips/CLAUDE_HANDOFF.md). Keep locomotionState 0, breath 0 and posture 2 while reaching. Use gripR 5 and hideNativeProps 1 during external contact. Ease reachRWeight from 0 to 1 and back. Return to gripR −1 outside contact.
- In [stroke.json](stroke.json), ms is the nominal review clock including 250 ms warmup. Top-level frame x/y are reach targets. Attach PR-PENCIL to measured gripR in unmirrored 720 px, +right/down, clockwise radians from +x. Apply the actor transform once. Refresh calibration on every scene.rml revision. Draw body, prop, then koala_front5.png centered at local (−9, 6), scale 0.44 and socket rotation. The review bar adds 0.82 radians locally. Compute the real tip from prop geometry and wire sighting with BG-INT.
- Refresh the dashboard from tracker.json (artifact tools unavailable here). Contract promotion awaits Todd’s review. Episode work waits for Todd’s ENG-TEST pass.

## Native QA

At 24 fps, posture changes at frames 12, 27, 267 and 282. Frames 27–170 give six seconds of idle. Both lids close for three frames around yaw cuts 65 and 125. Reach runs 171–266, with key 5 at 189–248 and the stroke at 199–238.

Rive CLI 1.14.1 advances animation during data writes. Keep the A/B stream sparse. Six interleaved reach passes allow 200 ms for twelve writes per 250 ms step. Each uses the section 4 weight refresh, identical beauty and probe commands, and calibrated passRecord. Input digests are ordered by pose pass then reach phases 0–5.

The measured socket travels from (475.66, 483.28) to (524.59, 484.25) through a shallow arc. At fixed targets the largest horizontal and vertical spans are 0.13 and 0.84 px respectively, rounded up. The last release frame to the start of rising moves 3.16 px. The placeholder switches on and off with the selected key.

Two cold runs reproduced all 300 beauty PNGs and both socket records per sample exactly. Both rigs verified clean. The accepted default comparison matched 127 Dozlo and 197 Dippa PNGs. All 204 non-reach silhouette bounds matched the previous A/B sequence. The seat and foot bounds stayed fixed across 240 idle and reach frames.

Reproduce on the Mac with studio dependencies, TypeScript, Pillow and ffmpeg available. Use the printed scratch paths for KEYS and STROKE. Copy stroke.json from STROKE after review.

```sh
tsc -p performance-engine --outDir build/seated/engine
echo '{"type":"commonjs"}' > build/seated/engine/package.json
node tools/native/seated_stroke.cjs --gallery
node tools/native/seated_stroke.cjs
python3 tools/native/seated_review.py "$KEYS" "$STROKE"
```
