import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { SceneFX } from '../types/episode';

/**
 * Deterministic pure-code FX layer for Remotion (1920x1080):
 * - Sunlit floating dust motes
 * - Twilight bedtime tint + drifting golden fireflies
 * - Gentle storybook rain streaks
 * - Translucent foreground water wading mask + animated waterline ripples
 * - Frame-exact puddle splash bursts triggered by `puddleSplashes` timestamps
 */
export const WaterAndWeatherFX: React.FC<{ fx?: SceneFX }> = ({ fx }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  if (!fx) return null;

  const sec = frame / fps;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 40 }}
    >
      {/* Twilight / Bedtime Soft Atmospheric Tint */}
      {fx.twilightTint && fx.twilightTint > 0 ? (
        <rect
          x={0}
          y={0}
          width={width}
          height={height}
          fill={`rgba(24, 34, 72, ${Math.min(0.6, fx.twilightTint * 0.55).toFixed(3)})`}
        />
      ) : null}

      {/* Sunlit Floating Dust Motes */}
      {fx.dustMotes
        ? Array.from({ length: 14 }).map((_, i) => {
            const x = ((i * 137 + sec * 18) % (width - 200)) + 100;
            const y = 140 + ((i * 89) % 540) + Math.sin(sec * 1.4 + i) * 18;
            const op = 0.25 + 0.35 * Math.sin(sec * 2.0 + i * 1.3);
            return <circle key={`dust-${i}`} cx={x} cy={y} r={3.5 + (i % 3)} fill={`rgba(255, 250, 220, ${op.toFixed(2)})`} />;
          })
        : null}

      {/* Bedtime Glowing Fireflies */}
      {fx.fireflies
        ? Array.from({ length: 18 }).map((_, i) => {
            const x = ((i * 119 + Math.sin(sec * 0.8 + i) * 55) % (width - 120)) + 60;
            const y = 160 + ((i * 73) % 620) + Math.cos(sec * 1.1 + i * 2) * 24;
            const glow = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(sec * 3.1 + i * 1.9));
            return (
              <g key={`ff-${i}`}>
                <circle cx={x} cy={y} r={14} fill={`rgba(255, 226, 118, ${(glow * 0.22).toFixed(2)})`} />
                <circle cx={x} cy={y} r={4.5} fill={`rgba(255, 245, 175, ${glow.toFixed(2)})`} />
              </g>
            );
          })
        : null}

      {/* Foreground Translucent Water Wading Mask */}
      {typeof fx.waterMaskY === 'number' ? (
        <g>
          <defs>
            <linearGradient id="wadeWaterGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(120, 198, 232, 0.55)" />
              <stop offset="50%" stopColor="rgba(76, 160, 200, 0.72)" />
              <stop offset="100%" stopColor="rgba(48, 122, 164, 0.85)" />
            </linearGradient>
          </defs>
          <path
            d={`M 0 ${fx.waterMaskY} Q ${width * 0.25} ${fx.waterMaskY + Math.sin(sec * 3) * 10} ${width * 0.5} ${fx.waterMaskY} T ${width} ${fx.waterMaskY} L ${width} ${height} L 0 ${height} Z`}
            fill="url(#wadeWaterGrad)"
          />
          <path
            d={`M 0 ${fx.waterMaskY} Q ${width * 0.25} ${fx.waterMaskY + Math.sin(sec * 3) * 10} ${width * 0.5} ${fx.waterMaskY} T ${width} ${fx.waterMaskY}`}
            fill="none"
            stroke="rgba(235, 250, 255, 0.8)"
            strokeWidth={4}
          />
        </g>
      ) : null}

      {/* Puddle Splash Bursts & Expanding Ripples */}
      {fx.puddleSplashes?.map((sp, sIdx) => {
        const dt = sec - sp.sec;
        if (dt < 0 || dt > 0.95) return null;
        const life = 1 - dt / 0.95;
        return (
          <g key={`splash-${sIdx}`}>
            <ellipse
              cx={sp.x}
              cy={sp.y}
              rx={28 + dt * 210}
              ry={(28 + dt * 210) * 0.26}
              fill="none"
              stroke={`rgba(220, 246, 255, ${(life * 0.85).toFixed(2)})`}
              strokeWidth={4}
            />
            {Array.from({ length: 14 }).map((_, dIdx) => {
              const ang = -Math.PI * (0.14 + (dIdx / 13) * 0.72);
              const spd = 220 + ((dIdx * 67) % 190);
              const dx = sp.x + Math.cos(ang) * spd * dt;
              const dy = sp.y + Math.sin(ang) * spd * dt + 0.5 * 780 * dt * dt;
              return (
                <circle
                  key={`drop-${sIdx}-${dIdx}`}
                  cx={dx}
                  cy={dy}
                  r={5 + (dIdx % 4)}
                  fill={`rgba(188, 236, 255, ${life.toFixed(2)})`}
                  stroke={`rgba(82, 152, 192, ${(life * 0.7).toFixed(2)})`}
                  strokeWidth={1.6}
                />
              );
            })}
          </g>
        );
      })}

      {/* Gentle Storybook Rain Streaks */}
      {fx.rain
        ? Array.from({ length: 56 }).map((_, i) => {
            const rx = ((i * 97 + sec * 170) % (width + 120)) - 60;
            const ry = ((i * 149 + sec * 760) % (height + 80)) - 40;
            return (
              <line
                key={`rain-${i}`}
                x1={rx}
                y1={ry}
                x2={rx - 12}
                y2={ry + 34}
                stroke="rgba(220, 242, 255, 0.48)"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
            );
          })
        : null}
    </svg>
  );
};
