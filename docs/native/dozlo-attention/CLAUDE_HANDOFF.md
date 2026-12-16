# Dozlo attention review · 16 December 2026

Todd’s review is pending. The [rig branch](https://github.com/Jad-KMC/cartoon/tree/astra/dozlo-attention) at de09c6f is based on production/milo 0795ce1. Keep it separate through section 3. This evidence PR carries the disposable probe, review files and tracker updates.

## Review with Todd

- [Blink](blink.mp4) shows open then worried, each at rest, viewer and screen right. The 80 painted PNGs are registered at quarter scale under the rim. White and pupil switch off at step 20. No white slit at closure, obvious rim halo or large jump from 19 to 20. At step 19 the open eye has four bright pixels at frame 14 and three at 74 (all RGB channels at least 235). Check those fine glints and the outline of the closed lids. The procedural files remain available. Laugh and sleepy retain their original images.
- [Sweep](head.mp4) and [contact sheet](head.jpg) show the full yaw and pitch ranges with gaze held at (−0.35, 0). Check the narrower screen-left ear and wider screen-right ear near 1.5 seconds. The existing painting deforms with the face. Its nose shading and relative eye sizes retain some right-facing asymmetry. A matched left painting would improve that endpoint.
- [Talking](talk.mp4) uses Alex at 165 wpm with Rhubarb and the studio cue table. The line reads as speech. Changes between the wide smile and round vowels are abrupt, especially around 0.54 s. The mouth stays attached through the turn without a visible seam. The line uses 0–3. The rig has six mouth sprites plus a timed yawn at 6. Todd decides whether to add a jaw pass.

## Integration and reproduction

Only headYaw and headTilt in [controls.json](controls.json) are production rig additions. Preserve yaw +1 and tilt 0 on omitted inputs. The painted lids and independent gaze are disposable probe bindings. Port them with a default-preserving eye path in section 3 after Todd reviews. Claude can then update bind() and the contract. No contract or pipeline edits here. Refresh the Claude dashboard from tracker.json when artifact tools are available.

Run from the evidence checkout with the rig branch fetched. Use Rive 1.14.1 on Metal and Rhubarb 1.14.0.

```sh
say -v Alex -r 165 -o build/line.wav --data-format=LEI16@22050 'Hmm. Slow and see. Look, a bee is having breakfast.'
rhubarb -f json -o build/line.json build/line.wav
python3 -B tools/native/dozlo_review.py de09c6f build/line.json
```

Each clip starts a new process with explicit initial data, zero advance and two warmup screenshots. Replay each saved command file in build/native/koala-dozlo with a fresh Rive process. All 180 blink, 73 sweep and 90 speech PNGs matched their cold replay SHA-256 hashes. Both projects verified cleanly. The production rig matched all 127 accepted Milo hashes using milo_qa.txt, the two-matte helper from fb18c1a and the production/master-qa checksum set. This comparison covers the production defaults, excluding the disposable eye replacement.
