import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { butterflyAt, type ButterflyConfig } from '../../../lib/world/fx/butterfly';

export const ButterflyFx: React.FC<{ config: ButterflyConfig; secOverride?: number }> = ({
  config,
  secOverride,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = secOverride ?? frame / fps;
  const state = butterflyAt(config, sec);

  if (!state.visible || state.opacity <= 0) return null;

  // Foreshorten wings horizontally based on wingOpen (0..1)
  const wingScaleX = 0.22 + 0.78 * state.wingOpen;

  return (
    <div
      style={{
        position: 'absolute',
        left: state.x,
        top: state.y,
        opacity: state.opacity,
        zIndex: config.zIndex ?? 34,
        transform: `translate(-50%, -50%) rotate(${state.rotation}deg) scale(${state.scale})`,
        pointerEvents: 'none',
      }}
    >
      <svg width={76} height={60} viewBox="-38 -30 76 60" style={{ overflow: 'visible' }}>
        {/* Left wings */}
        <g transform={`scale(${wingScaleX}, 1)`}>
          <ellipse
            cx={-15}
            cy={-8}
            rx={16}
            ry={13}
            transform="rotate(-18 -15 -8)"
            fill="#f7db86"
            stroke="#a37843"
            strokeWidth={2.2}
          />
          <ellipse
            cx={-11}
            cy={9}
            rx={11}
            ry={9}
            transform="rotate(14 -11 9)"
            fill="#f2ce6b"
            stroke="#a37843"
            strokeWidth={2.2}
          />
          {/* Right wings */}
          <ellipse
            cx={15}
            cy={-8}
            rx={16}
            ry={13}
            transform="rotate(18 15 -8)"
            fill="#f7db86"
            stroke="#a37843"
            strokeWidth={2.2}
          />
          <ellipse
            cx={11}
            cy={9}
            rx={11}
            ry={9}
            transform="rotate(-14 11 9)"
            fill="#f2ce6b"
            stroke="#a37843"
            strokeWidth={2.2}
          />
        </g>
        {/* Soft body & antennae */}
        <ellipse cx={0} cy={1} rx={3.4} ry={12} fill="#7e5b34" />
        <path
          d="M -1,-10 C -5,-18 -9,-21 -12,-20 M 1,-10 C 5,-18 9,-21 12,-20"
          fill="none"
          stroke="#7e5b34"
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};
