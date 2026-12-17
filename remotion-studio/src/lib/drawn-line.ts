// The line a held pencil draws: the tip's world position on every frame of the stroke, from the measured
// grip socket (the same sprite the compositor draws), so the line is always under the tip.
import type {ValidatedResults} from '@wattle/performance-engine';
import type {DrawLine, EpisodeScene} from '../types/episode';
import {heldProp} from './held-props';

export interface TipPoint {frame: number; x: number; y: number}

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
