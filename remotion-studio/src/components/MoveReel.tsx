import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { EpisodeComposition } from './EpisodeComposition';
import { MOVE_PROBES, MoveProbeEntry, moveDurationFrames } from '../episodes/moves';

export interface MoveReelProps {
  moves?: MoveProbeEntry[];
}

export const MoveReel: React.FC<MoveReelProps> = ({ moves = MOVE_PROBES }) => {
  let cursorFrame = 0;

  return (
    <AbsoluteFill style={{ backgroundColor: '#121212' }}>
      {moves.map((entry, idx) => {
        const from = cursorFrame;
        const durationInFrames = moveDurationFrames(entry.script);
        cursorFrame += durationInFrames;
        const sceneTitle = entry.script.scenes[0]?.title ?? entry.script.title;

        return (
          <Sequence key={entry.id} from={from} durationInFrames={durationInFrames}>
            <EpisodeComposition script={entry.script} />
            <div
              style={{
                position: 'absolute',
                top: 28,
                left: 32,
                zIndex: 100,
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '10px 20px',
                borderRadius: 12,
                backgroundColor: 'rgba(18, 16, 14, 0.82)',
                border: '2px solid rgba(255, 248, 232, 0.28)',
                color: '#FFFDF7',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                pointerEvents: 'none',
              }}
            >
              <span
                style={{
                  fontSize: 32,
                  fontWeight: 800,
                  letterSpacing: 1,
                  color: '#FFE066',
                }}
              >
                {entry.id}
              </span>
              <span
                style={{
                  fontSize: 20,
                  fontWeight: 500,
                  color: 'rgba(255, 253, 247, 0.85)',
                  fontFamily: 'system-ui, -apple-system, sans-serif',
                }}
              >
                {idx + 1}/{moves.length} · {sceneTitle}
              </span>
            </div>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
