#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
for tool in say rhubarb rive; do command -v "$tool" >/dev/null || { echo "Missing $tool" >&2; exit 1; }; done
mkdir -p out
npm run test:rig
say -v Alex -r 165 -o public/koala.wav --data-format=LEI16@22050 'Slow and see.'
say -v Samantha -r 180 -o public/duck.wav --data-format=LEI16@22050 'Ooh, a treasure!'
for id in koala duck; do
  bash scripts/generate_lipsync.sh "public/$id.wav" "out/$id.json"
done
node scripts/bench-cues.cjs
npm run typecheck
cp ../rive-projects/duck/assets/prop_blue_triangle.png public/assets/props/playroom_kitchen/bench.png
node scripts/capture.cjs src/bench.json
node scripts/bench-seeks.cjs
node scripts/bench-contacts.cjs
node_modules/.bin/remotion render src/bench.tsx Bench bench.mp4 --concurrency=3
