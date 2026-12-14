import type {CharacterId, CharacterKeyframe, EpisodeScene} from '../types/episode';
import {getPhonemeAtTime} from './rhubarb';

export const ground = {koala:644, duck:669};
export const actions = {
  koala: {idle_stand:0, walk_calm:1, reach_grab:2, wave:3, hold_feather:4, release_feather:5, point:6, crouch:7, hug:8},
  duck: {idle_stand:0, walk_calm:1, hop:2, grab_block:3, flutter:4, release_block:5, dabble:6, wave:7, point:8, giggle:9},
};
const outfits = {koala:{default:0,raincoat:1,pajamas:2}, duck:{default:0,bandana:1,satchel:2}};
const emotions = {happy:0,giggle:1,worried:2,sleepy:3,blink:4};
function index(map:Record<string,number>, name:string) {
  if (!Object.hasOwn(map,name)) throw Error('Unsupported rig value ' + name);
  return map[name];
}

export function bind(id:CharacterId, key:CharacterKeyframe, phoneme:number) {
  if ((key.viewAngle ?? 'three_quarter') !== 'three_quarter' || key.gazeX || key.gazeY ||
      (key.handPose ?? 'relaxed') !== 'relaxed' || (id === 'duck' && key.yawn))
    throw Error(id + ' unsupported pose at ' + key.sec + 's');
  return {
    locomotionState:index(actions[id],key.locomotion),
    emotionState:index(emotions,key.emotion ?? 'happy'),
    outfitId:index(outfits[id],key.outfit ?? 'default'),
    [id === 'duck' ? 'beakPhoneme' : 'mouthPhoneme']:key.yawn ? 6 : phoneme,
  };
}

// Sample on a fixed grid, with extra samples at discrete pose changes.
export function tick(scene:EpisodeScene, id:CharacterId, frame:number, fps:number, hz:number) {
  const grid = Math.floor(frame * hz / fps) / hz;
  const key = scene.characters[id].filter(k => k.sec <= frame / fps).at(-1);
  if (!key) throw Error('Missing opening pose for ' + id);
  return {key, sec: Math.max(grid,key.sec)};
}

export function captures(scene:EpisodeScene, id:CharacterId, fps:number, hz:number) {
  let last = -1;
  const result = [];
  for (let frame=0; frame<Math.round(scene.durationSec * fps); frame++) {
    const {key,sec} = tick(scene,id,frame,fps,hz);
    const ms = Math.round(sec * 1000);
    if (ms === last) continue;
    const data = bind(id,key,getPhonemeAtTime(scene.dialogue,id,sec).phoneme);
    result.push({ms,data});
    last = ms;
  }
  return result;
}

// Contact times are native animation frames. Use the same sampled clock as the PNG.
// Repeated positioning keys must not restart a running animation.
export function ownsProp(scene:EpisodeScene,id:CharacterId,frame:number,fps:number,hz:number) {
  const {sec} = tick(scene,id,frame,fps,hz);
  let last: CharacterKeyframe | undefined;
  for (const key of scene.characters[id]) {
    if (key.sec > sec) break;
    if (key.locomotion !== last?.locomotion) last = key;
  }
  if (!last) return false;
  // Rive receives differences of rounded absolute timestamps. At 583ms
  // Pip still holds the block until the next sample crosses frame 14.
  const age = (Math.round(sec * 1000) - Math.round(last.sec * 1000)) / 1000;
  switch (last.locomotion) {
    case 'hold_feather': return true;
    case 'reach_grab': return age >= 28/60;
    case 'release_feather': return age < 24/60;
    case 'grab_block': return age >= 10/24;
    case 'release_block': return age < 14/24;
    default: return false;
  }
}
