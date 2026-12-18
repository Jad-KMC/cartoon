// Layer mixer (ENG-LAYERS) with lead-and-follow timing (ENG-TIMING), seeded variation
// (ENG-SEED) and personality profiles (ENG-PERSONA).
//
// Output is a pure function of time per actor: continuous channel values in screen space
// (gazeX/headTurn positive = screen right; the PIPE-BIND adapter mirrors once into rig space)
// plus, per channel, which source owns it. Nothing depends on the sample rate, the order
// performances are written in, or the other actor's events.
//
// Layers, lowest to highest precedence:
//   rest      neutral values
//   idle      breathing, small eye wander, automatic blinks (seeded; zero with variation 0)
//   acting    looks (eyes, then head, then body), focus holds, blinks, face presets
//   override  authored per-channel overrides, eased against the live value underneath
// Protected: dialogue owns the mouth (mouthCurve eases to 0 while the actor speaks);
// viewer-contact holds get no automatic blinks or eye wander.

import {CONTRACT, Contract, Mode, capability, foot, meets} from './contract';
import {Diagnostic} from './diagnostics';
import {canonical, digest} from './hash';
import {placementAt, resolvePathCopies} from './path-copy';
import {ANCHORS, FACE_PRESETS, FaceChannel, PERSONAS, Persona, personaDigest} from './persona';
import {RANDOM_ALGORITHM, stream} from './random';
import type {ContactTarget, Resolved, ResolvedEvent, Target} from './schema';
import {Point, localToWorld, worldToLocal} from './transform';
import {REACH_CALIBRATION, ReachCalibration, ReachGoal, aim, beyondReach, postureOf, reachKey} from './reach';
import {ActorId, PerformanceScene} from './types';

export {placementAt};

export const MIXER_VERSION = 1;
const UNLEARNED_PX = 35;

export const MIXER_CHANNELS = ['gazeX', 'gazeY', 'headTurn', 'headTilt', 'headPitch', 'bodyLean', 'breath',
  'lidL', 'lidR', 'browL', 'browR', 'mouthCurve',
  'reachRX', 'reachRY', 'reachRWeight', 'reachLX', 'reachLY', 'reachLWeight', 'gripR', 'gripL'] as const;
/** Hand channels: only an actor with reach, give or draw_stroke events writes them (no extra native writes elsewhere). */
const HAND_CHANNELS = new Set<string>(['reachRX', 'reachRY', 'reachRWeight', 'reachLX', 'reachLY', 'reachLWeight', 'gripR', 'gripL']);
const HAND_ACTIONS = new Set(['reach', 'give', 'draw_stroke', 'contact']);
/** Reach weight ease in/out (ms), capped at 40% of the event. Contact (B11/B13) eases 150 ms in/out. Grip keys: 0 open, 5 pencil, 8 closed, -1 the live action. */
const REACH_EASE_MS = 350;
export const CONTACT_EASE_MS = 150;
const GRIP = {open: 0, pencil: 5, closed: 8, live: -1};
export type MixerChannel = typeof MIXER_CHANNELS[number];

export interface MixerOptions {
  mode?: Mode;
  contract?: Contract;
  personas?: Record<ActorId, Persona>;
  /** 0 = no idle randomness (blinks at the mean interval, no eye wander); 1 = full. */
  variation?: number;
  /** Learned IK target -> grip socket maps and reach envelopes (default: contract/reach-calibration.json). */
  reach?: ReachCalibration;
  /**
   * H7 gaze lock (probe only until Astra's native check and Todd's approval): the eyes carry whatever part
   * of a look the head cannot show (a head channel this mode does not lower, or past its contract aimRange),
   * looks at one target with a gap shorter than the release are bridged, and every hold is checked
   * (W_GAZE_LOCK) so the eyes stay on the target for the whole look.
   */
  gazeLock?: boolean;
  /** F5 calm base (probe only): lower the breath channel (slow rise and release, an inhale before each line). */
  calm?: boolean;
  /** H15: where a scene's world effect (scene.worldFx id) is at a time, in world px. Supplied by the renderer. */
  fxAt?: (id: string, ms: number) => Point | undefined;
}

/** Gaze units the eyes may miss a held target by before W_GAZE_LOCK (0.05 = about 20 px at Dozlo's range). */
export const GAZE_LOCK_TOLERANCE = 0.05;

export interface Mark {ms: number; why: string}

export interface ActorCurves {
  actor: ActorId;
  /** Channels this actor's rig has. */
  channels: MixerChannel[];
  /** Channels computed but not lowered, because the rig control does not meet the mode yet. */
  skipped: MixerChannel[];
  /** Semantic values (screen space, clamped to the contract range). */
  valueAt(ms: number): Record<string, number>;
  /** Source owning each channel at ms: rest, idle, blink, speech, an event id, or override:<id>. */
  ownerAt(ms: number): Record<string, string>;
  /** Where each full-weight grip socket must land (rig-local px); empty while a hand is easing or resting. */
  goalAt(ms: number): ReachGoal[];
  /** Native data for the lowered channels (nativeProperty -> value), rounded to 1e-6. */
  lower(ms: number): Record<string, number>;
  /** Times the manifest must sample (motion starts, arrivals, blink peaks). */
  marks: Mark[];
  /**
   * Where the eyes point (gaze plus the part of the head turn and pitch the rig shows), and where the active
   * look wants them, in screen gaze units. `want` is undefined outside a look.
   */
  aimAt(ms: number): {shown: Point; want?: Point; look?: string};
}

export interface MixResult {
  actors: Partial<Record<ActorId, ActorCurves>>;
  diagnostics: Diagnostic[];
  /** What the manifest records so a render can be traced to its acting settings. */
  acting: {mixerVersion: number; personaDigest: string; randomAlgorithm: string; variation: number; gazeLock?: true; calm?: true};
  /** Which hand holds each tracked prop, from each time on (initial owners hold in R). */
  propHands: PropHands;
}

export type PropHands = Record<string, Array<{ms: number; actor: ActorId | null; side: 'R' | 'L'}>>;
const handSide = (e: {action: string; side?: 'L' | 'R'}): 'R' | 'L' => e.action === 'draw_stroke' ? 'R' : (e.side ?? 'R');

