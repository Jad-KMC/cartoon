import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CharacterId, ScenePlateConfig } from '../../types/episode';
import {
  canvasToScreen,
  markPose,
  markWhoToCharacterId,
  resolveCrop,
  samplePlateCrop,
  type PlateCrop,
  type PlateDefinition,
} from '../../lib/world/plate';
import { getAllPlateData, WorldPlate } from './WorldPlate';

export const PLATE_PREVIEW_SEC_PER_PLATE = 6;

// Matches RivePuppet.tsx (720x720 canvas, feet at ground[character])
const PUPPET_BOX = 720;
const PUPPET_GROUND: Record<CharacterId, number> = {
  koala: 644,
  duck: 669,
};

/** Pick a secondary crop to ease to so parallax is clearly visible on every plate. */
function pickAlternateCrop(plate: PlateDefinition): PlateCrop {
  const wide = resolveCrop(plate, plate.defaultCrop);
  const [cw, ch] = plate.canvas;
  // Prefer a wide pan within the 2880x1620 canvas so parallax reads clearly at 16:9
  const panRightX = Math.min(cw - wide[2], wide[0] + 320);
  const panLeftX = Math.max(0, wide[0] - 320);
  const targetX = panRightX !== wide[0] ? panRightX : panLeftX;
  const targetY = Math.max(0, Math.min(ch - wide[3], wide[1] - 40));
  return [targetX, targetY, wide[2], wide[3]];
}

const PlaceholderSilhouette: React.FC<{
  who: CharacterId;
  x: number;
  y: number;
  scale: number;
  flipX: boolean;
  label: string;
}> = ({ who, x, y, scale, flipX, label }) => {
  const foot = PUPPET_GROUND[who];
  // Visual body height inside the 720x720 box at scale=1:
  // Dozlo ~495px tall (base scale 1.0); Dippa ~562px in box (renders ~450px at base scale 0.8).
  const bodyH = who === 'koala' ? 495 : 562;
  const bodyW = who === 'koala' ? 250 : 230;
  const headR = who === 'koala' ? 115 : 105;
  const cx = PUPPET_BOX / 2;
  const bodyTop = foot - bodyH;
  // Default art facing: koala faces right (+x), duck faces left (-x)
  const noseDir = who === 'koala' ? 1 : -1;

  return (
    <div
      style={{
        position: 'absolute',
        width: PUPPET_BOX,
        height: PUPPET_BOX,
        left: x - PUPPET_BOX / 2,
        top: y - foot,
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
          fill="rgba(125, 130, 138, 0.72)"
          stroke="rgba(55, 60, 68, 0.9)"
          strokeWidth={6}
        />
        <circle
          cx={cx}
          cy={bodyTop + headR}
          r={headR}
          fill="rgba(140, 145, 152, 0.78)"
          stroke="rgba(55, 60, 68, 0.9)"
          strokeWidth={6}
        />
        {/* Facing indicator triangle */}
        <polygon
          points={`${cx + noseDir * (headR + 36)},${bodyTop + headR} ${cx + noseDir * (headR - 8)},${bodyTop + headR - 22} ${cx + noseDir * (headR - 8)},${bodyTop + headR + 22}`}
          fill="rgba(45, 50, 58, 0.88)"
        />
        <text
          x={cx}
          y={foot - 26}
          textAnchor="middle"
          fontSize={28}
          fontWeight={700}
          fontFamily="system-ui, sans-serif"
          fill="#ffffff"
          transform={flipX ? `translate(${PUPPET_BOX}, 0) scale(-1, 1)` : undefined}
        >
          {label}
        </text>
      </svg>
    </div>
  );
};

const SinglePlatePreview: React.FC<{ plate: PlateDefinition }> = ({ plate }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const sec = frame / fps;
  const comp: [number, number] = [width, height];

  const altCrop = pickAlternateCrop(plate);
  const plateConfig: ScenePlateConfig = {
    id: plate.id,
    crop: plate.defaultCrop,
    camera: [
      { sec: 0.6, crop: plate.defaultCrop },
      { sec: 2.6, crop: altCrop },
      { sec: 3.4, crop: altCrop },
      { sec: 5.4, crop: plate.defaultCrop },
    ],
  };

  const activeCrop = samplePlateCrop(plate, plateConfig, sec);
  const floorPts = plate.floorLine
    .map((pt) => canvasToScreen(pt, activeCrop, comp))
    .map(([sx, sy]) => `${sx.toFixed(1)},${sy.toFixed(1)}`)
    .join(' ');

  return (
    <AbsoluteFill style={{ backgroundColor: '#1e1f22', overflow: 'hidden' }}>
      {/* Back layers (z < 0) */}
      <WorldPlate plate={plateConfig} side="back" plateData={plate} />

      {/* Placeholder silhouettes placed on every mark via markPose */}
      {plate.marks.map((mark) => {
        const who = markWhoToCharacterId(mark.who, 'koala');
        const pose = markPose(plate, mark.id, activeCrop, comp, who);
        return (
          <PlaceholderSilhouette
            key={mark.id}
            who={who}
            x={pose.x}
            y={pose.y}
            scale={pose.scale}
            flipX={pose.flipX}
            label={mark.id}
          />
        );
      })}

      {/* Front layers (z > 0) passing in front of characters */}
      <WorldPlate plate={plateConfig} side="front" plateData={plate} />

      {/* Preview-only floor line & labelled mark overlay */}
      <svg
        width={width}
        height={height}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <polyline
          points={floorPts}
          fill="none"
          stroke="#ffd166"
          strokeWidth={4}
          strokeDasharray="14 8"
          opacity={0.9}
        />
        {plate.marks.map((mark) => {
          const [sx, sy] = canvasToScreen([mark.x, mark.y], activeCrop, comp);
          return (
            <g key={`dot-${mark.id}`}>
              <circle cx={sx} cy={sy} r={9} fill="#2ec4b6" stroke="#111827" strokeWidth={3} />
              <rect
                x={sx + 12}
                y={sy - 26}
                width={Math.max(120, mark.id.length * 11 + 24)}
                height={28}
                rx={6}
                fill="rgba(17, 24, 39, 0.82)"
              />
              <text
                x={sx + 20}
                y={sy - 7}
                fill="#f9fafb"
                fontSize={16}
                fontWeight={600}
                fontFamily="system-ui, sans-serif"
              >
                {mark.id} ({mark.facing})
              </text>
            </g>
          );
        })}
      </svg>

      {/* Plate title HUD */}
      <div
        style={{
          position: 'absolute',
          top: 24,
          left: 28,
          backgroundColor: 'rgba(17, 24, 39, 0.82)',
          color: '#f9fafb',
          padding: '10px 20px',
          borderRadius: 10,
          fontFamily: 'system-ui, sans-serif',
          fontSize: 22,
          fontWeight: 600,
        }}
      >
        {plate.id} — {plate.title} · crop [{activeCrop.map((v) => Math.round(v)).join(', ')}]
      </div>
    </AbsoluteFill>
  );
};

export const PlatePreview: React.FC = () => {
  const { fps } = useVideoConfig();
  const plates = getAllPlateData();
  const framesPerPlate = PLATE_PREVIEW_SEC_PER_PLATE * fps;

  return (
    <AbsoluteFill>
      {plates.map((plate, idx) => (
        <Sequence key={plate.id} from={idx * framesPerPlate} durationInFrames={framesPerPlate}>
          <SinglePlatePreview plate={plate} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
