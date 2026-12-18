// Frame manifest: one record of which native sample each display frame shows,
// what data each sample sets, which pass captures it and in what order.
// Capture preflight, RivePuppet, PropTransfer, ownership probes and previews
// read these decisions instead of re-deriving them.
//
// Legacy route (no performance fields): sample selection, data, command bytes and
// filenames are identical to pipeline fb18c1a (rig.ts tick/captures, capture.cjs commands).
// Performance route: the same 12 Hz grid plus mandatory boundaries (keys, events,
// eases, contacts, speech and cues). A frame shows the latest sample due by its
// time, so a boundary never snaps back to an earlier grid sample.

import {CONTRACT, Contract, Mode, capability} from './contract';
import {Diagnostic} from './diagnostics';
import {Pass, planPasses} from './passes';
import {Handoff, Resolved, hasPerformances, validate} from './schema';
import {digest} from './hash';
import {MixResult, MixerOptions, mix, placementAt} from './mixer';
import {resolvePathCopies} from './path-copy';
import {ACTORS, ActorId, CharacterKeyframe, DialogueLine, PerformanceScene} from './types';

export const MANIFEST_VERSION = 1;

/** Pipeline functions the planner calls; it never imports remotion-studio itself. */
export interface Adapters {
  bind(actor: ActorId, key: CharacterKeyframe, phoneme: number): Record<string, number>;
  phonemeAt(dialogue: DialogueLine[] | undefined, actor: ActorId, sec: number): number;
  /**
   * Optional PIPE-BIND step on the performance route: turns semantic channels that have no 1:1
   * native property (e.g. gazeX/gazeY -> per-eye pupil offsets) into rig data. Never called on the
   * legacy route, so accepted renders stay byte-identical. flipX is the placement at ms.
   */
  lower?(actor: ActorId, data: Record<string, number>, at: {ms: number; flipX: boolean}): Record<string, number>;
}

export interface Sample {
  id: string;
  ms: number;
  file: string;
  pass: string;
  /** Complete values at this sample, including resets to neutral. */
  data: Record<string, number>;
  changed: string[];
  reasons: string[];
}

export interface ActorTrack {
  actor: ActorId;
  samples: Sample[];
  /** Index into samples for every display frame. */
  frames: number[];
  /** Native command stream per pass id (replay from 0, screenshots only in the pass's segment). */
  commands: Record<string, string>;
  /**
   * Packet timing only: the opening values, set in the capture fixture's ViewModel instance before
   * load (a CLI data write would cost a native tick), so the streams write nothing at 0 ms.
   */
  packetSeed?: Record<string, number>;
}

export interface FrameManifest {
  manifestVersion: number;
  /** Frozen plan id (see planIdOf). Native results must name it. */
  planId: string;
  sceneDigest: string;
  scene: string;
  route: 'legacy' | 'performance';
  /** Capability gate the plan was compiled under. Production accepts verified controls only. */
  mode: Mode;
  fps: number;
  hz: number;
  durationMs: number;
  durationFrames: number;
  /** Shared rounding policy for performance boundaries. */
  rounding: 'boundary shows from the first display frame at or after it';
  handoffs: Handoff[];
  /** Logical owner of each independently drawn prop at 0 ms (performance route; null = the world). */
  propOwners?: Record<string, ActorId | null>;
  /** Which hand holds each tracked prop over time (mixer scenes only); the compositor reads the matching socket. */
  propHands?: import('./mixer').PropHands;
  /** Where each full-weight grip socket must land (rig-local px), per actor sample; capture checks these. */
  reachGoals?: Partial<Record<ActorId, import('./reach').ReachGoal[]>>;
  /** Present only when the layer mixer ran: versions and settings behind the continuous channels. */
  acting?: MixResult['acting'] & {skipped: Partial<Record<ActorId, string[]>>};
  passes: Pass[];
  actors: Partial<Record<ActorId, ActorTrack>>;
  /**
   * Present only for packet timing (see serializePackets): commands batch each sample's changes into
   * one capturePacket write and count native 60 Hz ticks, and every actor track carries packetSeed.
   */
  timing?: PacketTiming;
}

/** Packet capture timing (Astra section 7, docs/native/capture-timing/PROPOSAL.md). */
export interface PacketTiming {
  mode: 'packet';
  tickHz: number;
  /** ViewModel string property the capture fixture listens on. */
  packetProperty: string;
  /** Most native ticks any screenshot lands after its sample time (0 = exact). */
  maxLagTicks: number;
}

