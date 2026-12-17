/**
 * Pure world-plate maths (no React, no Remotion imports) so Node tests can load it directly.
 */
import type { CharacterId, EpisodeScene } from '../../types/episode';

export type PlateCrop = [number, number, number, number]; // [x, y, w, h] in canvas px

export interface PlateLayer {
  name: string;
  file: string;
  z: number;
  parallax: number;
  blend?: 'normal' | 'screen' | 'multiply';
  visible?: boolean;
  note?: string;
}

export interface PlateMark {
  id: string;
  x: number;
  y: number;
  who?: 'dozlo' | 'dippa' | 'either';
  pose?: 'stand' | 'sit' | 'crouch' | 'lie';
  facing: 'left' | 'right' | 'camera' | 'away';
  scale?: number;
  offFloor?: boolean;
  inWater?: boolean;
  scenes?: number[];
  note?: string;
}

export interface PlateDepthScale {
  y0: number;
  s0: number;
  y1: number;
  s1: number;
}

export interface PlateDefinition {
  id: string;
  title: string;
  scenes: number[];
  canvas: [number, number];
  defaultCrop: string;
  layers: PlateLayer[];
  masks?: Record<string, string>;
  variants?: Record<string, Record<string, string>>;
  floorLine: Array<[number, number]>;
  depthScale: PlateDepthScale;
  marks: PlateMark[];
  crops: Record<string, PlateCrop>;
}

export interface CropTransform {
  scaleX: number;
  scaleY: number;
  offsetX: number;
  offsetY: number;
}

export interface ResolvedMarkPose {
  x: number;
  y: number;
  scale: number;
  flipX: boolean;
}

export const BASE_CHARACTER_SCALE: Record<CharacterId, number> = {
  koala: 1.0,
  duck: 0.8,
};

/** Resolve a crop name or literal [x, y, w, h] against a plate. */
export function resolveCrop(
  plate: Pick<PlateDefinition, 'crops' | 'defaultCrop'>,
  crop?: string | PlateCrop
): PlateCrop {
  if (Array.isArray(crop)) return crop;
  const key = crop ?? plate.defaultCrop;
  const found = plate.crops[key];
  if (!found) {
    throw new Error(`Plate crop '${key}' not found (available: ${Object.keys(plate.crops).join(', ')})`);
  }
  return found;
}

/**
 * Canvas px -> screen px transform for a crop [x, y, w, h] inside composition [compW, compH].
 * Screen position of canvas point (cx, cy):
 *   sx = cx * scaleX + offsetX = (cx - x) * (compW / w)
 *   sy = cy * scaleY + offsetY = (cy - y) * (compH / h)
 */
export function cropTransform(crop: PlateCrop, comp: [number, number]): CropTransform {
  const [x, y, w, h] = crop;
  const [compW, compH] = comp;
  const scaleX = compW / w;
  const scaleY = compH / h;
  return {
    scaleX,
    scaleY,
    offsetX: -x * scaleX,
    offsetY: -y * scaleY,
  };
}

/** Convert a canvas point [cx, cy] to screen px under crop + composition size. */
export function canvasToScreen(
  pt: [number, number],
  crop: PlateCrop,
  comp: [number, number]
): [number, number] {
  const t = cropTransform(crop, comp);
  return [pt[0] * t.scaleX + t.offsetX, pt[1] * t.scaleY + t.offsetY];
}

/**
 * How far a layer shifts on screen when the camera moves from restCrop to cameraCrop.
 * parallax 1.0 moves with the stage; 0.1 barely moves; >1.0 moves faster in foreground.
 * Optional `comp` scales canvas-px shift to screen px (defaults to 1:1 with cameraCrop size).
 */
export function layerOffset(
  layer: Pick<PlateLayer, 'parallax'>,
  cameraCrop: PlateCrop,
  restCrop: PlateCrop,
  comp?: [number, number]
): { x: number; y: number } {
  const camCx = cameraCrop[0] + cameraCrop[2] / 2;
  const camCy = cameraCrop[1] + cameraCrop[3] / 2;
  const restCx = restCrop[0] + restCrop[2] / 2;
  const restCy = restCrop[1] + restCrop[3] / 2;

  const scaleX = comp ? comp[0] / cameraCrop[2] : 1;
  const scaleY = comp ? comp[1] / cameraCrop[3] : 1;

  return {
    x: -(camCx - restCx) * layer.parallax * scaleX,
    y: -(camCy - restCy) * layer.parallax * scaleY,
  };
}

/** Floor-line y at canvas x (linear interpolation between points, clamped at ends). */
export function floorYAt(plate: Pick<PlateDefinition, 'floorLine'>, x: number): number {
  const pts = [...plate.floorLine].sort((a, b) => a[0] - b[0]);
  if (pts.length === 0) return 0;
  if (x <= pts[0][0]) return pts[0][1];
  if (x >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    if (x >= x0 && x <= x1) {
      if (x1 === x0) return y0;
      const t = (x - x0) / (x1 - x0);
      return y0 + t * (y1 - y0);
    }
  }
  return pts[pts.length - 1][1];
}

