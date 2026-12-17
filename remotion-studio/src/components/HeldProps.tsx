import React from 'react';
import {Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {EpisodeScene, SceneProp} from '../types/episode';
import {gripOverlays, heldProp, Sprite} from '../lib/held-props';
import {useCapture} from './CaptureManifest';

const draw = (s: Sprite, key: string) => {
  const centred = Number.isNaN(s.anchor[0]);
  return <Img key={key} src={staticFile(s.src)} alt={key} style={{
    position: 'absolute', left: s.x, top: s.y, zIndex: s.z,
    transformOrigin: centred ? '50% 50%' : `${s.anchor[0]}px ${s.anchor[1]}px`,
    transform: (centred ? 'translate(-50%, -50%) ' : `translate(${-s.anchor[0]}px, ${-s.anchor[1]}px) `) +
      `rotate(${s.rotation}rad) scale(${s.scaleX}, ${s.scaleY})`,
  }}/>;
};

/** A tracked prop in a hand (else its world sprite), plus every front grip key once per frame. */
export const HeldProp: React.FC<{scene: EpisodeScene; prop: SceneProp; dims: [number, number]; keyScale: number; world: React.ReactNode}> =
  ({scene, prop, dims, keyScale, world}) => {
    const {results} = useCapture();
    const frame = useCurrentFrame();
    const {fps} = useVideoConfig();
    const s = heldProp(results, scene, prop, dims, frame, fps, keyScale, prop.zIndex ?? 20);
    return <>{s ? draw(s, prop.id) : world}</>;
  };

export const GripOverlays: React.FC<{scene: EpisodeScene}> = ({scene}) => {
  const {results} = useCapture();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return <>{gripOverlays(results, scene, frame, fps).map((s, i) => draw(s, 'grip-' + i))}</>;
};
