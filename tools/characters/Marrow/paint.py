"""Pixel paint the shrine keeper. One 256-square diffuse atlas. Run with CPython and Pillow."""

import json
from math import cos, exp, sin, tau
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw

here = Path(__file__).resolve().parent
sheet = Image.new("RGBA", (256, 256), "#211b1e")
tiles = {}
rand = Random(181)
ink = "17191e"
shadow = "34272a"
gilt = "d9ad61"
milk = "efdca2"
rust = "885438"
oxide = "6a9582"
coal = "203336"
ember = "c74d37"


def tone(c, k=1):
    return tuple(max(0, min(255, round(i * k))) for i in bytes.fromhex(c))


def line(points, c, w=1):
    g.line(points, fill=tone(c), width=w)


def poly(points, c):
    g.polygon(points, fill=tone(c))


def dot(x, y, c):
    g.point((x, y), fill=tone(c))


def bands(y, *colors):
    for i, c in enumerate(colors):
        line((0, y + i, W, y + i), c)


def tile(t, u, v, w, h, c, fn=lambda x, y: 1, grain=0.04):
    global im, g, W, H
    W, H = w, h
    tiles[t] = [u, v, w, h]
    im = Image.new("RGBA", (W, H))
    g = ImageDraw.Draw(im)
    for y in range(H):
        for x in range(W):
            k = fn(x, y) * rand.uniform(1 - grain, 1 + grain)
            g.point((x, y), tone(c, round(k * 24) / 24))


def done():
    u, v, w, h = list(tiles.values())[-1]
    assert u + w <= 256 and v + h <= 256
    sheet.paste(im, (u, v))


def tarnish(n, colors):
    for _ in range(n):
        x = rand.randrange(W)
        y = rand.randrange(H)
        c = rand.choice(colors)
        for j in range(rand.randrange(1, 9)):
            line((x, y + j, x + rand.randrange(3), y + j), c)
            x += rand.choice([-1, 0, 0, 1])


def rivet(x, y):
    line((x - 1, y + 1, x + 1, y + 1), ink, 2)
    line((x - 1, y, x + 1, y), rust)
    dot(x, y - 1, milk)
    dot(x, y, gilt)


def tide(x, y):
    for s in (-1, 1):
        line((x + s * 2, y + 4, x + s * 6, y, x + s * 7, y - 4, x + s * 5, y - 4), shadow, 2)
        line((x + s * 2, y + 3, x + s * 6, y - 1, x + s * 7, y - 5, x + s * 5, y - 5), gilt)
        line((x + s * 2, y + 6, x + s * 5, y + 6), milk)
    poly((x - 2, y - 1, x, y - 7, x + 2, y - 1, x, y + 4), shadow)
    line((x, y - 5, x, y), milk)


