import {dippaSpeech} from './dippa-speech';
import {lowerDippa} from './dippa-attention';
import {DozloView, lowerDozlo, swapLid} from './dozlo-attention';
import type {CharacterId, CharacterKeyframe, EpisodeScene} from '../types/episode';
import {evaluateWorldFx} from './world/fx';
import {getPhonemeAtTime} from './rhubarb';
import {format, hasPerformances, isError, plan, sampleAt} from '@wattle/performance-engine';
import type {Adapters, FrameManifest, MixerOptions, Mode, PerformanceScene, ReachCalibration} from '@wattle/performance-engine';

export const ground = {koala:644, duck:669};
export const actions = {
  koala: {idle_stand:0, walk_calm:1, reach_grab:2, wave:3, hold_feather:4, release_feather:5, point:6, crouch:7, hug:8},
  duck: {idle_stand:0, walk_calm:1, hop:2, grab_block:3, flutter:4, release_block:5, dabble:6, wave:7, point:8, giggle:9},
};
// Dozlo's seated poses (docs/native/seated/controls.json): posture 0 standing, 1 sit_down (600 ms),
// 2 seated_idle (3 s loop, breathes on its own), 3 stand_up (600 ms), all with locomotionState 0.
export const postures = {sit_down:1, seated:2, stand_up:3} as const;
const isPosture = (name:string): name is keyof typeof postures => Object.hasOwn(postures, name);
const outfits = {koala:{default:0,raincoat:1,pajamas:2}, duck:{default:0,bandana:1,satchel:2}};
const emotions = {happy:0,giggle:1,worried:2,sleepy:3,blink:4};
function index(map:Record<string,number>, name:string) {
  if (!Object.hasOwn(map,name)) throw Error('Unsupported rig value ' + name);
  return map[name];
}

