"""Paint the Mordant: undyed wool above the tide line; below it, paper white, for the game to dye."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, cos, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(61)

# What takes the dye is painted in greys, a little light: the colour is laid over it.
t = sheet.tile("hide", 64, 80)
t.fill("7f7f82", "c4c4c2", "f2f2ee", lambda u, v: 0.38 + 0.42 * abs(2 * u - 1) ** 0.8, blotch=0.3, streak=0.08, grain=0.05)
for _ in range(44):  # warts, each with its own small highlight
    x, y = t.rand.randrange(64), t.rand.randrange(80)
    r = t.rand.choice((1.3, 1.8, 2.6))
    t.oval(x - r, y - r, x + r, y + r, "a9a9ab")
    t.put(x, int(y - r * 0.4), "ffffff")
for k in range(5):  # tide marks: every vat it has been in has left one
    y0 = 8 + k * 16
    t.line([(x, y0 + 3 * sin(x * 0.21 + k * 2)) for x in range(0, 65, 4)], "98989c" if k % 2 else "b2b2b4")

t = sheet.tile("sac", 48, 48)
t.fill("9a9a98", "dededa", "ffffff", lambda u, v: 0.35 + 0.6 * v, blotch=0.16)
for k in range(7):
    x = 4 + k * 6.5
    t.line([(x, 0), (x + 3 * sin(k * 2.1), 18), (x + 5 * sin(k * 1.3), 34), (24 + (x - 24) * 0.4, 47)], "a9a9ac")

t = sheet.tile("limb", 48, 32)
t.fill("9c9c9e", "d6d6d4", "f6f6f2", lambda u, v: 0.8 - 0.35 * v, blotch=0.26, grain=0.05)

# The crest: a skein, hung along its back in loops.
t = sheet.tile("skein", 96, 48)
t.fill("a8a8aa", "dededc", "fcfcf8", lambda u, v: 0.75 - 0.5 * v, blotch=0.12)
for x in range(96):
    c = ("9a9a9e", "c0c0c2", "eeeeea", "ffffff", "dadad8", "b0b0b3")[x % 6]
    for y in range(48):
        t.put(x + int(1.6 * sin(y * 0.12 + x * 0.05)), y, c, 0.62)
for k in range(8):  # loops at the top, one longer, and daylight between them
    x0 = k * 12
    top = (3, 8, 1, 6, 10, 4, 0, 7)[k]
    for x in range(12):
        edge = top + 5.5 * (abs(x - 5.5) / 5.5) ** 2.4
        for y in range(int(edge)):
            t.cut(x0 + x, y)
        if abs(x - 5.5) > 5:
            for y in range(int(edge), 22):
                t.cut(x0 + x, y)

# From here on, its own colours.
t = sheet.tile("crown", 48, 48)
t.fill("8f8168", "d3c6a6", "f1e9d2", lambda u, v: 0.7 - 0.35 * v, blotch=0.24, grain=0.05)
for x, y, r in ((10, 10, 2), (33, 8, 2), (39, 20, 2), (16, 23, 1), (26, 15, 2)):
    t.smudge(x, y, r + 1, r + 1, "8a7a5e", 0.8)
    t.put(x, y - 1, "f8f2df")
for s in (-1, 1):  # nostrils
    t.smudge(24 + s * 4, 41, 1.6, 1.2, "4a3a34", 1)
t = sheet.tile("belly", 64, 32)
t.fill("a18d6a", "ddcfab", "f6eed6", lambda u, v: 0.55, blotch=0.22)
for k in range(6):
    t.line([(0, 3 + k * 5), (64, 4 + k * 5)], "bfae88")
t = sheet.tile("gum", 48, 32)
t.fill("5b2b2f", "a4575a", "d99a90", lambda u, v: 0.3 + 0.5 * u, blotch=0.2)
t = sheet.tile("eye", 32, 32)
t.fill("7a5a1e", "c99a3c", "f0d27c", lambda u, v: 0.75 - 0.35 * v, blotch=0.1)
t.poly([(5, 14), (27, 13), (27, 18), (5, 19)], "17131a")
t.rect(15, 11, 3, 10, "17131a")
t.rect(10, 7, 4, 3, "fff8e2")
t.rect(20, 22, 2, 2, "f6d996")
t = sheet.tile("lid", 32, 24)
t.fill("7d6f58", "bfb192", "e2d8bd", lambda u, v: 0.65 - 0.3 * v, blotch=0.2)
t.edges("5d5040", 0.7, 2)
t = sheet.tile("brass", 24, 32)
t.fill("6d4c1e", "b98a3a", "ecc877", lambda u, v: 0.7 - 0.4 * v, blotch=0.16)
t.edges("4c3416", 0.7, 2)
t.oval(9, 2, 14, 7, "241b18")
for y, w in ((12, 12), (16, 9), (20, 12), (24, 6)):
    t.line([(6, y), (6 + w, y)], "5a3d18")
t = sheet.tile("cord", 24, 16)
t.fill("4a3a30", "8c7354", "c2a67a", lambda u, v: 0.5 + 0.3 * sin(u * tau * 4), blotch=0.1)
t = sheet.tile("glow", 16, 16)
t.fill("8f1f1c", "d9482b", "ffb26a", lambda u, v: 0.5, blotch=0.2)
sheet.save(here, "Mordant")
