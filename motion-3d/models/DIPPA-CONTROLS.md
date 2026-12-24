# Dippa version 10 (Dec 23, 2026)

Todd's "last change", 10:25 PM ET: the satchel sits just barely in front of the arm, and in the default pose the arm hangs near the body instead of resting on the satchel.

- The satchel's usual place (`slide` 0) is 12 degrees further to the front (`opt.satchelAt` 34, was 46). A `slide` value from version 9 or older now needs +12 to land on the same spot.
- The satchel-side arm hangs by the body, `opt.armOut` .15 (was .33). It touches the bag from about `slide` +1.
- Wing shape, thumb, head and bill are unchanged.

`source/dippa.js` replaces version 9's: same `buildDippa(T,art,opt)`, `userData.rig`, `userData.setFace(cam,f)`. `mk.py` puts it together from version 3 (`before-dippa-3d-v3.js`), `satchel.js`, `wing.js`, `wingmesh.js` and `arms.js`; run it inside `source/`.

## The satchel: `dippa.userData.satchel`
Set these each frame before `setFace`, which applies them.

| Setting | What it does |
|---|---|
| `slide` | degrees around the body from the usual place. -33 = middle of the belly, +48 = back on the hip. The satchel-side arm stays by the body until the bag touches it (about +1), then lifts and lies over it. Keep to -28 to +48 for shots. |
| `grip` | 0 (normal): the arm hangs. 1: the left hand is laid on the bag and rides with it, for a moment where Dippa moves it on purpose. |
| `lift` | raises or lowers it (small, about -.2 to .3) |
| `open` | 0 to 1, the flap. |
| `off` | 0 worn to 1 off. Runs the whole move: right hand lifts the strap over the head, bag comes round to the front, strap drops under it, both hands hold it. Run it backwards to put it on. 2.6 to 3 seconds looks right. |
| `reach` | 0 to 1, right hand goes into the open bag (use with `off`=1 and `open`=1) |
| `held` | where the bag is when off: `position`, `quaternion`, in the hip's space (ground is y = -rig.HIP) |
| `ground` | 0 to 1, strap lies on the ground behind the bag instead of hanging |
| `hands` | false: both wings ignore the bag |
| `free` | true: you place `group` yourself. Set `off`=1 first. For another parent (the ground, a log, Dozlo), add `satchel.group` to it and set its scale. Both wings let go. |
| `inside` | an empty group on the bag's floor for things Dippa finds |

`rig.bag` still swings the bag from its top, as before.

## Hands: `dippa.userData.hands[1]` (left) and `[-1]` (right)
Set before `setFace`.

| Setting | What it does |
|---|---|
| `open` | 0 to 1, the thumb feather spreads away |
| `close` | 0 to 1, thumb and feather tips fold together over the palm. .85 holds a flower stem. |
| `hold` | an empty group between thumb and feathers. Add a small prop to it and it stays in the hand. |
| `gap` | read only: distance between the thumb and the feather it meets |

The hands close by themselves on the strap and the bag when the satchel comes off. See `viewer/index.html` for a palm-out pose and a flower kept upright.

## Arms
`arms.js` finds the smallest shoulder lift that keeps the wing out of the bag. The wing joint works on top. The hanging arm is set by `opt.armBack` .20 and `opt.armOut` .15, the other wing by `opt.otherArmBack` .20 and `opt.otherArmOut` .14 (radians). Keep the two "back" values equal. `userData.autoRest=false` plus `userData.restHand(0..1)` still drives the bend by hand.

## Limits
- The strap gets longer while it goes over the head, as in a cartoon. It is not cloth.
- While the strap drops past the bag (`off` about .7 to .8) it passes close to the hands.
- The bag standing on the ground with `ground`=1 was viewed from two angles. `free` has not been tried. Check either before a shot uses it.
- Version 4 was run with act.js in the clearing (../dippa-3d-v4-check/). Versions 5 to 10 have not been.

## Added in version 11
- `hands[s].point` 0..1: the front feather straightens and the rest fold away. Leave `close` at 0 while pointing; the back of the wing is the clean side to show.
- The strap loop is smaller once the satchel is off.
