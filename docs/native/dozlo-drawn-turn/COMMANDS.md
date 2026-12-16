# Reproduce the drawn turn

Run from the repository root on macOS with Rive 1.14.1 and Metal, Alex, Rhubarb 1.14.0, FFmpeg, Python with Pillow 13, Node and pngjs. Local binary directories below can be replaced with equivalents on PATH. The comparison loads the rejected rig by commit. The default check uses the original two-matte helper from production/pipeline.

```sh
git fetch origin production/milo production/pipeline astra/dozlo-attention
git rev-parse --verify 6989796
export PATH="$PWD/../Rhubarb-Lip-Sync-1.14.0-macOS:$PATH"
export FFMPEG=$(echo "$PWD"/build/ff/imageio_ffmpeg/binaries/ffmpeg-macos*)
export NODE_PATH="$PWD/../production-qa-YPqQDTlf/remotion-studio/node_modules"
export PYTHONPATH="$PWD/build/lib"

node tools/native/dozlo_split.cjs
rive rive-projects/koala --verify
rive rive-projects/duck --verify
python3 rive-projects/koala/check_milo.py
node tools/native/dozlo_drawn_defaults.cjs
python3 -B tools/native/dozlo_drawn_review.py
python3 -B tools/native/dozlo_drawn_sheet.py
python3 scripts/ep01_tracker.py status
git diff --check
for f in docs/native/dozlo-drawn-turn/*.mp4; do
  "$FFMPEG" -hide_banner -i "$f" -f null -
done
```

The PNG layers are checked in. The split command only reproduces the eight head pieces. The eye assets are copies of the open and worried eye kit brow, rim, pupil and white layers plus painted_lids steps from the earlier native probe. The review driver runs the following voice and cue commands, builds one 24 fps schedule, renders each project twice in fresh Rive processes and compares PNG hashes before encoding. It writes separate review.txt command streams under build/views/drawn and build/native/koala-old-drawn-comparison. The precise FFmpeg inputs and output settings are in [the driver](../../../tools/native/dozlo_drawn_review.py).

```sh
say -v Alex -r 165 -o build/views/1.wav --data-format=LEI16@24000 'Hmm. Slow and see.'
say -v Alex -r 165 -o build/views/2.wav --data-format=LEI16@24000 'Look, a bee is having breakfast.'
rhubarb -f json -o build/views/1.json build/views/1.wav
rhubarb -f json -o build/views/2.json build/views/2.wav
(cd build/views/drawn && rive . --commands=review.txt)
(cd build/native/koala-old-drawn-comparison && rive . --commands=review.txt)
```

The first shot data is followed by a zero-time advance and two warmup screenshots. Each subsequent sample uses rounded absolute frame time, changed inputs and a zero-time advance. The left half of comparison.mp4 is the old warp. The right half is the candidate.
