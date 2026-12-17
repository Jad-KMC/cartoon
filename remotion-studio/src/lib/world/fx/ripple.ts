/**
 * Expanding, fading water ripple (Scenes 5, 11).
 * Expands from a point (x, y) at startSec with flat-water elliptical perspective.
 */
import { clamp, mulberry32, type FxBaseState } from './prng';

export interface RippleConfig {
  id: string;
  kind: 'ripple';
  seed: number | string;
  startSec: number;
  /** Total ripple expansion duration in seconds (default 1.5). */
  durationSec?: number;
  x: number;
  y: number;
  /** Maximum horizontal radius in screen px (default 95). */
  maxRadius?: number;
  /** Vertical-to-horizontal ellipse aspect ratio (default 0.34). */
  aspectY?: number;
  /** Number of concentric rings (default 2). */
  ringCount?: number;
  /** Optional water mask image under public/assets/ to clip ripples to water surface. */
  maskPath?: string;
  zIndex?: number;
}

export interface RippleRingState {
  radiusX: number;
  radiusY: number;
  opacity: number;
  strokeWidth: number;
}

export interface RippleState extends FxBaseState {
  progress: number;
  rings: RippleRingState[];
}

export function rippleAt(cfg: RippleConfig, sec: number): RippleState {
  const dur = Math.max(1e-6, cfg.durationSec ?? 1.5);
  const aspectY = cfg.aspectY ?? 0.34;
  const ringCount = Math.max(1, Math.round(cfg.ringCount ?? 2));

  if (sec < cfg.startSec || sec >= cfg.startSec + dur) {
    return {
      x: cfg.x,
      y: cfg.y,
      rotation: 0,
      scale: 1,
      opacity: 0,
      visible: false,
      progress: sec < cfg.startSec ? 0 : 1,
      rings: [],
    };
  }

  const rng = mulberry32(cfg.seed);
  const maxR = (cfg.maxRadius ?? 95) * (0.92 + rng() * 0.16);
  const progress = clamp((sec - cfg.startSec) / dur, 0, 1);

  const rings: RippleRingState[] = [];
  for (let k = 0; k < ringCount; k++) {
    const delay = k * 0.22;
    const localT = (progress - delay) / Math.max(0.1, 1 - delay);
    if (localT <= 0 || localT >= 1) continue;
    // Ease-out expansion: fast initial spread, calm slow dissipation
    const spread = 1 - Math.pow(1 - localT, 2.1);
    const rx = 6 + spread * maxR;
    const ry = rx * aspectY;
    const fadeIn = clamp(localT / 0.08, 0, 1);
    const fadeOut = Math.pow(1 - localT, 1.4);
    const opacity = fadeIn * fadeOut * (0.78 - k * 0.15);
    rings.push({
      radiusX: rx,
      radiusY: ry,
      opacity,
      strokeWidth: Math.max(1.2, 3.2 * (1 - localT * 0.6)),
    });
  }

  const maxOp = rings.reduce((m, r) => Math.max(m, r.opacity), 0);

  return {
    x: cfg.x,
    y: cfg.y,
    rotation: 0,
    scale: 1,
    opacity: maxOp,
    visible: rings.length > 0,
    progress,
    rings,
  };
}
