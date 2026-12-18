#!/usr/bin/env python3
"""Generate Episode 1 animatic scratch voices + lines.json from docs/episodes/ep01_screenplay.md.

Usage:
  python3 remotion-studio/scripts/animatic/make-voices.py [--engine auto|espeak|say]

Uses espeak-ng with exact eng-test voice settings (Dippa en-us+f4, Dozlo en-us+m3) when
available on PATH, otherwise falls back to macOS `say` (Samantha higher/quicker for Dippa,
Daniel lower/slower for Dozlo, Karen for Both). Records actual WAV durations, engine, and
voice in scripts/animatic/lines.json.
"""
import argparse
import json
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
STUDIO_ROOT = HERE.parent.parent
REPO_ROOT = STUDIO_ROOT.parent
SCREENPLAY = REPO_ROOT / "docs" / "episodes" / "ep01_screenplay.md"
OUT_AUDIO = STUDIO_ROOT / "public" / "audio" / "animatic"
OUT_JSON = HERE / "lines.json"
SR = 22050

SCENE_RE = re.compile(r"^##\s+(\d+)\s+·\s+(.+?)\s+\|\s+(\d+:\d+)[–-](\d+:\d+)")
BOLD_PREFIX_RE = re.compile(r"^\*\*(.+?)\*\*\s*(.*)$")
TIME_RE = re.compile(r"^(\d+:\d+)(?:[–-](\d+:\d+))?$")

ESPEAK_VOICES = {
    "duck": ("en-us+f4", ["-v", "en-us+f4", "-s", "165", "-p", "88"]),
    "koala": ("en-us+m3", ["-v", "en-us+m3", "-s", "115", "-p", "28"]),
    "both": ("en-us+f3", ["-v", "en-us+f3", "-s", "145", "-p", "60"]),
}

SAY_VOICES = {
    "duck": ("Samantha@215", ["-v", "Samantha", "-r", "215"]),
    "koala": ("Daniel@145", ["-v", "Daniel", "-r", "145"]),
    "both": ("Karen@175", ["-v", "Karen", "-r", "175"]),
}


def parse_mmss(s: str) -> float:
    m, sec = s.split(":")
    return float(int(m) * 60 + int(sec))


def speaker_key(raw: str) -> str | None:
    head = raw.split(",")[0].strip().upper()
    if head == "DIPPA":
        return "duck"
    if head == "DOZLO":
        return "koala"
    if head == "BOTH":
        return "both"
    return None


def parse_screenplay(path: Path):
    scenes = []
    lines = []
    cur_scene = None
    cur_cue = 0.0
    line_idx_in_scene = 0

    for raw_line in path.read_text(encoding="utf-8").splitlines():
        s = raw_line.strip()
        if not s:
            continue
        sm = SCENE_RE.match(s)
        if sm:
            sc_num = int(sm.group(1))
            sc_title = sm.group(2).strip()
            sc_start = parse_mmss(sm.group(3))
            sc_end = parse_mmss(sm.group(4))
            cur_scene = {
                "scene": sc_num,
                "title": sc_title,
                "startSec": sc_start,
                "endSec": sc_end,
            }
            scenes.append(cur_scene)
            cur_cue = sc_start
            line_idx_in_scene = 0
            continue

        if cur_scene is None:
            continue

        bm = BOLD_PREFIX_RE.match(s)
        if not bm:
            continue
        prefix = bm.group(1).strip()
        rest = bm.group(2).strip()

        parts = [p.strip() for p in prefix.split("·")]
        explicit_time = None
        spk = None
        for p in parts:
            tm = TIME_RE.match(p)
            if tm and explicit_time is None:
                explicit_time = parse_mmss(tm.group(1))
            else:
                sk = speaker_key(p)
                if sk is not None:
                    spk = sk

        if explicit_time is not None:
            cur_cue = explicit_time

        if spk is not None and rest:
            line_idx_in_scene += 1
            lid = f"s{cur_scene['scene']:02d}_{line_idx_in_scene:02d}_{spk}"
            lines.append(
                {
                    "id": lid,
                    "scene": cur_scene["scene"],
                    "speaker": spk,
                    "text": rest,
                    "explicitCue": explicit_time is not None,
                    "cueSec": round(cur_cue, 2),
                    "sceneEndSec": cur_scene["endSec"],
                }
            )
    return scenes, lines


