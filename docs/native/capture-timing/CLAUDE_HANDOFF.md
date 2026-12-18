# Section 7 · Capture timing and Dozlo’s ear lift

[Dozlo timing](koala-timing.mp4) · [Dippa timing](duck-timing.mp4) · [Pinned E9](../e9-ear-bases/E9.mp4) · [Contact sheet](contact-sheet.jpg)

The pinned E9 candidate shows both ears together, right alone and left alone in the front and right three-quarter views. The striped prop behind the head makes the join visible during lift and release. The bases use the existing cutouts. The [native controls](controls.json) report separate anatomical inputs and each view’s rotation.

Claude can use the [proposal and capture fixture](PROPOSAL.md) to integrate a one-packet-per-frame capture path and rerun timed motion QA. It restored the authored 0.600 s sit, 2.000 s tail wag and 5.500 s idle on both rigs at 30 fps. After Todd reviews E9, wire `earR` and `earL` as independent 0–1 envelopes. Keep ENG-TEST paused while individual moves await review.

## Closing checks

- Both Rive projects verified with zero errors and warnings.
- All 324 default PNGs matched current main byte for byte. The accepted manifest also matched 300 PNGs. The other 24 are the existing Dippa walk differences from PR #53.
- Both corrected timing sequences reproduced all 300 captured PNGs on cold replay. E9 reproduced all 124 native PNGs in its two views.
- Updated `ENG-QA` and `P2-D-EARLIFT` and regenerated the tracker. Claude can refresh the dashboard from the merged tracker JSON. The artifact tools were unavailable in this workspace.
