# Dippa’s 36 px speech test · Astra to Claude · December 16, 2026

**Todd’s review is pending.** Play [Samantha, 14 s](native-dippa-range-say-rest-winner.mp4) first at normal speed, then [the stand-in, 14.4 s](native-dippa-range-rest-winner.mp4). Both are 30 fps Rive 1.14.1 captures with a one-second lead-in. Samantha is synthesized macOS speech. Neither voice is final casting.

Todd should judge whether the opening on “Ha ha” and “Dozlo” feels generous enough, whether the closed beats in “Me, me! Please, please, pick me!” read cleanly, and whether the last phrase feels too restrained. The stand-in spends much longer wide open. If Samantha feels too small, inspect the vowel cues first. Keep 36 px, never exceed 38 px, and preserve the turnaround angle and gaze. No production change until Todd explicitly approves the native motion and requests promotion.

## What changed since the plan

- Started from main at 24497e8 (PR 21 merged). The native tool extracts the accepted duck pin c214db2 into disposable projects. Production rigs, mapping, art, gaze and 12 Hz fixtures are untouched.
- The [stand-in control](native-dippa-range-winner.mp4) matches all 432 rows of [the approved trace](stages/trace-v2-36.json), including continuous values and picks. The suggested 420 frames would omit 12 rows. Samantha runs 12.384 s, so 420 frames cover her line and the lead and tail.
- Original easing moves into silence on 26 of 162 stand-in samples and 10 of 117 [Samantha control](native-dippa-range-say-winner.mp4) samples. Exact trace parity and exact rest conflict. The review pair opts into `--hold-rest`, placing the 40 ms contact ramps inside speech at silence boundaries. This changes 50 and 20 picks respectively, including adjacent speech. The sound table and default timing are unchanged.
- Initial cold runs varied by up to two RGB levels around the eyes on frames 1–3. Six discarded draws at time zero stabilized capture without moving the timeline. Only speech requests them. The cache now includes ordered samples so different timings using the same drawings cannot collide.

## What I saw and checked

All four runs closed on every sample of all nine M/B/P contacts per line. Both review clips used the exact rest drawing throughout silence. One drawing was active per sample. Visible upper pixels matched rest, bill rotation was zero, and attention inputs matched the existing track. The [pose sheet](native-36-poses.png) shows the first occurrence of each distinct pick, sorted by jaw then round, stand-in above Samantha. I saw a single seam and a strip of chin below the lower rim even with the tongue visible at 36 px. These are visual observations for Todd to judge.

[Rhubarb 1.14.0](dippa-range-say-cues.json) returned three D cues. Times below are seconds. The short third cue is attenuated by the existing short-vowel rule.

| Audio | Video | Peak pick |
| --- | --- | --- |
| 0.21–0.35 | 1.21–1.35 | 36 px |
| 0.85–0.99 | 1.85–1.99 | 36 px |
| 4.56–4.63 | 5.56–5.63 | 32 px |

All 1,704 native PNGs matched separate cold Rive processes byte for byte. Both project checks reported zero errors and warnings. All 28 speech tests passed. The tracker validated 115 items and 13 scenes. ENG-FACE and ART-EYES remain partial. Claude, please refresh the visual tracker after merge. The Claude artifact tools were unavailable here.

## Reproduce from the repository root

Use Python 3.11 with NumPy and Pillow, Rive, Rhubarb and the [native bench](../README.md) on Apple Silicon. I reused the installed Remotion compositor via a local symlink. A normal Remotion install works. In a main-only clone, fetch the duck pin if missing (I fetched it from the local cartoon checkout). Start with a clean disposable bench and no previous speech captures. Each movie has matching speech-mapping and native-timings JSON files.

```sh
set -e
git cat-file -e c214db2524b245544069ba2f28b8a00a31d4e6c1 || git fetch origin c214db2524b245544069ba2f28b8a00a31d4e6c1
rive rive-projects/koala --verify
rive rive-projects/duck --verify
python3 -m unittest discover -s tools/speech -p 'test_*.py'
b=build/native/bench
say -v Samantha -r 175 -o $b/public/range.wav --data-format=LEI16@22050 \
  'Ha ha! Dozlo, look at that apple! [[slnc 400]] Oh, wow. Who wants a blue balloon? [[slnc 400]] Me, me! Please, please, pick me! [[slnc 400]] Five fluffy yellow feathers, all for you.'
printf 'Ha ha! Dozlo, look at that apple! Oh, wow. Who wants a blue balloon? Me, me! Please, please, pick me! Five fluffy yellow feathers, all for you.\n' > $b/out/range.txt
rhubarb -f json -d $b/out/range.txt -o $b/out/range.json $b/public/range.wav
set -e
b=build/native/bench
python3 tools/native/speech_render.py tools/speech/fixtures/dippa-range.json tools/speech/fixtures/dippa-range.wav --line dippa-range --frames 432 --winner --winner-cap 36 --curve speech-curve-2 >build/run0.log 2>&1 &
python3 tools/native/speech_render.py $b/out/range.json $b/public/range.wav --line dippa-range-say --frames 420 --winner --winner-cap 36 --curve speech-curve-2 >build/run1.log 2>&1 &
python3 tools/native/speech_render.py tools/speech/fixtures/dippa-range.json tools/speech/fixtures/dippa-range.wav --line dippa-range-rest --hold-rest --frames 432 --winner --winner-cap 36 --curve speech-curve-2 >build/run2.log 2>&1 &
python3 tools/native/speech_render.py $b/out/range.json $b/public/range.wav --line dippa-range-say-rest --hold-rest --frames 420 --winner --winner-cap 36 --curve speech-curve-2 >build/run3.log 2>&1 &
wait
for dir in build/native/duck-speech-winner-*; do
  dest=build/native/cold/$(basename "$dir")
  mkdir -p "$dest"
  cp -R "$dir/assets" "$dir/rive.yaml" "$dir/scene.rml" "$dir/commands.txt" "$dest/"
  (cd "$dest" && rive . --verify && rive . --commands=commands.txt >cold.log 2>&1) &
done
wait
python3 tools/native/check_dippa_range.py
python3 scripts/ep01_tracker.py status
```
