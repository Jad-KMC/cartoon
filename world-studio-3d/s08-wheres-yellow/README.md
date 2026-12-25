# Scene 8, "Where's yellow?", with the approved 3D moves

Review candidate 02, not production. Built December 25, 2026. It replaces 01 after Todd's note that Dozlo's arms, and Dozlo overall, looked stiff.

- `Studio.html`: the explorable scene. Play, scrub, step frames, jump to a shot, choose a camera or drag to look around. The sound is packed inside, so the file works on its own.
- `Wheres-yellow-3D.mp4`: the 57.1 second film, rendered from the same page (1920 x 1080, 30 frames a second).
- `source/`: the code added to the page (in the repository this is `world-studio-3d/s08-wheres-yellow/`).

## What it is made of

| Part | Source | Changed? |
| --- | --- | --- |
| Clearing, tree, wattle, bee, log, sprig, lighting | approved Breakfast 03 (`world-studio-review/s08-m2-continuous-v03/Review/Studio.html`) | The approved file is only read. In this copy the 2D characters are hidden, and so are the red leaf and blue pebble on the log, because Dippa now counts them inside her satchel. |
| Timing, guide voices, captions | the same Breakfast 03 | no |
| Dippa | model version 12 | no |
| Dozlo | body round 13 (locked look) | no |
| Acting | the approved Episode 1 moves (`motion-3d/`) | The move files are used as they are. The scene fits them to the real set (next section). |

## Moves by frame

| Frames | Move |
| --- | --- |
| 0 to 90 | Dozlo hugs the tree: P26d, with the slow blink from E10d |
| 90 to 234 | Dippa counts her treasures: P21p-check, with a close shot into the satchel |
| 234 to 384 | She notices something yellow (H11p) and waddles over (A1p); Dozlo walks (A10d, `R4.stride` at .69) |
| 384 to 636 | She pulls the wattle close (P1p-wattle) and meets the bee |
| 636 to 766 | She lets it spring back (P4p-release) |
| 766 to 930 | Both walk to the sprig (A1p, A10d) |
| 930 to 1268 | She picks the leaf (P3p-green) and turns it over and back (P16p); Dozlo waits and nods (B4d, H12d) |
| 1268 to 1484 | They wait (B4p), then she asks us and listens (H5p) |
| 1484 to 1713 | "Behind me? Over here?" (H14p) |

## Dozlo's small movement (new in 02)

Added on top of the approved poses by `alive()` in `scene/scene08.js`; it fades out while he walks, and no approved move file is changed.

- Weight goes from one planted foot to the other every few seconds; hips, chest and head tip against each other.
- Both arms hang with a soft elbow, different left and right, and follow the body a little late.
- Breath reaches the chest, shoulders and head. Fingers and ears move now and then.
- A small hand gesture on "Still green" and on "Give it a minute", and two smaller ones when he notices something.
- He leans in a little to see the leaf, and sways gently in the tree hug.

P18d (the itchy one) is not approved and is not used.

## What was fitted to the real set

- The real tree is thicker than the practice pole, so Dozlo's palms sit wider on it.
- The real wattle stem is a little farther away than the practice one. Dippa leans 3 degrees toward it and her wing may stretch to 1.15 (1.09 in the practice film). The bee sits on the far side of the bloom so it stays clear of her cheek.
- Her counting feather hovers about 5 cm higher and nearer to her, so it stays clear of the open satchel flap.
- The leaf is held turned toward us, so its painted faces can be seen.
- Listening after "Can YOU see anything yellow?" is stretched to keep the approved three second pause.
- Feet are set on the real sloping ground.
- Four blinks that slowed down along with a stretched move now run at normal speed.

## Rebuild

    python3 source/build.py <approved Studio.html> <motion-3d folder> Studio.html guide.m4a   # guide.m4a: Guide.wav as AAC
    node source/render.cjs Studio.html frames 3
    ffmpeg -framerate 30 -i frames/%05d.jpg -i Guide.wav -c:v libx264 -crf 23 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest Wheres-yellow-3D.mp4

`motion-3d/` is on branch `claude/project-thread-7yapwf` of the cartoon repository. `scene/engine.js` (places, joins, ground) is not tied to this scene and can carry the next ones; `scene/scene08.js` is this scene.
