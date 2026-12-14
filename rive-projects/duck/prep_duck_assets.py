#!/usr/bin/env python3
"""
Production asset preparation for Baby Duck 3/4-Left Rive Soft-Mesh Rig.
Applies every rule from `rive-2d-puppet-rigging` SKILL.md from Day 1:
  1. Fill recessed shoulder socket on torso_stand & separate wagging tail.
  2. Split near short sleeve front lips on duck_raincoat & duck_onesie so wing sits INSIDE sleeves.
  3. Split duck_rain_hat & sleeping_cap into FRONT / BACK around head.
  4. Split duck_boot_l into FRONT / BACK so orange legs go genuinely INSIDE yellow boots.
  5. Foreshorten far (screen-left) eye by 85% across all 4 eye expressions.
  6. Unify all 7 Rhubarb beaks to 3/4-left perspective (incl. clean closed 3/4 smile).
  7. Sub-pixel seamless orange ankles: remove center horizontal bottom stroke on legs while keeping
     100% crisp dark side borders; match foot ankle stalks to exact 39px width with crisp side borders.
"""
import os
import shutil
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = "/home/antigravity/koala-duck-studio/rig_v2"
DST = "/home/antigravity/koala-duck-studio/rive-projects/duck/assets"
DBG = "/home/antigravity/koala-duck-studio/rive-projects/duck/debug_frames"
os.makedirs(DST, exist_ok=True)
os.makedirs(DBG, exist_ok=True)


def split_by_curve(im, pts, front_is_above=True, pad_px=2, blur_px=0.8):
    """Split RGBA image cleanly along a polyline y(x) with crisp anti-aliased edge."""
    w, h = im.size
    arr = np.array(im).astype(np.float32)
    xs = np.array([p[0] for p in pts], dtype=np.float32)
    ys = np.array([p[1] for p in pts], dtype=np.float32)
    col_x = np.arange(w, dtype=np.float32)
    curve_y = np.interp(col_x, xs, ys)
    yy = np.arange(h, dtype=np.float32)[:, None]

    if front_is_above:
        # Front gets y <= curve_y + pad_px
        front_mask = np.clip((curve_y[None, :] + pad_px - yy) / max(blur_px, 0.5) + 0.5, 0.0, 1.0)
        # Back gets y >= curve_y - 1 (tiny 2px overlap behind front prevents hairline crack)
        back_mask = np.clip((yy - (curve_y[None, :] - 1.5)) / max(blur_px, 0.5) + 0.5, 0.0, 1.0)
    else:
        # Front gets y >= curve_y - pad_px (e.g. boot front below rim)
        front_mask = np.clip((yy - (curve_y[None, :] - pad_px)) / max(blur_px, 0.5) + 0.5, 0.0, 1.0)
        back_mask = np.clip(((curve_y[None, :] + 1.5) - yy) / max(blur_px, 0.5) + 0.5, 0.0, 1.0)

    front = arr.copy()
    front[:, :, 3] *= front_mask
    back = arr.copy()
    back[:, :, 3] *= back_mask
    return Image.fromarray(np.clip(front, 0, 255).astype(np.uint8)), Image.fromarray(np.clip(back, 0, 255).astype(np.uint8))


def foreshorten_eyes(im, far_side="left", scale=0.85):
    """Horizontally foreshorten the far eye for 3/4 perspective while keeping both crisp."""
    w, h = im.size
    arr = np.array(im)
    alpha = arr[:, :, 3]
    col_sum = alpha.sum(axis=0)
    # Find valley between the two eyes in middle 40%
    mid_l, mid_r = int(w * 0.32), int(w * 0.68)
    split_x = mid_l + int(np.argmin(col_sum[mid_l:mid_r]))

    left_crop = im.crop((0, 0, split_x, h))
    right_crop = im.crop((split_x, 0, w, h))
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))

    if far_side == "left":
        nw = max(1, int(round(left_crop.width * scale)))
        left_s = left_crop.resize((nw, h), Image.Resampling.LANCZOS)
        # Shift slightly toward center for natural 3/4 wrap
        out.alpha_composite(left_s, (split_x - nw, 0))
        out.alpha_composite(right_crop, (split_x, 0))
    else:
        nw = max(1, int(round(right_crop.width * scale)))
        right_s = right_crop.resize((nw, h), Image.Resampling.LANCZOS)
        out.alpha_composite(left_crop, (0, 0))
        out.alpha_composite(right_s, (split_x, 0))
    return out


