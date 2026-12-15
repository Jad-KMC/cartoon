# Episode production and delivery requirements

Specification for the Rive → Remotion → FFmpeg pipeline. Track implementation separately. [Marketing calendar and clip IDs](MARKETING.md) · [Episode 1 script package](https://github.com/Jad-KMC/cartoon/pull/6).

## Animation and composition

1. Use shared character animation, dialogue and scene timing for every output. Verify the selected Rive rigs and confirm action bindings against the production pipeline. Preserve existing koala and duck IDs. Document the rig version and render rate with every export.
2. Add gaze and head targeting for viewer, partner, prop and reflection before final animation. Check the three-quarter poses, eye direction and hold frames on rendered shots. Keep unsupported controls explicit. Generalize grip, release, hand occlusion and object tracking for pencil, leaf, net, slippery stone and feather.
3. In Remotion register a landscape episode composition at 1920×1080 and separate vertical story and hook compositions at 1080×1920. Use a common frame timeline and output fps. Allow a 3840×2160 landscape master when source resolution supports it.
4. Author a 9:16 camera for every shot of each complete mini story, including transitions, pauses and reactions. Store per-aspect keyframes for position, scale, easing, actor placement, eyelines, backgrounds, overscan, captions and platform UI margins. Reframe two-shots as singles when necessary. Preserve contact points, light, shadows, geography and action direction. Preview with platform overlays and export without guides.
5. Frame the red leaf above Dippa, all three tools and their relative reach, the net under the stone and the drop on Dozlo’s nose. Preserve the log takeoff and delay the head reveal until the pullback. Keep still-water reflection synchronized to the wing lift in landscape. The quiet lean, reflection and final art stay exclusive.
6. Episode 1 requires a door and animated slot, window interior, trail and log, flowers and bee, creek and still puddle, butterfly, satchel opening, tools, board and collage states. Include knock, pencil, sit, shake, wet fur, wing lift and standing sleep poses. Retain the finished artwork for later interiors.

## Sound and rights

- Keep aligned, independently exportable stems for Dozlo, Dippa, theme vocals and instrumental, score, ambience, action foley and recurring cues. Use a shared time origin, 48 kHz lossless sources, room tone and edit handles. Generate mouth cues per character from isolated dialogue. Retain the knock rhythm, four-note bag cue, peep and hum.
- Use scratch voices for timing and dedicated final performances for release. Refresh phonemes, captions and shot bounds when replacing voices. Preserve pauses and room tone across cuts. Mix each output separately with dialogue clear, gentle transitions, a working −14 LUFS integrated target and true peak at or below −1 dBTP. Check phone, headphones and TV playback.
- Keep a cue sheet with asset ID, owner, composer, source, license evidence, permitted media, commercial and promotional reuse, territories, term, attribution and Content ID handling. Clear recordings, compositions, voices and effects for all four platforms and future compilations. Retain original masters and resolve claims before release. [Shorts longer than one minute with an active Content ID claim are blocked](https://support.google.com/youtube/answer/15424877).

## Metadata contract

Use stable IDs and zero-based integer frame ranges [in, out). Derive times from the declared fps and convert shared boundaries once. Maintain an ordered edit list for noncontiguous selects. Keep the full episode independent of every social edit.

| Record | Required fields |
|---|---|
| Episode | ID, title, revision, source commit, fps, dimensions, language, audience designation, master duration, rights manifest |
| Scene and shot | IDs, source in/out, location, learning objective, actions, poses, prop and continuity states, camera tracks by aspect, viewer pauses, protected flag |
| Dialogue and audio | Speaker, line ID, text, source in/out, phoneme track, caption cues, stem ID, fades, handles, music and sound cue IDs |
| Clip | ID, variant, ordered scene and shot ranges, output ranges, hook, destination platforms, duration target, thumbnail frame, caption style, description, spoiler permission |
| Delivery | Revision, composition ID, output path, dimensions, actual frame count, loudness, rights status, QA result and publish status |

## Automated exports and acceptance

- Resolve selects against the approved master. Reject gaps, invalid ranges, missing cameras, unlicensed cues for release, unsupported poses, unreadable captions and protected shots. For Episode 1 allow only scenes 1–9 in promo, including audio tails, thumbnails and copy. Recheck cut points after retiming.
- Produce a clean landscape master, seven vertical hooks and four vertical mini stories, plus C-long on demand. Export clean and captioned social versions, retimed SRT/VTT, thumbnail options, proposed descriptions, stems and a machine-readable manifest. Use watermark-free MP4 H.264/AAC distribution files and retain a high-quality master.
- Version outputs by episode, revision, aspect and clip ID. Render to staging, validate and promote only complete sets. Invalidate dependent clips after source changes. Never overwrite approved masters with partial retries. Export and publication are separate operations.
- Inspect playback for audio drift, clipping, missing frames, face or text obstruction, seams, lip sync, water contact and joke timing. Keep child response holds in interactive edits. Verify that every story works without the full episode. Check for spoilers with sound on and off.
