// Independently drawn props on the measured grip sockets (PIPE-PROPS, sections 4 and 5).
// A held prop puts its grip point on the owner's socket. During a handoff both grips touch,
// so the sprite runs from Dozlo's grip point to Dippa's; outside contact it keeps the contact
// angle and turns with the owner's socket (no pop at the switch). A prop never handed off
// keeps holdAngle to its socket. The matching front grip key (thumb/digit) is drawn over the prop.
import {handFor, handoffsOf, heldPropPose, placementAt, sampleAt, socketAt, gripWorld, trackedProps} from '@wattle/performance-engine';
import type {ActorId, FrameManifest, Handoff, Placement, SocketName, ValidatedResults} from '@wattle/performance-engine';
import type {CharacterId, EpisodeScene, SceneProp} from '../types/episode';
import {ground} from './rig';

export interface Sprite {src: string; x: number; y: number; rotation: number; scaleX: number; scaleY: number; anchor: [number, number]; z: number}

// Front grip keys, from docs/native/grips/CLAUDE_HANDOFF.md: centre in socket space and scale.
const FRONT = {koala: {at: [-9, 6], scale: [0.44, 0.44]}, duck: {at: [50.2, -8], scale: [0.62, 0.54]}} as const;
const ACTORS: CharacterId[] = ['koala', 'duck'];

export function isTracked(m: FrameManifest, prop: SceneProp) {
  return !prop.heldBy && m.route === 'performance' && trackedProps(m).includes(prop.id);
}

/** World socket pose plus the sign of local Y (mirror and left hand each reflect it once). */
function socketWorld(v: ValidatedResults, scene: EpisodeScene, actor: CharacterId, side: SocketName, frame: number, fps: number) {
  const place: Placement = placementAt(scene.characters[actor] as never, frame * 1000 / fps);
  const t = gripWorld(socketAt(v, actor as ActorId, side, frame), place, ground[actor]);
  const mirror = (place.flipX ? -1 : 1) * (side === 'gripL' ? -1 : 1);
  return {...t, mirror, scale: place.scale ?? 1};
}

const grip = (prop: SceneProp, actor: CharacterId, dims: [number, number]): [number, number] =>
  prop.grips?.[actor] ?? [dims[0] / 2, dims[1] / 2];

/** The angle of the sprite's koala->duck grip axis, so both grips sit on it during contact. */
function contactRotation(v: ValidatedResults, scene: EpisodeScene, prop: SceneProp, dims: [number, number], h: Handoff, frame: number, fps: number) {
  const m = v.manifest;
  const ms = sampleAt(m, h.from as ActorId, frame).ms;
  const k = socketWorld(v, scene, 'koala', handFor(m, 'koala', prop.id, Math.max(ms, h.transferMs)), frame, fps);
  const d = socketWorld(v, scene, 'duck', handFor(m, 'duck', prop.id, Math.max(ms, h.transferMs)), frame, fps);
  const [gk, gd] = [grip(prop, 'koala', dims), grip(prop, 'duck', dims)];
  return Math.atan2(d.y - k.y, d.x - k.x) - Math.atan2(gd[1] - gk[1], gd[0] - gk[0]);
}

const frameAtMs = (m: FrameManifest, actor: ActorId, ms: number) => {
  const frames = m.actors[actor]!.frames;
  const i = frames.findIndex((_, f) => sampleAt(m, actor, f).ms >= ms);
  return i < 0 ? frames.length - 1 : i;
};

