# Dozlo motion review · Section 14

[Contact sheet](contact-sheet.jpg) · [Measurements](checks.json) · [Source timing](reference-notes.json) · [Native controls](controls.json)

Todd, please judge the weight at contact, depth of the bend, yawn silhouette and whether the perk reads without a body wiggle. Each clip runs 4.8 seconds. Only Dozlo is under review.

| Move | Plain | Woodland trail |
| --- | --- | --- |
| D-WALK | [Watch](D-WALK-Plain.mp4) | [Watch](D-WALK-Trail.mp4) |
| P1-LEAN | [Watch](P1-LEAN-Plain.mp4) | [Watch](P1-LEAN-Trail.mp4) |
| D-YAWN | [Watch](D-YAWN-Plain.mp4) | [Watch](D-YAWN-Trail.mp4) |
| P2-D-EARLIFT | [Watch](P2-D-EARLIFT-Plain.mp4) | [Watch](P2-D-EARLIFT-Trail.mp4) |

## Claude integration after review

Use 30 fps display frames below. Seed posture 0, calmIdle 1 for stationary shots, then advance 0 ms. Hold the settled frame 5 through the initial blend. Each changed frame uses one packet plus 17 ms, otherwise advance 33 ms. Use half-cosine ramps.

- **Walk** · Seed locomotionState 1. Use one settled 48-frame cycle (capture frames 49–96). Stride 96 artboard px in 1.6 s, 60 px/s native or 48 stage px/s at 0.8. Start at (486,640). Keep linear travel through contacts. The hip dips after landing, the spine follows and the head lags.
- **Lean** · Replace the reach with an explicit standing lean. Raise bodyLean from 0 to 4 over frames 12–46, hold through 106, recover by 138. Set headPitch to −0.25 times bodyLean. This offsets 0.32 rad of the 0.48 rad bend. Preserve existing callers in ±1. The deeper second take includes a reach outside this move.
- **Yawn** · Set mouthPhoneme 6 at frame 6 and reset to 0 at 139. The 264-tick one-shot owns shoulders, hand targets, head rotation and mouth selection. Drive lidR and lidL together 0→20 over 28–48, back over 104–124, nearest integer. Drive mouthStretchX/Y to 0.08/0.30 over 34–48, release over 109–118. Keep speech off. The filmed overhead stretch is reduced to a shrug.
- **Ear perk** · Replace hold_focus with synchronized earR and earL 0→1 on 22–39. Raise both brows to 0.55 and set headPitch to −0.045 over 35–44. Sustain to cut. Keep the approved ear mesh and omit the filmed hand cup and turn. No new listening action.

## QA and scope

Both rigs verified cleanly. All 576 move PNGs matched on cold replay. Dozlo on b38ba27 matched 127/127 accepted PNGs. The branch matches 98/127. These are the only changes, all playing the edited walk or yawn.

- milo_0_1_53_6.png
- milo_0_1_53_12.png
- milo_0_1_53_24.png
- milo_0_1_53_36.png
- milo_0_1_1451_3.png
- milo_0_1_1451_6.png
- milo_0_1_1451_8.png
- milo_0_1_1451_12.png
- milo_1_1_1750_6.png
- milo_1_1_1750_12.png
- milo_1_1_1750_24.png
- milo_1_1_1750_36.png
- milo_1_1_3171_3.png
- milo_1_1_3171_6.png
- milo_1_1_3171_8.png
- milo_1_1_3171_12.png
- milo_2_1_3470_6.png
- milo_2_1_3470_12.png
- milo_2_1_3470_24.png
- milo_2_1_3470_36.png
- milo_2_1_4891_3.png
- milo_2_1_4891_6.png
- milo_2_1_4891_8.png
- milo_2_1_4891_12.png
- miloyawn_0.png
- miloyawn_9.png
- miloyawn_21.png
- miloyawn_55.png
- miloyawn_69.png

**Open baseline issue** · Dippa matched 44/197 accepted hashes before editing. The unchanged rig produced the identical 197 PNGs again afterward. See checks.json for all 153 historical mismatches. Investigate separately before closing the default gate. No baseline, duck, engine, adapter, probe or contract changes here.

Tracker items are built pending Todd. Claude should refresh the dashboard (artifact access unavailable here), then wire the reviewed cues. No approval or verification status is implied.
