# Wattle Creek production checklist

Goal — production-ready Milo and Pip rigs and a reproducible 12-second woodland test for Finding Red, Blue, and Yellow in the Woods.

## Assignments

| Owner | Assigned branch | Status |
| --- | --- | --- |
| Pipeline | `production/pipeline` | In progress |
| Milo | `production/milo` | In progress |
| Pip | `production/pip` | In progress |
| Episode 1 | Unassigned until release | Blocked |

The master thread records evidence and releases Episode 1 only when all three acceptance boxes are checked. A branch or passing compilation alone does not release the scene.

## Baseline

- [x] Both source scenes verified with Rive 1.14.1, zero errors or warnings, empty inspection problem lists.
- [x] Reviewed 308 baseline captures. Repeat after changes before signing off.

## Pipeline

- [ ] Bind per-character ViewModel names and indices. Reject unsupported values. Document the contract.
- [ ] Render transparent characters on a shared ground line. Fail clearly on missing assets. Ensure deterministic seeks and frame boundaries at 12 Hz in 30 fps.
- [ ] Map Rhubarb per speaker, including closed rest. Test audio, cues and prop handoffs.
- [ ] Pipeline accepted with revision and test evidence.

## Milo

- [ ] Fix grip occlusion, persistent feather pickup, hold and release. Remove ghosting at 50 ms.
- [ ] Check cuffs, bent elbows, knees, boots and hand orientation in all outfits.
- [ ] Verify pointing, wave, slow blink, yawn, independent crouch and hug, all 24 facial combinations.
- [ ] Milo accepted with revision, clean verify and inspect, and updated renders.

## Pip

- [ ] Fix double wing, empty reach, contact, hold and release. Keep flutter grounded.
- [ ] Check waddle, hop, treasure grab, dabble, giggle, blink, wing gestures and all 28 facial combinations.
- [ ] Verify satchel and bandana layering and foot contact across configurations.
- [ ] Pip accepted with revision, clean verify and inspect, and updated renders.

## Episode 1 — blocked until all three acceptances above

- [ ] Confirm compatible revisions and evidence for all prerequisites before starting any scene work.
- [ ] Integrate the woodland test with real rigs, audio and cues. Compare Pip at 0.80 and 0.88 scale. Check feet, gaze, one visible feather and color clarity.
- [ ] Review frames 0, 95–97, 104–106, 239–241, 269–271 and 359 plus full playback. Deliver preview and reproducible render instructions.

## Sign-off

Each owner reports evidence to the master thread. Record commit, tests, evidence and unresolved blockers. Pending visual QA or blocked work does not count as acceptance. Preserve existing RML IDs and character identities.
