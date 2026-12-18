# Section 11 · Expression candidates for Todd

Twelve presets (two per face per character), using existing native controls only. The 3.6-second silent clips show neutral, eased onset, held face and release. See [contact-sheet.jpg](contact-sheet.jpg) for the held expressions and [presets.json](presets.json) for native target values and timing. No new art or rig inputs. The approved 16 px Dippa brow baseline and 36 px speech range are retained.

## My picks for Todd to review

| Face | Dozlo | Dippa |
| --- | --- | --- |
| Surprise | [Small](koala-surprise-small.mp4) · the rounded oh reads clearly as discovery. [Big](koala-surprise-big.mp4) is a more delighted reaction. | [Small](duck-surprise-small.mp4) · modest, rounded 11 px opening. [Big](duck-surprise-big.mp4) is a delighted reaction with a 30 px opening. |
| Think | [Curious](koala-think-curious.mp4) · the gaze goes up and aside ahead of the head; raised brow and gentle smile suit “Hmm. Let me think.” [Ponder](koala-think-ponder.mp4) is more skeptical. | [Curious](duck-think-curious.mp4) · the asymmetrical brows and upward glance read as curiosity. [Ponder](duck-think-ponder.mp4) is the more doubtful alternative. |
| Sad | [Quiet](koala-sad-quiet.mp4) · the worried eyes and frown read immediately without overplaying the heaviness. [Heavy](koala-sad-heavy.mp4) is stronger. | [Quiet](duck-sad-quiet.mp4) · worried eyes, downcast head and a restrained, shallow breath keep the approved bill registration for “Bye, yellow.” [Heavy](duck-sad-heavy.mp4) uses the existing worried bill and reads sadder, but its legacy three-quarter art shifts toward screen left. |

## Art gaps for Gemini if Todd wants a stronger expression

- Dippa: a matching frontal closed downturned bill, registered to the approved speech bill, with the same upper-bill anchor and no added jaw opening. The current closed speech bill retains a smile, and legacy beak 5 shifts left on selection.
- Dippa: a frontal, genuinely startled round opening within the 38 source-pixel jaw cap. Existing rounded speech openings still have a smile contour, and the strongest wide opening reads as delight. Preserve the approved upper-bill registration and 36 px speech end stop.
- Dippa: worried-eye painted lid art with cleaner upper contours at intermediate closures. The existing worried eye outline and eyelid cover can read as a second brow.
- Dozlo already reads as surprised, thinking and sad. A larger unsmiling rounded oh would be needed only if Todd wants a stronger startled face than the current small oh. The existing ah reads as delighted.

## Native playback and verification

- Both production projects verified with zero errors and warnings (Rive 1.14.1). No changes to either rig, art, adapter or engine.
- Default regression before any preset work against the 324 accepted hashes was 127/127 Dozlo and 44/197 Dippa using main's matte helper. The exact historical helper from fb18c1a yielded 46/197 Dippa. This historical Dippa baseline is already discrepant on the pulled main a0745c4. The current branch has identical rig files and default values, so section 11 introduces no rig regression. Section 12 owns the clean Dippa baseline.
- Two independent cold native replays matched 648/648 review PNGs byte for byte. All 12 clips contain 54 frames at 15 fps. Native render uses seeded VM initialization, zero-time advance and packet writes; Dippa is warmed up using six untimed scratch draws.
- [controls.json](controls.json) is an empty array since there are no new properties. No controls have been promoted or marked verified.

Reproduce from the checkout root with Rive 1.14.1, Node, Python/Pillow and ffmpeg:

```sh
node docs/native/expressions/render.cjs build/expressions-review
python3 docs/native/expressions/assemble.py build/expressions-review /path/to/ffmpeg
```

## Claude next

After Todd chooses a candidate, map its native values to the existing engine controls. Preserve the legacy ids and the expression-specific gaze envelopes. The lids are integer 0–20, brow values −1..1, pupil offsets source pixels, positive headTilt down. Dozlo mouth 0/1/2/4 are smile/ah/oh/frown; both rigs use emotion 0 open and 2 worried. Dippa uses approved speech indices 7, 37, 71 and 78, with legacy closed worried bill 5 as the alternate heavy sadness. Keep Dippa browDrop at 16 during shots. All previews are standing calm-idle with neutral yaw (Dozlo +1, Dippa −1). Treat the preset values as targets over the listed onset/hold/release, with discrete mouth/emotion swaps and integer lid steps. For thinking, begin gaze immediately and delay head pitch by 250 ms. For sadness, drive a single shallow eased breath pulse over the face excursion, then return to zero. Continue per-move tests only after Todd reviews. No full-scene render was run.

Tracker dashboard refresh is pending because the Claude artifact tools are unavailable in this session; use the generated tracker JSON and update the dashboard as described in the tracker handoff.
