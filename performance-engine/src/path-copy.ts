// A14 path copy: resolve follower walk keyframes from a leader walk's placement curve,
// delayed by delayMs plus an optional {x, y} offset, and check leader/follower overlap.

import type {Diagnostic} from './diagnostics';
import {PERSONAS} from './persona';
import type {ResolvedEvent} from './schema';
import type {Placement} from './transform';
import {ACTORS, ActorId, CharacterKeyframe, PerformanceScene} from './types';

/** Minimum separation at scale 1.0 (150 * 0.8 = 120 px at scale 0.8). */
export const PATH_OVERLAP_PX_AT_SCALE_1 = 150;

export function placementAt(keys: CharacterKeyframe[], ms: number): Placement {
  const t = ms / 1000;
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1].sec <= t) i++;
  const a = keys[i], b = keys[i + 1];
  if (!b || t <= a.sec) return {x: a.x, y: a.y, scale: a.scale, flipX: a.flipX};
  const p = (t - a.sec) / (b.sec - a.sec);
  const lerp = (u: number, v: number) => u + (v - u) * p;
  return {x: lerp(a.x, b.x), y: lerp(a.y, b.y), scale: lerp(a.scale ?? 1, b.scale ?? 1), flipX: a.flipX};
}

const round3 = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Expand any walk performance with `path: {copyOf, delayMs, offset?}` into resolved
 * CharacterKeyframe arrays. When no performance uses `path`, returns the original arrays
 * untouched so legacy and existing performance scenes remain byte-identical.
 */
export function resolvePathCopies(
  scene: PerformanceScene,
  events: readonly ResolvedEvent[],
): Record<ActorId, CharacterKeyframe[]> {
  const copyEvents = events.filter(e => e.action === 'walk' && e.path);
  if (!copyEvents.length) return scene.characters;

  const out: Record<ActorId, CharacterKeyframe[]> = {
    koala: [...(scene.characters?.koala ?? [])],
    duck: [...(scene.characters?.duck ?? [])],
  };

  const byId = new Map(events.map(e => [e.id, e]));
  const done = new Set<string>();

  const applyEvent = (e: ResolvedEvent) => {
    if (done.has(e.id) || !e.path) return;
    const leader = byId.get(e.path.copyOf);
    if (!leader) return;
    if (leader.path && !done.has(leader.id)) applyEvent(leader);
    done.add(e.id);

    const leaderKeys = out[leader.actor];
    const baseKeys = out[e.actor];
    if (!leaderKeys?.length || !baseKeys?.length) return;

    const delayMs = e.path.delayMs;
    const ox = e.path.offset?.x ?? 0;
    const oy = e.path.offset?.y ?? 0;
    const leaderStartMs = e.startMs - delayMs;
    const leaderEndMs = e.endMs - delayMs;

    // Collect every time in [e.startMs, e.endMs] where the leader's piecewise-linear curve changes slope.
    const timeSet = new Set<number>([e.startMs, e.endMs]);
    for (const k of leaderKeys) {
      const kms = Math.round(k.sec * 1000);
      if (kms > leaderStartMs && kms < leaderEndMs) timeSet.add(kms + delayMs);
    }
    const times = [...timeSet].sort((a, b) => a - b);

    const baseAt = (ms: number): CharacterKeyframe => {
      let cur = baseKeys[0];
      for (const k of baseKeys) {
        if (Math.round(k.sec * 1000) <= ms) cur = k;
        else break;
      }
      return cur;
    };

    const points = times.map(ms => {
      const lp = placementAt(leaderKeys, ms - delayMs);
      return {ms, x: round3(lp.x + ox), y: round3(lp.y + oy)};
    });

    const facing = PERSONAS[e.actor].facing;
    const generated: CharacterKeyframe[] = [];
    for (let i = 0; i < points.length; i++) {
      const cur = points[i];
      const next = points[i + 1];
      const isEnd = i === points.length - 1;
      const base = baseAt(cur.ms);
      let locomotion: string;
      let flipX = base.flipX;
      if (!isEnd && next) {
        const dx = next.x - cur.x;
        const dist = Math.hypot(dx, next.y - cur.y);
        locomotion = dist >= 1 ? 'walk_calm' : 'idle_stand';
        if (Math.abs(dx) >= 1) flipX = (dx > 0) !== (facing > 0);
      } else {
        locomotion = base.locomotion === 'walk_calm' ? 'idle_stand' : base.locomotion;
        if (generated.length > 0) flipX = generated[generated.length - 1].flipX;
      }
      const kf: CharacterKeyframe = {
        ...base,
        sec: cur.ms / 1000,
        x: cur.x,
        y: cur.y,
        locomotion,
      };
      if (flipX !== undefined) kf.flipX = flipX;
      else delete kf.flipX;
      generated.push(kf);
    }

    const before = baseKeys.filter(k => Math.round(k.sec * 1000) < e.startMs);
    const after = baseKeys.filter(k => Math.round(k.sec * 1000) > e.endMs);
    out[e.actor] = [...before, ...generated, ...after];
  };

  // Process in deterministic order (startMs, then id).
  const ordered = [...copyEvents].sort((a, b) => a.startMs - b.startMs || a.id.localeCompare(b.id));
  for (const e of ordered) applyEvent(e);

  for (const a of ACTORS) if (!scene.characters?.[a]) delete (out as Partial<Record<ActorId, CharacterKeyframe[]>>)[a];
  return out;
}

