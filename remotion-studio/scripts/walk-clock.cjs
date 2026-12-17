// Rive CLI 1.14.1 ticks the state machine for each mid-run data write.
// Drive the capture-only blend from explicit scene time, including seek pre-roll.
function clockBatch(batch) {
  let ms = 0, start = null, sent = null;
  const lines = [];
  let tail = [];
  for (const line of batch.split('\n')) {
    const advance = /^advance (\d+)ms$/.exec(line);
    if (advance) ms += Number(advance[1]);
    const state = /^data locomotionState=(\d+)$/.exec(line);
    if (state) {
      if (state[1] === '1') start ??= ms;
      else {
        // Land the final swing on the idle stance instead of snapping both
        // feet home when simultaneous acting writes exhaust the transition.
        if (start !== null && state[1] === '0' && ms-start >= 250) {
          const phase = Math.round((ms-start-125)*24/1000) % 16;
          for (const [index, time] of tail) {
            if (ms-time >= 125) continue;
            const t = 1-(ms-time)/125;
            lines[index] = 'data walkPhase=' + (17+2*phase+t*t*(3-2*t));
          }
        }
        tail = [];
        start = sent = null;
      }
    }
    if (start !== null && line.startsWith('screenshot ') && sent !== ms) {
      tail.push([lines.length, ms]);
      lines.push('data walkPhase=' + (((ms-start)*24 % 16000)/1000), 'advance 0ms');
      sent = ms;
    }
    lines.push(line);
  }
  return lines.join('\n');
}
module.exports = {clockBatch};
