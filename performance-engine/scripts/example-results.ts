// Writes the MOCK example results used for Mac integration: fixtures/results/handoff/.
// manifest.json is the frozen plan; results/<actor>.<n>.json is one record per pass.
import * as fs from 'node:fs';
import * as path from 'node:path';
import {plan} from '../src/manifest';
import {mockResults} from '../src/mock';
import {resultsFile} from '../src/results';
import {adapters, fixture, ROOT} from '../test/helpers';

const {manifest, diagnostics} = plan(fixture('handoff'), {fps: 30, hz: 12, adapters: adapters(), mode: 'plan'});
if (!manifest) throw Error(JSON.stringify(diagnostics));
const dir = path.join(ROOT, 'fixtures', 'results', 'handoff');
fs.rmSync(dir, {recursive: true, force: true});
fs.mkdirSync(path.join(dir, 'results'), {recursive: true});
fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
for (const r of mockResults(manifest, {leaf: 'duck'}))
  fs.writeFileSync(path.join(dir, resultsFile(r.pass)), JSON.stringify(r, null, 1) + '\n');
console.log('wrote', path.relative(ROOT, dir));
