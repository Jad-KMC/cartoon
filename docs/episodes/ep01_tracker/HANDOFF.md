# Episode 1 tracker — how to pick up and hand off

Every agent working on Episode 1 animation or prep starts and ends here.

- **Source of truth:** [`tracker.json`](tracker.json). One row per pose, background, prop, effect, pipeline task or prep step.
- **Readable summary:** [`STATUS.md`](STATUS.md), generated from the JSON. Never edit it by hand.
- **Visual tracker (Todd's view):** https://claude.ai/artifact/QpEqabGj89FLgszZWkBAz9 — a dashboard that reads an uploaded copy of `tracker.json`.
- **Script it tracks:** [`../ep01_screenplay.md`](../ep01_screenplay.md) (Screenplay 2, 13 scenes, 9:17).

## Statuses

| Status | Meaning |
| --- | --- |
| `done` | Finished and checked in an Ep 1 render or by Todd. |
| `built` | Exists and passed rig QA, but not yet checked inside an Ep 1 scene. |
| `partial` | Started, or something usable exists but needs more work. |
| `in_progress` | Someone is working on it now. Must have an `owner`. |
| `todo` | Not started. |
| `blocked` | Waiting on another item or a decision. Say on what in `notes`. |

Only Todd moves an item to `done` when it is a creative call (look of a pose, a background). Technical items can be marked `done` with evidence in `where`.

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

Use the existing id patterns: `D-`/`P-` existing rig actions, `P1-` foundational, `P2-D-`/`P2-P-` character acting, `P3-` views, `BG-`, `PR-` props, `FX-` effects, `PIPE-`, `PREP-`. List every scene number the item is needed in, so the scene view stays honest. Prefer reusable capabilities over one-off animations (Todd, Dec 15): build grips, attachment points and balance poses, and assemble specific moments like Dippa on Dozlo's head from them.
