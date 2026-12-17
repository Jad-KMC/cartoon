/**
 * Yellow butterfly (Scene 9).
 * Flutters along waypoints at ~6 Hz wing cycle, supporting landings that hold and orbits around a point.
 */
import { clamp, mulberry32, smoothstep, type FxBaseState } from './prng';

export interface ButterflyWaypoint {
  sec: number;
  x: number;
  y: number;
  /** If true, the butterfly stays landed at (x, y) until the next waypoint. */
  hold?: boolean;
  /** Optional circular orbit performed over the segment starting at this waypoint. */
  orbit?: {
    cx: number;
    cy: number;
    radius: number;
    turns?: number; // default 1
    clockwise?: boolean;
  };
}

export interface ButterflyConfig {
  id: string;
  kind: 'butterfly';
  seed: number | string;
  waypoints: ButterflyWaypoint[];
  /** Wing flap frequency in Hz while flying (default 6). */
  wingHz?: number;
  /** Base scale (default 1.0). */
  scale?: number;
  zIndex?: number;
}

export interface ButterflyState extends FxBaseState {
  /** 0 = wings closed, 1 = wings fully open. */
  wingOpen: number;
  landed: boolean;
  headingDeg: number;
}

export function butterflyAt(cfg: ButterflyConfig, sec: number): ButterflyState {
  const baseScale = cfg.scale ?? 1;
  const pts = cfg.waypoints;
  if (!pts || pts.length === 0) {
    return {
      x: 0,
      y: 0,
      rotation: 0,
      scale: baseScale,
      opacity: 0,
      visible: false,
      wingOpen: 0,
      landed: true,
      headingDeg: 0,
    };
  }

  const first = pts[0];
  const last = pts[pts.length - 1];
  if (sec < first.sec || sec > last.sec) {
    const edge = sec < first.sec ? first : last;
    return {
      x: edge.x,
      y: edge.y,
      rotation: 0,
      scale: baseScale,
      opacity: 0,
      visible: false,
      wingOpen: 0.2,
      landed: true,
      headingDeg: 0,
    };
  }

  const rng = mulberry32(cfg.seed);
  const phaseX = rng() * Math.PI * 2;
  const phaseY = rng() * Math.PI * 2;
  const wingPhaseOffset = rng() * Math.PI * 2;
  const wingHz = cfg.wingHz ?? 6;

  // Find active segment
  let i = 0;
  while (i < pts.length - 1 && pts[i + 1].sec <= sec) i++;
  const a = pts[i];
  const b = pts[Math.min(i + 1, pts.length - 1)];

  if (a === b || a.hold) {
    // Landed & holding still at waypoint `a` with a calm gentle wing breathe (~0.6 Hz)
    const breathe = 0.22 + 0.18 * (0.5 + 0.5 * Math.sin(sec * 0.6 * Math.PI * 2 + wingPhaseOffset));
    return {
      x: a.x,
      y: a.y,
      rotation: -8,
      scale: baseScale,
      opacity: 1,
      visible: true,
      wingOpen: breathe,
      landed: true,
      headingDeg: 0,
    };
  }

  const segDur = Math.max(1e-6, b.sec - a.sec);
  const u = clamp((sec - a.sec) / segDur, 0, 1);
  const s = smoothstep(u);

  let x: number;
  let y: number;
  let vx: number;
  let vy: number;

  if (a.orbit) {
    const { cx, cy, radius, turns = 1, clockwise = true } = a.orbit;
    const startAngle = Math.atan2(a.y - cy, a.x - cx);
    const dir = clockwise ? 1 : -1;
    const angle = startAngle + dir * turns * Math.PI * 2 * u;
    x = cx + Math.cos(angle) * radius;
    y = cy + Math.sin(angle) * radius;
    vx = -Math.sin(angle) * dir * radius;
    vy = Math.cos(angle) * dir * radius;
  } else {
    // Deterministic gentle flutter bob that vanishes at segment endpoints so waypoints match exactly
    const env = Math.sin(Math.PI * u);
    const flutterX = Math.sin(sec * 3.1 * Math.PI + phaseX) * 14 * env;
    const flutterY = Math.sin(sec * 4.7 * Math.PI + phaseY) * 18 * env;
    x = a.x + (b.x - a.x) * s + flutterX;
    y = a.y + (b.y - a.y) * s + flutterY;
    vx = b.x - a.x;
    vy = b.y - a.y;
  }

  const headingDeg = Math.atan2(vy, vx) * (180 / Math.PI);
  // Keep butterfly upright-ish, leaning softly into flight direction
  const tilt = clamp(vx * 0.04, -22, 22);
  const wingOpen = 0.12 + 0.88 * (0.5 + 0.5 * Math.sin(sec * wingHz * Math.PI * 2 + wingPhaseOffset));

  return {
    x,
    y,
    rotation: tilt,
    scale: baseScale,
    opacity: 1,
    visible: true,
    wingOpen,
    landed: false,
    headingDeg,
  };
}
