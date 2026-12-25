"""Paint the Verger: grey felt, a bone-white front that no longer meets round the middle, and a tin lamp for a head. Run with CPython and Pillow."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, cos, math, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(47)
GOLD = "c9ad6a"


def felted(t, n):
    """Felt has no weave: short hairs lying every way."""
    for _ in range(n):
        x, y, a = t.rand.randrange(t.w), t.rand.randrange(t.h), t.rand.random() * tau
        c = "7b7a80" if t.rand.random() < 0.45 else "2e2d34"
        for k in range(3):
            t.put(x + cos(a) * k, y + sin(a) * k, c, 0.35)


def piping(t, y):
    for x in range(t.w):
        t.put(x, y, GOLD if x % 5 else "8c7340")
        t.put(x, y + 1, "8c7340" if x % 5 else "5d4b2c")


# The gown goes right round: its middle column is the back.
t = sheet.tile("gown", 112, 72)
t.fill("26252c", "4b4a52", "73727a", lambda u, v: 0.62 - 0.28 * v + 0.13 * sin(u * tau * 7), blotch=0.2, streak=0.12)
felted(t, 520)
for x, y, r in ((30, 60, 12), (84, 64, 14), (58, 66, 10)):
    t.smudge(x, y, r, r * 0.6, "96907f", 0.32)
t.smudge(20, 30, 8, 10, "2a2930", 0.4)
# A patch on the seat of it, from kneeling the wrong way.
t.poly([(50, 38), (67, 36), (68, 52), (51, 53)], "5f5a50")
for k in range(50, 68, 3):
    t.put(k, 38, "c9c2ad")
    t.put(k, 52, "c9c2ad")
for k in range(39, 53, 3):
    t.put(50, k, "c9c2ad")
    t.put(67, k, "c9c2ad")
piping(t, 68)
t = sheet.tile("inside", 16, 16)
t.fill("17161b", "24232a", "33323a", lambda u, v: 0.4, blotch=0.15)

# The surplice: bone linen, buttons under strain.
t = sheet.tile("front", 48, 72)
t.fill("9a8f78", "d3c8ad", "f2ead3", lambda u, v: 0.86 - 0.5 * abs(u - 0.5) - 0.24 * v, blotch=0.14)
t.line([(24, 0), (24, 71)], "a3977d")
for y in (12, 24, 36, 48):
    # Pulled creases run from every button that is trying to leave.
    for s in (-1, 1):
        t.line([(24 + 3 * s, y), (24 + 13 * s, y - 3)], "b3a78c")
        t.line([(24 + 3 * s, y + 1), (24 + 10 * s, y + 4)], "b3a78c")
    t.oval(22, y - 2, 26, y + 2, "6f5a34")
    t.oval(22, y - 2, 25, y + 1, GOLD)
    t.put(23, y - 1, "f3e2a8")
t.smudge(33, 30, 6, 5, "8d7a58", 0.45)  # soup
t.smudge(14, 62, 10, 6, "85806f", 0.4)
for x in range(0, 48):
    for y in range(66, 72):
        if (x + y) % 4 == 0 and y < 70:
            t.put(x, y, "a3977d")
t.fray(4, "bottom", 2)
t = sheet.tile("bands", 20, 24)
t.fill("a39a84", "ddd3ba", "f8f1dd", lambda u, v: 0.85 - 0.3 * v, blotch=0.08)
t.line([(10, 4), (10, 23)], "8d8369")

t = sheet.tile("sleeve", 40, 32)
t.fill("26252c", "4b4a52", "73727a", lambda u, v: 0.58 + 0.2 * sin(u * tau), blotch=0.2, streak=0.1)
felted(t, 150)
piping(t, 28)
t = sheet.tile("cuff", 32, 12)
t.fill("9a8f78", "d3c8ad", "f2ead3", lambda u, v: 0.75 - 0.3 * v, blotch=0.12)
for x in range(0, 32, 4):
    t.line([(x, 2), (x, 11)], "b3a78c")
# Hands in felt, so as not to make a noise touching things.
t = sheet.tile("mitt", 32, 24)
t.fill("6d665a", "a59c89", "d0c7b1", lambda u, v: 0.72 - 0.35 * v, blotch=0.16)
for _ in range(90):
    t.put(t.rand.randrange(32), t.rand.randrange(24), "8a816f" if t.rand.random() < 0.6 else "e0d8c3", 0.6)
t.line([(16, 0), (16, 23)], "857b68")
# The finger and thumb it takes ears with: two brass thimbles.
t = sheet.tile("thimble", 24, 24)
t.fill("5a4324", "a5823f", "e8cd84", lambda u, v: 0.75 + 0.3 * sin(u * tau) - 0.3 * v, blotch=0.12)
for y in range(8, 24, 3):
    for x in range((y // 3) % 2 * 2, 24, 4):
        t.put(x, y, "4a3820")
        t.put(x + 1, y, "f3dfa0", 0.7)
t.line([(0, 3), (23, 3)], "6b5028")

# Slippers. Forty sizes too many.
t = sheet.tile("slipper", 48, 28)
t.fill("4b484e", "7d7a7c", "aaa6a1", lambda u, v: 0.75 - 0.45 * v, blotch=0.2)
felted(t, 170)
t.rect(0, 23, 48, 5, "4a3f35")
for x in range(0, 48, 3):
    t.put(x, 23, "cbbf9f")
t = sheet.tile("fluff", 16, 16)
t.fill("7d4a4e", "b67d7a", "e0b1a4", lambda u, v: 0.6 - 0.3 * v, blotch=0.35, grain=0.2)
t = sheet.tile("sole", 12, 12)
t.fill("2c2622", "4a3f35", "655749", lambda u, v: 0.5, blotch=0.2)

# What it has under the lamp: the tongue of a bell, with felt over where the ears would be.
t = sheet.tile("clapper", 40, 32)
t.fill("34322f", "6b675d", "a39c87", lambda u, v: 0.8 - 0.5 * v, blotch=0.22)
t.flecks(22, ["7a4d33", "8c5c3c"], 3, 0.6)
for x in (17, 23):
    t.oval(x - 1, 14, x + 1, 17, "121014")
    t.put(x, 14, "e9dfc3")
t.line([(18, 23), (20, 22), (22, 23)], "211d1c")
t = sheet.tile("muff", 24, 24)
t.fill("5a5558", "8a8586", "bab4ac", lambda u, v: 0.9 - 0.9 * math.hypot(u - 0.45, v - 0.42), blotch=0.2)
felted(t, 60)
t = sheet.tile("cork", 32, 12)
t.fill("4a3a28", "8a6f4b", "bfa172", lambda u, v: 0.85 - 0.5 * abs(v - 0.4), blotch=0.15, streak=0.2)
for y in range(2, 11, 2):
    t.line([(0, y), (31, y)], "d8cfb4")

# The lamp.
t = sheet.tile("tin", 72, 36)
t.fill("2b2822", "655b46", "a8986e", lambda u, v: 0.66 + 0.22 * sin(u * tau * 2) - 0.25 * v, blotch=0.2)
t.flecks(30, ["7a4a30", "513524"], 3, 0.55)
for y in (3, 32):
    for x in range(2, 72, 6):
        t.put(x, y, "d9c88f")
        t.put(x + 1, y + 1, "211d18")
t.line([(0, 6), (71, 6)], "3a3429")
t.line([(0, 29), (71, 29)], "3a3429")
t.line([(36, 7), (36, 28)], "3a3429")
t = sheet.tile("cap", 48, 20)
t.fill("2b2822", "5a513f", "968660", lambda u, v: 0.8 - 0.4 * v + 0.15 * sin(u * tau * 6), blotch=0.2)
for x in range(4, 48, 8):
    t.oval(x, 9, x + 3, 13, "0f0d0c")
t.smudge(24, 2, 26, 4, "15130f", 0.7)
t = sheet.tile("rim", 48, 10)
t.fill("5a4324", "a98644", "ecd28c", lambda u, v: 0.9 - 0.9 * abs(v - 0.35), blotch=0.1)
t = sheet.tile("lens", 32, 32)
t.fill("c08a4a", "f3d493", "fffbe6", lambda u, v: 1.08 - 1.15 * math.hypot(u - 0.5, v - 0.5), blotch=0.05, grain=0.015)
for r in (6, 11):
    for k in range(80):
        a = tau * k / 80
        t.put(16 + r * cos(a), 16 + r * sin(a), "e6bd75", 0.7)
t.oval(13, 12, 19, 20, "fffef2")
t = sheet.tile("dull", 16, 16)
t.fill("2a2620", "4d4636", "746a50", lambda u, v: 0.7 - 0.4 * v, blotch=0.15)
t.line([(0, 8), (15, 8)], "1d1a15")

# Rod and keys.
t = sheet.tile("rod", 48, 8)
t.fill("2a1d18", "5a3d2c", "8f6a4a", lambda u, v: 0.9 - 0.9 * abs(v - 0.35), blotch=0.16)
t.rect(0, 0, 9, 8, "e9e0c6", 0.92)
t.rect(9, 0, 2, 8, GOLD)
t.rect(38, 0, 2, 8, GOLD)
t = sheet.tile("key", 12, 20)
t.fill("4a4538", "8b826a", "c8bd98", lambda u, v: 0.7 - 0.2 * v, blotch=0.15)
t = sheet.tile("glow", 8, 8)
t.fill("d9482b", "d9482b", "ff8a5a", lambda u, v: 0.5, blotch=0.1)
sheet.save(here, "Verger")
from PIL import Image  # noqa: E402

png = here / "Verger.png"
Image.open(png).quantize(200, method=Image.Quantize.FASTOCTREE).save(png, optimize=True)
