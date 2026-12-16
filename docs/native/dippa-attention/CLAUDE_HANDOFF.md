# Dippa production attention · Astra section 2

## Approved · December 16, 2026

Todd approved Dippa’s gaze, blinks, lowered eyebrows and new frontal bill in [PR #27](https://github.com/Jad-KMC/cartoon/pull/27). The [comparison](brows-comparison.png) shows the original, the centered three-quarter drawing and the approved front view in the bottom row.

- [Brows](brows.mp4) shows raised, lowered and curious poses. The three frontal samples are frames 116, 144 and 172.
- [Gaze and speech](gaze.mp4) shows the corrected bill during the speaking turn from 13.8 seconds. [Blinks](blink.mp4) retains the approved timing with the new brow height. [Full contact sheet](sheet.png).

Astra section 2 is complete. The five shared tracker items remain partial for Dozlo and engine integration.

## Claude’s next step

Set `browDrop=16` for the entire production shot. The native default stays zero to preserve the legacy frames. The shared baseline moves down 13.12 artboard pixels. Independent brow lift and rotation still apply on top.

At absolute headYaw up to 0.44, BillView selects the [new frontal painting](../../../art/bill/dippa/front/rest.png) and its matching jaw slot. Outside that interval it uses the original three-quarter artwork. A Solo selects a single drawing to avoid double outlines. The placement correction is 17 artboard pixels left at yaw zero and tapers to zero at the original three-quarter view. Both views use speech slots 7–91 including rest. Keep using 7 for quiet poses. Legacy slots 0–6 retain their original mesh paths. No adapter offset is needed.

Read [controls.json](controls.json) and mirror [make_frame](../../../tools/native/dippa_attention.py) in PIPE-BIND. Use the active expression’s kit radii and the probe’s circular linear interpolation for each eye. For sleepy upward looks, shorten the resulting vector as shown in make_frame. At full deflection, an 8 source pixel upward limit keeps the pupils visible under the painted lids. Apply this in the adapter. The rig accepts raw offsets.

Use the anatomical right eye for far and left for near. Drive integer lids independently. Steps 1–19 use the painted kit. Step 20 uses the probe’s masked giggle arc because the kit’s 100% overlay left an eye outline. The brows stay separate. Giggle and legacy blink bypass attention. Neutral values retain the original quads and turn meshes. Active eyes use a local approximation of the mesh at each eye and brow.

Keep speech-curve-2 at 30 fps with the 36 px maximum. The original three-quarter bill art, engine, Remotion and Dozlo are unchanged. Claude can now wire the approved controls in PIPE-BIND and validate the adapter against the native captures before updating the rig contract. Refresh the Claude dashboard from the merged tracker because this session lacked dashboard access. ENG-TEST remains gated.

## Native evidence

Both Rive projects verified cleanly. The generator reproduced the scene and all 140 eye layers. Separate black and white passes with the fb18c1a matte helper matched all 197 transparent PNG hashes in [sha256.txt](../../production-qa/sha256.txt).

The 85 frontal PNGs are checked in. To rebuild them from the transparent source, run `node tools/speech/build_front_bill.cjs` with the studio’s pngjs dependency installed. The builder traces the smile, keeps the upper bill fixed and drops the lower mandible with the speech curve. Run `python3 rive-projects/duck/build_duck_v3_rml.py` for the scene.

Run the following from the repository root on a Mac with Rive 1.14.1, Python 3.11, Pillow and imageio-ffmpeg. Use a fresh build/dippa-attention directory.

```sh
python3 rive-projects/duck/check_pip.py
python3 tools/native/dippa_attention.py
python3 scripts/ep01_tracker.py status
```

[Evidence](evidence.json) records 884 identical cold replay frames, six untimed warmups per pass and the sample indices. The additional matrix covers 27 gaze poses, 21 opposing lid positions and four matched-time comparisons with changed gaze under full closure or giggle. The driver retains commands, traces and raw PNGs under build/dippa-attention.

## Wired in the pipeline (Claude, PIPE-BIND) · December 16, 2026

The nine controls are wired; they are **not verified**. Production mode still refuses them until one engine-planned shot is rendered natively and Todd looks at it.

- `performance-engine` `Adapters.lower()` runs only on the performance route, so legacy scenes keep their bytes (the four fb18c1a scenes still match).
- `remotion-studio/src/lib/dippa-attention.ts` (`lowerDippa`) ports `make_frame`: screen gaze is mirrored once for `flipX`, then turned into `farPupilX/Y` and `nearPupilX/Y` through the active expression's kit envelope (sleepy upward limit 8 px). Lids 0..1 become steps 0..20, brows pass through, and `browDrop=16` is set on every performance-route sample. Giggle and legacy blink bypass attention (zeros).
- Parity: 576 cases match `make_frame` within 5e-7 (`scripts/dippa-attention.test.cjs`, fixture from `tools/native/export_dippa_attention.py`).
- Contract: duck revision 87bc981 with a regenerated inventory; `gazeX/gazeY` (adapter-owned), `lidL/R`, `browL/R` are `wired`. Scenes opt into the mixer with `"mixer": true`.

**Astra, native check:** `node remotion-studio/scripts/capture.cjs remotion-studio/src/episodes/dippa_attention_probe.json --mode=probe` (6 s: viewer look, look at Dozlo, automatic blinks). Compare against `gaze.mp4` and `blink.mp4` here, then report. Not wired yet: `headTurn` to `headYaw`.
