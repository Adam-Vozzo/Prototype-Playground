"""Paint the Shears: bombazine and crape, a mauve lining it hopes nobody notices, and tailor's steel kept very clean."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, cos, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(61)

# Wing, from above: crape. The top edge is gathered round the wire, the bottom is a ragged hem.
t = sheet.tile("crape", 128, 88)
t.fill("1c1a24", "35313f", "5b5564", lambda u, v: 0.52 - 0.22 * v + 0.16 * sin(u * tau * 7 + 1.5 * sin(v * 5)), blotch=0.22, streak=0.16, grain=0.05)
for y in range(1, 88, 3):  # the crinkle
    for x in range((y * 5) % 4, 128, 4):
        t.put(x, y, "14121a", 0.35)
        t.put(x + 1, y + 1, "6a6473", 0.22)
t.rect(0, 0, 128, 3, "17151d", 0.85)
for x in range(0, 128, 6):
    t.rect(x, 1, 3, 1, "8a8390", 0.8)
# Two bands of darker ribbon, let in, and a row of jet along them.
for y in (56, 70):
    t.rect(0, y, 128, 4, "15131b", 0.85)
    for x in range(3, 128, 8):
        t.put(x, y + 1, "a9a3ad")
        t.put(x + 1, y + 2, "4c4653")
t.fray(12, "bottom", 3)

# From below: the lining, half-mourning mauve, water-stained, with the seams showing.
t = sheet.tile("lining", 128, 72)
t.fill("4b3f52", "7c6a80", "a998a6", lambda u, v: 0.62 - 0.35 * v + 0.12 * sin(u * tau * 5), blotch=0.3, streak=0.14, grain=0.035)
for x in (21, 43, 64, 86, 107):
    t.rect(x, 0, 1, 72, "3f3446", 0.7)
    t.rect(x + 1, 0, 1, 72, "b7a6b1", 0.35)
for x, y, a, b in ((30, 50, 14, 9), (96, 34, 12, 14), (70, 16, 9, 7)):
    t.smudge(x, y, a, b, "5b4b5e", 0.45)
for k in range(26):
    t.rect(t.rand.randrange(126), t.rand.randrange(60), 2, 1, "c3b4bb", 0.4)
t.rect(0, 0, 128, 2, "2a2430")
t.rect(0, 62, 128, 2, "3a3042", 0.8)
t.fray(9, "bottom", 3)

# Bodice. u runs round it, 0.5 is the breast; v from throat to tail.
t = sheet.tile("bodice", 96, 64)
t.fill("191720", "332f3c", "5d5766", lambda u, v: 0.4 + 0.3 * sin(u * tau * 3 + 0.6) - 0.15 * v, blotch=0.14, streak=0.12)
for x in (12, 28, 67, 83):
    t.line([(x, 0), (x + (3 if x < 48 else -3), 63)], "121018")
    t.line([(x + 1, 0), (x + (4 if x < 48 else -2), 63)], "67606f")
t.rect(45, 0, 6, 64, "1a1820")
for y in range(3, 60, 7):
    t.oval(46, y, 49, y + 3, "0e0d12")
    t.put(47, y, "c9c4cb")

# The neck is in white stocking, bound with black ribbon. v goes round it, u along.
t = sheet.tile("stocking", 128, 32)
t.fill("877f86", "c9c0ba", "f0e8da", lambda u, v: 0.62 + 0.28 * cos((v - 0.5) * tau), blotch=0.14, grain=0.04)
for x in range(0, 128, 2):
    for y in range(0, 32):
        if (x // 2 + y) % 3 == 0:
            t.put(x, y, "8c848a", 0.22)
for k in range(9):  # ribbon, criss-cross
    x = k * 15 - 4
    t.line([(x, 0), (x + 16, 31)], "24202b", 2)
    t.line([(x + 16, 0), (x, 31)], "24202b", 2)
for k in range(9):
    t.rect(k * 15 + 3, 14, 3, 3, "3b3543")
t.smudge(6, 16, 14, 18, "5c545f", 0.5)

t = sheet.tile("blade", 128, 24)
t.fill("50525a", "a4a5a3", "e2e0d4", lambda u, v: 0.42 + 0.4 * v, blotch=0.12)
t.rect(0, 19, 128, 1, "43454d")
t.rect(0, 20, 128, 4, "f0eee2", 0.85)
for k in range(16):
    x, y, n = t.rand.randrange(120), t.rand.randrange(3, 18), t.rand.randrange(5, 18)
    t.rect(x, y, n, 1, t.rand.choice(("757780", "cfcdc2")), 0.45)
for k in range(9):  # an engraved willow, as on a mourning card
    x = 16 + k * 4
    t.line([(x, 5 + abs(k - 4) // 2), (x + (1 if k > 4 else -1), 15)], "5b5d66")
t.line([(32, 4), (32, 16)], "4a4c55", 2)
t.rect(0, 0, 128, 2, "33343b")
t = sheet.tile("enamel", 64, 24)
t.fill("100f15", "26242e", "6a6675", lambda u, v: 0.36 + 0.4 * sin(v * tau), blotch=0.1)
for k in range(7):
    t.smudge(t.rand.randrange(62), t.rand.randrange(22), 2, 2, "8f8b86", 0.7)
t = sheet.tile("jet", 32, 32)
t.fill("0b0a0e", "1c1a22", "3e3a46", lambda u, v: 0.7 - 0.4 * v, blotch=0.08)
for k in range(8):
    a = k * tau / 8
    t.line([(16, 16), (16 + 13 * sin(a), 16 + 13 * cos(a))], "4a4552" if k % 2 else "0a090d")
t.poly([(12, 8), (17, 7), (14, 12)], "e9e5ea")
t.edges("8f8890", 0.9, 2)

# The face: a felt cap, a widow's peak.
t = sheet.tile("cap", 48, 48)
t.fill("1a1820", "302c38", "57515f", lambda u, v: 0.6 - 0.4 * v, blotch=0.16, grain=0.05)
t.poly([(12, 48), (24, 26), (36, 48)], "cfc6bf")
t.poly([(17, 48), (24, 34), (31, 48)], "ece4d6")
for y in range(2, 26, 5):
    t.line([(23, y), (25, y + 2)], "6d6675")
# A pearl button with a hole for an eye.
t = sheet.tile("pearl", 32, 32)
t.fill("978b94", "d9cfca", "fbf5ea", lambda u, v: 0.85 - 0.5 * v, blotch=0.14)
for k in range(64):
    x, y = 15.5 + 12 * sin(k * tau / 64), 15.5 + 12 * cos(k * tau / 64)
    t.put(x, y, "85788a")
t.oval(9, 9, 22, 22, "15131a")
t.rect(12, 11, 3, 3, "f6f1e8")
t.edges("5d5363", 0.8, 3)

# Weepers: the white cuffs a widow wears, wide enough to be of use.
t = sheet.tile("cuff", 64, 32)
t.fill("9d979c", "ddd5cc", "faf4e6", lambda u, v: 0.7 - 0.2 * v + 0.18 * sin(u * tau * 4), blotch=0.1)
for x in range(0, 64, 8):
    for a, b in ((3, 24), (2, 25), (4, 25), (3, 26)):
        t.put(x + a, b, "8b8089")
for x in range(64):
    d = 3 * abs(sin(x * tau / 16))
    for y in range(int(29 + d), 32):
        t.cut(x, y)
t.rect(0, 0, 64, 2, "837a83")
t = sheet.tile("ribbon", 96, 16)
t.fill("15131b", "2b2733", "5a5463", lambda u, v: 0.45 + 0.3 * sin(u * tau * 3), blotch=0.1)
t.rect(0, 1, 96, 1, "6d6776")
t.rect(0, 14, 96, 1, "6d6776")
for y in range(16):
    for x in range(96 - 2 - abs(8 - y), 96):
        t.cut(x, y)
t = sheet.tile("wire", 32, 32)
t.fill("26242b", "55525a", "a39d9b", lambda u, v: 0.45 + 0.35 * sin(v * tau), blotch=0.14)
for x in (6, 7, 22, 23):
    t.rect(x, 0, 1, 32, "1d1b22")
t = sheet.tile("joint", 32, 16)
t.fill("0e0d12", "211f28", "4a4552", lambda u, v: 0.42 + 0.22 * sin(u * tau), blotch=0.3)
t = sheet.tile("glow", 32, 16)
t.fill("b5301d", "d9482b", "ff8a52", lambda u, v: 0.45 + 0.25 * cos(u * tau * 3), blotch=0.2)
sheet.save(here, "Shears")