/** Initial owners hold in R; a recipient holds in the hand of its reach, give or draw_stroke active at transfer. */
export function propHandsOf(scene: PerformanceScene, resolved: Resolved): PropHands {
  const out: PropHands = {};
  for (const [prop, owner] of Object.entries(scene.propOwners ?? {})) out[prop] = [{ms: 0, actor: owner, side: 'R'}];
  for (const h of [...resolved.handoffs].sort((a, b) => a.transferMs - b.transferMs || a.event.localeCompare(b.event))) {
    const reaching = resolved.events.filter(e => e.actor === h.to && HAND_ACTIONS.has(e.action) && e.startMs <= h.transferMs && h.transferMs <= e.endMs).at(-1);
    // A supported give: the giver closes its hand from pickup, and the recipient's hand opens again at set-down.
    const give = resolved.events.find(e => e.id === h.event);
    if (h.support) (out[h.prop] ??= []).push({ms: h.support.pickup.ms, actor: h.from, side: give ? handSide(give) : 'R'});
    (out[h.prop] ??= []).push({ms: h.transferMs, actor: h.to, side: reaching ? handSide(reaching) : 'R'});
    if (h.support?.setDown) (out[h.prop] ??= []).push({ms: h.support.setDown.ms, actor: null, side: 'R'});
  }
  return out;
}

/** F5 breath around speech: inhale over inhaleMs before a line, let out to spokenOut of the depth over outMs, recover after. */
const BREATH = {inhaleMs: 600, outMs: 3000, spokenOut: 0.15, recoverMs: 800};

const smooth = (p: number) => p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p);
const clamp = (v: number, lo: number, hi: number) => v < lo ? lo : v > hi ? hi : v;
const ATTENTION = new Set(['look_at', 'hold_focus', 'draw_stroke']);

/** A channel built from segments; each eases from wherever the channel was to its target. */
class Track {
  private segs: Array<{t0: number; dur: number; to: (t: number) => number; overshoot: number; src: string}> = [];
  private from = new Map<number, number>();
  constructor(readonly rest = 0) {}
  add(t0: number, dur: number, to: number | ((t: number) => number), src: string, overshoot = 0) {
    this.segs.push({t0, dur: Math.max(1, dur), to: typeof to === 'number' ? () => to : to, overshoot, src});
    // At the same instant a release goes first, so a look that starts as another ends wins.
    const rank = (x: {src: string}) => x.src.startsWith('release:') ? 0 : 1;
    this.segs.sort((a, b) => a.t0 - b.t0 || rank(a) - rank(b) || a.src.localeCompare(b.src));
    this.from.clear();
  }
  private index(t: number) {
    let i = -1;
    for (let k = 0; k < this.segs.length; k++) if (this.segs[k].t0 <= t) i = k; else break;
    return i;
  }
  private start(i: number): number {
    if (!this.from.has(i)) this.from.set(i, i === 0 ? this.rest : this.eval(this.segs[i].t0, i - 1));
    return this.from.get(i)!;
  }
  private eval(t: number, i: number): number {
    if (i < 0) return this.rest;
    const s = this.segs[i];
    const p = (t - s.t0) / s.dur;
    const e = p >= 1 ? 1 : smooth(p) + s.overshoot * Math.sin(Math.PI * clamp(p, 0, 1)) * clamp(p, 0, 1);
    const from = this.start(i);
    return from + (s.to(t) - from) * e;
  }
  value(t: number) {
    return this.eval(t, this.index(t));
  }
  source(t: number) {
    const i = this.index(t);
    return i < 0 ? 'rest' : this.segs[i].src;
  }
}

/** A path target's position: Catmull-Rom through its keys (passes through each), held before the first and after the last. */
export function pathAt(keys: Array<{ms: number; x: number; y: number}>, ms: number): Point {
  if (ms <= keys[0].ms) return {x: keys[0].x, y: keys[0].y};
  const n = keys.length;
  if (ms >= keys[n - 1].ms) return {x: keys[n - 1].x, y: keys[n - 1].y};
  let i = 0;
  while (keys[i + 1].ms <= ms) i++;
  const p0 = keys[Math.max(0, i - 1)], p1 = keys[i], p2 = keys[i + 1], p3 = keys[Math.min(n - 1, i + 2)];
  const t = (ms - p1.ms) / (p2.ms - p1.ms);
  // Tangents scaled to each segment's duration, so uneven key spacing does not overshoot.
  const d = p2.ms - p1.ms;
  const tan = (a: typeof p0, b: typeof p0, c: typeof p0, k: 'x' | 'y') => (c[k] - a[k]) / Math.max(1, c.ms - a.ms) * d;
  const h = (k: 'x' | 'y') => {
    const m1 = tan(p0, p1, p2, k), m2 = tan(p1, p2, p3, k);
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1[k] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[k] + (t3 - t2) * m2;
  };
  return {x: h('x'), y: h('y')};
}

function propAt(scene: PerformanceScene, id: string, ms: number): Point | undefined {
  const keys = scene.props?.find(p => p.id === id)?.keyframes;
  if (!keys?.length) return undefined;
  const t = ms / 1000;
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1].sec <= t) i++;
  const a = keys[i], b = keys[i + 1];
  if (!b || t <= a.sec) return {x: a.x, y: a.y};
  const p = (t - a.sec) / (b.sec - a.sec);
  return {x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p};
}

