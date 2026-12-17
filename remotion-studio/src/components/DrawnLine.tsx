import React, {useMemo} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import type {EpisodeScene} from '../types/episode';
import {tipPath} from '../lib/drawn-line';
import {useCapture} from './CaptureManifest';

/** The pencil line, revealed frame by frame along the tip's measured path (ENG-TEST). */
export const DrawnLine: React.FC<{scene: EpisodeScene}> = ({scene}) => {
  const cfg = scene.drawLine;
  const {results} = useCapture();
  const {fps, width, height} = useVideoConfig();
  const frame = useCurrentFrame();
  const path = useMemo(() => cfg ? tipPath(results, scene, cfg, fps) : [], [results, scene, cfg, fps]);
  if (!cfg) return null;
  const seen = path.filter(p => p.frame <= frame);
  if (seen.length < 2) return null;
  return (
    <svg width={width} height={height} style={{position: 'absolute', left: 0, top: 0, zIndex: cfg.zIndex ?? 12, pointerEvents: 'none'}}>
      <polyline points={seen.map(p => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ')} fill="none" stroke={cfg.color}
        strokeWidth={cfg.width} strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
};
