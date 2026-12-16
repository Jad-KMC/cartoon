import type {DialogueLine, RhubarbCue} from '../types/episode';

// Production port of tools/speech/curve.py, speech-curve-2 with hold_rest.
// Golden tests compare both complete tracks to the reviewed native mappings.
type Cue = RhubarbCue['value'];
const fraction = {X:0, A:0, B:.22, C:.72, D:1, E:.55, F:.35, G:.12, H:.45};
const closed = (c:Cue) => c === 'A' || c === 'X';
const rest = 7;

// The rig retains 0..6 for old captures. Each additional state selects one
// full drawing in the wide, half-round or round row of BeakSolo.
function pose(jaw:number, round:number) {
  const offset = round <= .25 ? rest : round <= .75 ? 44 : 68;
  return offset + Math.min(offset === rest ? 36 : 23, Math.round(jaw));
}

function target(c:RhubarbCue) {
  const duration = c.end - c.start;
  const weight = 'CDEFH'.includes(c.value) ? Math.min(1, .6 + 4 * duration) : 1;
  return {jaw:36 * fraction[c.value] * weight, round:c.value === 'F' ? 1 : c.value === 'E' ? .5 : 0};
}

export function dippaSpeech(dialogue:DialogueLine[] = []) {
  const lines = dialogue.filter(l => l.speaker === 'duck').sort((a,b) => a.startSec - b.startSec);
  const cues:RhubarbCue[] = [];
  let end = 0;
  for (const line of lines) {
    if (line.startSec < end || !(line.endSec > line.startSec) || !line.rhubarb?.mouthCues.length)
      throw Error('Invalid or overlapping Dippa dialogue ' + line.id);
    end = line.endSec;
    for (const c of line.rhubarb.mouthCues) {
      const start = line.startSec + c.start;
      const stop = Math.min(end, line.startSec + c.end);
      const prev = cues.at(-1);
      const last = prev?.end ?? 0;
      if (!Object.hasOwn(fraction,c.value) || c.start < 0 || start < last - 1e-9 || !(stop > start))
        throw Error('Invalid Dippa cue in ' + line.id);
      if (start > last + 1e-9) cues.push({start:last, end:start, value:'X'});
      cues.push({start, end:stop, value:c.value});
    }
  }

  // Coalesce identical targets after short-vowel attenuation. Preserve
  // every A boundary so even a brief consonant has its own closure.
  const segments:(RhubarbCue & ReturnType<typeof target>)[] = [];
  for (const cue of cues) {
    const c = {...cue,...target(cue)};
    const prev = segments.at(-1);
    if (prev && c.value !== 'A' && prev.value !== 'A' &&
        Math.abs(prev.jaw-c.jaw) < 1e-9 && prev.round === c.round) {
      prev.end = c.end;
    } else {
      segments.push(c);
    }
  }
  const anchors = segments.map((c,i) => {
    const prev = segments[i-1], next = segments[i+1];
    // Opening takes 50 ms before and 20 ms after a boundary. Closing
    // takes 30 and 45 ms. Keep both sides of a closure inside speech.
    let head = !prev || closed(prev.value) ? .04 : c.jaw > prev.jaw ? .02 : .045;
    let tail = !next || closed(next.value) ? .04 : next.jaw > c.jaw ? .05 : .03;
    if (closed(c.value)) head = tail = 0;
    const k = head + tail ? Math.min(1, .9 * (c.end-c.start) / (head+tail)) : 1;
    return {...c, from:c.start + k*head, to:c.end - k*tail};
  });
  const zero = {jaw:0, round:0};
  return (sec:number) => {
    const i = anchors.findIndex(a => sec < a.end);
    if (i < 0) return rest;
    const current = anchors[i];
    if (closed(current.value)) return rest;
    if (sec >= current.from && sec <= current.to) return pose(current.jaw,current.round);
    const a = sec < current.from ? anchors[i-1] : current;
    const b = sec < current.from ? current : anchors[i+1];
    const from = a?.to ?? current.start, to = b?.from ?? current.end;
    const u = (sec - from) / (to - from);
    const k = u*u*(3-2*u);
    const left = a ?? zero, right = b ?? zero;
    return pose(left.jaw + k*(right.jaw-left.jaw), left.round + k*(right.round-left.round));
  };
}