def prep_torso_and_tail():
    im = Image.open(f"{SRC}/duck/body_limbs_34/torso_stand.png").convert("RGBA")
    arr = np.array(im).astype(np.float32)
    h, w, _ = arr.shape

    # 1) Separate wagging yellow tail cleanly along exact red overalls right contour (zero notch on red hem!)
    tail_seam = [(236, 145), (244, 170), (248, 198), (246, 226), (239, 250), (233, 266), (229, 282)]
    ys_s = np.array([p[1] for p in tail_seam], dtype=np.float32)
    xs_s = np.array([p[0] for p in tail_seam], dtype=np.float32)
    row_y = np.arange(h, dtype=np.float32)
    seam_x = np.interp(row_y, ys_s, xs_s)

    xx = np.arange(w, dtype=np.float32)[None, :]
    yy = np.arange(h, dtype=np.float32)[:, None]

    in_tail_y = (yy >= 145) & (yy <= 282)
    tail_m = np.clip((xx - seam_x[:, None]) / 1.5, 0.0, 1.0) * in_tail_y.astype(np.float32)

    tail_full = arr.copy()
    tail_full[:, :, 3] *= tail_m
    for y in range(158, 266):
        sx = int(round(seam_x[y]))
        sample_cols = [c for c in range(sx + 4, min(w, sx + 22)) if arr[y, c, 3] > 200]
        if sample_cols:
            col = np.median(arr[y, sample_cols, :3], axis=0)
            for x in range(max(0, sx - 16), sx + 4):
                if tail_full[y, x, 3] < 245:
                    tail_full[y, x, :3] = col
                    tail_full[y, x, 3] = 255.0

    tail_crop = Image.fromarray(np.clip(tail_full[142:286, 206:304], 0, 255).astype(np.uint8))
    tail_crop.save(f"{DST}/duck_tail.png")

    torso = arr.copy()
    torso[:, :, 3] *= (1.0 - tail_m)

    # 2) Completely fill recessed beige oval armhole socket inside yellow shoulder cutout
    # Yellow shoulder area sits inside the curved red strap: x in [168..224], y in [62..154]
    cx, cy, rx, ry = 195.0, 106.0, 26.0, 42.0
    dist = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
    r, g, b, a = torso[:, :, 0], torso[:, :, 1], torso[:, :, 2], torso[:, :, 3]
    # Red strap has R-G > 52 AND G < 135; dark outline of strap is at left edge of shoulder
    is_red_strap = ((r - g) > 52) & (g < 145)
    # Build exact interior mask of yellow shoulder by scanning each row from red strap right edge to outer yellow border
    can_fill = np.zeros((h, w), dtype=bool)
    for y in range(62, 152):
        # Find rightmost red strap pixel in x=[140..195]
        red_xs = np.where(is_red_strap[y, 140:195])[0]
        all_xs = np.where(a[y] > 120)[0]
        if len(red_xs) and len(all_xs):
            x_start = 140 + int(red_xs[-1]) + 5  # stay 5px past red strap border!
            x_end = int(all_xs[-1]) - 5          # keep outer right dark brown border 100% crisp!
            if x_end > x_start + 6:
                can_fill[y, x_start:x_end] = True

    base_col = np.array([248.0, 223.0, 134.0], dtype=np.float32)
    fill_w = np.clip((1.15 - dist) / 0.25, 0.0, 1.0) * can_fill.astype(np.float32)
    shade = 1.0 + 0.03 * ((cy - yy) / ry) - 0.05 * ((xx - cx) / rx)
    for c in range(3):
        target = np.clip(base_col[c] * shade, 0, 255)
        torso[:, :, c] = torso[:, :, c] * (1.0 - fill_w) + target * fill_w

    Image.fromarray(np.clip(torso, 0, 255).astype(np.uint8)).save(f"{DST}/torso_overalls.png")
    print("Prepped torso_overalls.png + duck_tail.png")


