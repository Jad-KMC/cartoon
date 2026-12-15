# Character capture and compositing

The pipeline turns timed character actions, recorded speech, Rhubarb cues, props and camera directions into a reproducible video. Native Rive renders the approved rigs as transparent frames. Remotion places them on a shared ground line, synchronizes dialogue and captions, and composites the background and props. A shot can be rendered at any frame without replaying earlier animation.

Use matching rig revisions in ../rive-projects. Rebuild captures when the scene, cues, assets or rigs change. Keep .rig/ and public/captures/ local. No .riv or login required.

The existing starter JSON needs adaptation before production. Each character track starts at 0 seconds with strictly increasing keys. Set viewAngle to three_quarter. Omit gaze and independent handPose. Use the action for a gesture. Use identical y coordinates for the same floor plane. World x is the artboard center and y is the planted foot. Set dialogue audioFile relative to public and inline each matching transcript as rhubarb, with mouthCues in clip-local seconds. Audio is trimmed to the line window. Missing files, unsupported poses and opaque frames stop the export.

## ViewModel contract

Actions in index order, beginning at zero, driven by locomotionState

- KoalaRigVM — idle_stand, walk_calm, reach_grab, wave, hold_feather, release_feather, point, crouch, hug
- DuckRigVM — idle_stand, walk_calm, hop, grab_block, flutter, release_block, dabble, wave, point, giggle
- emotionState for both — happy, giggle, worried, sleepy, blink
- outfitId for Milo — default, raincoat, pajamas
- outfitId for Pip — default, bandana, satchel

Milo uses mouthPhoneme with neutral 0 and optional yawn=true for 6. Pip uses beakPhoneme with neutral 1. See src/lib/rhubarb.ts for the cue table. The capture helper recovers background transparency. Keep the floor shadow within the transparent artboard.

Set heldBy to koala on the world feather and duck on the world block. Keep each world sprite aligned to the grip at both contact and release. Do not bake a second moving copy into the shot. A third native pass on temporary asset copies isolates the held prop in green and its covering limb in red. The capture writes the probe's per-timestamp result into that pass's results record, and the compositor reads it through the frame manifest at the exact sample used for the character. It suppresses the world copy while the native sprite is visible and overlays the captured paw or wing when the world sprite is visible. This accommodates changes in transition timing with simultaneous speech. Use one heldBy prop per character. The current pass supports Milo’s blue feather and Pip’s triangle with the pinned asset names.

Character captures use absolute millisecond filenames at the stepped rate with extra samples at pose keys. Camera and spatial interpolation run at composition fps. Compare random seeks to linear playback, especially at keyframe boundaries and around each prop contact. Capture acceptance requires actual alpha, audio playback, prop and foot registration checks.

## Isolated playroom diagnostic on macOS

Use the combined staging directory from production/master-qa’s QA runner. Its remotion-studio folder includes locked dependencies and sits alongside the matching rigs. With Rive 1.14.1, Metal access, macOS Alex and Samantha voices, and Rhubarb Lip Sync 1.14.0 on PATH, run the following from that folder.

```sh
bash scripts/bench.sh
```

The script regenerates the two WAVs and src/bench.json cue tracks, checks cue continuity, closed rests and the 96 sampled speaker bindings, and renders a four-second playroom test. The clips and props are diagnostic fixtures. Pip lifts the triangle from two stacked wooden cubes and returns it to the stack. Milo tilts the feather off its own cube as he crouches. The foreground pass keeps both grips and their props above the support surfaces. Keep the generated cues paired with their audio.

Review bench.mp4 with sound and out/contacts.png for the four handoffs. The first row shows Pip at frames 27–28 and 89–90. The second shows Milo at 29–30 and 87–88. The check allows four pixels of drift on the exposed right and bottom edges. out/seek-results.json records SHA-256 hashes of decoded RGBA for all 120 sequential frames after independent out-of-order still renders match. Compare within a run, as voices and browser rasterization can differ between hosts.

Native screenshots have an opaque clear color on this host. The capture helper replays the batch twice with temporary black and white shapes behind GroundShadow and recovers straight alpha from the channel differences. Keep the two passes deterministic. A mismatch stops export. The original RML stays untouched.

## Frame manifest (performance engine)

Capture and compositing share one frame manifest per scene, planned by ../performance-engine. It decides which native sample each display frame shows, the data each sample sets, the capture passes and their order, and the exact command bytes. `npm run capture:ep01` writes public/captures/<scene>/manifest.json, <actor>/<ms>.png and one results/<actor>.<n>.json per pass. RivePuppet and PropTransfer load these through CaptureManifest, and refuse a stale scene digest or results that fail validation. Scenes without performance fields take the legacy route, which matches the accepted pipeline fb18c1a byte for byte (`npm run test:rig` checks it against that commit). Capture runs in production mode by default, which accepts verified rig controls only. `--mode=probe` admits wired controls for native experiments.
