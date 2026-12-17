# Section 5 · A and B

Todd, review the leg switch at the bottom of the bend in [Dozlo’s clip](dozlo-sit.mp4), the sweater hem over the seated belly and the far hand at both [lean extremes](lean.mp4). The thin line marks seat height. The [sheet](sheet.png) uses the existing cardigan and seated pelvis. The legs change drawings at contact. Other outfits have no seated review yet.

Claude, use [the native controls](controls.json) for bind() after review. Keep locomotionState at 0 for this sequence. Set posture to 1 for 600 ms, 2 for the seated hold, 3 for 600 ms and finally 0. The one-shots hold their last frame until changed. Leave breath at zero for the built-in three-second breathing cycle. Apply reach after posture when integrating section 4, since posture keys both hand target Y values. Check layer precedence with the socket probe. Keep both lids at 20 for three frames at 24 fps with the yaw cut on the middle frame. Refresh the episode dashboard from tracker.json. The Claude artifact tools were unavailable here.

## Native evidence

- Both projects verified with zero errors and warnings. Run `node tools/native/seated_regression.cjs` with pngjs on NODE_PATH and the historical matte helper commit available. All 127 Milo and 197 Pip PNGs matched the accepted hashes sequentially.
- Rive cold runs matched across 204 sit frames and 96 frames per lean panel (492 total). Start with 250 ms then 0 ms, advance 0 ms after input changes and difference rounded frame times at 24 fps. The sit clip changes posture at frames 12, 27, 171 and 186. Yaw changes at 65 and 125. Lean follows one sine cycle over 96 frames.
- The contact silhouette bounds stayed fixed in the 720 px artboard region x 245–519 and y 610–654 through 144 idle and 96 seated lean frames at luminance above 100. The separate breath input raised the upper silhouette by 3 px.
- After section 4 merges, measure the seated right grip and add the pencil stroke in the follow-up. No Dippa seat, engine edits or contract promotion here.
