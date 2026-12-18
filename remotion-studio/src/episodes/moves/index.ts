import type { EpisodeScript } from '../../types/episode';

import dBlink from './D-BLINK.json';
import dCrouch from './D-CROUCH.json';
import dFace from './D-FACE.json';
import dHug from './D-HUG.json';
import dIdle from './D-IDLE.json';
import dPoint from './D-POINT.json';
import dReach from './D-REACH.json';
import dWalk from './D-WALK.json';
import dWave from './D-WAVE.json';
import dYawn from './D-YAWN.json';
import engIk from './ENG-IK.json';
import pBlink from './P-BLINK.json';
import pDabble from './P-DABBLE.json';
import pFace from './P-FACE.json';
import pFlap from './P-FLAP.json';
import pGiggle from './P-GIGGLE.json';
import pGrab from './P-GRAB.json';
import pHop from './P-HOP.json';
import pIdle from './P-IDLE.json';
import pPoint from './P-POINT.json';
import pWave from './P-WAVE.json';
import p1Attach from './P1-ATTACH.json';
import p1Gaze from './P1-GAZE.json';
import p1Grip from './P1-GRIP.json';
import p1Head from './P1-HEAD.json';
import p1Lean from './P1-LEAN.json';
import p1Seated from './P1-SEATED.json';
import p1Sit from './P1-SIT.json';
import p1Viewer from './P1-VIEWER.json';
import p2DDraw from './P2-D-DRAW.json';
import p2DEarlift from './P2-D-EARLIFT.json';
import p2PTilt from './P2-P-TILT.json';

export interface MoveProbeEntry {
  id: string;
  script: EpisodeScript;
}

const rawMoves: Array<[string, unknown]> = [
  ['D-IDLE', dIdle],
  ['D-WALK', dWalk],
  ['D-WAVE', dWave],
  ['D-POINT', dPoint],
  ['D-CROUCH', dCrouch],
  ['D-HUG', dHug],
  ['D-BLINK', dBlink],
  ['D-YAWN', dYawn],
  ['D-REACH', dReach],
  ['D-FACE', dFace],
  ['P-IDLE', pIdle],
  ['P-HOP', pHop],
  ['P-FLAP', pFlap],
  ['P-WAVE', pWave],
  ['P-POINT', pPoint],
  ['P-GIGGLE', pGiggle],
  ['P-BLINK', pBlink],
  ['P-DABBLE', pDabble],
  ['P-GRAB', pGrab],
  ['P-FACE', pFace],
  ['P1-GAZE', p1Gaze],
  ['P1-HEAD', p1Head],
  ['P1-VIEWER', p1Viewer],
  ['P1-SIT', p1Sit],
  ['P1-SEATED', p1Seated],
  ['P1-LEAN', p1Lean],
  ['P1-GRIP', p1Grip],
  ['P1-ATTACH', p1Attach],
  ['ENG-IK', engIk],
  ['P2-D-DRAW', p2DDraw],
  ['P2-D-EARLIFT', p2DEarlift],
  ['P2-P-TILT', p2PTilt],
];

export const MOVE_PROBES: MoveProbeEntry[] = rawMoves.map(([id, data]) => ({
  id,
  script: data as EpisodeScript,
}));

export const MOVE_REEL_FPS = 30;

export function moveDurationFrames(script: EpisodeScript): number {
  return script.scenes.reduce((sum, s) => sum + Math.round(s.durationSec * script.fps), 0);
}

export const MOVE_REEL_TOTAL_FRAMES = MOVE_PROBES.reduce(
  (sum, entry) => sum + moveDurationFrames(entry.script),
  0
);
