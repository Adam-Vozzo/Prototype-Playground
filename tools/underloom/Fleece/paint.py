"""Paint the Fleece: wool the colour of the drift it lies in, a felt face, and two things other people left on it."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, cos, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(83)


def curls(t, n, size, dark, light, a=0.8):
    """Locks: a hook of shade with a lit back, all combed much the same way. Wraps round both ways."""
    for _ in range(n):
        x, y = t.rand.uniform(0, t.w), t.rand.uniform(0, t.h)
        r = t.rand.uniform(*size)
        lean = t.rand.gauss(0.5, 0.35)
        for k in range(int(r * 3.2)):
            q = k / (r * 3.2)
            b = lean + q * 3.6
            px, py = x + sin(b) * r * (1 - q * 0.45), y - cos(b) * r * (1 - q * 0.45)
            t.put(px % t.w, py % t.h, dark, a * (0.45 + 0.55 * q))
            t.put((px - 1) % t.w, (py - 1) % t.h, light, a * (0.9 - 0.5 * q))


# Flank: tight curls, blue in the hollows.
t = sheet.tile("wool", 96, 96)
t.fill("a29cae", "cfcac8", "f1ece0", lambda u, v: 0.56, blotch=0.26, grain=0.04)
curls(t, 110, (3, 7), "8f899f", "faf5e8", 0.62)
t.flecks(30, ["b9a88f", "a99a86"], 3, 0.4)
# The top: wind has been at it. Hardly a curl to be seen, which is the point.
t = sheet.tile("crust", 96, 56)
t.fill("b9b4bf", "e2ded6", "f9f5ea", lambda u, v: 0.62 + 0.14 * sin(v * tau * 3 + 1.4 * sin(u * tau)), blotch=0.16, grain=0.03)
curls(t, 26, (3, 6), "b0abb8", "fbf8ee", 0.45)
for k in range(24):
    x, y, n = t.rand.randrange(96), t.rand.randrange(56), t.rand.randrange(5, 16)
    for i in range(n):
        t.put((x + i) % 96, (y + int(1.5 * sin(i * 0.3 + k))) % 56, "fdfaf0", 0.6)
# Skirts: long locks, hanging.
t = sheet.tile("locks", 128, 40)
t.fill("9d97a8", "d3cecb", "f5efe2", lambda u, v: 0.84 - 0.42 * v + 0.2 * sin(u * tau * 11 + 2 * sin(v * 5)), blotch=0.2, grain=0.04)
for x in range(0, 128, 6):
    o = t.rand.uniform(0, 6)
    for y in range(40):
        t.put((x + 2.4 * sin(y * 0.26 + o)) % 128, y, "8d8799", 0.5)
        t.put((x + 2 + 2.4 * sin(y * 0.26 + o)) % 128, y, "f8f2e4", 0.4)
t.fray(17, "bottom", 3)
# The same, with the weather still on them: where the smooth top runs out.
t = sheet.tile("drip", 128, 32)
t.fill("b9b4bf", "e2ded6", "f9f5ea", lambda u, v: 0.8 - 0.3 * v + 0.12 * sin(u * tau * 9 + 2 * sin(v * 4)), blotch=0.14, grain=0.03)
for x in range(0, 128, 8):
    o = t.rand.uniform(0, 6)
    for y in range(12, 32):
        t.put((x + 2.4 * sin(y * 0.26 + o)) % 128, y, "aaa4b2", 0.45)
t.fray(13, "bottom", 2)
# Wisps on the crown and the head.
t = sheet.tile("wisp", 32, 40)
t.fill("aaa4b2", "d8d3cd", "f8f3e6", lambda u, v: 0.6 + 0.3 * sin(u * tau * 3 + v * 4), blotch=0.2)
t.fray(20, "top", 1)
t.fray(4, "left", 2)
t.fray(4, "right", 2)
t = sheet.tile("under", 48, 32)
t.fill("2c2833", "4a4350", "6a6170", lambda u, v: 0.4, blotch=0.4)

# Face, laid on round the head: the middle of the tile is the bridge of the nose, brow at the top, lip at the bottom.
t = sheet.tile("face", 96, 64)
t.fill("55495a", "857480", "a99799", lambda u, v: 0.66 - 0.4 * abs(u - 0.5) * 2 + 0.1 * v, blotch=0.16, grain=0.04)
t.smudge(48, 56, 30, 20, "d2c1b3", 0.9)
t.smudge(48, 30, 8, 26, "b7a5a4", 0.7)
for s in (-1, 1):
    t.smudge(48 + s * 19, 33, 11, 9, "4a3d4a", 0.5)
    t.line([(48 + s * 14, 63), (48 + s * 20, 59), (48 + s * 26, 53)], "57434f")
t.flecks(24, ["b7a4a2", "6a5965"], 2, 0.35)
t = sheet.tile("snout", 48, 40)
t.fill("a18c8c", "cfbeb1", "e2d3c4", lambda u, v: 0.62 - 0.3 * v, blotch=0.14, grain=0.03)
for s in (-1, 1):
    t.poly([(24 + s * 6, 12), (24 + s * 12, 9), (24 + s * 14, 12), (24 + s * 10, 16)], "4a3540")
    t.put(24 + s * 8, 11, "f1e4d6")
    for k in range(8):
        t.put(24 + s * t.rand.uniform(6, 17), t.rand.uniform(20, 28), "9a8588", 0.7)
t.line([(24, 14), (24, 25)], "8b7278")
t.line([(24, 26), (18, 30), (8, 29), (0, 24)], "57434f")
t.line([(24, 26), (30, 30), (40, 29), (47, 24)], "57434f")
t = sheet.tile("eye", 24, 24)
t.fill("0f0a10", "211820", "55424c", lambda u, v: 0.16 + 1.1 * max(0, v - 0.5), blotch=0.05, grain=0.02)
t.line([(5, 18), (9, 21), (15, 21), (19, 18)], "9a7f80")
t.rect(6, 5, 6, 6, "f8f0dc")
t.rect(15, 14, 3, 3, "b59da0")
t = sheet.tile("lid", 32, 16)
t.fill("76656f", "a8969a", "cdbdb4", lambda u, v: 0.7 - 0.3 * v, blotch=0.14)
t.rect(0, 13, 32, 3, "2f222c")
for x in range(2, 32, 4):
    t.put(x, 12, "2f222c")
t = sheet.tile("ear", 32, 48)
t.fill("4d414e", "77666f", "9c898c", lambda u, v: 0.62 - 0.3 * v, blotch=0.2, streak=0.12)
t.smudge(16, 22, 8, 20, "b39a97", 0.55)
t.fray(3, "left", 3)
t.fray(3, "right", 3)
t = sheet.tile("leg", 48, 48)
t.fill("231e27", "3b333e", "5c515d", lambda u, v: 0.55 + 0.2 * sin(u * tau), blotch=0.3, streak=0.14)
for y in (12, 26, 39):
    for x in range(48):
        t.put(x, y + 1.2 * sin(x * 0.5), "1a161d", 0.7)
        t.put(x, y + 1 + 1.2 * sin(x * 0.5), "6f6370", 0.5)
t = sheet.tile("sole", 48, 24)
t.fill("4b414c", "7f7078", "a89799", lambda u, v: 0.75 - 0.5 * v, blotch=0.2)
for x in (20, 29):
    t.line([(x, 11), (x, 20)], "4a3f4b", 1)
t.smudge(24, 23, 30, 4, "c9c3bd", 0.7)

# Somebody darned it once. Somebody else was combing it when it stood up and left.
t = sheet.tile("darn", 48, 48)
t.fill("4f6272", "6d8291", "93a4ab", lambda u, v: 0.5, blotch=0.2, grain=0.03)
for y in range(0, 48, 4):
    for x in range(0, 48, 4):
        t.put(x + (y // 4 % 2) * 2, y, "42525f")
        t.put(x + 1 + (y // 4 % 2) * 2, y + 1, "a9b8bc")
for k in range(3):
    c = 8 + k * 16
    for d in range(6):
        for s in (-1, 1):
            for r in (-1, 1):
                t.rect(c + s * d - 0.5, 23.5 + r * (6 - d), 2, 2, "d9cfae")
t.rect(0, 9, 48, 2, "8d5a4c", 0.9)
t.rect(0, 37, 48, 2, "8d5a4c", 0.9)
for k in range(0, 48, 6):
    for x, y in ((k, 0), (k, 46), (0, k), (46, k)):
        t.rect(x, y, 2 if y in (0, 46) else 4, 4 if y in (0, 46) else 2, "e4dabb")
t = sheet.tile("board", 48, 32)
t.fill("71563f", "a17f58", "c9a877", lambda u, v: 0.6 + 0.2 * cos(v * tau), blotch=0.2, streak=0.05)
for k in range(12):
    x, y = t.rand.randrange(48), t.rand.randrange(32)
    t.rect(x, y, t.rand.randrange(6, 18), 1, "7e6145", 0.5)
t.line([(17, 13), (20, 19), (24, 13), (28, 19), (31, 13)], "5a4030")
t = sheet.tile("wires", 32, 16)
for x in range(0, 32, 2):
    for y in range(16):
        t.put(x + (1 if y > 9 else 0), y, "a7a39a" if y < 9 else "6b6870")
t.rect(0, 0, 32, 2, "5d4636")
sheet.save(here, "Fleece")
