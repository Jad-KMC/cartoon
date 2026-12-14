#!/usr/bin/env bash
# Run from a fetched cartoon clone. Never writes to a checkout or starts an episode.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
qa=$(mktemp -d "${TMPDIR:-/tmp}/wattle-qa.XXXXXXXX")
echo "QA evidence: $qa"
exec > >(tee "$qa/run.log") 2>&1
stage() {
  git cat-file -e "$1^{commit}" || { echo "Fetch production branches from origin first"; exit 1; }
  echo "$1 $2" >> "$qa/revisions.txt"
  git archive "$1" "$2" | tar -xf - -C "$qa"
}
stage 47ae7a9fb04d9315667c48a348a25017b60be2b5 rive-projects/koala
stage 1979fd801b34a42b71f40c02245de1f414b6b5d7 rive-projects/duck
stage 589d4f2c1787df968dfff3746e75bb7baefce310 remotion-studio
cd "$qa"
rive --version
for rig in koala duck; do
  rive "rive-projects/$rig" --verify
  rive inspect "rive-projects/$rig" --summary > "$rig-inspect.json"
  node -e 'const p=require("./"+process.argv[1]).problems; if (!Array.isArray(p) || p.length) throw Error(JSON.stringify(p))' "$rig-inspect.json"
done
python3 rive-projects/koala/check_milo.py
python3 rive-projects/duck/check_pip.py
(
  cd remotion-studio
  npm ci --no-audit --no-fund
  npm run test:rig
  npm run typecheck
)
failed=0
python3 rive-projects/koala/check_milo.py --render || failed=1
python3 rive-projects/duck/check_pip.py --render || failed=1
if ((failed)); then echo 'Capture failed. No visual sign-off.'; exit 1; fi
node <<'JS'
const fs = require('node:fs');
const {validateFrame} = require('./remotion-studio/scripts/capture.cjs');
const html = ['<!doctype html><meta charset="utf-8"><title>Wattle Creek QA</title>',
  '<style>body{font:16px system-ui;background:#eee}figure{display:inline-block;margin:6px}img{width:320px;background:#b5c9cb}</style>',
  '<h1>Wattle Creek • diagnostic frames</h1><p>Open a frame to inspect it at full size. Record visual findings separately.</p>'];
for(const [dir,name,count] of [['koala','milo',127],['duck','pip',197]]) {
  const base='rive-projects/'+dir+'/';
  const folders=fs.readdirSync(base).filter(f=>f.startsWith(name+'-qa-'));
  if(folders.length!==1) throw Error('Expected fresh capture folder for '+name);
  const folder=base+folders[0]+'/';
  // Replay exactly the diagnostic command stream over both mattes.
  const batch=fs.readFileSync(folder+'commands.txt','utf8')
    .replace(/^screenshot .*\//gm,'screenshot ');
  require('./remotion-studio/scripts/matte.cjs').capture(base,folder,batch);
  const files=fs.readdirSync(folder).filter(f=>f.endsWith('.png')).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
  if(files.length!==count) throw Error('Incomplete captures for '+name);
  html.push('<h2>'+name+' • '+count+'</h2>');
  for (const f of files) {
    const path=folder+f;
    validateFrame(path);
    html.push('<figure><a href="'+path+'"><img loading="lazy" src="'+path+'"></a><figcaption>'+f+'</figcaption></figure>');
  }
}
fs.writeFileSync('review.html',html.join('\n'));
JS
echo "Inspect $qa/review.html. Manual review and playback are still required."
