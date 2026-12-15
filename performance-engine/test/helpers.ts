import * as fs from 'node:fs';
import * as path from 'node:path';
import type {ActorId, CharacterKeyframe, DialogueLine, PerformanceScene} from '../src/types';
import type {Adapters} from '../src/manifest';

export const ROOT = path.resolve(__dirname, '..', '..');
const ORACLE = path.join(ROOT, '.oracle', 'remotion-studio');

/** The accepted pipeline (fb18c1a) staged by scripts/stage-oracle.sh. Tests fail without it. */
export function oracle() {
  if (!fs.existsSync(path.join(ORACLE, '.rig', 'lib', 'rig.js')))
    throw Error('Legacy oracle missing. Run: npm run oracle');
  const rig = require(path.join(ORACLE, '.rig', 'lib', 'rig.js'));
  const rhubarb = require(path.join(ORACLE, '.rig', 'lib', 'rhubarb.js'));
  const capture = require(path.join(ORACLE, 'scripts', 'capture.cjs'));
  return {
    bind: rig.bind as (id: ActorId, key: CharacterKeyframe, ph: number) => Record<string, number>,
    tick: rig.tick as (scene: unknown, id: ActorId, frame: number, fps: number, hz: number) => {key: CharacterKeyframe; sec: number},
    captures: rig.captures as (scene: unknown, id: ActorId, fps: number, hz: number) => Array<{ms: number; data: Record<string, number>}>,
    ownsProp: rig.ownsProp as (scene: unknown, id: ActorId, frame: number, fps: number, hz: number, held: Record<string, boolean>) => boolean,
    lip: rhubarb.getPhonemeAtTime as (d: DialogueLine[] | undefined, id: ActorId, sec: number) => {phoneme: number},
    commands: capture.commands as (samples: unknown) => string,
    revision: fs.readFileSync(path.join(ROOT, '.oracle', 'REVISION'), 'utf8').trim(),
    episode: JSON.parse(fs.readFileSync(path.join(ORACLE, 'src', 'episodes', 'ep01_woods_colors.json'), 'utf8')),
  };
}

export function adapters(): Adapters {
  const o = oracle();
  return {bind: o.bind, phonemeAt: (d, id, sec) => o.lip(d, id, sec).phoneme};
}

export function fixture(name: string): PerformanceScene {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'fixtures', 'scenes', name + '.json'), 'utf8'));
}

/** The same scene with every performance field removed: the legacy route. */
export function strip(scene: PerformanceScene): PerformanceScene {
  const s = JSON.parse(JSON.stringify(scene));
  for (const k of ['performanceVersion', 'seed', 'markers', 'propOwners', 'performances']) delete s[k];
  return s;
}

export function setPath(obj: Record<string, unknown>, dotted: string, value: unknown) {
  const parts = dotted.split('.');
  let o: any = obj;
  for (const p of parts.slice(0, -1)) o = o[p];
  const last = parts.at(-1)!;
  if (value === null) delete o[last]; else o[last] = value;
}
