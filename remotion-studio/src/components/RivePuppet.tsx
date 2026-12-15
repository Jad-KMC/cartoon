import React from 'react';
import {Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {CharacterId, EpisodeScene} from '../types/episode';
import {ground, tick} from '../lib/rig';

type Props = {
  foreground?: boolean;
  scene: EpisodeScene;
  character: CharacterId;
  x:number; y:number; scale?:number; flipX?:boolean; steppedFps:number;
};

export const RivePuppet: React.FC<Props> = ({foreground,scene,character,x,y,scale=1,flipX,steppedFps}) => {
  const {fps} = useVideoConfig();
  const {sec} = tick(scene,character,useCurrentFrame(),fps,steppedFps);
  const file = ['captures',scene.id,character,(foreground?'front-':'')+Math.round(sec*1000)+'.png'].join('/');
  const foot = ground[character];
  return <Img src={staticFile(file)} alt={character} style={{
    position:'absolute', width:720, height:720, left:x-360, top:y-foot,
    transformOrigin:'360px '+foot+'px',
    transform:'scale('+(flipX ? -scale : scale)+','+scale+')',
  }}/>;
};
