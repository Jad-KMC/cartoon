#!/usr/bin/env python3
"""Validate world-kit assets, schemas, colour rules, and build contact_sheet.png.

Run from the repository root:
    python3 world-kit/tools/check_kit.py

Dependencies: Python 3 standard library + Pillow only.
"""
import json
import math
import re
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = Path(__file__).resolve().parents[2]
KIT_ROOT = REPO_ROOT / "world-kit"
MAX_PNG_BYTES = 15 * 1024 * 1024

ID_RE = re.compile(r"^[a-z0-9_]+$")
VALID_BLENDS = {"normal", "screen", "multiply"}
VALID_WHO = {"dozlo", "dippa", "either"}
VALID_POSE = {"stand", "sit", "crouch", "lie"}
VALID_FACING = {"left", "right", "camera", "away"}
VALID_VIEWS = {"34L", "34R", "rear34", "front", "side", "back"}


def load_font(size: int):
    for p in (
        "/System/Library/Fonts/Helvetica.ttc",
        "/System/Library/Fonts/SFNS.ttf",
        "/Library/Fonts/Arial.ttf",
    ):
        try:
            return ImageFont.truetype(p, size)
        except OSError:
            pass
    return ImageFont.load_default()


def interp_floor_y(floor_line, x: float) -> float:
    pts = sorted(floor_line, key=lambda p: p[0])
    if x <= pts[0][0]:
        return float(pts[0][1])
    if x >= pts[-1][0]:
        return float(pts[-1][1])
    for i in range(len(pts) - 1):
        x0, y0 = pts[i]
        x1, y1 = pts[i + 1]
        if x0 <= x <= x1:
            if x1 == x0:
                return float(y0)
            t = (x - x0) / (x1 - x0)
            return float(y0 + t * (y1 - y0))
    return float(pts[-1][1])


def depth_scale_at(ds: dict, y: float) -> float:
    y0, s0, y1, s1 = ds["y0"], ds["s0"], ds["y1"], ds["s1"]
    if y1 == y0:
        return float(s0)
    t = (y - y0) / (y1 - y0)
    return float(s0 + t * (s1 - s0))


