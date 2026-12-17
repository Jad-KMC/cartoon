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

/** Sprites for one tracked prop on a display frame; undefined when it is in the world (draw its keyframes). */
export function heldProp(v: ValidatedResults, scene: EpisodeScene, prop: SceneProp, dims: [number, number], frame: number, fps: number,
  keyScale = 1, z = 20): Sprite | undefined {
  const m = v.manifest;
  const t = Math.max(...ACTORS.map(a => sampleAt(m, a as ActorId, frame).ms));
  const side = (a: ActorId, p: string) => handFor(m, a, p, t);
  const hp = heldPropPose(v, prop.id, frame, a => placementAt(scene.characters[a as CharacterId] as never, frame * 1000 / fps), a => ground[a as CharacterId], side);
  if (hp.owner === 'world' || !hp.pose) return undefined;
  const owner = hp.owner as CharacterId;
  const S = socketWorld(v, scene, owner, side(owner as ActorId, prop.id), frame, fps);
  const anchor = grip(prop, owner, dims);
  const list = handoffsOf(m, prop.id);
  let rotation: number, scaleY = keyScale;
  if (!list.length) {
    rotation = S.rotation + S.mirror * (prop.holdAngle ?? 0);
    scaleY = keyScale * S.mirror;
  } else {
    // The handoff nearest in time sets the angle; outside its contact window, turn with the owner's socket.
    const h = [...list].sort((a, b) => Math.abs(a.contactMs - t) - Math.abs(b.contactMs - t))[0];
    if (t >= h.contactMs && t < h.transferMs) rotation = contactRotation(v, scene, prop, dims, h, frame, fps);
    else {
      const edge = t < h.contactMs ? frameAtMs(m, h.from as ActorId, h.contactMs) : Math.max(0, frameAtMs(m, h.to as ActorId, h.transferMs) - 1);
      const ref = socketWorld(v, scene, owner, side(owner as ActorId, prop.id), edge, fps);
      rotation = contactRotation(v, scene, prop, dims, h, edge, fps) + (S.rotation - ref.rotation);
    }
  }
  return {src: 'assets/' + prop.spritePath, x: S.x, y: S.y, rotation, scaleX: keyScale, scaleY, anchor, z};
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
