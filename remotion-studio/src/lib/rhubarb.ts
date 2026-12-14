import { DialogueLine, RhubarbCue } from '../types/episode';

/**
 * Maps standard Rhubarb Lip Sync mouth cues (A..H, X) to our 8-slot Rive `mouth_phoneme` input:
 * 0 = rest / closed smile
 * 1 = M / closed pressed (Rhubarb A)
 * 2 = small open / quack (Rhubarb B, G)
 * 3 = wide open Ah (Rhubarb C, D)
 * 4 = round Oh (Rhubarb E, F)
 * 5 = wide Ee grin (Rhubarb H)
 * 6 = gentle worried (emotion override)
 * 7 = blowing pinwheel (special action)
 */
const RHUBARB_MAP: Record<RhubarbCue['value'], number> = {
  X: 0,
  A: 1,
  B: 2,
  G: 2,
  C: 3,
  D: 3,
  E: 4,
  F: 4,
  H: 5,
};

const FALLBACK_TALK_SEQ = [3, 4, 2, 1, 3, 5, 3, 2, 4, 0];

/**
 * Returns the exact numeric Rive `mouth_phoneme` input (0..7) for a speaker at `sceneSec`.
 * Uses real Rhubarb cues if attached, or a deterministic rhythmic cadence during script prototyping.
 */
export function getPhonemeAtTime(
  dialogue: DialogueLine[] | undefined,
  speaker: 'koala' | 'duck',
  sceneSec: number
): { phoneme: number; activeLine: DialogueLine | null } {
  if (!dialogue) return { phoneme: 0, activeLine: null };

  const activeLine =
    dialogue.find((d) => sceneSec >= d.startSec && sceneSec <= d.endSec) ?? null;

  if (!activeLine || activeLine.speaker !== speaker) {
    return { phoneme: 0, activeLine };
  }

  const localSec = sceneSec - activeLine.startSec;
  if (activeLine.rhubarb?.mouthCues?.length) {
    const cue = activeLine.rhubarb.mouthCues.find(
      (c) => localSec >= c.start && localSec < c.end
    );
    return { phoneme: cue ? RHUBARB_MAP[cue.value] : 0, activeLine };
  }

  // Deterministic placeholder cadence before real VO + Rhubarb JSON is recorded
  const idx = Math.floor(localSec * 7.5) % FALLBACK_TALK_SEQ.length;
  return { phoneme: FALLBACK_TALK_SEQ[idx], activeLine };
}
