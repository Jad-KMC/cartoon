#!/usr/bin/env bash
# Free placeholder TTS generator using edge-tts + ffmpeg + rhubarb lip-sync.
# Usage: bash scripts/generate_tts.sh <speaker: koala|duck> "<text>" <output_prefix>
# Example: bash scripts/generate_tts.sh koala "Look on the trail!" ep01_line01
set -euo pipefail

SPEAKER="${1:-}"
TEXT="${2:-}"
OUT_PREFIX="${3:-}"

if [[ -z "$SPEAKER" || -z "$TEXT" || -z "$OUT_PREFIX" ]]; then
  echo "Usage: $0 <koala|duck> \"<text>\" <output_prefix>"
  exit 1
fi

case "$SPEAKER" in
  koala|milo)
    VOICE="en-AU-WilliamMultilingualNeural"
    RATE="-10%"
    PITCH="-4Hz"
    ;;
  duck|pip)
    VOICE="en-US-AnaNeural"
    RATE="+5%"
    PITCH="+6Hz"
    ;;
  *)
    echo "Unknown speaker '$SPEAKER' (expected koala/milo or duck/pip)"
    exit 1
    ;;
esac

mkdir -p public/audio src/episodes/lipsync
TMP_MP3="/tmp/${OUT_PREFIX}.mp3"
OUT_WAV="public/audio/${OUT_PREFIX}.wav"
OUT_JSON="src/episodes/lipsync/${OUT_PREFIX}.json"

edge-tts --voice "$VOICE" --rate="$RATE" --pitch="$PITCH" --text "$TEXT" --write-media "$TMP_MP3"
ffmpeg -y -loglevel error -i "$TMP_MP3" -ac 1 -ar 44100 -sample_fmt s16 "$OUT_WAV"
rm -f "$TMP_MP3"

bash scripts/generate_lipsync.sh "$OUT_WAV" "$OUT_JSON"
echo "Generated WAV ($OUT_WAV) and Rhubarb cues ($OUT_JSON)"
