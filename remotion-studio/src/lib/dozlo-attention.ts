import {DOZLO_EYE_RADII} from './dozlo-eyes';
import {envelope} from './dippa-attention';

// PIPE-BIND for Dozlo's production attention (PR #31, section 3).
// Port of pose() in tools/native/dozlo_production.py; parity is tested against
// scripts/fixtures/dozlo-attention-parity.json. The rig applies the front drawing's
// eye registration itself, so the same offsets serve both views.

const EXPRESSION = {0:'open', 2:'worried'} as const;   // sleepy and laugh keep their swaps
const round6 = (v:number) => Math.round(v * 1e6) / 1e6 + 0;
const clamp = (v:number, lo:number, hi:number) => Math.min(hi, Math.max(lo, v));
const smooth = (u:number) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

/** Dozlo's two drawn views: headYaw below 0.5 selects front, at or above selects right three-quarter. */
export const DOZLO_YAW = {front:0, three_quarter:1} as const;
export type DozloView = keyof typeof DOZLO_YAW;
/** Ease the lids shut before and open after each held swap (ms). */
export const SWAP_RAMP_MS = 150;

/**
 * Lid closure (0..20) that covers a view swap. Astra's rule: both lids at 20 on the last old
 * and the first new drawing. holdMs is at least one native sample interval on each side.
 */
export function swapLid(ms:number, crossings:readonly number[], holdMs:number) {
  let lid = 0;
  for (const c of crossings) {
    const d = c > ms ? c - ms : ms - c;      // ms before the crossing still shows the old drawing
    const v = d <= holdMs ? 20 : Math.round(20 * smooth(1 - (d - holdMs) / SWAP_RAMP_MS));
    lid = Math.max(lid, v);
  }
  return lid;
}

/** Rig-space gaze to the four pupil offsets for an emotion state. */
export function dozloPupils(emotionState:number, gx:number, gy:number) {
  const expr = EXPRESSION[emotionState as keyof typeof EXPRESSION];
  const out:Record<string, number> = {};
  for (const side of ['far','near'] as const) {
    const [x, y] = expr ? envelope(DOZLO_EYE_RADII[expr][side], gx, gy) : [0, 0];
    out[side + 'PupilX'] = round6(x);
    out[side + 'PupilY'] = round6(y);
  }
  return out;
}

export interface DozloAt {flipX:boolean; view:DozloView; swapLid:number}

/** Lower Dozlo's semantic attention to native data (performance route only). */
export function lowerDozlo(data:Record<string, number>, at:DozloAt) {
  const out:Record<string, number> = {...data};
  const emotion = data.emotionState ?? 0;
  const attends = emotion in EXPRESSION;
  if ('gazeX' in data || 'gazeY' in data) {
    const gx = clamp(data.gazeX ?? 0, -1, 1), gy = clamp(data.gazeY ?? 0, -1, 1);
    delete out.gazeX; delete out.gazeY;
    Object.assign(out, dozloPupils(emotion, at.flipX ? -gx : gx, gy));
  }
  for (const lid of ['lidL','lidR'] as const)
    out[lid] = attends ? Math.max(Math.round(20 * clamp(data[lid] ?? 0, 0, 1)), at.swapLid) : 0;
  for (const brow of ['browL','browR'] as const)
    if (brow in data) out[brow] = attends ? round6(clamp(data[brow], -1, 1)) : 0;
  out.headYaw = DOZLO_YAW[at.view];
  // Head pitch (wired, not verified) -> native headTilt (positive down). His turn is the drawn view.
  if ('headPitch' in data) { delete out.headPitch; out.headTilt = round6(clamp(data.headPitch, -1, 1)); }
  return out;
}