export interface PlanOptions {
  fps: number; hz: number; adapters: Adapters; mode?: Mode; contract?: Contract;
  /**
   * Run the layer mixer (idle, eyes-head-body timing, blinks, face presets, overrides) for
   * continuous channels. Off by default until PIPE-BIND forwards the new controls; without it
   * only explicit overrides are lowered, exactly as before.
   */
  mixer?: boolean | Pick<MixerOptions, 'personas' | 'variation' | 'reach' | 'gazeLock' | 'calm' | 'fxAt'>;
  /**
   * Native command timing. 'legacy' (default, byte-identical to fb18c1a) writes one data line per
   * changed control, and Rive CLI 1.14.1 advances its clock one 60 Hz tick per write, so timed rig
   * motion runs fast. 'packet' writes one capturePacket per sample and counts ticks from absolute
   * scene time; it needs the capture fixture (remotion-studio/scripts/packet-fixture.cjs).
   */
  timing?: 'legacy' | 'packet';
}

const smooth = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

/** Legacy selection, written exactly as rig.ts tick() so floating-point results match. */
function legacyTick(keys: CharacterKeyframe[], frame: number, fps: number, hz: number) {
  const grid = Math.floor(frame * hz / fps) / hz;
  const key = keys.filter(k => k.sec <= frame / fps).at(-1);
  if (!key) throw Error('Missing opening pose');
  return {key, sec: Math.max(grid, key.sec)};
}

/** The legacy capture.cjs serializer, extended to replay without screenshots outside a segment. */
export function serialize(samples: Array<{ms: number; data: Record<string, number>; file?: string}>, shoot: (ms: number) => boolean = () => true) {
  let previous: Record<string, number> = {}, last = 0;
  const lines: string[] = [];
  for (const {ms, data, file} of samples) {
    if (ms > last) lines.push('advance ' + (ms - last) + 'ms');
    const changes = Object.entries(data).filter(([k, v]) => previous[k] !== v);
    for (const [k, v] of changes) lines.push('data ' + k + '=' + v);
    if (changes.length) lines.push('advance 0ms');
    if (shoot(ms)) lines.push('screenshot ' + (file ?? ms + '.png'));
    previous = data;
    last = ms;
  }
  return lines.join('\n') + '\n';
}

/** Native clock rate of Rive CLI 1.14.1: each `advance N` and each successful `data` write is in these ticks. */
export const NATIVE_TICK_HZ = 60;
export const PACKET_PROPERTY = 'capturePacket';
/** A sample may land at most this many ticks late (two boundaries inside one tick); more is an error. */
export const MAX_PACKET_LAG_TICKS = 1;

type SerialSample = {ms: number; data: Record<string, number>; file?: string};

/**
 * Packet timing (Astra section 7). Measured on Rive CLI 1.14.1: every successful `data` line costs
 * one native tick, `advance 0ms` costs none, and the CLI has no multi-assignment. So each sample's
 * changed numbers travel as one `data capturePacket=[["name",value],...]` line that the capture
 * fixture's script applies within that single tick, and the advance before it is one tick shorter.
 * Ticks are counted from absolute scene time, so rounding never accumulates. The opening values are
 * returned as `seed` (set in the fixture's ViewModel instance before load): nothing is written at 0 ms.
 */
export function serializePackets(samples: SerialSample[], shoot: (ms: number) => boolean = () => true,
    {tickHz = NATIVE_TICK_HZ, property = PACKET_PROPERTY, maxLagTicks = MAX_PACKET_LAG_TICKS} = {}) {
  if (samples[0]?.ms !== 0) throw Error('Packet timing needs a sample at 0 ms to seed the capture instance');
  const finite = (s: SerialSample) => {
    for (const [k, v] of Object.entries(s.data))
      if (typeof v !== 'number' || !Number.isFinite(v)) throw Error(`Packet value ${k}=${v} at ${s.ms} ms is not a finite number`);
  };
  finite(samples[0]);
  const seed = {...samples[0].data};
  const lines = ['advance 0ms'];
  let previous: Record<string, number> = seed, tick = 0, lag = 0, last = -1;
  for (const s of samples) {
    if (s.ms <= last) throw Error(`Samples not increasing at ${s.ms} ms`);
    last = s.ms;
    finite(s);
    const target = Math.round(s.ms * tickHz / 1000);
    const changes = Object.entries(s.data).filter(([k, v]) => previous[k] !== v);
    const free = target - tick - (changes.length ? 1 : 0);
    if (free > 0) lines.push('advance ' + free);
    tick += Math.max(free, 0);
    if (changes.length) {
      lines.push('data ' + property + '=' + JSON.stringify(changes));
      tick++;
    }
    if (free > 0 || changes.length) lines.push('advance 0ms');
    if (tick - target > maxLagTicks)
      throw Error(`Sample at ${s.ms} ms lands ${tick - target} native ticks late: samples are closer than one ${Math.round(1000 / tickHz)} ms tick apart`);
    lag = Math.max(lag, tick - target);
    if (shoot(s.ms)) lines.push('screenshot ' + (s.file ?? s.ms + '.png'));
    previous = s.data;
  }
  return {commands: lines.join('\n') + '\n', seed, maxLagTicks: lag};
}

