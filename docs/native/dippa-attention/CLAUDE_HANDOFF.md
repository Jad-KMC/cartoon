# Dippa production attention · Astra section 2

## Todd’s review

- [Gaze and speech](gaze.mp4) starts at the approved viewer setting (+0.35, 0). Watch the nine directions at rest, during Samantha’s line from 4.2 seconds, and through the turn from 13.8 seconds. Check eye contact and bill registration as yaw reaches zero.
- [Blinks](blink.mp4) covers rest, viewer, down-right and worried. Check the transition from painted lids to closed arcs and the return to worried.
- [Brows](brows.mp4) shows lift, lowering and one raised brow at rest and turned. Check the curious read. [Compare the extremes](sheet.png).

Production review is pending. The five shared tracker items remain partial.

## Claude’s next step

Read [controls.json](controls.json) and mirror [make_frame](../../../tools/native/dippa_attention.py) in PIPE-BIND. Use the active expression’s kit radii and the probe’s circular linear interpolation for each eye. For sleepy upward looks, shorten the resulting vector as shown in make_frame. At full deflection, an 8 source pixel upward limit keeps the pupils visible under the painted lids. Apply this in the adapter. The rig accepts raw offsets.

Use the anatomical right eye for far and left for near. Drive integer lids independently. Steps 1–19 use the painted kit. Step 20 uses the probe’s masked giggle arc because the kit’s 100% overlay left an eye outline. The brows stay separate. Giggle and legacy blink bypass attention. Neutral values retain the original quads and turn meshes. Active eyes use a local approximation of the mesh at each eye and brow.

Keep speech-curve-2 at 30 fps with the 36 px maximum. The bill, engine, Remotion and Dozlo are unchanged. Wait for Todd’s review before promoting controls. Refresh the Claude dashboard from the merged tracker because this session lacked dashboard access. ENG-TEST remains gated.

## Native evidence

Both Rive projects verified cleanly. The generator reproduced the scene and all 140 eye layers. The 197 default captures matched both be30cfc and bacda74 byte for byte. Separate black and white passes with the fb18c1a matte helper matched all 197 transparent PNG hashes in [sha256.txt](../../production-qa/sha256.txt).

Run the following from the repository root on a Mac with Rive 1.14.1, Python 3.11, Pillow and imageio-ffmpeg. Use a fresh build/dippa-attention directory.

```sh
python3 rive-projects/duck/check_pip.py
python3 tools/native/dippa_attention.py
python3 scripts/ep01_tracker.py status
```

[Evidence](evidence.json) records 884 identical cold replay frames, six untimed warmups per pass and the sample indices. The additional matrix covers 27 gaze poses, 21 opposing lid positions and four matched-time comparisons with changed gaze under full closure or giggle. The driver retains commands, traces and raw PNGs under build/dippa-attention.
