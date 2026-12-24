"""Paint the Shuttlejaw: a boxwood shuttle worn by other people's hands, limewashed clinker planks, damp pale flesh."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, cos, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(23)
ink = "1c191c"

# Half the shuttle from outside: hinge at the left, point at the right, the seam along the top and bottom edges.
t = sheet.tile("shell", 128, 64)
t.fill("544a42", "a89a7d", "d8cdb0", lambda u, v: 0.60 + 0.24 * sin(v * 3.14159) - 0.20 * max(0, 0.16 - u) * 5, blotch=0.16)
for k in range(46):
    y = t.rand.randrange(64)
    x = t.rand.randrange(-20, 120)
    c = t.rand.choice(("8d7a5a", "8d7a5a", "75634b", "e8dab4"))
    for i in range(t.rand.randrange(12, 60)):
        t.put(x + i, y + round(1.6 * sin((x + i) * 0.055 + 1)), c, 0.62)
for y in (0, 1, 62, 63):
    t.rect(0, y, 128, 1, "4a3c33", 0.8)
t.rect(0, 2, 128, 1, "e9dcb6", 0.6)
# Iron point, riveted on.
for x in range(98, 128):
    for y in range(64):
        k = 0.5 + 0.5 * sin(y / 64 * 3.14159) + t.rand.uniform(-0.1, 0.1)
        t.put(x, y, ("3d3c3f", "5c5a59", "7f7b74", "a39c8c")[min(3, int(k * 3.4))])
t.rect(98, 0, 1, 64, ink)
t.rect(99, 0, 1, 64, "b0a896")
for y in (12, 31, 50):
    t.rect(103, y, 2, 2, "c9bfa6")
    t.rect(103, y + 2, 3, 1, ink)
t.smudge(100, 48, 8, 10, "7c4b34", 0.5)
# A maker's stamp nobody can read, and scratches from the wrong side of a mouth.
t.rect(44, 40, 22, 11, "6b5942", 0.55)
for x in range(46, 65, 3):
    t.rect(x, 42 + (x * 7) % 3, 1, 6 - (x * 5) % 3, "3f332c")
t.rect(45, 41, 20, 1, "c9b88f")
for x, y, n in ((70, 15, 13), (74, 18, 11), (79, 14, 8), (30, 20, 7)):
    for i in range(n):
        t.put(x + i, y - i // 3, "e6d9b8", 0.75)
        t.put(x + i, y + 1 - i // 3, "5b4b3f", 0.8)
t.smudge(14, 32, 13, 22, "3a322e", 0.6)
t.flecks(40, ["6f5e47", "e4d6ae", "7d8a72"], 1, 0.6)

# Clinker planks: gunwale at the top, keel at the bottom.
t = sheet.tile("plank", 128, 64)
t.fill("3f433d", "8b907f", "c3c5ae", lambda u, v: 0.72 - 0.42 * v, blotch=0.24, grain=0.06)
for i, y in enumerate((12, 24, 37, 50)):
    t.rect(0, y - 2, 128, 1, "c9cab2", 0.55)
    t.rect(0, y, 128, 1, "252524", 0.9)
    t.rect(0, y + 1, 128, 1, "3c3e3a", 0.7)
    for x in range(5 + i * 3 % 7, 128, 15):
        t.rect(x, y - 3, 2, 2, "5a4a3d")
        for d in range(t.rand.randrange(3, 9)):
            t.put(x + (d % 3 == 2), y + 1 + d, "6d5746", 0.6)
t.rect(0, 0, 128, 2, "d6d4ba", 0.9)
t.rect(0, 2, 128, 2, "4a4a44", 0.9)
for k in range(60):
    x, y, n = t.rand.randrange(128), t.rand.randrange(64), t.rand.randrange(5, 22)
    t.rect(x, y, n, 1, t.rand.choice(("6f7467", "a9ac98", "6f7467")), 0.45)
for x, y, a, b in ((20, 52, 16, 9), (74, 56, 22, 7), (110, 44, 12, 12), (50, 30, 7, 6)):
    t.smudge(x, y, a, b, "4d6a57", 0.5)

# The roof of its mouth. Herringbone, like good cloth.
t = sheet.tile("palate", 96, 64)
t.fill("8f6a63", "d6b9a4", "f2e4cd", lambda u, v: 0.42 + 0.5 * sin(v * 3.14159) - 0.25 * max(0, 0.2 - u) * 5, blotch=0.12, grain=0.04)
for x in range(6, 92, 7):
    for d in range(26):
        s = d * 0.42
        for sgn in (-1, 1):
            t.put(x + s, 32 + sgn * d, "b98c7d", 0.75)
            t.put(x + s + 1, 32 + sgn * d, "fbf0db", 0.6)
t.rect(0, 31, 96, 2, "a87a6e", 0.6)
t.rect(0, 33, 96, 1, "f8ecd6", 0.6)
t.edges("7c4a48", 0.65, 6)

# What sits in the boat.
t = sheet.tile("deck", 64, 64)
t.fill("6a6458", "b9b196", "ddd6ba", lambda u, v: 0.5 + 0.28 * cos((u - 0.5) * 3.14159), blotch=0.2)
for y in range(5, 64, 10):
    t.rect(0, y, 64, 2, "7a7263", 0.75)
    t.rect(0, y + 2, 64, 1, "e8e2c8", 0.6)
for k in range(9):
    x, y = t.rand.randrange(64), t.rand.randrange(50)
    for d in range(14):
        t.put(x, y + d, "7d8f82", 0.6)
        x += t.rand.choice((-1, 0, 1))
t.smudge(32, 30, 8, 30, "8c7a78", 0.3)
t.edges("35302e", 0.7, 5)

t = sheet.tile("rudder", 32, 64)
t.fill("4a463c", "938a72", "c6bb98", lambda u, v: 0.62 - 0.2 * v, blotch=0.22)
for x in (8, 17, 25):
    t.rect(x, 0, 1, 64, "4a4238", 0.9)
    t.rect(x + 1, 0, 1, 64, "b9ae8d", 0.5)
for y in (8, 26):
    t.rect(0, y, 24, 5, "423e3e")
    t.rect(0, y, 24, 1, "8b857a")
    for x in (3, 11, 19):
        t.rect(x, y + 2, 2, 1, "bdb39c")
t.smudge(18, 56, 14, 10, "4d6a57", 0.55)
t.fray(3, "right", 5)

t = sheet.tile("limb", 64, 32)
t.fill("7a7565", "c6bfa6", "ebe5cd", lambda u, v: 0.6 + 0.26 * sin(v * tau), blotch=0.16)
t.rect(0, 0, 5, 32, "3b3431", 0.7)
t.rect(59, 0, 5, 32, "3b3431", 0.7)
# Splinted where it once broke.
for x in (17, 19, 21, 23, 44, 46):
    t.rect(x, 0, 1, 32, "5c4a3f")
    t.rect(x + 1, 0, 1, 32, "f0e9d0", 0.7)
for k in range(9):
    t.rect(t.rand.randrange(6, 50), t.rand.randrange(32), t.rand.randrange(5, 13), 1, "9a927c", 0.6)
t.smudge(40, 20, 12, 5, "6f8a77", 0.4)
t.flecks(30, ["8c8570", "f3ecd6"], 1, 0.6)
t = sheet.tile("joint", 32, 32)
t.fill("131114", "29242a", "463f44", lambda u, v: 0.42 + 0.22 * sin(u * tau), blotch=0.3)
for y in (5, 14, 23):
    t.rect(0, y, 32, 1, "0f0d10")
    t.rect(0, y + 1, 32, 1, "5c5357", 0.8)
# Wound bobbin for the tail, spindle running left to right.
t = sheet.tile("bobbin", 64, 32)
t.fill("5e5340", "a3936f", "d2c296", lambda u, v: 0.5 + 0.3 * sin(u * 64 * 1.7 + v * 1.2), blotch=0.16)
t.rect(0, 0, 9, 32, "6f5b45")
t.rect(9, 0, 1, 32, ink)
t.rect(55, 0, 9, 32, "6f5b45")
t.rect(54, 0, 1, 32, ink)
t.rect(1, 0, 1, 32, "b59f77")
t.rect(62, 0, 1, 32, "b59f77")
t.flecks(14, ["4d6a57", "e3d6ad"], 3, 0.6)
t = sheet.tile("bone", 32, 32)
t.fill("756a58", "c9bd9d", "efe6cb", lambda u, v: 0.75 - 0.6 * v, blotch=0.12)
t = sheet.tile("teeth", 64, 32)
# Eight threads, stiffened with something, sharpened to points. Root along the top.
for x in range(64):
    k, n = x % 8, x // 8
    long = (30, 22, 31, 18, 29, 24, 31, 20)[n]
    for y in range(32):
        half = 3.4 * (1 - y / long) ** 0.8 if y < long else 0
        c = ("7b5a52" if y < 4 else "f4ecd4" if k < 4 else "bfae90") if (y + k) % 5 else "9c8b70"
        t.put(x, y, c)
        if abs(k - 3.5) > half:
            t.cut(x, y)

t = sheet.tile("eye", 32, 32)
t.fill("8d8a78", "d9d6bf", "f7f4e0", lambda u, v: 0.8 - 0.5 * v, blotch=0.08, grain=0.03)
t.poly([(15, 4), (18, 10), (18, 22), (15, 28), (13, 22), (13, 10)], "19151a")
t.rect(10, 8, 3, 4, "ffffff")
for a in range(40):
    x, y = 15.5 + 15 * sin(a * tau / 40), 15.5 + 15 * cos(a * tau / 40)
    t.put(x, y, "3a3130")
    t.put(x * 0.94 + 0.9, y * 0.94 + 0.9, "7d6a5c", 0.7)
t = sheet.tile("gum", 32, 32)
t.fill("2f1516", "5f2a28", "8b4a40", lambda u, v: 0.4 + 0.3 * sin(u * tau * 2), blotch=0.25)
t = sheet.tile("glow", 32, 32)
t.fill("b5301d", "d9482b", "ff8a52", lambda u, v: 0.45 + 0.25 * sin(u * tau * 3), blotch=0.2)
t = sheet.tile("strand", 16, 32)
t.fill("a99c84", "e2d8bd", "fffaf0", lambda u, v: 0.7, blotch=0.1)
# The bobbin it was born with, still wound: diagonal turns, a rosy core, a brass tip.
t = sheet.tile("pirn", 64, 32)
t.fill("a98a7a", "e0ceb0", "faf1da", lambda u, v: 0.55 + 0.42 * sin((u * 9 + v * 3) * tau), blotch=0.1, grain=0.04)
for k in range(5):
    t.smudge(8 + k * 12, t.rand.randrange(6, 26), 6, 4, "c98d80", 0.4)
t.rect(0, 0, 4, 32, "6d4a40")
t.rect(56, 0, 8, 32, "8a7046")
t.rect(56, 0, 1, 32, "3a2f28")
t.rect(59, 0, 1, 32, "cbb27c")
t = sheet.tile("iron", 32, 32)
t.fill("2c2b2e", "5a5856", "938d80", lambda u, v: 0.6 - 0.4 * v, blotch=0.25)
t.flecks(12, ["7c4b34", "b0a896"], 3, 0.7)
t = sheet.tile("moss", 32, 32)
t.fill("2f4038", "56725e", "8ba184", None, blotch=0.35, grain=0.15)
sheet.save(here, "Shuttlejaw")
