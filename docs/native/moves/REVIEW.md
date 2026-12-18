# Episode 1 Move Review Checklist

One 3–5 s native probe clip per `built` or `partial` Episode 1 move (30 fps, staging koala `x=486` / duck `x=810` at scale `0.8`).

- **Plan check:** `cd remotion-studio && npm run plan:moves`
- **Capture (Astra, per move):** `node scripts/capture.cjs src/episodes/moves/<ID>.json --mode=probe`
- **Review reel (Remotion):** `npm run render:moves` (`MoveReel` composition — plays all 32 moves in order with `<ID>` burned in the top-left corner) · native reel: [MoveReel.mp4](../probe-round/MoveReel.mp4)

| id | clip | Todd pass/fail | notes |
|---|---|---|---|
| `D-IDLE` | [D-IDLE.mp4](../probe-round/moves/D-IDLE.mp4) (4.0 s) |  | Dozlo calm standing idle (`mixer.calm`). |
| `D-WALK` | [D-WALK.mp4](../probe-round/moves/D-WALK.mp4) (4.0 s) |  | Dozlo calm walk (`x=486 -> 646`, `walk_calm`). |
| `D-WAVE` | [D-WAVE.mp4](../probe-round/moves/D-WAVE.mp4) (4.0 s) |  | Dozlo wave. |
| `D-POINT` | [D-POINT.mp4](../probe-round/moves/D-POINT.mp4) (4.0 s) |  | Dozlo point. |
| `D-CROUCH` | [D-CROUCH.mp4](../probe-round/moves/D-CROUCH.mp4) (4.0 s) |  | Dozlo crouch. |
| `D-HUG` | [D-HUG.mp4](../probe-round/moves/D-HUG.mp4) (4.0 s) |  | Dozlo hug (gum tree hug). |
| `D-BLINK` | [D-BLINK.mp4](../probe-round/moves/D-BLINK.mp4) (4.0 s) |  | Dozlo slow blink. |
| `D-YAWN` | [D-YAWN.mp4](../probe-round/moves/D-YAWN.mp4) (4.0 s) |  | Dozlo yawn (`yawn: true`). |
| `D-REACH` | [D-REACH.mp4](../probe-round/moves/D-REACH.mp4) (4.5 s) |  | Dozlo reach, hold, and release (built-in feather). |
| `D-FACE` | [D-FACE.mp4](../probe-round/moves/D-FACE.mp4) (4.5 s) |  | Dozlo faces: open, laugh, worried, sleepy. |
| `P-IDLE` | [P-IDLE.mp4](../probe-round/moves/P-IDLE.mp4) (4.0 s) |  | Dippa calm standing idle (`mixer.calm`). |
| `P-HOP` | [P-HOP.mp4](../probe-round/moves/P-HOP.mp4) (4.0 s) |  | Dippa bouncy hop. |
| `P-FLAP` | [P-FLAP.mp4](../probe-round/moves/P-FLAP.mp4) (4.0 s) |  | Dippa flutter / flap. |
| `P-WAVE` | [P-WAVE.mp4](../probe-round/moves/P-WAVE.mp4) (4.0 s) |  | Dippa wave. |
| `P-POINT` | [P-POINT.mp4](../probe-round/moves/P-POINT.mp4) (4.0 s) |  | Dippa point. |
| `P-GIGGLE` | [P-GIGGLE.mp4](../probe-round/moves/P-GIGGLE.mp4) (4.0 s) |  | Dippa giggle. |
| `P-BLINK` | [P-BLINK.mp4](../probe-round/moves/P-BLINK.mp4) (4.0 s) |  | Dippa blink. |
| `P-DABBLE` | [P-DABBLE.mp4](../probe-round/moves/P-DABBLE.mp4) (4.0 s) |  | Dippa dabble (tail up, beak down). |
| `P-GRAB` | [P-GRAB.mp4](../probe-round/moves/P-GRAB.mp4) (4.5 s) |  | Dippa grab and release (built-in block). |
| `P-FACE` | [P-FACE.mp4](../probe-round/moves/P-FACE.mp4) (4.5 s) |  | Dippa faces: open, giggle, worried, sleepy (satchel). |
| `P1-GAZE` | [P1-GAZE.mp4](../probe-round/moves/P1-GAZE.mp4) (4.5 s) |  | Independent eye gaze left/right and up/down (both, `gazeLock`). |
| `P1-HEAD` | [P1-HEAD.mp4](../probe-round/moves/P1-HEAD.mp4) (4.5 s) |  | Head turn and tilt: Dozlo drawn front/3-4 turn + Dippa yaw/tilt. |
| `P1-VIEWER` | [P1-VIEWER.mp4](../probe-round/moves/P1-VIEWER.mp4) (4.0 s) |  | Look toward viewer (both, `gazeLock`). |
| `P1-SIT` | [P1-SIT.mp4](../probe-round/moves/P1-SIT.mp4) (5.0 s) |  | Sit down and stand up (Dozlo only; Dippa seated rig pending). |
| `P1-SEATED` | [P1-SEATED.mp4](../probe-round/moves/P1-SEATED.mp4) (4.5 s) |  | Seated idle and breathing (Dozlo `mixer.calm`; Dippa seated rig pending). |
| `P1-LEAN` | [P1-LEAN.mp4](../probe-round/moves/P1-LEAN.mp4) (4.5 s) |  | Lean forward and back (both). |
| `P1-GRIP` | [P1-GRIP.mp4](../probe-round/moves/P1-GRIP.mp4) (5.0 s) |  | General grip and release: Dippa steps in and hands feather to Dozlo (`reach` + `give`). Plan warning `W_REACH_UNLEARNED` (koala R goal at 2050 ms >35 px from either measured koala.R.standing socket; extrapolated aim); unresolved reach probe worst 27.8 px. |
| `P1-ATTACH` | [P1-ATTACH.mp4](../probe-round/moves/P1-ATTACH.mp4) (4.5 s) |  | Tracked prop attachment sockets on both rigs (pencil + feather). Unresolved reach probe worst 16.4 px. |
| `ENG-IK` | [ENG-IK.mp4](../probe-round/moves/ENG-IK.mp4) (4.5 s) |  | Reach to a point (IK) on both rigs. Unresolved reach probe worst 15.9 px. |
| `P2-D-DRAW` | [P2-D-DRAW.mp4](../probe-round/moves/P2-D-DRAW.mp4) (4.5 s) |  | Dozlo seated drawing stroke with held pencil. Reach probe reached worst 2.1 px. |
| `P2-D-EARLIFT` | [P2-D-EARLIFT.mp4](../probe-round/moves/P2-D-EARLIFT.mp4) (4.0 s) |  | Dozlo ear lift / ear wiggle (E9 already approved in PR #63; probe placeholder until `earR`/`earL` action is exposed in schema). |
| `P2-P-TILT` | [P2-P-TILT.mp4](../probe-round/moves/P2-P-TILT.mp4) (4.0 s) |  | Dippa curious head tilt (`look_at` up/down pitch). |

## Skipped moves

- **Already `done`:** `P-WADDLE` (Todd approved Move A1 on Dec 17).
- **Not built yet / awaiting Todd's reference video (`status: "todo"`):** `P1-LOOKDOWN`, `P1-SURPRISE`, `P1-THINK`, `P1-SAD`, `P1-TWOHAND`, `P2-D-SNIFF`, `P2-D-EAT`, `P2-D-HEADSHAKE`, `P2-D-EAR`, `P2-D-TOOLS`, `P2-D-WET`, `P2-D-SUPPORT`, `P2-D-SLEEPSIT`, `P2-D-FOLD`, `P2-P-KNOCK`, `P2-P-SHAKE`, `P2-P-SCRATCH`, `P2-P-SATCHEL`, `P2-P-LEAN`, `P2-P-FLUTTER`, `P2-P-SLEEPSTAND`, `P2-P-FOOT`, `P2-P-BOUNCE`, `P2-P-WINGBEAK`, `P3-OPP34`, `P3-FRONT`, `P3-REAR34`, `P3-REAR`, `P3-SIDE`, `P3-TRANS`.
