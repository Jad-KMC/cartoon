// Dependency-ordered native capture passes.
//
// A recipient's grip is authored against the donor's measured socket, so the
// donor's frames around a handoff must be captured and measured first. Props can
// pass in either direction within one scene, so ordering is per time segment, not
// per actor: each actor's timeline is cut where it starts receiving a prop, and a
// recipient segment depends on every donor segment that overlaps the contact window.
//
// The native state machine has history, so every pass replays its actor from the
// scene's known initial state at 0 ms and only screenshots its own segment.

import type {Diagnostic} from './diagnostics';
import type {Handoff} from './schema';
import {ActorId} from './types';

export interface Pass {
  id: string;
  actor: ActorId;
  /** Screenshots in [fromMs, toMs). The last segment's toMs is durationMs + 1 so the final sample is included. */
  fromMs: number;
  toMs: number;
  /** Replay always starts from the scene's initial state at 0 ms. */
  replayFromMs: 0;
  dependsOn: string[];
  /** Donor sockets this pass reads, from earlier passes' native results. */
  needs: Array<{pass: string; actor: ActorId; prop: string; fromMs: number; toMs: number; event: string}>;
}

const LEGACY_ORDER: ActorId[] = ['koala', 'duck'];

export function planPasses(scene: string, durationMs: number, actors: ActorId[], handoffs: Handoff[]):
  {passes: Pass[]; diagnostics: Diagnostic[]} {
  const end = durationMs + 1;
  const segs: Pass[] = [];
  for (const actor of LEGACY_ORDER.filter(a => actors.includes(a))) {
    const cuts = [...new Set(handoffs.filter(h => h.to === actor).map(h => h.contactMs))].filter(t => t > 0 && t < end).sort((a, b) => a - b);
    const bounds = [0, ...cuts, end];
    for (let i = 0; i + 1 < bounds.length; i++)
      segs.push({id: `${actor}#${i}`, actor, fromMs: bounds[i], toMs: bounds[i + 1], replayFromMs: 0, dependsOn: [], needs: []});
  }
  for (const h of handoffs) {
    const recipient = segs.find(s => s.actor === h.to && s.fromMs <= h.contactMs && h.contactMs < s.toMs)!;
    // The contact window, inclusive of the transfer instant.
    for (const donor of segs.filter(s => s.actor === h.from && s.fromMs <= h.atMs && h.contactMs < s.toMs)) {
      if (!recipient.dependsOn.includes(donor.id)) recipient.dependsOn.push(donor.id);
      recipient.needs.push({pass: donor.id, actor: h.from, prop: h.prop, fromMs: h.contactMs, toMs: h.atMs, event: h.event});
    }
  }

  // Kahn's algorithm; ties broken by time then legacy actor order, never by input order.
  const indeg = new Map(segs.map(s => [s.id, s.dependsOn.length]));
  const key = (s: Pass) => [s.fromMs, LEGACY_ORDER.indexOf(s.actor)];
  const ready = segs.filter(s => !s.dependsOn.length);
  const ordered: Pass[] = [];
  while (ready.length) {
    ready.sort((a, b) => key(a)[0] - key(b)[0] || key(a)[1] - key(b)[1]);
    const s = ready.shift()!;
    ordered.push(s);
    for (const t of segs) if (t.dependsOn.includes(s.id)) {
      indeg.set(t.id, indeg.get(t.id)! - 1);
      if (indeg.get(t.id) === 0) ready.push(t);
    }
  }
  if (ordered.length < segs.length) {
    const stuck = segs.filter(s => !ordered.includes(s)).map(s => s.id);
    return {passes: [], diagnostics: [{scene, code: 'E_PASS_CYCLE', message: `Capture passes depend on each other: ${stuck.join(', ')}. Two transfers overlap in opposite directions.`,
      fix: 'Stagger the transfers so one finishes before the other starts.'}]};
  }
  return {passes: ordered, diagnostics: []};
}
