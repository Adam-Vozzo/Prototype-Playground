"""Paint the Ermine: lint for a coat, two eyes sewn shut, a nose like a rose, and a tail dipped in ink."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, cos, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(83)

# Coat: u round the body from the spine (0) to the spine again (1), v from neck to tail.
t = sheet.tile("coat", 80, 96)
t.fill("8d8894", "cfcac9", "f4efe4", lambda u, v: 0.42 + 0.4 * abs(2 * u - 1) ** 0.7 + 0.05 * sin(v * 40), blotch=0.2, streak=0.05, grain=0.05)
for _ in range(210):  # combed locks, all lying aft
    x, y = t.rand.randrange(80), t.rand.randrange(96)
    c = t.rand.choice(("fbf7ec", "fbf7ec", "a7a1aa", "8f8892"))
    for k in range(t.rand.randrange(3, 8)):
        t.put(x + (k // 3 if x < 40 else -(k // 3)), y + k, c, 0.5)
for x, y, a, b in ((40, 24, 10, 30), (40, 70, 8, 22), (16, 54, 7, 8), (68, 30, 6, 9)):
    t.smudge(x, y, a, b, "8a7f7a", 0.3)
t.flecks(30, ("8c5a4a", "5f7896", "c79a4d"), 1, 0.8)  # what it has swum through

t = sheet.tile("skirt", 64, 32)
t.fill("a9a4a8", "e2ddd6", "fbf7ec", lambda u, v: 0.75 - 0.3 * v, blotch=0.14, streak=0.3)
t.fray(12, "bottom", 2)

t = sheet.tile("ink", 48, 48)
t.fill("0e0c12", "221e28", "453e4c", lambda u, v: 0.3 + 0.3 * v, blotch=0.2, streak=0.3)

# Face, laid on from the front and wrapped back over the skull.
t = sheet.tile("face", 64, 64)
t.fill("938b93", "d6d0cc", "f6f1e6", lambda u, v: 0.78 - 0.4 * v, blotch=0.12, grain=0.04)
for s in (-1, 1):
    x = 32 + s * 15
    t.smudge(x, 24, 10, 7, "9c8790", 0.8)
    t.line([(x - 7, 25), (x + 7, 23)], "4a3740", 1)
    for k in range(-6, 7, 3):
        t.line([(x + k - 1, 21), (x + k + 1, 27)], "2c2229")
    t.line([(x + s * 8, 22), (x + s * 12, 30)], "2c2229")  # an end nobody trimmed
t.smudge(32, 56, 16, 8, "b98f8e", 0.6)

t = sheet.tile("gum", 48, 32)
t.fill("4d2027", "8c4048", "c9777a", lambda u, v: 0.4 + 0.4 * sin(u * tau * 2) * 0.5, blotch=0.2)
t = sheet.tile("nose", 32, 32)
t.fill("8a4553", "cd7f86", "f2b9b0", lambda u, v: 0.35 + 0.5 * v, blotch=0.14)
t = sheet.tile("glow", 16, 16)
t.fill("8f1f1c", "d9482b", "ffb26a", lambda u, v: 0.5, blotch=0.2)
t = sheet.tile("bone", 48, 24)
t.fill("7c6a58", "c8b795", "f3ead0", lambda u, v: 0.3 + 0.6 * u, blotch=0.12, streak=0.1)

# Hands: wool cards. A beech board, a leather sheet, and a great many wire teeth.
t = sheet.tile("board", 64, 48)
t.fill("4a3226", "8d6643", "c29a66", lambda u, v: 0.66 - 0.3 * v, blotch=0.12, streak=0.2)
t.edges("2f2220", 0.6, 2)
for x, y in ((6, 6), (56, 6), (6, 40), (56, 40)):
    t.rect(x, y, 2, 2, "d9d0b8")
t.line([(20, 24), (28, 20), (36, 26), (44, 21)], "5b3c2a")
t = sheet.tile("card", 64, 48)
t.fill("2c2226", "4d3b3a", "6d5550", lambda u, v: 0.5, blotch=0.14)
for y in range(3, 46, 4):
    for x in range(3 + (y // 4 % 2) * 2, 62, 4):
        t.put(x, y, "dcd6c6")
        t.put(x + 1, y + 1, "1a1518")
for x, y, a, b in ((20, 30, 9, 6), (46, 14, 8, 6)):
    t.smudge(x, y, a, b, "e9e3d8", 0.7)

# The lint it moves under. Same paint as the floor it is meant for.
t = sheet.tile("lint", 64, 64)
t.fill("a39ba2", "d5cec9", "f1ebe0", lambda u, v: 0.45 + 0.35 * sin(u * tau / 2), blotch=0.26, grain=0.05)
for _ in range(80):
    x, y = t.rand.randrange(64), t.rand.randrange(64)
    c = t.rand.choice(("fbf7ec", "b1a9ae", "c9c0c0"))
    for k in range(t.rand.randrange(3, 9)):
        t.put(x + k, y + int(1.5 * sin(k * 0.9 + x)), c, 0.55)
t.flecks(20, ("8c5a4a", "6e7d8f"), 1, 0.6)
sheet.save(here, "Ermine")
