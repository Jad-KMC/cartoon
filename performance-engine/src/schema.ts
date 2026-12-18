// Performance schema, version 1, and its validator.
//
// Scene-level fields sit beside the legacy keyframe arrays, which stay unchanged:
//   performanceVersion, seed, markers, propOwners, performances.
// Times are integer authored milliseconds. An event spans [startMs, endMs).
// A start is either {atMs} or {after, offsetMs}; `after` names a marker (its time)
// or an event (its end).

import {CONTRACT, Contract, Mode, capability, meets} from './contract';
import {Diagnostic} from './diagnostics';
import {checkPathOverlaps, resolvePathCopies} from './path-copy';
import {ACTORS, ActorId, PerformanceScene} from './types';

export const PERFORMANCE_VERSION = 1;

export type Action = 'look_at' | 'hold_focus' | 'blink' | 'react' | 'gesture' | 'reach' | 'give' | 'draw_stroke' | 'walk' | 'contact';
export const ACTIONS: readonly Action[] = ['look_at', 'hold_focus', 'blink', 'react', 'gesture', 'reach', 'give', 'draw_stroke', 'walk', 'contact'];

export type TargetMode = 'snapshot' | 'track';
export type Target =
  | {kind: 'point'; x: number; y: number; mode?: TargetMode}
  | {kind: 'actor'; id: ActorId; anchor: 'eyes' | 'head' | 'hand' | 'body'; mode?: TargetMode}
  | {kind: 'prop'; id: string; socket?: string; mode?: TargetMode}
  | {kind: 'viewer'}
  /** H15: a moving point in world px, through keys at absolute scene ms (Catmull-Rom; held before and after). */
  | {kind: 'path'; keys: Array<{ms: number; x: number; y: number}>}
  /** H15: a world effect from scene.worldFx (leaf, butterfly, ripple, drop), tracked where it is at each time. */
  | {kind: 'fx'; id: string};
/** Target kinds that move on their own: probe-only until Astra's native check and Todd's approval. */
export const MOVING_TARGETS = ['path', 'fx'] as const;

export type Start = {atMs: number} | {after: string; offsetMs?: number};

export interface Override {channel: string; value: number; easeInMs?: number; easeOutMs?: number}

export interface Support {
  ms: number;
  x: number;
  y: number;
  rotation: number;
}
/** A give from the world: `pickup` is where the prop lies when the giver lifts it; `setDown` (optional) is where the recipient puts it back. Without it the recipient keeps the prop. */
export interface SupportedTransfer {pickup: Support; setDown?: Support}

/** A14: a walk performance may copy another walk's placement curve, delayed by delayMs plus an optional world-px offset. */
export interface PathCopy {
  copyOf: string;
  delayMs: number;
  offset?: {x?: number; y?: number};
}

/** B11/B13: a paw/wing resting on another character's anchor or a prop socket and staying put for holdMs. */
export type ContactTarget =
  | {kind: 'actor'; id: ActorId; anchor: 'eyes' | 'head' | 'hand' | 'body'}
  | {kind: 'prop'; id: string; anchor?: string; socket?: string};

export interface Contact {
  target: ContactTarget;
  holdMs: number;
}

export interface Performance {
  support?: SupportedTransfer;
  id: string;
  actor: ActorId;
  start: Start;
  durationMs: number;
  action: Action;
  target?: Target;
  emotion?: string;
  intensity?: number;
  side?: 'L' | 'R';
  prop?: string;
  to?: ActorId;
  /** give only: absolute ms where the recipient starts approaching the donor's grip (default: the give's start). */
  approachStartMs?: number;
  /** walk only (A14): copy another walk's placement curve delayed by delayMs plus optional offset. */
  path?: PathCopy;
  /** contact or reach (B11/B13): hold a paw/wing on an actor anchor or prop socket for holdMs (150 ms ease in/out). */
  contact?: Contact;
  overrides?: Override[];
}

export interface Marker {id: string; atMs: number}

export interface PerformanceFields {
  performanceVersion: number;
  seed: number;
  markers?: Marker[];
  /** Logical owner of each independently drawn prop at 0 ms (null = in the world). */
  propOwners?: Record<string, ActorId | null>;
  performances: Performance[];
}

export interface ResolvedEvent extends Performance {startMs: number; endMs: number}

/**
 * A transfer. The recipient's approach is authored against the donor from approachStartMs;
 * both grips may touch from contactMs (the give's start); the recipient becomes the prop's
 * single transform owner at transferMs (the give's end).
 */