# Salt-glazed porcelain, almost white in the cheekbones. A shadow behind
# the eye sockets, no irises, and a teardrop of gold at each lacrimal duct.
tile(
    "veil",
    0,
    0,
    64,
    64,
    "ddd9c4",
    lambda x, y: (
        1.04
        - 0.18 * (abs((x - 31.5) / 32) ** 2)
        - 0.27 * max(0, 1 - y / 26)
        - 0.20 * exp(-(((y - 28) / 6) ** 2))
        - 0.29 * max(0, (y - 46) / 18)
    ),
    0.016,
)
for s in (-1, 1):
    cx = 32 if s == 1 else 31

    def flip(a, cx=cx, s=s):
        return [(cx + s * x, y) for x, y in a]

    def mark(a, c, w=1):
        line(flip(a), c, w)

    def fill(a, c):
        poly(flip(a), c)

    fill([(4, 26), (7, 22), (15, 21), (22, 24), (24, 30), (20, 37), (11, 38), (5, 35)], "918276")
    fill([(6, 26), (10, 23), (20, 24), (23, 28), (20, 35), (15, 37), (8, 35)], "4d4a4b")
    fill([(7, 27), (11, 24), (19, 25), (22, 29), (19, 34), (11, 35), (8, 32)], "202531")
    fill([(8, 27), (12, 25), (17, 25), (20, 27), (20, 31), (17, 33), (11, 33), (8, 31)], "d6d6bf")
    fill([(9, 27), (13, 26), (18, 26), (19, 30), (17, 32), (11, 32), (9, 31)], "fffde6")
    mark([(5, 27), (9, 24), (13, 23), (19, 24), (23, 26), (25, 25)], ink, 2)
    mark([(21, 28), (24, 28), (26, 27)], "3a353b")
    mark([(6, 21), (10, 19), (16, 19), (20, 21)], "5c5b58")
    mark([(7, 19), (10, 18), (14, 18)], "4b4541")
    mark([(9, 35), (11, 36), (18, 35), (20, 33)], "624d45")
    mark([(16, 36), (16, 40), (15, 42), (15, 45)], "69685f")
    mark([(18, 36), (18, 40)], "a68b67")
    mark([(10, 36), (10, 40)], rust)
    fill([(8, 41), (10, 38), (12, 41), (10, 43)], "935532")
    mark([(10, 39), (10, 41)], "f0bf61")
    mark([(25, 31), (22, 34), (22, 39), (28, 43)], "95856c")
    mark([(23, 36), (27, 38)], "776e68")
    mark([(2, 29), (3, 36), (4, 38)], "ad9f8d")
    for x, y in [(6, 39), (8, 36), (15, 39), (20, 43), (12, 46)]:
        dot(cx + s * x, y, "74645a")
line((31, 32, 31, 39), "f8edd3", 2)
line((29, 39, 30, 40, 33, 40, 34, 39), "876c60")
poly((28, 48, 31, 46, 35, 48, 33, 50, 30, 50), "5c4344")
line((30, 48, 33, 48), ink)
line((30, 50, 33, 50), "b88070")
line((30, 51, 32, 51), "edd4bd")
poly((29, 14, 31, 7, 34, 14, 31, 21), "55403a")
line((31, 11, 31, 17), "dfb061", 2)
done()

# Pale roots of sea grass. Two lengths of actual cutout locks.
for i, name in enumerate(["grass", "wisp"]):
    tile(
        name,
        64 + i * 48,
        0,
        48,
        64,
        "c2c0a1",
        lambda x, y: (
            0.71
            + 0.12 * sin(x * 1.77 + 0.13 * y)
            + 0.13 * cos(x * 0.6 - 0.064 * y)
            + 0.30 * exp(-(((y - 22 - 4 * sin(x * 0.21)) / 8) ** 2))
            - 0.003 * y
        ),
        0.07,
    )
    for j in range(60):
        x = rand.randrange(W)
        y = rand.randrange(10, 47)
        line(
            (x, y, x - 1, y + rand.randrange(3, 14)), rand.choice(["747c71", "c4c3a8", "5f665e", "949580"])
        )
    if i:
        for x in range(48):
            y = round(39 + 17 * sin(x * 0.32) ** 2 + 6 * sin(x * 1.53) ** 2 - 12 * (x / 48) ** 3)
            g.line((x, y, x, 64), fill=(0, 0, 0, 0))
    done()
# Fluted gills, with a ragged edge and a luminous tip to each ray.
tile("fin", 160, 0, 64, 64, "b96d4b", lambda x, y: 0.56 + x / 88 + 0.12 * sin(0.46 * y), 0.06)
for y in range(64):
    end = int(48 + 14 * cos((y - 2) * tau / 15.1))
    g.line((end, y, 64, y), fill=(0, 0, 0, 0))
    if y % 15 in (1, 2, 3):
        line((2, y - 1, end - 3, y), [shadow, gilt, milk][y % 15 - 1])
    if y % 15 in (5, 6, 10, 12):
        dot(end - 4, y, milk)
done()
# Tide seals on axle housings, a turning spindle, and a crystal eye.
for i, name in enumerate(("seal", "pin")):
    tile(name, 224, i * 32, 32, 32, shadow)
    for d, c in [(0, ink), (1, gilt), (2, rust), (4, milk), (5, shadow), (6, coal), (7, "3c5954")]:
        g.ellipse((d, d, 31 - d, 31 - d), fill=tone(c))
    if i:
        for d, c in [(8, ink), (10, gilt), (12, rust)]:
            g.ellipse((d, d, 31 - d, 31 - d), fill=tone(c))
        line((12, 19, 19, 12), shadow, 2)
    else:
        tide(15, 15)
    done()


