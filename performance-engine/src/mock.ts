// MOCK native results for tests and Mac integration fixtures. Not native evidence:
// every record is marked mock: true and validateResults rejects it unless allowMock.
// Ownership follows the manifest's handoffs; visibility follows ownership; sockets
// are a fixed rig-local grip with a small drift so lookups can be told apart.

import {FrameManifest} from './manifest';
import {transferOwner, NativeResults, RESULTS_VERSION, SampleResult, passInputDigest} from './results';
import {ActorId} from './types';

export const MOCK_CALIBRATION = {revision: 'MOCK-not-a-rig-revision', method: 'mock'};

/** Who owns each prop at a time, from the scene's initial owners and the handoffs. */
export function ownerAt(m: FrameManifest, initial: Record<string, ActorId | null>, prop: string, ms: number): ActorId | null {
  let owner = initial[prop] ?? null;
  for (const h of m.handoffs) if (h.prop === prop && (h.support || ms >= h.transferMs)) {
    const current = transferOwner(h, ms);
    owner = current === 'world' ? null : current;
  }
  return owner;
}

export function mockResults(m: FrameManifest, initial: Record<string, ActorId | null>): NativeResults[] {
  const out: NativeResults[] = [];
  const props = Object.keys(initial);
  for (const pass of m.passes) {
    const t = m.actors[pass.actor]!;
    const samples: Record<string, SampleResult> = {};
    for (const s of t.samples) if (s.pass === pass.id) {
      const ownership = Object.fromEntries(props.map(p => [p, ownerAt(m, initial, p, s.ms) === pass.actor]));
      const drift = s.ms / 1000;
      samples[s.id] = {file: s.file, ownership, visible: {...ownership},
        sockets: {gripR: {x: 470 + drift, y: 400, rotation: 0.1}, gripL: {x: 250 - drift, y: 400, rotation: Math.PI - 0.1}}};
    }
    const donors = pass.dependsOn.map(id => out.find(r => r.pass === id)!);
    out.push({resultsVersion: RESULTS_VERSION, planId: m.planId, scene: m.scene, actor: pass.actor, pass: pass.id,
      inputDigest: passInputDigest(m, pass, donors), calibration: MOCK_CALIBRATION, mock: true, samples});
  }
  return out;
}
