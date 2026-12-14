# Character capture and compositing

Run npm install in remotion-studio with both matching rig revisions checked out next to it under ../rive-projects. Run npm run test:rig, then npm run capture:ep01 on a Rive 1.14.1 host with graphics access. npm run render:ep01 captures automatically. Refresh captures before using npm run studio whenever the scene or rigs change. Keep .rig/ and public/captures/ local. No .riv or login required.

The existing starter JSON needs adaptation before production. Each character track starts at 0 seconds with strictly increasing keys. Set viewAngle to three_quarter. Omit gaze and independent handPose. Use the action for a gesture. Use identical y coordinates for the same floor plane. World x is the artboard center and y is the planted foot. Set dialogue audioFile relative to public and inline each matching transcript as rhubarb, with mouthCues in clip-local seconds. Audio is trimmed to the line window. Missing files, unsupported poses and opaque frames stop the export.

## ViewModel contract

Actions in index order, beginning at zero, driven by locomotionState

- KoalaRigVM — idle_stand, walk_calm, reach_grab, wave, hold_feather, release_feather, point, crouch, hug
- DuckRigVM — idle_stand, walk_calm, hop, grab_block, flutter, release_block, dabble, wave, point, giggle
- emotionState for both — happy, giggle, worried, sleepy, blink
- outfitId for Milo — default, raincoat, pajamas
- outfitId for Pip — default, bandana, satchel

Milo uses mouthPhoneme with neutral 0 and optional yawn=true for 6. Pip uses beakPhoneme with neutral 1. See src/lib/rhubarb.ts for the cue table. The rig supplies the background transparency. Keep the floor shadow within the transparent artboard.

Set heldBy to koala on the world feather and duck on the world block. Keep each world sprite aligned to the grip at both contact and release. Do not bake a second moving copy into the shot. The compositor hides the world sprite during ownership using the sampled animation clock. Contact targets are Milo 28/60s and Pip 10/24s. Release targets are Milo 24/60s and Pip 14/24s. Confirm those frames visually against actual transition timing. Stay in the pickup or hold action until release.

Character captures use absolute millisecond filenames at the stepped rate with extra samples at pose keys. Camera and spatial interpolation run at composition fps. Compare random seeks to linear playback, especially at keyframe boundaries and around each prop contact. Capture acceptance requires actual alpha, audio playback, prop and foot registration checks.
