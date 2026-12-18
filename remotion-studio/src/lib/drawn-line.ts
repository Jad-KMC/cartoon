// The line a held pencil draws: the tip's world position on every frame of the stroke, from the measured
// grip socket (the same sprite the compositor draws), so the line is always under the tip.
// P7: clip strokes to the drawing board rect and reject plans where > 5% of a stroke falls outside.
import type {PerformanceScene, ValidatedResults} from '@wattle/performance-engine';
import type {BoardRect, DrawLine, EpisodeScene} from '../types/episode';
import {heldProp} from './held-props';

export interface TipPoint {frame: number; x: number; y: number}
export const MAX_OUTSIDE_STROKE_FRACTION = 0.05;

/** Tip positions for each display frame in [startMs, endMs); frames where the prop is not in the hand are skipped. */
export function tipPath(v: ValidatedResults, scene: EpisodeScene, cfg: DrawLine, fps: number): TipPoint[] {
  const prop = scene.props?.find(p => p.id === cfg.prop);
  if (!prop?.size) throw Error('drawLine prop ' + cfg.prop + ' needs a size');
  const first = Math.ceil(cfg.startMs * fps / 1000), last = Math.floor(cfg.endMs * fps / 1000);
  const out: TipPoint[] = [];
  for (let frame = first; frame < last; frame++) {
    const key = prop.keyframes[0];
    const s = heldProp(v, scene, prop, prop.size, frame, fps, key.scale ?? 1);
    if (!s) continue;
    // Tip relative to the grip anchor, scaled, rotated by the sprite's rotation, placed at the anchor's world point.
    const dx = (cfg.tip[0] - s.anchor[0]) * s.scaleX, dy = (cfg.tip[1] - s.anchor[1]) * s.scaleY;
    const c = Math.cos(s.rotation), n = Math.sin(s.rotation);
    out.push({frame, x: s.x + dx * c - dy * n, y: s.y + dx * n + dy * c});
  }
  return out;
}

const insideRect = (p: {x: number; y: number}, r: BoardRect) =>
  p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height;

/** Liang-Barsky clip of segment [a, b] against axis-aligned rect; returns [t0, t1] in [0, 1] or undefined. */
function clipSegmentParam(a: {x: number; y: number}, b: {x: number; y: number}, r: BoardRect): [number, number] | undefined {
  const dx = b.x - a.x, dy = b.y - a.y;
  let t0 = 0, t1 = 1;
  const clip = (p: number, q: number): boolean => {
    if (p === 0) return q >= 0;
    const t = q / p;
    if (p < 0) {
      if (t > t1) return false;
      if (t > t0) t0 = t;
    } else {
      if (t < t0) return false;
      if (t < t1) t1 = t;
    }
    return true;
  };
  if (
    clip(-dx, a.x - r.x) &&
    clip(dx, r.x + r.width - a.x) &&
    clip(-dy, a.y - r.y) &&
    clip(dy, r.y + r.height - a.y)
  ) return [t0, t1];
  return undefined;
}

/** Clip a polyline to rect, splitting into contiguous in-bounds sub-polylines (each >= 2 points). */
export function clipPolylineToRect(points: ReadonlyArray<TipPoint>, rect: BoardRect): TipPoint[][] {
  const runs: TipPoint[][] = [];
  let cur: TipPoint[] = [];
  const flush = () => {
    if (cur.length >= 2) runs.push(cur);
    cur = [];
  };
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], b = points[i + 1];
    const span = clipSegmentParam(a, b, rect);
    if (!span) { flush(); continue; }
    const [t0, t1] = span;
    const p0: TipPoint = t0 === 0 ? a : {frame: a.frame + (b.frame - a.frame) * t0, x: a.x + (b.x - a.x) * t0, y: a.y + (b.y - a.y) * t0};
    const p1: TipPoint = t1 === 1 ? b : {frame: a.frame + (b.frame - a.frame) * t1, x: a.x + (b.x - a.x) * t1, y: a.y + (b.y - a.y) * t1};
    if (cur.length === 0) {
      cur.push(p0, p1);
    } else {
      const prev = cur[cur.length - 1];
      if (Math.hypot(prev.x - p0.x, prev.y - p0.y) > 1e-6) {
        flush();
        cur.push(p0, p1);
      } else {
        cur.push(p1);
      }
    }
    if (t1 < 1) flush();
  }
  flush();
  return runs;
}

/** Fraction [0, 1] of a stroke's total length (or point count if zero-length) that falls outside rect. */
export function outsideBoardFraction(points: ReadonlyArray<{x: number; y: number}>, rect: BoardRect): number {
  if (!points.length) return 0;
  let total = 0, inside = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], b = points[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len === 0) continue;
    total += len;
    const span = clipSegmentParam(a, b, rect);
    if (span) inside += len * (span[1] - span[0]);
  }
  if (total === 0) {
    const out = points.filter(p => !insideRect(p, rect)).length;
    return out / points.length;
  }
  return Math.max(0, Math.min(1, 1 - inside / total));
}

export interface DrawBoundsResult {
  ok: boolean;
  outsideFraction: number;
  rect?: BoardRect;
  message?: string;
}

/**
 * P7 plan-check: verify that at most `maxOutside` (default 5%) of a scene's drawn stroke falls
 * outside `drawLine.boardRect`. Uses explicit points if provided, else the scene's `draw_stroke`
 * guide/path keyframes.
 */
export function checkDrawLineBounds(
  scene: EpisodeScene,
  points?: ReadonlyArray<{x: number; y: number}>,
  maxOutside = MAX_OUTSIDE_STROKE_FRACTION,
): DrawBoundsResult {
  const cfg = scene.drawLine;
  if (!cfg?.boardRect) return {ok: true, outsideFraction: 0};
  const rect = cfg.boardRect;
  let pts: ReadonlyArray<{x: number; y: number}> | undefined = points;
  if (!pts) {
    const perfScene = scene as unknown as PerformanceScene;
    const strokes = (perfScene.performances ?? []).filter(p => p.action === 'draw_stroke' && p.actor === cfg.actor);
    const collected: Array<{x: number; y: number}> = [];
    for (const st of strokes) {
      if (st.target?.kind === 'prop') {
        const guide = scene.props?.find(p => p.id === (st.target as {id: string}).id);
        for (const k of guide?.keyframes ?? []) {
          const ms = Math.round(k.sec * 1000);
          if (ms >= cfg.startMs && ms <= cfg.endMs) collected.push({x: k.x, y: k.y});
        }
      } else if (st.target?.kind === 'path') {
        for (const k of st.target.keys) {
          if (k.ms >= cfg.startMs && k.ms <= cfg.endMs) collected.push({x: k.x, y: k.y});
        }
      }
    }
    pts = collected;
  }
  const outsideFraction = outsideBoardFraction(pts, rect);
  if (outsideFraction > maxOutside) {
    return {
      ok: false,
      outsideFraction,
      rect,
      message: `DrawnLine stroke in ${scene.id} has ${(outsideFraction * 100).toFixed(1)}% outside boardRect (${rect.x},${rect.y} ${rect.width}x${rect.height}); max allowed is ${(maxOutside * 100).toFixed(0)}%.`,
    };
  }
  return {ok: true, outsideFraction, rect};
}
