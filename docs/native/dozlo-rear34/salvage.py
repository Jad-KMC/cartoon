"""Rebuild the CP8 salvage fit from the reviewed redo_v2 pixels.

Run from the repository root with --native pointing to a transparent
720x720 Dozlo default QA capture from the pinned matte helper.
"""
import argparse
import io
import json
import math
import subprocess
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent
RELATIVE = Path("world-kit/characters/dozlo/rear_34")
KIT = ROOT / RELATIVE
SOURCE = "7fc61e9"
TORSO_ORIGIN = (257, 310)
BODY_SCALE = .58
HEAD_SCALE = .86
LEG_SCALE = .62
PARTS = [
    # name, output size (None keeps source), source pivots, z, native scale
    ("head_rear_34", None, {"neck": (207, 250)}, 3, HEAD_SCALE),
    ("torso_rear_34", None, {"neck": (155, 56), "shoulderL": (65, 125),
                            "shoulderR": (296, 124), "hipL": (104, 362),
                            "hipR": (244, 362)}, 1, BODY_SCALE),
    ("sleeve_rear_34_near", (118, 286), {"shoulderL": (69, 54),
                                       "elbowL": (45, 155), "wristL": (43, 265)}, 2, BODY_SCALE),
    ("sleeve_rear_34_far", (104, 263), {"shoulderR": (39, 54),
                                      "elbowR": (65, 144), "wristR": (65, 241)}, 0, BODY_SCALE),
    ("leg_rear_34_near", (163, 212), {"hipL": (74, 35),
                                    "kneeL": (82, 141), "ankleL": (95, 205)}, -1, LEG_SCALE),
    ("leg_rear_34_far", (183, 212), {"hipR": (96, 35),
                                   "kneeR": (101, 144), "ankleR": (111, 205)}, -2, LEG_SCALE),
]
ATTACHMENTS = {
    "head_rear_34": "neck",
    "sleeve_rear_34_near": "shoulderL",
    "sleeve_rear_34_far": "shoulderR",
    "leg_rear_34_near": "hipL",
    "leg_rear_34_far": "hipR",
}


def read_part(name):
    filename = f"parts/{name}_redo_v2.png"
    data = subprocess.check_output(
        ["git", "show", f"{SOURCE}:{RELATIVE.as_posix()}/{filename}"], cwd=ROOT)
    return filename, data, Image.open(io.BytesIO(data)).convert("RGBA")


