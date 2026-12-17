/**
 * Single falling water drop with a small splash ("plip" off Dozlo's nose, Scene 7).
 */
import { clamp, mulberry32, type FxBaseState } from './prng';

export interface DropConfig {
  id: string;
  kind: 'drop';
  seed: number | string;
  startSec: number;
  /** Fall duration in seconds (default 0.45). */
  fallDurationSec?: number;
  /** Splash burst duration in seconds (default 0.35). */
  splashDurationSec?: number;
  start: [number, number];
  end: [number, number];
  /** Scale multiplier (default 1.0). */
  scale?: number;
  zIndex?: number;
}

export interface SplashDroplet {
  x: number;
  y: number;
  radius: number;
  opacity: number;
}

export interface DropState extends FxBaseState {
  phase: 'before' | 'falling' | 'splash' | 'done';
  splashProgress: number;
  droplets: SplashDroplet[];
}

export function dropAt(cfg: DropConfig, sec: number): DropState {
  const baseScale = cfg.scale ?? 1;
  const fallDur = Math.max(1e-6, cfg.fallDurationSec ?? 0.45);
  const splashDur = Math.max(1e-6, cfg.splashDurationSec ?? 0.35);
  const impactSec = cfg.startSec + fallDur;
  const doneSec = impactSec + splashDur;

  if (sec < cfg.startSec) {
    return {
      x: cfg.start[0],
      y: cfg.start[1],
      rotation: 0,
      scale: baseScale,
      opacity: 0,
      visible: false,
      phase: 'before',
      splashProgress: 0,
      droplets: [],
    };
  }

  if (sec < impactSec) {
    const t = clamp((sec - cfg.startSec) / fallDur, 0, 1);
    // Gravity acceleration vertically; linear horizontally
    const yEase = t * t;
    const x = cfg.start[0] + (cfg.end[0] - cfg.start[0]) * t;
    const y = cfg.start[1] + (cfg.end[1] - cfg.start[1]) * yEase;
    return {
      x,
      y,
      rotation: 0,
      scale: baseScale * (0.85 + 0.25 * t),
      opacity: clamp(t / 0.08, 0, 1),
      visible: true,
      phase: 'falling',
      splashProgress: 0,
      droplets: [],
    };
  }

  if (sec < doneSec) {
    const sp = clamp((sec - impactSec) / splashDur, 0, 1);
    const rng = mulberry32(cfg.seed);
    const count = 5;
    const droplets: SplashDroplet[] = [];
    for (let k = 0; k < count; k++) {
      const frac = k / (count - 1);
      // Fan upward from -150 deg to -30 deg with slight deterministic jitter
      const angle = (-150 + frac * 120 + (rng() - 0.5) * 14) * (Math.PI / 180);
      const speed = (28 + rng() * 22) * baseScale;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const gravity = 85 * baseScale;
      const dx = vx * sp;
      const dy = vy * sp + 0.5 * gravity * sp * sp;
      droplets.push({
        x: cfg.end[0] + dx,
        y: cfg.end[1] + dy,
        radius: Math.max(1.5, (3.6 - sp * 1.8) * baseScale),
        opacity: Math.pow(1 - sp, 1.3),
      });
    }

    return {
      x: cfg.end[0],
      y: cfg.end[1],
      rotation: 0,
      scale: baseScale,
      opacity: Math.pow(1 - sp, 1.2),
      visible: true,
      phase: 'splash',
      splashProgress: sp,
      droplets,
    };
  }

  return {
    x: cfg.end[0],
    y: cfg.end[1],
    rotation: 0,
    scale: baseScale,
    opacity: 0,
    visible: false,
    phase: 'done',
    splashProgress: 1,
    droplets: [],
  };
}