export function plan(scene: PerformanceScene, opts: PlanOptions): {manifest?: FrameManifest; diagnostics: Diagnostic[]} {
  const {fps, hz, adapters} = opts;
  const contract = opts.contract ?? CONTRACT;
  const durationMs = Math.round(scene.durationSec * 1000);
  const durationFrames = Math.round(scene.durationSec * fps);
  const actors = ACTORS.filter(a => scene.characters?.[a]?.length);
  const diagnostics: Diagnostic[] = [];
  let resolved: Resolved | undefined;
  const route = hasPerformances(scene) ? 'performance' : 'legacy';
  if (route === 'performance') {
    const v = validate(scene, {mode: opts.mode, contract});
    diagnostics.push(...v.diagnostics);
    if (!v.resolved) return {diagnostics};
    resolved = v.resolved;
  }
  let mixed: MixResult | undefined;
  if (resolved && opts.mixer) {
    mixed = mix(scene, resolved, {mode: opts.mode ?? 'production', contract, ...(typeof opts.mixer === 'object' ? opts.mixer : {})});
    diagnostics.push(...mixed.diagnostics);
    if (mixed.diagnostics.some(d => d.code.startsWith('E_'))) return {diagnostics};
  }
  const manifest: FrameManifest = {
    manifestVersion: MANIFEST_VERSION, planId: '', sceneDigest: sceneDigest(scene, fps, hz), scene: scene.id, route, mode: opts.mode ?? 'production', fps, hz,
    durationMs, durationFrames, rounding: 'boundary shows from the first display frame at or after it',
    handoffs: resolved?.handoffs ?? [], passes: [], actors: {},
  };
  if (resolved && scene.propOwners) manifest.propOwners = {...scene.propOwners};
  if (mixed && Object.keys(mixed.propHands).length) manifest.propHands = mixed.propHands;
  if (mixed) manifest.acting = {...mixed.acting, skipped: Object.fromEntries(Object.entries(mixed.actors).map(([a, c]) => [a, c!.skipped]))};

  const characters = resolved ? resolvePathCopies(scene, resolved.events) : scene.characters;
  for (const actor of actors) {
    const keys = characters[actor];
    // Mandatory boundaries (performance route only), each with its reasons.
    const bounds = new Map<number, string[]>();
    const add = (ms: number, why: string) => {
      if (ms >= 0 && ms <= durationMs) bounds.set(ms, [...(bounds.get(ms) ?? []), why]);
    };
    const events = (resolved?.events ?? []).filter(e => e.actor === actor);
    if (resolved) {
      for (const k of keys) add(Math.round(k.sec * 1000), 'key');
      for (const e of events) {
        add(e.startMs, `start:${e.id}`);
        add(e.endMs, `end:${e.id}`);
        for (const o of e.overrides ?? []) {
          if (o.easeInMs) add(e.startMs + o.easeInMs, `eased:${e.id}.${o.channel}`);
          if (o.easeOutMs) add(e.endMs - o.easeOutMs, `release:${e.id}.${o.channel}`);
        }
      }
      for (const h of resolved.handoffs) if (h.from === actor || h.to === actor) {
        if (h.support) {
          add(h.support.pickup.ms, `pickup:${h.event}`);
          if (h.support.setDown) add(h.support.setDown.ms, `setDown:${h.event}`);
        }
        if (h.to === actor) add(h.approachStartMs, `approach:${h.event}`);
        add(h.contactMs, `contact:${h.event}`);
        add(h.transferMs, `transfer:${h.event}`);
      }
      for (const line of scene.dialogue ?? []) if (line.speaker === actor) {
        const s = Math.round(line.startSec * 1000);
        add(s, `speech:${line.id}`);
        add(Math.round(line.endSec * 1000), `speech-end:${line.id}`);
        for (const c of line.rhubarb?.mouthCues ?? []) add(s + Math.round(c.start * 1000), `cue:${line.id}`);
      }
      for (const m of mixed?.actors[actor]?.marks ?? []) add(m.ms, m.why);
    }
    const sortedBounds = [...bounds.keys()].sort((a, b) => a - b);

    // Continuous channels from explicit overrides, and verified emotion presets.
    const channels = new Map<string, {prop: string; neutral: number}>();
    for (const e of events) for (const o of e.overrides ?? []) {
      const cap = capability(actor, o.channel, contract)!;
      channels.set(o.channel, {prop: cap.nativeProperty ?? o.channel, neutral: cap.neutral ?? 0});
    }
    const emotionCap = capability(actor, 'emotion', contract);
    const curves = mixed?.actors[actor];
    const valueAt = (ms: number) => {
      const out: Record<string, number> = curves ? curves.lower(ms) : {};
      for (const [ch, {prop, neutral}] of channels) {
        if (curves?.channels.includes(ch as never)) continue;
        let v = neutral;
        for (const e of events) {
          const o = e.overrides?.find(x => x.channel === ch);
          if (!o || ms < e.startMs || ms >= e.endMs) continue;
          const up = o.easeInMs ? smooth((ms - e.startMs) / o.easeInMs) : 1;
          const down = o.easeOutMs ? smooth((e.endMs - ms) / o.easeOutMs) : 1;
          v = neutral + (o.value - neutral) * Math.min(up, down);
        }
        out[prop] = Math.round(v * 1e6) / 1e6;
      }
      const emo = events.find(e => e.emotion && ms >= e.startMs && ms < e.endMs);
      if (emo && emotionCap?.values) {
        const preset = contract.emotionPresets[actor][emo.emotion!];
        const idx = preset?.emotion !== undefined ? emotionCap.values[preset.emotion] : undefined;
        if (typeof idx === 'number') out[emotionCap.nativeProperty!] = idx;
      }
      return out;
    };

    const samples: Sample[] = [];
    const frames: number[] = [];
    let last = -1;
    for (let frame = 0; frame < durationFrames; frame++) {
      const {key, sec} = legacyTick(keys, frame, fps, hz);
      let ms = Math.round(sec * 1000);
      let atSec = sec;
      const reasons: string[] = [];
      if (resolved) {
        // Latest boundary due by this frame: b * fps <= frame * 1000, exact in integers.
        let due = -1;
        for (const b of sortedBounds) if (b * fps <= frame * 1000) due = b; else break;
        if (due > ms) {
          ms = due;
          atSec = due / 1000;
        }
        reasons.push(...(bounds.get(ms) ?? []));
      }
      if (ms !== last) {
        if (!reasons.length) reasons.push(Math.abs(sec - Math.floor(frame * hz / fps) / hz) < 1e-12 ? 'grid' : 'key');
        const bound = {...adapters.bind(actor, key, adapters.phonemeAt(scene.dialogue, actor, atSec)), ...(resolved ? valueAt(ms) : {})};
        const data = resolved && adapters.lower
          ? adapters.lower(actor, bound, {ms, flipX: !!placementAt(keys, ms).flipX}) : bound;
        const prev = samples.at(-1)?.data ?? {};
        samples.push({id: `${actor}@${ms}`, ms, file: `${ms}.png`, pass: '', data,
          changed: Object.keys(data).filter(k => prev[k] !== data[k]), reasons});
        last = ms;
      }
      frames.push(samples.length - 1);
    }

    // Events that no display frame shows: every displayed sample falls outside the span.
    const shown = new Set(frames.map(i => samples[i].ms));
    for (const e of events) {
      if (![...shown].some(ms => ms >= e.startMs && ms < e.endMs))
        diagnostics.push({scene: scene.id, actor, event: e.id, timeMs: e.startMs, code: 'W_EVENT_HIDDEN', field: 'durationMs',
          message: `"${e.id}" [${e.startMs}, ${e.endMs}) ms falls between display frames and is never shown.`,
          fix: 'Lengthen it to at least one display frame or move it onto one.'});
    }

    const goals = curves ? samples.flatMap(x => curves.goalAt(x.ms)) : [];
    if (goals.length) (manifest.reachGoals ??= {})[actor] = goals;
    manifest.actors[actor] = {actor, samples, frames, commands: {}};
  }

  // Passes need the sample times: a recipient segment starts at its first sample that needs donor data.
  const sampleMs = Object.fromEntries(actors.map(a => [a, manifest.actors[a]!.samples.map(x => x.ms)]));
  const {passes, diagnostics: passDiag} = planPasses(scene.id, durationMs, sampleMs, manifest.handoffs);
  diagnostics.push(...passDiag);
  if (passDiag.length) return {diagnostics};
  manifest.passes = passes;
  const packet = opts.timing === 'packet';
  let maxLagTicks = 0;
  for (const actor of actors) {
    const t = manifest.actors[actor]!;
    const mine = passes.filter(p => p.actor === actor);
    for (const x of t.samples) x.pass = mine.find(p => p.fromMs <= x.ms && x.ms < p.toMs)!.id;
    for (const p of mine) {
      const segment = t.samples.filter(x => x.ms < p.toMs), shoot = (ms: number) => ms >= p.fromMs && ms < p.toMs;
      if (!packet) { t.commands[p.id] = serialize(segment, shoot); continue; }
      try {
        const out = serializePackets(segment, shoot);
        t.commands[p.id] = out.commands;
        t.packetSeed = out.seed;
        maxLagTicks = Math.max(maxLagTicks, out.maxLagTicks);
      } catch (e) {
        diagnostics.push({scene: scene.id, actor, code: 'E_PACKET_TIMING', field: 'timing', message: (e as Error).message,
          fix: 'Space boundaries at least one native tick apart, or capture with legacy timing.'});
        return {diagnostics};
      }
    }
  }
  if (packet) manifest.timing = {mode: 'packet', tickHz: NATIVE_TICK_HZ, packetProperty: PACKET_PROPERTY, maxLagTicks};
  manifest.planId = planIdOf(manifest);
  return {manifest, diagnostics};
}

