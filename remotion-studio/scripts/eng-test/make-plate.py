#!/usr/bin/env python3
"""ENG-TEST test plate: a code-drawn hollow interior, 1920x1080. Free, good enough to judge acting only.
The painted master plate (BG-INT) comes later. Geometry matches the approved staging:
Dozlo (seated) x486, Dippa x810, feet on y~660; an easel with paper where Dozlo's pencil tip lands (paper x565-755, y455-575)
and a low side table whose top is y582 (x640-760), where the blue feather stands at (695, 498).
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

W, H, S = 1920, 1080, 2
out = Path(__file__).resolve().parents[2] / 'public' / 'assets' / 'backgrounds' / 'bg_eng_test_hollow.jpg'
img = Image.new('RGB', (W * S, H * S), (236, 208, 160))
d = ImageDraw.Draw(img)
k = lambda *v: tuple(int(x * S) for x in v)
OL = (92, 62, 44)

# Warm wall with a soft vertical gradient, darker curve at the top (hollow ceiling).
for y in range(H * S):
    t = y / (H * S)
    d.line([(0, y), (W * S, y)], fill=(int(238 - 26 * t), int(205 - 36 * t), int(150 - 40 * t)))
d.ellipse(k(-300, -420, W + 300, 260), fill=(176, 128, 88))
d.ellipse(k(-260, -400, W + 260, 200), fill=(196, 148, 104))
# Floor: darker wood band from y=640 down.
d.rectangle(k(0, 640, W, H), fill=(150, 104, 70))
for x in range(-200, W + 200, 160):
    d.line(k(x, 640, x - 120, H), fill=(128, 88, 58), width=3 * S)
d.line(k(0, 640, W, 640), fill=OL, width=4 * S)
# Round window, upper right, with a leafy view and a cross frame.
cx, cy, r = 1420, 330, 190
d.ellipse(k(cx - r - 22, cy - r - 22, cx + r + 22, cy + r + 22), fill=(120, 82, 56))
d.ellipse(k(cx - r, cy - r, cx + r, cy + r), fill=(190, 226, 232))
d.ellipse(k(cx - r + 30, cy + 20, cx + r - 20, cy + r - 6), fill=(130, 178, 104))
d.ellipse(k(cx - 90, cy - 120, cx + 30, cy - 40), fill=(252, 246, 226))
d.line(k(cx - r, cy, cx + r, cy), fill=(120, 82, 56), width=10 * S)
d.line(k(cx, cy - r, cx, cy + r), fill=(120, 82, 56), width=10 * S)
d.ellipse(k(cx - r, cy - r, cx + r, cy + r), outline=OL, width=5 * S)
# Easel: paper on a board with two legs. Paper x565-755, y455-575.
d.line(k(585, 590, 560, 650), fill=OL, width=9 * S); d.line(k(735, 590, 760, 650), fill=OL, width=9 * S)
d.rectangle(k(551, 435, 769, 590), fill=(150, 104, 70), outline=OL, width=5 * S)
d.rectangle(k(565, 455, 755, 575), fill=(252, 247, 232), outline=OL, width=3 * S)
# Low side table, top y582, x640-760, in front of the easel's lower edge.
d.rounded_rectangle(k(640, 582, 760, 604), 8 * S, fill=(176, 126, 84), outline=OL, width=4 * S)
d.line(k(658, 604, 652, 650), fill=OL, width=8 * S); d.line(k(742, 604, 748, 650), fill=OL, width=8 * S)
# Cushion on the floor under Dozlo.
d.ellipse(k(410, 628, 590, 684), fill=(206, 98, 82), outline=OL, width=4 * S)
d.ellipse(k(440, 626, 560, 654), fill=(226, 130, 108))
# Plant on the left and a hanging lantern on the right for scale.
d.rectangle(k(130, 540, 214, 640), fill=(190, 120, 80), outline=OL, width=4 * S)
for ang, (dx, dy) in enumerate([(-60, -80), (-20, -120), (30, -110), (62, -70), (0, -70)]):
    d.ellipse(k(172 + dx - 34, 540 + dy - 22, 172 + dx + 34, 540 + dy + 22), fill=(104, 154, 86), outline=OL, width=3 * S)
d.line(k(1000, 0, 1000, 120), fill=OL, width=4 * S)
d.ellipse(k(960, 120, 1040, 210), fill=(250, 214, 120), outline=OL, width=4 * S)
# Floor shadows.
sh = Image.new('L', img.size, 0); sd = ImageDraw.Draw(sh)
for (x0, x1) in [(400, 600), (630, 780), (130, 220)]:
    sd.ellipse(k(x0, 640, x1, 690), fill=70)
sh = sh.filter(ImageFilter.GaussianBlur(14 * S))
img = Image.composite(Image.new('RGB', img.size, (70, 46, 30)), img, sh)
img = img.resize((W, H), Image.LANCZOS)
out.parent.mkdir(parents=True, exist_ok=True)
img.save(out, quality=92)
print(out, out.stat().st_size // 1024, 'KB')