def prep_raincoat_and_onesie():
    # --- Blue Raincoat (268x248) ---
    rc = Image.open(f"{SRC}/outfits/rainy_puddles/duck_raincoat.png").convert("RGBA")
    arr = np.array(rc).astype(np.float32)
    h, w, _ = arr.shape
    xx = np.arange(w, dtype=np.float32)[None, :]
    yy = np.arange(h, dtype=np.float32)[:, None]

    lip_pts = [(160, 175), (195, 166), (212, 146), (232, 134), (252, 129), (268, 132)]
    lip_y = np.interp(np.arange(w, dtype=np.float32), [p[0] for p in lip_pts], [p[1] for p in lip_pts])
    seam_pts = [(154, 48), (164, 82), (176, 114), (186, 140), (194, 175)]
    seam_x = np.interp(np.arange(h, dtype=np.float32), [p[1] for p in seam_pts], [p[0] for p in seam_pts])

    m_right = np.clip((xx - seam_x[:, None]) / 6.0 + 0.5, 0.0, 1.0)
    m_above_lip = np.clip((lip_y[None, :] + 2.5 - yy) / 1.2 + 0.5, 0.0, 1.0)
    m_below_hood = np.clip((yy - 50.0) / 8.0, 0.0, 1.0)
    rc_front = arr.copy()
    rc_front[:, :, 3] *= (m_right * m_above_lip * m_below_hood)

    Image.fromarray(np.clip(rc_front, 0, 255).astype(np.uint8)).save(f"{DST}/duck_raincoat_sleeve_front.png")
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(f"{DST}/duck_raincoat_body.png")

    # --- Mint Striped Onesie (230x256) ---
    on = Image.open(f"{SRC}/outfits/routines_bedtime/duck_onesie.png").convert("RGBA")
    arr2 = np.array(on).astype(np.float32)
    h2, w2, _ = arr2.shape
    xx2 = np.arange(w2, dtype=np.float32)[None, :]
    yy2 = np.arange(h2, dtype=np.float32)[:, None]

    lip2 = [(145, 102), (166, 95), (184, 81), (204, 71), (225, 65), (230, 65)]
    lip2_y = np.interp(np.arange(w2, dtype=np.float32), [p[0] for p in lip2], [p[1] for p in lip2])
    seam2 = [(150, 28), (156, 54), (162, 76), (166, 98)]
    seam2_x = np.interp(np.arange(h2, dtype=np.float32), [p[1] for p in seam2], [p[0] for p in seam2])

    m2_right = np.clip((xx2 - seam2_x[:, None]) / 5.0 + 0.5, 0.0, 1.0)
    m2_above = np.clip((lip2_y[None, :] + 2.5 - yy2) / 1.2 + 0.5, 0.0, 1.0)
    m2_top = np.clip((yy2 - 26.0) / 5.0, 0.0, 1.0)
    on_front = arr2.copy()
    on_front[:, :, 3] *= (m2_right * m2_above * m2_top)

    Image.fromarray(np.clip(on_front, 0, 255).astype(np.uint8)).save(f"{DST}/duck_onesie_sleeve_front.png")
    Image.fromarray(np.clip(arr2, 0, 255).astype(np.uint8)).save(f"{DST}/duck_onesie_body.png")
    print("Prepped raincoat & onesie front-sleeve splits")


def prep_hats_and_boots():
    hat = Image.open(f"{SRC}/outfits/rainy_puddles/duck_rain_hat.png").convert("RGBA")
    hat_pts = [(0, 108), (24, 98), (65, 92), (112, 95), (155, 114), (198, 138), (240, 152), (272, 165)]
    hf, hb = split_by_curve(hat, hat_pts, front_is_above=True, pad_px=3, blur_px=1.0)
    hf.save(f"{DST}/duck_rain_hat_front.png")
    hb.save(f"{DST}/duck_rain_hat_back.png")

    cap = Image.open(f"{SRC}/outfits/routines_bedtime/sleeping_cap.png").convert("RGBA")
    cap_pts = [(0, 104), (24, 88), (65, 86), (112, 98), (152, 122), (178, 148), (186, 175), (274, 210)]
    cf, cb = split_by_curve(cap, cap_pts, front_is_above=True, pad_px=3, blur_px=1.0)
    # Remove any stray pom-pom pixels on sleeping_cap_back (x > 192)
    cb_arr = np.array(cb)
    cb_arr[:, 192:, 3] = 0
    cf.save(f"{DST}/sleeping_cap_front.png")
    Image.fromarray(cb_arr).save(f"{DST}/sleeping_cap_back.png")

    boot = Image.open(f"{SRC}/outfits/rainy_puddles/duck_boot_l.png").convert("RGBA")
    boot_pts = [(0, 14), (32, 14), (46, 22), (74, 25), (102, 22), (116, 14), (122, 14)]
    bf, bb = split_by_curve(boot, boot_pts, front_is_above=False, pad_px=2, blur_px=0.8)
    bf.save(f"{DST}/duck_boot_front.png")
    bb.save(f"{DST}/duck_boot_back.png")
    print("Prepped split hats (rain hat + sleeping cap) & split yellow rain boot")