/**
 * Check whether any follower copying a leader's path comes closer than 120 px at scale 0.8
 * (150 px * average scale) during the follower's walk.
 */
export function checkPathOverlaps(
  scene: PerformanceScene,
  events: readonly ResolvedEvent[],
  resolvedKeys: Record<ActorId, CharacterKeyframe[]>,
): Diagnostic[] {
  const out: Diagnostic[] = [];
  const byId = new Map(events.map(e => [e.id, e]));
  for (const e of events) {
    if (e.action !== 'walk' || !e.path) continue;
    const leader = byId.get(e.path.copyOf);
    if (!leader || leader.actor === e.actor) continue;
    const lKeys = resolvedKeys[leader.actor];
    const fKeys = resolvedKeys[e.actor];
    if (!lKeys?.length || !fKeys?.length) continue;

    let worstMargin = Infinity;
    let worstDist = Infinity;
    let worstSep = 0;
    let worstMs = -1;
    const check = (ms: number) => {
      const lp = placementAt(lKeys, ms);
      const fp = placementAt(fKeys, ms);
      const dist = Math.hypot(fp.x - lp.x, fp.y - lp.y);
      const avgScale = ((lp.scale ?? 1) + (fp.scale ?? 1)) / 2;
      const minSep = PATH_OVERLAP_PX_AT_SCALE_1 * avgScale;
      const margin = dist - minSep;
      if (margin < worstMargin) {
        worstMargin = margin;
        worstDist = dist;
        worstSep = minSep;
        worstMs = ms;
      }
    };
    for (let ms = e.startMs; ms < e.endMs; ms += 10) check(ms);
    check(e.endMs);

    if (worstMargin < 0) {
      out.push({
        scene: scene.id,
        actor: e.actor,
        event: e.id,
        timeMs: worstMs,
        code: 'W_PATH_OVERLAP',
        field: 'path',
        message: `${e.actor} comes within ${Math.round(worstDist)} px of ${leader.actor} at ${worstMs} ms while copying "${leader.id}" (minimum ${Math.round(worstSep)} px apart).`,
        fix: `Increase path.delayMs (currently ${e.path.delayMs} ms) or add a path.offset so the follower stays at least ${Math.round(worstSep)} px from ${leader.actor}.`,
      });
    }
  }
  return out;
}
