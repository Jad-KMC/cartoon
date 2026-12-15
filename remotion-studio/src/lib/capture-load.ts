import {checkManifest, resultsFile, sceneDigest, validateResults} from '@wattle/performance-engine';
import type {FrameManifest, NativeResults, PerformanceScene, ValidatedResults} from '@wattle/performance-engine';
import type {EpisodeScene} from '../types/episode';

export interface LoadedCapture {manifest: FrameManifest; results: ValidatedResults}

/**
 * Load a scene's captured manifest and per-pass native results, and refuse anything that
 * does not belong to this exact scene: a stale scene digest, a broken manifest, or results
 * that fail validation (mocks included). `read` fetches a JSON file under public/.
 * Browser-safe: no Node modules, so Remotion can bundle it.
 */
export async function loadCapture(scene: EpisodeScene, fps: number, hz: number, read: (file: string) => Promise<unknown>): Promise<LoadedCapture> {
  const dir = 'captures/' + scene.id + '/';
  const manifest = await read(dir + 'manifest.json') as FrameManifest;
  const expected = sceneDigest(scene as PerformanceScene, fps, hz);
  if (manifest.sceneDigest !== expected)
    throw Error(`Stale capture for ${scene.id}: the scene, fps or capture rate changed since capture. Re-run capture.`);
  const problems = checkManifest(manifest);
  if (problems.length) throw Error(`Invalid manifest for ${scene.id}: ${problems.join('; ')}`);
  const records = await Promise.all(manifest.passes.map(p => read(dir + resultsFile(p.id)))) as NativeResults[];
  const {results, errors} = validateResults(manifest, records);
  if (!results) throw Error(`Invalid native results for ${scene.id}:\n${errors.join('\n')}`);
  return {manifest, results};
}
