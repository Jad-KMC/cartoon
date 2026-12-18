# Episode 1 Move Review Checklist

One 3–5 s native probe clip per `built` or `partial` Episode 1 move (30 fps, staging koala `x=486` / duck `x=810` at scale `0.8`).

- **Plan check:** `cd remotion-studio && npm run plan:moves`
- **Capture (Astra, per move):** `node scripts/capture.cjs src/episodes/moves/<ID>.json --mode=probe`
- **Review reel (Remotion):** `npm run render:moves` (`MoveReel` composition — plays all 32 moves in order with `<ID>` burned in the top-left corner) · native reel: [MoveReel.mp4](../probe-round/MoveReel.mp4)

**Todd verdict (2026-12-18):** 20 approved / 12 failed. Failed moves await Todd reference videos; the two `P-GIGGLE` variants require two separate videos.

| id | clip | Todd pass/fail | notes |
|---|---|---|---|
| `D-IDLE` | [D-IDLE.mp4](../probe-round/moves/D-IDLE.mp4) (4.0 s) | PASS | Dozlo calm standing idle (`mixer.calm`). Dec 18 Todd: PASS — approved; no Todd reference video required. |
| `D-WALK` | [D-WALK.mp4](../probe-round/moves/D-WALK.mp4) (4.0 s) | FAIL | Dozlo calm walk (`x=486 -> 646`, `walk_calm`). Dec 18 Todd: FAIL — rejected; no specific defect supplied. Todd reference video required. |
| `D-WAVE` | [D-WAVE.mp4](../probe-round/moves/D-WAVE.mp4) (4.0 s) | PASS | Dozlo wave. Dec 18 Todd: PASS — approved; no Todd reference video required. |
| `D-POINT` | [D-POINT.mp4](../probe-round/moves/D-POINT.mp4) (4.0 s) | PASS | Dozlo point. Dec 18 Todd: PASS — approved; no Todd reference video required. |
| `D-CROUCH` | [D-CROUCH.mp4](../probe-round/moves/D-CROUCH.mp4) (4.0 s) | PASS | Dozlo crouch. Dec 18 Todd: PASS — approved; no Todd reference video required. |
| `D-HUG` | [D-HUG.mp4](../probe-round/moves/D-HUG.mp4) (4.0 s) | FAIL | Dozlo hug (gum tree hug). Dec 18 Todd: FAIL — Dozlo anatomical RIGHT hand turned impossibly; correct hand/wrist orientation. Todd reference video required. |
| `D-BLINK` | [D-BLINK.mp4](../probe-round/moves/D-BLINK.mp4) (4.0 s) | PASS | Dozlo slow blink. Dec 18 Todd: PASS — approved; no Todd reference video required. |
| `D-YAWN` | [D-YAWN.mp4](../probe-round/moves/D-YAWN.mp4) (4.0 s) | FAIL | Dozlo yawn (`yawn: true`). Dec 18 Todd: FAIL — rejected; no specific defect supplied. Todd reference video required. |
| `D-REACH` | [D-REACH.mp4](../probe-round/moves/D-REACH.mp4) (4.5 s) | PASS | Dozlo reach, hold, and release (built-in feather). Dec 18 Todd: PASS — approved; no Todd reference video required. |
| `D-FACE` | [D-FACE.mp4](../probe-round/moves/D-FACE.mp4) (4.5 s) | PASS | Dozlo faces: open, laugh, worried, sleepy. Dec 18 Todd: PASS — approved; no Todd reference video required. |
| `P-IDLE` | [P-IDLE.mp4](../probe-round/moves/P-IDLE.mp4) (4.0 s) | PASS | Dippa calm standing idle (`mixer.calm`). Dec 18 Todd: PASS — approved; no Todd reference video required. |
| `P-HOP` | [P-HOP.mp4](../probe-round/moves/P-HOP.mp4) (4.0 s) | PASS | Dippa bouncy hop. Dec 18 Todd: PASS — approved; no Todd reference video required. |
| `P-FLAP` | [P-FLAP.mp4](../probe-round/moves/P-FLAP.mp4) (4.0 s) | FAIL | Dippa flutter / flap. Dec 18 Todd: FAIL — rejected; no specific defect supplied. Todd reference video required. |
| `P-WAVE` | [P-WAVE.mp4](../probe-round/moves/P-WAVE.mp4) (4.0 s) | PASS | Dippa wave. Dec 18 Todd: PASS — approved; no Todd reference video required. |
| `P-POINT` | [P-POINT.mp4](../probe-round/moves/P-POINT.mp4) (4.0 s) | PASS | Dippa point. Dec 18 Todd: PASS — approved; no Todd reference video required. |
| `P-GIGGLE` | [P-GIGGLE.mp4](../probe-round/moves/P-GIGGLE.mp4) (4.0 s) | FAIL | Dippa giggle. Dec 18 Todd: FAIL — two separate versions: belly laughing; covering mouth while laughing with slightly squinted eyes. Todd reference video required. Both giggle variants need separate videos. |
| `P-BLINK` | [P-BLINK.mp4](../probe-round/moves/P-BLINK.mp4) (4.0 s) | PASS | Dippa blink. Dec 18 Todd: PASS — approved; no Todd reference video required. |
| `P-DABBLE` | [P-DABBLE.mp4](../probe-round/moves/P-DABBLE.mp4) (4.0 s) | FAIL | Dippa dabble (tail up, beak down). Dec 18 Todd: FAIL — rejected; no specific defect supplied. Todd reference video required. |
| `P-GRAB` | [P-GRAB.mp4](../probe-round/moves/P-GRAB.mp4) (4.5 s) | FAIL | Dippa grab and release (built-in block). Dec 18 Todd: FAIL — rejected; no specific defect supplied. Todd reference video required. |
| `P-FACE` | [P-FACE.mp4](../probe-round/moves/P-FACE.mp4) (4.5 s) | PASS | Dippa faces: open, giggle, worried, sleepy (satchel). Dec 18 Todd: PASS — approved (face probe passes; P-GIGGLE FAIL remains separate); no Todd reference video required. |
| `P1-GAZE` | [P1-GAZE.mp4](../probe-round/moves/P1-GAZE.mp4) (4.5 s) | PASS | Independent eye gaze left/right and up/down (both, `gazeLock`). Dec 18 Todd: PASS — approved; no Todd reference video required. Remains partial for broader requirements beyond the approved clip. |
| `P1-HEAD` | [P1-HEAD.mp4](../probe-round/moves/P1-HEAD.mp4) (4.5 s) | PASS | Head turn and tilt: Dozlo drawn front/3-4 turn + Dippa yaw/tilt. Dec 18 Todd: PASS — approved; no Todd reference video required. Remains partial for broader requirements beyond the approved clip. |
| `P1-VIEWER` | [P1-VIEWER.mp4](../probe-round/moves/P1-VIEWER.mp4) (4.0 s) | PASS | Look toward viewer (both, `gazeLock`). Dec 18 Todd: PASS — approved; no Todd reference video required. Remains partial for broader requirements beyond the approved clip. |
| `P1-SIT` | [P1-SIT.mp4](../probe-round/moves/P1-SIT.mp4) (5.0 s) | PASS | Sit down and stand up (Dozlo only; Dippa seated rig pending). Dec 18 Todd: PASS — approved for the Dozlo-only sit clip; no Todd reference video required. Dozlo-only scope; remains partial for broader requirements beyond the approved clip. |
| `P1-SEATED` | [P1-SEATED.mp4](../probe-round/moves/P1-SEATED.mp4) (4.5 s) | PASS | Seated idle and breathing (Dozlo `mixer.calm`; Dippa seated rig pending). Dec 18 Todd: PASS — approved for the Dozlo-only seated clip; no Todd reference video required. Dozlo-only scope; remains partial for broader requirements beyond the approved clip. |
| `P1-LEAN` | [P1-LEAN.mp4](../probe-round/moves/P1-LEAN.mp4) (4.5 s) | FAIL | Lean forward and back (both). Dec 18 Todd: FAIL — appears to have gotten wrong instructions; check action instructions. Todd reference video required. |
| `P1-GRIP` | [P1-GRIP.mp4](../probe-round/moves/P1-GRIP.mp4) (5.0 s) | FAIL | General grip and release: Dippa steps in and hands feather to Dozlo (`reach` + `give`). Plan warning `W_REACH_UNLEARNED` (koala R goal at 2050 ms >35 px from either measured koala.R.standing socket; extrapolated aim); unresolved reach probe worst 27.8 px. Dec 18 Todd: FAIL — something really odd with Dippa shoulder. Todd reference video required. |
| `P1-ATTACH` | [P1-ATTACH.mp4](../probe-round/moves/P1-ATTACH.mp4) (4.5 s) | PASS | Tracked prop attachment sockets on both rigs (pencil + feather). Unresolved reach probe worst 16.4 px. Dec 18 Todd: PASS — approved by Todd (Todd creative approval); no Todd reference video required. Remains built with independent reach diagnostics retained. |
| `ENG-IK` | [ENG-IK.mp4](../probe-round/moves/ENG-IK.mp4) (4.5 s) | PASS | Reach to a point (IK) on both rigs. Unresolved reach probe worst 15.9 px. Dec 18 Todd: PASS — approved by Todd (Todd creative approval); no Todd reference video required. Remains built with independent reach diagnostics retained. |
| `P2-D-DRAW` | [P2-D-DRAW.mp4](../probe-round/moves/P2-D-DRAW.mp4) (4.5 s) | FAIL | Dozlo seated drawing stroke with held pencil. Reach probe reached worst 2.1 px. Dec 18 Todd: FAIL — too much body wiggling; Dozlo should stay still, drawing arm does all the work. Todd reference video required. |
| `P2-D-EARLIFT` | [P2-D-EARLIFT.mp4](../probe-round/moves/P2-D-EARLIFT.mp4) (4.0 s) | FAIL | Dozlo ear lift / ear wiggle (E9 already approved in PR #63; probe placeholder until `earR`/`earL` action is exposed in schema). Dec 18 Todd: FAIL — wrong instructions; whole body wiggles, ear lift itself had previously been approved PR 63; preserve that historical approval; failed current placeholder. Todd reference video required. Historical PR 63 ear-lift approval stands. |
| `P2-P-TILT` | [P2-P-TILT.mp4](../probe-round/moves/P2-P-TILT.mp4) (4.0 s) | FAIL | Dippa curious head tilt (`look_at` up/down pitch). Dec 18 Todd: FAIL — needs more dramatic tilt. Todd reference video required. |

## Skipped moves

- **Already `done`:** `P-WADDLE` (Todd approved Move A1 on Dec 17).
- **Not built yet / awaiting Todd's reference video (`status: "todo"`):** `P1-LOOKDOWN`, `P1-SURPRISE`, `P1-THINK`, `P1-SAD`, `P1-TWOHAND`, `P2-D-SNIFF`, `P2-D-EAT`, `P2-D-HEADSHAKE`, `P2-D-EAR`, `P2-D-TOOLS`, `P2-D-WET`, `P2-D-SUPPORT`, `P2-D-SLEEPSIT`, `P2-D-FOLD`, `P2-P-KNOCK`, `P2-P-SHAKE`, `P2-P-SCRATCH`, `P2-P-SATCHEL`, `P2-P-LEAN`, `P2-P-FLUTTER`, `P2-P-SLEEPSTAND`, `P2-P-FOOT`, `P2-P-BOUNCE`, `P2-P-WINGBEAK`, `P3-OPP34`, `P3-FRONT`, `P3-REAR34`, `P3-REAR`, `P3-SIDE`, `P3-TRANS`.
