// Curve preview: plots what the mixer actually outputs per actor and channel, with event spans,
// owners and blink marks. Diagnostics only; personality is judged from native motion.
// Usage: node dist/scripts/curves.js <out.html> [fixture ...]

import * as fs from 'node:fs';
import * as path from 'node:path';
import {validate} from '../src/schema';
import {mix} from '../src/mixer';
import {DISPLAY_NAME, PerformanceScene} from '../src/types';

const ROOT = path.resolve(__dirname, '..', '..');
const COLORS: Record<string, string> = {
  gazeX: '#1f6feb', gazeY: '#79a8f5', headTurn: '#d1242f', headPitch: '#f08a8f', headTilt: '#9a6700',
  bodyLean: '#1a7f37', breath: '#8c959f', lidL: '#6e40c9', browL: '#bf3989', browR: '#e59cc6', mouthCurve: '#e16f24',
};
const SHOW = Object.keys(COLORS);

function sameLook(): PerformanceScene {
  return {
    id: 'same_look', title: 'The same look, intensity 0.9: Dozlo (left) and Dippa (right) look at each other',
    durationSec: 6,
    characters: {koala: [{sec: 0, x: 400, y: 640, locomotion: 'idle_stand'}], duck: [{sec: 0, x: 900, y: 650, locomotion: 'idle_stand'}]},
    performanceVersion: 1, seed: 7,
    performances: [
      {id: 'dozlo.look', actor: 'koala', start: {atMs: 1000}, durationMs: 3000, action: 'look_at', intensity: 0.9, emotion: 'curious', target: {kind: 'actor', id: 'duck', anchor: 'eyes'}},
      {id: 'dippa.look', actor: 'duck', start: {atMs: 1000}, durationMs: 3000, action: 'look_at', intensity: 0.9, emotion: 'curious', target: {kind: 'actor', id: 'koala', anchor: 'eyes'}},
    ],
  };
}

function chart(scene: PerformanceScene) {
  const v = validate(scene, {mode: 'plan'});
  if (!v.resolved) throw Error(JSON.stringify(v.diagnostics, null, 1));
  const m = mix(scene, v.resolved, {mode: 'plan'});
  const dur = v.resolved.durationMs, W = 1100, H = 220, pad = 40;
  const x = (ms: number) => pad + (W - 2 * pad) * ms / dur;
  const y = (val: number) => H / 2 - (H / 2 - 14) * val;
  let html = `<h2>${scene.title ?? scene.id}</h2>`;
  for (const [actor, c] of Object.entries(m.actors)) {
    const events = v.resolved.events.filter(e => e.actor === actor);
    let svg = `<svg width="${W}" height="${H + 30}" style="background:#fff;border:1px solid #ddd">`;
    for (const e of events) svg += `<rect x="${x(e.startMs)}" y="0" width="${x(e.endMs) - x(e.startMs)}" height="${H}" fill="#f6f8fa"/><text x="${x(e.startMs) + 3}" y="${H + 12}" font-size="10">${e.id} (${e.action})</text>`;
    for (let s = 0; s <= dur; s += 1000) svg += `<line x1="${x(s)}" x2="${x(s)}" y1="0" y2="${H}" stroke="#eee"/><text x="${x(s)}" y="${H + 26}" font-size="9">${s / 1000}s</text>`;
    svg += `<line x1="${pad}" x2="${W - pad}" y1="${y(0)}" y2="${y(0)}" stroke="#ccc"/>`;
    for (const ch of SHOW.filter(k => c!.channels.includes(k as never))) {
      const pts: string[] = [];
      for (let ms = 0; ms < dur; ms += 10) pts.push(`${x(ms).toFixed(1)},${y(c!.valueAt(ms)[ch]).toFixed(1)}`);
      svg += `<polyline fill="none" stroke="${COLORS[ch]}" stroke-width="1.4" points="${pts.join(' ')}"/>`;
    }
    svg += '</svg>';
    html += `<h3>${DISPLAY_NAME[actor as 'koala']}</h3>${svg}`;
  }
  return html;
}

const [out, ...names] = process.argv.slice(2);
const scenes = [sameLook(), ...(names.length ? names : ['interruption', 'drawing']).map(n =>
  JSON.parse(fs.readFileSync(path.join(ROOT, 'fixtures', 'scenes', n + '.json'), 'utf8')) as PerformanceScene)];
const legend = SHOW.map(k => `<span style="color:${COLORS[k]};margin-right:12px">■ ${k}</span>`).join('');
fs.writeFileSync(out ?? 'curves.html', `<!doctype html><meta charset="utf-8"><title>Performance engine · mixer curves</title>
<body style="font:13px system-ui;margin:20px;color:#222"><h1>Mixer curves (plan mode, diagnostics only)</h1>
<p>Values are screen space, −1..1 (lids and breath 0..1). Grey bands are performances. ${legend}</p>${scenes.map(chart).join('')}</body>`);
console.log('wrote', out);
