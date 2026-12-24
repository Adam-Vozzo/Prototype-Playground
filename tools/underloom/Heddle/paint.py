"""Paint the Heddle: pale loom timber, felt, and the piece of cloth it has been working on for longer than anyone remembers."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, cos, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(59)

# The deck. Four centuries of one weaver's moods, front to back, then moss.
t = sheet.tile("cloth", 96, 96)
t.fill("7d7264", "b5a88d", "d8cdaf", lambda u, v: 0.55 + 0.1 * sin(v * tau * 2), blotch=0.2, grain=0.04)
bands = ((4, 7, "5f6c7c"), (13, 2, "7d5a50"), (17, 2, "7d5a50"), (25, 11, "8c9a86"), (41, 3, "5f6c7c"), (47, 1, "4b414b"), (56, 9, "9b8096"), (70, 2, "5f6c7c"), (75, 6, "b98f5a"), (87, 2, "7d5a50"))
for y, h, c in bands:
    t.rect(0, y, 96, h, c, 0.72)
for k in range(24):  # a row of diamonds, then a row of birds that are mostly diamonds
    for d in range(3):
        t.put(k * 4 + d, 30 - d, "e6dcc0")
        t.put(k * 4 + d, 30 + d, "e6dcc0")
        t.put(k * 4 + 1, 58 + d * 2, "e6dcc0", 0.8)
for y in range(0, 96):
    for x in range((y % 2), 96, 2):
        t.put(x, y, "3f3840", 0.11)
for x, y, a, b in ((14, 70, 17, 14), (80, 20, 15, 18), (62, 88, 22, 9), (6, 12, 8, 12)):
    t.smudge(x, y, a, b, "71835f", 0.8)
    for k in range(26):
        t.put(x + t.rand.gauss(0, a * 0.45), y + t.rand.gauss(0, b * 0.45), t.rand.choice(("a7b583", "56694d", "c9cf9f")), 0.9)
t.rect(0, 0, 2, 96, "e2d7b8", 0.8)
t.rect(94, 0, 2, 96, "e2d7b8", 0.8)

t = sheet.tile("fringe", 96, 24)
t.fill("7d7264", "b5a88d", "ddd2b4", lambda u, v: 0.75 - 0.35 * v, blotch=0.2, streak=0.2)
t.rect(0, 5, 96, 2, "5f6c7c", 0.8)
t.rect(0, 9, 96, 1, "7d5a50", 0.8)
t.fray(12, "bottom", 2)

# Timber: long grain, wear on the edges, peg holes.
t = sheet.tile("wood", 128, 32)
t.fill("7b7468", "bfb5a0", "e6dfca", lambda u, v: 0.6 + 0.24 * sin(v * tau + 0.6), blotch=0.2, grain=0.04)
for k in range(30):
    x, y, n = t.rand.randrange(-10, 120), t.rand.randrange(32), t.rand.randrange(10, 40)
    t.rect(x, y, n, 1, t.rand.choice(("9f927a", "a99b80", "f3eacf")), 0.45)
for x in (22, 38, 54, 70, 86):
    t.rect(x, 15, 3, 3, "3a302d")
    t.rect(x, 18, 3, 1, "f6eed4")
for x in (3, 116):
    for k in range(4):
        t.rect(x + k * 2, 0, 1, 32, "5b4c44")
        t.rect(x + k * 2 + 1, 0, 1, 32, "d9c9a4", 0.6)
for x, y, a, b in ((98, 6, 14, 5), (40, 27, 18, 4), (10, 12, 8, 6)):
    t.smudge(x, y, a, b, "7f9079", 0.45)
# The lower leg: turned like a chair's, painted once.
t = sheet.tile("stilt", 128, 32)
t.fill("877b68", "d2c6a8", "f3ead0", lambda u, v: 0.62 + 0.22 * sin(v * tau + 0.6), blotch=0.16, grain=0.04)
for x, w, c in ((8, 5, "6b7788"), (15, 1, "4a3f44"), (52, 1, "4a3f44"), (55, 9, "6b7788"), (66, 1, "4a3f44"), (96, 3, "7d5a50"), (101, 1, "4a3f44")):
    t.rect(x, 0, w, 32, c, 0.78)
for k in range(70):
    t.put(t.rand.randrange(6, 104), t.rand.randrange(32), "efe5c9", 0.8)  # paint worn through
t.rect(112, 0, 16, 32, "9b8f7a", 0.7)
for x in range(113, 128, 3):
    t.rect(x, 0, 1, 32, "544740")
t.smudge(120, 16, 14, 22, "6d6a5c", 0.35)

t = sheet.tile("sound", 96, 48)
t.fill("6b5d4c", "a8926f", "d3bd92", lambda u, v: 0.5 + 0.3 * cos(v * tau), blotch=0.18, streak=0.16)
for x in (24, 60):
    t.oval(x - 8, 6, x + 8, 17, "241c1f")
    t.oval(x - 8, 30, x + 8, 41, "241c1f")
    for y in (6, 30):
        t.line([(x - 5, y + 11), (x + 5, y + 11)], "e6d3a4")
t.rect(0, 23, 96, 2, "5b4c44")

t = sheet.tile("roll", 64, 32)
t.fill("6f6558", "ab9e85", "d5caac", lambda u, v: 0.5 + 0.3 * sin(v * tau * 2), blotch=0.18, streak=0.12)
for y in range(0, 32, 4):
    t.rect(0, y, 64, 1, "6a5e55", 0.7)
for x, w, c in ((6, 3, "5f6c7c"), (20, 1, "7d5a50"), (44, 5, "5f6c7c"), (55, 1, "7d5a50")):
    t.rect(x, 0, w, 32, c, 0.6)
t = sheet.tile("cog", 32, 32)
t.fill("594b3f", "8c7655", "bfa677", lambda u, v: 0.75 - 0.5 * v, blotch=0.18)
for k in range(40):
    t.put(15.5 + 9 * sin(k * tau / 40), 15.5 + 9 * cos(k * tau / 40), "3f3228")
t.oval(11, 11, 20, 20, "2b2324")
t.oval(13, 12, 17, 16, "d9bd84")

t = sheet.tile("felt", 64, 48)
t.fill("645b66", "a69a9f", "d3c8c0", lambda u, v: 0.66 - 0.3 * v, blotch=0.22, grain=0.05)
t.flecks(50, ["d9cec4", "7b707c"], 3, 0.45)
t = sheet.tile("sole", 48, 32)
t.fill("5a525c", "958a90", "c4b9b2", lambda u, v: 0.8 - 0.65 * v, blotch=0.2, grain=0.05)
for x in range(0, 48, 6):
    t.line([(x, 5), (x + 3, 9)], "4b3f49")
    t.line([(x + 3, 9), (x + 6, 5)], "4b3f49")
t.smudge(24, 30, 30, 5, "6d6a5c", 0.6)

# Long face, seen from the side: brow at the left, nose at the right.
t = sheet.tile("face", 64, 32)
t.fill("6a5f69", "b3a6a6", "e0d5c8", lambda u, v: 0.72 - 0.5 * v + 0.1 * u, blotch=0.16, grain=0.04)
t.smudge(18, 13, 12, 8, "8b7480", 0.5)
t.smudge(60, 18, 11, 14, "8a6f74", 0.6)
t.line([(38, 25), (46, 27), (56, 26), (63, 23)], "46343e")
t.line([(57, 13), (60, 11), (62, 13)], "3a2b35", 2)
for x in (28, 32, 36):
    t.line([(x, 17), (x + 5, 18)], "9a8a8e")
t = sheet.tile("eye", 24, 24)
t.fill("140e14", "271c25", "5a4650", lambda u, v: 0.2 + 1.0 * max(0, v - 0.45), blotch=0.06, grain=0.02)
t.line([(5, 19), (9, 21), (15, 21), (19, 19)], "8a7078")
t.rect(6, 7, 5, 5, "f4ecd8")
t.rect(15, 15, 3, 2, "a9939a")
t = sheet.tile("lid", 24, 16)
t.fill("8a7780", "bfb0af", "e0d4ca", lambda u, v: 0.7 - 0.35 * v, blotch=0.12)
t.rect(0, 14, 24, 2, "3a2b35")
t.line([(2, 8), (12, 6), (22, 8)], "8b7a80")
t = sheet.tile("lash", 24, 12)
for x in range(1, 24, 4):
    for y in range(12):
        t.put(x + (x - 12) * y * 0.02, y, "2c2229")
        if y < 6:
            t.put(x + 1 + (x - 12) * y * 0.02, y, "2c2229")
t.rect(0, 0, 24, 2, "2c2229")

t = sheet.tile("lint", 32, 64)
t.fill("8d8890", "cbc5bd", "f2ece0", lambda u, v: 0.7 - 0.3 * v + 0.2 * sin(u * tau * 3 + v * 5), blotch=0.3, grain=0.05)
t.fray(34, "bottom", 1)
t = sheet.tile("plait", 16, 32)
t.fill("6f6255", "ab9a7c", "dccba4", lambda u, v: 0.5 + 0.4 * sin(u * tau + v * tau * 4), blotch=0.1)
t = sheet.tile("string", 64, 8)
t.fill("b7a67c", "ead9a6", "fff4cc", lambda u, v: 0.6 + 0.3 * sin(u * tau * 16 + v * 6), blotch=0.05)
t = sheet.tile("eyelet", 16, 16)
t.fill("5e4c3a", "a98a56", "e2c88c", lambda u, v: 0.7 - 0.4 * v, blotch=0.1)
t = sheet.tile("clay", 32, 24)
t.fill("6b4b42", "a17868", "cba08a", lambda u, v: 0.7 - 0.5 * v, blotch=0.24, grain=0.05)
t.line([(6, 8), (10, 14), (14, 8), (18, 14), (22, 8), (26, 14)], "5a3c38")
t = sheet.tile("joint", 32, 32)
t.fill("131116", "2a252d", "4a4452", lambda u, v: 0.42 + 0.22 * sin(u * tau), blotch=0.3)
t = sheet.tile("glow", 16, 16)
t.fill("b5301d", "d9482b", "ff8a52", lambda u, v: 0.4 + 0.3 * cos(u * tau * 3), blotch=0.2)
sheet.save(here, "Heddle")
