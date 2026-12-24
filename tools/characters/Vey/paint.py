"""Draw Vey's diffuse atlas directly at native texel resolution. Run with CPython + Pillow."""

import json
from math import cos, exp, pi, sin
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw

R = Random(57)
folder = Path(__file__).resolve().parent
sheet = Image.new("RGBA", (256, 256), (27, 23, 23, 255))
tiles = {}


def tile(name, x, y, w, h, c):
    global im, g, W, H
    W, H = w, h
    tiles[name] = [x, y, w, h]
    im = Image.new("RGBA", (W, H), c)
    g = ImageDraw.Draw(im)


def put():
    x, y, w, h = list(tiles.values())[-1]
    assert x + w <= 256 and y + h <= 256
    sheet.paste(im, (x, y))


def rgb(c):
    return tuple(bytes.fromhex(c.strip("#"))) if isinstance(c, str) else c


def tone(c, k):
    return tuple(max(0, min(255, int(i * k))) for i in rgb(c)[:3])


def field(name, x, y, w, h, c, fn, noise=0.05):
    tile(name, x, y, w, h, "#161014")
    for j in range(H):
        for i in range(W):
            k = fn(i, j) * R.uniform(1 - noise, 1 + noise)
            g.point((i, j), tone(c, round(k * 16) / 16))


def L(coords, c, width=1):
    g.line(coords, fill=rgb(c), width=width)


def box(coords, c):
    g.rectangle(coords, fill=rgb(c))


def poly(coords, c):
    g.polygon(coords, fill=rgb(c))


def dot(x, y, c):
    g.point((x, y), fill=rgb(c))


def band(y, c):
    L([(0, y), (W - 1, y)], c)


def edge(y, c):
    for i, col in enumerate(c.split()):
        band(y + i, col)


def dots(y, s, c):
    for i in range(1, W, s):
        dot(i, y, c)


def emblem(x, y, large=False):
    # Two envelope wings and a falling drop. The same stamp is used on the mail.
    for t in [-1, 1]:
        for i, k in enumerate([7, 6, 4]):
            L((x + t * 2, y + i * 2, x + t * k, y - 3 + 2 * i), "372522", 3)
            L((x + t * 2, y + i * 2 - 1, x + t * k, y - 4 + 2 * i), "c9a364")
    poly((x, y - 3, x - 2, y, x, y + 6, x + 2, y), "573626")
    L((x, y - 2, x, y + 3), "efd295")
    if large:
        for t in [-1, 1]:
            L((x + t * 3, y + 4, x + t * 8, y + 1, x + t * 10, y - 5), "c59a50")
            L((x + t * 3, y - 5, x + t * 1, y - 7), "e1be7e")
        dot(x, y + 7, "ead29b")


# The face is projected from the front. A single texel is about 1.6 model cm.
field(
    "face",
    0,
    0,
    64,
    56,
    "dedac2",
    lambda i, j: (
        1
        - 0.13 * (abs(i - 31.5) / 32) ** 3
        - 0.22 * max(0, (j - 40) / 16) ** 1.4
        - 0.29 * max(0, 1 - j / 23)
        - 0.12 * exp(-(((j - 26) / 5) ** 2))
    ),
    0.015,
)
# Save a clean version before drawing the features. The back of the head
# samples the same skin ramp, rotated to fit a free strip in the atlas.
skin = im.copy()
for y in range(56):
    for x in range(32):
        if ((x - 18) / 10) ** 2 + ((y - 31) / 3) ** 2 < 1 and R.random() < 0.68:
            for i in [x, 63 - x]:
                dot(i, y, R.choice(["b9aa94", "c6b59e", "c8bba8"]))
