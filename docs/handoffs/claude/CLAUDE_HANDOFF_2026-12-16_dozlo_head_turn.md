# Dozlo’s drawn head turn · 16 December 2026

Todd rejected both previous warp sweeps. This candidate is pending his review. His approvals of the original blink, speech and still sheet stand.

## What to watch

- [Two-view shot](../../native/dozlo-drawn-turn/turn.mp4) runs 8.04 seconds at 24 fps. Dozlo says “Hmm. Slow and see.” facing front, turns right, says “Look, a bee is having breakfast.” and returns to front.
- [Side by side](../../native/dozlo-drawn-turn/comparison.mp4) puts the rejected 6989796 warp on the left and the new rig on the right. Both use the same motion, blinks, cue timing and audio. This comparison covers the requested front-to-right arc. The old left extreme is outside that arc.
- [Still sheet](../../native/dozlo-drawn-turn/views.jpg) shows both drawings with gaze, closed lids and speech. Look at the head against the shoulders and the nose relative to the mouth at 2.83 and 7.33 seconds.

The chin stays over the collar. The earlier stretched jaw is gone in the reviewed frames. A change in the ear silhouette and the nose position remains visible when stepping through the swap. The right drawing has a smaller far ear. The two outlines never need to crossfade. The original right-facing eyes needed different horizontal spacing and pupil registration in the front view.

## Art and rig

The [turnaround](../../../reference-sheets/koala_turnaround_master.jpg) and [face sheet](../../../reference-sheets/koala_face_hands_sheet.jpg) already had both views. The production PNG head_blank_34 was the right three-quarter drawing. The missing piece was using head_blank_front for front. No generative art was used or charged. Both originals remain intact. The eight registered slices preserve the source pixels when recombined. Ear and nose cuts include surrounding painted pixels to avoid seams. These pieces move together on matched meshes. They have no newly painted hidden backs.

The PR stages the production Milo scene and QA fixture from 0795ce1 on the evidence branch because main still carries the starter. The candidate replaces the rejected broad deformation with two drawings. Each mesh shifts its central features by at most 18 source pixels, about 15 artboard pixels, tapering to zero at the outer boundary. This is a visual cap, not a measured 3D angle. Both views share the existing eyes, brows, twenty painted steps per eye per open/worried expression, and six mouth sprites plus the timed yawn. Laugh and sleepy retain their existing swaps. The approved clips, Dippa, Remotion and engine contract are untouched.

## Native controls and timing

See [controls.json](../../native/dozlo-drawn-turn/controls.json). Set drawnAttention to 1 throughout a shot. Keep its default 0, yaw +1 and tilt 0 for legacy playback. The legacy path retains the original unsplit art and eyes for byte identity. This candidate supports yaw 0 (front) through 1 (screen right). Do not schedule left turns from this pair. HeadTilt retains its independent small pitch movement.

The PaintedView Solo selects front below 0.5 and right at or above it. Local deformation stops at the switch. Schedule closed lids around each crossing in the shot controller. The rig does not automatically insert a blink on an arbitrary input jump. In this render the swaps occur at frames 68 and 176, within closed holds 67–69 and 174–176. The driver converts gaze through the eye kit envelope, selects one painted step per side and hides white and pupil at full closure. Alex at 165 wpm and Rhubarb use the studio mouth map.

## Checks and remaining work

Both Rive projects reported zero errors and warnings. The two-matte comparison matched all 127 accepted Dozlo defaults. Independent cold processes reproduced 193 of 193 PNGs for each view test. The review script checks both transitions and both source reconstructions. The tracker passed with four items partial. [Commands](../../native/dozlo-drawn-turn/COMMANDS.md) reproduce the evidence.

Todd should review the two swaps and speech before any promotion. Claude can refresh the dashboard from tracker.json. After approval, reconcile the production branch, wire shot timing and projected gaze in the adapter, and check other outfits and expressions in production scenes. No control has been marked verified.