export function bind(id:CharacterId, key:CharacterKeyframe, phoneme:number) {
  const view = key.viewAngle ?? 'three_quarter';
  // Dozlo's drawn front view is a performance-route control (planScene adds headYaw and the swap blink).
  if ((view !== 'three_quarter' && !(id === 'koala' && view === 'front')) || key.gazeX || key.gazeY ||
      (key.handPose ?? 'relaxed') !== 'relaxed' || (id === 'duck' && key.yawn))
    throw Error(id + ' unsupported pose at ' + key.sec + 's');
  const posture = id === 'koala' && isPosture(key.locomotion) ? postures[key.locomotion] : undefined;
  return {
    locomotionState:posture === undefined ? index(actions[id],key.locomotion) : 0,
    ...(posture === undefined ? {} : {posture}),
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
// brow data with browDrop=16, and Dozlo's into his pupils, lids, brows and drawn view (headYaw),
// on the performance route only.
export const adapters: Adapters = {bind, phonemeAt: (d, id, sec) => getPhonemeAtTime(d as never, id, sec).phoneme,
  lower: (id, data, {flipX}) => id === 'duck' ? lowerDippa(data, flipX)
    : lowerDozlo(data, {flipX, view:'three_quarter', swapLid:0})};

const plans = new WeakMap<object, Map<string, FrameManifest>>();
// timing 'packet' (Astra section 7): one capturePacket write per sample, native clock = scene time.
// Needs the capture fixture (scripts/packet-fixture.cjs); legacy stays the default until Astra's native QA.
export function planScene(scene:EpisodeScene, fps:number, hz:number, mode:Mode='production', reach?:ReachCalibration, timing:'legacy'|'packet'='legacy'): FrameManifest {
  // A calibration passed in (capture's reach solve) is not cached: it changes between iterations.
  const key = reach ? undefined : [fps, hz, mode, ...(timing === 'packet' ? [timing] : [])].join('|');
  const byOpts = plans.get(scene) ?? new Map<string, FrameManifest>();
  plans.set(scene, byOpts);
  const hit = key && byOpts.get(key);
  if (hit) return hit;
  let sceneAdapters = adapters;
  if (scene.dippaSpeech !== undefined) {
    if (scene.dippaSpeech !== 'speech-curve-2' || fps !== 30 || hz !== 30)
      throw Error('Dippa speech-curve-2 requires fps and steppedCharacterFps of 30');
    const speech = dippaSpeech(scene.dialogue);
    sceneAdapters = {...adapters, phonemeAt: (d,id,sec) =>
      id === 'duck' ? speech(sec) : adapters.phonemeAt(d,id,sec)};
  } else if (hasPerformances(scene as PerformanceScene)) {
    // Performance scenes use Dippa's approved bill (PR #27): BillView shows the legacy sideways
    // drawing for phonemes below 7. Silent scenes rest at 7; speaking ones need speech-curve-2.
    // Legacy scenes keep the old Rhubarb mapping byte for byte.
    if (scene.dialogue?.some(line => line.speaker === 'duck'))
      throw Error('Dippa speaks in performance scene ' + scene.id + ': set dippaSpeech to speech-curve-2 (30 fps)');
    const rest = dippaSpeech([])(0);
    sceneAdapters = {...adapters, phonemeAt: (d,id,sec) =>
      id === 'duck' ? rest : adapters.phonemeAt(d,id,sec)};
  }
  // Every Dozlo sample carries posture once a scene uses it, so standing keys write 0 back.
  if (scene.characters.koala?.some(k => isPosture(k.locomotion))) {
    if (!hasPerformances(scene as PerformanceScene)) throw Error('Dozlo posture needs the performance route in ' + scene.id);
    const base = sceneAdapters;
    sceneAdapters = {...base, bind: (id, key, phoneme) => id === 'koala' ? {posture:0, ...base.bind(id, key as never, phoneme)} : base.bind(id, key as never, phoneme)};
  }
  const dozlo = dozloViews(scene, hz);
  if (dozlo.usesFront) {
    const base = sceneAdapters;
    sceneAdapters = {...base, lower: (id, data, at) => id === 'koala'
      ? lowerDozlo(data, {flipX:at.flipX, view:dozlo.viewAt(at.ms), swapLid:swapLid(at.ms, dozlo.crossings, dozlo.holdMs)})
      : base.lower!(id, data, at)};
  }
  // Separately drawn props (no heldBy) on the performance route hide the rigs' built-in sprites.
  if (hasPerformances(scene as PerformanceScene) && scene.props?.some(p => !p.heldBy)) {
    const base = sceneAdapters;
    sceneAdapters = {...base, lower: (id, data, at) => ({...(base.lower ? base.lower(id, data, at) : data), hideNativeProps:1})};
  }
  // F5 calm base (Astra section 6, PR #56): calmIdle 1 whenever the locomotion layer is at rest (locomotionState 0,
  // seated postures included), 0 while walking or acting. Only scenes that opt in write it.
  if (typeof scene.mixer === 'object' && scene.mixer.calm) {
    const base = sceneAdapters;
    sceneAdapters = {...base, bind: (id, key, phoneme) => {
      const data = base.bind(id, key as never, phoneme);
      return {...data, calmIdle: data.locomotionState === 0 ? 1 : 0};
    }};
  }
  const {manifest, diagnostics} = plan(scene as PerformanceScene, {fps, hz, adapters:sceneAdapters, mode, mixer:mixerOptions(scene, reach), timing});
  if (!manifest) throw Error(diagnostics.filter(isError).map(format).join('\n') || 'Scene ' + scene.id + ' did not plan');
  if (dozlo.usesFront && manifest.route !== 'performance')
    throw Error('Dozlo front view needs the performance route (add performanceVersion and performances) in ' + scene.id);
  if (key) byOpts.set(key, manifest);
  return manifest;
}

/**
 * The engine's mixer options for a scene: false without the mixer, true for the plain mixer (byte for byte
 * as before), else the reach calibration, the probe-only flags and the world effects' positions (H15:
 * a look at {kind:'fx', id} follows evaluateWorldFx(item).x/y, the same function that draws the effect).
 */
export function mixerOptions(scene:EpisodeScene, reach?:ReachCalibration): boolean | MixerOptions {
  if (!scene.mixer) return false;
  const flags = scene.mixer === true ? {} : scene.mixer;
  const o:MixerOptions = {...(reach ? {reach} : {}), ...(flags.gazeLock ? {gazeLock:true} : {}), ...(flags.calm ? {calm:true} : {})};
  const fx = scene.worldFx ?? [];
  if (fx.length) o.fxAt = (id, ms) => {
    const item = fx.find(f => f.id === id);
    if (!item) return undefined;
    const st = evaluateWorldFx(item, ms / 1000);
    return {x:st.x, y:st.y};
  };
  return Object.keys(o).length ? o : true;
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

// Dozlo's view per keyframe: a swap happens at a key whose view differs from the previous one.
// Astra's rule: both lids closed on the last old and the first new drawing, open or worried only.
function dozloViews(scene:EpisodeScene, hz:number) {
  const keys = scene.characters.koala ?? [];
  const viewOf = (k:CharacterKeyframe):DozloView => k.viewAngle === 'front' ? 'front' : 'three_quarter';
  const crossings:number[] = [];
  keys.forEach((k, i) => {
    if (i && viewOf(k) !== viewOf(keys[i - 1])) {
      for (const e of [keys[i - 1].emotion ?? 'happy', k.emotion ?? 'happy'])
        if (e !== 'happy' && e !== 'worried')
          throw Error(`Dozlo turns at ${k.sec}s with emotion ${e}; use happy or worried (sleepy and laugh cannot blink)`);
      crossings.push(Math.round(k.sec * 1000));
    }
  });
  return {
    crossings, usesFront: keys.some(k => viewOf(k) === 'front'),
    holdMs: Math.max(Math.ceil(1000 / hz) + 1, 63),   // and at least Astra's 125 ms (3 frames at 24 fps)
    viewAt: (ms:number) => viewOf(keys.filter(k => Math.round(k.sec * 1000) <= ms).at(-1) ?? keys[0]),
  };
}
