import React, {useEffect, useState} from 'react';
import {cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ownsProp} from '../lib/rig';
import type {CharacterId, CharacterKeyframe, EpisodeScene} from '../types/episode';
import {RivePuppet} from './RivePuppet';

type Props = React.PropsWithChildren<{
  scene: EpisodeScene;
  character: CharacterId;
  pose: CharacterKeyframe;
  steppedFps: number;
  zIndex: number;
}>;

// Mount once per scene and owner. The sampled Rive output is authoritative,
// including when a simultaneous expression change affects release timing.
export const PropTransfer: React.FC<Props> = ({scene, character, pose, steppedFps, zIndex, children}) => {
  const [held, setHeld] = useState<Record<string, boolean>>();
  const [handle] = useState(() => delayRender('Reading native prop ownership'));
  const {fps} = useVideoConfig();
  const frame = useCurrentFrame();
  const file = staticFile(`captures/${scene.id}/${character}/ownership.json`);
  useEffect(() => {
    let active = true;
    fetch(file).then(response => {
      if (!response.ok) throw Error('Missing prop capture ' + file);
      return response.json();
    }).then(data => {
      if (active) {
        setHeld(data);
        continueRender(handle);
      }
    }).catch(error => {if (active) cancelRender(error);});
    return () => {active = false; continueRender(handle);};
  }, [file, handle]);
  if (!held) return null;
  const inGrip = ownsProp(scene,character,frame,fps,steppedFps,held);
  return <div style={{position:'absolute',inset:0,zIndex}}>
    {!inGrip && children}
    <RivePuppet scene={scene} character={character} {...pose} steppedFps={steppedFps} foreground />
  </div>;
};
