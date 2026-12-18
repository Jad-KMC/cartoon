"""Encode the native frames and build one labelled held-frame contact sheet."""
import json
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

out = Path(__file__).resolve().parent
scratch, ffmpeg = Path(sys.argv[1]), sys.argv[2]
presets = json.loads((out / "presets.json").read_text())
sheet = Image.new("RGB", (4 * 400, 3 * 434), "#e9e5dc")
draw = ImageDraw.Draw(sheet)
font = ImageFont.load_default(size=17)
ordered = [p for face in ("surprise", "think", "sad") for p in presets if p["face"] == face]
for i, p in enumerate(ordered):
    clip = "-".join(p[k] for k in ("character", "face", "candidate"))
    folder = scratch / clip
    flip = ["-vf", "hflip"] if p.get("mirror") else []
    subprocess.run([ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-framerate", "15",
                    "-i", str(folder / "frame_%03d.png"), *flip, "-frames:v", "54",
                    "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p",
                    "-movflags", "+faststart", str(out / f"{clip}.mp4")], check=True)
    held = round((400 + p["onsetMs"] + p["holdMs"] / 2) * 15 / 1000)
    with Image.open(folder / f"frame_{held:03d}.png") as im:
        tile = im.convert("RGB")
        if p.get("mirror"):
            tile = tile.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        tile = tile.crop((160, 70, 560, 470))
    x, y = i % 4 * 400, i // 4 * 434
    sheet.paste(tile, (x, y))
    char = "Dozlo" if p["character"] == "koala" else "Dippa"
    draw.text((x + 9, y + 407), f"{char}  {p['face']} / {p['candidate']}", font=font, fill="#202020")
sheet.save(out / "contact-sheet.jpg", quality=94)
