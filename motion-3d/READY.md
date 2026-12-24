# 3D moves for Episode 1: start here

Dozlo and Dippa in 3D on a plain stage, one move at a time, so Todd can judge every move of Episode 1 before any scene is built.

- `NEWS.md`: changes made during the night. Check it after each push.
- `LISTS.md`: every move, split into Astra's list and Claude's list.
- `models/`: the characters. **Never edit these.** Dozlo is locked by Todd (Dec 23, 10:20 PM ET). Dippa is version 10 and may be replaced overnight by a file with the same name and the same controls, so keep nothing about a move inside the model.
- `stage.js`: puts poses on the models, plans planted footsteps, solves eyes, heads and hands. `props.js`: plain stand-in props and set pieces.
- `moves/claude/`, `moves/astra/`: one or more moves per file. Files load in name order. Each side writes only in its own folder.
- `moves/claude/000-examples.js`: a worked example for each character.
- `tools/film.cjs`: makes contact sheets and films.

## See a move
```
node tools/film.cjs sheet A1p,P9d 8          # one row of 8 frames per move -> out/sheet.jpg
node tools/film.cjs sheet P10p 12 6 t=1,2 view=60,10,1.6 w=640   # one stretch, from the side, closer, bigger
node tools/film.cjs mp4 P10p                 # out/P10p.mp4
```
Needs Playwright with Chromium (or `CHROME=/path/to/Chrome`) and ffmpeg for mp4.

## Write a move
```js
defineMove({
 id:'P10p', list:'astra', who:'p', title:'Knock, three taps', scenes:[1], dur:4.5,
 note:'Anything Todd should know, in one plain sentence.',
 setup(k){ return {door:k.door(.6,0)} },        // once; props go under k.root (the makers in props.js do that)
 cam:{e:[0,1,4.6], t:[0,.6,0], fov:26},          // or a function of t; e = camera, t = what it looks at
 pose(t,k,b){ return {p:{...}, d:{...}} },       // one or both characters. ONLY from t: no state, no clock, no Math.random
 after(t,k,b){ }                                 // optional: put props in hands, after the bodies are posed
})
```
Leave out what doesn't move; the defaults are a still, breathing stand. `P0` and `D0` in `stage.js` list every setting.
World units: ground is y = 0, x is right, z is toward the camera, yaw 0 faces the camera. Dippa is 1.19 tall, Dozlo 1.55.

**Both:** `x z yaw`, `feet` (from `k.walk` or `k.stand`; default is standing), `look` (a world point: eyes go first, the head follows by itself), `head` [down, left, tilt] added on top, `gx gy lid happy brow`.

**Dippa:** `floor` (height of what she stands on), `hop`, `crouch` 0..1, `lean`, `roll`, `sway`, `jaw` 0..1, `browTilt`, `cheek`, `tail`, `bag` (the satchel's settings), `handL handR` {open, close}, `wL wR` {ab out, fwd forward, tw twist, reach: world point for the spot between thumb feather and wing tips, k: how much, face: the body-space direction the wing's broad side turns to, spin, tip:true to aim the very tip}. `k.reach[1|-1]` tells how far a reach had to stretch: 1 is the wing's own length, keep it under 1.35.
Left and right are the character's own. The satchel hangs on her left. Todd's rules: the wing keeps its full shape, never squashed or noodly; `W.scale` in the reach is a stretch, so keep reaches within the wing's length. Her satchel and hand controls are in `models/DIPPA-CONTROLS.md`.

**Dozlo:** `hip hipR chest` (his units), `L R` (hands in his chest's space), `LP RP` (where elbows point), `LT RT` (hand turn), `curlL curlR spread`, `reachL reachR` (a world point for where thumb and finger meet) with `kL kR` 0..1, `open wide` (mouth), `tilt`. Todd's rules: his look is locked, nothing on his head follows the camera, thumbs face forward at rest, he crouches with his knees and keeps his back straight.

**Helpers in `k`:** `walk` + `waddle` (Dippa) or `amble` (Dozlo) for planted steps; `ss lin bump keys spring` for timing; `blinkAt`, `talk`; `dippaTip(1|-1)`, `dippaHold(1|-1)`, `dippaBill()`, `dozloGrip(1|-1)`, `dozloCrown()` for places on the bodies, valid in `after`.

## What good looks like
- Slow and calm; the show is for two-year-olds. Dozlo is slow and heavy. Dippa is small and quick.
- Anticipation, the action, a settle, then a real hold of at least half a second. A move starts and ends in the default stand unless the story says otherwise.
- Planted feet never slide (the ground has marks every half unit). Held things touch the hand in every frame and never jump at pick-up or put-down. Nothing passes through a body, bag or prop.
- Eyes lead, then the head, then the body. No constant bobbing: idle is breathing and blinks.
- Check every move as a sheet from the front, then from the side (`view=70,5,1.3`), then as a film.
- Then `node tools/check.cjs clip <ids>`, `feet` and `jump`: nothing deeper than about .02, no slides, no skips.