def check_fringe(img: Image.Image) -> tuple[int, int]:
    """Return (bad_fringe_pixels, semi_transparent_pixels) on an RGBA image."""
    rgba = img.convert("RGBA")
    # Downscale very large layers only for speed? No: scan RGBA bytes directly at stride 1 for props/parts,
    # or stride 2 for 2880x1620 layers to stay snappy while catching any edge fringe.
    w, h = rgba.size
    if w * h > 1_000_000:
        rgba = rgba.resize((w // 2, h // 2), Image.Resampling.NEAREST)
    data = rgba.tobytes()
    semi = 0
    bad = 0
    for i in range(0, len(data), 4):
        a = data[i + 3]
        if 10 <= a <= 245:
            semi += 1
            r, g, b = data[i], data[i + 1], data[i + 2]
            if (r > 240 and g > 240 and b > 240) or (r < 15 and g < 15 and b < 15):
                bad += 1
    return bad, semi


def measure_yellow_share(img: Image.Image) -> float:
    """Measure fraction (0..1) of strongly yellow pixels: H 40-65 deg, S > 0.45, V > 0.55."""
    rgb = img.convert("RGB")
    w, h = rgb.size
    if w * h > 600_000:
        rgb = rgb.resize((w // 2, h // 2), Image.Resampling.BILINEAR)
    hsv = rgb.convert("HSV")
    data = hsv.tobytes()
    total = len(data) // 3
    if total == 0:
        return 0.0
    # Pillow HSV: H in 0..255 (deg * 255 / 360), S in 0..255, V in 0..255
    h_lo = int(round(40 * 255 / 360))  # 28
    h_hi = int(round(65 * 255 / 360))  # 46
    s_min = int(0.45 * 255)            # 114
    v_min = int(0.55 * 255)            # 140
    yellow = 0
    for i in range(0, len(data), 3):
        hv = data[i]
        if h_lo <= hv <= h_hi and data[i + 1] > s_min and data[i + 2] > v_min:
            yellow += 1
    return yellow / total


def check_png(path: Path, expected_size, problems: list, label: str, *, require_opaque=False, check_alpha_fringe=True):
    if not path.exists():
        problems.append(f"{label}: missing file {path.relative_to(REPO_ROOT)}")
        return None
    if path.stat().st_size > MAX_PNG_BYTES:
        problems.append(f"{label}: exceeds 15 MB ({path.stat().st_size / (1024*1024):.1f} MB)")
    try:
        img = Image.open(path)
        img.load()
    except Exception as exc:
        problems.append(f"{label}: unreadable PNG ({exc})")
        return None
    if img.mode != "RGBA":
        problems.append(f"{label}: mode is {img.mode}, expected RGBA")
    if expected_size is not None and list(img.size) != list(expected_size):
        problems.append(f"{label}: size {list(img.size)} != expected {list(expected_size)}")
    if require_opaque:
        alpha_min, _ = img.convert("RGBA").getchannel("A").getextrema()
        if alpha_min < 255:
            problems.append(f"{label}: sky layer must be fully opaque (min alpha={alpha_min})")
    elif check_alpha_fringe:
        bad, semi = check_fringe(img)
        if semi > 0 and bad > 20 and (bad / semi) > 0.02:
            problems.append(f"{label}: alpha fringe detected ({bad}/{semi} semi-transparent pixels near white/black)")
    return img


def load_json(path: Path, problems: list, label: str):
    if not path.exists():
        problems.append(f"{label}: missing JSON {path.relative_to(REPO_ROOT)}")
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:
        problems.append(f"{label}: invalid JSON ({exc})")
        return None


def validate_plate(plate_path: Path, problems: list, yellow_report: list):
    rel = plate_path.relative_to(REPO_ROOT)
    plate = load_json(plate_path, problems, str(rel))
    if plate is None:
        return None

    required = ["id", "title", "scenes", "canvas", "defaultCrop", "layers", "floorLine", "depthScale", "marks", "crops", "separatePieces"]
    for key in required:
        if key not in plate:
            problems.append(f"{rel}: missing required field '{key}'")
    if any(k not in plate for k in required):
        return None
    if not isinstance(plate["separatePieces"], list) or len(plate["separatePieces"]) == 0:
        problems.append(f"{rel}: separatePieces must be a non-empty list")
    else:
        for sp in plate["separatePieces"]:
            for sk in ("id", "kind", "layerOrProp", "interaction"):
                if sk not in sp:
                    problems.append(f"{rel}: separatePieces entry missing '{sk}'")
            if sp.get("kind") not in ("set_layer", "prop"):
                problems.append(f"{rel}: separatePieces '{sp.get('id')}' invalid kind '{sp.get('kind')}'")

    pid = plate["id"]
    if not isinstance(pid, str) or not ID_RE.match(pid):
        problems.append(f"{rel}: invalid id '{pid}'")
    if plate["canvas"] != [2880, 1620]:
        problems.append(f"{rel}: canvas {plate['canvas']} != [2880, 1620]")
    if plate["defaultCrop"] not in plate["crops"]:
        problems.append(f"{rel}: defaultCrop '{plate['defaultCrop']}' not in crops")

    pdir = plate_path.parent
    composite = Image.new("RGBA", (2880, 1620), (0, 0, 0, 0))
    layers_sorted = sorted(plate["layers"], key=lambda l: l.get("z", 0))
    for l in layers_sorted:
        for lk in ("name", "file", "z", "parallax"):
            if lk not in l:
                problems.append(f"{rel}: layer missing '{lk}'")
        if "blend" in l and l["blend"] not in VALID_BLENDS:
            problems.append(f"{rel}: layer {l.get('name')} invalid blend '{l['blend']}'")
        if "file" in l:
            lname = l.get("name", "?")
            is_sky = lname == "sky"
            is_light = l.get("blend") == "screen" or lname == "light"
            img = check_png(
                pdir / l["file"],
                [2880, 1620],
                problems,
                f"{pid}/{l['file']}",
                require_opaque=is_sky,
                check_alpha_fringe=not is_light,
            )
            if img is not None and l.get("visible", True) is not False and not is_light:
                composite.alpha_composite(img.convert("RGBA"))

    # Masks
    for mname, mfile in plate.get("masks", {}).items():
        check_png(pdir / mfile, [2880, 1620], problems, f"{pid}/{mfile}", check_alpha_fringe=False)

    # Variants
    for vname, vmap in plate.get("variants", {}).items():
        for lname, vfile in vmap.items():
            check_png(
                pdir / vfile,
                [2880, 1620],
                problems,
                f"{pid}/{vfile}",
                require_opaque=(lname == "sky"),
                check_alpha_fringe=(lname != "light"),
            )

    # Inserts
    for ins in plate.get("inserts", []):
        for ik in ("id", "size", "files"):
            if ik not in ins:
                problems.append(f"{rel}: insert missing '{ik}'")
        if "size" in ins and "files" in ins:
            for fk, frel in ins["files"].items():
                check_png(
                    pdir / frel,
                    ins["size"],
                    problems,
                    f"{pid}/{frel}",
                    check_alpha_fringe=("mask" not in fk),
                )

    # Preview
    preview_path = pdir / "preview.png"
    def_crop = plate["crops"].get(plate["defaultCrop"])
    preview_img = check_png(
        preview_path,
        [def_crop[2], def_crop[3]] if def_crop else [1920, 1080],
        problems,
        f"{pid}/preview.png",
        check_alpha_fringe=False,
    )

    # Floor line, depthScale, marks
    fl = plate["floorLine"]
    if not isinstance(fl, list) or len(fl) < 2:
        problems.append(f"{rel}: floorLine must have at least 2 points")
    ds = plate["depthScale"]
    for dk in ("y0", "s0", "y1", "s1"):
        if dk not in ds:
            problems.append(f"{rel}: depthScale missing '{dk}'")
    for m in plate["marks"]:
        for mk in ("id", "x", "y", "facing"):
            if mk not in m:
                problems.append(f"{rel}: mark missing '{mk}'")
        if "who" in m and m["who"] not in VALID_WHO:
            problems.append(f"{rel}: mark {m.get('id')} invalid who '{m['who']}'")
        if "pose" in m and m["pose"] not in VALID_POSE:
            problems.append(f"{rel}: mark {m.get('id')} invalid pose '{m['pose']}'")
        if "facing" in m and m["facing"] not in VALID_FACING:
            problems.append(f"{rel}: mark {m.get('id')} invalid facing '{m['facing']}'")
        if not m.get("offFloor", False) and len(fl) >= 2:
            fy = interp_floor_y(fl, m["x"])
            if abs(m["y"] - fy) > 12.0:
                problems.append(
                    f"{rel}: mark '{m['id']}' y={m['y']} is {abs(m['y'] - fy):.1f} px from floorLine (y={fy:.1f}, max 12 px)"
                )
        if "scale" in m and all(dk in ds for dk in ("y0", "s0", "y1", "s1")):
            expected_s = depth_scale_at(ds, m["y"])
            if abs(m["scale"] - expected_s) > 0.05 and not m.get("note"):
                problems.append(
                    f"{rel}: mark '{m['id']}' scale={m['scale']} differs from depthScale ({expected_s:.2f}) without note"
                )

    # Colour rule check (section 5.3) on every crop
    for cname, rect in plate["crops"].items():
        if len(rect) != 4:
            problems.append(f"{rel}: crop '{cname}' must be [x,y,w,h]")
            continue
        cx, cy, cw, ch = rect
        crop_img = composite.crop((cx, cy, cx + cw, cy + ch))
        share = measure_yellow_share(crop_img)
        pct = share * 100.0
        strict = (pid == "glade" and cname == "canopy") or (pid == "puddle_bend")
        yellow_report.append((pid, cname, pct, strict))
        if strict and pct >= 0.2:
            problems.append(f"{pid}.{cname}: yellow pixel share {pct:.3f}% >= 0.2% limit (section 5.3)")

    # If a Phase 1 concept exists, check it exists and check yellow on glade.canopy and puddle_bend
    if plate.get("concept"):
        cpath = pdir / plate["concept"]
        cimg = check_png(cpath, [1920, 1080], problems, f"{pid}/{plate['concept']}", check_alpha_fringe=False)
        if cimg is not None and pid == "puddle_bend":
            pct = measure_yellow_share(cimg) * 100.0
            yellow_report.append((pid, "concept", pct, True))
            if pct >= 0.2:
                problems.append(f"{pid}.concept: yellow pixel share {pct:.3f}% >= 0.2% limit (section 5.3)")
        if cimg is not None and pid == "glade" and "canopy" in plate["crops"] and plate["defaultCrop"] in plate["crops"]:
            wx, wy, _, _ = plate["crops"][plate["defaultCrop"]]
            cx, cy, cw, ch = plate["crops"]["canopy"]
            rx0, ry0 = max(0, cx - wx), max(0, cy - wy)
            rx1, ry1 = min(1920, rx0 + cw), min(1080, ry0 + ch)
            if rx1 > rx0 and ry1 > ry0:
                pct = measure_yellow_share(cimg.crop((rx0, ry0, rx1, ry1))) * 100.0
                yellow_report.append((pid, "concept.canopy", pct, True))
                if pct >= 0.2:
                    problems.append(f"{pid}.concept.canopy: yellow pixel share {pct:.3f}% >= 0.2% limit (section 5.3)")

    return {"id": pid, "title": plate["title"], "preview": preview_img}


def point_in_size(pt, size) -> bool:
    return 0 <= pt[0] <= size[0] and 0 <= pt[1] <= size[1]


def validate_props(props_path: Path, problems: list):
    rel = props_path.relative_to(REPO_ROOT)
    doc = load_json(props_path, problems, str(rel))
    if doc is None or "props" not in doc:
        if doc is not None:
            problems.append(f"{rel}: missing required field 'props'")
        return []

    pdir = props_path.parent
    loaded_props = []
    # One file per new prop (props.d/<id>.json) so parallel branches don't
    # collide on the end of props.json.
    extra = []
    for one in sorted((pdir / "props.d").glob("*.json")):
        item = load_json(one, problems, str(one.relative_to(REPO_ROOT)))
        if item is not None:
            extra.append(item)
    seen_ids = {p.get("id") for p in doc["props"]}
    for item in extra:
        if item.get("id") in seen_ids:
            problems.append(f"{rel}: prop {item.get('id')} is in both props.json and props.d/")
    for p in doc["props"] + extra:
        for pk in ("id", "file", "spritePath", "size", "scale1x", "scenes"):
            if pk not in p:
                problems.append(f"{rel}: prop {p.get('id', '?')} missing '{pk}'")
        if any(pk not in p for pk in ("id", "file", "spritePath", "size", "scale1x", "scenes")):
            continue
        pid = p["id"]
        if not ID_RE.match(pid):
            problems.append(f"{rel}: prop invalid id '{pid}'")
        if p["scale1x"] != 1:
            problems.append(f"{rel}: prop {pid} scale1x must be 1")
        if p["spritePath"] != f"props/ep01/{p['file']}":
            problems.append(f"{rel}: prop {pid} spritePath '{p['spritePath']}' != 'props/ep01/{p['file']}'")

        size = p["size"]
        main_img = check_png(pdir / p["file"], size, problems, f"props/{p['file']}")
        stem = p["file"][:-4] if p["file"].endswith(".png") else p["file"]
        check_png(pdir / f"{stem}@2x.png", [size[0] * 2, size[1] * 2], problems, f"props/{stem}@2x.png")

        for gwho, gpt in p.get("grips", {}).items():
            if gwho not in ("koala", "duck"):
                problems.append(f"{rel}: prop {pid} invalid grip key '{gwho}'")
            elif not point_in_size(gpt, size):
                problems.append(f"{rel}: prop {pid} grip.{gwho} {gpt} outside size {size}")
        if "restPoint" in p and not point_in_size(p["restPoint"], size):
            problems.append(f"{rel}: prop {pid} restPoint {p['restPoint']} outside size {size}")
        if "handleAxis" in p:
            for idx, pt in enumerate(p["handleAxis"]):
                if not point_in_size(pt, size):
                    problems.append(f"{rel}: prop {pid} handleAxis[{idx}] {pt} outside size {size}")
        for aname, aobj in p.get("attach", {}).items():
            if "at" not in aobj or "prop" not in aobj:
                problems.append(f"{rel}: prop {pid} attach.{aname} missing 'prop' or 'at'")
            elif not point_in_size(aobj["at"], size):
                problems.append(f"{rel}: prop {pid} attach.{aname}.at {aobj['at']} outside size {size}")

        for grp_name in ("states", "frames", "layers"):
            for sname, sfile in p.get(grp_name, {}).items():
                check_png(pdir / sfile, size, problems, f"props/{sfile}")

        if "closeup" in p:
            cu = p["closeup"]
            csize = cu.get("size")
            for lname, lfile in cu.get("layers", {}).items():
                check_png(pdir / lfile, csize, problems, f"props/{lfile}")

        if main_img is not None:
            loaded_props.append({"id": pid, "img": main_img})

    return loaded_props


def validate_dippa_set(parts_path: Path, problems: list):
    rel = parts_path.relative_to(REPO_ROOT)
    doc = load_json(parts_path, problems, str(rel))
    if doc is None:
        return None
    for k in ("set", "view", "scaleReference", "parts", "fitPreview"):
        if k not in doc:
            problems.append(f"{rel}: missing required field '{k}'")
    if "view" in doc and doc["view"] not in VALID_VIEWS:
        problems.append(f"{rel}: invalid view '{doc['view']}'")
    sdir = parts_path.parent
    for part in doc.get("parts", []):
        for pk in ("name", "file", "size", "z", "pivots"):
            if pk not in part:
                problems.append(f"{rel}: part {part.get('name', '?')} missing '{pk}'")
        if "file" in part and "size" in part:
            check_png(sdir / part["file"], part["size"], problems, f"{doc.get('set')}/{part['file']}")
            for pv_name, pv_pt in part.get("pivots", {}).items():
                if not point_in_size(pv_pt, part["size"]):
                    problems.append(f"{rel}: part {part['name']} pivot '{pv_name}' {pv_pt} outside {part['size']}")
    fp_img = None
    if "fitPreview" in doc:
        fp_img = check_png(sdir / doc["fitPreview"], None, problems, f"{doc.get('set')}/{doc['fitPreview']}", check_alpha_fringe=False)
    return {"set": doc.get("set", "?"), "fitPreview": fp_img}


def build_contact_sheet(plates_info: list, props_info: list, dippa_info: list):
    bg = (196, 196, 196, 255)
    font_title = load_font(26)
    font_label = load_font(18)

    pad = 24
    thumb_w, thumb_h = 480, 270
    cols = 3
    plate_rows = max(1, math.ceil(len(plates_info) / cols))
    sheet_w = pad + cols * (thumb_w + pad)

    # Calculate height for plates section
    y = pad + 40
    plates_h = plate_rows * (thumb_h + 36 + pad)
    y_props = y + plates_h + 44

    # Lay out props at 1x
    prop_positions = []
    px, py, row_h = pad, y_props, 0
    for pr in props_info:
        pw, ph = pr["img"].size
        box_w = max(pw + 20, 140)
        box_h = ph + 32
        if px + box_w > sheet_w - pad:
            px = pad
            py += row_h + 20
            row_h = 0
        prop_positions.append((pr, px, py))
        px += box_w + 18
        row_h = max(row_h, box_h)
    y_after_props = py + row_h + 36 if props_info else y_props + 40

    # Dippa fit previews
    dippa_h = 260 if any(d.get("fitPreview") for d in dippa_info) else 0
    total_h = y_after_props + (dippa_h + 44 if dippa_h else 0) + pad

    sheet = Image.new("RGBA", (sheet_w, total_h), bg)
    draw = ImageDraw.Draw(sheet)

    draw.text((pad, pad), "Dozlo & Dippa — Episode 1 World Kit Contact Sheet", fill=(30, 30, 32, 255), font=font_title)

    # Plates
    for idx, p in enumerate(plates_info):
        r, c = divmod(idx, cols)
        x0 = pad + c * (thumb_w + pad)
        y0 = y + r * (thumb_h + 36 + pad)
        if p["preview"] is not None:
            th = p["preview"].resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
            sheet.alpha_composite(th.convert("RGBA"), (x0, y0))
        draw.rectangle([x0, y0, x0 + thumb_w, y0 + thumb_h], outline=(90, 90, 95, 255), width=2)
        caption = f"{p['id']} — {p['title']}"
        if len(caption) > 46:
            caption = caption[:45] + "…"
        draw.text((x0, y0 + thumb_h + 6), caption, fill=(35, 35, 38, 255), font=font_label)

    # Props at 1x
    draw.text((pad, y_props - 34), "Props (1x native size)", fill=(30, 30, 32, 255), font=font_title)
    for pr, x0, y0 in prop_positions:
        sheet.alpha_composite(pr["img"].convert("RGBA"), (x0, y0))
        draw.text((x0, y0 + pr["img"].size[1] + 6), f"{pr['id']} ({pr['img'].size[0]}x{pr['img'].size[1]})", fill=(35, 35, 38, 255), font=font_label)

    # Dippa sets
    if dippa_h:
        draw.text((pad, y_after_props), "Dippa Sets (fit previews)", fill=(30, 30, 32, 255), font=font_title)
        dx = pad
        dy = y_after_props + 38
        for d in dippa_info:
            if d.get("fitPreview") is None:
                continue
            fp = d["fitPreview"].copy()
            fp.thumbnail((220, 220), Image.Resampling.LANCZOS)
            sheet.alpha_composite(fp.convert("RGBA"), (dx, dy))
            draw.text((dx, dy + fp.size[1] + 6), d["set"], fill=(35, 35, 38, 255), font=font_label)
            dx += 240

    out_path = KIT_ROOT / "contact_sheet.png"
    sheet.save(out_path, format="PNG", optimize=True)
    return out_path


def main() -> int:
    problems = []
    yellow_report = []

    kit_path = KIT_ROOT / "kit.json"
    kit = load_json(kit_path, problems, "world-kit/kit.json")
    if kit is None:
        for p in problems:
            print(f"FAIL: {p}")
        return 1

    plates_info = []
    for pentry in kit.get("plates", []):
        info = validate_plate(KIT_ROOT / pentry["path"], problems, yellow_report)
        if info:
            plates_info.append(info)

    props_info = []
    if kit.get("props"):
        props_info = validate_props(KIT_ROOT / kit["props"], problems)

    # Character sets: kit.json entries plus any characters/<who>/<set>/parts.json
    # on disk (title from parts.json "title"). New sets need no kit.json edit.
    for who, key in (("dippa", "dippaSets"), ("dozlo", "dozloSets")):
        listed = {e["path"] for e in kit.get(key, [])}
        for pj in sorted((KIT_ROOT / "characters" / who).glob("*/parts.json")):
            relp = pj.relative_to(KIT_ROOT).as_posix()
            if relp not in listed:
                doc = json.loads(pj.read_text(encoding="utf-8"))
                kit.setdefault(key, []).append({"set": pj.parent.name,
                                                "title": doc.get("title", pj.parent.name),
                                                "path": relp})
    listed = {e["path"] for e in kit.get("plates", [])}
    for pj in sorted((KIT_ROOT / "plates").glob("*/*/plate.json")):
        relp = pj.relative_to(KIT_ROOT).as_posix()
        if relp not in listed:
            doc = json.loads(pj.read_text(encoding="utf-8"))
            kit["plates"].append({"id": pj.parent.name, "title": doc.get("title", pj.parent.name), "path": relp})

    dippa_info = []
    for dentry in kit.get("dippaSets", []):
        info = validate_dippa_set(KIT_ROOT / dentry["path"], problems)
        if info:
            dippa_info.append(info)

    dozlo_info = []
    for zentry in kit.get("dozloSets", []):
        info = validate_dippa_set(KIT_ROOT / zentry["path"], problems)
        if info:
            dozlo_info.append(info)

    if kit.get("props"):
        ppath = KIT_ROOT / kit["props"]
        pdoc = json.loads(ppath.read_text(encoding="utf-8"))
        pdoc["props"] = pdoc["props"] + [json.loads(f.read_text(encoding="utf-8"))
                                         for f in sorted((ppath.parent / "props.d").glob("*.json"))]
        kit["propsDoc"] = pdoc
    index_path = KIT_ROOT / "kit.index.json"
    index_path.write_text(json.dumps(kit, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    cs_path = build_contact_sheet(plates_info, props_info, dippa_info + dozlo_info)

    print("Yellow-pixel share by plate crop (section 5.3):")
    for pid, cname, pct, strict in yellow_report:
        tag = " [STRICT <0.2%]" if strict else ""
        print(f"  {pid}.{cname}: {pct:.3f}%{tag}")

    print(f"Wrote contact sheet: {cs_path.relative_to(REPO_ROOT)} and {index_path.relative_to(REPO_ROOT)} (both git-ignored)")

    if problems:
        for p in problems:
            print(f"FAIL: {p}")
        print(f"\ncheck_kit.py: {len(problems)} problem(s) found.")
        return 1

    print(f"OK: {len(plates_info)} plates, {len(props_info)} props, {len(dippa_info)} Dippa set(s), {len(dozlo_info)} Dozlo set(s) passed all checks.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