def trim_wav_inplace(wav_path: Path, tail_sec: float = 0.12) -> float:
    """Trim trailing silence to tail_sec and return actual WAV duration in seconds."""
    with wave.open(str(wav_path), "rb") as w:
        nch = w.getnchannels()
        sw = w.getsampwidth()
        sr = w.getframerate()
        raw = w.readframes(w.getnframes())

    if sw != 2 or nch != 1:
        return len(raw) / max(1, sr * sw * nch)

    count = len(raw) // 2
    if count == 0:
        return 0.0
    samples = struct.unpack(f"<{count}h", raw)
    thresh = int(32767 * 0.012)
    last_nz = count - 1
    while last_nz > 0 and abs(samples[last_nz]) <= thresh:
        last_nz -= 1
    end_idx = min(count, last_nz + int(sr * tail_sec))
    trimmed = raw[: end_idx * 2]

    with wave.open(str(wav_path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(trimmed)

    return end_idx / sr


def synthesize_line(engine: str, speaker: str, text: str, out_wav: Path) -> tuple[str, float]:
    # Clean ellipsis/em-dash slightly for natural TTS cadence
    clean_text = text.replace("…", "... ").replace("—", ", ")
    if engine == "espeak":
        voice_label, args = ESPEAK_VOICES[speaker]
        subprocess.run(["espeak-ng", *args, "-w", str(out_wav), clean_text], check=True)
        dur = trim_wav_inplace(out_wav)
        return voice_label, dur
    elif engine == "say":
        voice_label, args = SAY_VOICES[speaker]
        with tempfile.TemporaryDirectory() as td:
            tmp_wav = Path(td) / "out.wav"
            subprocess.run(
                [
                    "say",
                    *args,
                    "-o",
                    str(tmp_wav),
                    "--file-format=WAVE",
                    f"--data-format=LEI16@{SR}",
                    clean_text,
                ],
                check=True,
            )
            shutil.copyfile(tmp_wav, out_wav)
        dur = trim_wav_inplace(out_wav)
        return voice_label, dur
    else:
        raise ValueError(f"Unknown engine: {engine}")


def choose_engine(requested: str) -> str:
    if requested == "espeak":
        if not shutil.which("espeak-ng"):
            sys.exit("ERROR: --engine espeak requested, but espeak-ng is not on PATH.")
        return "espeak"
    if requested == "say":
        if not shutil.which("say"):
            sys.exit("ERROR: --engine say requested, but macOS `say` is not on PATH.")
        return "say"
    # auto
    if shutil.which("espeak-ng"):
        return "espeak"
    if shutil.which("say"):
        return "say"
    sys.exit("ERROR: neither espeak-ng nor macOS `say` is available on PATH.")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", choices=["auto", "espeak", "say"], default="auto")
    args = ap.parse_args()

    engine = choose_engine(args.engine)
    OUT_AUDIO.mkdir(parents=True, exist_ok=True)

    # Remove stale wavs so re-runs are clean
    for old in OUT_AUDIO.glob("*.wav"):
        old.unlink()

    scenes, parsed = parse_screenplay(SCREENPLAY)
    results = []
    prev_end_by_scene: dict[int, float] = {}
    total_bytes = 0

    for item in parsed:
        wav_path = OUT_AUDIO / f"{item['id']}.wav"
        voice_label, dur = synthesize_line(engine, item["speaker"], item["text"], wav_path)
        if dur <= 0.05:
            sys.exit(f"ERROR: synthesized empty/silent WAV for {item['id']} ({dur:.3f}s) using engine={engine}")
        total_bytes += wav_path.stat().st_size

        sc = item["scene"]
        cue = item["cueSec"]
        # If multiple non-timestamped lines share a beat, space them using actual previous audio duration
        if not item["explicitCue"] and sc in prev_end_by_scene and cue < prev_end_by_scene[sc]:
            cue = min(item["sceneEndSec"] - 0.5, round(prev_end_by_scene[sc] + 0.3, 2))
        prev_end_by_scene[sc] = cue + dur

        results.append(
            {
                "id": item["id"],
                "scene": sc,
                "speaker": item["speaker"],
                "text": item["text"],
                "cueSec": round(cue, 2),
                "durationSec": round(dur, 2),
                "engine": engine,
                "voice": voice_label,
                "audioFile": f"audio/animatic/{item['id']}.wav",
            }
        )

    OUT_JSON.write_text(
        json.dumps(
            {
                "engine": engine,
                "sampleRate": SR,
                "sceneCount": len(scenes),
                "lineCount": len(results),
                "totalBytes": total_bytes,
                "lines": results,
            },
            indent=2,
            ensure_ascii=False,
        )
        + "\n",
        encoding="utf-8",
    )
    print(
        f"make-voices.py: generated {len(results)} WAVs ({total_bytes / (1024*1024):.2f} MB) "
        f"across {len(scenes)} scenes using engine={engine}."
    )


if __name__ == "__main__":
    main()
