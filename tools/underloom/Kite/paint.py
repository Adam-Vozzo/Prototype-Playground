"""Paint the Kite: somebody's best tablecloth, faded where the sun has been, with a deep indigo hem."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, sin, cos, tau, mix, clamp

here = Path(__file__).resolve().parent
INDIGO, NIGHT, CREAM, OCHRE, ROSE = "46557a", "2b3350", "e9dcc0", "c08f45", "a9675c"
sheet = Sheet(91, 256)

# Wing: x runs from the leading edge back, y from the shoulder to the tip.
t = sheet.tile("wing", 128, 128)
t.fill("a99a86", "d8c8ab", "f4ead2", lambda u, v: 0.78 - 0.25 * abs(sin(v * tau * 1.5)) - 0.12 * u, blotch=0.16, grain=0.05)
for y in range(128):
    v = y / 127
    wave = 0.045 * abs(sin(v * tau * 3.5))  # the hem goes in scallops
    for x in range(128):
        u = x / 127
        if u > 0.80 - wave:
            t.put(x, y, mix(INDIGO, NIGHT, clamp((u - 0.8) * 4)), 0.95)
        elif u > 0.775 - wave:
            t.put(x, y, OCHRE, 0.9)
        elif u > 0.62 - wave * 2.2 and u < 0.645 - wave * 2.2:
            t.put(x, y, INDIGO, 0.8)
        # The tip has been dipped.
        if v > 0.86 + 0.03 * sin(u * tau * 4):
            t.put(x, y, mix(OCHRE, INDIGO, clamp((v - 0.86) * 8)), 0.9)
# Swifts, printed with a cut potato, all going the same way.
for k, (cx, cy) in enumerate(((34, 18), (58, 34), (30, 52), (54, 70), (34, 88), (56, 102))):
    for d in range(-8, 9):
        h = 2 + (8 - abs(d)) * 0.32
        x0 = cx - (abs(d) * 0.75) + 5
        for i in range(int(h) + 1):
            t.put(x0 - i, cy + d, INDIGO, 0.88)
    t.rect(cx - 6, cy - 1, 8, 2, INDIGO, 0.8)
# Seams over the spars, with the stitches showing.
for y0 in (42, 85):
    for x in range(128):
        t.put(x, y0, "8a7a68", 0.8)
        if x % 5 < 3:
            t.put(x, y0 + 1, "fbf4e2", 0.8)
            t.put(x, y0 - 2, "fbf4e2", 0.5)
t.rect(0, 0, 3, 128, NIGHT, 0.9)
for y in range(0, 128, 6):
    t.rect(3, y, 1, 3, "fbf4e2", 0.7)
for y in range(128):  # a fringe
    for x in range(int(124 + 3 * sin(y * 1.7)), 128):
        t.cut(x, y)

t = sheet.tile("back", 48, 128)
t.fill("36435f", "56668a", "8694ae", lambda u, v: 0.55 - 0.5 * abs(u - 0.5), blotch=0.18, grain=0.05)
for k in range(5):
    cy = 14 + k * 25
    for d in range(-10, 11):
        w = 10 - abs(d)
        for x in range(-w, w + 1):
            e = abs(x) + abs(d)
            t.put(24 + x, cy + d, CREAM if e > 7 else (ROSE if k % 2 else OCHRE) if e > 4 else CREAM, 0.92)
for x in (2, 45):
    for y in range(0, 128, 5):
        t.rect(x, y, 1, 3, "f4ead2", 0.75)

t = sheet.tile("face", 48, 48)
t.fill("8f8776", "cfc0a4", "f0e6cf", lambda u, v: 0.65 - 0.3 * v, blotch=0.14, grain=0.04)
for y in range(48):
    t.put(23, y, "8a7a68", 0.6)
    if y % 5 < 3:
        t.put(25, y, INDIGO, 0.7)
t = sheet.tile("eye", 24, 24)
t.fill(NIGHT, "39435f", "4d5a7c", None, blotch=0.1)
t.oval(2, 2, 21, 21, "f7efdb")
t.oval(5, 5, 18, 18, "d59a3e")
t.oval(8, 8, 15, 15, "17171d")
t.rect(9, 9, 2, 2, "fffaf0")
t = sheet.tile("beak", 16, 16)
t.fill("7a5424", "c08f45", "e8c27c", lambda u, v: 0.8 - 0.5 * v)
t = sheet.tile("spar", 16, 48)
t.fill("4a3a2c", "8a6f52", "b99a74", lambda u, v: 0.3 + 0.5 * u, streak=0.3)
t = sheet.tile("bow1", 24, 16)
t.fill("7d5a2a", "b98a45", "e0ba78", lambda u, v: 0.4 + 0.5 * abs(u - 0.5))
t = sheet.tile("bow2", 24, 16)
t.fill("9f9079", "d9caad", "f6eed8", lambda u, v: 0.4 + 0.5 * abs(u - 0.5))
t = sheet.tile("bow3", 24, 16)
t.fill("2b3350", "46557a", "7a89a8", lambda u, v: 0.4 + 0.5 * abs(u - 0.5))
t = sheet.tile("twine", 16, 24)
t.fill("8a7a5e", "cdbd98", "f2e8cb", lambda u, v: 0.5 + 0.45 * sin(v * tau * 6), grain=0.04)
sheet.save(here, "Kite")
