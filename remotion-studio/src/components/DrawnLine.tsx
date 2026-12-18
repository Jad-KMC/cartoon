import React, {useMemo} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import type {EpisodeScene} from '../types/episode';
import {clipPolylineToRect, tipPath} from '../lib/drawn-line';
import {useCapture} from './CaptureManifest';

/** The pencil line, revealed frame by frame along the tip's measured path (ENG-TEST), clipped to boardRect when set (P7). */
export const DrawnLine: React.FC<{scene: EpisodeScene}> = ({scene}) => {
  const cfg = scene.drawLine;
  const {results} = useCapture();
  const {fps, width, height} = useVideoConfig();
  const frame = useCurrentFrame();
  const path = useMemo(() => cfg ? tipPath(results, scene, cfg, fps) : [], [results, scene, cfg, fps]);
  if (!cfg) return null;
  const seen = path.filter(p => p.frame <= frame);
  if (seen.length < 2) return null;
  const rect = cfg.boardRect;
  const runs = rect ? clipPolylineToRect(seen, rect) : [seen];
  if (!runs.length) return null;
  const clipId = `drawn-line-clip-${scene.id}-${cfg.prop}`;
  return (
    <svg width={width} height={height} style={{position: 'absolute', left: 0, top: 0, zIndex: cfg.zIndex ?? 12, pointerEvents: 'none'}}>
      {rect && (
        <defs>
          <clipPath id={clipId}>
            <rect x={rect.x} y={rect.y} width={rect.width} height={rect.height}/>
          </clipPath>
        </defs>
      )}
      <g clipPath={rect ? `url(#${clipId})` : undefined}>
        {runs.map((run, i) => (
          <polyline key={i} points={run.map(p => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ')} fill="none" stroke={cfg.color}
            strokeWidth={cfg.width} strokeLinecap="round" strokeLinejoin="round"/>
        ))}
      </g>
    </svg>
  );
};
