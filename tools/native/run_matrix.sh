#!/usr/bin/env bash
# From the repo root on Apple Silicon, with the native probe prerequisites installed.
set -euo pipefail
mkdir -p docs/native/matrix
(cd remotion-studio && npm run build:rig && npm run typecheck)
python3 tools/native/grip_check.py
python3 tools/native/matrix.py
python3 tools/native/reach_check.py
cd remotion-studio
node scripts/matrix-capture.cjs
node_modules/.bin/tsc --resolveJsonModule --esModuleInterop --strict --skipLibCheck --target es2022 --module commonjs --outDir .rig src/lib/transfer-frame.ts
node scripts/matrix-check.cjs
browser=()
if [[ -n "${BROWSER_PATH:-}" ]]; then browser+=("--browser-executable=$BROWSER_PATH"); fi
node_modules/.bin/remotion render src/matrix.tsx Matrix ../docs/native/matrix/transfers.mp4 --concurrency=4 --crf=16 ${browser[@]+"${browser[@]}"}
node scripts/matrix-sheet.cjs
