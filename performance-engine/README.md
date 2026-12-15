# Performance engine

Pure TypeScript that turns acting instructions into per-sample rig inputs and a
frame manifest for the Koala & Duck Rive rigs. It has no Rive or Remotion runtime
dependencies. Plan and acceptance criteria: [`docs/performance_engine/FINAL_PLAN.md`](../docs/performance_engine/FINAL_PLAN.md).
Work is tracked in the Ep 1 tracker (`ENG-*`, `ART-EYES`), not here.

```sh
cd performance-engine
npm ci
npm test          # stages the legacy oracle, builds, runs every test
```

`npm test` needs the accepted pipeline commit `fb18c1a` and the rig commits in
git (`git fetch origin production/pipeline production/milo production/pip`).

## What is here (PR A + the manifest prototype)

| Part | File | Status |
| --- | --- | --- |
| Rig inventory from the RML | `../tools/rig_inventory.py` → `contract/inventory/*.json` | Generated at koala 0795ce1, duck c214db2 |
| Rig contract (channels, status, ranges, signs, evidence) | `contract/rig-contract.json` → `../docs/performance_engine/RIG_CONTRACT.md` | Discrete channels verified; every continuous control proposed |
| Schema v1 + validator + timing | `src/schema.ts` | Done |
| Transforms (world, rig-local, screen, mirror) | `src/transform.ts` | Done, matches RivePuppet |
| Capture passes, either transfer direction | `src/passes.ts` | Done |
| Frame manifest planner | `src/manifest.ts` | Legacy route byte-identical to fb18c1a |
| Native results record (by sample id) | `src/results.ts` | Done; format to agree with Astra |
| Fixtures: drawing, interruption, handoff + 19 failing variants | `fixtures/` | Done |
| Mixer, timing profiles, personas | — | Blocked on the native probes (Todd, Dec 15) |

## How it fits the pipeline

- **Legacy route.** A scene without performance fields plans exactly as
  `rig.ts` `tick()`/`captures()` and `capture.cjs` `commands()` do at fb18c1a:
  same samples, data, filenames, command bytes, frame lookup and ownership
  lookups. The tests run the accepted pipeline's own code (`scripts/stage-oracle.sh`)
  as the oracle, so this cannot drift unnoticed.
- **Performance route.** Optional scene fields beside the keyframes:
  `performanceVersion`, `seed`, `markers`, `propOwners`, `performances`.
  Times are integer milliseconds; an event spans `[start, end)`; a start is
  `{atMs}` or `{after, offsetMs}` (a marker's time or an event's end).
  Samples are the 12 Hz grid plus every key, event, ease, contact, speech and
  cue boundary. A frame shows the latest sample due by its time, so a boundary
  shows from the first display frame at or after it and never snaps back.
  Events that fall between display frames are reported.
- **Modes.** `production` accepts only verified rig controls, `probe` accepts
  wired ones, `plan` accepts proposed ones. Today every fixture validates in
  `plan` mode and is refused in `production` with a diagnostic naming the
  scene, actor, event, field and fix. Nothing is dropped silently, and
  unsupported emotions are never mapped to happy.
- **Capture passes.** Each actor's timeline is cut where it starts receiving a
  prop; a recipient segment depends on the donor segments overlapping the
  contact window. Passes are ordered by dependency, so props can pass either
  way in one scene. Every pass replays its actor from 0 ms (the state machine
  has history) and screenshots only its own segment. Overlapping opposite
  transfers are rejected (`E_PASS_CYCLE`).
- **Native results** are a separate record keyed by sample id
  (`ownership`, measured `sockets`), read with `ownershipAt` / `socketAt`.
  `fromLegacyOwnership` wraps today's `ownership.json`.

## Checking candidates

`scripts/production-qa.sh` (repo root) keeps the pinned mode as the default.
`--candidate koala=… duck=… pipeline=… engine=…` stages commits or local
directories (tree digest recorded, uncommitted files included), prints the
loaded versions, fails on a missing or mismatched candidate, and runs this
package's tests before the Rive checks. `--stage-only` stops after staging.
