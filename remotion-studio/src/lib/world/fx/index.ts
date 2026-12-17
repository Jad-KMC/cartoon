/**
 * Unified pure world-FX dispatcher (zero React/Remotion imports).
 * Claude's gaze/head tracker can query any effect's screen-space state via `evaluateWorldFx`.
 */
import { driftingLeafAt, type DriftingLeafConfig, type DriftingLeafState } from './driftingLeaf';
import { butterflyAt, type ButterflyConfig, type ButterflyState } from './butterfly';
import { rippleAt, type RippleConfig, type RippleState } from './ripple';
import { dropAt, type DropConfig, type DropState } from './drop';

export * from './prng';
export * from './driftingLeaf';
export * from './butterfly';
export * from './ripple';
export * from './drop';

export type WorldFxItem =
  | DriftingLeafConfig
  | ButterflyConfig
  | RippleConfig
  | DropConfig;

export type WorldFxState =
  | DriftingLeafState
  | ButterflyState
  | RippleState
  | DropState;

export function evaluateWorldFx(item: WorldFxItem, sec: number): WorldFxState {
  switch (item.kind) {
    case 'driftingLeaf':
      return driftingLeafAt(item, sec);
    case 'butterfly':
      return butterflyAt(item, sec);
    case 'ripple':
      return rippleAt(item, sec);
    case 'drop':
      return dropAt(item, sec);
  }
}