export interface Handoff {support?: SupportedTransfer; prop: string; from: ActorId; to: ActorId; approachStartMs: number; contactMs: number; transferMs: number; event: string}

export interface Resolved {
  scene: string;
  durationMs: number;
  seed: number;
  markers: Marker[];
  events: ResolvedEvent[];
  handoffs: Handoff[];
}

// Channels each action needs from the rig, beyond any explicit overrides.
const IMPLIED: Record<Action, (p: Performance) => string[]> = {
  look_at: () => ['gazeX', 'gazeY', 'headTurn'],
  hold_focus: () => ['gazeX', 'gazeY'],
  blink: () => ['lidL', 'lidR'],
  react: () => [],
  gesture: () => [],
  reach: p => p.side ? ['reach' + p.side + 'X', 'reach' + p.side + 'Y', 'reach' + p.side + 'Weight'] : [],
  give: p => p.side ? ['reach' + p.side + 'X', 'reach' + p.side + 'Y', 'reach' + p.side + 'Weight'] : [],
  draw_stroke: () => ['reachRX', 'reachRY', 'reachRWeight', 'gazeX', 'gazeY'],
  walk: () => [],
  contact: p => { const s = p.side ?? 'R'; return ['reach' + s + 'X', 'reach' + s + 'Y', 'reach' + s + 'Weight']; },
};
const NEEDS_TARGET: Action[] = ['look_at', 'hold_focus', 'reach'];
const MAX_MS = 60 * 60 * 1000;

const FIELDS = {
  scene: ['performanceVersion', 'seed', 'markers', 'propOwners', 'performances'],
  marker: ['id', 'atMs'],
  performance: ['id', 'actor', 'start', 'durationMs', 'action', 'target', 'emotion', 'intensity', 'side', 'prop', 'to', 'approachStartMs', 'support', 'path', 'contact', 'overrides'],
  override: ['channel', 'value', 'easeInMs', 'easeOutMs'],
  target: {point: ['kind', 'x', 'y', 'mode'], actor: ['kind', 'id', 'anchor', 'mode'], prop: ['kind', 'id', 'socket', 'mode'], viewer: ['kind'], path: ['kind', 'keys'], fx: ['kind', 'id']},
};

export function hasPerformances(scene: PerformanceScene) {
  return FIELDS.scene.some(k => k in scene);
}

export interface ValidateOptions {mode?: Mode; contract?: Contract}

