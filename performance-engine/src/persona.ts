// Personality profiles (ENG-PERSONA) and face presets (ENG-FACE), versioned.
// Dozlo: slow and deliberate, but never sleepy-boring: he takes his time, then commits.
// Dippa: quick and bouncy, eyes dart first, small overshoot, restless idle.
// Every number is an authoring default. A performance can still override any channel.

import type {ActorId} from './types';
import {digest} from './hash';

export const PERSONA_VERSION = 1;

export interface Persona {
  personaVersion: number;
  actor: ActorId;
  /** Screen direction the rig faces when not mirrored: +1 right, -1 left. */
  facing: 1 | -1;
  /** Delay from a look's start to the eyes moving. */
  reactionDelayMs: number;
  /** Eye travel time for a full-range look. */
  eyeMs: number;
  /** Head starts this long after the eyes, and takes headMs to arrive. */
  headLagMs: number;
  headMs: number;
  /** Body lean starts this long after the eyes, and takes bodyMs. */
  bodyLagMs: number;
  bodyMs: number;
  /** Head overshoot as a fraction of the move (0 = none). */
  overshoot: number;
  /** Return to rest after a look ends. */
  releaseMs: number;
  /** Share of the look taken by the head (turn, pitch) and by the body lean. */
  headShare: number;
  pitchShare: number;
  bodyShare: number;
  /** Intensity needed before the head, then the body, joins a look. Below: an eye-only glance. */
  headThreshold: number;
  bodyThreshold: number;
  /** World pixels for full gaze, horizontally and vertically. */
  gazeRangePx: [number, number];
  /** Eye-contact pose with the viewer (Todd approved, Dec 15/16). */
  viewer: {gazeX: number; gazeY: number; headTurn: number};
  blink: {
    meanIntervalMs: number;
    jitterMs: number;
    closeMs: number;
    holdMs: number;
    openMs: number;
    /** Chance of a blink when the eyes jump further than turnThreshold (gaze units). */
    turnChance: number;
    turnThreshold: number;
  };
  idle: {
    /** Small eye wander between looks. */
    saccadeMeanMs: number;
    saccadeJitterMs: number;
    saccadeAmplitude: number;
    saccadeMs: number;
    breathPeriodMs: number;
    breathDepth: number;
  };
  /** Scale on face preset amplitudes. */
  faceScale: number;
  /** Face preset attack and release. */
  faceAttackMs: number;
  faceReleaseMs: number;
}

export const PERSONAS: Record<ActorId, Persona> = {
  koala: {
    personaVersion: PERSONA_VERSION, actor: 'koala', facing: 1,
    reactionDelayMs: 220, eyeMs: 160, headLagMs: 140, headMs: 620, bodyLagMs: 320, bodyMs: 800,
    overshoot: 0, releaseMs: 700, headShare: 0.6, pitchShare: 0.45, bodyShare: 0.22,
    headThreshold: 0.3, bodyThreshold: 0.7, gazeRangePx: [420, 300],
    viewer: {gazeX: -0.35, gazeY: 0, headTurn: 0},
    blink: {meanIntervalMs: 4200, jitterMs: 1500, closeMs: 90, holdMs: 50, openMs: 140, turnChance: 0.5, turnThreshold: 0.6},
    idle: {saccadeMeanMs: 2600, saccadeJitterMs: 900, saccadeAmplitude: 0.05, saccadeMs: 120, breathPeriodMs: 4200, breathDepth: 0.6},
    faceScale: 0.85, faceAttackMs: 260, faceReleaseMs: 420,
  },
  duck: {
    personaVersion: PERSONA_VERSION, actor: 'duck', facing: -1,
    reactionDelayMs: 80, eyeMs: 70, headLagMs: 50, headMs: 260, bodyLagMs: 110, bodyMs: 360,
    overshoot: 0.12, releaseMs: 380, headShare: 0.5, pitchShare: 0.4, bodyShare: 0.3,
    headThreshold: 0.2, bodyThreshold: 0.55, gazeRangePx: [380, 260],
    viewer: {gazeX: 0.35, gazeY: 0, headTurn: 0},
    blink: {meanIntervalMs: 2900, jitterMs: 1200, closeMs: 55, holdMs: 25, openMs: 90, turnChance: 0.35, turnThreshold: 0.5},
    idle: {saccadeMeanMs: 1100, saccadeJitterMs: 500, saccadeAmplitude: 0.09, saccadeMs: 60, breathPeriodMs: 2600, breathDepth: 0.45},
    faceScale: 1.15, faceAttackMs: 120, faceReleaseMs: 240,
  },
};

/**
 * Anchors in rig-local artboard pixels (720 artboard, unmirrored), measured by eye from the
 * native attention clips (docs/native/koala.mp4, duck.mp4) at rest. PROPOSED: Astra calibrates
 * them natively; they only aim gaze, so a few pixels off is a fraction of a gaze unit.
 */
export const ANCHORS: Record<ActorId, Record<'eyes' | 'head' | 'hand' | 'body', {x: number; y: number}>> = {
  koala: {eyes: {x: 396, y: 288}, head: {x: 390, y: 245}, hand: {x: 460, y: 535}, body: {x: 360, y: 450}},
  duck: {eyes: {x: 340, y: 248}, head: {x: 350, y: 225}, hand: {x: 255, y: 495}, body: {x: 360, y: 470}},
};

/**
 * Face presets as continuous sliders (ENG-FACE), before faceScale.
 * Brows: positive lifts. Lids: closure 0..1. mouthCurve: positive smiles (never during speech).
 * bodyLean here is a one-off reaction pop. Unknown emotions are rejected by the schema, never
 * mapped to happy. Discrete swaps (giggle, sleepy, worried) stay with the emotion channel.
 */
export type FaceChannel = 'browL' | 'browR' | 'lidL' | 'lidR' | 'mouthCurve' | 'headTilt' | 'headPitch' | 'bodyLean';
export const FACE_PRESETS: Record<string, Partial<Record<FaceChannel, number>>> = {
  happy: {browL: 0.15, browR: 0.15, mouthCurve: 0.35},
  curious: {browL: 0.45, browR: 0.15, headTilt: 0.12, mouthCurve: 0.1},
  surprised: {browL: 0.85, browR: 0.85, mouthCurve: 0, bodyLean: -0.25},
  thinking: {browL: 0.35, browR: -0.25, lidL: 0.15, lidR: 0.15, mouthCurve: -0.1, headTilt: -0.1},
  disappointed: {browL: -0.35, browR: -0.35, lidL: 0.3, lidR: 0.3, mouthCurve: -0.45, headPitch: 0.25},
  worried: {browL: -0.2, browR: -0.2, mouthCurve: -0.2},
  sleepy: {lidL: 0.45, lidR: 0.45},
  giggle: {mouthCurve: 0.5},
};

export function personaDigest(personas: Record<ActorId, Persona> = PERSONAS) {
  return digest({personas, anchors: ANCHORS, face: FACE_PRESETS});
}
