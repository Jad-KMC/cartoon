# Episode 1 tracker — how to pick up and hand off

Every agent working on Episode 1 animation or prep starts and ends here.

- **Source of truth:** one file per item in [`items/`](items/) (`items/<ID>.json`), one file per handoff in [`log/`](log/), and [`meta.json`](meta.json) for statuses, tracks and scenes.
- **Generated, never committed:** `tracker.json` (all of it in one file, for the dashboard) and `STATUS.md` (readable summary). `python3 scripts/ep01_tracker.py status` writes both; `.gitignore` keeps them out of git.
- **Visual tracker (Todd's view):** https://claude.ai/artifact/QpEqabGj89FLgszZWkBAz9 — a dashboard that reads an uploaded copy of the generated `tracker.json`.
- **Script it tracks:** [`../ep01_screenplay.md`](../ep01_screenplay.md) (Screenplay 2, 13 scenes, 9:17).

## Why it is split (no more tracker merge conflicts) · December 18, 2026

The old single `tracker.json` plus the generated `STATUS.md` made nearly every branch conflict with every other one. Now two branches only collide if they change the same field of the same item, which is a real clash worth a look.

- Never commit `tracker.json` or `STATUS.md`. Never edit an old `log/` file; add a new one.
- Don't add dated news sections to this file. Put news in a log entry (`did` / `next`). This file holds the rules only.
- A branch made before the split still edits the old `tracker.json`. When it merges `main`, git reports a modify/delete conflict on that file. Fix it once:
  ```bash
  git show HEAD:docs/episodes/ep01_tracker/tracker.json > /tmp/old-tracker.json
  git rm -q --cached docs/episodes/ep01_tracker/tracker.json docs/episodes/ep01_tracker/STATUS.md
  python3 scripts/ep01_tracker.py absorb /tmp/old-tracker.json --base "$(git merge-base HEAD MERGE_HEAD)"
  git add docs/episodes/ep01_tracker && git commit --no-edit
  ```
  `absorb --base` copies only the items and log entries the branch itself changed, field by field.

## Statuses

| Status | Meaning |
| --- | --- |
| `done` | Finished and checked in an Ep 1 render or by Todd. |
| `built` | Exists and passed rig QA, but not yet checked inside an Ep 1 scene. |
| `partial` | Started, or something usable exists but needs more work. |
| `in_progress` | Someone is working on it now. Must have an `owner`. |
| `todo` | Not started. |
| `blocked` | Waiting on another item or a decision. Say on what in `notes`. |

Two optional fields: `lead` is who the agreed plan gives the work to (`Claude`, `Astra`, `Claude + Astra`, `Todd`), which is not the same as a claim in `owner`. `depends` lists the ids an item waits on; the generated `STATUS.md` shows the ones not yet built or done under "Waits on".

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

1. Run `python3 scripts/ep01_tracker.py status`, then read the generated `STATUS.md`. Its "Last handoffs" section shows the newest `log/` entries; their `next` field is where to pick up.
2. Pick items, set them to `in_progress` in `items/<ID>.json` and put your thread or branch name in `owner`. Commit that change first, so the next agent sees it is taken.
3. Rig work happens on `production/milo` (Dozlo, legacy id `koala`) and `production/pip` (Dippa, legacy id `duck`); pipeline work on `production/pipeline`. Keep the legacy rig ids. Rive CLI 1.14.1 needs a machine with real graphics; it does not run in the cloud container.

## When you stop

1. Update every item file you touched (`items/<ID>.json`): `status`, `where` (branch + commit or file path), `next` (the very next concrete step), `notes`, `updated` (date). Clear `owner` if you are not continuing. Edit only the fields you mean to change.
2. Add a log entry as its own file: `python3 scripts/ep01_tracker.py log --who "<agent> · <thread or branch>" --did "..." --next "..."`.
3. Run `python3 scripts/ep01_tracker.py check`. It fails on bad JSON, unknown statuses, duplicate ids, bad scene numbers or an `in_progress` item with no owner.
4. Commit only `items/`, `log/` (and `meta.json` if you changed scenes or tracks). Never commit `tracker.json` or `STATUS.md`.
5. If you have the claude.ai artifact tools, refresh the dashboard: run `python3 scripts/ep01_tracker.py status`, then `upload_asset` the generated `tracker.json` to artifact `c0daac90-42af-4f95-aafd-07399d4a7016`, then `db_write` an `update` on `datasets/items`, `datasets/scenes` and `datasets/log`, setting `source.url` to the new `/_blob/…` url and `updated: {at, by}`. If you can't, say so in your handoff so the next agent does it.

## Adding items

Create `items/<ID>.json` with every field listed in an existing item (optional `order` sets its place inside its track). Use the existing id patterns: `D-`/`P-` existing rig actions, `P1-` foundational, `ENG-` performance engine, `P2-D-`/`P2-P-` character acting, `P3-` views, `BG-`, `PR-` props, `FX-` effects, `PIPE-`, `PREP-`. List every scene number the item is needed in, so the scene view stays honest. Prefer reusable capabilities over one-off animations (Todd, Dec 15): build grips, attachment points and balance poses, and assemble specific moments like Dippa on Dozlo's head from them.
