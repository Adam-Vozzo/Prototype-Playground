"""Sable's 256-square atlas. Run with Python and Pillow before build.py."""

import json
from math import cos, exp, pi, sin
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw

base = Path(__file__).resolve().parent
rand = Random(1898)
atlas = Image.new("RGB", (256, 256), "#160e1c")
tiles = {}


def colour(c, gain):
    return tuple(min(255, max(0, round(a * gain))) for a in bytes.fromhex(c))


def tile(name, x, y, w, h, c, fn=lambda i, j: 1, noise=0.04):
    global im, pen, W, H
    W, H = w, h
    tiles[name] = [x, y, w, h]
    im = Image.new("RGB", (w, h))
    pen = ImageDraw.Draw(im)
    for j in range(h):
        for i in range(w):
            k = round(fn(i, j) * rand.uniform(1 - noise, 1 + noise) * 24) / 24
            pen.point((i, j), colour(c, k))


def done():
    x, y, w, h = list(tiles.values())[-1]
    assert x + w <= 256 and y + h <= 256
    atlas.paste(im, (x, y))


def line(c, pts, w=1):
    pen.line(pts, "#" + c, w)


def fill(c, pts):
    pen.polygon(pts, "#" + c)


def dot(c, x, y):
    pen.point((x, y), "#" + c)


def bands(y, clrs):
    for j, c in enumerate(clrs.split(), y):
        line(c, (0, j, W, j))


def spot(x, y, w, h):
    return exp(-((x / w) ** 2 + (y / h) ** 2))


