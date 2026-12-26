"""Paint the Tatter: a coat button for a face, and offcuts of cloth from better rooms. Run with CPython and Pillow."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, cos, math, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(47)

# The face: a horn button off somebody's best coat. Turned rim, dished middle, four holes you can see through.
t = sheet.tile("button", 56, 56)
c = 27.5


def horn(u, v):
    d = math.hypot(u * 56 - c - 0.5, v * 56 - c - 0.5) / c
    rim = 0.3 if 0.70 < d < 0.8 else 0.12 if 0.7 > d > 0.64 else 0
    return 0.66 - 0.2 * v - rim + (0.2 if d > 0.8 else 0) - (0.5 if d > 0.95 else 0)


t.fill("6b5a4a", "c3b292", "efe5c8", horn, blotch=0.16, streak=0.12, grain=0.03)
for k in range(28):
    a = tau * k / 28
    t.line([(c + 21.5 * cos(a), c + 21.5 * sin(a)), (c + 24.5 * cos(a + 0.05), c + 24.5 * sin(a + 0.05))], "a4906f")
t.smudge(42, 14, 8, 6, "8a7458", 0.45)
t.smudge(13, 43, 7, 6, "7f6a52", 0.4)
# A chip out of the edge, and a hairline from it.
t.poly([(49, 33), (55, 30), (55, 38), (50, 37)], "7a6650")
t.line([(49, 35), (43, 37), (40, 41)], "6b5746")
for sx in (-1, 1):
    for sy in (-1, 1):
        x, y = c + sx * 8.6, c + sy * 7.6
        for j in range(56):
            for i in range(56):
                d = math.hypot(i - x, j - y)
                if d < 5.6:
                    t.cut(i, j)
                elif d < 6.9:
                    t.put(i, j, "4c3e35" if j < y + 1 else "f4ecd2", 0.8)
# What is behind the button: dark wool, a little redder in the middle.
t = sheet.tile("dark", 24, 24)
t.fill("120e14", "1d1720", "33232a", lambda u, v: 0.65 - 1.2 * math.hypot(u - 0.5, v - 0.5), blotch=0.1)
t = sheet.tile("eye", 24, 24)
t.fill("a9a58c", "dcdabd", "f6f4dc", lambda u, v: 0.95 - 1.1 * math.hypot(u - 0.5, v - 0.45), blotch=0.04, grain=0.02)
t.oval(7, 7, 16, 16, "221a22")
t.rect(9, 8, 3, 3, "f8f2dc")


# Two cloths for the head, two for the cape: nobody has a whole outfit of anything.
def pattern(name, w, h, dark, mid, light, motif, thread):
    t = sheet.tile(name, w, h)
    t.fill(dark, mid, light, lambda u, v: 0.62 - 0.35 * v + 0.12 * sin(u * tau * 2 + 1), blotch=0.26, grain=0.05)
    motif(t, thread)
    # The weft shows as fine rows, and goes bald in patches.
    for y in range(0, h, 2):
        for x in range(w):
            if t.rand.random() < 0.3:
                t.put(x, y, dark, 0.16)
    for _ in range(5):
        t.smudge(t.rand.randrange(w), t.rand.randrange(h), 3 + t.rand.random() * 5, 2 + t.rand.random() * 4, light, 0.35)
    return t


def pomegranate(t, c):
    for r, y in enumerate(range(6, t.h + 8, 15)):
        for x in range(-4 + (r % 2) * 9, t.w + 9, 18):
            t.g.ellipse((x - 4, y - 5, x + 4, y + 4), outline=t.ink(c))
            t.line([(x, y - 3), (x, y + 2)], c)
            t.put(x - 2, y, c)
            t.put(x + 2, y, c)
            t.line([(x, y - 9), (x - 3, y - 6)], c)
            t.line([(x, y - 9), (x + 3, y - 6)], c)
            t.line([(x - 6, y + 2), (x - 8, y + 6), (x - 9, y + 2)], c)
            t.line([(x + 6, y + 2), (x + 8, y + 6)], c)


def leaves(t, c):
    for r, y in enumerate(range(3, t.h + 6, 11)):
        for x in range(-2 + (r % 2) * 7, t.w + 7, 14):
            t.poly([(x, y - 4), (x + 3, y), (x, y + 4), (x - 3, y)], c)
            t.line([(x, y - 3), (x, y + 3)], "20262e")
            t.line([(x + 3, y), (x + 7, y + 5)], c)


def stripe(t, c):
    for x in range(3, t.w, 8):
        t.line([(x, 0), (x, t.h)], c, 2)
        t.line([(x + 3, 0), (x + 3, t.h)], "2c2230")
        for y in range(2, t.h, 7):
            t.rect(x, y, 2, 2, "e7dcc0", 0.8)


pattern("hoodA", 64, 40, "4a2526", "8c4a3f", "bd7a62", pomegranate, "d8b793")
pattern("hoodB", 64, 40, "23303b", "4a6371", "8199a0", leaves, "a9b9b1")
# Cape cloths are longer and frayed at the foot.
for name, args in (("capeA", ("2b2a3d", "535473", "8584a0", leaves, "a39fb4")), ("capeB", ("3c2a25", "7a5847", "a98668", stripe, "b9a27c"))):
    t = pattern(name, 72, 56, *args)
    t.smudge(18, 46, 16, 9, "2a2328", 0.55)
    t.smudge(56, 50, 14, 7, "2a2328", 0.5)
    # A patch from something else again, put on with big stitches.
    t.rect(44, 14, 15, 13, "8d8a6b" if name == "capeA" else "6d7f86")
    t.rect(45, 15, 13, 11, "9c9a7b" if name == "capeA" else "7f9197")
    for k in range(5):
        for y in (12, 26):
            t.line([(45 + k * 3, y), (45 + k * 3, y + 3)], "ded2b2")
    for k in range(4):
        for x in (42, 58):
            t.line([(x, 16 + k * 3), (x + 3, 16 + k * 3)], "ded2b2")
    t.fray(11, "bottom", 2)
t = sheet.tile("lining", 32, 40)
t.fill("1f1a22", "3b3239", "5b4d50", lambda u, v: 0.3 + 0.4 * v, blotch=0.2)
t.fray(7, "bottom", 2)

# The knot's two ends: hemmed on one side, torn on the other.
for name, dark, mid, light, th in (("knotA", "4a2526", "93503f", "c48468", "d8b793"), ("knotB", "23303b", "4f6976", "8aa1a7", "a9b9b1")):
    t = sheet.tile(name, 24, 48)
    t.fill(dark, mid, light, lambda u, v: 0.35 + 0.4 * v - 0.3 * abs(u - 0.4), blotch=0.2)
    for y in range(3, 46, 9):
        t.poly([(12, y), (15, y + 3), (12, y + 6), (9, y + 3)], th)
    t.line([(2, 0), (2, 47)], th)
    for y in range(1, 47, 4):
        t.put(4, y, dark)
    t.fray(5, "right", 2)
    t.fray(9, "bottom", 1)

# Lace from a cuff, worn as a ruff.
t = sheet.tile("lace", 64, 20)
t.fill("a79f8c", "d8d0b9", "f3ecd6", lambda u, v: 0.75 - 0.3 * v, blotch=0.12)
for x in range(64):
    lobe = 14.5 + 4.5 * abs(sin(x * math.pi / 8))
    for y in range(20):
        if y > lobe:
            t.cut(x, y)
        elif y > lobe - 1.4:
            t.put(x, y, "f6f0dc")
        elif 4 < y < lobe - 3 and (x + y) % 4 == 0 and (x - y) % 4 != 2:
            t.cut(x, y)
t.rect(0, 0, 64, 3, "8a7f6c")
t.rect(0, 1, 64, 1, "efe6cc")

# Wound rag round the arms and legs, and the plain shirt under it all.
t = sheet.tile("wound", 32, 48)
t.fill("2b252b", "4d434a", "766a6a", lambda u, v: 0.55 + 0.25 * sin(u * tau), blotch=0.2)
for y in range(-6, 52, 6):
    t.line([(0, y + 5), (31, y)], "231d23")
    t.line([(0, y + 6), (31, y + 1)], "8f8179")
t = sheet.tile("shirt", 40, 40)
t.fill("5c5148", "988a75", "c4b797", lambda u, v: 0.68 - 0.45 * v, blotch=0.2, streak=0.1)
for y in range(4, 40, 7):
    t.line([(18, y), (22, y + 2)], "4a4038")
t.line([(20, 0), (20, 39)], "5a4d42")
t.smudge(26, 30, 9, 6, "6f7a56", 0.3)
t = sheet.tile("mitt", 24, 24)
t.fill("3d3233", "6d5b55", "99857a", lambda u, v: 0.7 - 0.5 * v, blotch=0.22)
for x in range(2, 24, 5):
    t.line([(x, 2), (x + 1, 5)], "c5b290")
t = sheet.tile("shoe", 32, 32)
t.fill("33292a", "64514a", "927a68", lambda u, v: 0.6 - 0.3 * v, blotch=0.25)
for y in (8, 15, 22):
    t.line([(0, y), (31, y + 3)], "b7a27d")
    t.line([(0, y + 1), (31, y + 4)], "2b2224")

# The spear is a darning needle. The bobbin on its back came out of a wall.
t = sheet.tile("steel", 40, 8)
t.fill("4d5358", "8f979a", "d6dad4", lambda u, v: 0.9 - 1.1 * abs(v - 0.35), blotch=0.12)
t.flecks(10, ["7a5a44", "5c4638"], 1, 0.7)
t = sheet.tile("wood", 40, 16)
t.fill("4f3c2c", "8a6c4c", "b89670", lambda u, v: 0.6 + 0.2 * sin(v * tau * 2), blotch=0.2)
for y in (3, 8, 12):
    t.line([(0, y), (39, y + 1)], "5d4633")
t = sheet.tile("rags", 32, 24)
t.fill("3a3034", "6f5a55", "9b8071", lambda u, v: 0.5 + 0.35 * sin(v * tau * 3), blotch=0.2)
for y, col in ((2, "8a4a40"), (7, "5a7480"), (12, "a99a78"), (17, "5b5a78"), (21, "7f6a4c")):
    t.rect(0, y, 32, 3, col, 0.75)
t = sheet.tile("end", 16, 16)
t.fill("4f3c2c", "8a6c4c", "b89670", lambda u, v: 0.8 - 1.2 * abs(math.hypot(u - 0.5, v - 0.5) - 0.35), blotch=0.1)
t.oval(5, 5, 10, 10, "241c1a")
t = sheet.tile("tassel", 16, 24)
t.fill("6c3a34", "a4594b", "cf8a72", lambda u, v: 0.6 + 0.4 * sin(u * tau * 4), blotch=0.1)
t.fray(12, "bottom", 1)
t = sheet.tile("glow", 8, 8)
t.fill("d9482b", "d9482b", "ff8a5a", lambda u, v: 0.5, blotch=0.1)
sheet.save(here, "Tatter")
