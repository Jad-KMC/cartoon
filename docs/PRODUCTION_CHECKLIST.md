# Wattle Creek production checklist

Goal — production-ready Milo and Pip rigs and a reproducible 12-second woodland test for Finding Red, Blue, and Yellow in the Woods.

## Assignments

| Owner | Assigned branch | Status |
| --- | --- | --- |
| Pipeline | `production/pipeline` | Accepted, 120/120 rendered seeks matched |
| Milo | `production/milo` | Accepted, 127/127 reviewed |
| Pip | `production/pip` | Accepted, 197/197 reviewed |
| Episode 1 | Unassigned | Prerequisites passed, production not started |

The master thread records evidence and releases Episode 1 only when all three acceptance boxes are checked. A branch or passing compilation alone does not release the scene.

## Baseline

- [x] Both source scenes verified with Rive 1.14.1, zero errors or warnings, empty inspection problem lists.
- [x] Reviewed 308 baseline captures. Repeat after changes before signing off.

## Pipeline

[fb18c1a](https://github.com/Jad-KMC/cartoon/commit/fb18c1afd1ba0edc2f3f03b07a747f8700f13a83) · December 14, 2026. The pipeline converts character actions, dialogue recordings, cues and prop positions into a video with synchronized sound and captions. Native Rive captures the approved rigs at 12 Hz. Remotion composites them at 30 fps with smooth spatial movement, so editors can seek to any frame and reproduce the same shot.

[Playroom diagnostic with audio](production-qa/playroom.mp4) · [Selected frames](production-qa/play.png) · [Reproduction instructions](https://github.com/Jad-KMC/cartoon/blob/fb18c1afd1ba0edc2f3f03b07a747f8700f13a83/remotion-studio/PIPELINE.md)

| Acceptance check | Evidence |
| --- | --- |
| Native rendering | Locked install, rig tests and full TypeScript check passed. Rive 1.14.1 on Metal cleared to opaque gray. Black and white replays recovered transparent 720 × 720 frames for both characters. The 324 fresh PNGs have updated checksums for the revised rigs. Both stand at y=580 in the 1280 × 720 playroom. |
| [Prop transfers](production-qa/contacts.png) | Pip’s triangle switches at frames 27–28 and 89–90. Milo’s feather switches at 29–30 and 87–88. The exposed right and bottom edges moved by at most one pixel. The paw and wing cover the world sprites. Both props remained visible through all 120 encoded frames. |
| [Rendered seeks](production-qa/seek-results.json) | All 120 decoded RGBA hashes from sequential Remotion renders matched independent still renders in shuffled order. Comparison precedes lossy MP4 encoding. |
| [Generated speech cues](https://github.com/Jad-KMC/cartoon/blob/fb18c1afd1ba0edc2f3f03b07a747f8700f13a83/remotion-studio/src/bench.json) | Rhubarb 1.14.0 generated six cues for Milo and nine for Pip from two synthesized WAVs. All 96 sampled mouth and beak bindings passed. Checked [mouth shapes and closed rests](production-qa/mouth.png) and heard both lines with silence between them. |

The earlier timing formula left an empty wing during speech. The compositor now reads actual prop visibility from a separate Rive pass and restores the foreground limb over each free sprite. The [before and after comparison](production-qa/playroom-before-after.png) shows the original poses on the left and the revisions on the right. Pip lifts the triangle from a two-cube tower and returns it flat. Milo tilts a feather off its own cube. The foreground pass keeps the held props in front of the supports. Decoded audio matched the previous render byte for byte. Rerun capture and review when changing the shot, audio or rigs.

- [x] Bind per-character ViewModel names and indices. Reject unsupported values. Document the contract.
- [x] Render transparent characters on a shared ground line. Fail clearly on missing assets. Ensure deterministic seeks and frame boundaries at 12 Hz in 30 fps.
- [x] Map Rhubarb per speaker, including closed rest. Test audio, cues and prop handoffs.
- [x] Pipeline accepted with revision and test evidence.

## Milo

[0795ce1](https://github.com/Jad-KMC/cartoon/commit/0795ce1ad829ec120603ed6c20d71fb21eac468b) · [127 captures](production-qa/koala.png) · [Foot detail](production-qa/feet.png). Static checks, verify and inspect clean. Milo shifts his hips back as his torso leans forward. His ankle targets stay 84 artboard pixels apart through idle, pickup, hold, release and crouch. Feather appears at grab frame 28, persists through 180 and hold, and clears at release frame 24. No visible feather in the 50 ms walk cut. The original 333 ms point showed a relaxed paw. The diagnostic now waits 334 ms for [frame 20 in all three outfits](production-qa/points.png). Reviewed cuffs, legs, boots, gestures, blink, yawn and the 24 face combinations.

- [x] Fix grip occlusion, persistent feather pickup, hold and release. Remove ghosting at 50 ms.
- [x] Check cuffs, bent elbows, knees, boots and hand orientation in all outfits.
- [x] Verify pointing, wave, slow blink, yawn, independent crouch and hug, all 24 facial combinations.
- [x] Milo accepted with revision, clean verify and inspect, and updated renders.

## Pip

[c214db2](https://github.com/Jad-KMC/cartoon/commit/c214db2524b245544069ba2f28b8a00a31d4e6c1) · [197 captures](production-qa/duck.png). Generator reproduced the scene byte for byte. Static checks, verify and inspect clean. One gripping wing covers the triangle at contact, with a sustained hold through frame 96. The [grip detail](production-qa/detail.png) shows the triangle clearing between release samples 13 and 14. A four-frame contact hold keeps the base level across the transfer. All seven bill meshes project left while the speech indices and cue timing remain unchanged. Flutter stayed planted across all three configurations. Reviewed hop, waddle, dabble, gestures, blink, giggle, accessories and 28 facial combinations.

- [x] Fix double wing, empty reach, contact, hold and release. Keep flutter grounded.
- [x] Check waddle, hop, treasure grab, dabble, giggle, blink, wing gestures and all 28 facial combinations.
- [x] Verify satchel and bandana layering and foot contact across configurations.
- [x] Pip accepted with revision, clean verify and inspect, and updated renders.

## Episode 1 — prerequisites passed, production not started

- [x] Confirm compatible revisions and evidence for all prerequisites before starting any scene work.
- [ ] Integrate the woodland test with real rigs, audio and cues. Compare Pip at 0.80 and 0.88 scale. Check feet, gaze, one visible feather and color clarity.
- [ ] Review frames 0, 95–97, 104–106, 239–241, 269–271 and 359 plus full playback. Deliver preview and reproducible render instructions.

## Reproduce the capture review

The [324 PNG checksums](production-qa/sha256.txt) identify the reviewed files by basename. The new capture sets supersede the 308 baseline images. Contact sheets follow command order, left to right.

From a full clone with Rive 1.14.1, graphics access, Python 3, Node and npm, run the following on production/master-qa.

```bash
git fetch origin production/milo production/pip production/pipeline
bash scripts/production-qa.sh
```

The [QA runner](../scripts/production-qa.sh) stages the three pinned revisions in a fresh temporary folder and leaves the checkout unchanged. It runs the rig checks, installs the locked packages in that folder, checks the pipeline and validates 324 captures. Successful image validation produces `review.html` next to the log and revision list. Save any review evidence before temporary files expire. It never launches Episode 1.

For the separate pipeline acceptance test, run `bash scripts/bench.sh` inside the staged remotion-studio directory with Rhubarb on PATH and the macOS voices installed. Repeat affected checks when any revision changes.

## Sign-off

Each owner reports evidence to the master thread. Record commit, tests, evidence and unresolved blockers. Pending visual QA or blocked work does not count as acceptance. Preserve existing RML IDs and character identities.
