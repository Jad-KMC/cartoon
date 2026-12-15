# Character Performance Engine | Final implementation plan and acceptance tests

For Claude and Astra · 15 December 2026 · Review of Todd’s “Performance Engine: start plan” and the Episode 1 tracker in PR #9

## Decision for Todd

Approve an isolated TypeScript package and a short integration experiment. Keep the proposed control names provisional until both rigs demonstrate them. Start on a feature branch. A merge into main is unnecessary for a pinned integration test. Preserve the production merge task before releasing Episode 1.

Todd requires clear viewer eye contact from Dippa’s existing three-quarter view. A frontal turn is unnecessary. Prove the same handoff with two different props at varied reachable positions. Use one transfer prop in the 40-second film. Todd’s explicit visual approval of the identified render remains mandatory before full episode animation.

The numerical tolerances, example props and test matrix below are engineering proposals. Record any changes and why before running acceptance tests. The only new native evidence in this review is the isolated Dippa wing test below.

## First milestone and ownership

Use the existing Episode 1 tracker. This document defines acceptance criteria. Do not create a parallel tracker. Check for existing claims and newer work before adding rows. Link ART-EYES to P1-GAZE and ENG-FACE, head evidence to P1-HEAD, and reach and transfer evidence to ENG-IK, P1-GRIP, P1-ATTACH and PIPE-PROPS. Reuse existing IDs where the work is already covered. Add separate probe rows only if the work needs independent ownership or evidence. Keep ENG-TEST as Todd’s approval gate.

Start these three tracks concurrently. A, B, C and D below are delivery groupings. B need not wait for A to merge.

1. **Claude, cloud** — inventory, fixtures, validation, independent transform tests, candidate staging and a legacy frame-manifest prototype. Freeze the minimum manifest format with Astra. Introduce a pure planner and a separate native-results record keyed by sample ID. Do not require measured sockets before the pass that produces them. Preserve old capture selection as an oracle. Compare command bytes, sample filenames, ownership lookups and event boundaries. Add a new-only fixture with an off-grid change that would be missed by the old lookup.
2. **Claude, artwork prototype** — use the original Dippa PNGs and RML placement information to prepare the reversible eye kit below. This is independent of running Rive. Dozlo follows after Dippa proves the design. If source PNGs are unavailable or the environment cannot inspect rendered images, deliver the asset inventory and build tools and flag the missing review.
3. **Astra, Mac** — test head offsets and dynamic reach on Dippa immediately, then integrate the eye kit, repeat attention and reach on Dozlo and prove one shared transfer. Use a temporary fixture to place the shared prop if the production adapter is still pending. Claude owns the production adapter and manifest readers. Astra owns native verification. Neither side waits for the entire other track.

### ART-EYES deliverable

Start with assets/eyes_open.png, eyes_worried.png, eyes_sleepy.png and eyes_giggle.png for Dippa. Dozlo uses eyes_laugh.png in place of giggle. Preserve the approved sources, texture, slightly different eye sizes, outlines, highlights and brow shapes. The large pupils sit close to the eye edges. Do not assume equal travel in all directions.

- Deliver per-eye transparent layers on the original registered canvas or with exact offsets. Include a reconstructed white behind the moving pupil, aperture mask, pupil with attached catchlight, fixed rim, brow and a lid that closes cleanly. Include source coordinates, pivots, draw order and a repeatable build or editable master. Never just translate a crop and leave the old pupil underneath.
- Preserve the existing expression sprites and EyesSolo during development. Allow verified expression-specific shapes or whole closed-eye swaps. Declare when gaze is unavailable or hidden. An open worried or sleepy face that needs tracking must have its own verified eye envelope. Avoid forcing every expression through the neutral eye.
- Deliver a neutral overlay and difference view against the original, a 3×3 gaze sheet, viewer pose, half and full blink, and worried → blink → worried examples. Review both eyes together on the full face at final size and enlarged. Reject doubled highlights, holes, halos, exposed whites, wandering brows or changed character identity. Document any neutral differences for Todd. Keep original sprites for legacy output.
- Astra checks clipping and occlusion during speech, head offsets, motion and mirroring. Todd judges the three-quarter viewer pose. If the layered version loses the character’s look, use a targeted manual paint correction before commissioning broader art changes.

### Native finding and next tests

