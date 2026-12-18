# Episode 1 Move Review Checklist

One 3–5 s native probe clip per `built` or `partial` Episode 1 move (30 fps, staging koala `x=486` / duck `x=810` at scale `0.8`).

- **Plan check:** `cd remotion-studio && npm run plan:moves`
- **Capture (Astra, per move):** `node scripts/capture.cjs src/episodes/moves/<ID>.json --mode=probe`
- **Review reel (Remotion):** `npm run render:moves` (`MoveReel` composition — plays all 32 moves in order with `<ID>` burned in the top-left corner)

| id | clip | Todd pass/fail | notes |
|---|---|---|---|
| `D-IDLE` | `remotion-studio/src/episodes/moves/D-IDLE.json` (4.0 s) | pending | Dozlo calm standing idle (`mixer.calm`). |
| `D-WALK` | `remotion-studio/src/episodes/moves/D-WALK.json` (4.0 s) | pending | Dozlo calm walk (`x=486 -> 646`, `walk_calm`). |
| `D-WAVE` | `remotion-studio/src/episodes/moves/D-WAVE.json` (4.0 s) | pending | Dozlo wave. |
| `D-POINT` | `remotion-studio/src/episodes/moves/D-POINT.json` (4.0 s) | pending | Dozlo point. |
| `D-CROUCH` | `remotion-studio/src/episodes/moves/D-CROUCH.json` (4.0 s) | pending | Dozlo crouch. |
| `D-HUG` | `remotion-studio/src/episodes/moves/D-HUG.json` (4.0 s) | pending | Dozlo hug (gum tree hug). |
| `D-BLINK` | `remotion-studio/src/episodes/moves/D-BLINK.json` (4.0 s) | pending | Dozlo slow blink. |
| `D-YAWN` | `remotion-studio/src/episodes/moves/D-YAWN.json` (4.0 s) | pending | Dozlo yawn (`yawn: true`). |
| `D-REACH` | `remotion-studio/src/episodes/moves/D-REACH.json` (4.5 s) | pending | Dozlo reach, hold, and release (built-in feather). |
| `D-FACE` | `remotion-studio/src/episodes/moves/D-FACE.json` (4.5 s) | pending | Dozlo faces: open, laugh, worried, sleepy. |
| `P-IDLE` | `remotion-studio/src/episodes/moves/P-IDLE.json` (4.0 s) | pending | Dippa calm standing idle (`mixer.calm`). |
| `P-HOP` | `remotion-studio/src/episodes/moves/P-HOP.json` (4.0 s) | pending | Dippa bouncy hop. |
| `P-FLAP` | `remotion-studio/src/episodes/moves/P-FLAP.json` (4.0 s) | pending | Dippa flutter / flap. |
| `P-WAVE` | `remotion-studio/src/episodes/moves/P-WAVE.json` (4.0 s) | pending | Dippa wave. |
| `P-POINT` | `remotion-studio/src/episodes/moves/P-POINT.json` (4.0 s) | pending | Dippa point. |
| `P-GIGGLE` | `remotion-studio/src/episodes/moves/P-GIGGLE.json` (4.0 s) | pending | Dippa giggle. |
| `P-BLINK` | `remotion-studio/src/episodes/moves/P-BLINK.json` (4.0 s) | pending | Dippa blink. |
| `P-DABBLE` | `remotion-studio/src/episodes/moves/P-DABBLE.json` (4.0 s) | pending | Dippa dabble (tail up, beak down). |
| `P-GRAB` | `remotion-studio/src/episodes/moves/P-GRAB.json` (4.5 s) | pending | Dippa grab and release (built-in block). |
| `P-FACE` | `remotion-studio/src/episodes/moves/P-FACE.json` (4.5 s) | pending | Dippa faces: open, giggle, worried, sleepy (satchel). |
| `P1-GAZE` | `remotion-studio/src/episodes/moves/P1-GAZE.json` (4.5 s) | pending | Independent eye gaze left/right and up/down (both, `gazeLock`). |
| `P1-HEAD` | `remotion-studio/src/episodes/moves/P1-HEAD.json` (4.5 s) | pending | Head turn and tilt: Dozlo drawn front/3-4 turn + Dippa yaw/tilt. |
| `P1-VIEWER` | `remotion-studio/src/episodes/moves/P1-VIEWER.json` (4.0 s) | pending | Look toward viewer (both, `gazeLock`). |
| `P1-SIT` | `remotion-studio/src/episodes/moves/P1-SIT.json` (5.0 s) | pending | Sit down and stand up (Dozlo only; Dippa seated rig pending). |
| `P1-SEATED` | `remotion-studio/src/episodes/moves/P1-SEATED.json` (4.5 s) | pending | Seated idle and breathing (Dozlo `mixer.calm`; Dippa seated rig pending). |
| `P1-LEAN` | `remotion-studio/src/episodes/moves/P1-LEAN.json` (4.5 s) | pending | Lean forward and back (both). |
| `P1-GRIP` | `remotion-studio/src/episodes/moves/P1-GRIP.json` (5.0 s) | pending | General grip and release: Dippa steps in and hands feather to Dozlo (`reach` + `give`). |
| `P1-ATTACH` | `remotion-studio/src/episodes/moves/P1-ATTACH.json` (4.5 s) | pending | Tracked prop attachment sockets on both rigs (pencil + feather). |
| `ENG-IK` | `remotion-studio/src/episodes/moves/ENG-IK.json` (4.5 s) | pending | Reach to a point (IK) on both rigs. |
| `P2-D-DRAW` | `remotion-studio/src/episodes/moves/P2-D-DRAW.json` (4.5 s) | pending | Dozlo seated drawing stroke with held pencil. |
| `P2-D-EARLIFT` | `remotion-studio/src/episodes/moves/P2-D-EARLIFT.json` (4.0 s) | pending | Dozlo ear lift / ear wiggle (E9 already approved in PR #63; probe placeholder until `earR`/`earL` action is exposed in schema). |
| `P2-P-TILT` | `remotion-studio/src/episodes/moves/P2-P-TILT.json` (4.0 s) | pending | Dippa curious head tilt (`look_at` up/down pitch). |

## Skipped moves

- **Already `done`:** `P-WADDLE` (Todd approved Move A1 on Dec 17).
- **Not built yet / awaiting Todd's reference video (`status: "todo"`):** `P1-LOOKDOWN`, `P1-SURPRISE`, `P1-THINK`, `P1-SAD`, `P1-TWOHAND`, `P2-D-SNIFF`, `P2-D-EAT`, `P2-D-HEADSHAKE`, `P2-D-EAR`, `P2-D-TOOLS`, `P2-D-WET`, `P2-D-SUPPORT`, `P2-D-SLEEPSIT`, `P2-D-FOLD`, `P2-P-KNOCK`, `P2-P-SHAKE`, `P2-P-SCRATCH`, `P2-P-SATCHEL`, `P2-P-LEAN`, `P2-P-FLUTTER`, `P2-P-SLEEPSTAND`, `P2-P-FOOT`, `P2-P-BOUNCE`, `P2-P-WINGBEAK`, `P3-OPP34`, `P3-FRONT`, `P3-REAR34`, `P3-REAR`, `P3-SIDE`, `P3-TRANS`.
