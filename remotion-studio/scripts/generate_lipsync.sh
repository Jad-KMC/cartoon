#!/usr/bin/env bash
# Usage: bash scripts/generate_lipsync.sh public/audio/ep01_line01.wav src/episodes/lipsync/ep01_line01.json
# Converts any WAV/OGG voiceover clip into exact Rhubarb Lip Sync phoneme JSON (A..H, X) for RivePuppet.tsx.
set -euo pipefail

INPUT_AUDIO="${1:-}"
OUTPUT_JSON="${2:-}"

if [[ -z "$INPUT_AUDIO" || -z "$OUTPUT_JSON" ]]; then
  echo "Usage: $0 <input.wav> <output.json>"
  exit 1
fi

if ! command -v rhubarb >/dev/null 2>&1; then
  echo "Rhubarb Lip Sync CLI not found on PATH."
  echo "Install free binary from: https://github.com/DanielSWolf/rhubarb-lip-sync/releases"
  exit 1
fi

mkdir -p "$(dirname "$OUTPUT_JSON")"
rhubarb -f json -o "$OUTPUT_JSON" "$INPUT_AUDIO"
echo "Generated deterministic phoneme cues -> $OUTPUT_JSON"
