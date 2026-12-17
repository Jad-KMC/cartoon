// Structural copies of the legacy episode shapes the engine reads.
// The engine never imports remotion-studio; these mirror
// remotion-studio/src/types/episode.ts at pipeline fb18c1a.

export type ActorId = 'koala' | 'duck';
export const ACTORS: readonly ActorId[] = ['koala', 'duck'];
/** Display names at the authoring boundary; rigs keep their legacy ids. */
export const DISPLAY_NAME: Record<ActorId, string> = {koala: 'Dozlo', duck: 'Dippa'};

export interface CharacterKeyframe {
  sec: number;
  x: number;
  y: number;
  scale?: number;
  flipX?: boolean;
  locomotion: string;
  viewAngle?: string;
  outfit?: string;
  emotion?: string;
  handPose?: string;
  yawn?: boolean;
  gazeX?: number;
  gazeY?: number;
}

export interface RhubarbCue {start: number; end: number; value: string}

export interface DialogueLine {
  id: string;
  speaker: ActorId;
  startSec: number;
  endSec: number;
  text?: string;
  audioFile?: string;
  rhubarb?: {mouthCues: RhubarbCue[]};
}

export interface SceneProp {
  id: string;
  spritePath: string;
  heldBy?: ActorId;
  zIndex?: number;
  keyframes: Array<{sec: number; x: number; y: number; scale?: number; rotation?: number; visible?: boolean}>;
  /** Sprite size in px (independently drawn props). */
  size?: [number, number];
  /** Where each character holds the sprite, in sprite px. With both, a handoff places both hands on them. */
  grips?: Partial<Record<ActorId, [number, number]>>;
  /** Sprite rotation (rad, clockwise) while handed over; default: the two grips level, giver's grip toward the giver. */
  handoffRotation?: number;
  /** Rotation (rad) from the socket for a prop never handed off. */
  holdAngle?: number;
}

export interface CameraKeyframe {sec: number; zoom: number; panX: number; panY: number}

export interface LegacyScene {
  id: string;
  title?: string;
  durationSec: number;
  backgroundPath?: string;
  camera?: CameraKeyframe[];
  characters: Record<ActorId, CharacterKeyframe[]>;
  props?: SceneProp[];
  dialogue?: DialogueLine[];
  fx?: unknown;
  /** World effects (remotion-studio src/lib/world/fx). The engine reads only the ids; positions come from MixerOptions.fxAt. */
  worldFx?: Array<{id: string; kind?: string}>;
}

/** A legacy scene plus the optional performance fields (schema version 1). */
export interface PerformanceScene extends LegacyScene, Partial<import('./schema').PerformanceFields> {}
