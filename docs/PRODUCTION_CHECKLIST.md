# Wattle Creek production checklist

Goal — production-ready Milo and Pip rigs and a reproducible 12-second woodland test for Finding Red, Blue, and Yellow in the Woods.

## Assignments

| Owner | Assigned branch | Status |
| --- | --- | --- |
| Pipeline | `production/pipeline` | Playroom rendered, registration review open |
| Milo | `production/milo` | Accepted, 127/127 reviewed |
| Pip | `production/pip` | Accepted, 197/197 reviewed |
| Episode 1 | Unassigned until release | Blocked |

The master thread records evidence and releases Episode 1 only when all three acceptance boxes are checked. A branch or passing compilation alone does not release the scene.

## Baseline

- [x] Both source scenes verified with Rive 1.14.1, zero errors or warnings, empty inspection problem lists.
- [x] Reviewed 308 baseline captures. Repeat after changes before signing off.

## Pipeline

[589d4f2](https://github.com/Jad-KMC/cartoon/commit/589d4f2c1787df968dfff3746e75bb7baefce310) · December 14, 2026. Locked npm install (249 packages), rig tests and full TypeScript check passed. Native Rive 1.14.1 ran with graphics access on a Metal-capable Mac. Direct screenshots cleared to opaque #1d1d1d. The pipeline now replays identical commands over black and white in temporary rig copies. All 324 reconstructed 720 × 720 RGBA frames passed the existing content and corner checks.

[Playroom diagnostic](production-qa/playroom.mp4) · [Selected frames](production-qa/play.png) · [Grip transitions](production-qa/detail.png). Both characters share y=580 in a four-second, 120-frame Remotion render. Two synthesized clips play in separate windows with rest between them. The cues are hand-timed fixtures. The test uses suspended props at grip height. Pip still holds the block 583 ms after release starts. Rounding ownership to match Rive fixed a duplicate at frames 93–94. Frame 95 restores the world sprite. Regression coverage includes that boundary and 720 reverse lookups.

Open work includes matching the world triangle’s rotation and occlusion to the wing at transfer, checking rendered random seeks against linear playback, and confirming speech with generated Rhubarb cues. Reproduce the standalone sample using PIPELINE.md on the pinned pipeline branch.

- [x] Bind per-character ViewModel names and indices. Reject unsupported values. Document the contract.
- [ ] Render transparent characters on a shared ground line. Fail clearly on missing assets. Ensure deterministic seeks and frame boundaries at 12 Hz in 30 fps.
- [ ] Map Rhubarb per speaker, including closed rest. Test audio, cues and prop handoffs.
- [ ] Pipeline accepted with revision and test evidence.

## Milo

[47ae7a9](https://github.com/Jad-KMC/cartoon/commit/47ae7a9fb04d9315667c48a348a25017b60be2b5) · [127 captures](production-qa/koala.png) · [Foot detail](production-qa/feet.png). Static checks, verify and inspect clean. Feather appears at grab frame 28, persists through 180 and hold, and clears at release frame 24. No visible feather in the 50 ms walk cut. The original 333 ms point showed a relaxed paw. The diagnostic now waits 334 ms for [frame 20 in all three outfits](production-qa/points.png). Reviewed cuffs, legs, boots, gestures, blink, yawn and the 24 face combinations.

- [x] Fix grip occlusion, persistent feather pickup, hold and release. Remove ghosting at 50 ms.
- [x] Check cuffs, bent elbows, knees, boots and hand orientation in all outfits.
- [x] Verify pointing, wave, slow blink, yawn, independent crouch and hug, all 24 facial combinations.
- [x] Milo accepted with revision, clean verify and inspect, and updated renders.

## Pip

[1979fd8](https://github.com/Jad-KMC/cartoon/commit/1979fd801b34a42b71f40c02245de1f414b6b5d7) · [197 captures](production-qa/duck.png). Generator reproduced the scene byte for byte. Static checks, verify and inspect clean. One gripping wing covers the triangle at contact, with a sustained hold through frame 96. The release sample at 583 ms retains the triangle and the next sample clears it. Flutter stayed planted across all three configurations. Reviewed hop, waddle, dabble, gestures, blink, giggle, accessories and 28 facial combinations.

- [x] Fix double wing, empty reach, contact, hold and release. Keep flutter grounded.
- [x] Check waddle, hop, treasure grab, dabble, giggle, blink, wing gestures and all 28 facial combinations.
- [x] Verify satchel and bandana layering and foot contact across configurations.
- [x] Pip accepted with revision, clean verify and inspect, and updated renders.

## Episode 1 — blocked until all three acceptances above

- [ ] Confirm compatible revisions and evidence for all prerequisites before starting any scene work.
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

Record the reviewed frame sets and any defects here. Check a separate pipeline sample with real sound, both characters, shared ground and prop transfers before marking the pipeline accepted. Repeat affected checks when any revision changes.

## Sign-off

Each owner reports evidence to the master thread. Record commit, tests, evidence and unresolved blockers. Pending visual QA or blocked work does not count as acceptance. Preserve existing RML IDs and character identities.
