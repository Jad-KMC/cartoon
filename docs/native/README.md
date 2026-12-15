# Native review · 15 December 2026

Branch native/approved-art starts at fbe3a73. The production rigs and capability registry are unchanged. Both probes remain partial.

## Review with Todd

- [Dippa at rest](bill-rest.png) · [four drawings](bill-poses.png) · [talking loop](bill-talk.mp4) · [attention](duck.mp4). All four transparent PNGs use the common canvas and placement.json centre, uniform scale and zero rotation. The painted alpha supplies the outline. No extra crop, mesh or in-plane spin. Grin, worried and blow reuse part, rest and round respectively. The older angle, bill-check and before/after images are historical only.
- [Dozlo](koala.mp4) · [eye comparisons](koala-clips.png) · [measurements](koala-clips.json). Across 24 open, worried and sleepy cases the worst per-case mean absolute RGB difference against a native single-image reference was 0.346 on a 0–255 scale (rounded up, region x 312–491, y 205–341). Small edge differences remain. Look at the lower edge in sleepy/down, also visible in the reference. Viewer gaze is (−0.35, 0) for Dozlo and (+0.35, 0) for Dippa. Dozlo uses closed arcs with separate brows. The textured lids are pending. No partial lids were tested on Dozlo.
- [Handoff](handoff.mp4) · [close-ups](handoff.png) · [measurements](manifest-review.json). This four-second shot uses one blue feather with fixed grip drawings. The donor starts holding it. The diagnostic compositor places one prop and rigid thumb overlays from native results. The movie runs at 12 Hz. The separate 30 fps reader checked 120 frames and changed owner at zero-based frame 65. Six contact samples peaked at 1.182 px mismatch at 1280×720. The metric measures registered grip separation, not finger contact or occlusion.

## Handoff to Claude

The opt-in capture path accepts only scripts/grip-scene.json in probe mode. It bakes the donor calibration before capture, applies its trace to disposable projects, and replays matching beauty and two-marker commands for each pass. The two markers measure gripR position and direction. Visibility in the native layer stays separate from ownership. The control traces are specific to this staging. A general recipient solver and production Remotion render remain open.

[Manifest](native_feather/manifest.json) and [results](native_feather/results/) contain 7 + 48 + 41 real samples. All three records matched the mock field structure and passed validateResults. Removing calibration caused the expected rejection. Production rejected the acting fixture. Both actors replayed 48 frames exactly and matched 24 neutral control frames each. Preserve data-write ordering and zero-time advances on Rive 1.14.1. See [traces](traces/) and [attention checks](attention-checks.json). The older baseline.json, reach.json and contacts.json are historical PR 14 evidence.

Claude should refit Gemini's textured eyelids and obtain Todd's review before native integration. Check sleepy/down against the source. Refresh the Claude dashboard using the merged tracker. Before transfer approval, test opening and release, two props at low/middle/high reachable positions, rotation, reverse direction, mirrored staging and failure cases in the production adapter. Keep the full mixer, control promotion and Episode 1 closed.

## Reproduce on Apple Silicon

Use an empty build/native directory, the two rig commits in probe.py, Rive 1.14.1 with graphics, Python 3.11 with Pillow and NumPy, Node/npm, Rhubarb and the two macOS voices. Voice versions can change the scratch cues. From the repository root run

```sh
set -e
(cd performance-engine && npm ci && npm test)
(cd remotion-studio && npm ci && npm run test:rig && npm run typecheck)
bench=build/native/bench
mkdir -p "$bench/public" "$bench/out"
ln -s "$PWD/remotion-studio/public/assets" "$bench/public/assets"
ln -s "$PWD/remotion-studio/node_modules" "$bench/node_modules"
say -v Alex -r 165 -o "$bench/public/koala.wav" --data-format=LEI16@22050 'Slow and see.'
say -v Samantha -r 180 -o "$bench/public/duck.wav" --data-format=LEI16@22050 'Ooh, a treasure!'
for actor in duck koala; do
  bash remotion-studio/scripts/generate_lipsync.sh "$bench/public/$actor.wav" "$bench/out/$actor.json"
done
python3 tools/native/bill_render.py
python3 tools/native/probe.py "$bench"
python3 tools/native/koala_check.py
python3 tools/native/check_attention.py
python3 tools/native/sheet.py
python3 tools/native/grip_projects.py
(cd remotion-studio && node scripts/capture.cjs scripts/grip-scene.json --mode=probe --native-grip && node scripts/grip-check.cjs)
python3 tools/native/compose.py
```

Review the generated results under remotion-studio/public/captures/native_feather and attention traces under build/native before refreshing the JSON snapshots here.
