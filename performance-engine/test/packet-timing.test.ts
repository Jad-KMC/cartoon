// Packet capture timing (Astra section 7, docs/native/capture-timing/PROPOSAL.md): Rive CLI 1.14.1
// advances one 60 Hz tick per `data` write, so the packet stream must spend exactly one tick per
// sample with changes and keep native time equal to scene time.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {NATIVE_TICK_HZ, checkManifest, plan, serialize, serializePackets} from '../src/manifest';
import {adapters, fixture} from './helpers';

/** Replays a stream the way the CLI clocks it: advance N = N ticks, each data line = 1 tick. */
function clock(commands: string) {
  let tick = 0;
  const shots: Record<string, number> = {}, packets: Array<Array<[string, number]>> = [];
  for (const line of commands.trim().split('\n')) {
    let m: RegExpExecArray | null;
    if ((m = /^advance (\d+)$/.exec(line))) tick += Number(m[1]);
    else if (line === 'advance 0ms') continue;
    else if ((m = /^data capturePacket=(.+)$/.exec(line))) { tick++; packets.push(JSON.parse(m[1])); }
    else if ((m = /^screenshot (.+)$/.exec(line))) shots[m[1]] = tick;
    else assert.fail('Unexpected command ' + line);
  }
  return {tick, shots, packets};
}

test('Astra\'s 30 fps example: one tick + packet when values change, two ticks when nothing does', () => {
  const data = {nearPupilX: 2, farPupilX: 1.6, nearPupilY: 3, farPupilY: 2.4, reachRX: 452, reachRY: 506, bodyLean: 0.1};
  const zero = Object.fromEntries(Object.keys(data).map(k => [k, 0]));
  const out = serializePackets([{ms: 0, data: zero}, {ms: 33, data, file: '033.png'}, {ms: 67, data, file: '067.png'}]);
  assert.deepEqual(out.seed, zero);
  assert.equal(out.commands, [
    'advance 0ms', 'screenshot 0.png',
    'advance 1',
    'data capturePacket=[["nearPupilX",2],["farPupilX",1.6],["nearPupilY",3],["farPupilY",2.4],["reachRX",452],["reachRY",506],["bodyLean",0.1]]',
    'advance 0ms', 'screenshot 033.png',
    'advance 2', 'advance 0ms', 'screenshot 067.png',
  ].join('\n') + '\n');
  assert.equal(out.maxLagTicks, 0);
});

test('Native clock equals scene time on every screenshot, however many controls change', () => {
  const samples = Array.from({length: 300}, (_, f) => {
    const ms = Math.round(f * 1000 / 30);
    // Seven continuously moving controls plus a cue every second: the stroke-sway case.
    const data: Record<string, number> = {calmIdle: 1, cue: Math.floor(f / 30)};
    for (let i = 0; i < 7; i++) data['c' + i] = Math.sin(f / 7 + i);
    return {ms, data};
  });
  const out = serializePackets(samples);
  const {shots, packets} = clock(out.commands);
  for (const {ms} of samples) assert.equal(shots[ms + '.png'], Math.round(ms * NATIVE_TICK_HZ / 1000), 'at ' + ms + ' ms');
  assert.equal(packets.length, 299);
  // The legacy stream spends 7-8 extra ticks per frame on the same samples: about 4.5x speed.
  const legacy = serialize(samples).split('\n').filter(l => l.startsWith('data ')).length;
  assert.ok(legacy >= 299 * 7, String(legacy));
});

test('Discrete changes, resets and repeated values all travel in the one packet of their sample', () => {
  const out = serializePackets([
    {ms: 0, data: {a: 0, b: 1}},
    {ms: 500, data: {a: 1, b: 1}},
    {ms: 1000, data: {a: 0, b: 2}},
  ]);
  const {packets} = clock(out.commands);
  assert.deepEqual(packets, [[['a', 1]], [['a', 0], ['b', 2]]]);
});

