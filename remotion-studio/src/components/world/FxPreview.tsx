import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import { evaluateWorldFx, type WorldFxItem } from '../../lib/world/fx';
import { WorldFxLayer } from './fx/WorldFxLayer';

export const FX_PREVIEW_SEG_SEC = 4;
export const FX_PREVIEW_SEG_COUNT = 4;

interface DemoSegment {
  title: string;
  subtitle: string;
  bg: string;
  items: WorldFxItem[];
  targetMarkers?: Array<{ x: number; y: number; label: string }>;
}

const SEGMENTS: DemoSegment[] = [
  {
    title: 'driftingLeaf (Scenes 3, 4)',
    subtitle: 'Deterministic sway & slow turn; settles exactly on end target [1140, 760] at t=3.0s',
    bg: 'linear-gradient(180deg, #cfe3d4 0%, #a5c4ad 65%, #8b9f7e 100%)',
    items: [
      {
        id: 'leaf_demo',
        kind: 'driftingLeaf',
        seed: 42,
        startSec: 0.2,
        endSec: 3.0,
        start: [540, 140],
        end: [1140, 760],
        swayPx: 110,
        swayCycles: 2.3,
        endRotation: -12,
        scale: 1.35,
      },
    ],
    targetMarkers: [
      { x: 540, y: 140, label: 'start' },
      { x: 1140, y: 760, label: 'exact end target' },
    ],
  },
  {
    title: 'butterfly (Scene 9)',
    subtitle: '6 Hz wing cycle · waypoint flight · landing hold (1.0–1.8s) · circular orbit around [1180, 480]',
    bg: 'linear-gradient(180deg, #cbe3f5 0%, #dcecd6 60%, #98b48c 100%)',
    items: [
      {
        id: 'butterfly_demo',
        kind: 'butterfly',
        seed: 901,
        wingHz: 6,
        scale: 1.35,
        waypoints: [
          { sec: 0.1, x: 340, y: 420 },
          { sec: 1.0, x: 840, y: 580, hold: true },
          { sec: 1.8, x: 840, y: 580 },
          { sec: 2.3, x: 1050, y: 480, orbit: { cx: 1180, cy: 480, radius: 130, turns: 1 } },
          { sec: 3.3, x: 1050, y: 480 },
          { sec: 3.9, x: 1620, y: 240 },
        ],
      },
    ],
    targetMarkers: [
      { x: 840, y: 580, label: 'landing hold' },
      { x: 1180, y: 480, label: 'orbit center (r=130)' },
    ],
  },
  {
    title: 'ripple (Scenes 5, 11)',
    subtitle: 'Expanding, fading elliptical water rings from (x, y) and startSec',
    bg: 'linear-gradient(180deg, #98bdd4 0%, #6d9ab8 45%, #517d9c 100%)',
    items: [
      {
        id: 'ripple_a',
        kind: 'ripple',
        seed: 501,
        startSec: 0.3,
        durationSec: 1.8,
        x: 720,
        y: 620,
        maxRadius: 150,
        ringCount: 3,
      },
      {
        id: 'ripple_b',
        kind: 'ripple',
        seed: 502,
        startSec: 1.4,
        durationSec: 1.8,
        x: 1200,
        y: 680,
        maxRadius: 170,
        ringCount: 3,
      },
      {
        id: 'ripple_c',
        kind: 'ripple',
        seed: 503,
        startSec: 2.3,
        durationSec: 1.5,
        x: 960,
        y: 540,
        maxRadius: 130,
        ringCount: 2,
      },
    ],
    targetMarkers: [
      { x: 720, y: 620, label: 'ripple_a' },
      { x: 1200, y: 680, label: 'ripple_b' },
      { x: 960, y: 540, label: 'ripple_c' },
    ],
  },
  {
    title: 'drop (Scene 7)',
    subtitle: 'Gravity-accelerated falling drop + deterministic splash burst ("plip" off Dozlo\'s nose)',
    bg: 'linear-gradient(180deg, #b9d2df 0%, #8aaec2 65%, #5d8499 100%)',
    items: [
      {
        id: 'drop_1',
        kind: 'drop',
        seed: 701,
        startSec: 0.4,
        fallDurationSec: 0.65,
        splashDurationSec: 0.55,
        start: [760, 310],
        end: [760, 760],
        scale: 1.5,
      },
      {
        id: 'drop_2',
        kind: 'drop',
        seed: 702,
        startSec: 1.9,
        fallDurationSec: 0.65,
        splashDurationSec: 0.55,
        start: [1160, 310],
        end: [1160, 760],
        scale: 1.5,
      },
    ],
    targetMarkers: [
      { x: 760, y: 310, label: 'nose start' },
      { x: 760, y: 760, label: 'splash impact' },
      { x: 1160, y: 760, label: 'splash impact 2' },
    ],
  },
];

const FxSegmentView: React.FC<{ seg: DemoSegment }> = ({ seg }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const sec = frame / fps;

  const states = seg.items.map((item) => ({ item, state: evaluateWorldFx(item, sec) }));

  return (
    <AbsoluteFill style={{ background: seg.bg, overflow: 'hidden' }}>
      {/* Reference markers */}
      <svg width={width} height={height} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {seg.targetMarkers?.map((m, idx) => (
          <g key={`m-${idx}`}>
            <circle cx={m.x} cy={m.y} r={7} fill="none" stroke="rgba(17,24,39,0.55)" strokeWidth={2} />
            <text
              x={m.x + 12}
              y={m.y + 5}
              fill="rgba(17,24,39,0.72)"
              fontSize={16}
              fontWeight={600}
              fontFamily="system-ui, sans-serif"
            >
              {m.label}
            </text>
          </g>
        ))}

        {/* Live gaze-tracking crosshair driven by evaluateWorldFx */}
        {states.map(({ item, state }) =>
          state.visible ? (
            <g key={`trk-${item.id}`} opacity={0.75}>
              <line x1={state.x - 16} y1={state.y} x2={state.x + 16} y2={state.y} stroke="#111827" strokeWidth={1.5} />
              <line x1={state.x} y1={state.y - 16} x2={state.x} y2={state.y + 16} stroke="#111827" strokeWidth={1.5} />
              <text
                x={state.x + 18}
                y={state.y - 14}
                fill="#111827"
                fontSize={15}
                fontWeight={600}
                fontFamily="monospace"
              >
                {item.id} ({Math.round(state.x)}, {Math.round(state.y)})
              </text>
            </g>
          ) : null
        )}
      </svg>

      {/* Rendered effects */}
      <WorldFxLayer items={seg.items} />

      {/* Segment HUD */}
      <div
        style={{
          position: 'absolute',
          top: 24,
          left: 28,
          backgroundColor: 'rgba(17, 24, 39, 0.84)',
          color: '#f9fafb',
          padding: '12px 22px',
          borderRadius: 10,
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div style={{ fontSize: 24, fontWeight: 700 }}>
          FX Preview · {seg.title} · t={sec.toFixed(2)}s
        </div>
        <div style={{ fontSize: 16, opacity: 0.85, marginTop: 4 }}>{seg.subtitle}</div>
      </div>
    </AbsoluteFill>
  );
};

export const FxPreview: React.FC = () => {
  const { fps } = useVideoConfig();
  const segFrames = FX_PREVIEW_SEG_SEC * fps;
  return (
    <AbsoluteFill>
      {SEGMENTS.map((seg, idx) => (
        <Sequence key={seg.title} from={idx * segFrames} durationInFrames={segFrames}>
          <FxSegmentView seg={seg} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
