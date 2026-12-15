import React from 'react';
import {Img, staticFile, useCurrentFrame} from 'remotion';
import type {CharacterId} from '../types/episode';
import {captureFile, ground} from '../lib/rig';
import {useCapture} from './CaptureManifest';

type Props = {
  foreground?: boolean;
  character: CharacterId;
  x:number; y:number; scale?:number; flipX?:boolean;
};

// The frame manifest picks the sample; the file is the one its capture pass wrote.
export const RivePuppet: React.FC<Props> = ({foreground,character,x,y,scale=1,flipX}) => {
  const {manifest} = useCapture();
  const file = captureFile(manifest,character,useCurrentFrame(),foreground);
  const foot = ground[character];
  return <Img src={staticFile(file)} alt={character} style={{
    position:'absolute', width:720, height:720, left:x-360, top:y-foot,
    transformOrigin:'360px '+foot+'px',
    transform:'scale('+(flipX ? -scale : scale)+','+scale+')',
  }}/>;
};
