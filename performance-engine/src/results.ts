// Native results, one record per capture pass, keyed by sample id and validated
// as a set before any lookup. A pass may only read results of passes it depends on.
//
// Sockets are rig suffixes (gripR / gripL), not screen sides: {x, y, rotation} in
// 720 artboard pixels from the top left, +x right, +y down, rotation clockwise in
// radians from +x, unmirrored. They are moved into world space once, at the displayed
// actor transform (gripWorld). Ownership is logical and separate from visibility.

import {digest} from './hash';
import {FrameManifest, Sample, sampleAt} from './manifest';
import {Pass} from './passes';
import type {Handoff} from './schema';
import {Placement, localToWorld} from './transform';
import {ActorId} from './types';

export const RESULTS_VERSION = 1;
export const SOCKETS = ['gripR', 'gripL'] as const;
export type SocketName = typeof SOCKETS[number];

export interface SocketTransform {x: number; y: number; rotation: number}

export interface SampleResult {
  file: string;
  /** Logical ownership per prop: does this actor hold it at this sample. */
  ownership?: Record<string, boolean>;
  /** Whether the actor's native copy of a prop has visible pixels (may be false while held). */
  visible?: Record<string, boolean>;
  sockets?: Partial<Record<SocketName, SocketTransform>>;
}

export interface NativeResults {
  resultsVersion: number;
  planId: string;
  scene: string;
  actor: ActorId;
  pass: string;
  /** passInputDigest(manifest, pass, donor records) when this pass was captured. */
  inputDigest: string;
  /** Rig revision the socket markers were calibrated on; required when sockets are present. */
  calibration?: {revision: string; method?: string};
  /** True for fixtures and mocks; never accepted where native evidence is required. */
  mock?: boolean;
  samples: Record<string, SampleResult>;
}

/** Digest of everything a pass's native output depends on, including its donors' results. */
export function passInputDigest(m: FrameManifest, pass: Pass, donors: NativeResults[]) {
  const donorDigests = pass.dependsOn.map(id => {
    const d = donors.find(r => r.pass === id);
    return d ? digest(d) : 'missing:' + id;
  });
  return digest({planId: m.planId, pass: pass.id, commands: m.actors[pass.actor]?.commands[pass.id], donors: donorDigests});
}

const BRAND = Symbol('validated');
/** Results that passed validateResults against one manifest. Lookups accept only this. */
export interface ValidatedResults {
  readonly [BRAND]: true;
  readonly manifest: FrameManifest;
  readonly byPass: ReadonlyMap<string, NativeResults>;
  readonly allowMock: boolean;
}

export interface ValidateResultsOptions {
  /** Allow records marked mock (tests and Mac integration fixtures only). */
  allowMock?: boolean;
}

const finite = (v: unknown) => typeof v === 'number' && Number.isFinite(v);

export function validateResults(m: FrameManifest, records: NativeResults[], opts: ValidateResultsOptions = {}):
  {results?: ValidatedResults; errors: string[]} {
  const errors: string[] = [];
  const byPass = new Map<string, NativeResults>();
  const seenSample = new Map<string, string>();
  for (const r of records) {
    const tag = `results ${r?.pass ?? '?'}`;
    if (!r || typeof r !== 'object') { errors.push('results record is not an object'); continue; }
    if (r.resultsVersion !== RESULTS_VERSION) errors.push(`${tag}: resultsVersion ${r.resultsVersion}, expected ${RESULTS_VERSION}`);
    if (r.planId !== m.planId) errors.push(`${tag}: planId ${r.planId} does not match manifest ${m.planId}`);
    if (r.scene !== m.scene) errors.push(`${tag}: scene ${r.scene}, expected ${m.scene}`);
    if (r.mock && !opts.allowMock) errors.push(`${tag}: mock results are not native evidence`);
    const pass = m.passes.find(p => p.id === r.pass);
    if (!pass) { errors.push(`${tag}: no such pass in the manifest`); continue; }
    if (r.actor !== pass.actor) errors.push(`${tag}: actor ${r.actor}, pass belongs to ${pass.actor}`);
    if (byPass.has(r.pass)) { errors.push(`${tag}: duplicate record for this pass`); continue; }
    byPass.set(r.pass, r);
    const track = m.actors[pass.actor];
    const own = new Map<string, Sample>((track?.samples ?? []).filter(s => s.pass === pass.id).map(s => [s.id, s]));
    let hasSockets = false;
    for (const [id, s] of Object.entries(r.samples ?? {})) {
      const where = `${tag} ${id}`;
      const sample = own.get(id);
      if (!sample) { errors.push(`${where}: not a sample of this pass`); continue; }
      if (seenSample.has(id)) errors.push(`${where}: also in ${seenSample.get(id)}`);
      seenSample.set(id, r.pass);
      if (s.file !== sample.file) errors.push(`${where}: file ${s.file}, expected ${sample.file}`);
      for (const field of ['ownership', 'visible'] as const)
        for (const [prop, v] of Object.entries(s[field] ?? {}))
          if (typeof v !== 'boolean') errors.push(`${where}: ${field}.${prop} must be true or false`);
      for (const [name, t] of Object.entries(s.sockets ?? {})) {
        hasSockets = true;
        if (!(SOCKETS as readonly string[]).includes(name)) errors.push(`${where}: unknown socket ${name} (use gripR or gripL)`);
        if (!t || !finite(t.x) || !finite(t.y) || !finite(t.rotation)) errors.push(`${where}: socket ${name} needs finite x, y and rotation`);
      }
    }
    if (hasSockets && !(r.calibration && typeof r.calibration.revision === 'string' && r.calibration.revision))
      errors.push(`${tag}: sockets need calibration.revision`);
  }
  // Every dependency present, and each record captured against the donor results now on file.
  for (const [id, r] of byPass) {
    const pass = m.passes.find(p => p.id === id)!;
    const donors = pass.dependsOn.map(d => byPass.get(d));
    if (donors.some(d => !d)) { errors.push(`results ${id}: donor results missing for ${pass.dependsOn.filter(d => !byPass.has(d)).join(', ')}`); continue; }
    if (r.inputDigest !== passInputDigest(m, pass, donors as NativeResults[]))
      errors.push(`results ${id}: inputDigest is stale (donor results or the pass commands changed since capture)`);
  }
  if (errors.length) return {errors};
  return {errors, results: {[BRAND]: true, manifest: m, byPass, allowMock: !!opts.allowMock}};
}

