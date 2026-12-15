#!/usr/bin/env bash
# Run from a fetched cartoon clone. Never writes to a checkout or starts an episode.
#
# Pinned mode (default): the accepted revisions below, exactly as before.
#   scripts/production-qa.sh
# Candidate mode: any component replaced by a commit or a local directory, plus the
# performance engine package (default: this checkout's committed HEAD copy).
#   scripts/production-qa.sh --candidate [koala=SRC] [duck=SRC] [pipeline=SRC] [engine=SRC]
#   SRC = commit or branch (resolved to its full hash) | path to a local directory
#   Local directories are copied with uncommitted files and recorded by tree digest.
# Add --stage-only to stop after staging and printing what was loaded.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
repo=$PWD
PINNED_koala=0795ce1ad829ec120603ed6c20d71fb21eac468b
PINNED_duck=c214db2524b245544069ba2f28b8a00a31d4e6c1
PINNED_pipeline=fb18c1afd1ba0edc2f3f03b07a747f8700f13a83
# macOS supplies Bash 3.2. Use fixed validated names for indirect expansion.
DIR_koala=rive-projects/koala DIR_duck=rive-projects/duck DIR_pipeline=remotion-studio DIR_engine=performance-engine
MARK_koala=scene.rml MARK_duck=scene.rml MARK_pipeline=package.json MARK_engine=package.json
mode=pinned stage_only=0
overrides=0
for arg in "$@"; do
  case "$arg" in
    --candidate) mode=candidate ;;
    --stage-only) stage_only=1 ;;
    koala=*|duck=*|pipeline=*|engine=*) printf -v "SRC_${arg%%=*}" "%s" "${arg#*=}"; overrides=1 ;;
    *) echo "Unknown argument: $arg"; exit 2 ;;
  esac
done
if [[ $mode == pinned && overrides -gt 0 ]]; then echo "Component overrides need --candidate"; exit 2; fi
qa=$(mktemp -d "${TMPDIR:-/tmp}/wattle-qa.XXXXXXXX")
echo "QA evidence: $qa ($mode)"
exec > >(tee "$qa/run.log") 2>&1

digest() {  # tree digest of a directory: every file's path and content, uncommitted included
  (cd "$1" && find . -type f ! -path './node_modules/*' ! -path './dist/*' ! -path './.oracle/*' ! -path './.rig/*' -print0 \
    | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum | cut -d' ' -f1)
}
stage() {  # stage NAME SRC
  local name=$1 src=$2 dirKey=DIR_$1 markerKey=MARK_$1 hash
  local path=${!dirKey} marker=${!markerKey}
  if [[ -d $src ]]; then
    [[ -f $src/$marker ]] || { echo "Candidate $name: $src has no $marker"; exit 1; }
    local want; want=$(digest "$src")
    mkdir -p "$qa/$path"
    tar -C "$src" --exclude=./node_modules --exclude=./dist --exclude=./.oracle --exclude=./.rig -cf - . | tar -xf - -C "$qa/$path"
    local got; got=$(digest "$qa/$path")
    [[ $want == "$got" ]] || { echo "Candidate $name: staged copy differs from $src"; exit 1; }
    echo "$name dir $(cd "$src" && pwd) tree:$want" >> "$qa/revisions.txt"
  else
    hash=$(git rev-parse --verify --quiet "$src^{commit}") || { echo "Candidate $name: $src is not a commit here. Fetch it first."; exit 1; }
    git cat-file -e "$hash:$path" 2>/dev/null || { echo "Candidate $name: $hash has no $path"; exit 1; }
    git archive "$hash" "$path" | tar -xf - -C "$qa"
    [[ -f $qa/$path/$marker ]] || { echo "Candidate $name: $hash:$path has no $marker"; exit 1; }
    echo "$name commit $hash" >> "$qa/revisions.txt"
  fi
}
if [[ $mode == pinned ]]; then
  for name in koala duck pipeline; do
    p=PINNED_$name
    git cat-file -e "${!p}^{commit}" || { echo "Fetch production branches from origin first"; exit 1; }
    stage "$name" "${!p}"
  done
else
  for name in koala duck pipeline; do p=PINNED_$name; key=SRC_$name; stage "$name" "${!key:-${!p}}"; done
  stage engine "${SRC_engine:-HEAD}"
  mkdir -p "$qa/tools" && git show HEAD:tools/rig_inventory.py > "$qa/tools/rig_inventory.py"
  for name in koala duck pipeline; do
    p=PINNED_$name
    key=SRC_$name
    [[ -n ${!key:-} ]] || echo "$name: candidate not given, using pinned ${!p}"
  done
fi
echo "Loaded versions:"; column -t "$qa/revisions.txt" 2>/dev/null || cat "$qa/revisions.txt"
echo "node $(node --version 2>/dev/null || echo missing) · python $(python3 --version 2>&1 | cut -d' ' -f2)"
if ((stage_only)); then echo "Stage only: stopping before Rive and capture."; exit 0; fi
if [[ $mode == candidate ]]; then
  (cd "$qa/performance-engine" && npm ci --no-audit --no-fund && REPO_ROOT=$repo npm test)
fi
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