def cast(x, y):
    return (
        0.98
        + 0.08 * cos(x * 0.17)
        + 0.12 * sin(0.055 * x)
        + 0.035 * sin(0.65 * x)
        + 0.28 * exp(-(((x - 50) / 7) ** 2))
        - 0.18 * exp(-(((y - 12) / 9) ** 2))
    )


tile("bell", 0, 64, 128, 64, "ae7747", cast, 0.085)
tarnish(100, ["7a6045", "69806b", "68613c", "946337", "846143", "4e705c"])
bands(2, rust, milk, rust, shadow)
bands(8, shadow, gilt, rust, shadow)
bands(13, rust, gilt, shadow)
bands(45, rust, gilt, shadow, rust, shadow, milk, gilt, shadow)
bands(57, gilt, milk, "bf8745", rust, shadow, ink, shadow)
for x in range(0, 128, 8):
    line((x, 12, x + 4, 17, x + 8, 12), shadow)
    line((x + 1, 15, x + 4, 18, x + 7, 15), gilt)
    dot(x + 4, 20, milk)
    line((x, 45, x + 4, 41, x + 8, 45), shadow)
    dot(x + 4, 42, gilt)
    rivet(x + 3, 54)
for i in range(4):
    x = i * 32 + 16
    y = 30
    for d, c in [(12, shadow), (11, gilt), (10, rust), (9, "51382a"), (8, "624834")]:
        poly((x - d - 2, y, x, y - d, x + d + 2, y, x, y + d), c)
    tide(x, y)
    for s in (-1, 1):
        line((x + s * 12, y + 4, x + s * 16, y + 7, x + s * 16, y + 10), shadow)
        line((x + s * 12, y + 3, x + s * 16, y + 6, x + s * 16, y + 9), milk)
tarnish(40, ["9c7248", "67806b", "95673a"])
done()


def metal(name, x, y, col, oxidation):
    tile(
        name,
        x,
        y,
        64,
        64,
        col,
        lambda x, y: (
            0.89
            + 0.075 * sin(x * 0.24)
            + 0.087 * cos(y * 0.07)
            + 0.19 * exp(-(((x - 23) / 8) ** 2))
            + 0.06 * cos(x * 0.56)
        ),
        0.088,
    )
    tarnish(55, oxidation)
    for i in range(26):
        x, y = rand.randrange(64), rand.randrange(64)
        c = rand.choice(oxidation)
        line((x, y, x + rand.randrange(2, 6), y - 1), c)


metal("shell", 128, 64, "366763", ["223e47", "456d63", "7f704c", "628171", "87623d"])
bands(0, ink, "467163", "355052")
bands(53, ink, "9c7440", milk, rust, shadow, coal, gilt, rust, shadow, ink)
for x in range(0, 64, 16):
    line((x, 53, x + 8, 46, x + 16, 53), coal, 2)
    line((x, 52, x + 8, 45, x + 16, 52), "ac995e")
    dot(x + 8, 48, gilt)
    rivet(x + 8, 6)
done()
metal("brass", 192, 64, "bf864b", ["816044", "9e6331", "d5a059", "678070"])
done()

metal("green", 0, 128, "488580", ["3a6762", "457165", "345654", "749c83", "85764a"])
done()
metal("iron", 64, 128, "504642", ["302b2d", "76543d", "79654c", "423d3a"])
for y in (5, 56):
    bands(y, shadow, "af8957", "654533", ink)
    for x in range(3, 64, 8):
        rivet(x, y + 1)
done()
metal("blade", 128, 128, "38706c", ["6a8472", "212f35", "366460", "886440", "7f8c69"])
bands(3, ink, gilt, shadow)
for x in [2, 18, 30, 46, 62]:
    line((x, 9, x, 51), coal, 2)
    line((x + 1, 8, x + 1, 50), "7a997e")
    rivet(x, 10)
    rivet(x, 51)
