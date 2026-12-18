# Section 13 · Dozlo walking away: judge Gemini's CP8 rear art, keep what works, build the view

**Fresh chat? Read [README.md](README.md) first (2 minutes), then only this file.** No AI image generation in this
section (Todd's rule: Astra doesn't generate images). Editing existing pixels in code is fine (see "Allowed art work").

- **Goal (Todd, Dec 18):** "Gemini has failed on all fronts." Take over CP8 (Dozlo's rear three-quarter, walking away
  up the trail). Judge every piece Gemini made, throw out what doesn't help, and end with a rear view that reads as
  Dozlo walking away, or a short exact list of what art is still missing.
- **Moves / scenes:** V2 rear three-quarter for Dozlo (`P3-REAR34`, Dozlo half), walking away up the trail in
  scenes 4 and 11. Tracker art row: `ART-DOZLO-VIEWS`.
- **Branch:** `astra/dozlo-rear34` from the latest `main`. **Output folder:** `docs/native/dozlo-rear34/`.
- **Ids (reserved, free on both rigs today):** view-model `0:170`–`0:179`, objects `0:94000`–`0:94999`. Section 10
  (Dippa views) uses the duck rig only, so you can run alongside it.

## Gemini's CP8 work (the thing you are judging)

PR #91, branch `origin/gemini/ep01-world-kit-cp8-dozlo-rear34` (commits on top of main: `efb2f64` v1, `63aedf6` v2, and `7fc61e9` **redo_v2**, pushed after this file was written).
**Judge redo_v2 first:** it is Gemini's newest and cleanest attempt (shorter grey legs, rounded rump, tail tuft,
sleeves with paws), but it is still a square-on back view, so point 1 below still applies.
**Do not merge or check out that branch.** Read its files with `git show <ref>:<path>` or copy single files into your
branch with `git checkout origin/gemini/ep01-world-kit-cp8-dozlo-rear34 -- <path>` once you've decided to keep them.

| File (under `world-kit/characters/dozlo/rear_34/`) | Size | Gemini's claim |
| --- | --- | --- |
| `parts/head_rear_34.png` | 414×284 | back of head, both ear backs, no face |
| `parts/torso_rear_34.png` (v1) | 360×419 | cardigan back; v1 shows a grey seat/bottom under the hem |
| `parts/torso_rear_34_v2.png` | 360×419 | v2: hem with a fluffy tail tuft, no bottom |
| `parts/sleeve_rear_34_near.png`, `_far.png` | 148×242 | sleeves with the fair-isle band |
| `parts/leg_rear_34_near.png`, `_far.png` (v1) | 136×228 | legs with alpha-faded bottoms |
| `parts/foot_rear_34_near.png`, `_far.png` (v1) | 118×132 | tiny heel blobs |
| `parts/leg_foot_rear_34_near_v2.png`, `_far_v2.png` | 148×286 | v2: one-piece leg + foot |
| `parts.json`, `fit_preview.png`, `fit_preview_v2.png` | | assembly, uses `hand_relaxed.png` |
| `parts/*_redo_v2.png` (head, torso, sleeve near/far, leg near/far) | | redo_v2: rounded rump + tail, sleeved paws, one-piece legs with feet |
| `fit_preview_redo_v2.png`, updated `parts.json` | 660×860 | redo_v2 assembly |
| `world-kit/review/CP8/review.png`, `review_v2.png`, `review_redo_v2.png`, `review.json` | | Gemini's review boards |

Claude's first look (confirm or overrule each point natively; these are leads, not verdicts):

1. **It is a straight back view, not a rear three-quarter.** Head, torso and legs are drawn square-on and left-right
   symmetric. Brief 2 asked for "walking away, toward screen left" with a sliver of cheek. Decide whether a straight back
   view is good enough for a walk-away up the trail (it may be, at trail distance); say so with a frame, don't assume.
2. **v2 was fitted to a stock photo of a man** (`review_v2.png`, right side). The v2 legs are long, human-proportioned
   and widen toward the ankle. Dozlo has short stubby legs (`reference-sheets/koala_turnaround_master.jpg`). Likely
   discard. That photo must not end up in the repo or in any of your sheets.
3. **v1 torso** has a grey bottom bulging under the hem. Likely discard in favour of v2.
4. **Head:** ears are flat grey discs stuck on a featureless oval. Compare with the rig's ear art
   (`rive-projects/koala/assets/dozlo_34_earL.png`, `dozlo_34_earR.png`) and head shape (`head_blank_34.png`).
5. **Sleeves** sit outside the torso silhouette in the fit previews (they read as stuck-on tubes). Check whether this
   is only Gemini's pivots or the art.
6. v1 legs/feet: faded bottoms and tiny feet; probably useless.

## Read only these

- This folder's README, this file.
- Gemini's CP8 files above (via `git show`), `world-kit/characters/dozlo/front/` and `side/` (CP6/CP7, merged, same
  painter: use for style and scale comparison only), `world-kit/characters/dozlo/mirror_check*.png`.