# Continuous cylindrical unwrap. The hairline, cheeks and chin darken by degrees.
pale = "e8ddcb"
tile(
    "face",
    0,
    0,
    128,
    68,
    pale,
    lambda i, j: (
        1
        - 0.24 * max(0, 1 - j / 30)
        - 0.22 * max(0, (j - 52) / 16)
        - 0.14 * spot(abs(i - 63.5) - 11, j - 33, 12, 7)
    ),
    0.012,
)
for s in (-1, 1):

    def xy(x, y, s=s):
        return (63 + (s + 1) // 2 + s * x, y)

    def mark(c, *pts, w=1):
        line(c, [xy(x, y) for x, y in zip(pts[::2], pts[1::2])], w)

    def patch(c, *pts):
        fill(c, [xy(x, y) for x, y in zip(pts[::2], pts[1::2])])

    for x in range(1, 30):
        for y in range(30, 49):
            blush = spot(x - 15, y - 40, 8, 4.5) * rand.uniform(0.5, 0.9)
            if blush > 0.18:
                dot(["d2ae9f", "d2a297", "bf8a80"][int(blush * 3)], *xy(x, y))
    # A half-lidded almond with an elongated, upturned corner.
    patch("a17f78", 3, 34, 7, 29, 16, 26, 24, 28, 17, 37, 12, 39, 6, 38)
    patch("72515a", 4, 34, 9, 29, 16, 27, 23, 29, 16, 36, 12, 38, 6, 37)
    patch("442c37", 4, 35, 8, 31, 14, 31, 19, 30, 15, 36, 10, 37, 6, 36)
    patch("e5dabb", 5, 34, 10, 32, 17, 32, 15, 35, 11, 36, 7, 36)
    patch("fffce4", 7, 34, 12, 32, 17, 32, 13, 35, 8, 35)
    mark("211623", 4, 34, 9, 31, 15, 31, 19, 30, 24, 27, w=2)
    patch("1e1620", 5, 33, 11, 30, 19, 30, 24, 28, 17, 33, 15, 32, 9, 32)
    mark("261724", 17, 31, 20, 27)
    mark("241424", 17, 33, 22, 32)
    mark("221323", 14, 36, 17, 36)
    mark("895b61", 6, 37, 10, 38, 14, 37)
    mark("c7a291", 6, 33, 9, 30, 14, 29)
    mark("6d4a49", 3, 36, 3, 33)
    mark("c9b3a0", 2, 36, 2, 40, 3, 43)
    p = 2 if s == 1 else 0
    mark("86645c", 4, 27 - p, 7, 27 - p, 15, 23 - p, 21, 25 - p)
    mark("2d1e2a", 4, 26 - p, 8, 25 - p, 14, 22 - p, 19, 23 - p, 21, 24 - p)
    mark("453035", 5, 25 - p, 10, 24 - p, 15, 22 - p)
    mark("cb9e8c", 2, 43, 4, 42)
    mark("8f615c", 1, 44, 3, 43)
    for x, y in [(12, 40), (18, 39), (21, 37), (9, 41)]:
        dot("ae7d70", *xy(x, y))
line("faf0d7", (63, 38, 63, 42), 2)
line("371b26", (78, 41, 79, 41), 2)
dot("462830", 78, 42)
# Small smile, cupid's bow and one glint on the lower lip.
fill("802b3c", (55, 50, 58, 50, 61, 48, 63, 49, 66, 48, 69, 49, 72, 48, 69, 51, 65, 54, 61, 54))
fill("b54045", (58, 51, 69, 50, 66, 53, 61, 53))
line("371523", (55, 50, 59, 50, 62, 51, 65, 51, 72, 48))
line("f2987d", (62, 52, 64, 52))
line("b69583", (61, 55, 65, 55))
done()


# Lustrous blue-black marcel waves, with broken parallel rakes of verdigris.
def marcel(i, j):
    u = i + 0.6 * sin(0.17 * j + i * 0.2)
    v = j + 2 * sin(u * 0.4)
    return (
        0.73
        + 0.28 * cos(u * 0.59)
        + 0.15 * cos(u * 1.4)
        + 0.13 * cos(u * 2.62)
        + 0.48 * spot(0, v - 19, 1, 4)
        + 0.44 * spot(0, v - 44, 1, 3)
    )


tile("marcel", 128, 0, 64, 68, "344857", marcel, 0.09)
for i in range(64):
    for level in [17, 42]:
        y = level - round(sin(i * 0.4) * 2)
        if rand.random() < 0.39:
            line(rand.choice(["547077", "668681", "4e707a"]), (i, y, i, y + rand.randint(1, 5)))
        if rand.random() < 0.42:
            line("1d202e", (i, y + 8, i, y + rand.randint(9, 21)))
done()


# The two halves of the corselet share the painted pattern of a ribbed shell.
def velvet(i, j):
    return (
        0.79
        + 0.15 * cos(i * 0.27)
        + 0.12 * cos(i * 0.66 + j * 0.03)
        + 0.42 * spot(i - 10, j - 11, 8, 9)
        - 0.31 * spot(i - 9, j - 32, 10, 6)
        + 0.21 * spot(i - 16, j - 49, 5, 10)
    )


tile("corset", 192, 0, 64, 68, "a03448", velvet)
bands(0, "39152b e3ba79 b27b49 552035 742435 eb866c")
for x in range(0, 64, 4):
    line("d19263", (x, 4, x + 2, 6, x + 4, 4))
    dot("efd695", x, 1)
for x in [0, 6, 15, 22, 29, 37, 46, 55, 63]:
    line("51192c", (x, 7, x + 1, 24, x - 1, 47, x, 66))
    line("bb5e52", (x + 1, 9, x + 2, 25, x, 49, x + 1, 65))
    line("d0905d", (x, 5, x + 1, 13))
    dot("edbb76", x + 1, 15)
for y in range(38, 64, 6):
    line("d09462", (0, y, 2, y - 2))
    dot("f5d78b", 0, y)
    line("d39666", (63, y, 58, y + 4))
    line("a7614c", (58, y, 63, y + 4))
bands(65, "cd9255 78273a 48212b")
done()


# Velvet train. The first and last columns meet at the left hip.
def silk(i, j):
    u = i + 0.66 * sin(0.09 * j + i * 0.3)
    return (
        0.80
        + 0.17 * cos(0.33 * u)
        + 0.07 * cos(0.91 * u)
        + 0.20 * sin(0.52 * u + 0.4)
        + 0.16 * cos(0.08 * j + 0.06 * u)
        - 0.15 * j / 188
        + 0.25 * spot(i - 132, j - 40, 28, 21)
    )


tile("silk", 0, 68, 160, 188, "91263e", silk, 0.06)
bands(0, "43142a e5ba7b ae6450 601934")
bands(180, "401633 ac7253 d8a36a 65303a 421d30 2c1728 b37453 3c1b2e")
for x in range(0, 161, 16):
    for s in (-1, 1):

        def vine(c, *pts, x=x, s=s):
            line(c, [(x + u * s, v) for u, v in zip(pts[::2], pts[1::2])])

        vine("ad6151", 0, 176, 6, 163, 8, 151, 8, 133)
        vine("ce8f5b", 0, 177, 7, 169, 8, 163)
        vine("ae6e50", 0, 175, 2, 168, 5, 164)
        vine("ac6452", 8, 179, 8, 171, 5, 177, 0, 179)
        vine("d3925e", 8, 151, 5, 144, 5, 141, 6, 140, 7, 142)
        vine("ba6c51", 8, 155, 4, 149, 2, 144)
        vine("aa5f52", 0, 169, 4, 159, 4, 154, 3, 153, 2, 155)
        vine("d68668", 0, 161, 1, 157, 0, 155)
    for y in [131, 126, 122, 143, 149, 167, 177]:
        dot("e4b674", x + 8, y)
    for y in (146, 152, 164, 171, 176):
        dot("deb679", x, y)
for x in range(0, 160, 4):
    dot("ecd197", x, 182)
for s in (0, 159):
    d = 1 if s == 0 else -1
    for i, c in enumerate(["361325", "deb567", "9f5450", "471326"]):
        line(c, (s + d * i, 41, s + d * i, 181))
    for y in range(44, 177, 5):
        dot("efd299", s + d, y)
        dot("bd7352", s + d * 4, y + 2)
        line("90404a", (s + d * 5, y, s + d * 7, y + 4, s + d * 5, y + 8))
done()

tile("skin", 160, 68, 64, 64, pale, lambda i, j: 1 - 0.024 * spot(i - 29, j - 50, 18, 11), 0.022)
done()
tile(
    "glove",
    224,
    68,
    32,
    64,
    "392238",
    lambda i, j: 0.95 + 0.19 * cos(i * 0.55) + 0.19 * cos(i * 0.98) + 0.28 * spot(i - 12, j - 27, 8, 19),
)
for x in (4, 15, 24):
    for y in (45, 51, 59):
        line("543448", (x, y, x + 4, y - 2))
done()

tile(
    "nylon",
    160,
    132,
    48,
    80,
    "8c6665",
    lambda i, j: 0.75 + 0.35 * spot(i - 20, j - 38, 9, 32) + 0.10 * cos(i * 0.4),
)
for y in range(13, 80):
    for i in range(48):
        if not (i + y) % 6 or not (i - y) % 6:
            dot("684955", i, y)
bands(0, "311729 6d313b b3805a 301629 241526 2a192b 381d33 3e1e32 552437 2b192d a76852 33202f")
for i in range(0, 49, 6):
    line("a45851", (i, 4, i + 3, 7, i, 10))
    line("a45851", (i, 4, i - 3, 7, i, 10))
    line("402137", (i - 3, 10, i, 14, i + 3, 10))
    dot("dbac75", i, 7)
line("402137", (0, 0, 0, 80))
done()
tile(
    "satin",
    208,
    132,
    48,
    26,
    "482035",
    lambda i, j: 1 + 0.16 * cos(i * 0.7) + 0.58 * spot(i - 22, j - 12, 9, 7),
)
bands(0, "160f21 e3ac66 673234")
bands(22, "a24646 371324 271324 140f1b")
done()
tile("band", 208, 158, 48, 18, "321b30", lambda i, j: 1 + 0.14 * cos(i * 0.63))
bands(0, "35172b bc804b f6cf81 4b1a2d")
bands(15, "74323a dcaa63 4b1525")
for i in range(0, 49, 8):
    line("9b4c47", (i - 4, 5, i, 11, i + 4, 5))
    line("c08763", (i - 4, 8, i, 14, i + 4, 8))
    line("e6be80", (i, 5, i, 8))
done()
tile(
    "comb",
    208,
    176,
    48,
    36,
    "c08c5b",
    lambda i, j: 0.67 + 0.31 * cos(i * pi / 4) + 0.19 * spot(i, j - 9, 40, 5),
)
bands(0, "4c2331 e7c289 e6a565 88513f")
bands(30, "442132 d19456 6a3834 462138 321a25 28182a")
for x in range(0, 49, 8):
    line("f1c887", (x, 4, x, 22))
    line("e3a455", (x, 7, x + 4, 11, x + 8, 7))
    dot("ecd39a", x + 4, 13)
done()
for i, (name, c) in enumerate(
    {
        "ink": "201425",
        "gold": "edbc74",
        "rust": "8d4b40",
        "pearl": "fcf1d3",
        "deep": "441225",
        "teal": "44918d",
        "wine": "942438",
        "bronze": "b4764a",
        "hair": "1c1d2d",
        "rouge": "c4786b",
        "shade": "a99b94",
        "cream": pale,
    }.items()
):
    tile(name, 160 + (i % 6) * 16, 212 + (i // 6) * 22, 16, 22, c, lambda x, y: 1 - 0.08 * y / 22, 0.014)
    done()
atlas.save(base / "Sable.png")
(base / "palette.json").write_text(json.dumps(tiles, indent=2) + "\n")
