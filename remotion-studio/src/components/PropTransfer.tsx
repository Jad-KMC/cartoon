import React from 'react';
import {useCurrentFrame} from 'remotion';
import {ownershipAt} from '@wattle/performance-engine';
import type {CharacterId, CharacterKeyframe} from '../types/episode';
import {useCapture} from './CaptureManifest';
import {RivePuppet} from './RivePuppet';

type Props = React.PropsWithChildren<{
  prop: string;
  character: CharacterId;
  pose: CharacterKeyframe;
  zIndex: number;
}>;

// The sampled Rive output is authoritative: logical ownership comes from the validated
// native results of the pass that captured the displayed sample.
export const PropTransfer: React.FC<Props> = ({prop, character, pose, zIndex, children}) => {
  const {results} = useCapture();
  const inGrip = ownershipAt(results, character, prop, useCurrentFrame());
  return <div style={{position:'absolute',inset:0,zIndex}}>
    {!inGrip && children}
    <RivePuppet character={character} {...pose} foreground />
  </div>;
};