/** Depth-scale multiplier at footY (linear between y0->s0 and y1->s1, clamped to [min, max]). */
export function depthScaleAt(depthScale: PlateDepthScale, footY: number): number {
  const { y0, s0, y1, s1 } = depthScale;
  if (y1 === y0) return s0;
  const t = (footY - y0) / (y1 - y0);
  const raw = s0 + t * (s1 - s0);
  const lo = Math.min(s0, s1);
  const hi = Math.max(s0, s1);
  return Math.max(lo, Math.min(hi, raw));
}

/** Base character scale (Dozlo 1.0, Dippa 0.8) x clamped depth scale at footY. */
export function scaleAt(
  plate: Pick<PlateDefinition, 'depthScale'>,
  footY: number,
  who: CharacterId
): number {
  return BASE_CHARACTER_SCALE[who] * depthScaleAt(plate.depthScale, footY);
}

/**
 * Convert mark `facing` to puppet `flipX`.
 * Dozlo's art faces screen right (flipX=true to face left).
 * Dippa's art faces screen left (flipX=true to face right).
 */
export function flipXForFacing(
  who: CharacterId,
  facing: PlateMark['facing']
): boolean {
  if (who === 'koala') return facing === 'left';
  return facing === 'right';
}

export function markWhoToCharacterId(
  who?: PlateMark['who'],
  fallback: CharacterId = 'koala'
): CharacterId {
  if (who === 'dozlo') return 'koala';
  if (who === 'dippa') return 'duck';
  return fallback;
}

/**
 * Screen-space pose {x, y, scale, flipX} for a character standing on `markId` under `crop`.
 */
export function markPose(
  plate: PlateDefinition,
  markId: string,
  crop?: string | PlateCrop,
  comp: [number, number] = [1920, 1080],
  whoOverride?: CharacterId
): ResolvedMarkPose {
  const mark = plate.marks.find((m) => m.id === markId);
  if (!mark) {
    throw new Error(`Mark '${markId}' not found on plate '${plate.id}'`);
  }
  const resolvedCrop = resolveCrop(plate, crop);
  const t = cropTransform(resolvedCrop, comp);
  const who = whoOverride ?? markWhoToCharacterId(mark.who, 'koala');
  const depthMult = mark.scale !== undefined ? mark.scale : depthScaleAt(plate.depthScale, mark.y);
  const scale = BASE_CHARACTER_SCALE[who] * depthMult * t.scaleY;

  return {
    x: mark.x * t.scaleX + t.offsetX,
    y: mark.y * t.scaleY + t.offsetY,
    scale,
    flipX: flipXForFacing(who, mark.facing),
  };
}

/**
 * Interpolate a plate's active camera crop at time `sec`.
 */
export function samplePlateCrop(
  plate: PlateDefinition,
  plateConfig: NonNullable<EpisodeScene['plate']>,
  sec: number
): PlateCrop {
  const baseCrop = resolveCrop(plate, plateConfig.crop);
  const cams = plateConfig.camera;
  if (!cams || cams.length === 0) return baseCrop;
  if (cams.length === 1 || sec <= cams[0].sec) {
    return resolveCrop(plate, cams[0].crop);
  }
  const last = cams[cams.length - 1];
  if (sec >= last.sec) {
    return resolveCrop(plate, last.crop);
  }
  let i = 0;
  while (i < cams.length - 1 && cams[i + 1].sec <= sec) i++;
  const a = cams[i];
  const b = cams[i + 1];
  const ca = resolveCrop(plate, a.crop);
  const cb = resolveCrop(plate, b.crop);
  const u = b.sec === a.sec ? 0 : Math.max(0, Math.min(1, (sec - a.sec) / (b.sec - a.sec)));
  // Smoothstep ease for calm camera motion
  const p = u * u * (3 - 2 * u);
  return [
    ca[0] + (cb[0] - ca[0]) * p,
    ca[1] + (cb[1] - ca[1]) * p,
    ca[2] + (cb[2] - ca[2]) * p,
    ca[3] + (cb[3] - ca[3]) * p,
  ];
}

/**
 * Return a copy of `scene` where any character keyframe with a `mark` gets its
 * x, y, scale, and flipX filled in from `markPose`. Keyframes without `mark` are untouched.
 */
export function resolveMarks(
  scene: EpisodeScene,
  plate: PlateDefinition,
  comp: [number, number] = [1920, 1080]
): EpisodeScene {
  const plateConfig = scene.plate ?? { id: plate.id };
  const resolveTrack = (who: CharacterId) =>
    scene.characters[who].map((kf) => {
      if (!kf.mark) return kf;
      const activeCrop = samplePlateCrop(plate, plateConfig, kf.sec);
      const pose = markPose(plate, kf.mark, activeCrop, comp, who);
      return {
        ...kf,
        x: pose.x,
        y: pose.y,
        scale: pose.scale,
        flipX: pose.flipX,
      };
    });

  return {
    ...scene,
    characters: {
      koala: resolveTrack('koala'),
      duck: resolveTrack('duck'),
    },
  };
}