for s in [-1, 1]:

    def eye(points, c, w=1, s=s):
        L([(32 + (s - 1) // 2 + s * x, y) for x, y in points], c, w)

    def patch(points, c, s=s):
        poly([(32 + (s - 1) // 2 + s * x, y) for x, y in points], c)

    eye([(5, 18), (10, 18), (15, 16), (20, 16)], "706558")
    eye([(6, 17), (12, 16), (16, 15), (20, 16)], "393034")
    patch(
        [(4, 23), (14, 18), (23, 20), (24, 25), (19, 31), (10, 32), (6, 29)], "988879"
    )
    patch(
        [(6, 24), (10, 21), (19, 20), (22, 23), (20, 28), (16, 30), (9, 29)], "544546"
    )
    patch(
        [(7, 24), (11, 22), (19, 21), (20, 24), (18, 27), (16, 28), (10, 28), (8, 27)],
        "e9e4cb",
    )
    patch([(9, 24), (12, 22), (19, 22), (18, 26), (16, 27), (10, 27)], "fffce3")
    eye([(5, 25), (7, 22), (12, 20), (18, 20), (22, 21), (25, 20)], "271e22", 2)
    eye([(7, 24), (11, 21), (18, 21), (21, 22)], "4e3c36")
    eye([(20, 24), (24, 23)], "291e24")
    eye([(19, 21), (21, 18)], "392c28")
    eye([(8, 29), (11, 30), (16, 29), (20, 27)], "766055")
    eye([(8, 31), (10, 32), (16, 31)], "a99481")
    eye([(20, 27), (20, 31), (19, 33)], "453032")
    eye([(17, 30), (17, 32)], "6d4942")
    for x, y in [(20, 35), (12, 34), (24, 32), (5, 34), (9, 33), (14, 35)]:
        eye([(x, y), (x, y)], "8c6550")
    eye([(1, 26), (2, 31), (3, 34)], "bbaf99")
L((31, 30, 31, 34), "f0e6ca", 2)
L((29, 35, 30, 36, 33, 36, 34, 35), "877260")
L((30, 36, 33, 36), "72564e")
L((28, 43, 31, 42, 35, 43), "654143")
L((30, 42, 33, 42), "523c39")
L((30, 44, 32, 44), "ac8371")
L((30, 45, 32, 45), "e0c9ad")
put()


tile("nape", 128, 160, 56, 26, "#dedac2")
for v in range(26):
    for u in range(56):
        dot(u, v, skin.getpixel((round(v * 63 / 25), u)))
put()


# Ink-coloured locks. Broken rakes of aubergine light pick out the growth direction.
def locks(i, j):
    x = i + 0.6 * sin(j * 0.11 + i * 0.45)
    return (
        0.74
        + 0.23 * cos(1.1 * x)
        + 0.11 * cos(x * 2.6)
        + 0.26 * cos(0.54 * x)
        + 0.42 * exp(-(((j - 18 - 2 * cos(x * 0.34)) / 5) ** 2))
        - 0.12 * j / 50
    )


field("hair", 64, 0, 64, 56, "31262b", locks, 0.11)
for k in range(58):
    x = R.randrange(64)
    y = R.randrange(8, 34)
    L(
        (x, y, x, y + R.randrange(3, 12)),
        R.choice(["422e31", "50383b", "1d1820", "372a2c"]),
    )
put()


def cut(name, X, w, h, paths):
    tile(name, X, 0, w, h, (0, 0, 0, 0))
    for pts in paths:
        poly(pts, "241b22")
    for j in range(h):
        for i in range(w):
            if im.getpixel((i, j))[3]:
                x = i + int(cos(j * 0.08) * 3)
                c = tone("32262e", locks(x, j) * R.uniform(0.95, 1.08))
                if j > h * 0.69:
                    c = tone(c, 0.75)
                dot(i, j, c)
    put()


cut(
    "bangs",
    128,
    64,
    52,
    [
        (0, 0, 63, 0, 63, 28, 55, 23, 47, 27, 38, 26, 24, 27, 10, 24, 0, 40),
        (0, 15, 15, 11, 4, 41, 0, 46),
        (5, 22, 19, 13, 10, 40, 8, 43, 9, 36, 5, 39),
        (12, 16, 24, 11, 20, 29, 13, 38, 16, 29, 10, 35),
        (19, 20, 32, 14, 27, 30, 22, 35, 23, 31, 18, 36),
        (25, 16, 36, 20, 34, 30, 29, 41, 30, 32, 26, 35),
        (32, 16, 43, 10, 46, 35, 41, 31, 40, 36, 36, 29, 33, 32),
        (42, 16, 54, 11, 56, 39, 45, 29, 48, 37),
        (52, 19, 63, 21, 63, 50, 59, 37, 58, 42),
    ],
)
cut(
    "tress",
    192,
    32,
    56,
    [
        (
            0,
            0,
            31,
            0,
            30,
            39,
            26,
            35,
            30,
            51,
            22,
            45,
            19,
            52,
            18,
            44,
            14,
            53,
            12,
            40,
            7,
            49,
            7,
            40,
            2,
            52,
            0,
            33,
        )
    ],
)
tile("plume", 224, 0, 32, 56, (0, 0, 0, 0))
for j in range(3, 52):
    w = int((sin((j - 2) * pi / 51) ** 0.8) * 13)
    for s in [-1, 1]:
        k = (j // 3) * 3
        if j % 3 == 0 and w > 1:
            L((15, j, 15 + s * w, k - 6), "594337", 2)
            L((15, j - 1, 15 + s * w, k - 7), "c7b68a" if s < 0 else "978061", 2)
            L((15, j - 2, 15 + s * (w - 1), k - 7), "f1dfb3" if s < 0 else "c9b08a")
L((16, 1, 16, 55), "795538")
L((15, 0, 15, 55), "d9ad62")
L((14, 3, 14, 37), "f3dcb4")
put()


def folds(i, j):
    return cos((i + 2 * sin(j * 0.068 + i * 0.16)) * 0.56)


field(
    "cape",
    0,
    56,
    112,
    52,
    "843e36",
    lambda i, j: (
        0.65
        + 0.44 * sin(0.75 + j * 0.061)
        + 0.105 * folds(i, j)
        + 0.061 * sin(i * 1.29 + j * 0.18)
    ),
    0.074,
)
edge(0, "311e22 542329 b25e49")
edge(
    40,
    "55212a 491f25 c78953 8e5035 54212a 401a22 53212b b27c49 784333 3d1b22 2c171d 211519",
)
for x in range(0, 112, 4):
    L((x, 44, x + 1, 45), "e8bb70")
for x in (0, 55, 111):
    L((x, 0, x, 39), "441e22")
    L((x + 1, 3, x + 1, 38), "a05942")
for x in [13, 34, 77, 98]:
    L((x, 33, x + 2, 36, x, 39, x - 2, 36, x, 33), "c69457")
    dot(x, 36, "f1d297")
for j in range(4, 30, 6):
    L((52, j, 59, j), "482624", 2)
    box((53, j, 54, j + 1), "cb9656")
    box((57, j, 58, j + 1), "916238")
put()
field(
    "hat",
    112,
    56,
    80,
    42,
    "743232",
    lambda i, j: (
        0.98
        + 0.13 * cos(i * 0.48)
        + 0.12 * cos(i * 0.17)
        - j * 0.009
        + 0.2 * exp(-(((j - 20) / 3) ** 2))
    ),
    0.067,
)
edge(19, "9c5542 b16346 4a2227")
edge(
    26,
    "481d25 bd8050 76432c 41262a 301e23 382528 362329 291a20 29191c 180f18 a07442 d6a865 593224 26191e 23171d 17121b",
)
dots(33, 3, "88583e")
for x in (10, 70):
    box((x - 1, 30, x + 1, 32), "976339")
    dot(x, 30, "f6d599")
put()
field(
    "seal", 192, 56, 24, 24, "593421", lambda i, j: 0.95 - 0.23 * cos(i) - 0.1 * j / 24
)
for r, c in [
    (11, "261b19"),
    (10, "c89a5c"),
    (9, "956032"),
    (8, "d4a455"),
    (7, "4e3021"),
    (6, "6c3926"),
]:
    g.ellipse((11 - r, 11 - r, 11 + r, 11 + r), fill=rgb(c))
emblem(11, 12)
put()
field(
    "visor",
    216,
    56,
    40,
    16,
    "392328",
    lambda i, j: 0.84 + 0.21 * cos(i * 0.29) + 0.22 * sin(j * 0.71),
)
edge(12, "1d141a 24181b a67744 241516")
put()
field("band", 216, 72, 40, 14, "493029", lambda i, j: 0.8 + 0.15 * sin(2 * i))
edge(0, "150f15 9e734a 6b472f")
edge(10, "33251d 694431 99673c 21151a")
dots(3, 3, "c4905b")
dots(9, 3, "947350")
put()
field(
    "brass",
    192,
    86,
    64,
    20,
    "a67b40",
    lambda i, j: 0.79 + 0.39 * cos((i + 9) * 0.3) + 0.2 * sin(i * 0.96) - j * 0.009,
    0.082,
)
edge(0, "42281d e5be79 b78d4e")
edge(16, "684225 a16c33 c99b64 3e271f")
put()
field(
    "fold",
    112,
    98,
    80,
    10,
    "c5ab7d",
    lambda i, j: 0.85 + 0.17 * cos(i * 0.54) + 0.089 * sin(i * 1.23) - j * 0.023,
)
put()

field(
    "skirt",
    0,
    108,
    128,
    78,
    "485253",
    lambda i, j: (
        0.78
        + 0.24 * cos((i + 0.6 * sin(0.18 * j + i * 0.36)) * pi / 4)
        + 0.067 * sin(i * 1.57)
        + 0.17 * sin(0.5 + j * 0.047)
        - 0.18 * exp(-(((j - 6) / 6) ** 2))
    ),
    0.069,
)
for i in range(128):
    for j in range(R.randint(1, 8), R.randint(52, 70)):
        if i % 8 == 3:
            dot(i, j, "263033")
        if i % 8 == 7 and R.random() < 0.52:
            dot(i, j, "56605a")
    for j in range(9):
        if R.random() < 0.34:
            dot(i, 68 - j, R.choice(["645642", "736247", "3e3f35"]))
edge(
    66,
    "1e2629 282e2d 957852 575341 252529 23242a 302629 2b2526 43362e 745942 332e29 211e22",
)
for i in range(0, 128, 8):
    L((i - 4, 74, i, 70, i + 4, 74), "846342")
    L((i - 1, 72, i + 1, 72), "c9a96f")
    dot(i, 63, "a39066")
    L((i, 61, i, 57), "77664b")
    L((i + 2, 62, i + 4, 63, i + 6, 62), "837954")
put()

field(
    "sleeve",
    128,
    108,
    44,
    52,
    "b59f78",
    lambda i, j: (
        0.88
        + 0.14 * folds(i, j)
        + 0.055 * cos(i * 1.95)
        - 0.24 * abs(j / 26 - 1) ** 4
        + 0.09 * sin(j * 0.39 + i * 0.3)
    ),
    0.062,
)
edge(
    7,
    "5e4a38 412e2c 623d2e 8a4632 73372c 7d4032 652c29 643029 522929 482322 bf8445 432d28",
)
dots(10, 4, "bb7950")
edge(44, "45332d 6d4a3b b08351 8e6d47 46322b 462e26 2f211e 181618")
put()
field(
    "bodice",
    172,
    108,
    36,
    52,
    "626454",
    lambda i, j: (
        0.85
        + 0.07 * sin(j * 0.7 + i * 0.2)
        + 0.11 * cos(i * 0.89)
        + 0.1 * cos(j * 0.71 - i * 0.23)
        - 0.24 * (j < 18)
    ),
    0.054,
)
for i in [1, 12, 17, 23, 33]:
    L((i, 0, i, 51), "393733")
    L((i + 1, 0, i + 1, 51), "74725a")
for j in range(0, 46, 6):
    L((15, j, 20, j + 5), "ba9462")
    L((15, j + 5, 20, j), "866b47")
put()
field(
    "bag",
    208,
    108,
    48,
    52,
    "875733",
    lambda i, j: (
        0.68
        + sin(i * 0.064) * 0.32
        + 0.11 * sin(i * 0.2 + j * 0.12)
        + 0.1 * cos(j * 0.5)
        - j * 0.002
    ),
    0.101,
)
for x in [0, 1, 46, 47]:
    L((x, 0, x, 52), "3c291f")
for x in (3, 44):
    L((x, 0, x, 51), "aa7442")
for y in range(0, 50, 3):
    for x in (4, 43):
        dot(x, y, "e6be82")
for i in range(1, 47):
    y = int(22 - abs(i - 24) * 0.28)
    L((i, y, i, y + 4), "392620")
    dot(i, y + 1, "58311f")
    dot(i, y - 1, "d09955")
    if i % 3:
        dot(i, y - 2, "b18151")
emblem(24, 11)
for x in [10, 37]:
    box((x - 3, 15, x + 3, 39), "291917")
    box((x - 2, 15, x + 2, 37), "583123")
    L((x - 1, 16, x - 1, 35), "795336")
    L((x - 4, 27, x - 4, 22, x + 4, 22, x + 4, 27, x - 4, 27), "cd9b53", 2)
    L((x, 23, x, 27), "f2d382")
    for y in [18, 30, 33]:
        dot(x, y, "cea664")
edge(46, "48291d 9b6b3d 503322 452b1d 2e221d 22191a")
put()
field(
    "boot",
    0,
    186,
    38,
    66,
    "392b27",
    lambda i, j: (
        0.88
        + 0.15 * cos(i * 0.55)
        + 0.26 * exp(-(((i - 16) / 5) ** 2))
        + 0.14 * sin(j * 0.56 + i * 0.3)
    ),
    0.076,
)
edge(0, "1c1716 966841 755339 281a19 281c1c 523329 6f5038 38241e 251919")
for x in (12, 25):
    L((x, 10, x, 62), "1a1416", 2)
    L((x - 1, 10, x - 1, 58), "7a583d")
for j in range(11, 53, 6):
    L((14, j, 23, j + 5), "201319", 2)
    L((23, j, 14, j + 5), "221818", 2)
    L((14, j, 23, j + 5), "956e46")
    L((23, j, 14, j + 5), "725333")
    for x in (14, 23):
        box((x, j, x + 1, j + 1), "ad8456")
edge(56, "21171c 473126 76513a 3e2c27 402824 30201b 281d1a 181317 140f16")
put()
field(
    "shoe",
    38,
    186,
    48,
    30,
    "433328",
    lambda i, j: 0.7 + 0.3 * cos(i * 0.25) + 0.24 * sin(0.067 * i),
)
edge(
    14,
    "221619 392820 8b6848 634532 362723 24191d 191319 291c18 34241c 2b1e1b 1c1616 261915 271c19 211819 171014 191214",
)
dots(17, 3, "c09d62")
put()
field(
    "sock",
    38,
    216,
    42,
    23,
    "908367",
    lambda i, j: (
        0.78
        - 0.1 * cos(i * pi)
        + 0.14 * cos(i * 0.86)
        + 0.081 * sin(j * 0.65 + i * 0.2)
    ),
)
put()
field(
    "letter",
    88,
    186,
    56,
    38,
    "e3ce9f",
    lambda i, j: 0.96 - 0.078 * sin(i * 0.35) + 0.04 * sin(j * 0.7),
    0.04,
)
for y in (0, 36, 37):
    band(y, "886748")
L((1, 34, 25, 13, 54, 33), "aa8e5f")
L((0, 0, 28, 25, 55, 0), "88734d", 3)
L((0, 0, 28, 22, 55, 0), "f6e0b2")
for r, c in [(6, "623929"), (5, "7b211f"), (4, "be4831"), (3, "8f2a26")]:
    g.ellipse((28 - r, 21 - r, 28 + r, 21 + r), fill=rgb(c))
L((26, 20, 28, 22, 30, 20), "f89156")
L((2, 6, 6, 6, 7, 8, 10, 7, 11, 9), "89734d")
box((46, 2, 52, 8), "76613d")
box((47, 3, 51, 7), "b16744")
dot(49, 5, "f5d997")
put()
field(
    "glove",
    144,
    186,
    24,
    28,
    "493232",
    lambda i, j: 0.77 + 0.17 * cos((i + 0.7) * 1.07) + 0.12 * sin(j * 0.7),
    0.071,
)
edge(1, "ac7548 4f3026 221923 392027 271921 69432d 9e6a40")
dots(9, 4, "956748")
L((8, 18, 12, 13, 16, 18, 12, 22, 8, 18), "9f6442")
dot(12, 17, "dbc089")
put()
field(
    "scarf",
    168,
    186,
    88,
    28,
    "cac2a2",
    lambda i, j: (
        0.84
        + 0.115 * cos(i * 0.39 + j * 0.62)
        + 0.06 * sin(j * 1.1 - i * 0.23)
        + 0.085 * sin(i * 0.44)
        - 0.16 * abs(j - 13) / 13
    ),
    0.066,
)
# A rolled edge, wrapped diagonal folds and a fine inner seam.
for x in range(W):
    y = round(12 + 4 * sin(x * 0.137) - 1.8 * cos(x * 0.08))
    for dy, c in [
        (-2, "dfd2b2"),
        (-1, "bcaf95"),
        (0, "8a7967"),
        (1, "6d6055"),
        (2, "a6957e"),
    ]:
        dot(x, y + dy, tone(c, 0.92 + 0.07 * cos(x * 0.38)))
edge(0, "60524a 887564 c0ae8a ead6ae")
edge(23, "978168 6d5440 483532 876436 33241d")
put()
field(
    "finger",
    144,
    214,
    20,
    32,
    "d6cbae",
    lambda i, j: 0.78 + 0.2 * cos((i - 6) * 0.31) + 0.07 * sin(j * 0.56),
)
edge(0, "25191e 493031 593735 473031 442826 24171c 785334 815c45 65442e")
put()
field(
    "leather",
    164,
    214,
    48,
    34,
    "64412e",
    lambda i, j: 0.78 + 0.1 * cos(i * 0.56) + 0.11 * sin(i * 0.19 + j * 0.65),
    0.11,
)
edge(0, "261b16 47362a a57242 835934 5b3c28")
edge(28, "3c2820 a27842 4a3326 261c18 21191b 19111a")
put()
field(
    "cuff",
    212,
    214,
    44,
    34,
    "4f302c",
    lambda i, j: 0.79 + 0.08 * sin(j * 0.54) + 0.13 * cos(i * 0.71),
    0.08,
)
for y in (1, 24):
    edge(y, "261a1a 94633b 6a4a2e 3e241e 231a1d 261a1a 694b35 261819")
    dots(y + 4, 4, "dca967")
put()
field(
    "strap",
    80,
    224,
    64,
    24,
    "432725",
    lambda i, j: 0.7 + 0.1 * cos(i * 0.3) + 0.28 * sin(j * 0.137),
    0.084,
)
edge(0, "1b1416 231917 593721 865c38 57331d")
edge(19, "47271e 946136 5f3a23 281b18 161016")
dots(6, 3, "a17b4b")
dots(17, 3, "b68e55")
put()
field(
    "cord",
    38,
    239,
    42,
    12,
    "554031",
    lambda i, j: 0.8 + 0.21 * sin(i * 0.72 + j * 0.43),
)
put()
# Small chips for hard edges and turned-under hems.
for i, (name, colour) in enumerate(
    {
        "black": "1e181c",
        "ink": "241b20",
        "red": "57252a",
        "gold": "be8b4e",
        "shadow": "302126",
        "rim": "835039",
        "milk": "dfd5b9",
        "slate": "27272c",
        "brown": "3f2b1f",
        "iron": "594335",
        "wine": "783127",
        "wick": "c28a52",
        "ear": "b69e82",
        "paper": "cfb583",
    }.items()
):
    tile(name, 84 + i * 12, 249, 12, 7, "#" + colour)
    put()
sheet.save(folder / "Vey.png")
(folder / "palette.json").write_text(json.dumps(tiles, indent=1) + "\n")
