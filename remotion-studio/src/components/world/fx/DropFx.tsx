import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { dropAt, type DropConfig } from '../../../lib/world/fx/drop';

export const DropFx: React.FC<{ config: DropConfig; secOverride?: number }> = ({
  config,
  secOverride,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const sec = secOverride ?? frame / fps;
  const state = dropAt(config, sec);

  if (!state.visible) return null;

  if (state.phase === 'falling') {
    return (
      <div
        style={{
          position: 'absolute',
          left: state.x,
          top: state.y,
          opacity: state.opacity,
          zIndex: config.zIndex ?? 35,
          transform: `translate(-50%, -50%) scale(${state.scale})`,
          pointerEvents: 'none',
        }}
      >
        <svg width={22} height={30} viewBox="-11 -15 22 30" style={{ overflow: 'visible' }}>
          <path
            d="M 0,-13 C 4,-5 9,1 9,6 C 9,11 5,14 0,14 C -5,14 -9,11 -9,6 C -9,1 -4,-5 0,-13 Z"
            fill="#b8e2f8"
            stroke="#5a8fad"
            strokeWidth={1.8}
          />
          <ellipse cx={-3} cy={5} rx={2.2} ry={3.8} fill="#ffffff" opacity={0.75} />
        </svg>
      </div>
    );
  }

  if (state.phase === 'splash') {
    const ringRx = (10 + 34 * state.splashProgress) * state.scale;
    const ringRy = ringRx * 0.36;
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: 'absolute', inset: 0, zIndex: config.zIndex ?? 35, pointerEvents: 'none' }}
      >
        <ellipse
          cx={state.x}
          cy={state.y}
          rx={ringRx}
          ry={ringRy}
          fill="none"
          stroke="#dff3ff"
          strokeWidth={2.2 * (1 - state.splashProgress * 0.5)}
          opacity={state.opacity * 0.85}
        />
        {state.droplets.map((d, idx) => (
          <circle
            key={`${config.id}-sp${idx}`}
            cx={d.x}
            cy={d.y}
            r={d.radius}
            fill="#c4e8fb"
            stroke="#5a8fad"
            strokeWidth={1}
            opacity={d.opacity}
          />
        ))}
      </svg>
    );
  }

  return null;
};