- Rig: `rive-projects/koala/` (`production.rml.in`, `build_koala.py`, `assets/`, `check_milo.py`).
- Reference: `reference-sheets/koala_turnaround_master.jpg`, `koala_rig_body_limbs_34.jpg`, `koala_side_profile_rig.jpg`.
- Parts format: `docs/handoffs/gemini/schemas/dippa-parts.schema.json` (Dozlo pivots: `neck`, `shoulderL/R`,
  `elbowL/R`, `hipL/R`, `kneeL/R`, `ankleL/R`).
- How section 10 judged Dippa's views (copy the method): `docs/native/dippa-views/CLAUDE_HANDOFF.md`.

Don't search the rest of the repo. Don't touch `performance-engine/`, `remotion-studio/`, the duck rig, or other
`world-kit/` folders.

## Step 1 · Judge every file (must do, even if you stop here)

For each file in the table, give one verdict: **keep** (use as is), **fix** (usable after a free edit you name),
or **discard** (with the reason in one line). Test each against:

- **Character:** reads as Dozlo from behind next to the turnaround: big round grey head, fluffy ear backs (grey, no
  pale inner ear from behind), teal knit cardigan with the cream fair-isle band at the same scale as the three-quarter
  `torso_stand.png`, no buttons from behind, short stubby grey legs, a small tail tuft is fine.
- **Scale:** head width within 3 % of `head_blank_34.png` at the rig's scale; leg length vs torso height within 10 % of
  the rig's three-quarter legs (`leg_left.png`/`leg_right.png`) at the same scale.
- **Clean cut:** straight alpha, no white/dark fringe, no detached fragments (connected components at alpha ≥ 32, same
  test as section 10), no faded-out edges where a joint must overlap.
- **Joints:** pivots inside the art; sleeves and legs overlap the torso enough to rotate ±20° without a gap.
- **Style:** soft outline, gentle shading, light from the upper left, matches the rig's painted parts.

Write the table to `docs/native/dozlo-rear34/VERDICT.md` and make `verdict-sheet.jpg`: each Gemini file as a numbered
tile on mid grey with its verdict, plus the rig's three-quarter Dozlo and the turnaround at the same scale.

## Step 2 · Build the best rear set from keepers and existing art (free)

### Allowed art work

Crop, mask, scale, mirror, recolour, clone/heal small areas, join two pieces, trim a hem, remove a pale inner ear, cut a
leg shorter, and reuse any rig asset in `rive-projects/koala/assets/` (for example the ear art with the pale inner filled
grey for ear backs, `hand_relaxed.png`, `foot_left/right.png`, `leg_left/right.png`). Script it (Python/PIL is fine) and
commit the script next to the output so it can be re-run. **Not allowed:** any AI image generation or paid API, and
painting new detail by hand-tuned pixels where a real drawing is needed. If a part can't be made this way, stop on that
part and list it (name, size, pivots, what it must show) for a later art pass.

### Output

- New files only, never overwrite Gemini's: `world-kit/characters/dozlo/rear_34/parts/<part>_v3.png` for anything you
  edited; copy kept files across unchanged.
- `world-kit/characters/dozlo/rear_34/parts.json` pointing only at the chosen files, with pivots you measured.
- `fit_preview_v3.png` unmasked, beside the rig's three-quarter Dozlo at the same scale.
- Don't bring across `review_v2.png`, the v1 torso, or anything you discarded. `python3 world-kit/tools/check_kit.py`
  must pass.

## Step 3 · Native rear view on the koala rig (only if step 2 gives a full set)

- A `view` number control on the koala rig in your id block, same numbering as Dippa: 0 = current three-quarter
  (default, byte identical), 3 = rear three-quarter. Other values do nothing yet (front/side come later). One artboard,
  a separate view group switched by `view`, as section 10 decided for Dippa.
- In view 3: face controls do nothing (list them in `controls.json` notes); `calmIdle` and breath keep working; walk
  (`locomotionState` = 1) works if the legs allow; ears may keep their lift.
- **Clips (3–5 s each):** rear hold with breath; walking away (moving up and toward screen left, scaling down slightly
  is fine for the test); a 34 → rear turn that hides the swap (head-first or 2–3 frame squash). One contact sheet with
  the 34 and rear views side by side at the same scale (head widths within 3 %).

If step 2 can't produce a full set, skip step 3 and say exactly which parts block it.

## Checks before showing Todd

README closing list (verify both rigs, default regression byte for byte, cold replay identical). A test pattern that
snaps between extremes is not the real motion: the walk clip must be the real walk.

## Don't

Generate images, merge or edit Gemini's branch, mark anything verified, change `performance-engine/` or the adapters,
touch the duck rig, or touch `production-qa.sh` without saying so.

## Finish

README closing list, plus:

- `docs/native/dozlo-rear34/VERDICT.md`, `verdict-sheet.jpg`, the art script, `controls.json` (empty array if you
  stopped after step 2), clips, `CLAUDE_HANDOFF.md` (what was kept, what was thrown out, what Todd should look at,
  whether PR #91 can be closed).
- Tracker: `ART-DOZLO-VIEWS` (rear part) and `P3-REAR34` (Dozlo half) via `python3 scripts/ep01_tracker.py log`;
  commit only `items/` and `log/`.
- PR against `main` titled `Astra 13: Dozlo rear view from CP8 salvage`.