Rive 1.14.1 on the Mac lists TranslationConstraint.strength as bindable key 172. A temporary copy of duck c214db2 used a fixed sibling target at (495,455) and a bound constraint on WingTargetR. After identical locomotion initialization and 250 ms of idle, weights 0, 0.5, 1 and 0 changed 0, 13,115, 14,988 and 0 decoded pixels respectively against the corresponding baseline. The next frame at +83 ms also matched. An earlier comparison with unmatched initialization failed. Pin initialization, including zero-time advances, in all passes.

This demonstrates a single fixed target and reset. Check shoulder seams and grip orientation at full weight. Test variable X/Y, both sides, wave, walk and release while the underlying action continues. Verify measured intermediate positions, not just changed pixels. Use separate left and right weights. A blend-state fallback is needed only if an actual dynamic test fails. The temporary patch is diagnostic. Update the generator for production.

For HeadAim test a zero-offset child at the **head origin**. Check the rest transform, local axes and existing rotation offsets against HeadVisual before redirecting constraints. Compare neutral, wave and speech against baseline with an offset of zero. A planar tilt alone cannot prove a believable turn or pitch. Require visible directional change of facial landmarks and stable attachment of eyes and bill. A static baseline mismatch blocks adoption of that hierarchy.

## Why the draft could pass its own tests and still fail on screen

| Draft assumption | Concrete failure | Required change |
|---|---|---|
| Both rigs expose the same normalized controls | Both currently use expression-specific eye images. A pupil cannot necessarily move independently inside them. A head tilt cannot reveal the far side of a face. | Inspect actual layers, masks, pivots and available artwork. Prove neutral and extremes on each rig. Track missing artwork explicitly. |
| Add unkeyed parents and leave all actions alone | Both head bones feed constrained visuals. Existing action tracks already key the arm or wing IK targets. A second transform can be cancelled or doubled. | Audit the affected transform chain and actual rendered result. Establish one final writer for each property. |
| Add reach IK later | Both rigs already have limb IK. Neither has proved a general controllable grip. A curve demo can succeed while the central handoff remains impossible. | Test a controllable target and shared prop immediately. |
| The sample instruction is executable | No stable ID, producer for finish_stroke, defined time precedence or calibrated target. Curious is absent from the legacy emotion map. | Specify authoring, scheduling and lowering separately. Require a defined preset or reject it. |
| Keep capture unchanged | Preflight calls the old binder. Capture, RivePuppet and ownership rely on tick. Extra samples can be produced but never displayed. | Share one frame manifest. Retain the command serializer if regression tests pass. |
| Raise the face rate if needed | The current screenshot is a complete character. More samples also advance the native state machine. | Compare whole-character schedules first. Separate face rendering would be a new compositing project. |
| Seed plus two compiles proves repeatability | Both compiles can agree while shuffled seeks, stale captures, native replay or a changed profile alter the film. | Test independent cold replays, order independence, clean builds, cache identity and decoded pixels separately. |
| The existing benchmark proves engine wiring | A legacy clip can pass even when all new controls are ignored. | Keep the old benchmark and add a visibly different positive control and a deliberately broken negative control. |
| The last step only needs face and reach | Drawing requires a seated rig, a stable pencil tip and drawing path. Handoff requires two grips, depth and timed release. | Track these prerequisites before scheduling the film. |

## 0 · Establish the baseline before implementing features

