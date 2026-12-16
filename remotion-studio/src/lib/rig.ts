import {dippaSpeech} from './dippa-speech';
import {lowerDippa} from './dippa-attention';
import type {CharacterId, CharacterKeyframe, EpisodeScene} from '../types/episode';
import {getPhonemeAtTime} from './rhubarb';
import {format, isError, plan, sampleAt} from '@wattle/performance-engine';
import type {Adapters, FrameManifest, Mode, PerformanceScene} from '@wattle/performance-engine';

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

// One frame manifest per scene decides which native sample each display frame shows,
// what each sample sets, which pass captures it, and the native command bytes.
// Capture, RivePuppet, PropTransfer and the ownership probe all read it.
// The legacy route (no performance fields) is byte-identical to the accepted pipeline.
// PIPE-BIND: Dippa's semantic attention (gaze, lids, brows) becomes her native pupil, lid and
// brow data with browDrop=16 on the performance route only; Dozlo passes through until section 3.
export const adapters: Adapters = {bind, phonemeAt: (d, id, sec) => getPhonemeAtTime(d as never, id, sec).phoneme,
  lower: (id, data, {flipX}) => id === 'duck' ? lowerDippa(data, flipX) : data};

const plans = new WeakMap<object, Map<string, FrameManifest>>();
export function planScene(scene:EpisodeScene, fps:number, hz:number, mode:Mode='production'): FrameManifest {
  const key = [fps, hz, mode].join('|');
  const byOpts = plans.get(scene) ?? new Map<string, FrameManifest>();
  plans.set(scene, byOpts);
  const hit = byOpts.get(key);
  if (hit) return hit;
  let sceneAdapters = adapters;
  if (scene.dippaSpeech !== undefined) {
    if (scene.dippaSpeech !== 'speech-curve-2' || fps !== 30 || hz !== 30)
      throw Error('Dippa speech-curve-2 requires fps and steppedCharacterFps of 30');
    const speech = dippaSpeech(scene.dialogue);
    sceneAdapters = {...adapters, phonemeAt: (d,id,sec) =>
      id === 'duck' ? speech(sec) : adapters.phonemeAt(d,id,sec)};
  }
  const {manifest, diagnostics} = plan(scene as PerformanceScene, {fps, hz, adapters:sceneAdapters, mode, mixer:scene.mixer === true});
  if (!manifest) throw Error(diagnostics.filter(isError).map(format).join('\n') || 'Scene ' + scene.id + ' did not plan');
  byOpts.set(key, manifest);
  return manifest;
}

/** Path under public/ of the capture shown on a display frame. */
export function captureFile(m:FrameManifest, id:CharacterId, frame:number, foreground=false) {
  return ['captures', m.scene, id, (foreground ? 'front-' : '') + sampleAt(m, id, frame).file].join('/');
}

function openingKey(scene:EpisodeScene, id:CharacterId, frame:number, fps:number) {
  const key = scene.characters[id].filter(k => k.sec <= frame / fps).at(-1);
  if (!key) throw Error('Missing opening pose for ' + id);
  return key;
}

/** The sample shown on a display frame (legacy signature, read from the manifest). */
export function tick(scene:EpisodeScene, id:CharacterId, frame:number, fps:number, hz:number) {
  const key = openingKey(scene, id, frame, fps);
  return {key, sec: sampleAt(planScene(scene, fps, hz), id, frame).ms / 1000};
}

export function captures(scene:EpisodeScene, id:CharacterId, fps:number, hz:number) {
  const track = planScene(scene, fps, hz).actors[id];
  if (!track) throw Error('Missing opening pose for ' + id);
  return track.samples.map(({ms, data}) => ({ms, data}));
}

// Legacy ownership.json lookup ({ms: held}) at the same sample as the rendered puppet.
export function ownsProp(scene:EpisodeScene,id:CharacterId,frame:number,fps:number,hz:number,held:Record<string,boolean>) {
  const ms = sampleAt(planScene(scene, fps, hz), id, frame).ms;
  if (typeof held[ms] !== 'boolean') throw Error('Missing ownership for '+id+' at '+ms);
  return held[ms];
}
