import {CaptureManifest} from './CaptureManifest';
import {PropTransfer} from './PropTransfer';
import {GripOverlays, HeldProp} from './HeldProps';
import {DrawnLine} from './DrawnLine';
import {isTracked} from '../lib/held-props';
import {useCapture} from './CaptureManifest';
import React from 'react';
import { AbsoluteFill, Img, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { CharacterKeyframe, EpisodeScene, EpisodeScript, PropKeyframe } from '../types/episode';
import { getPhonemeAtTime } from '../lib/rhubarb';
import { RivePuppet } from './RivePuppet';
import { WaterAndWeatherFX } from './WaterAndWeatherFX';
import { WorldPlate, getPlateData } from './world/WorldPlate';
import { WorldFxLayer } from './world/fx/WorldFxLayer';
import { resolveMarks } from '../lib/world/plate';

function sampleCharacter(keys: CharacterKeyframe[], sec: number) {
  if (keys.length === 1 || sec <= keys[0].sec) return keys[0];
  const last = keys[keys.length - 1];
  if (sec >= last.sec) return last;

  let i = 0;
  while (i < keys.length - 1 && keys[i + 1].sec <= sec) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const p = interpolate(sec, [a.sec, b.sec], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return {
    ...a,
    x: a.x + (b.x - a.x) * p,
    y: a.y + (b.y - a.y) * p,
    scale: (a.scale ?? 1) + ((b.scale ?? 1) - (a.scale ?? 1)) * p,
    gazeX: (a.gazeX ?? 0) + ((b.gazeX ?? 0) - (a.gazeX ?? 0)) * p,
    gazeY: (a.gazeY ?? 0) + ((b.gazeY ?? 0) - (a.gazeY ?? 0)) * p,
  };
}

function sampleProp(keys: PropKeyframe[], sec: number) {
  if (keys.length === 1 || sec <= keys[0].sec) return keys[0];
  const last = keys[keys.length - 1];
  if (sec >= last.sec) return last;
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1].sec <= sec) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const p = interpolate(sec, [a.sec, b.sec], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return {
    ...a,
    x: a.x + (b.x - a.x) * p,
    y: a.y + (b.y - a.y) * p,
    scale: (a.scale ?? 1) + ((b.scale ?? 1) - (a.scale ?? 1)) * p,
    rotation: (a.rotation ?? 0) + ((b.rotation ?? 0) - (a.rotation ?? 0)) * p,
  };
}

const SceneRenderer: React.FC<{ scene: EpisodeScene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const sec = frame / fps;

  const resolvedScene = scene.plate
    ? (() => {
        const pd = getPlateData(scene.plate.id);
        return pd ? resolveMarks(scene, pd, [width, height]) : scene;
      })()
    : scene;

  // Smooth camera zoom/pan interpolation
  let zoom = 1, panX = 0, panY = 0;
  if (scene.camera?.length) {
    const cams = scene.camera;
    const times = cams.map((c) => c.sec);
    if (cams.length === 1) {
      zoom = cams[0].zoom; panX = cams[0].panX; panY = cams[0].panY;
    } else {
      zoom = interpolate(sec, times, cams.map((c) => c.zoom), { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      panX = interpolate(sec, times, cams.map((c) => c.panX), { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      panY = interpolate(sec, times, cams.map((c) => c.panY), { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    }
  }

  const koalaPose = sampleCharacter(resolvedScene.characters.koala, sec);
  const duckPose = sampleCharacter(resolvedScene.characters.duck, sec);
  const koalaLip = getPhonemeAtTime(scene.dialogue, 'koala', sec);
  const duckLip = getPhonemeAtTime(scene.dialogue, 'duck', sec);
  const {manifest} = useCapture();
  const activeCaption = koalaLip.activeLine?.text ?? duckLip.activeLine?.text ?? '';

  return (
    <AbsoluteFill style={{ backgroundColor: '#1a1a1a', overflow: 'hidden' }}>
      {/* Camera Transform Container */}
      <AbsoluteFill
        style={{
          transform: `scale(${zoom}) translate(${panX}px, ${panY}px)`,
          transformOrigin: '50% 50%',
        }}
      >
        {/* Static High-Fidelity Location Plate (or Layered WorldPlate back) */}
        {scene.plate ? (
          <WorldPlate plate={scene.plate} side="back" />
        ) : (
          <Img
            src={staticFile(`assets/${scene.backgroundPath}`)}
            alt={scene.title}
            style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', inset: 0 }}
          />
        )}

        {/* Characters (Sequential Rive captures) */}
        <RivePuppet
          character="koala"
          x={koalaPose.x}
          y={koalaPose.y}
          scale={koalaPose.scale}
          flipX={koalaPose.flipX}
        />

        <RivePuppet
          character="duck"
          x={duckPose.x}
          y={duckPose.y}
          scale={duckPose.scale}
          flipX={duckPose.flipX}
        />

        {/* Animated Props */}
        {scene.props?.map((prop) => {
          const p = sampleProp(prop.keyframes, sec);
          if (p.visible === false) return null;
          const sprite = (
            <Img
              key={prop.id}
              src={staticFile(`assets/${prop.spritePath}`)}
              alt={prop.id}
              style={{
                position: 'absolute',
                left: p.x,
                top: p.y,
                zIndex: prop.heldBy ? undefined : prop.zIndex ?? 20,
                filter: prop.contactShadow ? (prop.heldBy ? "drop-shadow(0 2px 2px #46251255)" : "drop-shadow(0 5px 4px #46251252)") : undefined,
                transform: `translate(-50%, -50%) rotate(${p.rotation ?? 0}deg) scale(${p.scale ?? 1})`,
              }}
            />
          );
          if (isTracked(manifest, prop)) {
            if (!prop.size) throw Error('Prop ' + prop.id + ' needs size [w, h] to be held');
            return <HeldProp key={prop.id} scene={scene} prop={prop} dims={prop.size} keyScale={p.scale ?? 1} world={sprite}/>;
          }
          if (!prop.heldBy) return sprite;
          return <PropTransfer key={scene.id+'-'+prop.id+'-'+prop.heldBy}
            prop={prop.id} character={prop.heldBy}
            pose={prop.heldBy==='koala'?koalaPose:duckPose} zIndex={prop.zIndex ?? 20}>
            {sprite}
          </PropTransfer>;
        })}

        {manifest.route === 'performance' && scene.drawLine && <DrawnLine scene={scene}/>}
        {manifest.route === 'performance' && <GripOverlays scene={scene}/>}

        {/* Layered WorldPlate foreground (z > 0) */}
        {scene.plate ? <WorldPlate plate={scene.plate} side="front" /> : null}

        {/* Deterministic Water, Rain, Splash, Dust & Firefly FX */}
        <WaterAndWeatherFX fx={scene.fx} />
        {scene.worldFx?.length ? <WorldFxLayer items={scene.worldFx} /> : null}
      </AbsoluteFill>

      {/* Dialogue Audio Clips */}
      {scene.dialogue?.map((line) =>
        line.audioFile ? (
          <Sequence key={line.id} from={Math.round(line.startSec * fps)} durationInFrames={Math.round(line.endSec * fps) - Math.round(line.startSec * fps)}>
            <Audio src={staticFile(line.audioFile)} />
          </Sequence>
        ) : null
      )}

      {/* Sound effects */}
      {scene.sfx?.map((fx) => (
        <Sequence key={fx.id} from={Math.round(fx.startSec * fps)}>
          <Audio src={staticFile(fx.audioFile)} volume={fx.volume ?? 1} />
        </Sequence>
      ))}

      {/* Optional Calm Caption Bar */}
      {activeCaption ? (
        <div
          style={{
            position: 'absolute',
            bottom: 42,
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: 'rgba(28, 22, 16, 0.78)',
            color: '#FFFDF7',
            padding: '14px 32px',
            borderRadius: 999,
            fontSize: 30,
            fontWeight: 600,
            fontFamily: 'system-ui, -apple-system, sans-serif',
            zIndex: 60,
          }}
        >
          {activeCaption}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const EpisodeComposition: React.FC<{ script: EpisodeScript }> = ({ script }) => {
  let cursorFrame = 0;
  return (
    <AbsoluteFill>
      {script.scenes.map((scene) => {
        const from = cursorFrame;
        const durationInFrames = Math.round(scene.durationSec * script.fps);
        cursorFrame += durationInFrames;
        return (
          <Sequence key={scene.id} from={from} durationInFrames={durationInFrames}>
            <CaptureManifest scene={scene} fps={script.fps} hz={script.steppedCharacterFps ?? 12}>
              <SceneRenderer scene={scene} />
            </CaptureManifest>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

