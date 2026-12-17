/**
 * Drifting red gum leaf (Scenes 3, 4).
 * Falls with deterministic side-to-side sway and slow turn, settling EXACTLY on `end` at `endSec`.
 */
import { clamp, mulberry32, type FxBaseState } from './prng';

export interface DriftingLeafConfig {
  id: string;
  kind: 'driftingLeaf';
  seed: number | string;
  startSec: number;
  endSec: number;
  /** Optional time after which the settled leaf fades out/hides. If omitted, stays settled. */
  hideAfterSec?: number;
  start: [number, number];
  end: [number, number];
  /** Horizontal sway amplitude in screen px (default 75). */
  swayPx?: number;
  /** Number of sway cycles over the fall (default 2.2). */
  swayCycles?: number;
  /** Final resting rotation in degrees (default 0). */
  endRotation?: number;
  /** Base scale (default 1.0). */
  scale?: number;
  /** Optional prop sprite path under public/assets/ (e.g. "props/ep01/red_leaf.png"). */
  spritePath?: string;
  zIndex?: number;
}

export interface DriftingLeafState extends FxBaseState {
  progress: number; // 0 before start, 0..1 falling, 1 settled
  settled: boolean;
}

export function driftingLeafAt(cfg: DriftingLeafConfig, sec: number): DriftingLeafState {
  const baseScale = cfg.scale ?? 1;
  const endRot = cfg.endRotation ?? 0;

  if (sec < cfg.startSec) {
    return {
      x: cfg.start[0],
      y: cfg.start[1],
      rotation: endRot,
      scale: baseScale,
      opacity: 0,
      visible: false,
      progress: 0,
      settled: false,
    };
  }

  if (cfg.hideAfterSec !== undefined && sec > cfg.hideAfterSec) {
    return {
      x: cfg.end[0],
      y: cfg.end[1],
      rotation: endRot,
      scale: baseScale,
      opacity: 0,
      visible: false,
      progress: 1,
      settled: true,
    };
  }

  const dur = Math.max(1e-6, cfg.endSec - cfg.startSec);
  const t = clamp((sec - cfg.startSec) / dur, 0, 1);

  if (t >= 1) {
    return {
      x: cfg.end[0],
      y: cfg.end[1],
      rotation: endRot,
      scale: baseScale,
      opacity: 1,
      visible: true,
      progress: 1,
      settled: true,
    };
  }

  const rng = mulberry32(cfg.seed);
  const phase = rng() * Math.PI * 2;
  const swayDir = rng() < 0.5 ? -1 : 1;
  const swayAmp = (cfg.swayPx ?? 75) * (0.85 + rng() * 0.3);
  const cycles = cfg.swayCycles ?? 2.2;
  const spinDeg = (rng() < 0.5 ? -1 : 1) * (25 + rng() * 20);

  // Envelope starts smoothly at 0 and tapers to EXACTLY 0 at t = 1 so end point is exact.
  const envelope = Math.sin(Math.PI * t) * Math.pow(1 - t, 0.55);
  const swayAngle = phase + t * cycles * Math.PI * 2;

  // Vertical ease: gentle float near top and soft deceleration right before landing
  const yEase = t - 0.08 * Math.sin(Math.PI * 2 * t) * (1 - t);
  const xBase = cfg.start[0] + (cfg.end[0] - cfg.start[0]) * t;
  const yBase = cfg.start[1] + (cfg.end[1] - cfg.start[1]) * yEase;

  const swayX = swayDir * Math.sin(swayAngle) * swayAmp * envelope;
  const bobY = Math.cos(swayAngle * 2) * (swayAmp * 0.14) * envelope;

  // Gentle banking tilt tied to horizontal velocity + slow turn that settles to endRot
  const tilt = swayDir * Math.cos(swayAngle) * 32 * envelope;
  const turn = spinDeg * (1 - t) * Math.sin(Math.PI * t);
  const rotation = endRot + tilt + turn;

  // Quick gentle fade-in over first 5% of fall
  const opacity = clamp(t / 0.05, 0, 1);

  return {
    x: xBase + swayX,
    y: yBase + bobY,
    rotation,
    scale: baseScale,
    opacity,
    visible: true,
    progress: t,
    settled: false,
  };
}