def rounded_hip(image, near):
    """Use the corresponding production thigh silhouette as a crop mask.

    Keep the redo's existing pixels and lower leg; remove only the broad
    straight-edged rump cut where it could swing out from under the hem.
    """
    rig = ROOT / "rive-projects/koala/assets" / ("leg_left.png" if near else "leg_right.png")
    shape = Image.open(rig).convert("RGBA").getchannel("A")
    mask = Image.new("L", image.size)
    mask.paste(shape, ((image.width-shape.width)//2, -4))
    # Gradually release the crop below the joint to retain the original foot.
    blend = Image.new("L", (1, image.height))
    blend.putdata([max(0, min(255, round((y-65)*255/35))) for y in range(image.height)])
    mask = Image.composite(Image.new("L", image.size, 255), mask,
                           blend.resize(image.size))
    image.putalpha(ImageChops.multiply(image.getchannel("A"), mask))
    return image


def build_parts():
    parts, uncropped_hips = {}, {}
    for name, size, pivots, z, scale in PARTS:
        filename, raw, image = read_part(name)
        if size is None:
            path = KIT / filename
            if path.exists():
                assert path.read_bytes() == raw, f"Existing source differs: {path}"
            else:
                path.write_bytes(raw)
        else:
            sx, sy = size[0] / image.width, size[1] / image.height
            image = image.resize(size, Image.Resampling.LANCZOS)
            if name.startswith("leg_"):
                uncropped_hips[name] = image.copy()
                image = rounded_hip(image, name.endswith("_near"))
            pivots = {key: (round(x*sx, 2), round(y*sy, 2))
                      for key, (x, y) in pivots.items()}
            filename = f"parts/{name}_v3.png"
            image.save(KIT / filename)
        for key, (x, y) in pivots.items():
            assert image.getpixel((round(x), round(y)))[3] >= 32, (name, key, x, y)
        parts[name] = {
            "name": name, "file": filename, "size": list(image.size),
            "z": z, "pivots": pivots, "nativeScale": scale, "image": image,
        }
    untrimmed = {name: {**part, "image": uncropped_hips.get(name, part["image"])}
                 for name, part in parts.items()}
    return parts, untrimmed


def transform(image, scale, local_pivot, target, angle=0):
    # PIL's output-to-input affine transform. Rotate about the measured
    # source pivot and place that pivot on its paired torso anchor.
    theta = math.radians(angle)
    c, s = math.cos(theta) / scale, math.sin(theta) / scale
    px, py = local_pivot
    x, y = target
    coefficients = (c, s, px-c*x-s*y, -s, c, py+s*x-c*y)
    return image.transform((720, 720), Image.Transform.AFFINE, coefficients,
                           Image.Resampling.BICUBIC)


def render(parts, angle=0):
    canvas = Image.new("RGBA", (720, 720))
    torso = parts["torso_rear_34"]
    torso_pivots = torso["pivots"]
    for part in sorted(parts.values(), key=lambda p: p["z"]):
        name = part["name"]
        if name == "torso_rear_34":
            local, target, rotation = (0, 0), TORSO_ORIGIN, 0
        else:
            pivot = ATTACHMENTS[name]
            local = part["pivots"][pivot]
            tx, ty = torso_pivots[pivot]
            target = (TORSO_ORIGIN[0]+tx*BODY_SCALE, TORSO_ORIGIN[1]+ty*BODY_SCALE)
            if name == "head_rear_34":
                rotation = 0
            else:
                sign = 1 if name.endswith("_near") else -1
                rotation = angle * sign * (-1 if name.startswith("sleeve") else 1)
        canvas.alpha_composite(transform(part["image"], part["nativeScale"],
                                         local, target, rotation))
    return canvas


def contact(arts, labels):
    # Every 720px artboard displayed at identical scale and registration.
    width = 550
    sheet = Image.new("RGBA", (width*len(arts), 620), "#777777")
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 22)
    for i, (art, label) in enumerate(zip(arts, labels)):
        x = i*width
        draw.text((x+14, 12), label, font=font, fill="white")
        page = art.resize((width, width), Image.Resampling.LANCZOS)
        sheet.alpha_composite(page, (x, 50))
    return sheet


def joint_report(parts, untrimmed):
    angles = (-20, 0, 20)
    art = [render(parts, angle) for angle in angles]
    header = contact(art, ["Opposing swing −20°", "Neutral", "Opposing swing +20°"])
    sheet = Image.new("RGBA", (header.width, 1390), "#777777")
    sheet.alpha_composite(header, (0, 0))
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 22)
    for y, variant, note in [(620, untrimmed, "Shortened only | cut hip flap on −20°, mismatched seam on +20°"),
                             (1005, parts, "Thigh silhouette crop | flap removed, exposed crotch at +20°")]:
        draw.text((14, y+5), note, font=font, fill="white")
        for i, angle in enumerate(angles):
            crop = render(variant, angle).crop((240, 485, 480, 650))
            crop = crop.resize((480, 330), Image.Resampling.LANCZOS)
            sheet.alpha_composite(crop, (i*550+35, y+42))
    sheet.convert("RGB").save(OUT / "joint-check.jpg", quality=94, subsampling=0)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--native", type=Path, required=True)
    args = parser.parse_args()
    native = Image.open(args.native).convert("RGBA")
    assert native.size == (720, 720)
    parts, untrimmed = build_parts()
    neutral = render(parts)
    contact([native, neutral], ["Native three-quarter", "CP8 v3 neutral rear fit"]).save(
        KIT / "fit_preview_v3.png")
    joint_report(parts, untrimmed)
    metadata = {
        "set": "rear_34", "view": "rear34",
        "scaleReference": "head_blank_34.png 414x284 at .86; torso_stand.png 360x419 at .58; leg mesh ~.62",
        "reuses": [],
        "parts": [{key: value for key, value in part.items() if key != "image"}
                  for part in parts.values()],
        "fitPreview": "fit_preview_v3.png",
        "notes": "Astra CP8 static salvage candidate. Source 7fc61e9. Individual nativeScale values apply before aligning same-name pivots to torso. Rear view near is anatomical left. Limbs include paws/feet. Leg upper edges use a crop mask from the matching native leg silhouette. Static fit only; blocked on opaque rear pelvis / upper-thigh overlap art at +20°. No native view or real walk implemented."
    }
    (KIT / "parts.json").write_text(json.dumps(metadata, indent=2) + "\n")


if __name__ == "__main__":
    main()
