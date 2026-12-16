# Supported transfer review · 15 December 2026

[Watch the silent diagnostic](transfers.mp4) · [Dippa gives, half speed](feather-detail.mp4) · [Dozlo gives, half speed](reverse-detail.mp4)

| Time | Four-second shots |
| --- | --- |
| 0–12 s | Feather, low / middle / high |
| 12–24 s | Daisy, low / middle / high |
| 24–28 s | Dozlo gives the feather |
| 28–36 s | Perturbed feather paths, Dippa then Dozlo giving |
| 36–40 s | Mirrored middle daisy, same native samples |

This is a transfer diagnostic. Todd's separate ENG-TEST film still needs visual approval before full Episode 1 animation. The faces stay in their probe poses. Speech, bill and painted lids have separate reviews.

[Contact sheet](contact.png) · [Motion sheet](motion.png) · [Native grip keys](keys.png) · [Annotated anchor frames](anchors.png)

The annotated rows show middle feather, middle daisy and reverse feather. Columns show first frame, contact, transfer and set-down. Teal marks the koala end of the sprite, orange the duck end. Follow either ring across the switch. The title in the video identifies the transform owner.

## Findings

- Rive 1.14.1 on Apple Silicon. Nine shots × two actors × 48 samples = 864 measured transforms. Each has three ordered capture passes at 12 Hz, displayed at 30 fps and 1280 × 720. [Report](report.json) includes plan IDs, marker and beauty RML revision hashes, all 54 shared contact errors and both endpoint movements at every switch. [Inputs](inputs/) hold raw controls and measured donor traces. Rig pins are in tools/native/probe.py. Baseline commit 9ad9068 retained the previous 32-second review.
- Peak shared error fell from 3.20 to 0.69 px. Worst movement at a switch fell from 3.09 to 0.73 px. Maximum grip-to-rest error was 0.69 px. The limit is strictly below 4 px. In these fixtures only, frames 25, 65 and 100 change the owner from table to giver to receiver to table. Both grips close before the handoff, then open before withdrawal.
- A continuous eased closure selects one of nine opaque registered drawings per actor. The front digit uses the same displacement field. Frozen native replays produced nine distinct crops per actor and byte-identical reopening at a fixed socket. A first mask exposed a disconnected digit in the feather. The final mask extends into the palm and stays behind the table at rest.
- The support uses the lower painted edge at alpha above 100/255, a contact shadow and a stationary top. The first run exposed a 2.4 px low-daisy dip and 5.41 px high set-down jump. Turning after clearance and settling one sample before release corrected both. World poses must touch the table within 0.01 px. Moving grips allow up to one pixel of marker quantization at the surface.
- Each donor replay supplies position and angle to the recipient from approachStartMs. The prop turns with a fraction of the donor rotation. The solver maps the second registered anchor to actor space and iterates against native markers. It uses the existing right IK chains and a bounded 0.8–1.2 wing scale on the rigid grab drawing. The final capture checks the donor replay against the solve, then validates dependent pass digests. The recipient moved 9.03 px and 9.98 px at first contact in the two perturbation tests. [Weight checks](weights.json) compare 0, 0.5, 1 and release to the live idle cycle with left reach independently enabled.
- Shuffled reads, mirror geometry, one shared sprite, empty embedded props, support, ownership, missing sockets, stale traces, stale donor records and invalid distances are checked. The historical 98 px low-daisy spacing remains a negative. A separate native unreachable destination failed with a 618.22 px residual. The decoded review passed 80 paint checks. Visual review included the foreground digit, sleeve, table and release. The large daisy partly obscures the receiving paw.
- 89 engine tests passed. Rig tests matched 2,820 legacy actor-frames across four scenes. TypeScript, both Rive verifications and Git whitespace checks passed. Two concurrent matte recoveries failed their pixel guard. Both passed fresh capture with unchanged tolerances. The runner captures serially.

## Reproduce

Install dependencies in performance-engine and remotion-studio and activate the native probe Python environment. Set BROWSER_PATH to a cached Chrome headless shell if needed. From the repository root run `bash tools/native/run_matrix.sh`. The review files are written here. Disposable projects, matte runs, manifests and raw captures remain under ignored build and public/captures paths.

The fixture uses one prop, fixed actor placements, whole-stage mirroring, right grips and an idle base action. The table is a kinematic support. It does not simulate falling or weight. Left-hand transfers, walking, per-actor flips, multiple simultaneous props and generator integration remain open. Production capability flags and shipped rigs are unchanged.
