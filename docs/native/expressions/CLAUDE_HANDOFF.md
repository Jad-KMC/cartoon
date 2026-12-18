# Section 11 · Expression candidates for Todd

Twelve presets (two per face per character), revised after Todd’s visual feedback. Dozlo has two approved opt-in mouth stretch inputs that operate on existing mouth artwork. This revision also stabilizes the thinking reach and corrects Dippa’s gaze, bill placement and wing layering. The 3.6-second silent clips show neutral, eased onset, held face and release. See [contact-sheet.jpg](contact-sheet.jpg) for the held expressions and [presets.json](presets.json) for native target values and timing. The approved 16 px Dippa brow baseline and 36 px speech range are retained. The supplied thinking references are used as direction for this pass.

## My picks for Todd to review

| Face | Dozlo | Dippa |
| --- | --- | --- |
| Surprise | [Small](koala-surprise-small.mp4) · small round oh. [Big](koala-surprise-big.mp4) uses the same oh with 20% added width and 30% added height; top pinned beneath the nose. | [Small](duck-surprise-small.mp4) · 11 px rounded opening. [Big](duck-surprise-big.mp4) uses the 23 px fully rounded approved speech shape; art gap below. |
| Think | [Curious](koala-think-curious.mp4) · mirrored three-quarter left, pupils high toward screen left, closed mouth, hands down. [Ponder](koala-think-ponder.mp4) · front view, both pupils up-right and hand below the chin, with torso-pinned cardigan shoulder and the existing-knit armhole cover. | [Curious](duck-think-curious.mp4) · native three-quarter left, eyes fully open, brows raised and pupils up-left, wings down, relaxed registered closed bill. [Ponder](duck-think-ponder.mp4) · near-front view, eyes up-right, centered legacy worried bill, near wing in front of the handkerchief. |
| Sad | [Quiet](koala-sad-quiet.mp4) · the worried eyes and frown read immediately without overplaying the heaviness. [Heavy](koala-sad-heavy.mp4) is stronger. | [Quiet](duck-sad-quiet.mp4) · worried eyes, downcast head and a restrained, shallow breath keep the approved bill registration for “Bye, yellow.” [Heavy](duck-sad-heavy.mp4) uses the existing worried bill and reads sadder, but its legacy three-quarter art shifts toward screen left. |

## Thinking reach corrections

- Dozlo’s previous sleeve mesh was entirely bound to the upper arm at its shoulder end. Raising the paw rotated the fabric away from the grey armhole baked into the cardigan torso. The opt-in pinned front and back sleeve meshes transfer the top two rows to the torso, blend the next two rows, and preserve the existing forearm/cuff skinning. A native clipped patch of the existing cardigan texture covers the grey oval even when the arm leaves it visible during onset or release.
- Dippa’s curious candidate combined partly closed lids, a high extreme sideways gaze and the downturned bill, giving a weary or bored impression. Fully open lids, higher brows, a milder up-left glance and the approved closed speech bill bring back an interested expression.
- The legacy worried bill used by Dippa’s ponder had three-quarter registration even at near-frontal yaw. It is shifted by 14 artboard px at exact front, tapering to zero at both three-quarter endpoints. The wing uses Rive DrawRules to move above the bandana during the reach and preserves the prior behind-bandana order at the default.

## Art gaps for Gemini if Todd wants a stronger expression

- Dippa: a matching frontal closed downturned bill, registered to the approved speech bill, with the same upper-bill anchor and no added jaw opening. The current closed speech bill retains a smile, and legacy beak 5 shifts left on selection.
- Dippa: a frontal, genuinely startled round opening within the 38 source-pixel jaw cap. Existing rounded speech openings still have a slight smile contour even at the maximum fully rounded 23 px slot. Preserve the approved upper-bill registration and 36 px speech end stop.
- Dippa: worried-eye painted lid art with cleaner upper contours at intermediate closures. The existing worried eye outline and eyelid cover can read as a second brow.
- Dozlo: the new 20% × 30% stretch makes the existing oh larger. A straight, gently closed resting mouth would improve thinking further; the existing closed frown is the closest unsmiling swap.