for y in range(18, 47, 7):
    line((20, y, 24, y + 2, 28, y), ink, 2)
    line((20, y + 2, 24, y + 4, 28, y + 2), "618375")
bands(56, ink, rust, gilt, shadow, ink)
done()
tile(
    "bone",
    192,
    128,
    64,
    64,
    "ccb991",
    lambda x, y: 0.7 + 0.005 * y + 0.13 * sin(0.11 * x) + 0.08 * sin(0.57 * x + 0.024 * y),
    0.04,
)
tarnish(42, ["87775c", "ad9876", "c1ab83", "786548"])
done()
# A single narrow vermilion sash in this otherwise cold palette.
tile(
    "silk",
    0,
    192,
    64,
    64,
    "b3422e",
    lambda x, y: 0.92 + 0.13 * cos(x * 0.28 + 0.11 * y) + 0.12 * sin(x * 0.37 - 0.06 * y),
    0.08,
)
bands(2, shadow, gilt, shadow)
bands(54, shadow, rust, gilt, milk, shadow, ember, shadow)
for x in range(0, 64, 16):
    line((x, 52, x + 8, 48, x + 16, 52), gilt)
    line((x + 7, 41, x + 7, 47), "722c29", 2)
    line((x + 8, 41, x + 8, 47), gilt)
done()
tile(
    "rope",
    64,
    192,
    32,
    64,
    "cea967",
    lambda x, y: 0.8 + 0.24 * cos(x * 0.4 + 0.79 * y) + 0.1 * sin(0.79 * y - 0.8 * x),
    0.09,
)
done()
tile(
    "wire", 96, 192, 32, 64, "515049", lambda x, y: 0.85 + 0.26 * sin(y * 0.79) + 0.17 * cos(x * 0.37), 0.05
)
done()
tile("banner", 128, 192, 32, 64, "913325", lambda x, y: 0.88 + 0.2 * cos(x * 0.31), 0.09)
for x in (2, 28):
    line((x, 0, x, 61), shadow, 3)
    line((x, 0, x, 60), gilt)
tide(16, 40)
line((16, 0, 16, 28), gilt)
for x in range(32):
    g.line((x, int(55 + 7 * sin(x * 0.22) ** 2 - 10 * (x == 13)), x, 64), fill=(0, 0, 0, 0))
done()
metal("casing", 160, 192, "255056", ["234348", "3c6761", "81613e", "314c47", "2e4843"])
for y in [1, 8, 50, 60]:
    bands(y, ink, gilt, rust, shadow)
for x in range(0, 64, 16):
    line((x, 50, x, 9), ink, 3)
    line((x + 2, 50, x + 2, 10), "749b84")
    rivet(x + 8, 14)
    rivet(x + 8, 46)
    line((x + 8, 20, x + 8, 39), coal, 3)
    line((x + 9, 20, x + 9, 39), "487468")
done()
for i, (t, c) in enumerate([("ink", ink), ("red", ember), ("rust", rust), ("coal", coal)]):
    tile(t, 224 + 16 * (i % 2), 192 + 16 * (i // 2), 16, 16, c, grain=0.07)
    done()

tile("dial", 224, 224, 32, 32, shadow)
for d, c in [(0, ink), (1, gilt), (2, rust), (4, milk), (5, coal), (6, "dfc48c")]:
    g.ellipse((d, d, 31 - d, 31 - d), fill=tone(c))
for j in range(24):
    a = j * tau / 24
    r = 8 if j % 2 else 6
    line((16 + sin(a) * 10, 16 + cos(a) * 10, 16 + sin(a) * r, 16 + cos(a) * r), ink)
for x in range(6, 26):
    y = int(20 + 1.5 * sin(x))
    line((x, y, x, 24), coal)
    dot(x, y, oxide)
    if x % 2 == 0:
        dot(x, y + 1, milk)
line((13, 11, 16, 8, 19, 11), rust)
done()
sheet.save(here / "Marrow.png")
(here / "palette.json").write_text(json.dumps(tiles, indent=2) + "\n")
