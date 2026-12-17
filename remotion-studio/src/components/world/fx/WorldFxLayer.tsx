import React from 'react';
import type { WorldFxItem } from '../../../lib/world/fx';
import { DriftingLeafFx } from './DriftingLeafFx';
import { ButterflyFx } from './ButterflyFx';
import { RippleFx } from './RippleFx';
import { DropFx } from './DropFx';

export const WorldFxLayer: React.FC<{ items: WorldFxItem[]; secOverride?: number }> = ({
  items,
  secOverride,
}) => {
  return (
    <>
      {items.map((item) => {
        switch (item.kind) {
          case 'driftingLeaf':
            return <DriftingLeafFx key={item.id} config={item} secOverride={secOverride} />;
          case 'butterfly':
            return <ButterflyFx key={item.id} config={item} secOverride={secOverride} />;
          case 'ripple':
            return <RippleFx key={item.id} config={item} secOverride={secOverride} />;
          case 'drop':
            return <DropFx key={item.id} config={item} secOverride={secOverride} />;
        }
      })}
    </>
  );
};
