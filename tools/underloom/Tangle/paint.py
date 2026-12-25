"""Paint the Tangle: hemp laid the wrong way round, a knot with something hot in it, and one thimble."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(61)

# Three plies side by side, u round the rope and v along it. The plies are turned by the model, so here they run straight.
t = sheet.tile("rope", 48, 128)


def ply(u, v):
    k = (u * 3) % 1
    return 0.12 + 0.72 * (1 - (2 * k - 1) ** 2) ** 0.6


t.fill("33261f", "8a7150", "c9b083", ply, blotch=0.12, grain=0.05)
for y in range(128):  # yarns, slanting across each ply
    for x in range(48):
        if (x - y // 2) % 4 == 0 and x % 16 not in (0, 15):
            t.put(x, y, "3b2c22", 0.3)
        elif (x - y // 2) % 4 == 2 and x % 16 in (6, 7, 8, 9):
            t.put(x, y, "e2cf9f", 0.22)
for x, y, a, b in ((10, 30, 9, 12), (34, 84, 12, 9), (22, 112, 8, 8)):
    t.smudge(x, y, a, b, "4a4a36", 0.4)
t.flecks(70, ("d9c79a", "e6d8b4", "5b4632"), 3, 0.55)

# The same hemp near the root, older and greener.
t = sheet.tile("root", 48, 64)
t.fill("241d1b", "5d5038", "93845a", lambda u, v: 0.2 + 0.5 * abs(sin(u * tau * 1.5)) - 0.1 * v, blotch=0.3, streak=0.16)
t.flecks(50, ("6d7a4a", "8f955e", "2a2420"), 4, 0.6)

# Fingers: single plies, unlaid and dirty at the tips.
t = sheet.tile("strand", 24, 96)
t.fill("4c3a2c", "a58a60", "dcc79a", lambda u, v: 0.66 - 0.36 * v + 0.2 * sin(u * tau), blotch=0.12, streak=0.2)
for y in range(0, 96, 5):
    t.line([(0, y + 3), (23, y)], "6b5239")
t.rect(0, 78, 24, 18, "2d2326", 0.55)

# Whipping: dark waxed twine.
t = sheet.tile("twine", 48, 32)
t.fill("17151c", "3b3440", "6b5d62", lambda u, v: 0.3 + 0.5 * abs(sin(v * tau * 4)), blotch=0.12)
t.rect(0, 0, 48, 1, "120f14")

# The knot, where the rope is rubbed and shines.
t = sheet.tile("knot", 64, 32)
t.fill("4a3326", "a8895c", "eed9a4", lambda u, v: 0.2 + 0.66 * sin(v * tau / 2) ** 0.8, blotch=0.1)
for x in range(64):
    for y in range(32):
        if (x + y) % 6 == 0:
            t.put(x, y, "5a4230", 0.45)

t = sheet.tile("glow", 32, 32)
t.fill("8f1f1c", "d9482b", "ffb26a", lambda u, v: 0.45 + 0.3 * sin(u * tau * 3), blotch=0.25)

t = sheet.tile("wood", 48, 48)
t.fill("3a2a24", "7c5a3e", "ab8557", lambda u, v: 0.62 - 0.3 * v, blotch=0.12, streak=0.24)
t.rect(0, 20, 48, 2, "2d211f", 0.7)
t = sheet.tile("end", 32, 32)
t.fill("33241f", "8d6a47", "bc9864", lambda u, v: 0.6, blotch=0.2)
t.oval(11, 11, 20, 20, "1c1518")

# A thimble. It fits nobody here.
t = sheet.tile("thimble", 48, 32)
t.fill("4b4a52", "9b978f", "e3dcc8", lambda u, v: 0.5 + 0.36 * sin(u * tau + 0.6), blotch=0.1)
for y in range(3, 22, 3):
    for x in range((y // 3 % 2) * 2, 48, 4):
        t.put(x, y, "38363e", 0.8)
t.rect(0, 25, 48, 2, "f0e7ce", 0.7)
t.rect(0, 28, 48, 1, "3a3840", 0.8)
t = sheet.tile("button", 16, 16)
t.fill("6b4a2f", "c79a4d", "f0d088", lambda u, v: 0.8 - 0.5 * v, blotch=0.05)
for x, y in ((5, 5), (9, 5), (5, 9), (9, 9)):
    t.rect(x, y, 2, 2, "2a1d1a")
t.edges("4a3120", 0.7, 2)
sheet.save(here, "Tangle")
