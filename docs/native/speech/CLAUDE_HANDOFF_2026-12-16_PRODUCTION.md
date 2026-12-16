# Claude handoff · Dippa production speech · 16 December 2026

Todd approved the [Samantha exact-rest render](native-dippa-range-say-rest-winner.mp4). Astra merged [#22](https://github.com/Jad-KMC/cartoon/pull/22) as 49d013a. This supersedes the pending decision in the [earlier handoff](CLAUDE_HANDOFF_2026-12-16.md). The separate [production PR #24](https://github.com/Jad-KMC/cartoon/pull/24) is on `astra/dippa-production-mouth` against main. It still needs integration.

[Production Samantha, 14 seconds](production-dippa-samantha.mp4) · [48 production poses](production-dippa-36.png) · [Episode 1 tracker](../../episodes/ep01_tracker/tracker.json)

## What shipped on this branch

Main contained the starter duck. Commit 13b869d stages only the duck project from production/pip at bacda74. Review the mouth diff from that commit. Other production branches and historical QA pins are unchanged. Preserve the new duck files when integrating later branches. Do not overwrite them with the older c214db2 pin. The project rebuilds from its generator and the checked-in artwork.

The existing BeakSolo now selects one painted drawing at a time through beakPhoneme. Slots 0–6 retain the legacy meshes. Slots 7–43 are jaw 0–36, 44–67 are half-round 0–23 and 68–91 are round 0–23. Rest is 7. The turnaround bill stays at (−35.423, 14.808), scale 0.75819 and rotation zero. Keep 36 px. Never exceed 38 px.

For a new scene, set **scene.dippaSpeech** to **speech-curve-2** and set **script.fps** and **script.steppedCharacterFps** to **30**. Supply normal Rhubarb dialogue. The scene adapter compiles the approved exact-rest timing, including gaps and short vowels, before manifest serialization. A wrong sampling rate fails explicitly. Existing scenes retain their legacy path. The mixer should let speech own the bill and continue using the same manifest for capture and playback.

The production clip uses the production eyes and idle motion. The approved probe adds animated gaze, blink and planar tilt on a disposable project. The new PR changes none of those controls or settings. A temporary comparison with the probe's attention layer also showed differences in the full-body render between rig versions. Compare mouth selections and registration here. Full-frame parity with the old probe is not claimed. Test the fixed 3/4 drawing with head motion before enabling talking turns. The existing BillProjection translates and scales the image but does not redraw it from a new angle.

## Evidence

- All 420 Samantha and 432 stand-in picks matched the reviewed exact-rest mappings, including all nine M/B/P closures per track. The Samantha sheet shows the tongue at 36 px, a single seam and clearance above the chin. No timing or amplitude increase.
- Initial unprimed cold captures sometimes differed by up to two RGB levels during startup. A black/white matte comparison also failed once. Six untimed scratch draws on speech batches reproduce the approved warmup. The final 852 frames matched cold replay byte for byte. The full 420-frame Samantha matte pass succeeded without relaxing thresholds. The bright bill stays out of the ownership mask. Speaking pickup, hold and release passed.
- All 197 existing duck QA PNGs matched bacda74 byte for byte. Both project checks, duck generator rebuild, 28 Python speech tests, 89 engine tests, studio rig tests, typecheck and tracker validation passed. The old 12 Hz route remains intact.

## What Claude should do next

Keep the two Mac batches and the 40-second ENG-TEST gate. Two sequencing details matter.

1. [PR #23](https://github.com/Jad-KMC/cartoon/pull/23) at 577d45b supersedes the earlier plan. Todd approved the transfer matrix, Dozlo viewer (−0.35, 0), painted blink preview and mixer release. No repeat approvals. The mixer, timing, seeded variation and personas are in review. Claude can continue PIPE-PROPS while Astra follows [the Dozlo batch](https://github.com/Jad-KMC/cartoon/blob/577d45b/docs/native/ASTRA_HANDOFF_dozlo_attention.md) for native painted blink, turn and speech. Dippa remains (+0.35, 0).
2. For the second batch, stage the candidate rigs with the actual adapters before Todd's review. Check speaking during turns, eye contact, seated drawing and handoff in combination. Keep unsupported controls gated until those checks pass. Retain the head and speech work above. Merge accepted components and render the 40-second test for Todd before full episode animation.

**Merge coordination.** A local merge check of #23 and #24 found conflicts only in tracker.json and generated STATUS.md. #23 branched before #22 merged. Keep #24’s ENG-FACE and ART-EYES rows, #23’s viewer, transfer, mixer, timing, seed and persona rows, and the current Dozlo next step. Preserve both Astra log entries and both Claude entries. Regenerate STATUS.md with the tracker command below. Do not select one entire tracker over the other.

ENG-FACE and ART-EYES stay partial. Refresh the Claude dashboard from tracker.json after merge. Claude artifact tools were unavailable here.

## Reproduce

Use a fresh build/mouth directory, Rive 1.14.1, Python with Pillow and NumPy, and the native bench from the prior handoff. Reuse the same Samantha WAV or regenerate it with the earlier say command. The test uses the committed cue JSON so changes to OS voices cannot silently move the reference cues. Fetch the production branches for the legacy oracle and comparison.

```sh
set -e
python3 tools/speech/build_production_bill.py
python3 rive-projects/duck/build_duck_v3_rml.py
python3 rive-projects/duck/check_pip.py
rive rive-projects/koala --verify
rive rive-projects/duck --verify
python3 -m unittest discover -s tools/speech -p 'test_*.py'
(cd performance-engine && npm ci && npm test)
(cd remotion-studio && npm ci && npm run test:rig && npm run typecheck)
node remotion-studio/scripts/dippa-speech.test.cjs build/mouth
for voice in dippa-range dippa-range-say; do
 for pass in warm coldwarm; do
  dir=build/mouth/$voice/$pass
  mkdir -p "$dir"
  cp -R rive-projects/duck/{scene.rml,rive.yaml,assets} "$dir/"
  (cd "$dir" && rive . --commands=../commands.txt >capture.log 2>&1) &
 done
done
wait
for dir in build/mouth/dippa-range*/warm; do
 (cd "$dir"; for frame in [0-9]*.png; do cmp "$frame" "../coldwarm/$frame"; done; echo "$dir identical")
done
python3 tools/native/check_production_speech.py
mkdir -p build/mouth/matte-warm
node -e "require('./remotion-studio/scripts/matte.cjs').capture('rive-projects/duck','build/mouth/matte-warm',require('fs').readFileSync('build/mouth/dippa-range-say/manifest-commands.txt','utf8'))"
mkdir -p build/mouth/{before,finalQA}
git archive bacda74 rive-projects/duck | tar -xf - --strip-components 2 -C build/mouth/before
cp -R rive-projects/duck/. build/mouth/finalQA/
for d in before finalQA; do (cd build/mouth/$d && python3 check_pip.py --render); done
for f in build/mouth/before/pip-qa-*/*.png; do cmp "$f" build/mouth/finalQA/pip-qa-*/"$(basename "$f")"; done
python3 scripts/ep01_tracker.py status
```
