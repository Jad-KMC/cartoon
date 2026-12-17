import React from 'react';
import { Composition } from 'remotion';
import { EpisodeComposition } from './components/EpisodeComposition';
import ep01Data from './episodes/ep01_woods_colors.json';
import handsProbeData from './episodes/hands_posture_probe.json';
import engTestData from './episodes/eng_test.json';
import { EpisodeScript } from './types/episode';

const ep01 = ep01Data as unknown as EpisodeScript;
const frames = (e: EpisodeScript) => e.scenes.reduce((sum, s) => sum + Math.round(s.durationSec * e.fps), 0);
const ep01Frames = frames(ep01);
// Probe composition: run capture.cjs on the same JSON first so public/captures has its frames and results.
const handsProbe = handsProbeData as unknown as EpisodeScript;
// ENG-TEST: run capture:eng-test first (native renders happen on the Mac), then render:eng-test.
const engTest = engTestData as unknown as EpisodeScript;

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
      <Composition
        id="HandsPostureProbe"
        component={EpisodeComposition}
        durationInFrames={frames(handsProbe)}
        fps={handsProbe.fps}
        width={handsProbe.width}
        height={handsProbe.height}
        defaultProps={{ script: handsProbe }}
      />
      <Composition
        id="EngTest"
        component={EpisodeComposition}
        durationInFrames={frames(engTest)}
        fps={engTest.fps}
        width={engTest.width}
        height={engTest.height}
        defaultProps={{ script: engTest }}
      />
    </>
  );
};