export function mix(scene: PerformanceScene, resolved: Resolved, opts: MixerOptions = {}): MixResult {
  const contract = opts.contract ?? CONTRACT;
  const mode = opts.mode ?? 'production';
  const personas = opts.personas ?? PERSONAS;
  const variation = clamp(opts.variation ?? 1, 0, 1);
  const diagnostics: Diagnostic[] = [];
  const actors: Partial<Record<ActorId, ActorCurves>> = {};
  const durationMs = resolved.durationMs;
  const propHands = propHandsOf(scene, resolved);
  const gazeLock = !!opts.gazeLock, calm = !!opts.calm;
  if (mode === 'production') for (const [on, name] of [[gazeLock, 'gazeLock'], [calm, 'calm']] as const) if (on)
    diagnostics.push({scene: resolved.scene, code: 'E_UNSUPPORTED', field: 'mixer.' + name,
      message: `${name} is probe-only until Astra's native check and Todd's approval.`, fix: 'Render it with --mode=probe.'});

  const characters = resolvePathCopies(scene, resolved.events);
  const anchorWorld = (actor: ActorId, anchor: keyof typeof ANCHORS['koala'], ms: number) =>
    localToWorld(ANCHORS[actor][anchor], placementAt(characters[actor], ms), foot(actor, contract));
  const contactTargetWorld = (t: ContactTarget, ms: number): Point | undefined => {
    if (t.kind === 'actor') return anchorWorld(t.id, t.anchor, ms);
    const base = propAt(scene, t.id, ms);
    if (!base) return undefined;
    const prop = scene.props?.find(p => p.id === t.id);
    const key = (t.anchor ?? t.socket) as ActorId | undefined;
    const g = key && prop?.grips?.[key];
    if (!prop?.size || !g) return base;
    const kf = prop.keyframes.filter(f => f.sec * 1000 <= ms).at(-1) ?? prop.keyframes[0];
    const s = kf?.scale ?? 1, rot = kf?.rotation ?? 0;
    const dx = (g[0] - prop.size[0] / 2) * s, dy = (g[1] - prop.size[1] / 2) * s;
    return {x: base.x + dx * Math.cos(rot) - dy * Math.sin(rot), y: base.y + dx * Math.sin(rot) + dy * Math.cos(rot)};
  };
  const targetWorld = (t: Target, ms: number): Point | undefined => {
    if (t.kind === 'point') return {x: t.x, y: t.y};
    if (t.kind === 'actor') return anchorWorld(t.id, t.anchor, ms);
    if (t.kind === 'prop') return propAt(scene, t.id, ms);
    if (t.kind === 'path') return pathAt(t.keys, ms);
    if (t.kind === 'fx') return opts.fxAt?.(t.id, ms);
    return undefined;
  };
  if (!opts.fxAt) for (const e of resolved.events) if (e.target?.kind === 'fx')
    diagnostics.push({scene: resolved.scene, actor: e.actor, event: e.id, timeMs: e.startMs, code: 'E_TARGET', field: 'target.id',
      message: `"${e.id}" looks at world effect "${e.target.id}", but no effect positions were supplied to the mixer.`,
      fix: 'Plan through remotion-studio (rig.ts passes the scene\'s worldFx positions), or use a path target.'});

  // Feet must not slide: a character only travels while a locomotion with a known stride plays, at that stride's pace.
  const STATIONARY = new Set(['idle_stand', 'seated', 'sit_down', 'stand_up']);
  for (const actor of (['koala', 'duck'] as ActorId[])) {
    const keys = characters?.[actor] ?? [];
    keys.forEach((a, i) => {
      const b = keys[i + 1];
      if (!b || b.sec <= a.sec) return;
      const dist = Math.abs(b.x - a.x), secs = b.sec - a.sec, scale = a.scale ?? 1;
      if (dist < 1) return;
      const stride = contract.rigs[actor].stride?.[a.locomotion];
      const code = mode === 'plan' ? 'W_FOOT_SLIDE' : 'E_FOOT_SLIDE';
      if (STATIONARY.has(a.locomotion)) {
        diagnostics.push({scene: resolved.scene, actor, timeMs: Math.round(a.sec * 1000), code, field: 'locomotion',
          message: `${actor} moves ${Math.round(dist)} px between ${a.sec} s and ${b.sec} s while ${a.locomotion} plays, so its feet slide.`,
          fix: 'Key a walking locomotion (walk_calm) on the key where the move starts, and idle on the key where it ends.'});
      } else if (stride) {
        const allowed = stride.pxPerSec * scale * 1.15;
        if (dist / secs > allowed) {
          const need = dist / (stride.pxPerSec * scale * 1.15);
          diagnostics.push({scene: resolved.scene, actor, timeMs: Math.round(a.sec * 1000), code, field: 'locomotion',
            message: `${actor} travels ${Math.round(dist / secs)} px/s during ${a.locomotion} (${a.sec} s to ${b.sec} s), but a cycle that keeps its planted foot still covers ${Math.round(stride.pxPerSec * scale)} px/s.`,
            fix: `Make the walk at least ${need.toFixed(1)} s long, start it ${Math.round(dist - allowed * secs)} px closer, or accept foot slide with --mode plan.`});
        }
      }
    });
  }

  const cal = opts.reach ?? REACH_CALIBRATION;
  const postureAt = (actor: ActorId, ms: number) => postureOf(characters[actor]?.filter(k => k.sec * 1000 <= ms).at(-1)?.locomotion);

  // Handoff geometry: when the prop names where each character holds it, the giver presents the
  // midpoint between the two grips at its target, and each hand's goal is its own grip point on
  // the prop (the hands end up exactly the prop's grip span apart, so both can hold it at once).
  const geometry = new Map<string, {anchor: ResolvedEvent; offset: Point}>();
  const handEventsAll = resolved.events.filter(e => HAND_ACTIONS.has(e.action));
  for (const h of resolved.handoffs) {
    const prop = scene.props?.find(p => p.id === h.prop);
    const gf = prop?.grips?.[h.from], gt = prop?.grips?.[h.to];
    if (!prop || !gf || !gt || h.support) continue;
    const give = resolved.events.find(e => e.id === h.event);
    const gSide = give ? handSide(give) : 'R';
    const anchor = handEventsAll.filter(e => e.actor === h.from && handSide(e) === gSide && e.target && e.startMs <= h.contactMs && h.contactMs <= e.endMs).at(-1);
    if (!anchor) {
      diagnostics.push({scene: resolved.scene, actor: h.from, event: h.event, timeMs: h.contactMs, code: 'W_HANDOFF_POINT', field: 'target',
        message: `${h.from} has no reach with a target on its ${gSide} hand at contact, so the hands are not placed on the prop's grips.`,
        fix: `Add a reach on side ${gSide} whose target is where the prop is presented, covering ${h.contactMs} ms.`});
      continue;
    }
    const rSide = propHands[h.prop]?.find(c => c.actor === h.to && c.ms === h.transferMs)?.side ?? 'R';
    const k = prop.keyframes.filter(f => f.sec * 1000 <= h.contactMs).at(-1) ?? prop.keyframes[0];
    const scale = k?.scale ?? 1;
    const vx = gf[0] - gt[0], vy = gf[1] - gt[1];
    const giverRight = placementAt(characters[h.from], h.contactMs).x >= placementAt(characters[h.to], h.contactMs).x;
    const theta = prop.handoffRotation ?? Math.atan2(0, giverRight ? 1 : -1) - Math.atan2(vy, vx);
    const cx = (gf[0] + gt[0]) / 2, cy = (gf[1] + gt[1]) / 2;
    const off = (g: [number, number]): Point => {
      const x = (g[0] - cx) * scale, y = (g[1] - cy) * scale;
      return {x: x * Math.cos(theta) - y * Math.sin(theta), y: x * Math.sin(theta) + y * Math.cos(theta)};
    };
    for (const e of handEventsAll) {
      if (e.actor === h.from && handSide(e) === gSide && e.startMs < h.transferMs && e.endMs > h.contactMs) geometry.set(e.id, {anchor, offset: off(gf)});
      if (e.actor === h.to && handSide(e) === rSide && e.startMs <= h.transferMs && h.transferMs <= e.endMs) geometry.set(e.id, {anchor, offset: off(gt)});
    }
  }

  for (const actor of (['koala', 'duck'] as ActorId[]).filter(a => characters?.[a]?.length)) {
    const P = personas[actor];
    const rng = (name: string, occurrence: number) => stream({seed: resolved.seed, scene: resolved.scene, actor, stream: name, occurrence});
    const events = resolved.events.filter(e => e.actor === actor).sort((a, b) => a.startMs - b.startMs || a.id.localeCompare(b.id));
    const marks: Mark[] = [];
    const mark = (ms: number, why: string) => {
      const r = Math.round(ms);
      if (r >= 0 && r <= durationMs) marks.push({ms: r, why});
    };
    const handEvents = events.filter(e => HAND_ACTIONS.has(e.action));
    const channels = MIXER_CHANNELS.filter(c => capability(actor, c, contract)?.kind === 'continuous'
      && (!HAND_CHANNELS.has(c) || handEvents.length > 0));

    // --- Attention: group overlapping looks at the same target; different targets conflict.
    const looks = events.filter(e => ATTENTION.has(e.action) && e.target);
    const groups: Array<{ids: string[]; start: number; end: number; target: Target; kind: string; intensity: number}> = [];
    for (const e of looks) {
      const g = groups.at(-1);
      const same = g && canonical({...g.target, mode: undefined}) === canonical({...e.target!, mode: undefined});
      // Looks at the same target that touch end to start are one look: releasing to rest at the seam would
      // pull the eyes off the target while the head stays on it (the eyes then look away from the target).
      // With gaze lock, a short gap between looks at one target is bridged too (the eyes would drop toward the viewer).
      if (g && (e.startMs < g.end || (same && (e.startMs === g.end || (gazeLock && e.startMs - g.end < P.releaseMs))))) {
        if (!same) {
          diagnostics.push({scene: resolved.scene, actor, event: e.id, timeMs: e.startMs, code: 'E_ATTENTION_CONFLICT', field: 'target',
            message: `"${g.ids.at(-1)}" and "${e.id}" ask ${actor} to look at different things between ${e.startMs} and ${Math.min(g.end, e.endMs)} ms.`,
            fix: 'Let one end before the other starts, or give both the same target.'});
          continue;
        }
        g.ids.push(e.id);
        g.end = Math.max(g.end, e.endMs);
        g.intensity = Math.max(g.intensity, e.intensity ?? 0.5);
        continue;
      }
      groups.push({ids: [e.id], start: e.startMs, end: e.endMs, target: e.target!, kind: e.action, intensity: e.intensity ?? 0.5});
    }

    const eyeX = new Track(), eyeY = new Track(), head = new Track(), pitch = new Track(), lean = new Track();
    const aims: Array<{start: number; end: number; arrive: number; id: string; aim: (ms: number) => Point}> = [];
    const viewerSpans: Array<[number, number]> = [];
    const turnBlinks: number[] = [];
    let prevAim = {x: 0, y: 0};
    for (const g of groups) {
      const id = g.ids[0];
      const viewer = g.target.kind === 'viewer';
      const snapshot = !viewer && (g.target as {mode?: string}).mode === 'snapshot';
      const eyes = (ms: number) => anchorWorld(actor, 'eyes', ms);
      const aim = (ms: number) => {
        if (viewer) return {x: P.viewer.gazeX + P.viewer.headTurn, y: P.viewer.gazeY};
        const at = snapshot ? g.start : ms;
        const w = targetWorld(g.target, at);
        if (!w) return {x: 0, y: 0};
        const e = eyes(at);
        return {x: (w.x - e.x) / P.gazeRangePx[0], y: (w.y - e.y) / P.gazeRangePx[1]};
      };
      const headIn = viewer ? 0 : smooth((g.intensity - P.headThreshold) / 0.15 + 0.5);
      const bodyIn = viewer ? 0 : smooth((g.intensity - P.bodyThreshold) / 0.15 + 0.5);
      const facing = (ms: number) => P.facing * (placementAt(characters[actor], ms).flipX ? -1 : 1);
      const delay = g.kind === 'look_at' ? P.reactionDelayMs : 0;
      const tE = g.start + delay;
      const tH = tE + P.headLagMs, tB = tE + P.bodyLagMs;
      const headTo = (ms: number) => viewer ? P.viewer.headTurn : clamp(P.headShare * headIn * aim(ms).x, -1, 1);
      eyeX.add(tE, P.eyeMs, ms => aim(ms).x, id);
      eyeY.add(tE, P.eyeMs, ms => aim(ms).y, id);
      head.add(tH, P.headMs, headTo, id, P.overshoot);
      pitch.add(tH, P.headMs, ms => viewer ? 0 : clamp(P.pitchShare * headIn * aim(ms).y, -1, 1), id, P.overshoot);
      lean.add(tB, P.bodyMs, ms => P.bodyShare * bodyIn * clamp(aim(ms).x * facing(ms) * 2, -0.5, 1), id);
      // Release back to rest after the look ends.
      const rel = g.end;
      eyeX.add(rel, P.releaseMs * 0.5, 0, 'release:' + id);
      eyeY.add(rel, P.releaseMs * 0.5, 0, 'release:' + id);
      head.add(rel, P.releaseMs, 0, 'release:' + id);
      pitch.add(rel, P.releaseMs, 0, 'release:' + id);
      lean.add(rel, P.releaseMs * 1.2, 0, 'release:' + id);
      for (const [t, why] of [[g.start, 'start'], [tE, 'eyes'], [tE + P.eyeMs, 'eyes-arrive'], [tH, 'head'], [tH + P.headMs, 'head-arrive'],
        [tB, 'body'], [rel, 'release'], [rel + P.releaseMs, 'rest']] as Array<[number, string]>) mark(t, `${why}:${id}`);
      if (viewer) viewerSpans.push([g.start, g.end]);
      aims.push({start: g.start, end: g.end, arrive: tE + P.eyeMs, id, aim});
      const a = aim(g.start);
      if (!viewer && g.kind === 'look_at' && Math.hypot(a.x - prevAim.x, a.y - prevAim.y) > P.blink.turnThreshold
          && (variation === 0 ? P.blink.turnChance >= 0.5 : rng('turn-blink:' + id, 0)() < P.blink.turnChance))
        turnBlinks.push(tE);
      prevAim = viewer ? {x: P.viewer.gazeX, y: P.viewer.gazeY} : a;
    }
    // Rest windows (no look active or releasing) get idle eye wander, ramped over 120 ms.
    const busy = groups.map(g => [g.start, g.end + P.releaseMs] as [number, number]);
    const restGate = (ms: number) => {
      let gate = 1;
      for (const [s, e] of busy) {
        if (ms >= s && ms < e) return 0;
        if (ms < s) gate = Math.min(gate, clamp((s - ms) / 120, 0, 1));
        else gate = Math.min(gate, clamp((ms - e) / 120, 0, 1));
      }
      return gate;
    };

    // --- Idle eye wander (seeded saccades).
    const saccades: Array<{t: number; x: number; y: number}> = [];
    if (variation > 0) {
      let t = 0;
      for (let k = 0; ; k++) {
        const r = rng('saccade', k);
        t += P.idle.saccadeMeanMs + P.idle.saccadeJitterMs * (2 * r() - 1);
        if (t >= durationMs) break;
        const amp = P.idle.saccadeAmplitude * variation;
        saccades.push({t, x: amp * (2 * r() - 1), y: 0.6 * amp * (2 * r() - 1)});
        mark(t, 'saccade');
        mark(t + P.idle.saccadeMs, 'saccade-arrive');
      }
    }
    const saccadeAt = (ms: number) => {
      let px = 0, py = 0, cur: {t: number; x: number; y: number} | undefined;
      for (const s of saccades) {
        if (s.t > ms) break;
        if (cur) { px = cur.x; py = cur.y; }
        cur = s;
      }
      if (!cur) return {x: 0, y: 0};
      const p = smooth((ms - cur.t) / P.idle.saccadeMs);
      return {x: px + (cur.x - px) * p, y: py + (cur.y - py) * p};
    };

    // --- Blinks: explicit events, turn blinks, then automatic ones that avoid both and viewer holds.
    type Blink = {t: number; close: number; hold: number; open: number; src: string};
    const blinks: Blink[] = [];
    const shape = (t: number, src: string): Blink => ({t, close: P.blink.closeMs, hold: P.blink.holdMs, open: P.blink.openMs, src});
    for (const e of events.filter(x => x.action === 'blink')) {
      const d = e.durationMs;
      blinks.push({t: e.startMs, close: Math.round(d * 0.3), hold: Math.round(d * 0.2), open: d - Math.round(d * 0.3) - Math.round(d * 0.2), src: e.id});
    }
    for (const t of turnBlinks) blinks.push(shape(t, 'blink:turn'));
    const fixed = [...blinks];
    const clear = (t: number) => fixed.every(b => Math.abs(b.t - t) > 600) && viewerSpans.every(([s, e]) => t + 400 < s || t > e);
    {
      let t = P.blink.meanIntervalMs * 0.5;
      for (let k = 0; t < durationMs; k++) {
        const jitter = variation * P.blink.jitterMs * (2 * rng('blink', k)() - 1);
        const at = Math.round(t + jitter);
        if (at >= 0 && at < durationMs && clear(at)) blinks.push(shape(at, 'blink:auto'));
        t += P.blink.meanIntervalMs;
      }
    }
    blinks.sort((a, b) => a.t - b.t);
    for (const b of blinks) {
      mark(b.t, 'blink');
      mark(b.t + b.close, 'blink-closed');
      mark(b.t + b.close + b.hold, 'blink-open');
      mark(b.t + b.close + b.hold + b.open, 'blink-done');
    }
    const blinkAt = (ms: number): [number, string] => {
      let v = 0, src = '';
      for (const b of blinks) {
        const d = ms - b.t;
        if (d < 0 || d >= b.close + b.hold + b.open) continue;
        const lid = d < b.close ? smooth(d / b.close) : d < b.close + b.hold ? 1 : 1 - smooth((d - b.close - b.hold) / b.open);
        if (lid > v) { v = lid; src = b.src; }
      }
      return [v, src];
    };

    // --- Face presets from emotion fields and react events.
    const face = new Map<FaceChannel, Track>();
    const faceEvents = events.filter(e => (e.emotion && FACE_PRESETS[e.emotion]) || e.action === 'react');
    for (const e of faceEvents) {
      const preset = FACE_PRESETS[e.emotion ?? 'surprised'] ?? {};
      const amp = P.faceScale * (0.6 + 0.4 * (e.intensity ?? 0.7));
      const keys = Object.keys(FACE_PRESETS).flatMap(k => Object.keys(FACE_PRESETS[k])) as FaceChannel[];
      for (const ch of new Set(keys)) {
        if (!face.has(ch)) face.set(ch, new Track());
        face.get(ch)!.add(e.startMs, P.faceAttackMs, (preset[ch] ?? 0) * amp, e.id);
      }
      const covered = faceEvents.some(o => o !== e && o.startMs <= e.endMs && o.endMs > e.endMs);
      if (!covered) for (const t of face.values()) t.add(e.endMs, P.faceReleaseMs, 0, 'release:' + e.id);
      mark(e.startMs, 'face:' + e.id);
      mark(e.startMs + P.faceAttackMs, 'face-set:' + e.id);
      if (!covered) mark(e.endMs + P.faceReleaseMs, 'face-rest:' + e.id);
    }
    const faceAt = (ch: FaceChannel, ms: number) => face.get(ch)?.value(ms) ?? 0;
    const faceSrc = (ch: FaceChannel, ms: number) => face.get(ch)?.source(ms) ?? 'rest';

    // --- Speech owns the mouth.
    const lines = (scene.dialogue ?? []).filter(l => l.speaker === actor).map(l => [Math.round(l.startSec * 1000), Math.round(l.endSec * 1000)]);
    const speechGate = (ms: number) => {
      let g = 0;
      for (const [s, e] of lines) g = Math.max(g, ms >= s && ms < e ? 1 : ms < s ? 1 - clamp((s - ms) / 80, 0, 1) : 1 - clamp((ms - e) / 80, 0, 1));
      return g;
    };

    // --- Hands (ENG-IK): reach targets in rig-local artboard px, weight eased in and out, grip keys.
    // reach and give use their side; draw_stroke draws with R. Targets follow moving actors and props.
    const sideOf = handSide;
    const placeAt = (ms: number) => placementAt(characters[actor], ms);
    const holdChanges = Object.entries(propHands).flatMap(([prop, list]) => list.map(c => ({...c, prop}))).sort((a, b) => a.ms - b.ms);
    for (const h of resolved.handoffs) if (h.to === actor) mark(h.transferMs, 'transfer:' + h.event);
    const holdsOn = (side: 'R' | 'L', ms: number) => {
      const owner = new Map<string, {actor: ActorId | null; side: 'R' | 'L'}>();
      for (const c of holdChanges) if (c.ms <= ms) owner.set(c.prop, {actor: c.actor, side: c.side});
      return [...owner.values()].some(o => o.actor === actor && o.side === side);
    };
    const contactFor = (ms: number) => resolved.handoffs.some(h => h.to === actor && h.contactMs <= ms && ms < h.transferMs);
    const hands = {} as Record<'R' | 'L', {weight: Track; target: (ms: number) => Point | undefined; grip: (ms: number) => number; goal: (ms: number) => Point | undefined}>;
    for (const side of ['R', 'L'] as const) {
      const evs = handEvents.filter(e => sideOf(e) === side);
      const weight = new Track();
      const ease = (e: ResolvedEvent) => e.contact ? CONTACT_EASE_MS : Math.max(1, Math.min(REACH_EASE_MS, Math.round(e.durationMs * 0.4)));
      const holdEnd = (e: ResolvedEvent) => e.contact ? e.startMs + CONTACT_EASE_MS + e.contact.holdMs : e.endMs;
      for (const e of evs) {
        const end = holdEnd(e);
        weight.add(e.startMs, ease(e), 1, e.id);
        const covered = evs.some(o => o !== e && o.startMs <= end && holdEnd(o) > end);
        if (!covered) weight.add(end, ease(e), 0, 'release:' + e.id);
        mark(e.startMs, 'reach:' + e.id); mark(e.startMs + ease(e), 'reach-arrive:' + e.id);
        if (!covered) { mark(end, 'reach-release:' + e.id); mark(end + ease(e), 'reach-rest:' + e.id); }
      }
      const governing = (ms: number) => {
        const started = evs.filter(e => e.startMs <= ms);
        const last = started.at(-1);
        if (!last || ms > Math.max(...started.map(e => holdEnd(e) + ease(e)))) return undefined;
        return [...started].reverse().find(e => e.target || e.contact);
      };
      // goal: where the grip socket must be (rig-local). target: the IK input that puts it there.
      const goal = (ms: number) => {
        const e = governing(ms);
        if (!e) return undefined;
        const g = geometry.get(e.id);
        let w: Point | undefined;
        if (g) {
          const M = targetWorld(g.anchor.target!, ms);
          w = M && {x: M.x + g.offset.x, y: M.y + g.offset.y};
        } else if (e.contact) {
          w = contactTargetWorld(e.contact.target, ms);
        } else {
          w = targetWorld(e.target!, ms);
        }
        return w && worldToLocal(w, placeAt(ms), foot(actor, contract));
      };
      const target = (ms: number) => {
        const g = goal(ms);
        const posture = postureAt(actor, ms);
        return g && (posture === 'moving' ? g : aim(cal, reachKey(actor, side, posture), g).target);
      };
      const keyed = evs.map(e => ({e, key: e.action === 'draw_stroke' ? GRIP.pencil : undefined}));
      const grip = (ms: number) => {
        const active = keyed.filter(k => k.e.startMs <= ms && ms < k.e.endMs).at(-1);
        const before = keyed.filter(k => k.e.endMs <= ms).at(-1);
        // A held prop keeps the key of the last event on this hand (a pencil stays in the pencil grip).
        // Before any event it takes the key of the next one (Dozlo holds his pencil in the pencil grip).
        const lastKey = before?.key ?? keyed.find(k => k.e.startMs > ms)?.key ?? GRIP.closed;
        if (active) {
          if (active.key !== undefined) return active.key;
          return holdsOn(side, ms) || contactFor(ms) ? GRIP.closed : GRIP.open;
        }
        return holdsOn(side, ms) ? lastKey : GRIP.live;
      };
      hands[side] = {weight, target, grip, goal};
    }

    const breathPhase = variation * P.idle.breathPeriodMs * rng('breath', 0)();
    // F5: a slow rise and release; before each line a fuller inhale, let out while speaking, then back to the cycle.
    const breathAt = (ms: number): [number, string] => {
      const depth = P.idle.breathDepth;
      let v = depth * (0.5 - 0.5 * Math.cos(2 * Math.PI * (ms + breathPhase) / P.idle.breathPeriodMs));
      let best = 0, at = 0;
      for (const [s, e] of lines) {
        let w = 0, x = 0;
        if (ms >= s - BREATH.inhaleMs && ms < s) { w = smooth((ms - s + BREATH.inhaleMs) / BREATH.inhaleMs); x = depth; }
        else if (ms >= s && ms < e) { w = 1; x = depth * (1 - (1 - BREATH.spokenOut) * smooth((ms - s) / Math.min(e - s, BREATH.outMs))); }
        else if (ms >= e && ms < e + BREATH.recoverMs) { w = 1 - smooth((ms - e) / BREATH.recoverMs); x = depth * BREATH.spokenOut; }
        if (w > best) { best = w; at = x; }
      }
      v += (at - v) * best;
      return [v, best >= 0.5 ? 'speech' : 'idle'];
    };

    // Breath is lowered only on the calm base: the legacy idles (and seated_idle) breathe on their own.
    const lowered = channels.filter(c => meets(capability(actor, c, contract)!.status, mode) && (c !== 'breath' || calm));
    /** The part of a head channel the rig shows, in the channel's screen units: 0 when not lowered, else clamped to aimRange (rig space). */
    const shown = (ch: 'headTurn' | 'headPitch', value: number, ms: number) => {
      if (!lowered.includes(ch)) return 0;
      const cap = capability(actor, ch, contract)!;
      const [lo, hi] = cap.aimRange ?? cap.range ?? [-1, 1];
      const flip = ch === 'headTurn' && placementAt(characters[actor], ms).flipX ? -1 : 1;
      return flip * clamp(flip * value, lo, hi);
    };
    const raw = (ms: number) => {
      const v: Record<string, number> = {}, own: Record<string, string> = {};
      const rest = restGate(ms);
      const sac = saccadeAt(ms);
      const h = head.value(ms);
      v.headTurn = h; own.headTurn = head.source(ms);
      // Mixer v1: the eyes assume the head shows its whole turn and pitch (gaze lock recomputes them below).
      v.gazeX = eyeX.value(ms) - h + rest * sac.x;
      v.gazeY = eyeY.value(ms) - pitch.value(ms) + rest * sac.y;
      const eyeSrc = eyeX.source(ms);
      own.gazeX = own.gazeY = (eyeSrc === 'rest' || eyeSrc.startsWith('release:')) && rest > 0 && saccades.length ? 'idle' : eyeSrc;
      v.headPitch = pitch.value(ms) + faceAt('headPitch', ms);
      own.headPitch = faceAt('headPitch', ms) ? faceSrc('headPitch', ms) : pitch.source(ms);
      v.headTilt = faceAt('headTilt', ms); own.headTilt = faceSrc('headTilt', ms);
      v.bodyLean = lean.value(ms) + faceAt('bodyLean', ms);
      own.bodyLean = faceAt('bodyLean', ms) ? faceSrc('bodyLean', ms) : lean.source(ms);
      [v.breath, own.breath] = breathAt(ms);
      const [blink, bsrc] = blinkAt(ms);
      for (const ch of ['lidL', 'lidR'] as const) {
        const f = faceAt(ch, ms);
        v[ch] = Math.max(blink, f);
        own[ch] = blink >= f && blink > 0 ? bsrc : f > 0 ? faceSrc(ch, ms) : 'rest';
      }
      for (const ch of ['browL', 'browR'] as const) { v[ch] = faceAt(ch, ms); own[ch] = faceSrc(ch, ms); }
      const sg = speechGate(ms);
      v.mouthCurve = faceAt('mouthCurve', ms) * (1 - sg);
      own.mouthCurve = sg > 0 ? 'speech' : faceSrc('mouthCurve', ms);

      if (handEvents.length) for (const side of ['R', 'L'] as const) {
        const hnd = hands[side];
        const t = hnd.target(ms);
        const rest = (ch: string) => capability(actor, ch, contract)?.neutral ?? 0;
        v['reach' + side + 'X'] = t ? t.x : rest('reach' + side + 'X');
        v['reach' + side + 'Y'] = t ? t.y : rest('reach' + side + 'Y');
        v['reach' + side + 'Weight'] = t ? hnd.weight.value(ms) : 0;
        v['grip' + side] = hnd.grip(ms);
        for (const ch of ['X', 'Y', 'Weight']) own['reach' + side + ch] = t ? hnd.weight.source(ms) : 'rest';
        own['grip' + side] = v['grip' + side] === GRIP.live ? 'rest' : 'hand';
      }

      // Authored overrides on top, eased against the live value underneath.
      for (const e of events) for (const o of e.overrides ?? []) {
        if (!(o.channel in v) || ms < e.startMs || ms >= e.endMs) continue;
        const up = o.easeInMs ? smooth((ms - e.startMs) / o.easeInMs) : 1;
        const down = o.easeOutMs ? smooth((e.endMs - ms) / o.easeOutMs) : 1;
        const w = Math.min(up, down);
        v[o.channel] = v[o.channel] + (o.value - v[o.channel]) * w;
        if (w > 0) own[o.channel] = 'override:' + e.id;
      }
      // Gaze lock: the eyes counter the head as finally shown, authored head overrides included (unless the gaze itself is overridden).
      if (gazeLock) {
        if (!own.gazeX.startsWith('override:')) v.gazeX = eyeX.value(ms) - shown('headTurn', v.headTurn, ms) + rest * sac.x;
        if (!own.gazeY.startsWith('override:')) v.gazeY = eyeY.value(ms) - shown('headPitch', v.headPitch, ms) + rest * sac.y;
      }
      return {v, own};
    };

    const saturated = new Set<string>();
    const valueAt = (ms: number) => {
      const {v, own} = raw(ms);
      const out: Record<string, number> = {};
      for (const ch of channels) {
        const cap = capability(actor, ch, contract)!;
        const [lo, hi] = cap.range ?? [-Infinity, Infinity];
        const x = clamp(v[ch], lo, hi);
        if (x !== v[ch] && Math.abs(x - v[ch]) > 1e-9 && !saturated.has(ch)) {
          saturated.add(ch);
          diagnostics.push({scene: resolved.scene, actor, timeMs: ms, field: ch, code: 'W_SATURATED',
            message: `${ch} wanted ${v[ch].toFixed(3)} (owner ${own[ch]}) and was held at ${x}.`,
            fix: 'Move the target closer, lower intensity, or stage the actor so the look is within range.'});
        }
        out[ch] = HAND_CHANNELS.has(ch) && ch.startsWith('grip') ? Math.round(x) : x;
      }
      return out;
    };
    const goalAt = (ms: number): ReachGoal[] => {
      if (!handEvents.length) return [];
      const out: ReachGoal[] = [];
      for (const side of ['R', 'L'] as const) {
        const posture = postureAt(actor, ms);
        if (posture === 'moving' || hands[side].weight.value(ms) < 0.999) continue;
        const g = hands[side].goal(ms);
        if (g) out.push({ms, side, x: Math.round(g.x * 1e3) / 1e3, y: Math.round(g.y * 1e3) / 1e3, posture});
      }
      return out;
    };
    const curves: ActorCurves = {
      actor, channels: [...channels], skipped: channels.filter(c => !lowered.includes(c)),
      valueAt,
      ownerAt: ms => {
        const {own} = raw(ms);
        return Object.fromEntries(channels.map(c => [c, own[c]]));
      },
      lower: ms => {
        const v = valueAt(ms);
        return Object.fromEntries(lowered.map(c => [capability(actor, c, contract)!.nativeProperty ?? c, Math.round(v[c] * 1e6) / 1e6]));
      },
      marks: marks.sort((a, b) => a.ms - b.ms || a.why.localeCompare(b.why)),
      goalAt,
      aimAt: ms => {
        const v = valueAt(ms);
        const sx = shown('headTurn', v.headTurn ?? 0, ms), sy = shown('headPitch', v.headPitch ?? 0, ms);
        const a = aims.find(x => x.start <= ms && ms < x.end);
        return {shown: {x: (v.gazeX ?? 0) + sx, y: (v.gazeY ?? 0) + sy}, ...(a ? {want: a.aim(ms), look: a.id} : {})};
      },
    };
    // H7: once the eyes have arrived, they must stay on the target for the rest of the look.
    if (gazeLock) for (const a of aims) {
      let worst = 0, worstMs = -1;
      for (let ms = Math.ceil(a.arrive / 10) * 10; ms < a.end; ms += 10) {
        const r = curves.aimAt(ms);
        if (!r.want || r.look !== a.id) continue;
        const err = Math.hypot(r.shown.x - r.want.x, r.shown.y - r.want.y);
        if (err > worst) { worst = err; worstMs = ms; }
      }
      if (worst > GAZE_LOCK_TOLERANCE) {
        const r = curves.aimAt(worstMs);
        diagnostics.push({scene: resolved.scene, actor, event: a.id, timeMs: worstMs, code: 'W_GAZE_LOCK', field: 'target',
          message: `${actor}'s eyes miss "${a.id}" by ${worst.toFixed(2)} gaze units at ${worstMs} ms (want ${r.want!.x.toFixed(2)}, ${r.want!.y.toFixed(2)}; shown ${r.shown.x.toFixed(2)}, ${r.shown.y.toFixed(2)}).`,
          fix: 'The target is past what the eyes and head can show: stage the characters closer together or put the target nearer the eye line.'});
      }
    }
    // Evaluate once over the scene so saturation is reported at plan time, not first use.
    for (let ms = 0; ms < durationMs; ms += 10) valueAt(ms);
    // A goal past the arm's envelope cannot be fixed by calibration: say how far to move.
    const unreachable = new Set<string>(), unlearned = new Set<string>();
    for (let ms = 0; ms < durationMs; ms += 10) for (const g of goalAt(ms)) {
      const past = beyondReach(cal, reachKey(actor, g.side, g.posture), g);
      const src = hands[g.side].weight.source(ms).replace(/^release:/, '');
      const id = g.side + ':' + src;
      // A goal far from every measured socket on this arm is extrapolated: the capture loop may not converge there.
      if (!unlearned.has(id) && aim(cal, reachKey(actor, g.side, g.posture), g).nearestPx > UNLEARNED_PX) {
        unlearned.add(id);
        const n = cal.rigs[reachKey(actor, g.side, g.posture)]?.pairs.length ?? 0;
        diagnostics.push({scene: resolved.scene, actor, event: src, timeMs: ms, code: 'W_REACH_UNLEARNED', field: 'target',
          message: n ? `${actor}'s ${g.side} goal at ${ms} ms is more than ${UNLEARNED_PX} px from any measured ${reachKey(actor, g.side, g.posture)} socket (${n} pairs), so the aim is extrapolated.`
            : `There is no measured reach map for ${reachKey(actor, g.side, g.posture)}, so the first capture aims blind.`,
          fix: 'Keep goals inside the region the calibration covers (the seated stroke region for Dozlo), or expect extra capture rounds.'});
      }
      if (past > 0.5 && !unreachable.has(id)) {
        unreachable.add(id);
        const scale = placementAt(characters[actor], ms).scale ?? 1;
        // A draft plan warns; anything that will be captured stops here.
        diagnostics.push({scene: resolved.scene, actor, event: src, timeMs: ms, code: mode === 'plan' ? 'W_REACH' : 'E_REACH', field: 'target',
          message: `${actor}'s ${g.side} hand cannot reach its goal at ${ms} ms: ${Math.ceil(past)} px past its reach (${Math.ceil(past * scale)} px on screen).`,
          fix: `Stage the characters ${Math.ceil(past * scale)} px closer, or move the target toward the ${g.side} shoulder.`});
      }
    }
    actors[actor] = curves;
  }
  return {actors, diagnostics, propHands, acting: {mixerVersion: MIXER_VERSION, personaDigest: personaDigest(personas), randomAlgorithm: RANDOM_ALGORITHM, variation,
    ...(gazeLock ? {gazeLock: true as const} : {}), ...(calm ? {calm: true as const} : {})}};
}

/** Digest of a whole curve set sampled every `stepMs`, for determinism checks. */
export function curveDigest(m: MixResult, durationMs: number, stepMs = 10) {
  const rows: unknown[] = [];
  for (const [a, c] of Object.entries(m.actors)) for (let ms = 0; ms < durationMs; ms += stepMs) rows.push([a, ms, c!.valueAt(ms)]);
  return digest(rows);
}

