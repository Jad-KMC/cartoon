// Many props per character (PIPE-PROPS).
//
// Logical ownership is explicit per prop and separate from visibility and draw order.
// It comes from the plan (initial owners + every handoff of that prop, in time order),
// so any number of independently drawn props can move world -> actor -> actor -> world
// in one scene. The rigs' built-in sprites (Dozlo's feather, Dippa's triangle) stay on
// the legacy heldBy route, which measures pixels and allows one built-in prop per rig.

import {FrameManifest, sampleAt} from './manifest';
import {SocketName, SocketTransform, ValidatedResults, gripWorld, socketAt} from './results';
import type {Handoff} from './schema';
import {Placement} from './transform';
import {ActorId} from './types';

export type PropOwner = ActorId | 'world';

/** Every handoff of one prop, in the order they happen. */
export function handoffsOf(m: Pick<FrameManifest, 'handoffs'>, prop: string): Handoff[] {
  return m.handoffs.filter(h => h.prop === prop).sort((a, b) => a.transferMs - b.transferMs || a.event.localeCompare(b.event));
}

/** Props the plan tracks logically: initial owners plus anything handed off. */
export function trackedProps(m: Pick<FrameManifest, 'handoffs' | 'propOwners'>): string[] {
  return [...new Set([...Object.keys(m.propOwners ?? {}), ...m.handoffs.map(h => h.prop)])].sort();
}

/** Who owns a prop's transform at a time. A supported give is world until pickup and after set-down. */
export function ownerAtMs(m: Pick<FrameManifest, 'handoffs' | 'propOwners'>, prop: string, ms: number): PropOwner {
  let owner: PropOwner = m.propOwners?.[prop] ?? 'world';
  for (const h of handoffsOf(m, prop)) {
    if (h.support) {
      if (ms < h.support.pickup.ms) return owner;
      if (h.support.setDown && ms >= h.support.setDown.ms) { owner = 'world'; continue; }
      return ms >= h.transferMs ? h.to : h.from;
    }
    if (ms >= h.transferMs) owner = h.to;
    else return owner;
  }
  return owner;
}

/** One sample's ownership record for an actor: {prop: holds it}. Empty when the plan tracks no props. */
export function logicalOwnership(m: Pick<FrameManifest, 'handoffs' | 'propOwners'>, actor: ActorId, ms: number): Record<string, boolean> {
  return Object.fromEntries(trackedProps(m).map(p => [p, ownerAtMs(m, p, ms) === actor]));
}

export interface HeldPropPose {
  owner: PropOwner;
  /** Grips touching the prop (both during a handoff's contact window). */
  contact: ActorId[];
  /** World pose of the owner's grip; undefined when the prop is in the world (use its own keyframes). */
  pose?: SocketTransform;
  /** The handoff in progress or most recently completed, if any. */
  handoff?: Handoff;
}

/**
 * Where any tracked prop is on a display frame, across any number of handoffs.
 * Uses the displayed sample time (the later of the two actors' samples during a handoff),
 * as the compositor does. Holding needs a measured socket for the owner on that frame.
 */
export function heldPropPose(v: ValidatedResults, prop: string, frame: number, placement: (a: ActorId) => Placement,
  foot: (a: ActorId) => number, side: (a: ActorId, prop: string) => SocketName): HeldPropPose {
  const m = v.manifest;
  const actors = Object.keys(m.actors) as ActorId[];
  const t = Math.max(...actors.map(a => sampleAt(m, a, frame).ms));
  const list = handoffsOf(m, prop);
  const handoff = [...list].reverse().find(h => t >= (h.support?.pickup.ms ?? h.contactMs)) ?? undefined;
  const owner = ownerAtMs(m, prop, t);
  if (owner === 'world') return {owner, contact: [], handoff};
  const contact: ActorId[] = [];
  if (handoff && t >= handoff.contactMs && t < handoff.transferMs) contact.push(handoff.from, handoff.to);
  else contact.push(owner);
  const local = socketAt(v, owner, side(owner, prop), frame);
  return {owner, contact, handoff, pose: gripWorld(local, placement(owner), foot(owner))};
}

/** The hand (socket) an actor holds a prop with at a time, from the plan's propHands (default R). */
export function handFor(m: Pick<FrameManifest, 'propHands'>, actor: ActorId, prop: string, ms: number): SocketName {
  let side: 'R' | 'L' = 'R';
  for (const c of m.propHands?.[prop] ?? []) if (c.ms <= ms && c.actor === actor) side = c.side;
  return side === 'L' ? 'gripL' : 'gripR';
}
