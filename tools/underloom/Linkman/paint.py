"""Paint the Linkman: a footman's livery, hung out on a folding clothes-horse and never taken in. Run with CPython and Pillow."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, cos, math, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(83)
BRAID = "a9a58e"


def braid(t, x0, y0, x1, y1):
    """Tarnished silver lace, two threads and a run of loops."""
    n = max(abs(x1 - x0), abs(y1 - y0))
    for k in range(n + 1):
        x, y = x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n
        side = (0, 1) if abs(x1 - x0) > abs(y1 - y0) else (1, 0)
        t.put(x, y, BRAID)
        t.put(x + side[0] * 3, y + side[1] * 3, "8b8876")
        if k % 4 < 2:
            t.put(x + side[0], y + side[1], "c4c0a6")
            t.put(x + side[0] * 2, y + side[1] * 2, "7a7766")


def eaten(t, n, big=3.4):
    """Moth: holes with a pale worn edge."""
    for _ in range(n):
        cx, cy, r = t.rand.randrange(4, t.w - 4), t.rand.randrange(4, t.h - 4), 1.2 + t.rand.random() * big
        for y in range(int(cy - r - 2), int(cy + r + 3)):
            for x in range(int(cx - r - 2), int(cx + r + 3)):
                d = math.hypot(x - cx, (y - cy) * 0.8) + t.rand.uniform(-0.4, 0.4)
                if d < r:
                    t.cut(x, y)
                elif d < r + 1.1 and 0 <= x < t.w and 0 <= y < t.h:
                    t.put(x, y, "5d6a72", 0.7)


# The coat: ink-blue broadcloth, braid down both fronts.
t = sheet.tile("coat", 88, 60)
t.fill("12161f", "27303f", "43505f", lambda u, v: 0.62 - 0.3 * v + 0.16 * sin(u * tau * 5), blotch=0.2, streak=0.12)
braid(t, 1, 0, 1, 59)
braid(t, 83, 0, 83, 59)
for y in range(9, 58, 9):
    t.line([(6, y), (13, y)], "8b8876")
    t.line([(76, y), (82, y)], "8b8876")
t.smudge(44, 12, 26, 7, "56646e", 0.3)
t.smudge(60, 46, 14, 8, "171a22", 0.5)
eaten(t, 8)
t = sheet.tile("tail", 32, 56)
t.fill("10141c", "232b39", "3b4755", lambda u, v: 0.55 - 0.25 * v + 0.15 * sin(u * tau * 2), blotch=0.22, streak=0.12)
braid(t, 1, 0, 1, 55)
eaten(t, 7, 2.8)
t.fray(8, "bottom", 2)
t = sheet.tile("lining", 32, 32)
t.fill("2c1f29", "553f4b", "7d6169", lambda u, v: 0.5 - 0.2 * v, blotch=0.2, streak=0.2)
eaten(t, 2, 2)
t = sheet.tile("sleeve", 40, 32)
t.fill("12161f", "27303f", "46535f", lambda u, v: 0.6 + 0.2 * sin(u * tau), blotch=0.2, streak=0.1)
eaten(t, 3, 2)
t = sheet.tile("cuff", 40, 16)
t.fill("2c1f29", "5a4250", "84656e", lambda u, v: 0.6 - 0.2 * v, blotch=0.15)
braid(t, 0, 1, 39, 1)
braid(t, 0, 11, 39, 11)

# The clothes-horse. Ash, gone grey, with somebody's initials on one bar.
t = sheet.tile("slat", 10, 64)
t.fill("4a4036", "81715d", "b3a184", lambda u, v: 0.62 - 0.5 * abs(u - 0.4), blotch=0.24, streak=0.3)
for y in (3, 31, 60):
    t.oval(3, y - 1, 6, y + 2, "2a241f")
    t.put(4, y, "9b8e70")
t.line([(2, 12), (2, 27)], "57493c")
t.line([(7, 36), (6, 54)], "57493c")
t = sheet.tile("rail", 40, 10)
t.fill("4a4036", "84735e", "b5a386", lambda u, v: 0.9 - 1.1 * abs(v - 0.35), blotch=0.2)
for x in range(4, 40, 11):
    t.line([(x, 0), (x + 1, 9)], "57493c")
t = sheet.tile("pin", 8, 8)
t.fill("3b3630", "7c735e", "bdb391", lambda u, v: 1 - 1.3 * math.hypot(u - 0.4, v - 0.4), blotch=0.05)

# Its face is a dolly peg.
t = sheet.tile("peg", 24, 64)
t.fill("6d5a45", "ad9672", "d9c7a0", lambda u, v: 0.72 - 0.55 * abs(u - 0.5) - 0.12 * v, blotch=0.14, streak=0.25)
for y in (15, 17):
    t.line([(0, y), (23, y)], "8a7355")
t.smudge(12, 60, 14, 6, "54452f", 0.6)
t.line([(5, 26), (6, 44)], "927a5a")
t = sheet.tile("tack", 12, 12)
t.fill("8d8a72", "d6d2b4", "f6f3da", lambda u, v: 0.95 - 0.8 * math.hypot(u - 0.42, v - 0.4), blotch=0.03, grain=0.02)
t.rect(5, 5, 2, 2, "1a161c")

# Whites, starched once.
t = sheet.tile("wig", 56, 40)
t.fill("7f7c74", "c3beb0", "ece8d9", lambda u, v: 0.66 - 0.3 * v, blotch=0.14)
for x in range(-20, 60, 4):
    pts = [(x + 3 * sin(y * 0.22 + x), y) for y in range(0, 44, 4)]
    t.line(pts, "8f8b80")
    t.line([(a + 1, b) for a, b in pts], "f2efe2")
t.smudge(14, 32, 10, 6, "8c7f66", 0.4)
t.smudge(47, 8, 6, 5, "8c7f66", 0.35)
t = sheet.tile("curl", 24, 24)
t.fill("7f7c74", "c9c4b6", "ece8d9", lambda u, v: 0.6 - 0.3 * v, blotch=0.1)
for k in range(110):
    a, r = k * 0.17, 11 - k * 0.095
    t.put(12 + r * cos(a), 12 + r * sin(a), "77736a" if k % 9 else "5c5850")
t.oval(10, 10, 13, 13, "3a3638")
t = sheet.tile("roll", 24, 24)
t.fill("7f7c74", "c9c4b6", "f0ecdd", lambda u, v: 0.62 + 0.3 * sin(u * tau), blotch=0.1)
for x in range(1, 24, 4):
    t.line([(x, 0), (x + 1, 23)], "8f8b80")
t = sheet.tile("ribbon", 16, 16)
t.fill("0f0f15", "242531", "464858", lambda u, v: 0.5 + 0.4 * sin(u * tau), blotch=0.1)
t = sheet.tile("lace", 48, 32)
t.fill("8f8a7a", "cfc9b6", "f1ecda", lambda u, v: 0.8 - 0.4 * v + 0.12 * sin(u * tau * 4), blotch=0.12)
for x in range(48):
    lobe = 27 + 4 * abs(sin(x * math.pi / 8))
    for y in range(32):
        if y > lobe:
            t.cut(x, y)
        elif y > lobe - 1.3:
            t.put(x, y, "f6f1e0")
        elif y > 13 and (x + y) % 4 == 0 and (x - y) % 4 != 2 and y < lobe - 3:
            t.cut(x, y)
t.smudge(30, 9, 7, 5, "9a8a6c", 0.4)
t = sheet.tile("glove", 32, 32)
t.fill("8f897b", "d2cbb9", "f3eedd", lambda u, v: 0.78 - 0.4 * v, blotch=0.1)
for x in (9, 16, 23):
    t.line([(x, 8), (x, 24)], "a39c8a")
t.line([(0, 3), (31, 3)], "a39c8a")
t.smudge(8, 26, 7, 5, "857a66", 0.4)
t = sheet.tile("finger", 12, 32)
t.fill("8f897b", "d2cbb9", "f3eedd", lambda u, v: 0.85 - 0.5 * abs(u - 0.4) - 0.25 * v, blotch=0.08)
t.line([(9, 0), (9, 31)], "aaa391")
t.smudge(6, 30, 7, 4, "6f6758", 0.6)
t = sheet.tile("stocking", 32, 56)
t.fill("857f73", "c9c2b0", "efe9d7", lambda u, v: 0.7 + 0.2 * sin(u * tau) - 0.2 * v, blotch=0.12)
for y in range(0, 56, 2):
    for x in range(0, 32):
        if t.rand.random() < 0.25:
            t.put(x, y, "9b9482", 0.4)
# A clock up the ankle, and a ladder.
t.line([(8, 55), (8, 30), (5, 26)], "6d6a62")
t.line([(8, 30), (11, 26)], "6d6a62")
for y in range(6, 30, 2):
    t.line([(22, y), (25, y)], "6c665a")
eaten(t, 2, 1.6)
t = sheet.tile("shoe", 32, 20)
t.fill("0f0d12", "25212a", "4b4550", lambda u, v: 0.7 - 0.5 * v, blotch=0.15)
t.line([(0, 18), (31, 18)], "6b5a48")
t = sheet.tile("buckle", 12, 12)
t.fill("6f6c5a", "aaa68c", "e4e0c4", lambda u, v: 0.8 - 0.5 * v, blotch=0.1)
t.rect(3, 3, 6, 6, "17141a")
t = sheet.tile("button", 10, 10)
t.fill("6f6c5a", "b5b196", "efebcf", lambda u, v: 1.0 - 1.1 * math.hypot(u - 0.4, v - 0.4), blotch=0.03, grain=0.01)

# The lantern. Tin, with panes of horn scraped thin.
t = sheet.tile("tin", 32, 24)
t.fill("1c1d20", "44474a", "7d8282", lambda u, v: 0.6 + 0.3 * sin(u * tau * 2) - 0.2 * v, blotch=0.22)
t.flecks(16, ["6a4a36", "7d5840"], 2, 0.6)
for x in range(3, 32, 6):
    t.put(x, 4, "0c0c0e")
    t.put(x + 1, 9, "0c0c0e")
t = sheet.tile("pane", 20, 32)
t.fill("c0713a", "f0b877", "fff0cc", lambda u, v: 1.06 - 1.2 * math.hypot((u - 0.5) * 0.9, (v - 0.58) * 0.9), blotch=0.08, grain=0.02)
t.oval(8, 14, 11, 22, "fffbe8")
t = sheet.tile("steel", 32, 10)
t.fill("33383d", "757d80", "c6ccc7", lambda u, v: 0.9 - 1.1 * abs(v - 0.35), blotch=0.12)
t = sheet.tile("glow", 8, 8)
t.fill("d9482b", "d9482b", "ff8a5a", lambda u, v: 0.5, blotch=0.1)
sheet.save(here, "Linkman")
# A picture of few colours, kept as one.
from PIL import Image  # noqa: E402

png = here / "Linkman.png"
Image.open(png).quantize(200, method=Image.Quantize.FASTOCTREE).save(png, optimize=True)
