# Episode 1 tracker — how to pick up and hand off

Every agent working on Episode 1 animation or prep starts and ends here.

- **Source of truth:** [`tracker.json`](tracker.json). One row per pose, background, prop, effect, pipeline task or prep step.
- **Readable summary:** [`STATUS.md`](STATUS.md), generated from the JSON. Never edit it by hand.
- **Visual tracker (Todd's view):** https://claude.ai/artifact/QpEqabGj89FLgszZWkBAz9 — a dashboard that reads an uploaded copy of `tracker.json`.
- **Script it tracks:** [`../ep01_screenplay.md`](../ep01_screenplay.md) (Screenplay 2, 13 scenes, 9:17).

## Dippa production attention · December 16, 2026

[PR #27](https://github.com/Jad-KMC/cartoon/pull/27) completes Astra section 2. Todd approved the gaze, blinks, lowered brows and frontal bill. Preserve the production duck generator and both speech libraries on main. Claude’s next step is PIPE-BIND using the [approved handoff](../../native/dippa-attention/CLAUDE_HANDOFF.md) and [nine native controls](../../native/dippa-attention/controls.json). Set `browDrop=16` throughout the shot. The five shared items still include Dozlo or integration work. ENG-TEST remains gated.

## Dippa production speech · December 16, 2026

Todd approved [Samantha with exact rest](../../native/speech/native-dippa-range-say-rest-winner.mp4). PR #22 merged.
The [production handoff](../../native/speech/CLAUDE_HANDOFF_2026-12-16_PRODUCTION.md) covers the separate rig PR, [production render](../../native/speech/production-dippa-samantha.mp4) and the remaining decisions.
Preserve this duck generator and its speech assets when bringing in later rig work. ENG-FACE and ART-EYES remain partial.
PR #23 records the transfer, viewer gaze, painted blink preview and mixer release decisions. Refresh the visual tracker from the merged tracker.json.

## Dozlo drawn-head candidate · December 16, 2026

Todd rejected both large warp sweeps. Prior approvals for `blink.mp4`, `talk.mp4` and the original still sheet (`head.jpg`) stand.
New candidate on `astra/dozlo-drawn-turn` (`rive-projects/koala/scene.rml`): original front and screen-right 3/4 drawings with small local mesh motion, a swap during closed lids and two spoken lines. Evidence: `docs/native/dozlo-drawn-turn/turn.mp4`, `comparison.mp4`, `views.jpg`.
Todd review pending; no control verified or promoted. `P1-HEAD`, `ART-EYES`, `ENG-FACE` and `ENG-PROBE-ATTN` stay partial. Claude should refresh the dashboard later.

## Statuses

| Status | Meaning |
| --- | --- |
| `done` | Finished and checked in an Ep 1 render or by Todd. |
| `built` | Exists and passed rig QA, but not yet checked inside an Ep 1 scene. |
| `partial` | Started, or something usable exists but needs more work. |
| `in_progress` | Someone is working on it now. Must have an `owner`. |
| `todo` | Not started. |
| `blocked` | Waiting on another item or a decision. Say on what in `notes`. |

Two optional fields: `lead` is who the agreed plan gives the work to (`Claude`, `Astra`, `Claude + Astra`, `Todd`), which is not the same as a claim in `owner`. `depends` lists the ids an item waits on; `STATUS.md` shows the ones not yet built or done under "Waits on".

Only Todd moves an item to `done` when it is a creative call (look of a pose, a background). Technical items can be marked `done` with evidence in `where`.

## The quality-test gate (Todd, Dec 15)

`ENG-TEST`, a 40-second scene with the real rigs, must be passed by Todd before anyone starts full Ep 1 scene animation. Until then, work on P1 rig inputs, the `ENG-` engine items, P2/P3 capabilities, backgrounds, props, effects and pipeline. The beats are in `ENG-TEST`'s notes.

## The performance engine

The `ENG-` track is our own TypeScript layer between the episode JSON and `rig.ts` `bind()`. It turns acting instructions (`action`, `target`, `emotion`, `intensity`, `gesture`, `duration`, `seed`) into per-frame rig inputs: layered body/head/eyes/face/paws, eyes-then-head-then-body timing, seeded variation, and per-character personality profiles. Every output stays overridable by hand. It is plain code, so it can be built in the cloud while rig inputs are added on a machine with Rive. It can only drive inputs the rigs expose, so it grows with P1. Not tracked for Ep 1: the visual episode editor, an AI director/shot planner, and Blender for special shots.

### Who does what (final plan, Todd approved Dec 15)

The acceptance criteria live in [`../../performance_engine/FINAL_PLAN.md`](../../performance_engine/FINAL_PLAN.md); this tracker is the only task list.

- **Claude (cloud):** compiler, adapters, frame manifest (`ENG-MANIFEST`), QA harness and candidate mode (`ENG-QA`), schema (`ENG-SCHEMA`), and the layered eye art (`ART-EYES`, Dippa first, then Dozlo).
- **Astra (Mac, Rive):** RML, generators and all native evidence, starting with the two probes `ENG-PROBE-ATTN` (attention) and `ENG-PROBE-XFER` (prop transfer).
- **Todd:** creative calls, including the 3/4 viewer pose, and the `ENG-TEST` verdict.
- Todd released the mixer hold on December 16 per PR #23. Its mixer and personality tracker updates are on that branch. Native checks that can't run in the cloud are marked pending, never replaced by preview output.

## When you start

1. Read `STATUS.md` and the last entry of `log` in `tracker.json`. Its `next` field is where to pick up.
2. Pick items, set them to `in_progress` and put your thread or branch name in `owner`. Commit that change first, so the next agent sees it is taken.
3. Rig work happens on `production/milo` (Dozlo, legacy id `koala`) and `production/pip` (Dippa, legacy id `duck`); pipeline work on `production/pipeline`. Keep the legacy rig ids. Rive CLI 1.14.1 needs a machine with real graphics; it does not run in the cloud container.

## When you stop

1. Update every item you touched: `status`, `where` (branch + commit or file path), `next` (the very next concrete step), `notes`, `updated` (date). Clear `owner` if you are not continuing.
2. Add one entry to the end of `log`: `date`, `who` (agent + thread name), `did`, `next`.
3. Run `python3 scripts/ep01_tracker.py status`. It fails on unknown statuses, duplicate ids, bad scene numbers or an `in_progress` row with no owner, and rewrites `STATUS.md`.
4. Commit `tracker.json` and `STATUS.md` together.
5. If you have the claude.ai artifact tools, refresh the dashboard: `upload_asset` the new `tracker.json` to artifact `c0daac90-42af-4f95-aafd-07399d4a7016`, then `db_write` an `update` on `datasets/items`, `datasets/scenes` and `datasets/log`, setting `source.url` to the new `/_blob/…` url and `updated: {at, by}`. If you can't, say so in your handoff so the next agent does it.

## Adding items

Use the existing id patterns: `D-`/`P-` existing rig actions, `P1-` foundational, `ENG-` performance engine, `P2-D-`/`P2-P-` character acting, `P3-` views, `BG-`, `PR-` props, `FX-` effects, `PIPE-`, `PREP-`. List every scene number the item is needed in, so the scene view stays honest. Prefer reusable capabilities over one-off animations (Todd, Dec 15): build grips, attachment points and balance poses, and assemble specific moments like Dippa on Dozlo's head from them.
