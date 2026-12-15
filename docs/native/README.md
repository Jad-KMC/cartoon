# Native review after PR 11

These experiments were recorded against 48e9fcc. Source in tools/native generates isolated RML under build/native from the accepted revisions. No shipped rig, generator, episode scene, capability flag or adapter has changed.

## Painted bill preview, pending Todd's review

The old stretch patch (68eac0f) was rejected. Do not apply it. The two current clips use the original top row of reference-sheets/dippa/speech-v1.png at 7825d0e. Fetch production/pip to make that commit available. Each pose is drawn with a native vector clip and the same uniform scale around a registered bridge. No mesh elongation. The comparison shows the painted bill before the angle adjustment at left and after the 15° counterclockwise rotation at right. The pivot stays at the bridge. The angle sheet shows the original, 10° and 15° proposals from top to bottom.

Four unique drawings cover the speech and resting poses in these clips. Additional grin, worried and blow slots reuse the partial, closed and round poses for this test only. No production head-turn or front/right angle replacement is included. Keep the production rig unchanged pending visual review. The background and handoff are the existing diagnostics.

[Angle comparison](angle-comparison.png) · [Speech preview](duck.mp4) · [Handoff](handoff.mp4) · [All angles](bill-angles.png)

## Results

- Pinned QA and engine candidate QA each matched all 324 archived PNG hashes. The candidate used the accepted rigs and pipeline plus the PR 11 engine at the tracker claim commit, with 54 passing engine tests. The original pinned run used the pre-candidate script at 0afa0a3. The revised runner avoids Bash 4 associative arrays on macOS. Both staging modes were checked. The separate playroom benchmark passed all 120 shuffled RGBA seeks, contact checks and final render using the matching cached Chrome build. See baseline.json. This verifies the legacy pipeline, not the new adapter.
- duck.mp4 and koala.mp4 are four-second native samples at 12 Hz with scratch audio at 1 s. The sheets select indices 0, 8, 11, 18, 26, 28, 31, 45. Both 48-frame cold replays matched exactly. HeadAim is a Node at local (0,0) inside HeadBone. Redirecting the existing head constraints to it at zero tilt matched 24 control frames per actor. A child Bone does not accept x/y in this CLI.
- Replay data writes and zero-time advances consistently. A control stream with one fewer data write produced different pixels. Substituting an unchanged outfit write for the new neutral input removed the difference. This is an observation on Rive 1.14.1 Metal, not a guarantee about other runtimes. Keep legacy streams byte-identical and hash actual commands. Do not compare different schedules as if they were identical.
- Dippa uses the kit’s vector openings, per-eye pupil travel, shifts, pupil-centered width changes, bill offset and independent tilt. Full closure uses clipped original blink arcs and retains brows. Open and worried were exercised, sleepy is wired but untested. Viewer uses (0.35,0), or 3.325 and 8.05 source pixels to the right. Compared against single-image kit stacks rendered via the native reference rig, mean absolute RGB error in [235,420) × [165,280) is 0.14 neutral and 0.59 viewer on a 0–255 scale. Edge differences remain. See attention-checks.json. Review the native look separately from the previously approved preview.
- Dozlo shows tilt, wave, original expression swaps, closed eyes and speech. Independent gaze and viewer pose await Claude’s eye kit. His clip is an interim control.
- reach.json compares moving left and right targets during wave and walk with identically scheduled zero weights. Dippa returns exactly. On Dozlo's wave release the largest discrepancy is one channel level, at most 104 pixels in the checked frames. Walk release matches. This measures a combined intervention, not separate certification of each limb.
- handoff.mp4 is a silent 48-sample native diagnostic assembled with the project’s playroom and blue feather. The close-ups show frames 0, 17, 21, 26, 30, 46. Temporary markers at each rig's grip and local +24 X provide socket position and clockwise radians. Dippa’s near grip follows GrabAssembly, separate from WingTargetR. The probe rotates that grip around the shoulder. The scaled donor drives Dozlo's IK through a fixed two-grip feather offset. One constant correction is fitted across contact and the final pass remeasured. Across samples 21–26 the largest projected mismatch is 1.18 px at 1280×720. Ownership changes at sample 26. See contacts.json. This metric uses markers, not automatic silhouette verification.
- Limitations include fixed grip drawings throughout, a horizontal feather, rigid thumb overlays, one transfer direction and one presentation position. This is a diagnostic Python compositor with Rive black/white captures, not the production Remotion path. The donor is already holding the feather. Next test actual opening and release, moving targets, depth and rotation, two props at three positions, reversed ownership and mirrored staging. No full acting release or Episode 1 approval.

## Reproduce from repository root on a Mac

Requires the three pinned commits locally, Rive 1.14.1 with graphics, Node/npm, Rhubarb, Alex and Samantha voices, Python 3.11 with Pillow and NumPy, and the repository's Remotion FFmpeg binary for Apple Silicon. Use fresh staging folders. Run bash scripts/production-qa.sh and bash scripts/production-qa.sh --candidate. Assign QA and CANDIDATE to their respective printed directories. Run the following after activating the Python environment. The build/native/bench path must be unused before linking.

```sh
set -e
(cd "$QA/remotion-studio" && bash scripts/bench.sh)
mkdir -p build/native
ln -s "$QA/remotion-studio" build/native/bench
python3 tools/native/baseline.py "$QA" "$CANDIDATE"
python3 tools/native/probe.py "$QA"
python3 tools/native/check_attention.py
python3 tools/native/sheet.py
python3 tools/native/retest.py
python3 tools/native/handoff.py
node tools/native/matte.cjs duck-transfer koala-transfer
python3 tools/native/compose.py
```

Do not ship files from build/native. For production, port only reviewed bindings to the canonical rig generators and repeat all validation. The prototype stores lowered pupil and lid controls, not the public semantic API.
