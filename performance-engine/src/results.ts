// Native results, recorded separately from the plan and keyed by sample id.
// A pass may only read results of passes that ran before it (see passes.ts).

import {FrameManifest, sampleAt} from './manifest';
import {ActorId} from './types';

export const RESULTS_VERSION = 1;

export interface SocketTransform {x: number; y: number; rotation: number}

export interface SampleResult {
  file: string;
  /** Logical ownership per prop, separate from visibility and draw order. */
  ownership?: Record<string, boolean>;
  /** Measured sockets in rig-local artboard pixels at this native sample. */
  sockets?: Record<string, SocketTransform>;
}

export interface NativeResults {
  resultsVersion: number;
  manifestId: string;
  scene: string;
  actor: ActorId;
  pass: string;
  samples: Record<string, SampleResult>;
}

/** Ownership of a prop on a display frame, failing loudly like the legacy ownsProp. */
export function ownershipAt(m: FrameManifest, results: NativeResults[], actor: ActorId, prop: string, frame: number) {
  const s = sampleAt(m, actor, frame);
  const r = results.find(x => x.actor === actor && x.pass === s.pass)?.samples[s.id];
  const v = r?.ownership?.[prop];
  if (typeof v !== 'boolean') throw Error('Missing ownership for ' + actor + ' at ' + s.ms);
  return v;
}

/** Measured socket on a display frame. */
export function socketAt(m: FrameManifest, results: NativeResults[], actor: ActorId, socket: string, frame: number) {
  const s = sampleAt(m, actor, frame);
  const v = results.find(x => x.actor === actor && x.pass === s.pass)?.samples[s.id]?.sockets?.[socket];
  if (!v) throw Error(`Missing socket ${socket} for ${actor} at ${s.ms}`);
  return v;
}

/** Wrap a legacy ownership.json ({ms: held}) as native results for one prop. */
export function fromLegacyOwnership(m: FrameManifest, manifestId: string, actor: ActorId, prop: string, held: Record<string, boolean>): NativeResults[] {
  const t = m.actors[actor];
  if (!t) throw Error(`No ${actor} in ${m.scene}`);
  const byPass = new Map<string, NativeResults>();
  for (const s of t.samples) {
    if (typeof held[s.ms] !== 'boolean') continue;
    const r = byPass.get(s.pass) ?? {resultsVersion: RESULTS_VERSION, manifestId, scene: m.scene, actor, pass: s.pass, samples: {}};
    r.samples[s.id] = {file: s.file, ownership: {[prop]: held[s.ms]}};
    byPass.set(s.pass, r);
  }
  return [...byPass.values()];
}