## Native playback and verification

- Both production projects verified with zero errors and warnings (Rive 1.14.1). Rig changes include Dozlo’s opt-in mouth stretch and cardigan shoulder pin/cover, Dippa’s opt-in bandana depth rule and frontal registration correction for the legacy worried bill. The artwork remains the existing illustrated assets. Dozlo’s inspect summary continues to report the existing six overlapping grip/socket editor-state layout warnings.
- Default regression with the exact fb18c1a matte helper after all revisions matched all 324 prior native baseline PNGs byte for byte (127/127 Dozlo, 197/197 Dippa). Against the old historical hash manifest the results are 127/127 Dozlo and 46/197 Dippa, the pre-existing Dippa discrepancy that section 12 owns.
- Two independent cold native replays matched 648/648 review PNGs byte for byte. All 12 clips contain 54 frames at 15 fps. Native render uses seeded VM initialization, zero-time advance and packet writes; Dippa is warmed up using six untimed scratch draws.
- [Mouth stretch close-up](mouth-stretch-check.jpg) compares neutral, width-only +20%, height-only +30%, and both axes at the same native pose. The changed pixels remain within the mouth region; the painted gap under the nose is visible in all four.
- [Thinking motion frames](thinking-reach-check.jpg) show Dozlo’s covered shoulder during onset/release and Dippa’s front wing layer across the same gesture.
- [controls.json](controls.json) documents Dozlo native mouthStretchX (0:92) and mouthStretchY (0:93), allocated after the existing ear ids 0:90–91; animation/graph object ids 0:93000–93012. Each accepts fractional increase 0–0.3, default 0. X widens about the centre and Y stretches downward with the painted top fixed. Todd approved implementing the stretch inputs. The thinking corrections add Dozlo pinShoulderL (0:94) and Dippa wingFrontR (0:92), each 0/1 with default 0. The revised visual candidates await review and the contract remains unpromoted.

Reproduce from the checkout root with Rive 1.14.1, Node, Python/Pillow and ffmpeg:

```sh
node docs/native/expressions/render.cjs build/expressions-review
python3 docs/native/expressions/assemble.py build/expressions-review /path/to/ffmpeg
```

## Claude next

After Todd chooses a candidate, map its native values to the existing engine controls. Preserve the legacy ids and the expression-specific gaze envelopes. The lids are integer 0–20, brow values −1..1, pupil offsets source pixels, positive headTilt down. Dozlo mouth 0/2/4 are smile/oh/frown; both rigs use emotion 0 open and 2 worried. Dippa uses speech indices 7, 78 and 91, with closed worried bill 5 for ponder and heavy sadness. Keep Dippa browDrop at 16 during shots. All previews are standing calm-idle. Pin each think shot to its specified headYaw from its first frame. For Dozlo curious, the native right-facing head and positive X pupil offsets are presented using the existing whole-character horizontal mirror; the preset’s mirror flag is presentation metadata. Dippa’s current near-front pose is head parallax; the full front art is pending section 10. Treat preset values as targets over the listed onset/hold/release, with discrete mouth/emotion swaps and integer lid steps. For thinking, begin gaze immediately and delay both pitch and reach by 250 ms. Seed reach at native default positions, blend reach weight back to zero at release. Set the requested pinShoulderL or wingFrontR flag before the reach begins and keep it until the reach is fully released; both default to zero. The preview pins the flags before frame zero to avoid visible layer switches. Apply Dozlo mouthStretchX/Y independently and only enlarge big surprise after swapping to the round oh; return both to zero before restoring the smile. For sadness, drive a single shallow eased breath pulse over the face excursion, then return to zero. Continue per-move tests only after Todd reviews. No full-scene render was run.

Tracker dashboard refresh is pending because the Claude artifact tools are unavailable in this session; use the generated tracker JSON and update the dashboard as described in the tracker handoff.
