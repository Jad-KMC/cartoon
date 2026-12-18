import type { WorldFxItem } from '../lib/world/fx';

export type CharacterId = 'koala' | 'duck';

export type LocomotionState =
  | 'idle_stand'
  | 'wave' | 'point' | 'crouch' | 'hug' | 'hold_feather' | 'release_feather'
  | 'hop' | 'grab_block' | 'flutter' | 'release_block' | 'dabble' | 'giggle'
  | 'idle_sit'
  | 'walk_calm'
  | 'run_excited'
  | 'climb'
  | 'duck_fly'
  | 'jump_puddle'
  | 'wade_water'
  | 'reach_grab'
  // Dozlo posture (section 5): locomotionState 0 + posture 1/2/3. Pick the next state explicitly.
  | 'sit_down' | 'seated' | 'stand_up';

export type ViewAngle = 'three_quarter' | 'front' | 'side';
export type OutfitId = 'default' | 'raincoat' | 'pajamas' | 'bandana' | 'satchel';
export type EmotionState = 'happy' | 'curious' | 'surprised' | 'worried' | 'proud' | 'sleepy' | 'giggle' | 'blink';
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
  yawn?: boolean;
  gazeX?: number; // -1 (left) to +1 (right)
  gazeY?: number; // -1 (up) to +1 (down)
  mark?: string;  // optional world-plate mark id (resolved via resolveMarks)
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
  contactShadow?: boolean;
  heldBy?: CharacterId; // suppress the world sprite while its rig owns this prop
  id: string;
  spritePath: string; // relative to public/assets/, e.g. "props/learning_nature/blue_feather.png"
  zIndex?: number;
  keyframes: PropKeyframe[];
  /** Sprite size in px (needed to hold it: rotation and grip points are in sprite px). */
  size?: [number, number];
  /** Performance route: the sprite point (px) each character holds. Default: the sprite centre. */
  grips?: Partial<Record<CharacterId, [number, number]>>;
  /** Performance route, props never handed off: sprite +x angle (rad) relative to the grip socket. */
  holdAngle?: number;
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

/** A sound effect on the scene's timeline (no mouth, no speaker). */
export interface SceneSfx {
  id: string;
  startSec: number;
  audioFile: string; // staticFile path e.g. "audio/eng_test/buzz.wav"
  volume?: number;
}

/**
 * A line drawn under a held prop's tip (performance route). The component records the tip's world
 * position on every frame between startMs and endMs from the measured grip socket, so the line
 * always appears under the tip, and reveals it frame by frame.
 */
export interface BoardRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DrawLine {
  prop: string;     // the held prop (must be tracked in the plan, with size)
  actor: CharacterId;
  startMs: number;
  endMs: number;
  tip: [number, number]; // the tip, in prop sprite px
  color: string;
  width: number;
  zIndex?: number;
  /** P7: drawing board / paper bounds in world px; DrawnLine clips to it and plan-check fails if > 5% falls outside. */
  boardRect?: BoardRect;
}

export interface ScenePlateConfig {
  id: string;
  variant?: string;
  crop?: string;
  camera?: Array<{ sec: number; crop: string | [number, number, number, number] }>;
  layers?: Array<{ sec: number; name: string; visible: boolean }>;
}

export interface MixerFlags {gazeLock?: true; calm?: true}

export interface EpisodeScene {
  sfx?: SceneSfx[];
  drawLine?: DrawLine;
  dippaSpeech?: 'speech-curve-2'; // 36 px, exact rest, 30 fps native capture
  /**
   * Opt in to the performance engine's layer mixer (idle, eyes-head-body timing, blinks, faces).
   * Probe-only extras: gazeLock (H7: eyes stay on the target, moving targets included) and calm
   * (F5: Astra's calm idle base, calmIdle=1 at rest, plus the engine's breath drive).
   */
  mixer?: true | MixerFlags;
  id: string;
  title: string;
  durationSec: number;
  backgroundPath: string; // e.g. "backgrounds/bg_woodland_trail_log.jpg"
  plate?: ScenePlateConfig;
  camera?: CameraKeyframe[];
  characters: Record<CharacterId, CharacterKeyframe[]>;
  props?: SceneProp[];
  dialogue?: DialogueLine[];
  fx?: SceneFX;
  worldFx?: WorldFxItem[];
  animaticNotes?: Array<{ sec: number; text: string }>;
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

