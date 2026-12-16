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

## Codex workflow

- For Cartoon tasks, use this repository as the local working directory, including for scratch files. Prefer the GitHub and Drive connectors below for shared project work. Keep local edits and tests here. Preserve existing uncommitted work.
- Codex owns scope, review and final decisions. Automatically delegate bounded implementation tasks such as scripts, tooling and tracker edits to DeepSeek Flash. Run from the repository root with `opencode run --model deepseek/deepseek-flash --auto "<task, exact allowed files, acceptance checks>"`. Share only necessary context. If the worker is unavailable, disclose that and continue directly where possible.
- Codex owns Rive rig and RML changes. Delegate edits only when Todd's request names the exact files and the change is narrowly scoped. Codex still reviews the resulting rigs and visual output.
- OpenCode and DeepSeek must stay within the assigned files. Do not delegate recursively, stage changes, commit, push, delete files, upload or send messages. Codex handles authorized connector actions.
- Never print, log, commit or include API keys or other secrets in worker prompts. Redact sensitive values before showing output.

### Review every worker run

1. Before delegation, record the current `git status --short` and relevant diffs, including staged changes. Preserve existing work.
2. After each run, compare `git status --short`, `git diff` and `git diff --cached` with the starting state. Inspect new files separately and investigate unexpected changes.
3. Independently run the task-specific checks and both Rive verification commands above. If a check fails, distinguish pre-existing failures from regressions. Give DeepSeek a targeted fix with the failing check or fix small issues directly. Repeat review and verification after fixes.
4. Commit only reviewed, in-scope changes after checks pass. Obtain Todd's explicit approval before pushing or deleting files, unless already granted for that action.

## Connected project sources

Use these existing sources when a task involves Cartoon Generator code, production assets, QA, or episode planning.

- [GitHub repository](https://github.com/Jad-KMC/cartoon) — use the GitHub connector to read the current code and documentation. Start with `README.md` on `main` unless the task specifies a different branch or pull request.
- [Koala & Duck Studio on Google Drive](https://drive.google.com/drive/folders/1abaAoaSop_6YxqOpigs8q1xMmNxqJZPR) — use the Google Drive connector for production assets and plans.
  - [Final character artifacts](https://drive.google.com/drive/folders/1XlgMQfyO420zOILK8Ln57Tjkbo8QmLj8)
  - [QA verification](https://drive.google.com/drive/folders/1OWVlH-nxuLRdc2siyO4HGnocnNK9Bunk)
  - [Handoff and episode plans](https://drive.google.com/drive/folders/1kyMmLm8RXmj6m-g_Wq7DE-JJTkK8HoAd) — start with `PROJECT_HANDOFF_AND_EPISODE_PLAN.md` for production status and episode planning.