/** Identity of the scene input a plan was made from (stale-capture check before playback). */
export function sceneDigest(scene: PerformanceScene, fps: number, hz: number) {
  return digest({scene, fps, hz, manifestVersion: MANIFEST_VERSION});
}

/** Frozen plan id: digest of the whole manifest except the id itself. */
export function planIdOf(m: FrameManifest) {
  return digest({...m, planId: undefined});
}

/** Sample shown on a display frame. */
export function sampleAt(m: FrameManifest, actor: ActorId, frame: number): Sample {
  const t = m.actors[actor];
  if (!t) throw Error(`No ${actor} in ${m.scene}`);
  if (!(Number.isInteger(frame) && frame >= 0 && frame < m.durationFrames)) throw Error(`Frame ${frame} outside ${m.scene}`);
  return t.samples[t.frames[frame]];
}

/** Structural checks a consumer runs before trusting a manifest. */
export function checkManifest(m: FrameManifest): string[] {
  const errors: string[] = [];
  if (m.manifestVersion !== MANIFEST_VERSION) errors.push('manifestVersion');
  if (m.planId !== planIdOf(m)) errors.push('planId does not match the manifest contents');
  for (const [actor, t] of Object.entries(m.actors)) {
    if (!t) continue;
    if (t.frames.length !== m.durationFrames) errors.push(`${actor}: ${t.frames.length} frames, expected ${m.durationFrames}`);
    const ids = new Set<string>();
    t.samples.forEach((s, i) => {
      if (ids.has(s.id)) errors.push(`${actor}: duplicate sample ${s.id}`);
      ids.add(s.id);
      if (i && s.ms <= t.samples[i - 1].ms) errors.push(`${actor}: samples not increasing at ${s.id}`);
      const p = m.passes.find(x => x.id === s.pass);
      if (!p || s.ms < p.fromMs || s.ms >= p.toMs) errors.push(`${actor}: ${s.id} not inside its pass ${s.pass}`);
    });
    t.frames.forEach((idx, f) => {
      if (f && idx < t.frames[f - 1]) errors.push(`${actor}: frame ${f} goes back in time`);
      const s = t.samples[idx];
      // Legacy times are rounded to whole ms, so allow half a millisecond.
      if (!s || s.ms * m.fps > f * 1000 + 0.5 * m.fps) errors.push(`${actor}: frame ${f} shows ${s?.id}, not yet due`);
    });
  }
  const seen = new Set<string>();
  for (const p of m.passes) {
    for (const d of p.dependsOn) if (!seen.has(d)) errors.push(`pass ${p.id} runs before ${d}`);
    seen.add(p.id);
  }
  return errors;
}