1. Read the live tracker and HANDOFF.md, claim the relevant items as directed there and record the working revisions. Recheck for newer rig work with Astra. Do not infer current capabilities from the old export README, TypeScript unions or a branch name.
2. Reproduce the accepted baseline from the exact revisions in [production-qa.sh](https://github.com/Jad-KMC/cartoon/blob/main/scripts/production-qa.sh). Reviewed revisions were koala 0795ce1, duck c214db2 and pipeline fb18c1a. Record full hashes, toolchain, fonts, browser, renderer, audio and cues. Run the existing rig QA and playroom benchmark. Preserve the 324 rig checks and all 120 seek comparisons. Keep baseline results separate.
3. Extend production-qa.sh with an explicit candidate mode that combines the proposed revisions **including the engine package**. The existing QA runner archives three pinned directories. Running it unchanged can report green without ever touching the candidate. Keep pinned mode as the default. Prefer immutable hashes. For local inputs record a tree digest including uncommitted files. Print loaded versions and fail on a missing or mismatched candidate. Test from a clean checkout.
4. Keep the existing JSON route intact. With performances absent or empty, bypass all procedural additions, including idle and blink. Compare legacy commands and decoded frames using fixed inputs. If revised rigs change neutral art, isolate that difference for review before claiming parity.
5. Run cloud tests independently when native tooling is unavailable. Mark native checks pending. Never substitute preview output for native evidence.

## 1 · Prove the two risky operations first

Astra runs these in parallel with Claude’s schema work. Start on Dippa. A two-character transfer requires Dozlo’s receiving grip and cannot be passed with a Dippa-only clip. Defer the full mixer, persona library and fancy preview until these experiments have results.

**A. Attention, 3–5 seconds per character.** Show idle, a moving action and a spoken line. Look at three marked targets, blink, return to neutral and face the viewer. Compare baseline, eyes alone, head alone and combined motion. Exercise both signs, diagonal extremes and a flipped shot. Show a close-up of Dippa making eye contact. Validate that pupils stay inside the eyes, lids hide them, expressions survive blinking, and the beak or mouth stays attached during speech. If the composite artwork cannot do this, specify the needed separated art and masks. A placeholder may unblock software tests only.

**B. Transfer, 3–5 seconds.** Start with a stationary shared target. Dippa approaches, grips and presents it. Dozlo makes contact, takes ownership and departs with it. Use existing HandTargetL/R and WingTargetL/R chains where feasible. Determine how to blend action-driven targets toward a requested target, then release to the current underlying action. Test weights 0, 0.5 and 1. A zero weight must restore the legacy path. Do not add another solver to the same chain without demonstrating why.

Prove a way to obtain the actual grip position and rotation at the native sample. Try calibrated temporary markers on the rig and a diagnostic pass, or a verified transform export. Test against observed pixels. A requested IK target is insufficient evidence of contact. If neither works, block general attachment and report the smallest rig change required.

**Exit evidence** — short native clips, annotated contact frames, raw input trace, candidate revisions, missing art list and updated capability table. If a probe fails, preserve it as a regression fixture. Continue unrelated software work. Do not freeze the failed control or mark the feature built.

## 2 · Freeze a small, versioned interface

Claude owns the pure compiler and adapters. Astra owns RML, the associated generators, artwork and native evidence. Agree on a machine-readable contract in performance-engine/ with generated docs in docs/performance_engine/RIG_CONTRACT.md. Validate each binding against the candidate rigs and test regeneration so later generator runs preserve edits. Preserve existing RML IDs.

Use koala and duck internally. Map Dozlo and Dippa at the authoring boundary. Each capability records rig revision, native property, type, neutral, range, units, sign, coordinate space, affected controls, incompatible actions, supported views, calibration, and evidence. Distinguish proposed, wired and verified. Production compilation rejects unsupported requests with scene, actor, event, time, field and suggested fix. Never silently drop an input.

| Control | Proposed semantic convention |
|---|---|
| gazeX/Y | Normalized −1…1, positive screen right/down before the adapter converts to rig space. Calibrate each eye and valid diagonal envelope. Viewer is an authored eye-contact pose. |
| headTurn, headTilt, headPitch | −1…1, positive screen right, clockwise, chin down respectively. Record per-rig safe combinations and compensate for mirroring once. |
| bodyLean, breath | −1…1 toward the character’s forward direction and 0…1 chest rise. Audit existing animation for breathing before layering. |
| lidL/R, browL/R | Anatomical sides, 0…1 closure and −1…1 depression to lift. Verify side labels against artwork. Keep legacy blink exclusive of procedural lids. |
| mouthCurve, cheek, earL/R | Optional per rig. Default off. Require mouth compatibility per phoneme, especially Dippa’s beak. Ears only on Dozlo. |
| reachL/R | Expand each to three scalar bindings X, Y, Weight. Use rig-local artboard pixels and 0…1 influence. Neutral is zero influence with a valid rest target. Define grip pose and socket separately. |

No need to build all sliders to pass the first experiment. Require only verified capabilities used by the gate film. Track deferred controls honestly. Face presets need per-character mappings. Never map unsupported emotions silently to happy.

## 3 · Compiler and example

Keep performance-engine/ free of Rive and Remotion runtime dependencies. Publish local compiled JS and declarations through a package boundary or use an equivalent reproducible workspace build. The current Node build emits CommonJS under .rig/lib while Remotion bundles ES modules. Importing sibling TypeScript directly may move the compiler output. Verify npm ci, typecheck, build:rig, test:rig, capture and Remotion bundling from a clean staged tree. No global package links.

Add an optional scene-level performances array with explicit actor IDs, leaving existing character keyframe arrays unchanged. Use a versioned JSON schema and runtime validation. Example fragment for the interruption beat, assuming the enclosing shot declares both actors and a verified curious preset.

```json
{
  "performanceVersion": 1,
  "seed": 4821,
  "markers": [{"id":"finish_stroke","atMs":10800}],
  "performances": [{
    "id":"dozlo.look_up",
    "actor":"koala",
    "start":{"after":"finish_stroke","offsetMs":100},
    "durationMs":3200,
    "action":"look_at",
    "target":{"kind":"actor","id":"duck","anchor":"eyes","mode":"track"},
    "emotion":"curious",
    "intensity":0.6,
    "overrides":[{"channel":"headTilt","value":0.2,"easeInMs":150,"easeOutMs":200}]
  }]
}
```

The event spans [10900,14100) ms. Choose exactly one absolute start or named dependency. Event references resolve to event end. Markers represent timeline points. Drive stroke completion and the look from the same marker. Reject duplicate IDs, unknown fields or references, cycles, nonfinite values, invalid spans, unsupported targets and conflicting overrides. Reject overlong transitions and out-of-shot events with actionable diagnostics. Supply runnable whole-scene fixtures for drawing, interruption and handoff plus failing variants.

Compile in order — validate and resolve timing → compute world tracks and independent anchors → plan contacts and attention → evaluate layered controls → apply explicit overrides and safety checks → lower to verified bindings → emit manifest and trace. Keep intermediate curves inspectable. No runtime randomness or mutable compiler state between frames.

**Target rules.** Distinguish fixed world point, moving prop socket, actor anchor and viewer. Support snapshot and tracking explicitly. Use stable base anchors for mutual gaze. For pencil drawing, let the stroke drive the pencil tip, derive the grip from the pencil transform and let the eyes follow the tip. Never derive the tip back from the following hand. Reject circular dependencies. For a measured native anchor needed upstream, bake a separate reference pass and validate the final residual.

**Transform rules.** In the reviewed 720 artboard, local X = 360 + (worldX − actorX) / signedScale and local Y = foot + (worldY − actorY) / scale. Foot is 644 for koala and 669 for duck. Read these from rig metadata. Keep camera pan and zoom out of world-space solving. Test flipped, scaled and moving actors, translated props and camera changes with round trips. Never apply the mirror twice.

## 4 · Layering, acting and editorial control

- Start from existing keyed staging, locomotion, outfit, expression and dialogue. A performance action such as look_at is semantic. It must not replace locomotion with an invalid enum or interrupt a seated action.
- Maintain a per-channel ownership trace. From lowest to highest precedence use baseline, permitted idle offsets, intentional acting, authored overrides. Protect contacts, dialogue and rig safety as constraints. An incompatible override produces a conflict with both source IDs. To alter a protected channel, explicitly replace its owning cue or contact and revalidate. No array-order tie breaking.
- Blend continuous controls with declared ease windows back to the live underlying value. Discrete actions, view changes and grip ownership switch at scheduled boundaries. Never interpolate enum numbers. Cap speed in units per second using elapsed time. If a requested target cannot be reached by a locked beat, report the conflict. Prevent overshoot and report saturation. Native clamps are a final safeguard.
- While speaking, Rhubarb owns the mouth or beak. Preserve neutral phonemes 0 and 1 respectively. Reject simultaneous same-speaker lines and yawn versus speech unless explicitly resolved. Permit two different speakers to overlap. Test blink over worried eyes and return to worried. Suppress idle gaze during focus, idle limb offsets during contact and automatic blinks during protected viewer beats.
- Give each character a versioned profile for reaction delay, eye/head lead, settle time and bounded idle variation. Allow holds, eye-only glances, tracking and synchronized surprise. Avoid making every look a mandatory three-part motion. Lock editorial markers, pauses and contact instants against randomness. Include a zero-variation mode and per-channel manual curves.
- Derive stable random streams from a documented versioned algorithm and canonical encoding of seed, shot ID, actor, event ID, channel and occurrence. Sample in authored time. Reordering independent instructions, inserting another actor’s gesture, changing worker count or changing sample rate must not reroll existing decisions. Compare matching times and event logs. Changing seed should affect only enabled variation.
- Preview the compiler’s actual curves, sampled holds, event boundaries, winners, overrides, clipping and unsupported controls. Include 10–15 seconds and 25–30 seconds. Use the preview for diagnostics. Evaluate personality from native motion with and without sound.

## 5 · One clock and one frame manifest

Retain 30 fps composition and baseline 12 Hz native sampling initially. Use integer authored milliseconds and rational display times. For performance scenes map a boundary to the first display frame at or after it, with a single documented rounding policy shared by dialogue, captions and contacts. Quantize each absolute native time once. Do not sum rounded frame durations. Keep the legacy route unchanged.

1. Build a frame-to-sample lookup from the base grid plus mandatory pose, override, contact, blink peak, speech and cue boundaries. Only use samples due by the display frame. Coalesce identical timestamps deterministically. Reject contradictory values and report events that would disappear between display frames. Ensure a boundary never snaps back to an earlier grid sample. Test 0, the last frame, adjacent events and a 1090 ms event between 12 Hz ticks.
2. Store exact ordered native sample times, complete values including resets, changed commands, asset references, actor sample IDs per display frame, socket transforms, ownership and depth. Version and validate this manifest. Make capture preflight, RivePuppet, PropTransfer, ownership probes and preview consume the same decisions. Keep the tested advance → changed data → advance 0 → screenshot order where applicable.
3. The native state machine has history. Replay from a known initial state for each pass, including black, white and diagnostic passes. Define initial poses and any preroll explicitly. A seek in Remotion reads baked results. Seeking directly into a fresh native state machine is a different operation. Do not promise partial native rerenders without proving equivalent state.
4. Once layered eyes exist, compare real close-ups at 12, 15 and 24 Hz on the same 30 fps timeline. Include blinks, a fast look, a moving grip and speech. Inspect cadence at normal speed. If needed compare 30 Hz or a matching output cadence. Measure capture time, disk use, drift and visible benefit. Choose the cheapest passing schedule. Recheck native transition times after any schedule change.

## 6 · A single prop through two grips

The existing probe associates one built-in sprite per rig with visibility. A hidden object can still be held. Make logical ownership explicit per prop, separate from visibility and layer order.

- Model world → Dippa → Dozlo → world with one transform authority at a time. Both grips may contact during a short overlap. At transfer frame F the receiving grip becomes authoritative. Preserve position and orientation through the switch. Author the recipient’s approach against the donor path. Release the donor without pulling the prop back.
- Prefer one independently drawn prop with calibrated grip points and foreground limb masks. Disable duplicate native sprites for this route. Prove the occlusion order with both characters in frame. Keep legacy feather and triangle behavior on its original route. A fully occluded prop may have zero visible pixels while still having exactly one owner.
- Align held props to the displayed native socket transformed by the current smooth actor placement. If stepped samples cannot maintain contact during overlap, synchronize actor samples and increase sampling locally or stage a brief hold. Fail unreachable targets before rendering with distance, actor, side, time and nearest feasible staging suggestion. Never stretch the art silently.
- Proposed matrix — two visually different props with different grip offsets, such as a leaf and a pencil, each at low, middle and high positions inside the shared reachable area. Six positive transfers use identical logic and no per-frame patches. Include scale, mirror, camera motion and a simultaneous unrelated prop across the cases. Add unreachable, competing owner, missing socket and deliberately duplicated sprite negatives.
- Record donor and receiver socket error over every contact frame and show F−2 through F+2 enlarged. Proposed maximum projected contact error is 4 px at 1280×720, scaled with output dimensions, measured at the intended grip point. This is a new metric. The old benchmark measures exposed edges. Check orientation continuity, no penetration, frozen grip, duplicate, pop or slide visually. Use a visible marker pass to catch disagreement between computed and actual grip. Require both automated and visual checks.

## 7 · Release evidence and the 40-second film

| Time | What Todd should see | Evidence required |
|---|---|---|
| 0–5 s | Seated Dozlo follows the pencil | Seat and paper stay planted, tip tracks the emerging line, eyes follow the tip |
| 5–10 s | Dippa enters and notices something | Grounded feet, readable change of attention, distinct rhythm |
| 10–15 s | Interruption, then Dozlo finishes his stroke | Marker trace proves he holds focus until completion |
| 15–20 s | Dialogue and distinct reactions | Audio, cues and mouth changes align, listener acts without mirroring |
| 20–25 s | Dippa picks up and presents one prop | Stable grip and correct depth with no duplicate |
| 25–30 s | Dozlo accepts it | Both grips meet, one transfer, no snap on release |
| 30–35 s | Shared offscreen reaction | Same target, different timing and clear silhouettes |
| 35–40 s | Dippa lands the joke | Unmistakable three-quarter viewer contact and an uninterrupted hold |

Before assembly confirm seated idle, drawing grip, pencil and line path, both actors’ attention and head controls, entrance, speech with fixed scratch audio, reaction presets, shared prop, contact masks, viewer pose and usable staging. Cross-link these dependencies to ENG-TEST in the tracker. A second handoff prop belongs in the tests only. Keep the film separate from full Episode 1 production.

### Required test report

| Run | Acceptance |
|---|---|
| Legacy | Unchanged benchmark passes. Compare with frozen baseline, separately from candidate self-comparison. |
| Compiler | Validate positive and negative fixtures, defaults, override release, dependency failures, time boundaries, seeded locality and unsupported capabilities. |
| Native integration | Exercise real control changes on both rigs. A disabled binding must make a test fail. Compare cold native replays in separate clean output directories, including alpha and masks. |
| Playback | Compare all frames in a short engine fixture sequentially and in shuffled independent seeks. For the 1,200-frame film check every boundary ±2 frames plus a recorded random subset and first/last frames. Compare decoded RGBA on a pinned host, not MP4 bytes. Investigate any mismatch. |
| Editorial revision | Change just one gaze or timing override. Verify the expected trace difference, no changes in unrelated actors or shots, and recovery after reverting. Include dependent motion in the expected change set. |
| Review | Supply the actual film with audio, silent playback option, close-ups, six transfer results, issue list, timing and storage measurements, full revision manifest and reproduction commands. Record Todd’s verdict against the exact film hash. |

Defer caching optimizations, native alpha replacement and a visual editor. Prevent stale output now by using isolated run directories and checking manifest identity before playback. Later cache keys must include all transitive inputs, rigs, artwork, tools, profiles, compiler, schedule, audio, cues and render settings. Test a changed dependency and a corrupted entry. A failed capture must never fall back to an old success.

### Delivery order for Claude

1. **PR A** — baseline harness, capability inventory, schema, three runnable fixtures and failing tests. Include a clean-checkout integration command that stages candidate code.
2. **PR B** — Astra owns native attention and transfer probes, verified contract subset and adapter smoke test. Report blockers with clips before expanding control count.
3. **PR C** — start the legacy manifest prototype alongside A. After the native probes, complete the deterministic compiler, mixer, profiles, timeline manifest, trace preview and Node/Remotion integration. Demonstrate neutral parity and visible non-neutral output.
4. **PR D** — editorial revision test, complete contact matrix, performance regressions, necessary face and acting controls, and quality film. Track any deferred ENG-FACE or ENG-IK scope separately.
5. Follow tracker ownership rules, regenerate STATUS.md from tracker.json and preserve the current distinction between partial, built and done. Never mark a creative decision approved on Todd’s behalf. Keep rollback available through the legacy path. Stop before full episode animation until Todd approves the film.

## Diagnostic files

The accompanying reach-evidence folder contains the temporary RML patch, baseline and candidate command files and the candidate screenshots t0 through t3 plus final. Apply the patch only in an isolated copy of the duck project using patch -p1 from that directory. Run each command file in its own project directory so the filenames cannot collide. Compare decoded RGBA per corresponding frame. Do not commit the diagnostic patch into the generator-backed rig.

## Evidence reviewed

- Todd’s supplied draft, “Performance Engine: start plan”, 15 December 2026.
- [Tracker and handoff](https://github.com/Jad-KMC/cartoon/tree/main/docs/episodes/ep01_tracker) and [Screenplay 2](https://github.com/Jad-KMC/cartoon/blob/main/docs/episodes/ep01_screenplay.md).
- [Dozlo rig](https://github.com/Jad-KMC/cartoon/blob/0795ce1ad829ec120603ed6c20d71fb21eac468b/rive-projects/koala/scene.rml) and [Dippa rig](https://github.com/Jad-KMC/cartoon/blob/c214db2524b245544069ba2f28b8a00a31d4e6c1/rive-projects/duck/scene.rml). Inspect objects 0:222, 0:223 and 0:232 and their keyed tracks.
- [Accepted pipeline](https://github.com/Jad-KMC/cartoon/tree/fb18c1afd1ba0edc2f3f03b07a747f8700f13a83/remotion-studio) including package.json, src/lib/rig.ts, src/lib/rhubarb.ts, src/types/episode.ts, src/components/RivePuppet.tsx, EpisodeComposition.tsx, scripts/capture.cjs, scripts/ownership.cjs and PIPELINE.md.
