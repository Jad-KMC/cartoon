# Missing grip art — section 4

Section 4 stopped before implementation per Todd: **no art generation**.

## Confirmed missing

No prebuilt 9-key closure banks for either actor are present in production assets:

- `duck_body0.png` … `duck_body8.png`
- `duck_front0.png` … `duck_front8.png`
- `koala_body0.png` … `koala_body8.png`
- `koala_front0.png` … `koala_front8.png`

Checks: no matching front keys in production assets, no `body0` in `build/native/matrix`, and no Drive search match.

## Existing base cuts

- Duck: `wing_arm_grip.png`, `wing_arm_grip_thumb_front.png`
- Koala: `hand_grip.png`, `hand_grip_thumb_front.png`

`remotion-studio/scripts/grip-keys.cjs` derives the 9 body and front keys from these cuts by inverse sampling the same field. It was **not** run.

## Request

Provide the existing **approved** grip key bank (body0..8 and front0..8 for both actors). No new drawings. Left mirror remains untested.
