"""Draw Ravel's 256 px atlas at native texel size, and palette.json with where each tile landed.

Run with CPython + Pillow: python3 tools/underloom/Ravel/paint.py
u runs around the body starting at the spine (0.5 is the front), v runs down.
"""

import json
from math import cos, exp, pi, sin
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw

R = Random(1407)
folder = Path(__file__).resolve().parent
SIZE = 256
pictures = {}


def rgb(c):
    return tuple(bytes.fromhex(c.strip("#"))) if isinstance(c, str) else tuple(c[:3])


def tone(c, k):
    return tuple(max(0, min(255, int(i * k))) for i in rgb(c))


def mix(a, b, k):
    k = max(0, min(1, k))
    return tuple(int(x + (y - x) * k) for x, y in zip(rgb(a), rgb(b)))


def noise(x, y, wrap=0, seed=0):
    """Smooth value noise. `wrap` makes it repeat along x."""

    def at(i, j):
        if wrap:
            i %= wrap
        return Random(i * 7919 + j * 104729 + seed * 31 + 5).random()

    i, j = int(x // 1), int(y // 1)
    f, g = x - i, y - j
    f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g)
    top = at(i, j) * (1 - f) + at(i + 1, j) * f
    low = at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f
    return top * (1 - g) + low * g


class Tile:
    def __init__(self, name, w, h, c=None):
        self.w, self.h = w, h
        self.im = Image.new("RGBA", (w, h), (*rgb(c), 255) if c else (0, 0, 0, 0))
        self.g = ImageDraw.Draw(self.im)
        pictures[name] = self.im

    def dot(self, x, y, c, k=1):
        x, y = int(x), int(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            if k < 1:
                c = mix(self.im.getpixel((x, y)), c, k)
            self.im.putpixel((x, y), (*rgb(c), 255))

    def shade(self, x, y, k):
        if 0 <= x < self.w and 0 <= y < self.h and self.im.getpixel((x, y))[3]:
            self.dot(x, y, tone(self.im.getpixel((x, y)), k))

    def paint(self, fn, grain=0.05, steps=20):
        """fn(x, y) gives (colour, brightness). Brightness is stepped so shading sits in bands."""
        for y in range(self.h):
            for x in range(self.w):
                c, k = fn(x, y)
                k *= R.uniform(1 - grain, 1 + grain)
                self.dot(x, y, tone(c, round(k * steps) / steps))
        return self

    def line(self, pts, c, w=1):
        self.g.line(pts, fill=(*rgb(c), 255), width=w)

    def box(self, a, b, c, d, col):
        self.g.rectangle((a, b, c, d), fill=(*rgb(col), 255))

    def poly(self, pts, c):
        self.g.polygon(pts, fill=(*rgb(c), 255))

    def row(self, y, c, k=1):
        for x in range(self.w):
            self.dot(x, y, c, k)

    def stitch(self, x0, y0, x1, y1, c="746e58", gap=3, under=0.7):
        n = max(abs(x1 - x0), abs(y1 - y0))
        for i in range(n + 1):
            x, y = x0 + (x1 - x0) * i / max(1, n), y0 + (y1 - y0) * i / max(1, n)
            if i % gap < gap - 1:
                self.dot(round(x), round(y), tone(c, 1.08 if i % 2 else 0.92))
                self.shade(round(x), round(y) + 1, under)


# ---------- the bell ----------
COPPER, PATINA, PALE, DEEP = "7a553c", "557d70", "8fb3a0", "263e3b"
hat = Tile("hat", 128, 44)


def bell(x, y):
    a = noise(x / 8, y / 7, 16, 1) * 0.6 + noise(x / 3.2, y / 3.2, 40, 2) * 0.4
    run = noise(x / 1.6, y / 15, 80, 3)
    c = mix(PATINA, PALE, max(0, (a - 0.45) * 2.0) + max(0, run - 0.62) * 1.5)
    c = mix(c, DEEP, max(0, 0.42 - a) * 2.6)
    if run < 0.2 and y > 9:
        c = mix(c, COPPER, 0.65)
    light = 1.06 - 0.1 * (y / 44) + 0.05 * cos(x * pi / 32)
    light -= 0.26 * exp(-(((y - 12) / 2.2) ** 2)) + 0.22 * exp(-(((y - 35) / 2.5) ** 2))
    return c, light


hat.paint(bell, 0.055)
# Two pairs of turned rings with a stitched inscription between them: loops, crosses and eyes.
for y, c, k in [
    (12, "1f3532", 0.8),
    (13, "a9c4ae", 0.75),
    (14, "5b8174", 0.7),
    (15, "233a37", 0.7),
    (25, "1f3532", 0.7),
    (26, "a3bfa9", 0.7),
    (27, "56796d", 0.6),
    (28, "22322f", 0.7),
    (35, "1d302e", 0.75),
    (36, "9dbba6", 0.7),
    (37, "6c8d7c", 0.6),
]:
    for x in range(128):
        hat.dot(x, y, c, k * (0.75 + 0.35 * noise(x / 4, y, 32, 9)))
for i in range(16):
    x = i * 8 + 4
    lit, dark = "a5c1aa", "203633"
    if i % 4 == 0:  # an eye with a thread through it
        hat.line([(x - 2, 20), (x, 18), (x + 2, 20), (x, 22), (x - 2, 20)], dark)
        for p in [(x, 20), (x - 1, 18), (x + 1, 18)]:
            hat.dot(*p, lit)
        hat.line([(x - 4, 20), (x - 3, 20)], dark)
        hat.line([(x + 3, 20), (x + 4, 20)], dark)
    elif i % 2:  # a cross stitch
        hat.line([(x - 2, 18), (x + 2, 22)], dark)
        hat.line([(x + 2, 18), (x - 2, 22)], dark)
        for p in [(x, 19), (x - 2, 17), (x + 2, 17)]:
            hat.dot(*p, lit)
    else:  # a bobbin
        hat.box(x - 1, 18, x + 1, 22, dark)
        hat.line([(x - 2, 17), (x + 2, 17)], lit)
        hat.line([(x - 2, 23), (x + 2, 23)], dark)
        hat.dot(x, 20, lit)
# The lip is rubbed back to copper, then to bright metal on the very edge.
for x in range(128):
    n = noise(x / 5, 1, 25, 5)
    for y, c in [(40, "6d5a44"), (41, "a07a4c"), (42, "c9a467"), (43, "6b4a33")]:
        hat.dot(x, y, c, min(1, 0.55 + 0.7 * n))
    if n > 0.72:
        hat.dot(x, 39, "a07a4c", 0.7)
        hat.dot(x, 38, "7a6248", 0.5)
# Pale runs below the rings, rust at two old bolt holes.
for _ in range(30):
    x, y = R.randrange(128), R.choice([14, 27, 29, 37])
    for k in range(R.randrange(3, 10)):
        hat.dot(x, y + k, "a9c6b1", 0.5 - k * 0.04)
for x in (30, 97):
    hat.box(x, 30, x + 1, 31, "1c2826")
    hat.dot(x, 29, "b0c9b4")
    for k in range(7):
        hat.dot(x + (k > 3), 32 + k, "8a4f31", 0.8 - k * 0.08)
# The crack climbs from the lip at the back left. It has been sewn shut with bone thread.
crack = [(110, 43), (111, 39), (109, 36), (112, 32), (110, 28), (113, 24), (112, 20), (115, 15), (114, 11)]
hat.line([(x + 1, y) for x, y in crack], "8fb09c")
hat.line(crack, "0e1716", 2)
hat.line([(110, 28), (106, 25), (105, 22)], "152220")
hat.line([(113, 24), (117, 22)], "152220")
for p in [(109, 42), (108, 43), (111, 42), (112, 43)]:
    hat.dot(*p, "0e1716")
for x, y in [(110, 38), (111, 33), (111, 28), (113, 22), (114, 17)]:
    hat.line([(x - 3, y - 1), (x + 4, y + 1)], "15201e")
    hat.line([(x - 3, y - 2), (x + 4, y)], "e2d8b8")
    hat.dot(x - 4, y - 2, "15201e")
    hat.dot(x + 5, y, "15201e")
    hat.dot(x, y - 1, "fff6d8")

inside = Tile("inside", 32, 16)
inside.paint(lambda x, y: (mix("1a2726", "3c564f", noise(x / 4, y / 3, 8, 21) * 0.8), 0.8 + 0.3 * y / 15), 0.09)
inside.row(14, "7d6a4b", 0.8)
inside.row(15, "b08a58", 0.8)

# ---------- face and hair ----------
SKIN = "dcd6c0"
face = Tile("face", 40, 36)
face.paint(
    lambda x, y: (
        mix(
            SKIN,
            "b7a49a",
            0.5 * (abs(x - 19.5) / 20) ** 2.5 + 0.5 * max(0, 1 - y / 9) + 0.55 * max(0, (y - 28) / 8),
        ),
        1.0,
    ),
    0.018,
    40,
)


def both(x, y, c, k=1):
    face.dot(20 + x, y, c, k)
    face.dot(19 - x, y, c, k)


# Smudges first: tired violet below, warm above, broken at the edges.
for y in range(9, 26):
    for x in range(1, 17):
        d = ((x - 8.5) / 6.8) ** 2 + ((y - 17) / 5.6) ** 2
        low = max(0, (y - 17) / 6)
        if d < 1.25 and R.random() < 1.5 - d:
            both(x, y, mix("8f7f7c", "7a6473", low), 0.62 - 0.32 * d)
# Eyes: wide, heavy-lidded and blank, the colour of old sea glass. The outer corners droop.
for x in range(3, 14):
    e = (x - 8.2) / 5.3
    droop = 0.09 * max(0, x - 8)
    top = 15.9 - 3.7 * (1 - e * e) ** 0.5 + droop
    low = 16.4 + 2.9 * (1 - e * e) ** 0.5 + droop
    for y in range(10, 21):
        if round(top) < y <= round(low):
            k = 0.95 * max(0, 1 - (y - top - 0.6) / 2.6) + 0.4 * max(0, y - low + 1.2) + 0.25 * abs(e)
            both(x, y, mix("e2e4d2", "8fa399", k))
    both(x, round(top), "231b21")
    both(x, round(top) - 1, "231b21" if 4 < x < 13 else "6a5659")
    both(x, round(top) - 3, "8d7876", 0.6)
    both(x, round(low) + 1, "5f4c56" if 5 < x < 13 else "8b7779", 0.85)
for x, y, c, k in [
    (14, 16, "231b21", 1),
    (15, 17, "3f3237", 0.75),
    (14, 17, "54444a", 0.85),
    (2, 16, "57464a", 0.75),
    (2, 17, "8d7a7a", 0.6),
]:
    both(x, y, c, k)
for x in range(6, 13):
    both(x, 22 + (x > 10), "7f6975", 0.5)
# Straight, unhurried brows, mostly under the fringe.
for x in range(5, 14):
    both(x, 7 + (x < 7), "4a3d42", 0.75)
# Nose: one lit edge, one dark corner. Mouth: short, level, a little chapped.
for y in range(18, 23):
    face.dot(20, y, "eee9d6", 0.8)
for x, y, c in [(18, 23, "a78d83"), (19, 24, "96796f"), (20, 24, "a78d83"), (21, 23, "bfa99c")]:
    face.dot(x, y, c)
for x, c in zip(range(16, 24), ["a98f86", "6f4f50", "59393d", "4e3036", "4e3036", "59393d", "7a5a58", "b39c90"]):
    face.dot(x, 28, c)
for x in range(18, 22):
    face.dot(x, 29, "bd8f84", 0.8)
    face.dot(x, 31, "c9b9a5", 0.7)
face.dot(23, 27, "b49c90", 0.7)
# An old cut on the left cheek, sewn like everything else here.
face.line([(29, 24), (31, 29)], "7d4f4c")
for x, y in [(29, 24), (30, 26), (31, 28)]:
    face.dot(x - 1, y, "4d3a3c")
    face.dot(x + 1, y, "4d3a3c")
for x, y in [(5, 25), (8, 27), (4, 28), (33, 26), (36, 24), (10, 25), (30, 22)]:
    face.dot(x, y, "a88a78", 0.55)

nape = Tile("nape", 24, 16)
nape.paint(lambda x, y: (mix(SKIN, "9a8980", 0.15 + 0.5 * noise(x / 5, y / 4, 0, 4)), 0.98), 0.03)

INK, STREAK = "26222c", "4b4455"


def lock(x, y, h):
    s = x + 0.8 * sin(y * 0.16 + x * 0.5)
    k = 0.86 + 0.22 * cos(1.25 * s) + 0.13 * cos(2.7 * s) + 0.24 * cos(0.52 * s)
    return k + 0.5 * exp(-(((y - h * 0.34 - 2 * cos(s * 0.4)) / (h * 0.09)) ** 2))


hair = Tile("hair", 48, 36)
hair.paint(lambda x, y: (mix(INK, STREAK, max(0, lock(x, y, 36) - 1)), lock(x, y, 36)), 0.09)
for _ in range(40):
    x, y = R.randrange(48), R.randrange(4, 26)
    end = (x + R.choice([0, 0, 1]), y + R.randrange(3, 10))
    hair.line([(x, y), end], R.choice(["191620", "3b3543", "2e2935", "544c5e"]))


def strands(name, w, h, shapes):
    t = Tile(name, w, h)
    for s in shapes:
        t.poly(s, INK)
    for y in range(h):
        for x in range(w):
            if t.im.getpixel((x, y))[3]:
                k = lock(x, y, h) * R.uniform(0.93, 1.07) * (1 if y < h * 0.7 else 0.8)
                t.dot(x, y, tone(mix(INK, STREAK, max(0, k - 1)), round(k * 16) / 16))


strands(
    "fringe",
    48,
    34,
    [
        [(0, 0), (47, 0), (47, 17), (42, 15), (36, 17), (30, 14), (24, 16), (17, 14), (11, 17), (5, 15), (0, 19)],
        [(0, 6), (8, 6), (5, 20), (3, 30), (0, 33)],
        [(5, 10), (14, 10), (10, 19), (9, 25), (6, 19)],
        [(13, 10), (21, 10), (18, 18), (14, 22), (15, 16)],
        [(19, 10), (29, 10), (26, 18), (27, 25), (22, 17)],
        [(28, 10), (36, 10), (34, 19), (31, 21), (31, 15)],
        [(35, 10), (43, 10), (43, 18), (39, 24), (39, 17)],
        [(40, 5), (47, 5), (47, 33), (44, 28), (43, 20)],
    ],
)
strands(
    "tress",
    32,
    40,
    [
        [(0, 0), (31, 0), (31, 26), (27, 22), (28, 37), (23, 29), (20, 39), (17, 27)]
        + [(12, 36), (10, 25), (5, 33), (4, 23), (0, 30)],
        [(21, 20), (26, 20), (25, 39)],
        [(1, 18), (6, 18), (2, 38)],
    ],
)

# ---------- the oilcloth smock ----------
CLOTH, SHEEN, SEAM = "2d383b", "61736f", "10161a"


def oilcloth(x, y, seed, width):
    """Stiff waxed cloth: broad soft planes, a few hard bright creases."""
    a = noise(x / 8, y / 10, width // 8, seed)
    crease = noise(x / 3.1 + y * 0.1, y / 8, 0, seed + 1)
    c = mix(CLOTH, SHEEN, max(0, a - 0.55) * 1.0 + max(0, crease - 0.76) * 2.4)
    c = mix(c, "1b2328", max(0, 0.4 - a) * 1.5)
    return c, 0.96 + 0.13 * cos(x * 2 * pi / width * 4)


def body(x, y):
    c, k = oilcloth(x, y, 30, 112)
    return c, k * (1.06 - 0.24 * y / 40)


chest = Tile("chest", 112, 40)
chest.paint(body, 0.045)
# Back yoke, side seams and a box pleat held with a bar tack.
for x in range(112):
    sag = round(2.2 * cos((x / 112) * 2 * pi))
    chest.dot(x, 11 + sag, SEAM)
    chest.dot(x, 10 + sag, "63746e", 0.6)
    chest.shade(x, 12 + sag, 0.75)
    if x % 3:
        chest.dot(x, 8 + sag, "6f6b57")
        chest.shade(x, 9 + sag, 0.7)
for x, d, top in [(28, 1, 0), (83, 1, 0), (2, 1, 15), (109, -1, 15)]:
    chest.line([(x, top), (x, 39)], SEAM)
    chest.line([(x + d, top), (x + d, 39)], "55655f")
chest.line([(0, 15), (4, 15)], "b3a57b")
chest.line([(107, 15), (111, 15)], "b3a57b")
# Front: a double placket closed with bone toggles, and one buttoned pocket.
chest.box(52, 6, 60, 39, "283335")
for x, c in [(51, SEAM), (61, SEAM), (52, "5a6a67")]:
    chest.line([(x, 4), (x, 39)], c)
for y in (16, 24, 32):
    chest.line([(48, y + 1), (64, y + 1)], "11171c")
    chest.line([(48, y), (64, y)], "8d7f5c")
    chest.box(54, y - 1, 58, y, "d8ccab")
    chest.line([(54, y + 1), (58, y + 1)], "7d7158")
    chest.dot(56, y, "5b4f3f")
chest.box(66, 18, 78, 31, "263032")
chest.g.rectangle((66, 18, 78, 31), outline=(*rgb(SEAM), 255))
chest.line([(67, 19), (77, 19)], "71827c")
chest.line([(67, 23), (77, 23)], SEAM)
chest.dot(72, 22, "c9b88e")
chest.stitch(67, 29, 77, 29)


def flare(x, y):
    c, _ = oilcloth(x, y, 40, 128)
    return c, (0.95 + 0.17 * cos(x * 2 * pi / 16) + 0.05 * cos(x * 0.9)) * (0.84 + 0.22 * y / 36)


skirt = Tile("skirt", 128, 36)
skirt.paint(flare, 0.05)
for i in range(8):
    x = i * 16 + 8
    for y in range(5 + 5 * (i % 3), 36):
        if R.random() < 0.93:
            skirt.dot(x, y, SEAM, 0.75)
            skirt.dot(x + 1, y, "586863", 0.55)
# Tide marks: salt has dried in scallops above the hem.
for x in range(128):
    y = round(24 + 2.4 * sin(x * 2 * pi / 32) + 1.6 * sin(x * 2 * pi / 12.8))
    skirt.dot(x, y, "9aa79a", 0.55 if R.random() < 0.8 else 0.2)
    for k in range(1, 6):
        if R.random() < 0.35 - k * 0.04:
            skirt.dot(x, y + k, "87968c", 0.35)
for y, c, k in [(30, SEAM, 0.7), (33, "5d6a63", 0.8), (34, "a69a78", 0.85), (35, "171d20", 1)]:
    skirt.row(y, c, k)
for x in range(0, 128, 3):
    skirt.dot(x, 31, "7a7259")
    skirt.dot(x + 1, 31, "655f4c")
# Two bellows pockets on the front, worn pale where the hands go in.
for x in (38, 76):
    skirt.box(x, 6, x + 14, 22, "273234")
    skirt.g.rectangle((x, 6, x + 14, 22), outline=(*rgb(SEAM), 255))
    skirt.box(x, 6, x + 14, 11, "35423f")
    skirt.line([(x, 12), (x + 14, 12)], SEAM)
    skirt.line([(x + 1, 6), (x + 13, 6)], "8a978b")
    skirt.line([(x + 1, 7), (x + 13, 7)], "566661")
    skirt.box(x + 6, 9, x + 8, 11, "cbbb90")
    skirt.dot(x + 7, 10, "4a3f33")
    skirt.stitch(x + 2, 20, x + 12, 20)
    skirt.line([(x + 7, 13), (x + 7, 19)], "1c2527")
# A rust-red patch at the back, sewn on by somebody in a hurry.
skirt.poly([(9, 11), (22, 9), (24, 22), (11, 24)], "6b3b34")
for y in range(10, 24):
    for x in range(10, 24):
        if (x + y) % 2 and skirt.im.getpixel((x, y))[0] > 80:
            skirt.shade(x, y, 0.86)
skirt.line([(9, 11), (22, 9), (24, 22), (11, 24), (9, 11)], "24191b")
for x, y, dx, dy in [(12, 10, 0, 2), (16, 9, 0, 2), (20, 9, 0, 2), (22, 12, 2, 0), (23, 17, 2, 0)] + [
    (20, 22, 0, 2),
    (15, 23, 0, 2),
    (9, 14, 2, 0),
    (10, 19, 2, 0),
]:
    skirt.line([(x, y), (x + dx, y + dy)], "d9cda9")

sleeve = Tile("sleeve", 40, 24)
sleeve.paint(lambda x, y: (oilcloth(x, y, 50, 40)[0], 1.03 + 0.12 * cos(x * 0.8) - 0.12 * (y > 16)), 0.05)
sleeve.line([(0, 0), (0, 23)], SEAM)
sleeve.line([(1, 0), (1, 23)], "55655f")
for y, c, k in [(2, SEAM, 0.8), (3, "62726c", 0.6), (17, SEAM, 1), (18, "8b8b72", 0.9), (19, "6f705d", 0.9)] + [
    (20, "77775f", 0.8),
    (22, "4b4c42", 0.9),
    (23, "1d2224", 1),
]:
    sleeve.row(y, c, k)
sleeve.stitch(0, 15, 39, 15)
lining = Tile("lining", 16, 8)
lining.paint(lambda x, y: (mix("171e22", "2b353a", noise(x / 3, y / 3, 0, 8)), 1), 0.08)

# ---------- bandages, hands, legs ----------
bandage = Tile("bandage", 36, 28)


def wrap(x, y):
    """Overlapping turns of a strip, each darker where the next one covers it."""
    t = (y + x * 5 / 36 + 0.6 * sin(x * 0.6)) % 5
    c = mix("d2c6a6", "8f8068", noise(x / 6, y / 5, 0, 60) * 0.7)
    return c, [0.62, 1.08, 1.04, 1.0, 0.9][int(t)]


bandage.paint(wrap, 0.05)
for y in range(20, 28):
    for x in range(36):
        if R.random() < (y - 18) / 15:
            bandage.dot(x, y, "5d5145", 0.5)
bandage.poly([(20, 7), (25, 6), (27, 17), (24, 19)], "c8bb98")
bandage.line([(20, 7), (24, 19)], "5b4e40")
bandage.line([(25, 6), (27, 17)], "eae0c1")
for x, y in [(8, 11), (9, 12), (10, 12), (9, 13), (30, 5), (31, 6)]:
    bandage.dot(x, y, "7b4a40", 0.7)

hand = Tile("hand", 20, 16)
hand.paint(lambda x, y: (mix(SKIN, "a08d82", 0.55 * noise(x / 4, y / 3, 0, 70) + 0.25 * (y > 11)), 1), 0.03)
for y in range(7):
    for x in range(20):
        c, k = wrap(x * 1.8, y)
        hand.dot(x, y, tone(c, k * 0.95))
hand.row(6, "6a5c4c", 0.8)
for x in (4, 8, 12, 16):
    hand.dot(x, 13, "b09a8b")
    hand.dot(x, 14, "8b766d")
finger = Tile("finger", 8, 16)
finger.paint(lambda x, y: (mix(SKIN, "8e7a72", 0.12 + 0.5 * (y > 13) + 0.2 * abs(x - 3) / 4), 1), 0.03)
for y in (5, 10):
    finger.line([(1, y), (6, y)], "a48f83")
finger.line([(2, 13), (5, 13)], "efe9d6")

breeches = Tile("breeches", 24, 12)
breeches.paint(lambda x, y: (mix("2a2a30", "45444a", noise(x / 4, y / 5, 0, 80)), 0.95 + 0.12 * cos(x)), 0.07)
breeches.row(10, "17171b", 0.8)
breeches.row(11, "5a5450", 0.6)

stocking = Tile("stocking", 32, 50)


def knit(x, y):
    band = int(y + (0.7 if x % 16 < 7 else 0)) // 5
    k = 0.96 + 0.09 * cos(x * pi) + 0.07 * cos(x * 0.78) - 0.12 * ((y % 5) == 4)
    return "c0b392" if band % 2 else "57303a", k - 0.4 * max(0, noise(x / 5, y / 4, 0, 90) - 0.55)


stocking.paint(knit, 0.055)
for x, y in [(6, 22), (7, 23), (8, 23), (8, 24), (7, 24), (24, 38), (25, 38), (25, 39)]:  # holes
    stocking.dot(x, y, "2b1d22")
for k in range(5):  # and a darn
    stocking.line([(15, 26 + k * 2), (20, 26 + k * 2)], "7d8a80")
    stocking.line([(15 + k, 26), (15 + k, 34)], "93a093" if k % 2 else "5f6d66")

# Chestnut and well waxed: plain brown is the colour of every street.
HIDE = "64432f"
boot = Tile("boot", 44, 26)
boot.paint(
    lambda x, y: (
        mix(HIDE, "946e4c", max(0, noise(x / 6, y / 6, 0, 100) - 0.5) * 1.5),
        0.98 + 0.16 * cos(x * 2 * pi / 22) - 0.16 * y / 26,
    ),
    0.075,
)
for y, c in enumerate(["d8bc8b", "a98a62", "4a3429", "2a1c18"]):
    boot.row(y, c)
for y in (9, 18):  # two straps, buckled on the outside
    boot.row(y - 1, "1c1615", 0.9)
    boot.row(y, "8a6c4c")
    boot.row(y + 1, "6c5239")
    boot.row(y + 2, "2a201c")
    for x in (13, 31):
        boot.box(x - 2, y - 1, x + 2, y + 2, "b69355")
        boot.box(x - 1, y, x + 1, y + 1, "3a2c22")
        boot.dot(x - 2, y - 1, "ead08f")
        boot.line([(x, y), (x + 2, y)], "e2c684")
boot.line([(0, 3), (0, 25)], "1d1615")
boot.line([(1, 3), (1, 25)], "705844")
for y in range(4, 26, 3):
    boot.dot(2, y, "a48b61")
    boot.dot(42, y, "a48b61")

shoe = Tile("shoe", 44, 22)
shoe.paint(
    lambda x, y: (
        mix(HIDE, "9c7652", max(0, noise(x / 5, y / 4, 0, 110) - 0.45) * 1.4),
        0.9 + 0.32 * exp(-(((x - 22) / 9) ** 2)) - 0.012 * y,
    ),
    0.08,
)
# A cast brass toe: heavy enough to walk along a river bed.
for x in range(14, 31):
    top = 6 + round(((x - 22) / 4.2) ** 2)
    for y in range(top, 15):
        c = mix("7f6640", "4b6257", 1.6 * max(0, noise(x / 3, y / 3, 0, 111) - 0.4))
        shoe.dot(x, y, tone(c, 1.12 - 0.05 * (y - top) + 0.12 * cos(x * 0.5)))
    shoe.dot(x, top, "bfa066")
    shoe.dot(x, top - 1, "2a1f1b")
for x in (16, 22, 28):
    shoe.dot(x, 11, "d8bd80")
    shoe.dot(x, 12, "35291f")
for y, c in enumerate(["1a1514", "8d7552", "5d4a39", "2c2320", "3b302a", "2a221e", "171312"]):
    shoe.row(15 + y, c, 0.95)
for x in range(0, 44, 3):
    shoe.dot(x, 16, "c4a873")

belt = Tile("belt", 72, 9)
belt.paint(lambda x, y: (mix("5c4331", "80624a", noise(x / 6, y / 3, 12, 120)), 0.95 + 0.08 * cos(x * 0.7)), 0.08)
for y, c in [(0, "1d1613"), (1, "94755a"), (7, "3c2b21"), (8, "181210")]:
    belt.row(y, c)
for x in range(0, 72, 3):
    belt.dot(x, 2, "b39a6c")
    belt.dot(x, 6, "a08860")
# Seen at every step from behind: worn leather, a welt, a heel block and hobnails. The heel is at the bottom.
sole = Tile("sole", 16, 26)
sole.paint(lambda x, y: (mix("93704c", "62452f", noise(x / 4, y / 5, 0, 126)), 1.12 - 0.3 * abs(x - 7.5) / 7.5), 0.06)
for y in range(26):
    for x in (0, 1, 14, 15):
        sole.dot(x, y, "3a281f" if x in (0, 15) else "c49c6c", 0.85)
sole.box(0, 17, 15, 18, "241a17")
sole.box(2, 19, 13, 19, "c49a68")
for x, y in [(4, 2), (8, 1), (11, 2), (3, 6), (7, 5), (12, 6), (5, 10), (10, 10), (4, 21), (11, 21), (7, 23)]:
    sole.dot(x, y, "d8c79a")
    sole.dot(x, y + 1, "2c211c")
buckle = Tile("buckle", 12, 12)
buckle.paint(lambda x, y: (mix("b8955a", "6a8573", 1.4 * max(0, noise(x / 3, y / 3, 0, 130) - 0.5)), 1.1 - 0.03 * y), 0.06)
buckle.box(3, 3, 8, 8, "2a1f1a")
buckle.row(0, "efd799")
buckle.row(11, "4a3724")
buckle.line([(2, 6), (9, 6)], "e6cb8a")
buckle.line([(2, 7), (9, 7)], "5a4430")

# ---------- the scarf ----------
MUSTARD, GOLD, OCHRE, UMBER = "c08e2d", "e0b04c", "8d621f", "4f3518"


def dyed(n):
    """Mustard that has faded where it folds and stayed dark where it was tied."""
    return mix(mix(MUSTARD, GOLD, max(0, n - 0.42) * 1.6), OCHRE, max(0, 0.38 - n) * 1.8)


scarf = Tile("scarf", 144, 32)
scarf.paint(
    lambda x, y: (
        dyed(noise(x / 9, y / 4 + sin(x * pi / 36), 16, 140)),
        1.0 + 0.05 * (-1) ** (x + y) + 0.07 * cos(x * pi / 9 + y * 0.5),
    ),
    0.045,
)
for x in range(144):  # rolled folds that wind around the neck
    for base, amp, ph in [(7, 2.6, 0.3), (15, 3.2, 2.1), (24, 2.4, 4.0)]:
        y = round(base + amp * sin(x * 4 * pi / 144 + ph) + sin(x * 10 * pi / 144))
        for d, c, k in [(-2, "e6bd62", 0.4), (-1, "eac268", 0.75), (0, OCHRE, 0.85), (1, UMBER, 0.75), (2, OCHRE, 0.55)]:
            scarf.dot(x, y + d, c, k * (0.55 + 0.6 * noise(x / 6, base, 24, 141)))
for x in (20, 21, 88, 89):  # two loose stitches
    scarf.dot(x, 11 + x % 2, UMBER)
scarf.row(0, UMBER, 0.7)
scarf.row(31, UMBER, 0.8)

tail = Tile("tail", 108, 18)


def weave(x, y):
    c = dyed(noise(x / 8, y / 4, 0, 150))
    for a, b, stripe in [(70, 73, "ddd2ae"), (74, 80, "6b3036"), (81, 84, "ddd2ae"), (88, 90, "6b3036")]:
        if a <= x <= b:
            c = mix(stripe, c, 0.12)
    fold = 0.1 * sin(y * pi / 6 + 0.7) + 0.08 * sin(x * 0.23 + y * 0.3)
    return c, (1.05 if (x + y) % 2 else 0.95) + fold


tail.paint(weave, 0.045)
for x in range(98):
    tail.dot(x, 0, GOLD, 0.8)
    tail.dot(x, 17, OCHRE, 0.9)
    if x % 4 == 0:
        tail.dot(x, 1, UMBER, 0.45)
        tail.dot(x, 16, UMBER, 0.55)
for x, y in [(30, 11), (31, 11), (31, 12), (32, 12)]:  # moth hole, darned in the wrong colour
    tail.dot(x, y, UMBER)
tail.line([(29, 10), (33, 13)], "93a093")
tail.line([(33, 10), (29, 13)], "93a093")
for y in range(18):  # knotted fringe
    for x in range(98, 108):
        tail.im.putpixel((x, y), (0, 0, 0, 0))
    if y % 3 != 2:
        for x in range(98, 105 + (y * 5) % 4):
            tail.dot(x, y, tone(GOLD if y % 3 == 0 else MUSTARD, 1 - 0.03 * (x - 98)))
for y in range(1, 18, 3):
    tail.dot(98, y, UMBER)
    tail.dot(99, y, UMBER, 0.6)

# ---------- the Crook ----------
brass = Tile("brass", 72, 10)


def cast(x, y):
    n = noise(x / 6, y / 3, 12, 160)
    c = mix("a98549", "5f7f6d", 1.5 * max(0, n - 0.58))
    c = mix(c, "5b432a", 1.3 * max(0, 0.34 - n))
    return c, [0.62, 0.86, 1.12, 1.3, 1.16, 0.98, 0.84, 0.72, 0.6, 0.52][y]


brass.paint(cast, 0.07)
for x in range(0, 72, 6):
    brass.dot(x + R.randrange(3), 3, "f4e2ac")
bright = Tile("bright", 24, 10)
bright.paint(lambda x, y: ("dcc182", [0.72, 0.95, 1.12, 1.2, 1.1, 1.0, 0.92, 0.82, 0.7, 0.6][y]), 0.05)
grip = Tile("grip", 24, 12)
grip.paint(
    lambda x, y: (
        mix("6b4a3a", "8a6650", noise(x / 4, y / 2, 0, 170)),
        [1.12, 0.96, 0.62][(y + x // 4) % 3] * (0.9 + 0.2 * sin(x * pi / 12)),
    ),
    0.07,
)
thread = Tile("thread", 24, 14)
thread.paint(lambda x, y: ("e9b44c", [1.1, 0.94, 0.72][(y + x // 8) % 3] * (0.86 + 0.2 * sin(x * pi / 12))), 0.05)
thread.line([(3, 1), (20, 12)], "fbd98a")
thread.line([(3, 2), (20, 13)], "a26f22")
wood = Tile("wood", 20, 12)
wood.paint(lambda x, y: (mix("6d4c35", "9b7450", noise(x / 9, y / 1.6, 0, 180)), 1 - 0.02 * y), 0.06)
wood.row(0, "bd9468", 0.8)
wood.row(11, "33231a", 0.9)
rope = Tile("rope", 16, 6)
rope.paint(lambda x, y: ("a08e69", [1.1, 0.9, 0.6][(x + y) % 3]), 0.06)

# ---------- notions ----------
steel = Tile("steel", 32, 8)
steel.paint(
    lambda x, y: (mix("a9aea6", "6c7471", noise(x / 5, y / 3, 6, 190)), [0.8, 1.05, 1.25, 1.15, 1, 0.9, 0.78, 0.65][y]),
    0.05,
)
thimble = Tile("thimble", 32, 16)
thimble.paint(
    lambda x, y: (mix("b8b6a6", "7b7d76", noise(x / 6, y / 4, 5, 200)), 1.1 - 0.02 * y + 0.1 * cos(x * pi / 8)), 0.05
)
for y in range(2, 11, 2):
    for x in range((y // 2) % 2, 32, 2):
        thimble.dot(x, y, "595b56")
        thimble.dot(x, y + 1, "dcdccb")
for y, c in [(12, "4a4b47"), (13, "e8e6d4"), (14, "a3a294"), (15, "54534d")]:
    thimble.row(y, c)


def disc(name, n, dark, lit, fn, holes=0, spread=0.24):
    """A round button or lid: raised rim, sunk middle, drilled holes."""
    t = Tile(name, n, n, dark)
    m = (n - 1) / 2
    for y in range(n):
        for x in range(n):
            r = (((x - m) ** 2 + (y - m) ** 2) ** 0.5) / m
            k = 0.95 if r < 0.58 else 0.62 if r < 0.72 else 0.8 if y >= m or r >= 0.98 else 1.12
            t.dot(x, y, tone(fn(x, y), k * R.uniform(0.95, 1.05)))
    for i in range(holes):
        a = pi / 4 + i * 2 * pi / holes
        x, y = m + n * spread * cos(a), m + n * spread * sin(a)
        t.box(round(x) - (n > 17), round(y) - (n > 17), round(x), round(y), dark)
    t.dot(m - n * 0.3, m - n * 0.32, lit)
    t.dot(m - n * 0.24, m - n * 0.36, lit)
    return t


disc("horn", 18, "2a1d18", "f3e2b8", lambda x, y: mix("b7966b", "4e3529", noise(x / 6 + y / 9, y / 3, 0, 210) * 1.1), 4)
eye = disc("eye", 16, "0e0c12", "9a95ab", lambda x, y: "2b2833", 4)
eye.line([(5, 5), (10, 10)], "b5a98c")
eye.line([(10, 5), (5, 10)], "b5a98c")
tin = disc("tin", 18, "2a1216", "d79a7a", lambda x, y: "7a3138")
tin.g.ellipse((5, 5, 12, 12), outline=(*rgb("c9a35c"), 255))
tin.line([(7, 9), (10, 9)], "c9a35c")
tin.line([(9, 7), (9, 10)], "c9a35c")
tin.dot(8, 8, "f0d594")
felt = Tile("felt", 24, 16)
felt.paint(lambda x, y: (mix("8d8b86", "b9b5a8", noise(x / 3, y / 3, 8, 220)), 1.02 - 0.015 * y), 0.09)
for x in range(0, 24, 2):
    felt.dot(x, 1, "5d3a3a")
    felt.dot(x, 14, "5d3a3a")
for y in (5, 9):
    felt.dot(12, y, "2b2422")
    felt.dot(12, y - 1, "d8cda9")
wax = Tile("wax", 20, 14)
wax.paint(lambda x, y: (mix("c4862f", "e6b85e", noise(x / 5, y / 4, 0, 230)), 1.08 - 0.02 * y), 0.03)
for x in range(4, 16):
    wax.dot(x, 3, "8e5a1d", 0.5)
    wax.dot(x, 11, "8e5a1d", 0.5)
bee = [(9, 5), (10, 5), (8, 6), (11, 6), (9, 7), (10, 7), (9, 8), (10, 9), (6, 5), (13, 5), (6, 6), (13, 6), (7, 7), (12, 7)]
for p in bee:
    wax.dot(*p, "82501a")
wax.line([(2, 13), (3, 9), (4, 13)], "f5d58c")
chalk = Tile("chalk", 18, 16)
chalk.paint(lambda x, y: (mix("efece0", "c5c6c4", noise(x / 4, y / 4, 0, 240)), 1), 0.025)
for x in range(18):
    chalk.dot(x, 13 + (x % 5 == 0), "a7abb0", 0.8)
chalk.line([(6, 9), (9, 5), (12, 9)], "9aa0a8")
chalk.line([(7, 10), (11, 10)], "9aa0a8")

for name, c in {
    "black": "141116",
    "shade": "2a2529",
    "eyelid": "a8968c",
    "bone": "e2d8b8",
    "leather": "4f3d31",
    "copper": "8a5f42",
    "patina": "557d70",
}.items():
    Tile(name, 6, 6).paint(lambda x, y, c=c: (c, 1), 0.04)

# Later finds: a colour each, so that they are told apart from the game camera.
baize = Tile("baize", 18, 10)
baize.paint(lambda x, y: (mix("2f5c3c", "4d8a55", noise(x / 3, y / 3, 6, 300)), 1.05 - 0.03 * y), 0.1)
for x in range(0, 18, 3):
    baize.line([(x, 1), (x + 1, 1)], "c9b36a")
tape = Tile("tape", 60, 6)
tape.paint(lambda x, y: ("e8c94e", [0.8, 1.05, 1.1, 1.08, 1, 0.8][y]), 0.03)
at = 0.0
for i in range(18):
    tape.line([(int(at), 0), (int(at), 3 if i % 4 == 0 else 1)], "8c2f2a" if i % 4 == 0 else "3a2f22")
    at += 4.6 - 0.15 * i  # the units get shorter towards one end
quilt = Tile("quilt", 18, 18)
for i, c in enumerate(["8c3f3a", "d9c9a0", "49687a", "c9a24a", "e9894a", "6d7f52", "5b4a6c", "a9b7b0", "b5684f"]):
    a, b = i % 3 * 6, i // 3 * 6
    quilt.box(a, b, a + 5, b + 5, c)
    for k in (1, 3):
        quilt.dot(a + k, b + 1 + (i + k) % 4, tone(c, 1.35))
    quilt.line([(a, b), (a + 5, b)], tone(c, 0.7))
    quilt.line([(a, b), (a, b + 5)], tone(c, 0.7))
paper = Tile("paper", 14, 18)
paper.paint(lambda x, y: (mix("d8cfb4", "c2b797", noise(x / 4, y / 4, 0, 310)), 1.05 if y != 9 else 0.8), 0.04)
paper.line([(7, 3), (7, 9)], "3d3a40", 2)  # a dancer; the face was in a hurry, the feet are good
paper.dot(7, 2, "6a6668")
paper.line([(4, 7), (10, 5)], "3d3a40")
paper.line([(7, 9), (4, 15)], "2a272e", 2)
paper.line([(8, 9), (11, 14)], "2a272e", 2)
paper.line([(3, 16), (5, 16)], "17151b")
paper.line([(11, 15), (13, 15)], "17151b")
puff = Tile("puff", 16, 10)
puff.paint(lambda x, y: (mix("cdbd98", "8f7a58", noise(x / 2, y / 2, 8, 320) * 1.2), 1.1 - 0.04 * y), 0.08)
for name, c in {"tomato": "b5392c", "leaf": "7fa648", "wing": "3f7fb0", "rose": "e2a9a0", "alum": "b9d3cf", "lead": "6b717a", "flame": "ffd27a"}.items():
    Tile(name, 6, 6).paint(lambda x, y, c=c: (c, 1 + 0.03 * (3 - y)), 0.05)

# Shelf packing, tallest first. One texel of margin keeps mipmaps from bleeding.
sheet = Image.new("RGBA", (SIZE, SIZE), (30, 30, 34, 255))
tiles, x, y, shelf = {}, 0, 0, 0
for name, im in sorted(pictures.items(), key=lambda p: (-p[1].height, -p[1].width)):
    w, h = im.size
    if x + w > SIZE:
        x, y, shelf = 0, y + shelf + 1, 0
    assert y + h <= SIZE, f"no room for {name}"
    sheet.paste(im, (x, y))
    tiles[name] = [x, y, w, h]
    x, shelf = x + w + 1, max(shelf, h)
print("used", y + shelf, "of", SIZE, "rows")
sheet.save(folder / "Ravel.png")
(folder / "palette.json").write_text(json.dumps(tiles, indent=1) + "\n")
