import {DIPPA_EYE_RADII} from './dippa-eyes';

// PIPE-BIND for Dippa's approved production attention (PR #27, section 2).
// Port of make_frame in tools/native/dippa_attention.py; parity is tested against
// scripts/fixtures/dippa-attention-parity.json. Semantic channels come from the
// performance engine (gaze screen space, lids 0..1 closure, brows -1..1, anatomical L/R).

/** Approved production brow height (source px). Native default 0 keeps legacy frames. */
export const BROW_DROP = 16;
const EXPRESSION = {0:'open', 2:'worried', 3:'sleepy'} as const;
const PUPILS = ['farPupilX','farPupilY','nearPupilX','nearPupilY'] as const;
const round6 = (v:number) => Math.round(v * 1e6) / 1e6 + 0;
const clamp = (v:number, lo:number, hi:number) => Math.min(hi, Math.max(lo, v));

/** The approved per-eye gaze envelope: circular linear interpolation of the kit radii. */
export function envelope(r:readonly number[], x:number, y:number):[number, number] {
  const n = r.length;
  const k = ((Math.atan2(y, x) * n / (2 * Math.PI)) % n + n) % n;
  const i = Math.floor(k) % n;
  const d = r[i] + (r[(i + 1) % n] - r[i]) * (k - Math.floor(k));
  const s = d / Math.max(1, Math.hypot(x, y));
  return [x * s, y * s];
}

/** Rig-space gaze (positive = rig right / down) to the four pupil offsets for an emotion state. */
export function pupils(emotionState:number, gx:number, gy:number) {
  const expr = EXPRESSION[emotionState as keyof typeof EXPRESSION];
  const out:Record<string, number> = {};
  for (const side of ['far','near'] as const) {
    let [x, y] = expr ? envelope(DIPPA_EYE_RADII[expr][side], gx, gy) : [0, 0];
    // The sleepy envelope includes area under the painted lid: limit upward travel along the same ray.
    if (expr === 'sleepy' && y < 0) {
      const s = Math.min(1, 8 * Math.min(1, Math.hypot(gx, gy)) / -y);
      x *= s; y *= s;
    }
    out[side + 'PupilX'] = round6(x);
    out[side + 'PupilY'] = round6(y);
  }
  return out;
}

/**
 * Lower Dippa's semantic attention channels to native data. Called only on the
 * performance route; data already holds bind() values plus 1:1 channels (lidL/R, browL/R)
 * and the adapter-owned gazeX/gazeY.
 */
export function lowerDippa(data:Record<string, number>, flipX:boolean) {
  const out:Record<string, number> = {...data};
  const emotion = data.emotionState ?? 0;
  const attends = emotion in EXPRESSION;   // giggle and the legacy blink bypass attention
  if ('gazeX' in data || 'gazeY' in data) {
    const gx = clamp(data.gazeX ?? 0, -1, 1), gy = clamp(data.gazeY ?? 0, -1, 1);
    delete out.gazeX; delete out.gazeY;
    Object.assign(out, pupils(emotion, flipX ? -gx : gx, gy));
  }
  for (const lid of ['lidL','lidR'] as const)
    if (lid in data) out[lid] = attends ? Math.round(20 * clamp(data[lid], 0, 1)) : 0;
  for (const brow of ['browL','browR'] as const)
    if (brow in data) out[brow] = attends ? round6(clamp(data[brow], -1, 1)) : 0;
  out.browDrop = BROW_DROP;
  // Head (wired, not verified): pitch -> native headTilt (positive down); turn -> headYaw from the
  // original three-quarter (-1) toward the frontal bill (0). She has no drawing past frontal.
  if ('headPitch' in data) { delete out.headPitch; out.headTilt = round6(clamp(data.headPitch, -1, 1)); }
  if ('headTurn' in data) {
    const turn = flipX ? -data.headTurn : data.headTurn;
    delete out.headTurn; out.headYaw = round6(-1 + clamp(turn, 0, 1));
  }
  for (const p of PUPILS) if (p in out && !attends) out[p] = 0;
  return out;
}