const SUPPORT_TURN_MS = 300;
const turnBetween = (from: number, to: number, w: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * w;

/**
 * Sprites for one tracked prop on a display frame; undefined when it is in the world (draw its keyframes).
 * A prop lifted from or put back on a support turns between the world rotation and the hand's over 300 ms
 * around the pickup and the set-down, about the grip point, so it does not snap upright or tilted.
 */
export function heldProp(v: ValidatedResults, scene: EpisodeScene, prop: SceneProp, dims: [number, number], frame: number, fps: number,
  keyScale = 1, z = 20): Sprite | undefined {
  const s = heldPropRaw(v, scene, prop, dims, frame, fps, keyScale, z);
  if (!s) return s;
  const m = v.manifest;
  const t = Math.max(...ACTORS.map(a => sampleAt(m, a as ActorId, frame).ms));
  const frameMs = frame * 1000 / fps;
  const h = handoffsOf(m, prop.id).find(x => x.support && t >= x.support.pickup.ms && (!x.support.setDown || t < x.support.setDown.ms));
  if (!h?.support) return s;
  let rotation = s.rotation, x = s.x, y = s.y;
  const contactWindowMs = Math.max(SUPPORT_TURN_MS, h.transferMs - h.contactMs);
  const blendPose = (p: {x: number; y: number; rotation: number}, wPos: number, wRot: number) => {
    const rot = turnBetween(p.rotation, rotation, wRot);
    const k = prop.keyframes[0].scale ?? keyScale, g = s.anchor;
    const gx = (dims[0] / 2 - g[0]) * k, gy = (dims[1] / 2 - g[1]) * k;
    const cx1 = x + gx * Math.cos(rotation) - gy * Math.sin(rotation);
    const cy1 = y + gx * Math.sin(rotation) + gy * Math.cos(rotation);
    const cx = p.x + (cx1 - p.x) * wPos, cy = p.y + (cy1 - p.y) * wPos;
    x = cx - (gx * Math.cos(rot) - gy * Math.sin(rot));
    y = cy - (gx * Math.sin(rot) + gy * Math.cos(rot));
    rotation = rot;
  };
  const upRot = smooth((frameMs - h.support.pickup.ms) / SUPPORT_TURN_MS);
  const upPos = smooth((frameMs - h.support.pickup.ms) / contactWindowMs);
  if (upRot < 1 || upPos < 1) {
    // P3: blend center from world rest pose to socket over the contact window (display-frame time)
    // and rotation over SUPPORT_TURN_MS, so ownership switch never jumps.
    blendPose(h.support.pickup, upPos, upRot);
  }
  if (h.support.setDown) {
    const downRot = smooth((h.support.setDown.ms - frameMs) / SUPPORT_TURN_MS);
    const downPos = smooth((h.support.setDown.ms - frameMs) / contactWindowMs);
    if (downRot < 1 || downPos < 1) blendPose(h.support.setDown, downPos, downRot);
  }
  return {...s, x, y, rotation};
}

function heldPropRaw(v: ValidatedResults, scene: EpisodeScene, prop: SceneProp, dims: [number, number], frame: number, fps: number,
  keyScale = 1, z = 20): Sprite | undefined {
  const m = v.manifest;
  const t = Math.max(...ACTORS.map(a => sampleAt(m, a as ActorId, frame).ms));
  const side = (a: ActorId, p: string) => handFor(m, a, p, t);
  const hp = heldPropPose(v, prop.id, frame, a => placementAt(scene.characters[a as CharacterId] as never, frame * 1000 / fps), a => ground[a as CharacterId], side);
  if (hp.owner === 'world' || !hp.pose) return undefined;
  const owner = hp.owner as CharacterId;
  const S = socketWorld(v, scene, owner, side(owner as ActorId, prop.id), frame, fps);
  const list = handoffsOf(m, prop.id);
  if (!list.length) {
    const r = smoothedRotation(v, scene, owner, side(owner as ActorId, prop.id), frame, fps);
    return {src: 'assets/' + prop.spritePath, x: S.x, y: S.y, rotation: r + S.mirror * (prop.holdAngle ?? 0),
      scaleX: keyScale, scaleY: keyScale * S.mirror, anchor: grip(prop, owner, dims), z};
  }
  // The handoff nearest in time sets the angle; outside its contact window, turn with the owner's
  // (smoothed) socket from the angle at the window's edge, so nothing pops at either edge.
  const h = [...list].sort((a, b) => Math.abs(a.contactMs - t) - Math.abs(b.contactMs - t))[0];
  if (t >= h.contactMs && t < h.transferMs) {
    // P5: both hands hold it: the held point slides smoothly at display-frame time from the giver's
    // grip on the giver's socket to the recipient's grip on the recipient's socket across the contact
    // window, so the switch never snaps even on 12 Hz captures or when sockets sit off the grip span.
    const ms = Math.max(t, h.transferMs);
    const frameMs = frame * 1000 / fps;
    const giver = h.from as CharacterId, taker = h.to as CharacterId;
    const A = socketWorld(v, scene, giver, handFor(m, giver as ActorId, prop.id, h.contactMs), frame, fps);
    const B = socketWorld(v, scene, taker, handFor(m, taker as ActorId, prop.id, ms), frame, fps);
    const w = smooth((frameMs - h.contactMs) / Math.max(1, h.transferMs - h.contactMs));
    const [ga, gb] = [grip(prop, giver, dims), grip(prop, taker, dims)];
    return {src: 'assets/' + prop.spritePath, x: A.x + (B.x - A.x) * w, y: A.y + (B.y - A.y) * w,
      rotation: contactRotation(v, scene, prop, dims, h, frame, fps), scaleX: keyScale, scaleY: keyScale,
      anchor: [ga[0] + (gb[0] - ga[0]) * w, ga[1] + (gb[1] - ga[1]) * w], z};
  }
  const edge = t < h.contactMs ? frameAtMs(m, h.from as ActorId, h.contactMs) : Math.max(0, frameAtMs(m, h.to as ActorId, h.transferMs) - 1);
  const s0 = side(owner as ActorId, prop.id);
  const turn = smoothedRotation(v, scene, owner, s0, frame, fps) - smoothedRotation(v, scene, owner, s0, edge, fps);
  return {src: 'assets/' + prop.spritePath, x: S.x, y: S.y, rotation: contactRotation(v, scene, prop, dims, h, edge, fps) + turn,
    scaleX: keyScale, scaleY: keyScale, anchor: grip(prop, owner, dims), z};
}

const smooth = (p: number) => p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p);

