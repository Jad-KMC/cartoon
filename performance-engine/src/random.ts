// Seeded variation. Every random decision comes from its own stream, keyed by the
// canonical encoding of (algorithm, seed, scene, actor, stream name, occurrence).
// Reordering instructions, adding another actor's events, changing the worker count
// or the native sample rate never rerolls an existing decision, because no stream is
// shared and nothing is drawn in sample order.

import {canonical, sha256} from './hash';

export const RANDOM_ALGORITHM = 'sha256-mulberry32/v1';

export interface StreamKey {seed: number; scene: string; actor: string; stream: string; occurrence: number}

/** A deterministic generator of floats in [0, 1) for one stream. */
export function stream(key: StreamKey): () => number {
  let a = parseInt(sha256(canonical({algorithm: RANDOM_ALGORITHM, ...key})).slice(0, 8), 16) >>> 0;
  return () => {
    // mulberry32
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One float in [lo, hi) from a stream's first draw. */
export function draw(key: StreamKey, lo = 0, hi = 1) {
  return lo + (hi - lo) * stream(key)();
}