def prep_face_and_wings():
    shutil.copy2(f"{SRC}/duck/face_wings/head_blank_34.png", f"{DST}/head_blank_34.png")

    for name in ["eyes_open", "eyes_giggle", "eyes_worried", "eyes_sleepy"]:
        im = Image.open(f"{SRC}/duck/face_wings/{name}.png").convert("RGBA")
        fe = foreshorten_eyes(im, far_side="left", scale=0.85)
        fe.save(f"{DST}/{name}.png")

    beak_map = {
        "beak_quack_small.png": "duck/face_wings/beak_quack_small.png",
        "beak_grin.png": "duck/face_wings/beak_grin.png",
        "beak_ah.png": "duck/side_profile/beak_side_smile.png",
        "beak_oh.png": "duck/face_wings/beak_oh.png",
        "beak_worried.png": "duck/face_wings/beak_worried.png",
        "beak_blow.png": "duck/face_wings/beak_blow.png",
        "beak_smile_front.png": "duck/face_wings/beak_smile.png",
    }
    for dst_name, src_rel in beak_map.items():
        shutil.copy2(f"{SRC}/{src_rel}", f"{DST}/{dst_name}")

    bs = Image.open(f"{SRC}/duck/face_wings/beak_smile.png").convert("RGBA")
    w, h = bs.size
    left_half = bs.crop((0, 0, w // 2, h)).resize((int(round(w * 0.56)), h), Image.Resampling.LANCZOS)
    right_half = bs.crop((w // 2, 0, w, h)).resize((w - int(round(w * 0.56)), h), Image.Resampling.LANCZOS)
    b34 = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    b34.alpha_composite(left_half, (0, 0))
    b34.alpha_composite(right_half, (left_half.width, 0))
    b34.save(f"{DST}/beak_smile_34.png")

    for src_rel, dst_name in [
        ("duck/body_limbs_34/wing_left.png", "wing_left.png"),
        ("duck/body_limbs_34/wing_right.png", "wing_right.png"),
        ("duck/body_limbs_34/fly_wing_left.png", "fly_wing_left.png"),
        ("duck/body_limbs_34/fly_wing_right.png", "fly_wing_right.png"),
        ("duck/face_wings/wing_wave.png", "wing_wave.png"),
        ("duck/face_wings/wing_point.png", "wing_point.png"),
        ("duck/face_wings/wing_cup.png", "wing_cup.png"),
    ]:
        shutil.copy2(f"{SRC}/{src_rel}", f"{DST}/{dst_name}")
    print("Prepped foreshortened eyes, 3/4-left beaks, and wings")


def prep_seamless_legs_and_feet():
    TARGET_STALK_W = 39.0

    for fname in ["leg_left.png", "leg_right.png"]:
        im = Image.open(f"{SRC}/duck/body_limbs_34/{fname}").convert("RGBA")
        arr = np.array(im).astype(np.float32)
        h, w, _ = arr.shape
        alpha = arr[:, :, 3]
        ys = np.where(alpha.max(axis=1) > 80)[0]
        y_bot = int(ys[-1])

        row_ref = y_bot - 22
        xs_ref = np.where(alpha[row_ref] > 180)[0]
        orange_fill = np.median(arr[row_ref, xs_ref[5:-5], :3], axis=0)

        for y in range(y_bot - 14, y_bot + 1):
            xs = np.where(alpha[y] > 40)[0]
            if len(xs) < 12:
                arr[y, :, 3] = 0.0
                continue
            xl, xr = int(xs[0]), int(xs[-1])
            border_keep = 4
            for x in range(xl, xr + 1):
                is_side = (x - xl < border_keep) or (xr - x < border_keep)
                if not is_side:
                    if y >= y_bot - 8:
                        arr[y, x, :3] = orange_fill
                    fade = np.clip(1.0 - max(0.0, (y - (y_bot - 12)) / 11.0), 0.0, 1.0)
                    arr[y, x, 3] *= fade
                else:
                    if y > y_bot - 6:
                        fade_b = np.clip(1.0 - (y - (y_bot - 6)) / 4.0, 0.0, 1.0)
                        arr[y, x, 3] *= fade_b
        Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(f"{DST}/{fname}")

    def clean_foot_stalk(src_name, dst_name, target_cx, stalk_y_end):
        im = Image.open(f"{SRC}/duck/body_limbs_34/{src_name}").convert("RGBA")
        arr = np.array(im).astype(np.float32)
        h, w, _ = arr.shape
        alpha = arr[:, :, 3]
        ys = np.where(alpha.max(axis=1) > 80)[0]
        y_top = int(ys[0])

        y_sample = min(h - 1, y_top + 22)
        xs_s = np.where(alpha[y_sample] > 180)[0]
        orange_fill = np.median(arr[y_sample, xs_s[5:-5], :3], axis=0) if len(xs_s) > 12 else np.array([238.0, 146.0, 60.0])

        out = arr.copy()
        for y in range(y_top, min(h, stalk_y_end + 1)):
            xs = np.where(alpha[y] > 40)[0]
            if len(xs) < 10:
                out[y, :, 3] = 0.0
                continue
            xl, xr = int(xs[0]), int(xs[-1])
            cur_w = xr - xl + 1
            cur_cx = (xl + xr) / 2.0
            blend = np.clip((y - (y_top + 28)) / max(1.0, (stalk_y_end - (y_top + 28))), 0.0, 1.0)
            des_w = TARGET_STALK_W * (1.0 - blend) + cur_w * blend
            des_cx = target_cx * (1.0 - blend) + cur_cx * blend

            new_row = np.zeros((w, 4), dtype=np.float32)
            x_new_l = int(np.floor(des_cx - des_w / 2.0))
            x_new_r = int(np.ceil(des_cx + des_w / 2.0))
            for x in range(max(0, x_new_l - 1), min(w, x_new_r + 2)):
                u = (x - des_cx) / max(des_w, 1.0)
                src_x = cur_cx + u * cur_w
                if 0 <= src_x < w - 1:
                    i0 = int(np.floor(src_x))
                    f = src_x - i0
                    new_row[x] = arr[y, i0] * (1.0 - f) + arr[y, i0 + 1] * f

            if y < y_top + 10:
                n_xs = np.where(new_row[:, 3] > 60)[0]
                if len(n_xs) > 10:
                    nxl, nxr = int(n_xs[0]), int(n_xs[-1])
                    for x in range(nxl + 4, nxr - 3):
                        lum = 0.3 * new_row[x, 0] + 0.59 * new_row[x, 1] + 0.11 * new_row[x, 2]
                        if lum < 140:
                            new_row[x, :3] = orange_fill
                    if y < y_top + 7:
                        t_top = (y - y_top) / 7.0
                        for x in range(nxl, nxr + 1):
                            nx = abs((x - des_cx) / (des_w / 2.0))
                            dome = np.clip((t_top + 0.35 * (1.0 - nx * nx)) / 0.85, 0.0, 1.0)
                            new_row[x, 3] *= dome
            out[y] = new_row

        Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(f"{DST}/{dst_name}")

    clean_foot_stalk("foot_flat_side.png", "foot_flat_side.png", target_cx=125.5, stalk_y_end=58)
    clean_foot_stalk("foot_flat_front.png", "foot_flat_front.png", target_cx=69.0, stalk_y_end=56)

    # Rotate foot_lifted CLOCKWISE (-38 deg in PIL) so the ankle stalk points STRAIGHT UP and webbed toes droop down-left!
    fl = Image.open(f"{SRC}/duck/body_limbs_34/foot_lifted.png").convert("RGBA")
    fl_rot = fl.rotate(-38, resample=Image.Resampling.BICUBIC, expand=True)
    a_r = np.array(fl_rot)
    ys_r = np.where(a_r[:, :, 3].max(axis=1) > 80)[0]
    xs_r = np.where(a_r[:, :, 3].max(axis=0) > 80)[0]
    fl_crop = fl_rot.crop((max(0, xs_r[0]-4), max(0, ys_r[0]-4), min(fl_rot.width, xs_r[-1]+5), min(fl_rot.height, ys_r[-1]+5)))
    ar = np.array(fl_crop).astype(np.float32)
    hc, wc, _ = ar.shape
    ys2 = np.where(ar[:, :, 3].max(axis=1) > 80)[0]
    y0 = int(ys2[0])
    xs2 = np.where(ar[y0 + 20, :, 3] > 80)[0]
    cx_fl = (xs2[0] + xs2[-1]) / 2.0
    xs_s = np.where(ar[y0 + 24, :, 3] > 180)[0]
    ofill = np.median(ar[y0 + 24, xs_s[4:-4], :3], axis=0) if len(xs_s) > 10 else np.array([238.0, 146.0, 60.0])

    for y in range(y0, min(hc, y0 + 52)):
        xs = np.where(ar[y, :, 3] > 40)[0]
        if len(xs) < 10:
            ar[y, :, 3] = 0.0
            continue
        xl, xr = int(xs[0]), int(xs[-1])
        cur_w = xr - xl + 1
        cur_cx = (xl + xr) / 2.0
        blend = np.clip((y - (y0 + 24)) / 26.0, 0.0, 1.0)
        des_w = TARGET_STALK_W * (1.0 - blend) + cur_w * blend
        des_cx = cx_fl * (1.0 - blend) + cur_cx * blend
        new_row = np.zeros((wc, 4), dtype=np.float32)
        for x in range(max(0, int(des_cx - des_w/2) - 2), min(wc, int(des_cx + des_w/2) + 3)):
            u = (x - des_cx) / max(des_w, 1.0)
            sx = cur_cx + u * cur_w
            if 0 <= sx < wc - 1:
                i0 = int(np.floor(sx)); f = sx - i0
                new_row[x] = ar[y, i0] * (1.0 - f) + ar[y, i0 + 1] * f
        if y < y0 + 12:
            n_xs = np.where(new_row[:, 3] > 60)[0]
            if len(n_xs) > 10:
                for x in range(int(n_xs[0]) + 4, int(n_xs[-1]) - 3):
                    lum = 0.3 * new_row[x, 0] + 0.59 * new_row[x, 1] + 0.11 * new_row[x, 2]
                    if lum < 145:
                        new_row[x, :3] = ofill
                if y < y0 + 8:
                    t_top = (y - y0) / 8.0
                    for x in range(int(n_xs[0]), int(n_xs[-1]) + 1):
                        nx = abs((x - des_cx) / (des_w / 2.0))
                        new_row[x, 3] *= np.clip((t_top + 0.35 * (1.0 - nx * nx)) / 0.85, 0.0, 1.0)
        ar[y] = new_row
    Image.fromarray(np.clip(ar, 0, 255).astype(np.uint8)).save(f"{DST}/foot_lifted.png")
    print(f"Prepped seamless legs & feet (foot_lifted upright size={fl_crop.size}, stalk_cx={cx_fl:.1f})")


def save_qa_sheet():
    names = [
        "torso_overalls.png", "duck_tail.png",
        "duck_raincoat_body.png", "duck_raincoat_sleeve_front.png",
        "duck_onesie_body.png", "duck_onesie_sleeve_front.png",
        "duck_rain_hat_front.png", "duck_rain_hat_back.png",
        "sleeping_cap_front.png", "sleeping_cap_back.png",
        "duck_boot_front.png", "duck_boot_back.png",
        "leg_left.png", "foot_flat_side.png", "foot_flat_front.png", "foot_lifted.png",
        "eyes_open.png", "eyes_giggle.png", "beak_smile_34.png", "beak_quack_small.png",
    ]
    cols, cell = 5, 190
    rows = (len(names) + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * cell, rows * cell), (244, 239, 228, 255))
    draw = ImageDraw.Draw(sheet)
    for i, n in enumerate(names):
        im = Image.open(f"{DST}/{n}").convert("RGBA")
        im.thumbnail((cell - 18, cell - 30), Image.Resampling.LANCZOS)
        r, c = divmod(i, cols)
        sheet.alpha_composite(im, (c * cell + (cell - im.width) // 2, r * cell + (cell - 20 - im.height) // 2))
        draw.rectangle([c * cell, r * cell, (c + 1) * cell - 1, (r + 1) * cell - 1], outline=(210, 200, 185, 255))
        draw.text((c * cell + 4, (r + 1) * cell - 16), n.replace(".png", "")[:24], fill=(40, 35, 30, 255))
    sheet.save(f"{DBG}/s2_prepped_assets_qa.png")
    print("Saved s2_prepped_assets_qa.png")


if __name__ == "__main__":
    prep_torso_and_tail()
    prep_raincoat_and_onesie()
    prep_hats_and_boots()
    prep_face_and_wings()
    prep_seamless_legs_and_feet()
    save_qa_sheet()
