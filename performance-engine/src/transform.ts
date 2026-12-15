// World, rig-local and screen transforms. One mirror, applied in one place.
//
// RivePuppet (pipeline fb18c1a) draws the 720x720 artboard with
//   left = x - 360, top = y - foot, transform-origin (360, foot), scale(±s, s)
// so local -> world is: worldX = actorX + signed * (localX - 360), worldY = actorY + s * (localY - foot).
// The camera (EpisodeComposition) is scale(zoom) translate(panX, panY) about the
// composition centre, and stays out of world-space solving.

export interface Point {x: number; y: number}
export interface Placement {x: number; y: number; scale?: number; flipX?: boolean}
export interface Camera {zoom: number; panX: number; panY: number}

export const ARTBOARD_CENTRE_X = 360;

const signed = (p: Placement) => (p.flipX ? -1 : 1) * (p.scale ?? 1);

function checkPlacement(p: Placement) {
  const s = p.scale ?? 1;
  if (!(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(s) && s > 0))
    throw Error('Invalid placement ' + JSON.stringify(p));
}

export function worldToLocal(w: Point, actor: Placement, foot: number): Point {
  checkPlacement(actor);
  return {x: ARTBOARD_CENTRE_X + (w.x - actor.x) / signed(actor), y: foot + (w.y - actor.y) / (actor.scale ?? 1)};
}

export function localToWorld(l: Point, actor: Placement, foot: number): Point {
  checkPlacement(actor);
  return {x: actor.x + signed(actor) * (l.x - ARTBOARD_CENTRE_X), y: actor.y + (actor.scale ?? 1) * (l.y - foot)};
}

export function worldToScreen(w: Point, cam: Camera, size: {width: number; height: number}): Point {
  const cx = size.width / 2, cy = size.height / 2;
  return {x: cx + cam.zoom * (w.x + cam.panX - cx), y: cy + cam.zoom * (w.y + cam.panY - cy)};
}

export function screenToWorld(s: Point, cam: Camera, size: {width: number; height: number}): Point {
  if (!(cam.zoom > 0)) throw Error('Camera zoom must be > 0');
  const cx = size.width / 2, cy = size.height / 2;
  return {x: (s.x - cx) / cam.zoom + cx - cam.panX, y: (s.y - cy) / cam.zoom + cy - cam.panY};
}

/**
 * Screen-space horizontal controls (gazeX, headTurn: positive = screen right) in rig space.
 * The rig is drawn mirrored when flipX, so the sign flips exactly once here.
 */
export function screenXToRig(value: number, actor: Placement) {
  return actor.flipX ? -value : value;
}
export const rigXToScreen = screenXToRig;

/** Rotation (positive = clockwise on screen) in rig space: mirroring reverses it once. */
export function screenRotationToRig(value: number, actor: Placement) {
  return actor.flipX ? -value : value;
}
