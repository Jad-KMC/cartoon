import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { CharacterId, CharacterKeyframe, EpisodeScene, EpisodeScript } from '../../types/episode';
import { resolveMarks } from '../../lib/world/plate';
import { WorldPlate, getPlateData } from '../world/WorldPlate';
import { WorldFxLayer } from '../world/fx/WorldFxLayer';

const PUPPET_BOX = 720;
const PUPPET_GROUND: Record<CharacterId, number> = {
  koala: 644,
  duck: 669,
};

function sampleAnimaticCharacter(keys: CharacterKeyframe[], sec: number): CharacterKeyframe {
  if (keys.length === 1 || sec <= keys[0].sec) return keys[0];
  const last = keys[keys.length - 1];
  if (sec >= last.sec) return last;

  let i = 0;
  while (i < keys.length - 1 && keys[i + 1].sec <= sec) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const p = interpolate(sec, [a.sec, b.sec], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return {
    ...a,
    x: a.x + (b.x - a.x) * p,
    y: a.y + (b.y - a.y) * p,
    scale: (a.scale ?? 1) + ((b.scale ?? 1) - (a.scale ?? 1)) * p,
    flipX: p < 0.5 ? a.flipX : b.flipX,
  };
}

function formatTimecode(totalSec: number): string {
  const s = Math.max(0, totalSec);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  const whole = Math.floor(rem);
  const tenths = Math.floor((rem - whole) * 10);
  return `${String(mins).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${tenths}`;
}

const StandinSilhouette: React.FC<{
  who: CharacterId;
  pose: CharacterKeyframe;
  speaking: boolean;
}> = ({ who, pose, speaking }) => {
  const foot = PUPPET_GROUND[who];
  const scale = pose.scale ?? (who === 'koala' ? 1.0 : 0.8);
  const flipX = Boolean(pose.flipX);

  const isSitting = pose.locomotion === 'idle_sit' || pose.locomotion === 'seated' || pose.locomotion === 'sit_down';
  const isCrouching = pose.locomotion === 'crouch';
  const baseBodyH = who === 'koala' ? 495 : 562;
  const bodyH = isSitting ? Math.round(baseBodyH * 0.76) : isCrouching ? Math.round(baseBodyH * 0.82) : baseBodyH;
  const bodyW = who === 'koala' ? 250 : 230;
  const headR = who === 'koala' ? 115 : 105;
  const cx = PUPPET_BOX / 2;
  const bodyTop = foot - bodyH;
  const noseDir = who === 'koala' ? 1 : -1;

  const fill = speaking ? 'rgba(155, 165, 178, 0.88)' : 'rgba(125, 130, 138, 0.78)';
  const stroke = speaking ? 'rgba(255, 209, 102, 0.98)' : 'rgba(55, 60, 68, 0.92)';

  return (
    <div
      style={{
        position: 'absolute',
        width: PUPPET_BOX,
        height: PUPPET_BOX,
        left: pose.x - PUPPET_BOX / 2,
        top: pose.y - foot,
        transformOrigin: `${PUPPET_BOX / 2}px ${foot}px`,
        transform: `scale(${flipX ? -scale : scale}, ${scale})`,
        pointerEvents: 'none',
      }}
    >
      <svg width={PUPPET_BOX} height={PUPPET_BOX} viewBox={`0 0 ${PUPPET_BOX} ${PUPPET_BOX}`}>
        <rect
          x={cx - bodyW / 2}
          y={bodyTop + headR * 1.25}
          width={bodyW}
          height={bodyH - headR * 1.25}
          rx={bodyW * 0.42}
          fill={fill}
          stroke={stroke}
          strokeWidth={speaking ? 9 : 6}
        />
        <circle
          cx={cx}
          cy={bodyTop + headR}
          r={headR}
          fill={fill}
          stroke={stroke}
          strokeWidth={speaking ? 9 : 6}
        />
        <polygon
          points={`${cx + noseDir * (headR + 36)},${bodyTop + headR} ${cx + noseDir * (headR - 8)},${bodyTop + headR - 22} ${cx + noseDir * (headR - 8)},${bodyTop + headR + 22}`}
          fill="rgba(45, 50, 58, 0.9)"
        />
        <text
          x={cx}
          y={foot - 30}
          textAnchor="middle"
          fontSize={30}
          fontWeight={700}
          fontFamily="system-ui, sans-serif"
          fill="#ffffff"
          transform={flipX ? `translate(${PUPPET_BOX}, 0) scale(-1, 1)` : undefined}
        >
          {who === 'koala' ? 'DOZLO' : 'DIPPA'}
        </text>
      </svg>
    </div>
  );
};

const AnimaticSceneView: React.FC<{
  scene: EpisodeScene;
  episodeStartSec: number;
  totalEpisodeSec: number;
}> = ({ scene, episodeStartSec, totalEpisodeSec }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const sec = frame / fps;

  const plateData = scene.plate ? getPlateData(scene.plate.id) : undefined;
  const resolvedScene =
    scene.plate && plateData ? resolveMarks(scene, plateData, [width, height]) : scene;

  const koalaPose = sampleAnimaticCharacter(resolvedScene.characters.koala, sec);
  const duckPose = sampleAnimaticCharacter(resolvedScene.characters.duck, sec);

  const activeLine = scene.dialogue?.find((d) => sec >= d.startSec && sec <= d.endSec + 0.12);
  const activeNote = scene.animaticNotes
    ?.filter((n) => n.sec <= sec)
    .sort((a, b) => a.sec - b.sec)
    .at(-1);

  return (
    <AbsoluteFill style={{ backgroundColor: '#1f2329', overflow: 'hidden' }}>
      {/* Layered WorldPlate back (z < 0) */}
      {scene.plate ? <WorldPlate plate={scene.plate} side="back" /> : null}

      {/* Stand-in grey silhouettes (facing from flipX) */}
      <StandinSilhouette who="koala" pose={koalaPose} speaking={activeLine?.speaker === 'koala'} />
      <StandinSilhouette who="duck" pose={duckPose} speaking={activeLine?.speaker === 'duck'} />

      {/* Layered WorldPlate front (z > 0) */}
      {scene.plate ? <WorldPlate plate={scene.plate} side="front" /> : null}

      {/* Brief 3 Part B tracked world FX */}
      {scene.worldFx?.length ? <WorldFxLayer items={scene.worldFx} /> : null}

      {/* Scratch voice audio */}
      {scene.dialogue?.map((line) =>
        line.audioFile ? (
          <Sequence
            key={line.id}
            from={Math.max(0, Math.round(line.startSec * fps))}
            durationInFrames={Math.max(1, Math.round((line.endSec - line.startSec) * fps) + 4)}
          >
            <Audio src={staticFile(line.audioFile)} />
          </Sequence>
        ) : null
      )}

      {/* Top HUD: Scene + Timecode + Move IDs */}
      <div
        style={{
          position: 'absolute',
          top: 24,
          left: 28,
          right: 28,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 16,
          pointerEvents: 'none',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <div
          style={{
            backgroundColor: 'rgba(17, 24, 39, 0.84)',
            color: '#f9fafb',
            padding: '10px 18px',
            borderRadius: 10,
            fontSize: 22,
            fontWeight: 700,
          }}
        >
          {scene.title}
          <span style={{ fontWeight: 400, opacity: 0.78, marginLeft: 14, fontSize: 18 }}>
            plate: {scene.plate?.id ?? 'none'}
            {scene.plate?.variant ? ` (${scene.plate.variant})` : ''}
          </span>
        </div>

        <div
          style={{
            backgroundColor: 'rgba(17, 24, 39, 0.84)',
            color: '#ffd166',
            padding: '10px 18px',
            borderRadius: 10,
            fontSize: 22,
            fontWeight: 700,
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          }}
        >
          {formatTimecode(episodeStartSec + sec)} / {formatTimecode(totalEpisodeSec)}
        </div>
      </div>

      {/* Move ID / staging note pill */}
      {activeNote ? (
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 28,
            backgroundColor: 'rgba(30, 58, 95, 0.88)',
            color: '#f0f9ff',
            border: '2px solid rgba(125, 211, 252, 0.55)',
            padding: '8px 16px',
            borderRadius: 8,
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: 20,
            fontWeight: 600,
            maxWidth: 1100,
            pointerEvents: 'none',
          }}
        >
          {activeNote.text}
        </div>
      ) : null}

      {/* Caption bar */}
      {activeLine ? (
        <div
          style={{
            position: 'absolute',
            bottom: 38,
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: 'rgba(20, 18, 16, 0.84)',
            color: '#FFFDF7',
            padding: '14px 30px',
            borderRadius: 999,
            fontSize: 30,
            fontWeight: 600,
            fontFamily: 'system-ui, -apple-system, sans-serif',
            maxWidth: '86%',
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <span style={{ color: '#ffd166', marginRight: 12, textTransform: 'uppercase', fontSize: 22 }}>
            {activeLine.speaker === 'koala' ? 'Dozlo' : 'Dippa'}
          </span>
          {activeLine.text}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const AnimaticComposition: React.FC<{ script: EpisodeScript }> = ({ script }) => {
  const totalSec = script.scenes.reduce((s, sc) => s + sc.durationSec, 0);
  let cursorFrame = 0;
  let cursorSec = 0;

  return (
    <AbsoluteFill>
      {script.scenes.map((scene) => {
        const from = cursorFrame;
        const startSec = cursorSec;
        const durationInFrames = Math.round(scene.durationSec * script.fps);
        cursorFrame += durationInFrames;
        cursorSec += scene.durationSec;
        return (
          <Sequence key={scene.id} from={from} durationInFrames={durationInFrames}>
            <AnimaticSceneView
              scene={scene}
              episodeStartSec={startSec}
              totalEpisodeSec={totalSec}
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
