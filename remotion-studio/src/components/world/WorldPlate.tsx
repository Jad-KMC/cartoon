import React from 'react';
import { Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { ScenePlateConfig } from '../../types/episode';
import {
  cropTransform,
  layerOffset,
  resolveCrop,
  samplePlateCrop,
  type PlateDefinition,
} from '../../lib/world/plate';
import platesDataRaw from '../../lib/world/plates-data.json';

const PLATES_REGISTRY = platesDataRaw as unknown as Record<string, PlateDefinition>;

export function getPlateData(id: string): PlateDefinition | undefined {
  return PLATES_REGISTRY[id];
}

export function getAllPlateData(): PlateDefinition[] {
  return Object.values(PLATES_REGISTRY);
}

function isLayerVisibleAt(
  layerName: string,
  defaultVisible: boolean | undefined,
  keyframes: ScenePlateConfig['layers'],
  sec: number
): boolean {
  let visible = defaultVisible !== false;
  if (!keyframes || keyframes.length === 0) return visible;
  const matching = keyframes
    .filter((k) => k.name === layerName && k.sec <= sec)
    .sort((a, b) => a.sec - b.sec);
  if (matching.length > 0) {
    visible = matching[matching.length - 1].visible;
  }
  return visible;
}

export interface WorldPlateProps {
  plate: ScenePlateConfig;
  side: 'back' | 'front';
  plateData?: PlateDefinition;
  secOverride?: number;
}

export const WorldPlate: React.FC<WorldPlateProps> = ({
  plate,
  side,
  plateData,
  secOverride,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const sec = secOverride ?? frame / fps;

  const data = plateData ?? getPlateData(plate.id);
  if (!data) {
    throw new Error(`WorldPlate: plate '${plate.id}' not found in synced plates registry`);
  }

  const comp: [number, number] = [width, height];
  const restCrop = resolveCrop(data, plate.crop ?? data.defaultCrop);
  const cameraCrop = samplePlateCrop(data, plate, sec);
  const t = cropTransform(cameraCrop, comp);
  const [canvasW, canvasH] = data.canvas;
  const restCx = restCrop[0] + restCrop[2] / 2;
  const restCy = restCrop[1] + restCrop[3] / 2;

  const layers = data.layers
    .filter((l) => (side === 'back' ? l.z < 0 : l.z > 0))
    .sort((a, b) => a.z - b.z);

  const variantMap = plate.variant ? data.variants?.[plate.variant] : undefined;

  return (
    <>
      {layers.map((layer) => {
        if (!isLayerVisibleAt(layer.name, layer.visible, plate.layers, sec)) {
          return null;
        }
        const fileRel = variantMap?.[layer.name] ?? layer.file;
        const shift = layerOffset(layer, cameraCrop, restCrop, comp);
        const left = width / 2 - restCx * t.scaleX + shift.x;
        const top = height / 2 - restCy * t.scaleY + shift.y;

        return (
          <Img
            key={`${data.id}-${layer.name}`}
            src={staticFile(`assets/plates/${data.id}/${fileRel}`)}
            alt={`${data.id}:${layer.name}`}
            style={{
              position: 'absolute',
              left,
              top,
              width: canvasW * t.scaleX,
              height: canvasH * t.scaleY,
              mixBlendMode: layer.blend && layer.blend !== 'normal' ? layer.blend : undefined,
              pointerEvents: 'none',
            }}
          />
        );
      })}
    </>
  );
};
