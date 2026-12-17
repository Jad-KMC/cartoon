# Section 7 · Capture timing and Dozlo's ear lift

**Fresh chat? Read [README.md](README.md) first (2 minutes), then only this file.** Don't search the whole repository.

- **Start:** after section 6 (PR #56) merges.
- **Branch:** `astra/capture-timing` from the latest `main`. **Output folder:** `docs/native/capture-timing/`.
- **Reserved ids:** view-model `0:90`–`0:99`, objects `0:75000`–`0:79999` (free on both rigs today).

## Goal

Section 6 found why Dozlo swayed fast while drawing: in Rive CLI 1.14.1 every `data` write in the capture command stream
also advances the native clock (about 7 extra 60 Hz ticks per display frame when 7 bindings change). Anything
time-based in the rig (idle loops, one-shots like `tailWag`, sit and stand, blinks) then runs at the wrong speed
whenever the engine changes many controls. The calm idle hides it for idles, but every timed move will hit it. Make
native time exact, then do the one small rig move left from section 6.

## A. Measure and fix native time (required)

The stream is written by `serialize()` in `performance-engine/src/manifest.ts` (Claude owns that file; don't edit it):
for each sample, `advance <dt>ms`, then one `data k=v` line per changed control, then `advance 0ms`, then `screenshot`.

1. **Measure** on both rigs: native ticks added per `data` line, per `advance 0ms`, and whether it depends on the
   value, the control type or the number of lines. Use a one-shot with a known length (Dozlo `sit_down`, 36 frames at
   60 fps; Dippa `tailWag`, 2 s) as the clock.
2. **Find the cleanest fix** in this order, and stop at the first that works:
   a. a CLI form that writes several bindings without advancing time (one batched line, a flag, or `advance 0ms`
      placement);
   b. a fixed per-write cost the serializer can subtract from the next `advance`;
   c. anything else, written up with the evidence.
3. **Write the proposal** for Claude in `docs/native/capture-timing/PROPOSAL.md`: the exact stream that keeps native time
   equal to display time, with a 10-line before/after example. Claude changes `serialize()`. You may prototype the
   change in a scratch copy of the stream, but don't commit changes to `performance-engine/` or `capture.cjs`.
4. **Evidence:** one 10 s clip per rig where many controls change every frame (gaze sweep + reach + lean) while an idle
   loop and a one-shot run, before and after the fix, with the one-shot's measured length printed. Pass: the one-shot
   takes its keyed length within 1 display frame, and the idle loop period matches its keys.

## B. Dozlo ear lift (move E9, skipped in section 6)

Small lift and settle per ear for both head views (`dozlo_34_earL/R.png`, `dozlo_front_earL/R.png`). Tune the ear pivots
per view so the ear rotates from its base, not its centre. Inputs `earL`, `earR` (0..1 lift, anatomical sides) in your
id range. Review clip `E9.mp4`: both ears lift and settle, then each alone, in both head views. Pass: no gap or
seam at the ear base.

## Don't

Touch `performance-engine/`, `remotion-studio/src/`, `capture.cjs`, the contract, eyes, lids, brows, mouth or bill.
Don't mark anything verified. Don't change section 6's calm idles.

## Close

README closing list. Tracker items: `ENG-QA` (note for A), `P2-D-EARLIFT` (B). PR against main from `astra/capture-timing`.
