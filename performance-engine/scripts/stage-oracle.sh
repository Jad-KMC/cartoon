#!/usr/bin/env bash
# Stage the accepted pipeline's own code as the legacy oracle for parity tests.
# Reads pipeline fb18c1a from git objects only; never touches a checkout.
set -euo pipefail
cd "$(dirname "$0")/.."
REPO="${REPO_ROOT:-$(git rev-parse --show-toplevel)}"
REV=fb18c1afd1ba0edc2f3f03b07a747f8700f13a83
git -C "$REPO" cat-file -e "$REV^{commit}" 2>/dev/null || { echo "Missing pipeline $REV. Run: git fetch origin production/pipeline"; exit 1; }
rm -rf .oracle
mkdir -p .oracle
git -C "$REPO" archive "$REV" remotion-studio/src/lib remotion-studio/src/types remotion-studio/src/episodes remotion-studio/scripts/capture.cjs | tar -x -C .oracle
O=.oracle/remotion-studio
# Same flags as the pipeline's build:rig.
npx tsc --strict --skipLibCheck --target es2022 --module commonjs --outDir "$O/.rig" "$O/src/lib/rig.ts"
# capture.cjs loads matte.cjs and pngjs at the top; only native runs use them. Stub both.
echo "module.exports={capture(){throw Error('oracle stub: no native capture')}};" > "$O/scripts/matte.cjs"
mkdir -p "$O/node_modules/pngjs"
echo "module.exports={PNG:{sync:{read(){throw Error('oracle stub')},write(){throw Error('oracle stub')}}}};" > "$O/node_modules/pngjs/index.js"
echo "$REV" > .oracle/REVISION
echo "oracle: pipeline $REV staged in .oracle"
