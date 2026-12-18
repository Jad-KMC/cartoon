# CP8 art verdict · Dozlo rear walk-away

Astra section 13, 18 Dec 2026. Reviewed the six redo_v2 paintings and both redo previews from `7fc61e9` first; then reviewed the original v1 (`efb2f64`) and v2 (`63aedf6`) blobs with `git show`. The current CP8 tip `9b53bb8` has a subsequent alias commit `f698278` that copies the redo paintings and previews over older filenames. The original paintings are judged at their original commits below. At the current tip the replaced filenames carry the corresponding redo verdict; no old painting is used in the salvage. Main `9ac174d` already contains the CP8 files, including these aliases. GitHub reports PR #91 already merged and closed. No CP8 merge or checkout was performed.

[Numbered verdict sheet](verdict-sheet.jpg) shows the original files, newest first, against native Dozlo and the turnaround. The historical v2 board's stock-photo panel is omitted.

## Individual verdicts

| # | Source (relative to rear_34/, except review/) | Verdict | Reason / permitted edit |
|---:|---|---|---|
| 1 | `parts/head_rear_34_redo_v2.png` | **keep** | Grey fluffy ear backs, no face, round silhouette, 394 px alpha width against rig 402 px (−1.99%). Slightly left-facing asymmetry; adequate at trail scale. |
| 2 | `parts/torso_rear_34_redo_v2.png` | **keep** | Recognizable teal knit, cream band and button-free back, tail on screen right. Faded lower rump requires overlapping leg pixels at all poses. |
| 3 | `parts/sleeve_rear_34_near_redo_v2.png` | **fix** | Attached paw and clean silhouette, but too long and narrower/smoother than rig sleeve; shorten and bring shoulder inward. |
| 4 | `parts/sleeve_rear_34_far_redo_v2.png` | **fix** | Clean darker sleeve and paw; shorten and tuck behind torso with adequate shoulder overlap. |
| 5 | `parts/leg_rear_34_near_redo_v2.png` | **fix** | Better rounded thigh and left-pointing heel than v2, but long flat-cut hip needs shortening and concealed overlap. |
| 6 | `parts/leg_rear_34_far_redo_v2.png` | **fix** | Similar clean grey foot, taller/wider straight cut at upper hip; shorten, register and test cut under rotation. |
| 7 | `fit_preview_redo_v2.png` | **discard** | Same-scale raw part assembly makes sweater and legs oversized relative to native head; stance still reads mainly from behind. |
| 8 | `review/CP8/review_redo_v2.png` | **discard** | Review evidence only; repeats the unrevised fit and cutouts. |
| 9 | `parts.json` (redo) | **fix** | Remeasure shoulder/hip/neck anchors and part scales; add knee anchors, point only to chosen files. |
| 10 | `review/CP8/review.json` (redo) | **discard** | Review descriptions only; claims of movement are untested. |
| 11 | `parts/head_rear_34.png` (v1) | **discard** | Original is the horizontal inverse of #1, facing the other way with the source torso; replaced by #1. |
| 12 | `parts/torso_rear_34.png` (v1) | **discard** | Prominent outlined grey seat bulges below hem; rear turn reads clumsy. |
| 13 | `parts/sleeve_rear_34_near.png` (v1) | **discard** | Smoother knit, angled outboard, missing paw; #3 has an attached paw. |
| 14 | `parts/sleeve_rear_34_far.png` (v1) | **discard** | Tube is angled away from body, missing paw; #4 fits better. |
| 15 | `parts/leg_rear_34_near.png` (v1) | **discard** | Alpha fades out across ankle, cannot hold clean articulation with #17. |
| 16 | `parts/leg_rear_34_far.png` (v1) | **discard** | Same faded ankle problem, almost identical shape. |
| 17 | `parts/foot_rear_34_near.png` (v1) | **discard** | Only 67 × 64 px at alpha ≥32 vs rig foot 105 × 122; abrupt cut. |
| 18 | `parts/foot_rear_34_far.png` (v1) | **discard** | Same tiny 67 × 64 heel blob with abrupt cut. |
| 19 | `fit_preview.png` (v1) | **discard** | Outlined grey seat, skinny legs and poorly registered heel cutouts. |
| 20 | `review/CP8/review.png` (v1) | **discard** | Review evidence only; confirms seat and limb defects next to turnaround. |
| 21 | `parts.json` (v1) | **discard** | Registers the discarded set and feet; old anatomical pairing. |
| 22 | `review/CP8/review.json` (v1) | **discard** | Superseded review descriptions. |
| 23 | `parts/torso_rear_34_v2.png` (v2) | **discard** | Rump omitted; tail hangs alone from hard hem, not enough transition into legs. |
| 24 | `parts/leg_foot_rear_34_near_v2.png` (v2) | **discard** | 274 px alpha height, long human-proportioned leg and flattened foot. |
| 25 | `parts/leg_foot_rear_34_far_v2.png` (v2) | **discard** | Same 274 px alpha height and human-shaped leg; little depth difference. |
| 26 | `fit_preview_v2.png` (v2) | **discard** | Too-long legs, sleeves outside shoulders and nearly square back. |
| 27 | `review/CP8/review_v2.png` (v2) | **discard** | Stock-photo fitting reference is human-proportioned; photo excluded from evidence. |
| 28 | `parts.json` (v2) | **discard** | Registers the historical v2 leg pair and separated arms. |
| 29 | `review/CP8/review.json` (v2) | **discard** | Superseded review descriptions. |

