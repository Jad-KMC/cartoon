# Cartoon Generator · Resume Astra section 5C

**For the next ChatGPT / Codex instance · snapshot 17 Dec 2026 UTC.** Todd paused to conserve weekly usage. This file is a portable briefing. No part C code, measurements or automation was started. Section 4 was already integrated by commit 88f4d7c before this briefing was published. Wait for Todd to request resumption. Use a Mac session with repository access and native Rive for execution. A web-only chat can review the linked files and plan, but cannot certify native Metal renders.

## Paste into the next chat

> Read this attached handoff and the Cartoon project instructions. Resume Astra section 5C only. Confirm current main and PR #38 first. Section 4 merged in #36. Preserve the A/B work, reconcile it with main and do the seated pencil grip, measured stroke, review media, regression, tracker and PR. Use DeepSeek Flash for bounded grunt work with at least one self-review and refinement before returning it. Codex coordinates, owns the rigs and independently verifies. Conserve usage, stay within the named files, use only section 5 IDs and never generate art. Before declaring missing art check the existing .cjs helpers and registered assets. If blocked, stop with missing-art.md and a screenshot. Do not merge PRs.

## Where the work lives

- [Jad-KMC/cartoon](https://github.com/Jad-KMC/cartoon) is the code source. Use the GitHub connector for current files and PRs. Start locally by reading /Users/todd/Documents/cartoon/AGENTS.md. The original project instructions are also in /Users/todd/Documents/chatgpt/AGENTS.md. For this task use the [Astra README](https://github.com/Jad-KMC/cartoon/blob/main/docs/handoffs/astra/README.md), then only [section 5](https://github.com/Jad-KMC/cartoon/blob/main/docs/handoffs/astra/5-sit-lean-draw.md) among section briefs. Do not search the repository or read unrelated handoffs. Use the specific supporting files below. The general AGENTS prerequisites for rig/script edits are docs/CHARACTER_BIBLE.md, docs/PROJECT_HANDOFF_AND_EPISODE_PLAN.md and docs/rive_2d_puppet_rigging_guide.md. Honor Todd's narrower reading instructions where they conflict.
- [PR #37](https://github.com/Jad-KMC/cartoon/pull/37) supplied the grip bank. [PR #36](https://github.com/Jad-KMC/cartoon/pull/36) merged production reach, grips and sockets. Its earlier missing-keys title is obsolete. Read the [merged grip handoff](https://github.com/Jad-KMC/cartoon/blob/main/docs/native/grips/CLAUDE_HANDOFF.md), [controls](https://github.com/Jad-KMC/cartoon/blob/main/docs/native/grips/controls.json) and report.json in that folder. Merged does not imply Todd approved the visuals.
- [PR #38](https://github.com/Jad-KMC/cartoon/pull/38) was **open** at handoff. Original A/B commit aa25104 preceded #36. Branch astra/seated subsequently merged main ac3b4d0 at 88f4d7c, regenerated both rigs and merged the tracker. Do not repeat that merge. Verify the integrated branch before work. [A/B review folder at that commit](https://github.com/Jad-KMC/cartoon/tree/aa25104/docs/native/seated) contains dozlo-sit.mp4, lean.mp4, sheet.png, controls.json and CLAUDE_HANDOFF.md. These are on the PR branch. This briefing is published on astra/seated and copied to the Drive handoffs folder.
- Original checkout /Users/todd/Documents/cartoon had unrelated local edits on production/master-qa. Do not switch, clean, stash or overwrite them. The existing isolated Git checkout for this task is **/Users/todd/.codex/worktrees/astra-seated/cartoon**. Use that repository root for local edits, scratch under build/seated/ and OpenCode. Do not work in the section 4 checkout. Preserve this handoff when reconciling branches.
- Google Drive connector, via [Koala & Duck Studio](https://drive.google.com/drive/folders/1abaAoaSop_6YxqOpigs8q1xMmNxqJZPR). [Final character artifacts](https://drive.google.com/drive/folders/1XlgMQfyO420zOILK8Ln57Tjkbo8QmLj8) for production art, [QA verification](https://drive.google.com/drive/folders/1OWVlH-nxuLRdc2siyO4HGnocnNK9Bunk) for evidence, [handoff and episode plans](https://drive.google.com/drive/folders/1kyMmLm8RXmj6m-g_Wq7DE-JJTkK8HoAd) for PROJECT_HANDOFF_AND_EPISODE_PLAN.md first when doing production planning. These are project-provided folder links, not a fresh Drive inventory. Prefer the pinned GitHub PR evidence for the current section. No Drive upload required.

## Reconcile before rendering

Run from the linked checkout after checking GitHub for changes.

```sh
cd /Users/todd/.codex/worktrees/astra-seated/cartoon
git status -sb
git worktree list
git diff --stat
git diff --cached --stat
git fetch origin main astra/seated
git log -1 --oneline origin/main
git log -1 --oneline origin/astra/seated
git diff --stat origin/main...HEAD
```

If the branch was deleted, fetch main alone and inspect the merge on GitHub. Check git merge-base --is-ancestor origin/main HEAD first. If successful, skip reconciliation. If main advanced again, follow the README merge order and rerun regression. Preserve local and remote work first. Resolve generators and template together, preserve section 4 changes and regenerate scene.rml files from source. Never pick one entire generated rig over the other. Keep both tracker logs and let Claude resolve tracker conflicts as directed. Coordinate any history rewrite with Todd, never blind force-push. Keep A/B review distinct from C. If #38 already merged, start the follow-up from current main with the seated changes included. If still open, prepare a separate stacked follow-up based on reconciled A/B or wait for its merge before targeting main. Do not duplicate #38 or merge it yourself. Check the live branch state before choosing the PR base.

## Roles and boundaries

Astra/Codex owns RML, rig generators, native captures and review. DeepSeek Flash handles bounded scripts, QA or tracker work. Snapshot git status --short, git diff and git diff --cached before and after each run, inspect new files separately, and rerun the checks yourself. Example from the checkout root, adapted to the task:

```sh
opencode run --model deepseek/deepseek-flash --auto "Implement only the section 5C review harness in tools/native/seated_stroke.cjs. Read only docs/native/grips/CLAUDE_HANDOFF.md, docs/native/grips/controls.json, docs/native/seated/controls.json, remotion-studio/scripts/grip-review.cjs and remotion-studio/scripts/socket-probe.cjs. Reuse the measured socket and exact replay order. Self-review, refine the implementation at least once, run node --check and report the refinement. No other edits, delegation, staging, commits, pushes, deletion, uploads or messages."
```

Check that proposed file first. Never send secrets. If the worker is unavailable disclose it. Previously DeepSeek created and refined tools/native/seated_regression.cjs. Codex corrected qa/ paths and timing, reviewed and ran it. No need to redo A/B. Claude owns performance-engine/, Remotion bind(), capture wiring, compositor, contract promotion and dashboard. Leave performance-engine/, remotion-studio/src/, capture.cjs, face/head controls, bill, section 4 reach/grip/socket implementation and contract untouched. No new socket. Do not mark controls verified. No Dippa seated pose. Preserve all legacy defaults and actions. Dippa speech is 36 px with resting bill 7 and a hard jaw ceiling of 38 px.

## What exists and what to build

Dozlo = koala (legacy Milo). Dippa = duck (legacy Pip). Wattle Creek, Episode 1 “Where’s Yellow?”. ENG-TEST is the 40-second quality gate before episode animation. Its opening 0–15 s needs seated Dozlo at a low table drawing and tracking the pencil tip. See docs/performance_engine/FINAL_PLAN.md section 7 and only ENG-TEST notes in docs/episodes/ep01_tracker/tracker.json as needed. Todd owns the gate.

- Dozlo source in rive-projects/koala/production.rml.in and build_koala.py. Dippa in rive-projects/duck/build_duck_v3_rml.py. Generated scene.rml files are tracked. Section 5 reserved view-model 0:70–0:79 and object 0:65000–0:69999 only. Section 4 owns 0:60–0:69 and 0:60000–0:64999. Check existing allocations before adding anything. Use independent layers.
- bodyLean 0:70 on both, normalized −1..1. Positive is forward, clockwise +0.12 rad Dozlo and −0.12 Dippa unmirrored. Dozlo breath 0:71 is 0..1 for up to 3 px additional rise. posture 0:72 is discrete. With locomotionState=0, select 0 standing, 1 sit_down for 600 ms, 2 seated_idle with automatic three-second breathing loop, 3 stand_up for 600 ms, then 0. Advance explicitly between states. Use breath=0 for the built-in loop. The approved turn convention closes both lidR and lidL at 20 for three frames at 24 fps, changing headYaw on the middle frame. Dozlo viewer gaze (−0.35,0), Dippa (+0.35,0). Gaze positive right/down. Keep head controls intact.
- The cardigan hem mask covers the standing belly at contact. Existing pelvis_sit.png supplies both legs and feet. Review the drawing switch, sweater seam and far wrist. Other outfits were not visually approved seated. Posture keys Y on both hand targets. Check reach precedence after reconciliation, particularly that the actual wrist moves during seated reach and returns without snapping. Adjust section 5 only.
- Part C uses the right rig-side gripR selector and reachRX, reachRY, reachRWeight. Test the nine existing drawings first. Choose the best pencil grip, document the key. A new key requires coordination with section 4 and existing approved art. No generated art. Drive a short seated stroke with a plain grey 60 × 10 px bar labeled “placeholder”, overlaid measured socket and flat seat line. Claude supplies PR-PENCIL, computes the tip from its geometry and owns BG-INT table/cushion. The bar is a separate review overlay. Test stationary contact and the full stroke, not just target coordinates.

## Character art inventory

[reference-sheets/](https://github.com/Jad-KMC/cartoon/tree/main/reference-sheets) filenames observed on the A/B checkout, all .jpg:

- Dozlo — koala_rig_body_limbs_34 (seated pelvis top right), koala_face_hands_sheet, koala_side_profile_rig, koala_turnaround_master, koala_34_perspective_fix.
- Dippa — duck_rig_body_limbs_34, duck_face_wings_sheet, duck_side_profile_rig, duck_turnaround_master, duck_bandana_satchel_torso, duck_wing_hands_overalls.
- Pair — concept_koala_duckling. No pencil sheet or seated Dippa in this inventory.
- Under rive-projects/koala/assets/ use pelvis_sit.png (326 × 236), torso_stand.png, hand_grip.png and hand_grip_thumb_front.png. Both actors have assets/grip_keys/ with nine body and nine front layers each. Inspect actual filenames and native output before declaring missing art. Check docs/native/grips/sockets.png, reach.mp4, dozlo-left-wrist.png and report.json.
- First check the named .cjs helpers below, studio grip files and the relevant local asset directories. tools/native/dozlo_split.cjs separates head layers, not pencil art. tools/native/dozlo_drawn_defaults.cjs and matte.cjs are capture helpers. Do not search the whole repo. If no existing drawing or helper works, stop at the cleanest range, save the screenshot and docs/native/seated/missing-art.md naming the exact missing view, grip, occlusion and keys tried. Return to Todd. No image generation, paid or free.

## Measured socket workflow from merged #36

The probe is **remotion-studio/scripts/socket-probe.cjs**. Use grip-review.cjs in the same folder as the working example. Read the current section 4 handoff before implementing.

1. reachRX/RY/Weight are IDs 60–62, left 63–65. Reach targets are unmirrored 720 artboard px, +right/down, weights 0..1. gripR=66 and gripL=67 accept −1 legacy or 0..8 selected. hideNativeProps=68 set to 1 for external props. Keep socketPass=69 out of beauty commands.
2. For reach start with advance 0ms. Advance to sample time. Set both reach weights to 1e-30, advance 0ms, write the complete sample including exact weights, then advance 0ms before capture. Match initialization, input order and timing in every pass. Use serialize from grip-review.cjs. Do not add extra data commands or modify legacy regression streams.
3. Call measure(manifest, pass, workDir) with a clean directory per pass. Use the returned sample callback with passRecord and final argument {calibration: calibration(pass.actor)} per merged instructions. Recalibrate after RML changes. The revision is SHA-256 of scene.rml. Probe sets socketPass on disposable copies. Report gripR {x,y,rotation} in unmirrored 720 px, clockwise radians from +x. Apply actor transform once. Never substitute the reach target for measured grip position.
4. Composite body, then bar, then matching grip_keys/{actor}_front{key}.png. Dozlo image center relative to socket (−9,6), scale (0.44,0.44), rotate by measured angle. Reflect local Y only for L. The front mask applies only to selected keys. Preserve measured samples and review evidence with the RML revision.

## Mac commands and checks

Rive CLI 1.14.1 with Metal, Node with pngjs and studio dependencies, Python with Pillow. The following local paths worked for A/B. Test existence first. Prefer installed studio dependencies when available. The Remotion ffmpeg build accepted PNG image2pipe, not rawvideo.

```sh
export NODE_PATH="$PWD/remotion-studio/node_modules:/Users/todd/Documents/cartoon/build/production-qa-YPqQDTlf/remotion-studio/node_modules"
export COMPOSITOR="/Users/todd/Documents/cartoon/build/production-qa-YPqQDTlf/remotion-studio/node_modules/@remotion/compositor-darwin-arm64"
export PATH="$COMPOSITOR:$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin:$PATH"
export DYLD_LIBRARY_PATH="$COMPOSITOR"
command -v rive opencode node python3 ffmpeg ffprobe
node -p "require.resolve('pngjs')"
python3 -c 'import PIL'
python3 rive-projects/koala/build_koala.py
python3 rive-projects/duck/build_duck_v3_rml.py
rive rive-projects/koala --verify
rive rive-projects/duck --verify
node --test remotion-studio/scripts/socket-probe.test.cjs
python3 tools/native/grip_checks.py
node remotion-studio/scripts/grip-regression.cjs
node remotion-studio/scripts/grip-review.cjs
node remotion-studio/scripts/grip-cuff.cjs
node tools/native/seated_regression.cjs
```

Run sequentially from the integrated branch, checking each exit code. Inspect output destinations first, especially section 4 scripts that may regenerate tracked evidence. Use an isolated copy for those checks and keep unrelated outputs out of commits. Both verify commands must return zero errors and warnings. A raw probe runs from the rig directory with rive . --commands=path/to/commands.txt. Commands are one per line, e.g. data posture=2, advance 0ms, advance 250ms, screenshot seated.png. Use disposable capture directories with scene.rml, assets and rive.yaml. Metal's raw background is charcoal. Default image comparison requires the two-matte helper.

- A/B regression uses git show fb18c1afd1ba0edc2f3f03b07a747f8700f13a83:remotion-studio/scripts/matte.cjs and docs/production-qa/sha256.txt. Guide via git show origin/production/pip:docs/production-qa/dippa.md paragraph “For default regression”. Replay milo_qa.txt and pip_qa.txt per check_milo.py and check_pip.py. Normalize qa/ basenames and use ceil(frame × 1000 / 24) for Dippa discrete keys. The seated regression script handles this. Never change accepted hashes. Check the merged grip regression for any integration-specific handling.
- Previous A/B results only, before #36 integration: 127 Dozlo + 197 Dippa exact PNG matches, both verify clean. Two independent cold runs matched all 492 PNG pairs (204 sit, 96 each for standing Dozlo, seated Dozlo and standing Dippa). Contact silhouette bounds at luminance >100 in x 245–519, y 610–654 stayed fixed for 144 idle and 96 seated lean frames. Recheck idle and stroke within 1 px, compare cold PNGs, inspect full motion and contact crops. Check MP4 duration and frame count via ffprobe.
- Local untracked scratch in build/seated/ includes render.py, check.py, package.py and probe.txt for A/B. Read before reuse. **Never rerun edit.py**, an early one-off patch. render.py symlinks rig inputs and package.py overwrites review outputs. Use fresh C destinations. Prior A/B review started with 250 ms then 0 ms, used differences of rounded 24 fps frame times, posture changes at 12/27/171/186 and yaw cuts at 65/125. Use section 4's reach-specific serialization for C. Preserve the full six-second seated idle and insert the stroke before standing back up.

## Closing list and handoff

1. Verify both rigs and compare all accepted defaults/actions sequentially. Check cold replay identity, planted feet and seat, visible hand contact and measured socket overlay. Distinguish prior A/B evidence from current runs.
2. Under docs/native/seated/ update dozlo-sit.mp4 (stand → sit → six seconds idle → measured stroke → stand), sheet.png and CLAUDE_HANDOFF.md. Keep lean.mp4. Include measured data and controls.json with rig, name, propertyId, type, neutral, range, units, sign and notes for new controls. Document selected key and existing channels without inventing new IDs. Include missing-art.md only if blocked.
3. Tell Todd exactly what to review and Claude what to wire, including socket units, calibration, chosen key and open limitations. No self-promotion to verified. Preserve section 4's outputs. No episode production until Todd passes ENG-TEST.
4. Follow docs/episodes/ep01_tracker/HANDOFF.md “When you stop”. P1-SIT and P1-SEATED were partial because Dippa is excluded, P1-LEAN built, P1-TWOHAND note only, P2-D-DRAW blocked awaiting #36. Update the grip portion only, retain unrelated status and logs. Record status, where, next, notes, updated and owner, append one dated log entry with who/did/next. Run python3 scripts/ep01_tracker.py status and commit tracker.json and STATUS.md together. A/B validated 115 items and 13 scenes. If dashboard tools remain unavailable ask Claude in the handoff to refresh from tracker.json.
5. Review git status --short, git diff, git diff --cached and new files. Stage only reviewed in-scope files. Run git diff --cached --check. Follow Todd's push authorization and open the requested PR to main when ready. Link PR, clips, sheet, checks and unresolved issues. No automatic merge. Stop at missing art as instructed. Keep the next handoff short and point to pinned evidence.
