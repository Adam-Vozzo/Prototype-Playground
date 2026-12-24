"""The Ha'penny Three's atlas: borrowed Nib skin (run Nib/paint.py first) and one coat that has had several owners."""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "folk"))
from atlas import Atlas, cos, mix, pi, sin
from PIL import Image

a = Atlas(__file__, 83)
r = a.r
nib = Path(__file__).resolve().parent.parent / "Nib"
where = json.loads((nib / "tiles.json").read_text())
sheet = Image.open(nib / "Nib.png").convert("RGBA")
for name, crop in (("thimble", None), ("face", None), ("hide", (32, 32)), ("ear", None), ("earin", None), ("foot", None), ("limb", None), ("joint", None), ("eye", None), ("lid", None), ("inside", (16, 16)), ("claw", None), ("thread", (32, 16)), ("tassel", None)):
    x, y, w, h = where[name]
    w, h = crop or (w, h)
    a.tile(name, w, h, clear=True).im.paste(sheet.crop((x, y, x + w, y + h)))

# Bottle-green herringbone, worn to the warp where it is sat on, leant on and argued in.
coat = a.tile("coat", 96, 80)
for y in range(80):
    for x in range(96):
        band = (x // 8) % 2
        k = ((x + y) if band else (x - y)) % 4 < 2
        coat.dot(x, y, "#62695f" if k else "#4c524b", (1.08 - 0.22 * y / 80) * r.uniform(0.92, 1.05))
coat.grime(0.22, (6, 6), streak=True, tint="#2d322b")
coat.creep("#8b8468", 0.18, (7, 6), seed=4, where=lambda x, y: 0.12 * (y > 64))
coat.speck(50, "#7f8c78 #39453d")
for x, y, w, h, c, q in ((12, 44, 13, 12, "#7b6a4c", "#cbb98e"), (70, 20, 11, 13, "#6e5054", "#c4ad8a"), (60, 58, 15, 10, "#5f6a78", "#c9bd9d")):
    coat.rect(x, y, x + w, y + h, c)
    coat.speck(30, f"{c} #8d8168", (x, y, x + w, y + h))
    for i in range(0, w + 1, 3):
        for yy in (y, y + h):
            coat.line([(x + i, yy - 1), (x + i, yy + 1)], q)
    for i in range(0, h + 1, 3):
        for xx in (x, x + w):
            coat.line([(xx - 1, y + i), (xx + 1, y + i)], q)
coat.rows(76, "#323833 #757c6d #5c635a #2d322d")
placket = a.tile("placket", 16, 80)
for y in range(80):
    for x in range(16):
        placket.dot(x, y, "#575e54" if (x + y) % 4 < 2 else "#495048", (1.05 - 0.2 * y / 80) * r.uniform(0.92, 1.05))
placket.cols(0, "#2b332d #75836f")
placket.cols(14, "#6d7a68 #2b332d")
placket.stitch_v(4, "#a99a72", 4, 2)
velvet = a.tile("velvet", 32, 16).fill("#754a43 #613b36 #4a2d2a", lambda x, y: 1 + 0.1 * sin(x * 0.7), 0.07)
velvet.creep("#9a7467", 0.2, (5, 4), seed=12)
velvet.rows(14, "#a4574a #3a201f")
lining = a.tile("lining", 24, 24).fill("#332a2b #251e1f #1a1516", noise=0.1)
for y in range(3, 24, 6):
    for x in range(1 + (y // 6 % 2) * 3, 24, 6):
        lining.dot(x, y, "#5a4a44")
glove = a.tile("glove", 24, 24).fill("#c9b48c #b39c74 #92795a", noise=0.05)
glove.grime(0.2, tint="#6f5a40")
for x in (7, 12, 17):
    glove.line([(x, 3), (x, 15)], "#7d6648")
stuffing = a.tile("stuffing", 20, 24, clear=True)
for _ in range(60):
    x = r.uniform(4, 15)
    stuffing.line([(x, 0), (x + (x - 10) * r.uniform(0.2, 0.8), r.randint(8, 23))], r.choice(["#cbb27a", "#b0965f", "#8f7748", "#dcc894"]))
wood = a.tile("wood", 48, 16).fill("#9d7f58 #87694a #6b5239", lambda x, y: 1 + 0.12 * cos(y * 1.7), 0.06)
for _ in range(20):
    x, y = r.randrange(48), r.randrange(16)
    wood.line([(x, y), (x + r.randint(5, 16), y)], r.choice(["#b89871", "#5a432e"]))
felt = a.tile("felt", 32, 24).fill("#6b5f58 #564c47 #413936", noise=0.08)
felt.grime(0.25, tint="#2c2624")
felt.creep("#85796c", 0.16, (5, 4), seed=31)
band = a.tile("band", 32, 8).fill("#8a4a3d #6d392f", noise=0.05)
band.rows(0, "#3b211d")
band.rows(7, "#3b211d")
band.rect(5, 1, 12, 7, "#e2d7b8")
band.line([(6, 3), (11, 3)], "#6b5a48")
band.line([(6, 5), (9, 5)], "#6b5a48")
for i, (name, base, light, dark) in enumerate((("button1", "#b9a06a", "#e0cb96", "#6e5a35"), ("button2", "#7b8c90", "#aebcbd", "#465154"), ("button3", "#a5665a", "#cf9485", "#5e352e"))):
    b = a.tile(name, 16, 16).fill(base, noise=0.04)
    b.oval(7.5, 7.5, 7.5, 7.5, None, dark)
    b.oval(7.5, 7.5, 6, 6, None, light)
    b.oval(7.5, 7.5, 4.6, 4.6, None, dark)
    holes = ((6, 6), (9, 6), (6, 9), (9, 9)) if i != 1 else ((6, 7), (9, 7))
    for x, y in holes:
        b.dot(x, y, "#1e1916")
    b.line([holes[0], holes[-1]], "#d9caa0")
hair = a.tile("card_hair", 32, 16, clear=True)
for x in range(32):
    k = abs(x - 15.5) / 15.5
    top, low = int(3 + 5 * k**1.6 - 2 * k), int(12 - 2 * (k < 0.12) + 3 * sin(k * pi))
    for y in range(max(0, top), min(16, low + r.randint(-1, 1))):
        hair.dot(x, y, r.choice(["#4e3a2c", "#5f4735", "#3a2a20", "#7a5d44"]))
tray = a.tile("tray", 64, 40).fill("#7e4e48 #6e433f", noise=0.05)
tray.grime(0.2, tint="#3e2624")
for x in range(0, 64, 16):
    tray.line([(x, 0), (x, 39)], "#4d302b")
    tray.line([(x + 1, 0), (x + 1, 39)], "#9a6d5c")
tray.line([(0, 20), (63, 20)], "#4d302b")
for x, y in ((3, 3), (9, 3), (3, 9), (9, 9), (3, 15), (9, 15)):
    tray.oval(x + 1, y + 1, 1.6, 1.6, r.choice(["#d8caa0", "#8fa3a0", "#b9786a", "#b9a06a"]), "#3b2420")
for i in range(5):
    tray.line([(20 + i * 2, 4), (20 + i * 2, 16)], "#c9c6b6")
    tray.dot(20 + i * 2, 4, "#e9e3cc")
tray.rect(35, 24, 45, 36, "#ddd1b0")
for y in (27, 30, 33):
    tray.oval(38, y, 1, 1, "#6e5a35")
    tray.oval(42, y, 1, 1, "#6e5a35")
for x, y, c in ((51, 5, "#7a8b82"), (57, 6, "#cdbf98"), (53, 13, "#a5665a"), (52, 28, "#8b8f9b"), (58, 31, "#7a8b82")):
    tray.oval(x, y, 3, 3, c, "#3b2420")
    tray.dot(x, y, "#2a1c1a")
yarn = a.tile("yarn", 24, 16)
for y in range(16):
    for x in range(24):
        yarn.dot(x, y, ("#8d9a92", "#b06f60", "#cbbd98")[x // 8], 0.82 + 0.3 * (y % 3 == 0) + r.uniform(-0.05, 0.05))
steel = a.tile("steel", 16, 16).fill("#b5b2a4 #8d8b80 #64625b", noise=0.05)
card = a.tile("card_price", 24, 16, clear=True)
card.poly([(4, 1), (23, 1), (23, 14), (4, 14), (0, 10), (0, 5)], "#e4dabd", "#97845f")
card.oval(4, 7.5, 1.2, 1.2, "#3b2a20")
# It hangs by its left end, so the ½ is written up the side: (x, y) here is as you read it.
hung = lambda *pts: [(y, 15 - x) for x, y in pts]
card.line(hung((4, 8), (4, 13)), "#4a4038")
card.line(hung((12, 8), (4, 18)), "#7c3b30")
card.line(hung((8, 16), (11, 16), (11, 18), (8, 20), (8, 21), (11, 21)), "#4a4038")
strap = a.tile("strap", 8, 32).fill("#8c7a58 #75643f #8c7a58", noise=0.07)
strap.cols(1, "#4d4029")
strap.cols(6, "#4d4029")
a.save()
