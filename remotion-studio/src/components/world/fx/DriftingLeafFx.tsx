import React from 'react';
import { Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { driftingLeafAt, type DriftingLeafConfig } from '../../../lib/world/fx/driftingLeaf';

export const DriftingLeafFx: React.FC<{ config: DriftingLeafConfig; secOverride?: number }> = ({
  config,
  secOverride,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = secOverride ?? frame / fps;
  const state = driftingLeafAt(config, sec);

  if (!state.visible || state.opacity <= 0) return null;

  const style: React.CSSProperties = {
    position: 'absolute',
    left: state.x,
    top: state.y,
    opacity: state.opacity,
    zIndex: config.zIndex ?? 32,
    transform: `translate(-50%, -50%) rotate(${state.rotation}deg) scale(${state.scale})`,
    pointerEvents: 'none',
  };

  if (config.spritePath) {
    return (
      <Img
        src={staticFile(`assets/${config.spritePath}`)}
        alt={config.id}
        style={style}
      />
    );
  }

  // Storybook red gum leaf placeholder (sickle shape, warm outline)
  return (
    <div style={style}>
      <svg width={84} height={42} viewBox="-42 -21 84 42" style={{ overflow: 'visible' }}>
        <path
          d="M -34,4 C -18,-16 14,-18 35,-2 C 18,14 -14,16 -34,4 Z"
          fill="#d95848"
          stroke="#7c3329"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        <path
          d="M -38,7 C -32,5 -26,4 -18,3 C 0,0 16,-1 31,-2"
          fill="none"
          stroke="#7c3329"
          strokeWidth={2}
          strokeLinecap="round"
        />
        <path
          d="M -12,2 C -6,-4 2,-7 10,-7"
          fill="none"
          stroke="#f39c88"
          strokeWidth={2}
          strokeLinecap="round"
          opacity={0.75}
        />
      </svg>
    </div>
  );
};