test('Screenshots outside the pass segment are dropped but every tick and packet is kept', () => {
  const samples = [0, 250, 500, 750].map((ms, i) => ({ms, data: {x: i}}));
  const full = clock(serializePackets(samples).commands);
  const seg = clock(serializePackets(samples, ms => ms >= 500).commands);
  assert.deepEqual(Object.keys(seg.shots), ['500.png', '750.png']);
  assert.equal(seg.tick, full.tick);
  assert.deepEqual(seg.packets, full.packets);
});

test('Two boundaries inside one tick land one tick late; a third is rejected', () => {
  const ok = serializePackets([{ms: 0, data: {a: 0}}, {ms: 100, data: {a: 1}}, {ms: 101, data: {a: 2}}, {ms: 200, data: {a: 3}}]);
  assert.equal(ok.maxLagTicks, 1);
  assert.equal(clock(ok.commands).shots['200.png'], 12, 'recovers on the next interval');
  assert.throws(() => serializePackets([{ms: 0, data: {a: 0}}, {ms: 100, data: {a: 1}}, {ms: 101, data: {a: 2}}, {ms: 102, data: {a: 3}}]),
    /2 native ticks late/);
});

test('Packet timing rejects a missing 0 ms seed and non-finite values', () => {
  assert.throws(() => serializePackets([{ms: 33, data: {a: 0}}]), /sample at 0 ms/);
  assert.throws(() => serializePackets([{ms: 0, data: {a: 0}}, {ms: 33, data: {a: NaN}}]), /finite/);
});

test('plan({timing: "packet"}) seeds each track, records the timing, and leaves the default route untouched', () => {
  const scene = fixture('handoff');
  const base = {fps: 30, hz: 12, adapters: adapters(), mode: 'plan' as const};
  const legacy = plan(scene, base).manifest!;
  const packet = plan(scene, {...base, timing: 'packet'}).manifest!;
  assert.equal(legacy.timing, undefined);
  for (const t of Object.values(legacy.actors)) assert.equal(t!.packetSeed, undefined);
  assert.deepEqual(checkManifest(packet), []);
  assert.equal(packet.timing?.mode, 'packet');
  assert.notEqual(packet.planId, legacy.planId);
  for (const [actor, t] of Object.entries(packet.actors)) {
    assert.deepEqual(t!.packetSeed, t!.samples[0].data, actor);
    for (const p of packet.passes.filter(x => x.actor === actor)) {
      const {shots} = clock(t!.commands[p.id]);
      for (const s of t!.samples.filter(x => x.pass === p.id))
        assert.ok(Math.abs(shots[s.file] - s.ms * NATIVE_TICK_HZ / 1000) <= 1 + 0.5, `${actor} ${s.id}`);
    }
  }
});

test('E9: Dozlo earR/earL are wired 1:1 (probe mode), each ear on its own, and refused in production until verified', () => {
  const scene = {
    id: 'ears', durationSec: 2,
    characters: {koala: [{sec: 0, x: 500, y: 640, locomotion: 'idle_stand'}]},
    performanceVersion: 1, seed: 1,
    performances: [{id: 'perk', actor: 'koala', start: {atMs: 500}, durationMs: 600, action: 'gesture', overrides: [{channel: 'earR', value: 1}]}],
  } as never;
  const {manifest, diagnostics} = plan(scene, {fps: 30, hz: 12, adapters: adapters(), mode: 'probe', timing: 'packet'});
  assert.deepEqual(diagnostics, []);
  const at = (ms: number) => manifest!.actors.koala!.samples.filter(s => s.ms <= ms).at(-1)!.data;
  assert.equal(at(600).earR, 1);
  assert.equal(at(600).earL, undefined);
  assert.equal(at(1200).earR, 0);
  const prod = plan(scene, {fps: 30, hz: 12, adapters: adapters(), mode: 'production'});
  assert.ok(prod.diagnostics.some(d => d.code === 'E_UNSUPPORTED' && d.field === 'earR'));
});
