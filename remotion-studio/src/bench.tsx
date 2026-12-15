import React from 'react';
import {registerRoot,Composition} from 'remotion';
import {EpisodeComposition} from './components/EpisodeComposition';
import script from './bench.json';
registerRoot(()=> <Composition id="Bench" component={()=> <EpisodeComposition script={script as unknown as import('./types/episode').EpisodeScript}/>} width={1280} height={720} fps={30} durationInFrames={120}/>);
