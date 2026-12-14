export type CharacterId = 'koala' | 'duck';

export type LocomotionState =
  | 'idle_stand'
  | 'idle_sit'
  | 'walk_calm'
  | 'run_excited'
  | 'climb'
  | 'duck_fly'
  | 'jump_puddle'
  | 'wade_water'
  | 'reach_grab';

export type ViewAngle = 'three_quarter' | 'front' | 'side';
export type OutfitId = 'default' | 'raincoat' | 'pajamas';
export type EmotionState = 'happy' | 'curious' | 'surprised' | 'worried' | 'proud' | 'sleepy' | 'giggle';
export type HandPose = 'relaxed' | 'wave' | 'point' | 'grip' | 'cup' | 'thumbs_up';

export interface RhubarbCue {
  start: number; // seconds
  end: number;   // seconds
  value: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'X';
}

export interface RhubarbTranscript {
  mouthCues: RhubarbCue[];
}

export interface CharacterKeyframe {
  sec: number;
  x: number;
  y: number;
  scale?: number;
  flipX?: boolean;
  locomotion: LocomotionState;
  viewAngle?: ViewAngle;
  outfit?: OutfitId;
  emotion?: EmotionState;
  handPose?: HandPose;
  gazeX?: number; // -1 (left) to +1 (right)
  gazeY?: number; // -1 (up) to +1 (down)
}

export interface PropKeyframe {
  sec: number;
  x: number;
  y: number;
  scale?: number;
  rotation?: number;
  visible?: boolean;
}

export interface SceneProp {
  id: string;
  spritePath: string; // relative to public/assets/, e.g. "props/learning_nature/blue_feather.png"
  zIndex?: number;
  keyframes: PropKeyframe[];
}

export interface DialogueLine {
  id: string;
  speaker: CharacterId;
  startSec: number;
  endSec: number;
  text: string;
  audioFile?: string; // optional staticFile path e.g. "audio/ep01_line01.wav"
  rhubarb?: RhubarbTranscript;
}

export interface SceneFX {
  rain?: boolean;
  dustMotes?: boolean;
  fireflies?: boolean;
  twilightTint?: number; // 0..1 for bedtime/dusk lighting
  waterMaskY?: number;   // if set (e.g. 810 on 1080p), renders translucent foreground wading water
  puddleSplashes?: Array<{ sec: number; x: number; y: number }>;
}

export interface CameraKeyframe {
  sec: number;
  zoom: number; // 1.0 = full frame
  panX: number; // px offset
  panY: number; // px offset
}

export interface EpisodeScene {
  id: string;
  title: string;
  durationSec: number;
  backgroundPath: string; // e.g. "backgrounds/bg_woodland_trail_log.jpg"
  camera?: CameraKeyframe[];
  characters: Record<CharacterId, CharacterKeyframe[]>;
  props?: SceneProp[];
  dialogue?: DialogueLine[];
  fx?: SceneFX;
}

export interface EpisodeScript {
  episodeNumber: number;
  title: string;
  fps: number;
  width: number;
  height: number;
  steppedCharacterFps?: number; // e.g. 12 for classic broadcast "animating on twos"
  scenes: EpisodeScene[];
}

// Numeric enums matching the Rive State Machine contract (see rive_spine_rigging_guide.md)
export const LOCOMOTION_TO_NUM: Record<LocomotionState, number> = {
  idle_stand: 0,
  idle_sit: 1,
  walk_calm: 2,
  run_excited: 3,
  climb: 4,
  duck_fly: 5,
  jump_puddle: 6,
  wade_water: 7,
  reach_grab: 8,
};

export const VIEW_TO_NUM: Record<ViewAngle, number> = {
  three_quarter: 0,
  front: 1,
  side: 2,
};

export const OUTFIT_TO_NUM: Record<OutfitId, number> = {
  default: 0,
  raincoat: 1,
  pajamas: 2,
};

export const EMOTION_TO_NUM: Record<EmotionState, number> = {
  happy: 0,
  curious: 1,
  surprised: 2,
  worried: 3,
  proud: 4,
  sleepy: 5,
  giggle: 6,
};

export const HAND_TO_NUM: Record<HandPose, number> = {
  relaxed: 0,
  wave: 1,
  point: 2,
  grip: 3,
  cup: 4,
  thumbs_up: 5,
};
