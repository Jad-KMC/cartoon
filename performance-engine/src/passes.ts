// Dependency-ordered native capture passes.
//
// A recipient's approach and grip are authored against the donor's measured socket,
// so every recipient sample from the approach onward needs donor results first.
// Each actor's timeline is cut at the first of its samples that needs measured donor
// data (the first sample at or after approachStartMs), and that recipient segment
// depends on every donor segment overlapping [approachStartMs, transferMs]. Ordering
// is per segment, not per actor, so props can pass in either direction in one scene.
//
// The native state machine has history, so every pass replays its actor from the
// scene's initial state at 0 ms and only screenshots its own segment.

import type {Diagnostic} from './diagnostics';
import type {Handoff} from './schema';
import {ActorId} from './types';

export interface PassNeed {
  pass: string;
  actor: ActorId;
  prop: string;
  event: string;
  approachStartMs: number;
  contactMs: number;
  transferMs: number;
}

export interface Pass {
  id: string;
  actor: ActorId;
  /** Screenshots in [fromMs, toMs). The last segment's toMs is durationMs + 1 so the final sample is included. */
  fromMs: number;
  toMs: number;
  /** Replay always starts from the scene's initial state at 0 ms. */
  replayFromMs: 0;
  dependsOn: string[];
  /** Donor results this pass reads, from earlier passes. */
  needs: PassNeed[];
}

export const LEGACY_ORDER: ActorId[] = ['koala', 'duck'];

/**
 * @param sampleMs each actor's native sample times (ascending). A cut lands on the first
 *   recipient sample at or after the approach, never on a time with no sample.
 */
export function planPasses(scene: string, durationMs: number, sampleMs: Partial<Record<ActorId, number[]>>, handoffs: Handoff[]):
  {passes: Pass[]; diagnostics: Diagnostic[]} {
  const end = durationMs + 1;
  const actors = LEGACY_ORDER.filter(a => sampleMs[a]?.length);
  const firstNeeding = (h: Handoff) => sampleMs[h.to]!.find(ms => ms >= h.approachStartMs);
  const segs: Pass[] = [];
  for (const actor of actors) {
    const cuts = [...new Set(handoffs.filter(h => h.to === actor).map(firstNeeding).filter((t): t is number => t !== undefined && t > 0))].sort((a, b) => a - b);
    const bounds = [0, ...cuts, end];
    for (let i = 0; i + 1 < bounds.length; i++)
      segs.push({id: `${actor}#${i}`, actor, fromMs: bounds[i], toMs: bounds[i + 1], replayFromMs: 0, dependsOn: [], needs: []});
  }
  for (const h of handoffs) {
    const first = firstNeeding(h);
    if (first === undefined) continue;
    const recipient = segs.find(s => s.actor === h.to && s.fromMs <= first && first < s.toMs)!;
    for (const donor of segs.filter(s => s.actor === h.from && s.fromMs <= h.transferMs && h.approachStartMs < s.toMs)) {
      if (!recipient.dependsOn.includes(donor.id)) recipient.dependsOn.push(donor.id);
      recipient.needs.push({pass: donor.id, actor: h.from, prop: h.prop, event: h.event,
        approachStartMs: h.approachStartMs, contactMs: h.contactMs, transferMs: h.transferMs});
    }
  }

  // Kahn's algorithm; ties broken by time then legacy actor order, never by input order.
  const indeg = new Map(segs.map(s => [s.id, s.dependsOn.length]));
  const rank = (s: Pass) => s.fromMs * 2 + LEGACY_ORDER.indexOf(s.actor);
  const ready = segs.filter(s => !s.dependsOn.length);
  const ordered: Pass[] = [];
  while (ready.length) {
    ready.sort((a, b) => rank(a) - rank(b));
    const s = ready.shift()!;
    ordered.push(s);
    for (const t of segs) if (t.dependsOn.includes(s.id)) {
      indeg.set(t.id, indeg.get(t.id)! - 1);
      if (indeg.get(t.id) === 0) ready.push(t);
    }
  }
  if (ordered.length < segs.length) {
    const stuck = segs.filter(s => !ordered.includes(s)).map(s => s.id);
    return {passes: [], diagnostics: [{scene, code: 'E_PASS_CYCLE',
      message: `Capture passes depend on each other: ${stuck.join(', ')}. Two transfers overlap in opposite directions.`,
      fix: 'Stagger the transfers so one finishes before the other approach starts.'}]};
  }
  return {passes: ordered, diagnostics: []};
}