/** Validate and resolve timing. Returns diagnostics and, when there are no errors, the resolved events. */
export function validate(scene: PerformanceScene, opts: ValidateOptions = {}): {diagnostics: Diagnostic[]; resolved?: Resolved} {
  const mode = opts.mode ?? 'production';
  const contract = opts.contract ?? CONTRACT;
  const out: Diagnostic[] = [];
  const S = scene.id;
  const err = (d: Omit<Diagnostic, 'scene'>) => out.push({scene: S, ...d});
  const durationMs = Math.round(scene.durationSec * 1000);
  const extra = (obj: object, allowed: string[], where: Omit<Diagnostic, 'scene' | 'code' | 'message'>) => {
    for (const k of Object.keys(obj)) if (!allowed.includes(k))
      err({...where, code: 'E_UNKNOWN_FIELD', field: k, message: `Unknown field "${k}".`, fix: 'Remove it or check the spelling against schema version 1.'});
  };
  const int = (v: unknown, field: string, where: Omit<Diagnostic, 'scene' | 'code' | 'message' | 'field'>, min = -MAX_MS) => {
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      err({...where, field, code: 'E_NONFINITE', message: `${field} must be a finite number.`});
      return false;
    }
    if (!Number.isInteger(v) || v < min || v > MAX_MS) {
      err({...where, field, code: 'E_TYPE', message: `${field} must be an integer number of milliseconds${min === 0 ? ' >= 0' : ''}.`});
      return false;
    }
    return true;
  };

  if (scene.performanceVersion !== PERFORMANCE_VERSION)
    err({code: 'E_VERSION', field: 'performanceVersion', message: `performanceVersion must be ${PERFORMANCE_VERSION}.`});
  if (!Number.isInteger(scene.seed) || (scene.seed as number) < 0 || (scene.seed as number) > 0xffffffff)
    err({code: 'E_TYPE', field: 'seed', message: 'seed must be an integer from 0 to 2^32-1.'});
  const markers = scene.markers ?? [];
  const perfs = scene.performances;
  if (!Array.isArray(perfs)) {
    err({code: 'E_TYPE', field: 'performances', message: 'performances must be an array.'});
    return {diagnostics: out};
  }

  // Ids, shared by markers and events.
  const ids = new Map<string, 'marker' | 'event'>();
  const claim = (id: unknown, kind: 'marker' | 'event') => {
    if (typeof id !== 'string' || !/^[A-Za-z0-9_.-]{1,64}$/.test(id)) {
      err({code: 'E_ID', field: 'id', event: String(id), message: 'Ids are 1-64 letters, digits, ".", "_" or "-".'});
      return;
    }
    if (ids.has(id)) err({code: 'E_DUPLICATE_ID', event: id, field: 'id', message: `Id "${id}" is used twice.`, fix: 'Give every marker and performance its own id.'});
    ids.set(id, kind);
  };
  for (const m of markers) {
    extra(m, FIELDS.marker, {event: m.id});
    claim(m.id, 'marker');
    if (int(m.atMs, 'atMs', {event: m.id}, 0) && m.atMs > durationMs)
      err({code: 'E_OUT_OF_SHOT', event: m.id, timeMs: m.atMs, field: 'atMs', message: `Marker is after the scene ends (${durationMs} ms).`});
  }
  for (const p of perfs) claim(p.id, 'event');
  const perfById = new Map(perfs.map(p => [p.id, p]));

  const actorsInScene = ACTORS.filter(a => scene.characters?.[a]?.length);
  const props = new Set((scene.props ?? []).map(p => p.id));
  for (const [prop, owner] of Object.entries(scene.propOwners ?? {})) {
    if (!props.has(prop)) err({code: 'E_PROP', field: 'propOwners', message: `propOwners names "${prop}", which is not in scene.props.`});
    if (owner !== null && !actorsInScene.includes(owner)) err({code: 'E_ACTOR', field: 'propOwners', message: `propOwners gives "${prop}" to "${owner}", who is not in the scene.`});
  }

  // Per-event checks that do not need timing.
  for (const p of perfs) {
    const at = {event: p.id, actor: p.actor};
    extra(p, FIELDS.performance, at);
    if (!actorsInScene.includes(p.actor))
      err({...at, code: 'E_ACTOR', field: 'actor', message: `Actor "${p.actor}" is not in this scene.`, fix: 'Use koala (Dozlo) or duck (Dippa) with keyframes in this scene.'});
    if (!ACTIONS.includes(p.action))
      err({...at, code: 'E_ACTION', field: 'action', message: `Unknown action "${p.action}".`, fix: 'Use one of ' + ACTIONS.join(', ') + '.'});
    int(p.durationMs, 'durationMs', at, 1);
    const st = p.start as Record<string, unknown> | undefined;
    if (!st || typeof st !== 'object' || (('atMs' in st) === ('after' in st)))
      err({...at, code: 'E_START', field: 'start', message: 'start needs exactly one of atMs or after.'});
    else {
      extra(st, 'atMs' in st ? ['atMs'] : ['after', 'offsetMs'], at);
      if ('atMs' in st) int(st.atMs, 'start.atMs', at, 0);
      else {
        if (st.offsetMs !== undefined) int(st.offsetMs, 'start.offsetMs', at);
        if (typeof st.after !== 'string' || !ids.has(st.after))
          err({...at, code: 'E_UNKNOWN_REF', field: 'start.after', message: `start.after names "${String(st.after)}", which is not a marker or performance.`});
        else if (st.after === p.id) err({...at, code: 'E_CYCLE', field: 'start.after', message: 'A performance cannot start after itself.'});
      }
    }
    if (p.intensity !== undefined && !(typeof p.intensity === 'number' && p.intensity >= 0 && p.intensity <= 1))
      err({...at, code: 'E_RANGE', field: 'intensity', message: 'intensity must be from 0 to 1.'});
    if (p.side !== undefined && p.side !== 'L' && p.side !== 'R')
      err({...at, code: 'E_TYPE', field: 'side', message: 'side must be "L" or "R" (anatomical).'});
    if ((p.action === 'reach' || p.action === 'give') && !p.side)
      err({...at, code: 'E_TYPE', field: 'side', message: `${p.action} needs side "L" or "R".`});

    // Target.
    if (NEEDS_TARGET.includes(p.action) && !p.target && !(p.action === 'reach' && p.contact))
      err({...at, code: 'E_TARGET', field: 'target', message: `${p.action} needs a target.`});
    if (p.target) {
      const t = p.target as Target;
      const allowed = (FIELDS.target as Record<string, string[]>)[t.kind];
      if (!allowed) err({...at, code: 'E_TARGET', field: 'target.kind', message: `Unknown target kind "${String(t.kind)}".`, fix: 'Use point, actor, prop, viewer, path or fx.'});
      else {
        extra(t, allowed, at);
        if ('mode' in t && t.mode !== undefined && t.mode !== 'snapshot' && t.mode !== 'track')
          err({...at, code: 'E_TARGET', field: 'target.mode', message: 'target.mode must be snapshot or track.'});
        if (t.kind === 'point' && !(Number.isFinite(t.x) && Number.isFinite(t.y)))
          err({...at, code: 'E_NONFINITE', field: 'target', message: 'A point target needs finite x and y (world pixels).'});
        if (t.kind === 'actor') {
          if (t.id === p.actor) err({...at, code: 'E_TARGET', field: 'target.id', message: 'An actor cannot target itself.'});
          else if (!actorsInScene.includes(t.id)) err({...at, code: 'E_TARGET', field: 'target.id', message: `Target actor "${t.id}" is not in this scene.`});
          if (!['eyes', 'head', 'hand', 'body'].includes(t.anchor)) err({...at, code: 'E_TARGET', field: 'target.anchor', message: 'anchor must be eyes, head, hand or body.'});
        }
        if (t.kind === 'prop' && !props.has(t.id)) err({...at, code: 'E_TARGET', field: 'target.id', message: `Target prop "${t.id}" is not in scene.props.`});
        if (t.kind === 'viewer' && p.action === 'reach') err({...at, code: 'E_TARGET', field: 'target.kind', message: 'Cannot reach toward the viewer.'});
        if (t.kind === 'path' || t.kind === 'fx') {
          if (p.action !== 'look_at' && p.action !== 'hold_focus')
            err({...at, code: 'E_TARGET', field: 'target.kind', message: `A ${t.kind} target is for looking (look_at, hold_focus), not ${p.action}.`});
          if (mode === 'production')
            err({...at, code: 'E_UNSUPPORTED', field: 'target.kind', message: `Moving look targets (${t.kind}) are probe-only until Astra's native check and Todd's approval.`, fix: 'Render with --mode=probe.'});
        }
        if (t.kind === 'path') {
          const keys = Array.isArray(t.keys) ? t.keys : [];
          if (keys.length < 2) err({...at, code: 'E_TARGET', field: 'target.keys', message: 'A path target needs at least 2 keys {ms, x, y}.'});
          keys.forEach((k, i) => {
            extra(k, ['ms', 'x', 'y'], at);
            if (int(k.ms, `target.keys[${i}].ms`, at, 0) && i && k.ms <= keys[i - 1].ms)
              err({...at, code: 'E_TARGET', field: `target.keys[${i}].ms`, message: 'Path key times must increase.'});
            if (!(Number.isFinite(k.x) && Number.isFinite(k.y))) err({...at, code: 'E_NONFINITE', field: `target.keys[${i}]`, message: 'Path keys need finite x and y (world pixels).'});
          });
        }
        if (t.kind === 'fx' && !(scene.worldFx ?? []).some(f => f.id === t.id))
          err({...at, code: 'E_TARGET', field: 'target.id', message: `Target effect "${t.id}" is not in scene.worldFx.`});
      }
    }

    // Give.
    if (p.action === 'give') {
      if (!p.prop || !props.has(p.prop)) err({...at, code: 'E_PROP', field: 'prop', message: `give needs a prop from scene.props (got "${String(p.prop)}").`});
      if (!p.to || p.to === p.actor || !actorsInScene.includes(p.to)) err({...at, code: 'E_ACTOR', field: 'to', message: 'give needs "to": the other actor in the scene.'});
      if (p.support !== undefined) {
        if (mode !== 'probe' && mode !== 'plan')
          err({...at, code:'E_UNSUPPORTED', field:'support', message:'Supported transfers are diagnostic only.'});
        const {pickup, setDown} = p.support ?? {};
        if (p.support) extra(p.support,['pickup','setDown'],at);
        for (const t of [pickup,setDown]) if(t) extra(t,['ms','x','y','rotation'],at);
        if (![pickup,...(setDown ? [setDown] : [])].every(t => t && Number.isInteger(t.ms) && t.ms > 0 && t.ms < durationMs &&
          [t.x,t.y,t.rotation].every(Number.isFinite)))
          err({...at, code:'E_SPAN', field:'support', message:'Expected finite world poses and interior pickup and set-down times.'});
      }
      if (p.approachStartMs !== undefined) int(p.approachStartMs, 'approachStartMs', at, 0);
    } else if (p.support !== undefined || p.prop !== undefined || p.to !== undefined || p.approachStartMs !== undefined)
      err({...at, code: 'E_UNKNOWN_FIELD', field: p.prop !== undefined ? 'prop' : p.to !== undefined ? 'to' : 'approachStartMs', message: 'prop, to and approachStartMs belong to give only.'});

    // Path copy (A14): walk only.
    if (p.path !== undefined) {
      if (p.action !== 'walk') {
        err({...at, code: 'E_PATH_COPY', field: 'path', message: `path copy is only allowed on walk performances (got "${p.action}").`, fix: 'Set action to "walk" or remove path.'});
      } else if (typeof p.path !== 'object' || p.path === null || Array.isArray(p.path)) {
        err({...at, code: 'E_PATH_COPY', field: 'path', message: 'path must be an object {copyOf, delayMs, offset?}.', fix: 'Provide {copyOf: "<walk id>", delayMs: <ms>}.'});
      } else {
        extra(p.path, ['copyOf', 'delayMs', 'offset'], at);
        if (typeof p.path.copyOf !== 'string' || !p.path.copyOf) {
          err({...at, code: 'E_PATH_COPY', field: 'path.copyOf', message: 'path.copyOf must name a walk performance id.', fix: 'Set path.copyOf to the id of a walk performance in this scene.'});
        } else if (p.path.copyOf === p.id) {
          err({...at, code: 'E_PATH_COPY', field: 'path.copyOf', message: 'A walk performance cannot copy its own path.', fix: 'Point path.copyOf at another walk performance id.'});
        } else {
          const leader = perfById.get(p.path.copyOf);
          if (!leader) {
            err({...at, code: 'E_PATH_COPY', field: 'path.copyOf', message: `path.copyOf names "${p.path.copyOf}", which is not a performance in this scene.`, fix: 'Use the id of a walk performance in scene.performances.'});
          } else if (leader.action !== 'walk') {
            err({...at, code: 'E_PATH_COPY', field: 'path.copyOf', message: `path.copyOf names "${p.path.copyOf}", which is a "${leader.action}" performance, not a walk.`, fix: 'Copy a performance whose action is "walk".'});
          }
        }
        if (typeof p.path.delayMs !== 'number' || !Number.isFinite(p.path.delayMs) || !Number.isInteger(p.path.delayMs) || p.path.delayMs < 0 || p.path.delayMs > MAX_MS) {
          err({...at, code: 'E_PATH_COPY', field: 'path.delayMs', message: 'path.delayMs must be an integer number of milliseconds >= 0.', fix: 'Set path.delayMs to a non-negative integer (for example 600).'});
        }
        if (p.path.offset !== undefined) {
          if (typeof p.path.offset !== 'object' || p.path.offset === null || Array.isArray(p.path.offset)) {
            err({...at, code: 'E_PATH_COPY', field: 'path.offset', message: 'path.offset must be an object {x?, y?}.', fix: 'Provide finite pixel offsets, e.g. {x: -130, y: 0}.'});
          } else {
            extra(p.path.offset, ['x', 'y'], at);
            if (p.path.offset.x !== undefined && (typeof p.path.offset.x !== 'number' || !Number.isFinite(p.path.offset.x)))
              err({...at, code: 'E_PATH_COPY', field: 'path.offset.x', message: 'path.offset.x must be a finite number (world pixels).', fix: 'Use a finite number for path.offset.x.'});
            if (p.path.offset.y !== undefined && (typeof p.path.offset.y !== 'number' || !Number.isFinite(p.path.offset.y)))
              err({...at, code: 'E_PATH_COPY', field: 'path.offset.y', message: 'path.offset.y must be a finite number (world pixels).', fix: 'Use a finite number for path.offset.y.'});
          }
        }
      }
    }

    // Contact (B11/B13): resting paw/wing on an actor anchor or prop socket for holdMs.
    if (p.action === 'contact' && !p.contact)
      err({...at, code: 'E_TARGET', field: 'contact', message: 'contact action needs contact: {target, holdMs}.', fix: 'Add contact: {target: {kind: "actor"|"prop", id, anchor}, holdMs}.'});
    if (p.contact !== undefined) {
      if (p.action !== 'contact' && p.action !== 'reach') {
        err({...at, code: 'E_UNKNOWN_FIELD', field: 'contact', message: `contact belongs to contact or reach performances only (got "${p.action}").`, fix: 'Set action to "contact" or "reach", or remove contact.'});
      } else if (typeof p.contact !== 'object' || p.contact === null || Array.isArray(p.contact)) {
        err({...at, code: 'E_TYPE', field: 'contact', message: 'contact must be an object {target, holdMs}.'});
      } else {
        extra(p.contact, ['target', 'holdMs'], at);
        int(p.contact.holdMs, 'contact.holdMs', at, 1);
        const ct = p.contact.target as ContactTarget | undefined;
        if (!ct || typeof ct !== 'object' || (ct.kind !== 'actor' && ct.kind !== 'prop')) {
          err({...at, code: 'E_TARGET', field: 'contact.target', message: 'contact.target must be an actor or prop target.', fix: 'Use {kind: "actor", id, anchor} or {kind: "prop", id, anchor?}.'});
        } else if (ct.kind === 'actor') {
          extra(ct, ['kind', 'id', 'anchor'], at);
          if (ct.id === p.actor) err({...at, code: 'E_TARGET', field: 'contact.target.id', message: 'An actor cannot contact itself.'});
          else if (!actorsInScene.includes(ct.id)) err({...at, code: 'E_TARGET', field: 'contact.target.id', message: `Contact target actor "${ct.id}" is not in this scene.`});
          if (!['eyes', 'head', 'hand', 'body'].includes(ct.anchor)) err({...at, code: 'E_TARGET', field: 'contact.target.anchor', message: 'contact.target.anchor must be eyes, head, hand or body.'});
        } else {
          extra(ct, ['kind', 'id', 'anchor', 'socket'], at);
          if (!props.has(ct.id)) err({...at, code: 'E_TARGET', field: 'contact.target.id', message: `Contact target prop "${ct.id}" is not in scene.props.`});
        }
      }
    }

    // Emotion presets.
    if (p.emotion !== undefined && actorsInScene.includes(p.actor)) {
      const preset = contract.emotionPresets[p.actor]?.[p.emotion];
      if (!preset) err({...at, code: 'E_EMOTION', field: 'emotion', message: `No "${p.emotion}" preset for ${p.actor}.`, fix: 'Use a preset from contract/rig-contract.json; unsupported emotions are never mapped to happy.'});
      else if (!meets(preset.status, mode))
        err({...at, code: 'E_UNSUPPORTED', field: 'emotion', message: `Preset "${p.emotion}" is ${preset.status} for ${p.actor}; ${mode} mode needs more evidence.`, fix: preset.notes ?? 'Build and verify the preset first.'});
    }

    // Channels: explicit overrides and the ones the action implies.
    if (actorsInScene.includes(p.actor) && ACTIONS.includes(p.action)) {
      const seen = new Set<string>();
      for (const o of p.overrides ?? []) {
        extra(o, FIELDS.override, {...at, field: 'overrides'});
        if (seen.has(o.channel)) err({...at, code: 'E_OVERRIDE_CONFLICT', field: 'overrides.' + o.channel, message: `Channel "${o.channel}" is overridden twice in one performance.`});
        seen.add(o.channel);
        const cap = capability(p.actor, o.channel, contract);
        if (!cap || cap.kind !== 'continuous') {
          err({...at, code: 'E_UNKNOWN_CHANNEL', field: 'overrides.' + o.channel, message: `${p.actor} has no continuous channel "${o.channel}".`});
          continue;
        }
        if (!Number.isFinite(o.value)) err({...at, code: 'E_NONFINITE', field: 'overrides.' + o.channel, message: 'Override value must be finite.'});
        else if (cap.range && (o.value < cap.range[0] || o.value > cap.range[1]))
          err({...at, code: 'E_RANGE', field: 'overrides.' + o.channel, message: `${o.channel} must be within ${cap.range[0]}..${cap.range[1]} (${cap.units}).`});
        for (const k of ['easeInMs', 'easeOutMs'] as const) if (o[k] !== undefined) int(o[k], `overrides.${o.channel}.${k}`, at, 0);
        if (Number.isInteger(p.durationMs) && (o.easeInMs ?? 0) + (o.easeOutMs ?? 0) > p.durationMs)
          err({...at, code: 'E_TRANSITION_TOO_LONG', field: 'overrides.' + o.channel, message: `Ease in + out (${(o.easeInMs ?? 0) + (o.easeOutMs ?? 0)} ms) is longer than the performance (${p.durationMs} ms).`, fix: 'Shorten the eases or lengthen the performance.'});
      }
      const needed = new Set([...IMPLIED[p.action](p), ...seen]);
      for (const ch of needed) {
        const cap = capability(p.actor, ch, contract);
        if (cap && !meets(cap.status, mode))
          err({...at, code: 'E_UNSUPPORTED', field: ch, message: `${ch} is ${cap.status} on ${p.actor}; ${mode} mode needs ${mode === 'production' ? 'verified' : 'wired'}.`, fix: cap.evidence ?? cap.calibration ?? 'Needs native evidence on the rig.'});
      }
    }
  }
  // Reject cycles in path.copyOf chains.
  for (const p of perfs) {
    if (p.action !== 'walk' || !p.path?.copyOf) continue;
    const seen = new Set<string>([p.id]);
    const chain = [p.id];
    let cur: string | undefined = p.path.copyOf;
    while (cur) {
      if (seen.has(cur)) {
        err({event: p.id, actor: p.actor, code: 'E_PATH_COPY', field: 'path.copyOf',
          message: `path.copyOf references form a cycle: ${[...chain, cur].join(' -> ')}.`,
          fix: 'Have the follower copy an independent walk performance.'});
        break;
      }
      seen.add(cur);
      chain.push(cur);
      const next = perfById.get(cur);
      cur = next?.action === 'walk' ? next.path?.copyOf : undefined;
    }
  }
  if (out.some(d => d.code.startsWith('E_'))) return {diagnostics: out};

  // Timing: resolve starts through markers and event ends, rejecting cycles.
  const markerAt = new Map(markers.map(m => [m.id, m.atMs]));
  const byId = new Map(perfs.map(p => [p.id, p]));
  const startOf = new Map<string, number>();
  const visiting = new Set<string>();
  const resolve = (id: string, chain: string[]): number | undefined => {
    if (startOf.has(id)) return startOf.get(id);
    if (visiting.has(id)) {
      err({event: id, code: 'E_CYCLE', field: 'start.after', message: 'Start references form a cycle: ' + [...chain, id].join(' -> ') + '.'});
      return undefined;
    }
    visiting.add(id);
    const p = byId.get(id)!;
    let t: number | undefined;
    if ('atMs' in p.start) t = p.start.atMs;
    else {
      const ref = p.start.after;
      const base = markerAt.has(ref) ? markerAt.get(ref) : (() => {
        const s = resolve(ref, [...chain, id]);
        return s === undefined ? undefined : s + byId.get(ref)!.durationMs;
      })();
      t = base === undefined ? undefined : base + (p.start.offsetMs ?? 0);
    }
    visiting.delete(id);
    if (t !== undefined) startOf.set(id, t);
    return t;
  };
  for (const p of perfs) resolve(p.id, []);
  if (out.some(d => d.code === 'E_CYCLE')) return {diagnostics: dedupe(out)};

  const events: ResolvedEvent[] = perfs.map(p => ({...p, startMs: startOf.get(p.id)!, endMs: startOf.get(p.id)! + p.durationMs}));
  for (const e of events) {
    if (e.startMs < 0) err({event: e.id, actor: e.actor, timeMs: e.startMs, code: 'E_SPAN', field: 'start', message: 'Resolved start is before 0 ms.'});
    if (e.approachStartMs !== undefined && e.approachStartMs > e.startMs)
      err({event: e.id, actor: e.actor, timeMs: e.approachStartMs, code: 'E_SPAN', field: 'approachStartMs', message: `approachStartMs (${e.approachStartMs}) is after contact starts (${e.startMs}).`, fix: 'The approach must start at or before contact.'});
    if (e.endMs > durationMs) err({event: e.id, actor: e.actor, timeMs: e.endMs, code: 'E_OUT_OF_SHOT', field: 'durationMs', message: `Ends at ${e.endMs} ms, after the scene ends (${durationMs} ms).`, fix: 'Shorten it, start it earlier, or lengthen the scene.'});
    if (e.contact && e.startMs + 150 + e.contact.holdMs > durationMs)
      err({event: e.id, actor: e.actor, timeMs: e.startMs + 150 + e.contact.holdMs, code: 'E_OUT_OF_SHOT', field: 'contact.holdMs', message: `Contact hold ends at ${e.startMs + 150 + e.contact.holdMs} ms, after the scene ends (${durationMs} ms).`, fix: 'Shorten contact.holdMs, start earlier, or lengthen the scene.'});
  }

  // Overlapping overrides of one channel on one actor: no array-order tie breaking.
  const byChannel = new Map<string, ResolvedEvent[]>();
  for (const e of events) for (const o of e.overrides ?? []) {
    const key = e.actor + '.' + o.channel;
    byChannel.set(key, [...(byChannel.get(key) ?? []), e]);
  }
  for (const [key, list] of byChannel) {
    const sorted = [...list].sort((a, b) => a.startMs - b.startMs || a.id.localeCompare(b.id));
    for (let i = 1; i < sorted.length; i++) for (let j = 0; j < i; j++) {
      const a = sorted[j], b = sorted[i];
      if (b.startMs < a.endMs)
        err({event: b.id, actor: b.actor, timeMs: b.startMs, code: 'E_OVERRIDE_CONFLICT', field: key.split('.')[1],
          message: `"${a.id}" and "${b.id}" both override ${key} between ${b.startMs} and ${Math.min(a.endMs, b.endMs)} ms.`,
          fix: 'Move one of them, or replace the earlier cue explicitly.'});
    }
  }

  // Dialogue: one line at a time per speaker.
  const lines = [...(scene.dialogue ?? [])].sort((a, b) => a.startSec - b.startSec);
  for (let i = 1; i < lines.length; i++) for (let j = 0; j < i; j++)
    if (lines[i].speaker === lines[j].speaker && lines[i].startSec < lines[j].endSec)
      err({actor: lines[i].speaker, event: lines[i].id, timeMs: Math.round(lines[i].startSec * 1000), code: 'E_SPEECH_OVERLAP', field: 'dialogue',
        message: `"${lines[j].id}" and "${lines[i].id}" overlap for the same speaker.`});

  // Prop ownership through gives, in time order.
  const owners = new Map<string, ActorId | null>(Object.entries(scene.propOwners ?? {}));
  const handoffs: Handoff[] = [];
  const gives = events.filter(e => e.action === 'give').sort((a, b) => a.endMs - b.endMs || a.id.localeCompare(b.id));
  for (let i = 0; i < gives.length; i++) {
    const g = gives[i];
    const twin = gives.find((h, j) => j !== i && h.prop === g.prop && h.endMs === g.endMs);
    if (twin && twin.id < g.id) continue;
    if (twin) {
      err({event: g.id, actor: g.actor, timeMs: g.endMs, code: 'E_COMPETING_OWNER', field: 'prop', message: `"${g.id}" and "${twin.id}" both transfer "${g.prop}" at ${g.endMs} ms.`});
      continue;
    }
    const owner = owners.get(g.prop!) ?? null;
    if (g.support && (owner !== null || handoffs.some(h=>h.prop===g.prop) ||
        !(g.support.pickup?.ms <= (g.approachStartMs ?? g.startMs) && (g.support.setDown === undefined || g.support.setDown.ms > g.endMs)))) {
      err({event:g.id, actor:g.actor, code:'E_SPAN', field:'support', message:'A supported give needs world ownership and pickup before approach, set-down after transfer.'});
      continue;
    }
    if (!g.support && owner !== g.actor) {
      err({event: g.id, actor: g.actor, timeMs: g.endMs, code: 'E_NOT_OWNER', field: 'prop', message: `${g.actor} gives "${g.prop}" at ${g.endMs} ms but its owner then is ${owner ?? 'the world'}.`, fix: 'Set propOwners or add the earlier transfer.'});
      continue;
    }
    owners.set(g.prop!, g.support ? null : g.to!);
    handoffs.push({...(g.support ? {support:g.support} : {}), prop: g.prop!, from: g.actor, to: g.to!, approachStartMs: g.approachStartMs ?? g.startMs, contactMs: g.startMs, transferMs: g.endMs, event: g.id});
  }

  // Path copy: reject overlapping copied walks on the same actor, and warn if a follower overlaps its leader.
  const copyWalks = events.filter(e => e.action === 'walk' && e.path);
  if (copyWalks.length) {
    for (const actor of actorsInScene) {
      const list = copyWalks.filter(e => e.actor === actor).sort((a, b) => a.startMs - b.startMs || a.id.localeCompare(b.id));
      for (let i = 1; i < list.length; i++) {
        const a = list[i - 1], b = list[i];
        if (b.startMs < a.endMs)
          err({event: b.id, actor, timeMs: b.startMs, code: 'E_PATH_COPY', field: 'path',
            message: `"${a.id}" and "${b.id}" both copy a walk path for ${actor} between ${b.startMs} and ${Math.min(a.endMs, b.endMs)} ms.`,
            fix: 'Separate the two copied walks in time so only one is active at once.'});
      }
    }
    if (!out.some(d => d.code.startsWith('E_'))) {
      const resolvedKeys = resolvePathCopies(scene, events);
      out.push(...checkPathOverlaps(scene, events, resolvedKeys));
    }
  }

  if (out.some(d => d.code.startsWith('E_'))) return {diagnostics: dedupe(out)};
  return {
    diagnostics: dedupe(out),
    resolved: {scene: S, durationMs, seed: scene.seed!, markers, events, handoffs},
  };
}

function dedupe(list: Diagnostic[]) {
  const seen = new Set<string>();
  return list.filter(d => {
    const k = JSON.stringify(d);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
