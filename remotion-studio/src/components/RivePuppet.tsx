import React, { useEffect, useRef, useState } from 'react';
import { continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  CharacterId,
  EMOTION_TO_NUM,
  EmotionState,
  HAND_TO_NUM,
  HandPose,
  LOCOMOTION_TO_NUM,
  LocomotionState,
  OUTFIT_TO_NUM,
  OutfitId,
  VIEW_TO_NUM,
  ViewAngle,
} from '../types/episode';

export interface RivePuppetProps {
  character: CharacterId;
  x: number;
  y: number;
  scale?: number;
  flipX?: boolean;
  locomotion: LocomotionState;
  viewAngle?: ViewAngle;
  outfit?: OutfitId;
  emotion?: EmotionState;
  handPose?: HandPose;
  mouthPhoneme: number; // 0..7 from Rhubarb Lip Sync
  gazeX?: number;       // -1..1
  gazeY?: number;       // -1..1
  steppedFps?: number;  // 12 = studio "animating on twos"
}

const CANVAS_W = 720;
const CANVAS_H = 720;

/**
 * Deterministic Remotion-driven Rive 2D Puppet renderer.
 * - Looks for `public/rigs/koala.riv` or `public/rigs/duck.riv`.
 * - Drives State Machine `MainRig` with our exact input contract on every frame.
 * - Quantizes puppet motion to `steppedFps` (12fps) for authentic PBS Kids / Bluey feel.
 * - Falls back cleanly to a sliced PNG preview card if the `.riv` file hasn't been exported yet.
 */
