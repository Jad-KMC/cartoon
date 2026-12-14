import React from 'react';
import { Composition } from 'remotion';
import { EpisodeComposition } from './components/EpisodeComposition';
import ep01Data from './episodes/ep01_woods_colors.json';
import { EpisodeScript } from './types/episode';

const ep01 = ep01Data as unknown as EpisodeScript;
const ep01Frames = ep01.scenes.reduce((sum, s) => sum + Math.round(s.durationSec * ep01.fps), 0);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Episode01Woods"
        component={EpisodeComposition}
        durationInFrames={ep01Frames}
        fps={ep01.fps}
        width={ep01.width}
        height={ep01.height}
        defaultProps={{ script: ep01 }}
      />
    </>
  );
};