function recordFor(v: ValidatedResults, actor: ActorId, frame: number) {
  if (!v || v[BRAND] !== true) throw Error('Validate results with validateResults before lookup');
  const s = sampleAt(v.manifest, actor, frame);
  return {sample: s, result: v.byPass.get(s.pass)?.samples[s.id]};
}

/** Logical ownership of a prop on a display frame; fails loudly like the legacy ownsProp. */
export function ownershipAt(v: ValidatedResults, actor: ActorId, prop: string, frame: number) {
  const {sample, result} = recordFor(v, actor, frame);
  const value = result?.ownership?.[prop];
  if (typeof value !== 'boolean') throw Error('Missing ownership for ' + actor + ' at ' + sample.ms);
  return value;
}

/** Measured socket (rig-local, unmirrored) on a display frame. */
export function socketAt(v: ValidatedResults, actor: ActorId, socket: SocketName, frame: number) {
  const {sample, result} = recordFor(v, actor, frame);
  const t = result?.sockets?.[socket];
  if (!t) throw Error(`Missing socket ${socket} for ${actor} at ${sample.ms}`);
  return t;
}

/** A rig-local socket in world space at the displayed actor transform. The mirror is applied here, once. */
export function gripWorld(t: SocketTransform, actor: Placement, foot: number): SocketTransform {
  const p = localToWorld({x: t.x, y: t.y}, actor, foot);
  const s = actor.scale ?? 1, sx = actor.flipX ? -s : s;
  return {x: p.x, y: p.y, rotation: Math.atan2(s * Math.sin(t.rotation), sx * Math.cos(t.rotation))};
}

export function transferOwner(h:Handoff, ms:number) {
  if (h.support && (ms<h.support.pickup.ms || (h.support.setDown && ms>=h.support.setDown.ms))) return 'world';
  return ms>=h.transferMs?h.to:h.from;
}

export interface PropPose {
  /** The single transform owner on this frame. */
  owner: ActorId | 'world';
  /** Grips touching the prop on this frame (both during the contact window). */
  contact: ActorId[];
  pose: SocketTransform;
}

/**
 * Where a handed-off prop is on a display frame. The donor owns the transform until
 * transferMs and the recipient from transferMs; both grips may touch from contactMs.
 * Uses the displayed sample time of the frame (sampleAt), as the compositor does.
 */
export function propPose(v: ValidatedResults, h: Handoff, frame: number, placement: (a: ActorId) => Placement,
  foot: (a: ActorId) => number, side: (a: ActorId) => SocketName): PropPose {
  // The displayed sample's time, not the frame's clock time: with legacy rounding a frame can
  // show a sample up to half a millisecond after its clock time (frame 65 at 30 fps shows 2167 ms).
  const t = Math.max(sampleAt(v.manifest, h.from, frame).ms, sampleAt(v.manifest, h.to, frame).ms);
  const owner = transferOwner(h,t);
  if (owner==='world') {
    const a=h.support!;
    const {x,y,rotation}=t<a.pickup.ms||!a.setDown?a.pickup:a.setDown;
    return {owner,contact:[],pose:{x,y,rotation}};
  }
  const contact = t >= h.contactMs && t < h.transferMs ? [h.from, h.to] : [owner];
  const local = socketAt(v, owner, side(owner), frame);
  return {owner, contact, pose: gripWorld(local, placement(owner), foot(owner))};
}

/** Build one pass's record: every sample of the pass with its file, plus what each sample measured. */
export function passRecord(m: FrameManifest, pass: Pass, measure: (s: Sample) => Omit<SampleResult, 'file'> | undefined,
  donors: NativeResults[] = [], extra: Pick<NativeResults, 'calibration' | 'mock'> = {}): NativeResults {
  const t = m.actors[pass.actor];
  if (!t) throw Error(`No ${pass.actor} in ${m.scene}`);
  const samples: Record<string, SampleResult> = {};
  for (const s of t.samples) if (s.pass === pass.id) samples[s.id] = {file: s.file, ...measure(s)};
  return {resultsVersion: RESULTS_VERSION, planId: m.planId, scene: m.scene, actor: pass.actor, pass: pass.id,
    inputDigest: passInputDigest(m, pass, donors), ...extra, samples};
}

/** Wrap a legacy ownership.json ({ms: held}) from one pass as a results record. */
export function fromLegacyOwnership(m: FrameManifest, pass: Pass, prop: string, held: Record<string, boolean>, donors: NativeResults[] = []): NativeResults {
  return passRecord(m, pass, s => typeof held[s.ms] === 'boolean' ? {ownership: {[prop]: held[s.ms]}} : undefined, donors);
}

/** Where a pass's results live next to the manifest: results/<actor>.<n>.json. */
export const resultsFile = (passId: string) => 'results/' + passId.replace('#', '.') + '.json';
