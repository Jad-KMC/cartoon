import type {CharacterId, DialogueLine, RhubarbCue} from '../types/episode';

const cues: Record<CharacterId, Record<RhubarbCue['value'], number>> = {
  koala: {X:0, A:0, B:3, C:1, D:1, E:2, F:2, G:3, H:3},
  duck:  {X:1, A:1, B:0, C:2, D:2, E:3, F:3, G:4, H:4},
};

export function getPhonemeAtTime(dialogue: DialogueLine[] | undefined, speaker: CharacterId, sec: number) {
  const activeLine = dialogue?.find(d => d.speaker === speaker && sec >= d.startSec && sec < d.endSec);
  const time = sec - (activeLine?.startSec ?? 0);
  const cue = activeLine?.rhubarb?.mouthCues.find(c => time + 1e-9 >= c.start && time + 1e-9 < c.end);
  const phoneme = cues[speaker][cue?.value ?? 'X'];
  if (!Number.isInteger(phoneme)) throw Error('Invalid cue on ' + activeLine?.id);
  return {activeLine: activeLine ?? null, phoneme};
}
