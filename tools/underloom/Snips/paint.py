"""Paint the Snips: tailor's shears, a pillowcase that has been washed too often, and two buttons that don't match."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, cos, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(37)
ink = "1d1a20"

# Wing cloth. Top edge is sewn round the wires, bottom edge is a hem coming undone.
t = sheet.tile("linen", 128, 96)
t.fill("8b858a", "cbc4bb", "f2ebdc", lambda u, v: 0.66 - 0.18 * v + 0.10 * sin(u * tau * 4), blotch=0.2, streak=0.1, grain=0.035)
for y in range(0, 96, 2):
    for x in range((y // 2) % 2, 128, 2):
        t.put(x, y, "8d8688", 0.14)
# A blue laundry stripe and somebody's number.
for x, w in ((17, 2), (21, 1), (101, 2), (105, 1)):
    t.rect(x, 0, w, 96, "6e7d8f", 0.75)
for x, y, a, b in ((50, 70, 16, 12), (112, 36, 10, 16), (30, 26, 10, 8)):
    t.smudge(x, y, a, b, "8d7a5c", 0.35)
for i, bits in enumerate(((1, 1, 1, 0, 1, 1, 1), (0, 1, 0, 1, 1, 0, 1), (1, 1, 0, 1, 0, 1, 1))):
    for k, on in enumerate(bits):
        if on:
            t.rect(62 + i * 5 + (k % 2) * 2, 16 + k, 2, 1, "6b3f47", 0.85)
# A patch, sewn on in a hurry.
t.rect(70, 44, 21, 19, "938494")
for y in range(44, 63, 2):
    t.rect(70, y, 21, 1, "a598a4", 0.6)
for k in range(5):
    for x0, y0, dx, dy in ((69 + k * 5, 42, 1, 4), (70 + k * 5, 61, -1, 4), (68, 46 + k * 4, 4, 1), (89, 45 + k * 4, 4, -1)):
        t.line([(x0, y0), (x0 + dx, y0 + dy)], "3b2f3a")
t.rect(0, 0, 128, 3, "4b454e", 0.75)
for x in range(0, 128, 5):
    t.rect(x, 1, 3, 1, "e9e0cc")
t.rect(0, 80, 128, 1, "6a636b", 0.8)
for x in range(1, 128, 6):
    t.rect(x, 82, 4, 1, "4b3c48")
t.fray(9, "bottom", 3)
for x in range(0, 128, 7):
    if t.rand.random() < 0.55:
        for y in range(84, 96):
            t.put(x, y, "cfc6b6")

# Shears.
t = sheet.tile("blade", 128, 32)
t.fill("4b4d54", "9a9b98", "d8d6c9", lambda u, v: 0.44 + 0.42 * v, blotch=0.16)
t.rect(0, 25, 128, 1, "3f4148")
t.rect(0, 26, 128, 6, "e6e4d8", 0.75)
for k in range(24):
    x, y, n = t.rand.randrange(128), t.rand.randrange(3, 24), t.rand.randrange(4, 16)
    t.rect(x, y, n, 1, t.rand.choice(("6a6b70", "c9c7bb")), 0.5)
for x, y, a, b in ((6, 10, 11, 9), (30, 4, 9, 5), (74, 3, 12, 4), (108, 8, 7, 5)):
    t.smudge(x, y, a, b, "80503a", 0.6)
for k in range(5):  # maker's leaves
    t.line([(14 + k * 5, 18), (17 + k * 5, 13)], "4b4d54")
    t.line([(15 + k * 5, 18), (18 + k * 5, 13)], "e1dfd2")
t.rect(0, 0, 128, 1, "35363c")
t = sheet.tile("enamel", 64, 32)
t.fill("141318", "2b2a33", "565463", lambda u, v: 0.42 + 0.34 * sin(v * tau), blotch=0.18)
for k in range(9):
    x, y = t.rand.randrange(60), t.rand.randrange(28)
    t.smudge(x, y, 3, 2, t.rand.choice(("85807a", "80503a")), 0.8)
t = sheet.tile("screw", 32, 32)
t.fill("6b5a3e", "ab905c", "dcc58c", lambda u, v: 0.75 - 0.5 * v, blotch=0.1)
t.edges("3a3027", 0.8, 3)
t.line([(9, 23), (23, 9)], "2b2422", 3)
t.line([(10, 24), (24, 10)], "e9d7a4", 1)

t = sheet.tile("face", 64, 48)
t.fill("7a6e77", "c2b5b2", "e8dccf", lambda u, v: 0.76 - 0.5 * v - 0.4 * abs(u - 0.5), blotch=0.12, grain=0.04)
for s in (-1, 1):
    t.smudge(32 + s * 13, 19, 10, 9, "6f5563", 0.6)
t.line([(26, 38), (29, 41), (35, 41), (38, 37)], "43303a")
t.poly([(28, 40), (30, 36), (31, 41)], "f2ead4")
t.poly([(34, 41), (35, 37), (37, 40)], "f2ead4")
for k in range(5):
    t.rect(31, 3 + k * 5, 2, 2, "6b3f47")
t = sheet.tile("felt", 64, 48)
t.fill("6f6772", "b9adb0", "e0d5cb", lambda u, v: 0.62 - 0.3 * v, blotch=0.2, grain=0.05)
t.flecks(46, ["cfc4bc", "7c7280"], 3, 0.45)
for y in range(2, 48, 6):
    t.line([(30, y), (34, y + 3)], "6b3f47")

# A horn button and a bone one.
for name, a, b, c, d in (("horn", "33262a", "6b4a3c", "a87f5a", "1a1417"), ("bone", "8a7f6d", "d7ccb0", "f7f0da", "2b2226")):
    t = sheet.tile(name, 32, 32)
    t.fill(a, b, c, lambda u, v: 0.85 - 0.6 * v, blotch=0.16)
    for k in range(64):
        x, y = 15.5 + 11 * sin(k * tau / 64), 15.5 + 11 * cos(k * tau / 64)
        t.put(x, y, a)
        t.put(x + 0.9, y + 0.9, c, 0.8)
    for x in (11, 18):
        for y in (11, 18):
            t.rect(x, y, 3, 3, d)
    t.line([(12, 12), (19, 19)], "8f2f3c", 2)
    t.line([(19, 12), (12, 19)], "7a2733", 2)
    t.edges(a, 0.7, 3)
t = sheet.tile("peg", 32, 32)
t.fill("6d5a45", "b59c74", "e0cda0", lambda u, v: 0.62 - 0.2 * v, blotch=0.14, streak=0.2)
t.rect(0, 11, 32, 1, "3c332e")
t.rect(0, 13, 32, 1, "8b8a88")
t.rect(0, 14, 32, 1, "3c332e")
t.rect(0, 16, 32, 1, "8b8a88")
t.rect(0, 17, 32, 1, "3c332e")
t = sheet.tile("tape", 96, 16)
t.fill("8f7a4c", "cdb77e", "eadba9", None, blotch=0.1)
for x in range(0, 96, 4):
    t.rect(x, 0, 1, 9 if x % 16 == 0 else 5, "3a2d2b")
for x in range(9, 96, 16):
    t.rect(x, 9, 2, 5, "7a2733")
t.rect(90, 0, 6, 16, "8b8a88")
t = sheet.tile("joint", 32, 32)
t.fill("131116", "29252d", "474250", lambda u, v: 0.42 + 0.22 * sin(u * tau), blotch=0.3)
t = sheet.tile("wire", 32, 32)
t.fill("38363c", "6f6c6c", "b1ab9f", lambda u, v: 0.5 + 0.3 * sin(u * tau), blotch=0.14)
for y in (7, 8, 22, 23):
    t.rect(0, y, 32, 1, "2a262d")
t = sheet.tile("glow", 32, 32)
t.fill("b5301d", "d9482b", "ff8a52", lambda u, v: 0.45 + 0.25 * cos(u * tau * 3), blotch=0.2)
sheet.save(here, "Snips")