At the current tip, the aliases `head_rear_34.png`, `torso_rear_34_v2.png`, `sleeve_rear_34_near.png`, `sleeve_rear_34_far.png`, `leg_foot_rear_34_near_v2.png`, and `leg_foot_rear_34_far_v2.png` have the redo content of rows 1–6 respectively. The current `fit_preview_v2.png` and `review_v2.png` alias rows 7–8. Tip `parts.json` refers to the aliases and must be corrected as in row 9. Tip `review.json` is discarded review metadata.

## Quantitative preflight

All 17 distinct part paintings above have exactly one 4-connected alpha component at alpha ≥32. No detached fragments. Straight RGBA edge inspection found no black/white extreme fringe pixels in the six redo parts; v1 near foot has 14/248 semi-transparent pixels near white/black (5.65%). V1 near leg has 19/1774 (1.07%). V1 feet and ankles remain unsuitable regardless of the component result.

| Measurement | Reference | Redo v2 |
|---|---:|---:|
| Head alpha width | 402 px | 394 px (−1.99%) |
| Torso alpha height | 407 px | 398 px |
| Leg alpha height (near/far) | 205/205 px (bare rig legs) | 246/251 px (including foot) |
| Leg/torso height | 50.4% | 61.8% / 63.1% |
| Sleeve alpha height | 215 px (without paw) | 307 / 282 px (with paw) |

The newest head reads from behind with some asymmetric ear overlap, but little visible cheek. The original v1 silhouette is mirrored to the opposite direction. The newest cardigan is close in pattern scale; the arms have less visible knit grain than the native sleeve; the back-of-head right-sided light is stronger than the native upper-left light. These limitations are more noticeable in close shots than at trail distance. The supplied previews use the same raw scale for torso and head despite the native rig's .58 torso and .86 head scales. They cannot establish native proportions or motion. The salvage fit and rotation evidence assess those separately.

## Salvage outcome

[Same-scale native comparison and v3 rear fit](../../../world-kit/characters/dozlo/rear_34/fit_preview_v3.png) shows a convincing static Dozlo from behind at trail distance. The new near sleeve sits over the shoulder and the far sleeve tucks behind it. His head is 339 px wide at native scale before contact-sheet resizing, versus the rig's 346 px (−2.0%). Feet point screen left, the tail is off-centre, and the ear overlap suggests that direction; the head still lacks the cheek contour of a closer rear three-quarter. The distant static silhouette is usable as a design reference.

The four v3 limb files are scripted resizes, with a mask from the corresponding existing Rive thigh silhouette on each upper leg; the original redo head and torso are byte-identical keepers. Alpha heights at threshold 32 are 275/254 px for sleeves including paws and 203/206 px for legs including feet. The new leg/torso ratios are 51.0% and 51.8%, inside the ±10% tolerance from the 50.4% reference. All metadata pivots fall on art at alpha ≥32. Part scales are .86 head, .58 torso/sleeves and .62 legs (native mesh scale); the candidate preview composites the actual finished PNGs directly.

[Joint check](joint-check.jpg) compares the static fit to opposing ±20° swings and shows two attempted hip treatments at enlarged scale. The shortened-only redo legs expose a pointed outer hip flap at −20° and a double seam at +20°. The production-thigh crop removes the flap but exposes the faded crotch/upper-leg joint at +20°. Shoulder registration survives the tests; both sleeves overlap the torso. The body and legs in Gemini's third attempt share the same rump anatomy across three separate paintings. Cropping can conceal a cut but cannot supply the missing continuous rear pelvis contour and fur at the moving junction. The approved rig torso has a cream front belly and the discarded original CP8 torso has an outlined bulging seat. Neither supplies a correctly painted rear pelvis transition matching the new tail.

**Static fit only.** Do not use it for walking clips until the replacement hip art below clears the unmasked rotation test. The opposing-angle diagnostic is a joint check; it is not a walk animation. A native view would currently expose the defect during the real walk.

## Exact missing artwork for the next art pass

| Part / dimensions | Pivots (raw PNG pixels, origin upper-left) | Required art |
|---|---|---|
| Rear cardigan torso with continuous pelvis, 360 × 424 | neck [155,56]; shoulderL [65,125]; shoulderR [296,124]; hipL [104,362]; hipR [244,362] | Preserve redo knit pattern, hem and right-offset tail. Supply an opaque, rounded grey rear rump below the hem, with continuous centre crotch/upper thigh transition and enough opaque overlap around both hips for opposing ±20° swings. Keep the tail in front of the hips and no front belly or seat crease; replace the faded lower strip. |
| Near rear leg + foot, 163 × 212 | hipL [74,29]; kneeL [82,117]; ankleL [95,170] | Short stubby grey leg with leftward heel/toe silhouette, rounded opaque upper joint extending under the new pelvis; no straight cut or flap crossing its visible edge in the swing. Retain compatible native leg proportions. |
| Far rear leg + foot, 183 × 212 | hipR [96,29]; kneeR [101,120]; ankleR [111,170] | Matching darker far thigh and leftward foot, separately articulated under the other hip with a clean heel and complete opaque joint; check crossings and spread poses with the near leg. |

The salvaged distance head, cardigan knit, and the two edited sleeve/paw layers can be reused. If a close true rear three-quarter is required, additionally provide a 414 × 284 head with neck [207,250], the same ear-to-ear width, a screen-left sliver of cheek and a smaller far ear. Preserve the grey fluffy ear backs and avoid exposing facial features in the trail-distance rear.
