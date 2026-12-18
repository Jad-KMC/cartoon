"""Build CP8's numbered verdict sheet from the immutable historical blobs."""
import argparse
import io
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent
REAR = "world-kit/characters/dozlo/rear_34/"
REVIEW = "world-kit/review/CP8/"
NEW = "7fc61e9"
V1 = "efb2f64"
V2 = "63aedf6"
ROWS = [
    (NEW, REAR + "parts/head_rear_34_redo_v2.png", "KEEP", "Grey ear backs; correct scale"),
    (NEW, REAR + "parts/torso_rear_34_redo_v2.png", "KEEP", "Cardigan and tail; test faded hips"),
    (NEW, REAR + "parts/sleeve_rear_34_near_redo_v2.png", "FIX", "Shorten and register inward"),
    (NEW, REAR + "parts/sleeve_rear_34_far_redo_v2.png", "FIX", "Shorten and register behind"),
    (NEW, REAR + "parts/leg_rear_34_near_redo_v2.png", "FIX", "Shorten; test cut hip"),
    (NEW, REAR + "parts/leg_rear_34_far_redo_v2.png", "FIX", "Shorten; test cut hip"),
    (NEW, REAR + "fit_preview_redo_v2.png", "DISCARD", "Oversized torso/limbs at fit scale"),
    (NEW, REVIEW + "review_redo_v2.png", "DISCARD", "Review evidence only"),
    (NEW, REAR + "parts.json", "FIX", "Measure pivots and native scales"),
    (NEW, REVIEW + "review.json", "DISCARD", "Review index superseded"),
    (V1, REAR + "parts/head_rear_34.png", "DISCARD", "Opposite-facing earlier head"),
    (V1, REAR + "parts/torso_rear_34.png", "DISCARD", "Bulging seat / tail on wrong side"),
    (V1, REAR + "parts/sleeve_rear_34_near.png", "DISCARD", "Flat knit; no attached paw"),
    (V1, REAR + "parts/sleeve_rear_34_far.png", "DISCARD", "Flat knit; no attached paw"),
    (V1, REAR + "parts/leg_rear_34_near.png", "DISCARD", "Faded ankle"),
    (V1, REAR + "parts/leg_rear_34_far.png", "DISCARD", "Faded ankle"),
    (V1, REAR + "parts/foot_rear_34_near.png", "DISCARD", "Tiny heel / cut top"),
    (V1, REAR + "parts/foot_rear_34_far.png", "DISCARD", "Tiny heel / cut top"),
    (V1, REAR + "fit_preview.png", "DISCARD", "Bulging seat and narrow legs"),
    (V1, REVIEW + "review.png", "DISCARD", "Earlier review evidence only"),
    (V1, REAR + "parts.json", "DISCARD", "Earlier registration superseded"),
    (V1, REVIEW + "review.json", "DISCARD", "Earlier review index superseded"),
    (V2, REAR + "parts/torso_rear_34_v2.png", "DISCARD", "Abrupt hem; rump missing"),
    (V2, REAR + "parts/leg_foot_rear_34_near_v2.png", "DISCARD", "Long human-shaped leg"),
    (V2, REAR + "parts/leg_foot_rear_34_far_v2.png", "DISCARD", "Long human-shaped leg"),
    (V2, REAR + "fit_preview_v2.png", "DISCARD", "Long legs and outboard sleeves"),
    (V2, REVIEW + "review_v2.png", "DISCARD", "Stock photo excluded"),
    (V2, REAR + "parts.json", "DISCARD", "Earlier registration superseded"),
    (V2, REVIEW + "review.json", "DISCARD", "Earlier review index superseded"),
]


def get_blob(ref, path):
    return subprocess.check_output(["git", "show", f"{ref}:{path}"], cwd=ROOT)


def font(size):
    return ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", size)


def picture(raw):
    return Image.open(io.BytesIO(raw)).convert("RGBA")


def paste_center(sheet, art, box):
    x, y, w, h = box
    art.thumbnail((w, h), Image.Resampling.LANCZOS)
    sheet.paste(art, (x + (w - art.width)//2, y + (h - art.height)//2), art)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--native", required=True, type=Path)
    args = parser.parse_args()
    tile_w, tile_h = 392, 350
    columns = 5
    rows = (len(ROWS) + columns - 1)//columns
    canvas = Image.new("RGB", (tile_w * columns, 540 + tile_h * rows), "#737373")
    draw = ImageDraw.Draw(canvas)
    draw.text((22, 12), "CP8 | Every source file, newest first", font=font(32), fill="white")
    draw.text((22, 54), "Source pixels shown on mid-grey; historical v2 stock photo excluded.", font=font(20), fill="white")
    native = Image.open(args.native).convert("RGBA")
    # Same native head width (~346 px) for the turnaround's central frame.
    turn = Image.open(ROOT / "reference-sheets/koala_turnaround_master.jpg").convert("RGBA")
    turn = turn.crop((460, 95, 900, 716))
    # The central turnaround's ear-to-ear width is ~385 px in this crop.
    turn = turn.resize((round(turn.width * 346/385), round(turn.height * 346/385)), Image.Resampling.LANCZOS)
    native = native.crop((140, 115, 580, 675))
    # Display both at 78% of their native/reference-normalized scales.
    for x, art, label in [(155, native, "Native 34 / 346px head"), (625, turn, "Turnaround / same head scale")]:
        draw.text((x, 88), label, font=font(22), fill="white")
        art = art.resize((round(art.width*.78), round(art.height*.78)), Image.Resampling.LANCZOS)
        paste_center(canvas, art, (x, 120, 440, 392))
    for i, (ref, path, verdict, note) in enumerate(ROWS):
        col, row = i % columns, i // columns
        x, y = col * tile_w, 540 + row * tile_h
        draw.rectangle((x+3, y+3, x+tile_w-4, y+tile_h-4), outline="#969696", width=1)
        color = {"KEEP":"#bbefc2", "FIX":"#ffdfa3", "DISCARD":"#ffd1d1"}[verdict]
        draw.text((x+12, y+10), f"{i+1:02d}  {verdict}  {ref}", font=font(20), fill=color)
        name = Path(path).name
        draw.text((x+12, y+38), name, font=font(16), fill="white")
        raw = get_blob(ref, path)
        if path.endswith(".png"):
            art = picture(raw)
            if ref == V2 and name == "review_v2.png":
                # Historical right-bottom panel is a stock photo. Crop it out completely.
                art = art.crop((0, 0, art.width, 815))
            paste_center(canvas, art, (x+8, y+65, tile_w-16, tile_h-105))
        else:
            import json
            data = json.loads(raw)
            lines = [f"{len(data)} review entries"] if isinstance(data, list) else [
                f"set: {data['set']}", f"view: {data['view']}",
                f"{len(data['parts'])} parts", f"preview: {data['fitPreview']}"
            ]
            for index, line in enumerate(lines):
                draw.text((x+22, y+105+index*29), line, font=font(21), fill="white")
        draw.text((x+12, y+tile_h-31), note, font=font(16), fill="white")
    canvas.save(OUT / "verdict-sheet.jpg", quality=94, subsampling=0)


if __name__ == "__main__":
    main()