/**
 * The socket's world rotation averaged over about +-100 ms (Gaussian, sigma 2 display frames).
 * Measured wrist angles step with each native sample and snap when a reach releases; a held prop
 * follows this instead, so it turns with the hand without the steps.
 */
function smoothedRotation(v: ValidatedResults, scene: EpisodeScene, actor: CharacterId, side: SocketName, frame: number, fps: number) {
  const last = v.manifest.durationFrames - 1;
  const ref = socketWorld(v, scene, actor, side, frame, fps).rotation;
  let sum = 0, wsum = 0;
  for (let d = -6; d <= 6; d++) {
    const f = Math.min(last, Math.max(0, frame + d));
    let r: number;
    try { r = socketWorld(v, scene, actor, side, f, fps).rotation; } catch { continue; }
    const w = Math.exp(-(d * d) / (2 * 2 * 2));
    sum += w * Math.atan2(Math.sin(r - ref), Math.cos(r - ref));
    wsum += w;
  }
  return ref + sum / wsum;
}

/** The front grip key over every hand that holds a tracked prop on this frame (contact included). */
export function gripOverlays(v: ValidatedResults, scene: EpisodeScene, frame: number, fps: number, z = 21): Sprite[] {
  const m = v.manifest;
  const t = Math.max(...ACTORS.map(a => sampleAt(m, a as ActorId, frame).ms));
  const out: Sprite[] = [];
  for (const actor of ACTORS) {
    const data = sampleAt(m, actor as ActorId, frame).data;
    for (const side of ['gripR', 'gripL'] as const) {
      const key = data[side];
      if (key === undefined || key < 0) continue;
      const holding = trackedProps(m).some(p => {
        const hp = heldPropPose(v, p, frame, a => placementAt(scene.characters[a as CharacterId] as never, frame * 1000 / fps), a => ground[a as CharacterId], (a, q) => handFor(m, a, q, t));
        return hp.contact.includes(actor as ActorId) && handFor(m, actor as ActorId, p, Math.max(t, hp.handoff?.transferMs ?? 0)) === side;
      });
      if (!holding) continue;
      const S = socketWorld(v, scene, actor, side, frame, fps);
      const f = FRONT[actor];
      const [u, w] = [f.at[0] * S.scale, f.at[1] * S.scale * S.mirror];
      out.push({src: `assets/grip_keys/${actor}_front${key}.png`,
        x: S.x + u * Math.cos(S.rotation) - w * Math.sin(S.rotation),
        y: S.y + u * Math.sin(S.rotation) + w * Math.cos(S.rotation),
        rotation: S.rotation, scaleX: f.scale[0] * S.scale, scaleY: f.scale[1] * S.scale * S.mirror, anchor: [NaN, NaN], z});
    }
  }
  return out;
}
