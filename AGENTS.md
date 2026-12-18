# Koala & Baby Duck — Project Instructions

This repository houses the **Koala & Baby Duck** (**Milo** & **Pip**, set in **Wattle Creek**) preschool animated series production pipeline.

## Required Reading Before Editing Rigs or Scripts
- `docs/CHARACTER_BIBLE.md` — Locked character identities, voices, personalities, and world rules.
- `docs/PROJECT_HANDOFF_AND_EPISODE_PLAN.md` — 15-episode roadmap, ViewModel APIs, and production pipeline.
- `docs/rive_2d_puppet_rigging_guide.md` — Rive CLI `1.14+` RML rules, mesh math, and visual QA requirements.

## Verification
Always verify both Rive projects before committing changes:
```bash
rive rive-projects/koala --verify
rive rive-projects/duck --verify
```

## Episode 1 work
Before any Episode 1 animation or prep work, read `docs/episodes/ep01_tracker/HANDOFF.md`. Claim items in `docs/episodes/ep01_tracker/items/<ID>.json` and add a log entry with `python3 scripts/ep01_tracker.py log` when you stop. Never commit the generated `tracker.json` or `STATUS.md`.
