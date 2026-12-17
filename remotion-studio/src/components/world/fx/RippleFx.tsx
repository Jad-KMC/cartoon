import React from 'react';
import { staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { rippleAt, type RippleConfig } from '../../../lib/world/fx/ripple';

export const RippleFx: React.FC<{ config: RippleConfig; secOverride?: number }> = ({
  config,
  secOverride,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const sec = secOverride ?? frame / fps;
  const state = rippleAt(config, sec);

  if (!state.visible || state.rings.length === 0) return null;

  const maskUrl = config.maskPath ? `url(${staticFile(`assets/${config.maskPath}`)})` : undefined;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: config.zIndex ?? 25,
        pointerEvents: 'none',
        maskImage: maskUrl,
        WebkitMaskImage: maskUrl,
        maskSize: maskUrl ? '100% 100%' : undefined,
        WebkitMaskSize: maskUrl ? '100% 100%' : undefined,
      }}
    >
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {state.rings.map((ring, idx) => (
          <ellipse
            key={`${config.id}-r${idx}`}
            cx={state.x}
            cy={state.y}
            rx={ring.radiusX}
            ry={ring.radiusY}
            fill="none"
            stroke="#e8f6ff"
            strokeWidth={ring.strokeWidth}
            opacity={ring.opacity}
          />
        ))}
      </svg>
    </div>
  );
};
