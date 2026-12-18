import React from 'react';
import { Composition } from 'remotion';
import { EpisodeComposition } from './components/EpisodeComposition';
import { AnimaticComposition } from './components/animatic/AnimaticComposition';
import { MoveReel } from './components/MoveReel';
import { MOVE_REEL_FPS, MOVE_REEL_TOTAL_FRAMES } from './episodes/moves';
import { PlatePreview, PLATE_PREVIEW_SEC_PER_PLATE } from './components/world/PlatePreview';
import { FxPreview, FX_PREVIEW_SEG_COUNT, FX_PREVIEW_SEG_SEC } from './components/world/FxPreview';
import { getAllPlateData } from './components/world/WorldPlate';
import ep01Data from './episodes/ep01_woods_colors.json';
import ep01AnimaticData from './episodes/animatic/ep01_animatic.json';
import handsProbeData from './episodes/hands_posture_probe.json';
import engTestData from './episodes/eng_test.json';
import gazeBreathData from './episodes/gaze_breath_probe.json';
import { EpisodeScript } from './types/episode';

const ep01 = ep01Data as unknown as EpisodeScript;
const frames = (e: EpisodeScript) => e.scenes.reduce((sum, s) => sum + Math.round(s.durationSec * e.fps), 0);
const ep01Frames = frames(ep01);
// Probe composition: run capture.cjs on the same JSON first so public/captures has its frames and results.
const handsProbe = handsProbeData as unknown as EpisodeScript;
// ENG-TEST: run capture:eng-test first (native renders happen on the Mac), then render:eng-test.
const engTest = engTestData as unknown as EpisodeScript;
const ep01Animatic = ep01AnimaticData as unknown as EpisodeScript;
const gazeBreath = gazeBreathData as unknown as EpisodeScript;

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
      <Composition
        id="GazeBreathProbe"
        component={EpisodeComposition}
        durationInFrames={frames(gazeBreath)}
        fps={gazeBreath.fps}
        width={gazeBreath.width}
        height={gazeBreath.height}
        defaultProps={{ script: gazeBreath }}
      />
      <Composition
        id="PlatePreview"
        component={PlatePreview}
        durationInFrames={Math.max(1, getAllPlateData().length) * PLATE_PREVIEW_SEC_PER_PLATE * 30}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="FxPreview"
        component={FxPreview}
        durationInFrames={FX_PREVIEW_SEG_COUNT * FX_PREVIEW_SEG_SEC * 30}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="Ep01Animatic"
        component={AnimaticComposition}
        durationInFrames={frames(ep01Animatic)}
        fps={ep01Animatic.fps}
        width={ep01Animatic.width}
        height={ep01Animatic.height}
        defaultProps={{ script: ep01Animatic }}
      />
      <Composition
        id="MoveReel"
        component={MoveReel}
        durationInFrames={Math.max(1, MOVE_REEL_TOTAL_FRAMES)}
        fps={MOVE_REEL_FPS}
        width={1920}
        height={1080}
      />
    </>
  );
};
