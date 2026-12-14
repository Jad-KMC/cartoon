# Wattle Creek production checklist

Goal — production-ready Milo and Pip rigs and a reproducible 12-second woodland test for Finding Red, Blue, and Yellow in the Woods.

## Assignments

| Owner | Assigned branch | Status |
| --- | --- | --- |
| Pipeline | `production/pipeline` | Tests passed, playback pending |
| Milo | `production/milo` | Static checks passed, 127 frames pending |
| Pip | `production/pip` | Static checks passed, 197 frames pending |
| Episode 1 | Unassigned until release | Blocked |

The master thread records evidence and releases Episode 1 only when all three acceptance boxes are checked. A branch or passing compilation alone does not release the scene.

## Baseline

- [x] Both source scenes verified with Rive 1.14.1, zero errors or warnings, empty inspection problem lists.
- [x] Reviewed 308 baseline captures. Repeat after changes before signing off.

## Pipeline

[2af958c](https://github.com/Jad-KMC/cartoon/commit/2af958c5903a23b33f82a98a3f252ffbaf4ed601) · Rig TypeScript build and `pipeline.test.cjs` passed. The tests cover 720 reverse frame lookups, both speakers, rest cues, prop timing, invalid assets and synthetic alpha checks. Full Remotion typecheck, actual compositing, sound and playback remain unverified. This session lacks the full npm dependencies and cannot reach the registry.

- [x] Bind per-character ViewModel names and indices. Reject unsupported values. Document the contract.
- [ ] Render transparent characters on a shared ground line. Fail clearly on missing assets. Ensure deterministic seeks and frame boundaries at 12 Hz in 30 fps.
- [ ] Map Rhubarb per speaker, including closed rest. Test audio, cues and prop handoffs.
- [ ] Pipeline accepted with revision and test evidence.

## Milo

[7f0b052](https://github.com/Jad-KMC/cartoon/commit/7f0b052c83129263a1d38c5744ef33032e1f1a96) · `check_milo.py` passed. Rive 1.14.1 verified with zero errors or warnings and an empty inspection problem list. Checked 42 assets, nine action mappings and feather ownership through pickup, hold and release. The feather now sits further under the thumb. Confirm occlusion in motion.

- [ ] Fix grip occlusion, persistent feather pickup, hold and release. Remove ghosting at 50 ms.
- [ ] Check cuffs, bent elbows, knees, boots and hand orientation in all outfits.
- [ ] Verify pointing, wave, slow blink, yawn, independent crouch and hug, all 24 facial combinations.
- [ ] Milo accepted with revision, clean verify and inspect, and updated renders.

## Pip

[1979fd8](https://github.com/Jad-KMC/cartoon/commit/1979fd801b34a42b71f40c02245de1f414b6b5d7) · `check_pip.py` passed. Rive 1.14.1 verified with zero errors or warnings and an empty inspection problem list. The generator reproduced the scene byte for byte. Grip, layer, foot and face checks passed at source level. Verify transitions visually.

- [ ] Fix double wing, empty reach, contact, hold and release. Keep flutter grounded.
- [ ] Check waddle, hop, treasure grab, dabble, giggle, blink, wing gestures and all 28 facial combinations.
- [ ] Verify satchel and bandana layering and foot contact across configurations.
- [ ] Pip accepted with revision, clean verify and inspect, and updated renders.

## Episode 1 — blocked until all three acceptances above

- [ ] Confirm compatible revisions and evidence for all prerequisites before starting any scene work.
- [ ] Integrate the woodland test with real rigs, audio and cues. Compare Pip at 0.80 and 0.88 scale. Check feet, gaze, one visible feather and color clarity.
- [ ] Review frames 0, 95–97, 104–106, 239–241, 269–271 and 359 plus full playback. Deliver preview and reproducible render instructions.

## Reproduce the outstanding checks

Both native capture attempts stopped because Metal was unavailable. The baseline images predate these changes. No new frames were approved.

From a full clone with Rive 1.14.1, graphics access, Python 3, Node and npm, run the following on main.

```bash
git fetch origin production/milo production/pip production/pipeline
bash scripts/production-qa.sh
```

The [QA runner](../scripts/production-qa.sh) stages the three pinned revisions in a fresh temporary folder and leaves the checkout unchanged. It runs the rig checks, installs the locked packages in that folder, checks the pipeline and attempts 324 captures. Successful image validation produces `review.html` next to the log and revision list. Save any review evidence before temporary files expire. The runner has passed syntax checks only. It never launches Episode 1.

Record the reviewed frame sets and any defects here. Check a separate pipeline sample with real sound, both characters, shared ground and prop transfers before marking the pipeline accepted. Repeat affected checks when any revision changes.

## Sign-off

Each owner reports evidence to the master thread. Record commit, tests, evidence and unresolved blockers. Pending visual QA or blocked work does not count as acceptance. Preserve existing RML IDs and character identities.
