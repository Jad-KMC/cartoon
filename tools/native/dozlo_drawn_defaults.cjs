// Run from the repository root with pngjs available on NODE_PATH.
const fs = require('node:fs');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');
const project = 'rive-projects/koala';
const dest = 'build/views/default';
fs.mkdirSync(dest, {recursive: true});
const helper = 'build/views/accepted-matte.cjs';
const rev = 'fb18c1afd1ba0edc2f3f03b07a747f8700f13a83';
fs.writeFileSync(helper, execFileSync('git', ['show', rev + ':remotion-studio/scripts/matte.cjs']));
const batch = fs.readFileSync(project + '/milo_qa.txt','utf8');
require(require('node:path').resolve(helper)).capture(project, dest, batch);
const hashes = fs.readFileSync('docs/production-qa/sha256.txt','utf8').trim().split('\n');
const checked = new Set();
for (const line of hashes) {
  const [hash,name] = line.split(/\s+/);
  if (!name.startsWith('milo')) continue;
  const png = fs.readFileSync(dest + '/' + name);
  if (crypto.createHash('sha256').update(png).digest('hex') !== hash) throw Error(name);
  checked.add(name);
}
if (checked.size !== 127) throw Error('Incomplete default regression');
console.log('127 accepted Dozlo PNGs match');
