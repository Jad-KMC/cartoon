# Astra, overnight Dec 23 to 24: 36 moves for hands, wings and props

Todd is asleep and will critique every move in the morning. Read `READY.md` first, then this. Your moves are "Astra's list" in `LISTS.md`; Claude is making the other list on the same stage at the same time.

**Goal, in Todd's words:** "try and model every single animation that we will need for the entire episode. I can critique all of them when I wake up."

## Rules
- Work in a separate git worktree on branch `astra/motion-3d-hands`, started from `claude/project-thread-7yapwf`. Write only in `motion-3d/moves/astra/` and `motion-3d/astra/`. Nothing in the World Studio folders, the rigs, or production changes tonight.
- Don't edit `models/`, `stage.js`, `props.js` or `moves/claude/`. If the stage lacks something, add a helper in `moves/astra/00-helpers.js` (put it on `window`, use the names of the kit you are given) and say so in your report.
- Make each prop yourself from simple three.js shapes in the show's colors, in `moves/astra/01-props.js`: pencil, board with the drawing (the hollow, gum tree, creek, Dozlo, and an empty space beside him with a little curl), two gum leaves, red leaf, green leaf, blue pebble, yellow feather, long-handled net, cup, spoon with a huge bowl and short handle, bark boat with twig, prickly branch, wattle branch, peg. No paid art, no generated art, no downloads.
- One entry per move, with the same `id` as in the list, for example `P10p`. Give each one its hardest moment from the episode as the setting. If a move is used in clearly different ways (P21p, P3p, P22d, P27p), make each variation its own entry: `P21p-open`, `P21p-foot`, and so on. Every ID on your list needs at least one entry.
- `P9d` in `moves/claude/000-examples.js` is only a sample wave. Make your own `P9d`; yours replaces it.
- Every pose depends only on `t`. No physics, timers or random numbers. Todd's page plays these same files live, turns the camera and scrubs, so a move that only looks right in one film will fail there.

## Gemini checks your work while you go
- After you finish a move, save its film as `motion-3d/astra/films/<ID>.mp4` (`node tools/film.cjs mp4 <ID> 24 960`, then copy it from `out/`) and push it with the move, so Gemini can watch it on your branch.
- After each push, run `git fetch origin gemini/motion-3d-review`. If that branch exists, read `motion-3d/gemini-review/REVIEW.md` on it (`git show origin/gemini/motion-3d-review:motion-3d/gemini-review/REVIEW.md`). Fix the notes you agree with before going on, and write one line in your report for each note you don't. If a note is wrong about the script or the models, the script and the models win.
- Never wait for a review. If there is none, keep going.
- Also run `git fetch origin claude/project-thread-7yapwf` after each push and read `motion-3d/NEWS.md` there for changes to the stage or this brief. Merge that branch into yours when NEWS says the stage changed.

## Order
1. Core: P1, P3, P4, P6, P8, P9, P10. Commit.
2. Scenes 3 and 12: P5, P7, P11, P13, P19, P20, P27, P28. Commit.
3. The satchel: P21 in all its forms. The satchel already opens, comes off, and has an inside to put things in. Commit.
4. Creek: P15, P22, P23, P25. Commit.
5. The rest: P12, P14, P16, P17, P18, P24, P26. Commit.
6. A second pass over the weakest ones, watching each film start to end.

## Known traps
- A held prop must be placed from the hand in `after()` every frame (`k.dippaHold`, `k.dozloGrip`), and must already be exactly there on the frame it is picked up. Compare the prop's place just before and just after the hand closes; the jump should be under 0.005 units.
- Dippa's wing pinches into a thin spike if it is seen edge-on or reaches too far; the stage already turns its broad side to the front, and `face` changes that direction. Never make it depend on the camera. Bring her body to the thing (crouch, lean, step closer) so the reach stays near the wing's own length, about 0.45 units from the shoulder.
- Two hands on one prop: decide where the prop is first, then send both hands to points on it.
- P5 is the feather handover at 8:09. The red leaf handover is being filmed by another Claude thread; leave it alone.

## Finish by 6:00 AM Eastern
Push after every step above, so nothing is lost if you stop early. Then write `motion-3d/astra/REPORT.md`: a table of every ID with done, weak or missing, one honest sentence each, plus the choices you made for Todd. Don't open a pull request and don't merge anything; Claude collects your branch in the morning and puts all moves on one page.
