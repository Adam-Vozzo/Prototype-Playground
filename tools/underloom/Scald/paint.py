"""Paint the Scald: pudding cloth, boiled for years, with the tide marks of every dye it has sat over."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, clamp, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(97, 256)
GORES = 8

t = sheet.tile("bag", 160, 112)  # u round it, v from the crown down to the string
t.fill("8b6a5e", "cfb39d", "f0e0ca", lambda u, v: 0.86 - 0.62 * v**1.6 + 0.08 * sin(u * tau * GORES), blotch=0.2, grain=0.035)
# Tide marks: each time it dried, it dried at a different height.
for k, (at, c, a) in enumerate(((0.52, "b27a68", 0.5), (0.63, "a2604f", 0.55), (0.76, "8a4a42", 0.6), (0.9, "6c3a3a", 0.65))):
    for x in range(160):
        y = 112 * at + 5 * sin(x / 160 * tau * (2 + k) + k * 2.1) + 2.5 * sin(x / 160 * tau * 7 + k)
        for d in range(9):
            t.put(x, y + d, c, a * (1 - d / 9) * (0.75 if (x + d) % 3 else 1))
t.flecks(70, ["f7ead7", "7a574e"], 3, 0.35)
# Seams: a welt and its stitches.
for g in range(GORES):
    x = (g + 0.5) * 160 / GORES
    for y in range(112):
        t.put(x, y, "8a6458", 0.8)
        t.put(x + 1, y, "f3e4cd", 0.5)
        if y % 5 < 2:
            t.put(x - 2, y, "64423f", 0.85)
            t.put(x + 3, y, "64423f", 0.85)
# A patch on it. Somebody cared, or was afraid.
for y in range(30, 50):
    for x in range(118, 134):
        t.put(x, y, "a58a80" if (x // 2 + y // 2) % 2 else "8c7069")
for k in range(0, 20, 3):
    t.rect(117, 30 + k, 2, 1, "f3e4cd")
    t.rect(133, 30 + k, 2, 1, "f3e4cd")
for k in range(0, 16, 3):
    t.rect(118 + k, 29, 1, 2, "f3e4cd")
    t.rect(118 + k, 49, 1, 2, "f3e4cd")

t = sheet.tile("ruffle", 96, 28)  # below the string: the corners of the cloth
t.fill("6c3f3c", "a4776a", "d2b19b", lambda u, v: 0.45 + 0.4 * sin(u * tau * 8) + 0.12 * v, blotch=0.12, grain=0.05)
t.rect(0, 0, 96, 3, "3b2628", 0.9)
for x in range(96):
    d = 3 + 5 * abs(sin(x / 96 * tau * 2)) + t.rand.randrange(0, 2)
    for y in range(int(28 - d), 28):
        t.cut(x, y)
t = sheet.tile("twine", 48, 12)
t.fill("4a3a30", "8a725a", "c6ab84", lambda u, v: 0.5 + 0.4 * sin((u * 12 + v) * tau), blotch=0.1)
t = sheet.tile("cord", 8, 48)
for y in range(48):
    for x in range(8):
        t.put(x, y, "b89c78" if (x + y) % 4 < 2 else "6f5a48")
t = sheet.tile("eye", 24, 24)
t.fill("120d10", "2c1f22", "57403c", lambda u, v: 0.7 - 0.5 * v, blotch=0.1)
t.oval(5, 4, 11, 10, "fbeedb")
t.rect(15, 15, 2, 2, "b98f7c")
t = sheet.tile("lid", 24, 16)
t.fill("7d5148", "b98774", "dcb79f", lambda u, v: 0.7 - 0.5 * v, blotch=0.1)
t.rect(0, 14, 24, 2, "4c2c2c")
t = sheet.tile("lips", 24, 24)  # pursed
t.fill("7a4440", "ad6d5f", "d39a84", lambda u, v: 0.6 - 0.2 * v, blotch=0.1)
for k in range(9):
    a = k * tau / 9
    t.line([(12 + 4 * sin(a), 12 + 4 * sin(a + tau / 4)), (12 + 10 * sin(a), 12 + 10 * sin(a + tau / 4))], "713c39")
t.oval(9, 9, 14, 14, "2a1417")
t = sheet.tile("weight", 32, 24)  # curtain weights
t.fill("37343a", "68666c", "a5a29f", lambda u, v: 0.7 - 0.4 * v, blotch=0.2, grain=0.05)
t.rect(0, 5, 32, 2, "2c2a30", 0.8)
t.rect(0, 7, 32, 1, "bdb9b1", 0.6)
t = sheet.tile("glow", 12, 24)
t.fill("7a1c12", "d9482b", "ffb37a", lambda u, v: 0.5 + 0.35 * sin(u * tau / 2) - 0.2 * abs(v - 0.5), blotch=0.1, grain=0.04)
sheet.save(here, "Scald")
