import contractJson from '../contract/rig-contract.json';
import type {ActorId} from './types';

export type CapabilityStatus = 'proposed' | 'wired' | 'verified';
const RANK: Record<CapabilityStatus, number> = {proposed: 0, wired: 1, verified: 2};

export interface Capability {
  channel: string;
  kind: 'continuous' | 'discrete';
  status: CapabilityStatus;
  nativeProperty: string | null;
  /** Adapter-owned channel (nativeProperty null): the native properties the PIPE-BIND adapter writes for it. */
  nativeProperties?: string[];
  type: string;
  neutral: number | null;
  range?: [number, number];
  /** Head channels: the rig-space part of the range that actually turns the face (the adapter clamps the rest). Default: range. */
  aimRange?: [number, number];
  values?: Record<string, number | string>;
  units?: string;
  sign?: string;
  space?: string;
  owner?: string | null;
  affects?: string[];
  incompatibleActions?: string[];
  views: string[];
  calibration?: string | null;
  evidence?: string | null;
  notes?: string;
}

export interface RigContract {
  rig: ActorId;
  displayName: string;
  revision: string;
  artboard: {width: number; height: number};
  foot: number;
  inventory: string;
  capabilities: Capability[];
  /** Ground speed (artboard px per second, before actor scale) at which a locomotion cycle's planted foot does not slide. */
  stride?: Record<string, {pxPerSec: number; source: string}>;
}

export interface Preset {status: CapabilityStatus; emotion?: string; notes?: string}

export interface Contract {
  contractVersion: number;
  composition: {fps: number; nativeHz: number; width: number; height: number};
  rigs: Record<ActorId, RigContract>;
  emotionPresets: Record<ActorId, Record<string, Preset>>;
}

export const CONTRACT = contractJson as unknown as Contract;

/** Compile modes: what capability status a request needs before it is accepted. */
export type Mode = 'plan' | 'probe' | 'production';
export const MODE_NEEDS: Record<Mode, CapabilityStatus> = {plan: 'proposed', probe: 'wired', production: 'verified'};

export function meets(status: CapabilityStatus, mode: Mode) {
  return RANK[status] >= RANK[MODE_NEEDS[mode]];
}

export function capability(actor: ActorId, channel: string, contract: Contract = CONTRACT) {
  return contract.rigs[actor].capabilities.find(c => c.channel === channel);
}

export function foot(actor: ActorId, contract: Contract = CONTRACT) {
  return contract.rigs[actor].foot;
}
