import React, {createContext, useContext, useEffect, useState} from 'react';
import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';
import {LoadedCapture, loadCapture} from '../lib/capture-load';
import type {EpisodeScene} from '../types/episode';

const Capture = createContext<LoadedCapture | null>(null);

export function useCapture(): LoadedCapture {
  const c = useContext(Capture);
  if (!c) throw Error('Render captured puppets inside <CaptureManifest>');
  return c;
}

async function readJson(file: string) {
  const url = staticFile(file);
  const response = await fetch(url);
  if (!response.ok) throw Error('Missing capture file ' + url + '. Run capture first.');
  return response.json();
}

/** Loads the scene's manifest and native results once; children render only after validation. */
export const CaptureManifest: React.FC<React.PropsWithChildren<{scene: EpisodeScene; fps: number; hz: number}>> = ({scene, fps, hz, children}) => {
  const [capture, setCapture] = useState<LoadedCapture>();
  const [handle] = useState(() => delayRender('Reading capture manifest for ' + scene.id));
  useEffect(() => {
    let active = true;
    loadCapture(scene, fps, hz, readJson).then(c => {
      if (!active) return;
      setCapture(c);
      continueRender(handle);
    }).catch(error => {if (active) cancelRender(error);});
    return () => {active = false; continueRender(handle);};
  }, [scene, fps, hz, handle]);
  if (!capture) return null;
  return <Capture.Provider value={capture}>{children}</Capture.Provider>;
};