export const RivePuppet: React.FC<RivePuppetProps> = ({
  character,
  x,
  y,
  scale = 1,
  flipX = false,
  locomotion,
  viewAngle = 'three_quarter',
  outfit = 'default',
  emotion = 'happy',
  handPose = 'relaxed',
  mouthPhoneme,
  gazeX = 0,
  gazeY = 0,
  steppedFps = 12,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [riveFailed, setRiveFailed] = useState(false);

  // Quantized studio time (12fps twos)
  const rawSec = frame / fps;
  const sec = steppedFps > 0 ? Math.floor(rawSec * steppedFps) / steppedFps : rawSec;

  useEffect(() => {
    let cancelled = false;
    const handle = delayRender(`rive-${character}-frame-${frame}`);

    (async () => {
      try {
        const rivUrl = staticFile(`rigs/${character}.riv`);
        const res = await fetch(rivUrl);
        if (!res.ok) {
          if (!cancelled) setRiveFailed(true);
          continueRender(handle);
          return;
        }
        const buffer = await res.arrayBuffer();
        const RiveCanvasFactory = ((await import('@rive-app/canvas')) as any).default;
        const rive = await RiveCanvasFactory();
        const file = await rive.load(new Uint8Array(buffer));
        const artboard = file.defaultArtboard();
        const sm = new rive.StateMachineInstance(artboard.stateMachineByName('MainRig'), artboard);

        // Set all state-machine numeric inputs deterministically
        const inputMap: Record<string, number> = {
          locomotion_state: LOCOMOTION_TO_NUM[locomotion],
          view_angle: VIEW_TO_NUM[viewAngle],
          outfit_id: OUTFIT_TO_NUM[outfit],
          emotion_state: EMOTION_TO_NUM[emotion],
          hand_pose: HAND_TO_NUM[handPose],
          mouth_phoneme: mouthPhoneme,
          gaze_x: gazeX,
          gaze_y: gazeY,
        };
        for (let i = 0; i < sm.inputCount(); i++) {
          const inp = sm.input(i);
          if (inp.name in inputMap) {
            inp.asNumber().value = inputMap[inp.name];
          }
        }

        // Advance deterministically from t=0 in small steps up to quantized `sec`
        const stepDt = 1 / Math.max(12, steppedFps);
        const steps = Math.max(1, Math.round(sec / stepDt));
        for (let s = 0; s < steps; s++) {
          sm.advance(stepDt);
          artboard.advance(stepDt);
        }

        const canvas = canvasRef.current;
        if (canvas && !cancelled) {
          const renderer = rive.makeRenderer(canvas);
          renderer.clear();
          renderer.save();
          renderer.align(
            rive.Fit.contain,
            rive.Alignment.bottomCenter,
            { minX: 0, minY: 0, maxX: CANVAS_W, maxY: CANVAS_H },
            artboard.bounds
          );
          artboard.draw(renderer);
          renderer.restore();
          renderer.flush();
        }
        sm.delete();
        artboard.delete();
        file.delete();
      } catch {
        if (!cancelled) setRiveFailed(true);
      } finally {
        continueRender(handle);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [character, frame, sec, steppedFps, locomotion, viewAngle, outfit, emotion, handPose, mouthPhoneme, gazeX, gazeY]);

  const wrapperStyle: React.CSSProperties = {
    position: 'absolute',
    left: x,
    top: y,
    width: CANVAS_W,
    height: CANVAS_H,
    transform: `translate(-50%, -92%) scale(${flipX ? -scale : scale}, ${scale})`,
    pointerEvents: 'none',
  };

  if (riveFailed) {
    // Clean static PNG fallback while authoring scripts before exporting koala.riv / duck.riv
    const bob = locomotion.startsWith('walk') || locomotion === 'run_excited' ? Math.abs(Math.sin(sec * 7)) * -14 : Math.sin(sec * 2.5) * 3;
    const headSrc = staticFile(
      character === 'koala' ? 'assets/koala/face_hands/head_blank_34.png' : 'assets/duck/face_wings/head_blank_34.png'
    );
    const bodySrc = staticFile(
      character === 'koala' ? 'assets/koala/body_limbs_34/torso_stand.png' : 'assets/duck/body_limbs_34/torso_stand.png'
    );
    const eyesSrc = staticFile(
      character === 'koala' ? 'assets/koala/face_hands/eyes_open.png' : 'assets/duck/face_wings/eyes_open.png'
    );
    const mouthNamesKoala = ['mouth_smile', 'mouth_smile', 'mouth_ah', 'mouth_ah', 'mouth_oh', 'mouth_ee', 'mouth_frown', 'mouth_blow'];
    const beakNamesDuck = ['beak_smile', 'beak_smile', 'beak_quack_small', 'beak_ah', 'beak_oh', 'beak_grin', 'beak_worried', 'beak_blow'];
    const mouthSrc = staticFile(
      character === 'koala'
        ? `assets/koala/face_hands/${mouthNamesKoala[mouthPhoneme] ?? 'mouth_smile'}.png`
        : `assets/duck/face_wings/${beakNamesDuck[mouthPhoneme] ?? 'beak_smile'}.png`
    );

    return (
      <div style={{ ...wrapperStyle, transform: `translate(-50%, -92%) translateY(${bob}px) scale(${flipX ? -scale : scale}, ${scale})` }}>
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
          <img src={bodySrc} alt="" style={{ position: 'absolute', left: '50%', bottom: 95, transform: 'translateX(-50%)', width: character === 'koala' ? 270 : 250 }} />
          <img src={headSrc} alt="" style={{ position: 'absolute', left: '50%', bottom: character === 'koala' ? 285 : 265, transform: 'translateX(-50%)', width: character === 'koala' ? 350 : 265 }} />
          <img src={eyesSrc} alt="" style={{ position: 'absolute', left: '50%', bottom: character === 'koala' ? 395 : 350, transform: 'translateX(-50%)', width: 140 }} />
          <img src={mouthSrc} alt="" style={{ position: 'absolute', left: '50%', bottom: character === 'koala' ? 335 : 295, transform: 'translateX(-50%)', width: character === 'koala' ? 58 : 115 }} />
        </div>
      </div>
    );
  }

  return (
    <div style={wrapperStyle}>
      <canvas ref={canvasRef} width={CANVAS_W} height={CANVAS_H} style={{ width: '100%', height: '100%' }} />
    </div>
  );
};
