"""Rook's painted atlas. Run with Python and Pillow at the native pixel scale."""

import json
from math import cos, pi, sin
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw

rng = Random(375)
out = Path(__file__).resolve().parent
sheet = Image.new("RGBA", (256, 256), "#171619")
layout = {}


def swatch(c, k=1):
    return tuple(max(0, min(255, round(i * k))) for i in bytes.fromhex(c))


def tile(name, x, y, w, h, c, shade=lambda x, y: 1, noise=0.054):
    global d, im, W, H
    layout[name] = [x, y, w, h]
    im = Image.new("RGBA", (w, h))
    W, H = w, h
    d = ImageDraw.Draw(im)
    for j in range(h):
        for i in range(w):
            k = shade(i, j) + rng.uniform(-noise, noise)
            im.putpixel((i, j), swatch(c, round(k * 17) / 17))


def save():
    x, y, w, h = list(layout.values())[-1]
    assert x + w <= 256 and y + h <= 256
    sheet.paste(im, (x, y))


def p(coords, c):
    d.polygon(coords, fill=swatch(c))


def l(coords, c, w=1):
    d.line(coords, fill=swatch(c), width=w)


def bar(y, colours):
    for n, c in enumerate(colours.split()):
        l([0, y + n, W - 1, y + n], c)


def studs(y, step=12):
    for x in range(step // 2, W, step):
        d.ellipse((x - 2, y - 1, x + 2, y + 2), fill="#35222a")
        d.ellipse((x - 1, y - 1, x + 1, y + 1), fill="#ab753b")
        l([x - 1, y, x, y - 1], "efcf88")


def stitches(y, c):
    for x in range(1, W, 4):
        l([x, y, x + 1, y], c)


def nicks(count, c, a=5):
    for _ in range(count):
        x = rng.randrange(W)
        y = rng.randrange(H)
        l([x, y, x + rng.randrange(a), y - rng.randrange(3)], c)


# Projection across the frontal half of the cranium. The torn brow is unilateral.
tile(
    "mask", 0, 0, 96, 76, "50505c", lambda x, y: 1.18 - abs(x - 48) * 0.004 - 0.002 * y
)
for s in (-1, 1):

    def f(coords, c, w=0, s=s):
        pts = [(48 - (s < 0) + s * x, y) for x, y in coords]
        if w:
            l(pts, c, w)
        else:
            p(pts, c)

    f(
        [
            (0, 0),
            (0, 25),
            (5, 33),
            (3, 17),
            (14, 29),
            (12, 20),
            (27, 26),
            (22, 21),
            (39, 22),
            (35, 12),
            (46, 16),
            (47, 0),
        ],
        "383844",
    )
    f(
        [(5, 9), (12, 15), (5, 12), (19, 24), (16, 17), (32, 23), (26, 18), (39, 19)],
        "454653",
    )
    f(
        [
            (0, 42),
            (8, 35),
            (17, 32),
            (37, 27),
            (47, 29),
            (37, 31),
            (45, 32),
            (39, 36),
            (43, 36),
            (33, 42),
            (10, 51),
        ],
        "30303a",
    )
    f([(1, 44), (7, 35), (26, 29), (38, 31), (31, 40), (23, 43), (17, 46)], "251f29")
    f([(7, 37), (24, 32), (35, 31), (29, 37), (21, 41), (10, 41)], "8c5843")
    f([(8, 37), (21, 33), (30, 32), (26, 37), (22, 39), (13, 40), (9, 39)], "f4e1a0")
    f([(10, 37), (22, 34), (27, 34), (22, 38), (12, 39)], "fffde6")
    f([(6, 38), (9, 35), (19, 31), (32, 29), (36, 30)], "18151c", 2)
    f([(11, 33), (19, 30), (26, 29)], "a8a193", 1)
    f([(8, 41), (16, 43), (26, 41), (21, 44)], "625055")
    f(
        [(0, 45), (10, 43), (20, 48), (32, 41), (30, 45), (47, 37), (47, 75), (0, 75)],
        "a79f94",
    )
    f(
        [(0, 49), (11, 48), (26, 54), (39, 44), (37, 49), (47, 42), (47, 67), (0, 67)],
        "d2c8b3",
    )
    f([(0, 43), (5, 32), (2, 35), (1, 25), (0, 22)], "8c8983")
    f([(0, 55), (19, 65), (34, 60), (47, 51), (47, 75), (0, 75)], "91877e")
    f([(36, 42), (42, 40)], "6b6667", 1)
    f([(7, 20), (16, 26), (14, 23), (24, 26), (12, 28)], "7f7b79")
l([81, 14, 75, 23, 69, 28], "302129", 3)
l([82, 14, 76, 23, 70, 28], "b47d69")
l([65, 41, 63, 48, 57, 56], "6e4943", 3)
l([66, 41, 64, 48, 58, 56], "e9ac83")
save()


def fur(name, x, y, w, h, c, dark, light):
    tile(
        name,
        x,
        y,
        w,
        h,
        c,
        lambda x, y: 0.82 + 0.16 * sin(pi * y / h) + 0.06 * sin(0.42 * x + 0.08 * y),
    )
    for n in range(w * 2):
        i = rng.randrange(-2, w + 3)
        j = rng.randrange(h)
        r = rng.randrange(3, max(5, h // 3))
        a = rng.randrange(-3, 4)
        p([(i - 1, j), (i + a, j + r), (i + 1, j + 1)], rng.choice((dark, light)))
    save()


fur("pelt", 96, 0, 64, 76, "494956", "343440", "575763")
tile(
    "snout",
    160,
    0,
    96,
    46,
    "d1c4ac",
    lambda i, j: 1.08 - 0.07 * cos(i * pi / 12) - 0.09 * j / 46,
)
for s in (-1, 1):

    def half(coords, c, w=0, s=s):
        pts = [(48 - (s < 0) + s * x, y) for x, y in coords]
        if w:
            l(pts, c, w)
        else:
            p(pts, c)

    half(
        [
            (0, 0),
            (0, 45),
            (5, 45),
            (11, 31),
            (15, 22),
            (11, 26),
            (15, 10),
            (11, 12),
            (12, 0),
        ],
        "807b79",
    )
    half([(0, 0), (0, 35), (4, 26), (6, 28), (7, 12), (9, 15), (10, 0)], "565564")
    half([(1, 11), (4, 18), (8, 12), (4, 23)], "72717a")
    for i, j in [(17, 27), (23, 23), (28, 33), (22, 37), (19, 33), (16, 39)]:
        half([(i, j), (i + 1, j)], "685550", 2)
    half([(33, 0), (30, 17), (27, 25), (31, 20), (28, 46), (47, 46), (47, 0)], "625252")
    half([(38, 0), (35, 34), (31, 46), (47, 46), (47, 0)], "251e28")
save()
tile("nose", 160, 46, 52, 30, "27232d", lambda x, y: 1.25 - 0.7 * y / 30)
for s in (-1, 1):
    l(
        [(25 + s * x, y) for x, y in [(6, 17), (11, 11), (17, 10), (20, 14), (18, 21)]],
        "130f17",
        4,
    )
    l([(25 + s * x, y) for x, y in [(6, 13), (11, 8), (17, 8)]], "56505b")
l([(12, 5), (22, 4), (32, 5)], "86818a", 2)
l([(17, 4), (21, 4)], "b7ad9c")
l([(25, 22), (25, 29)], "100f14")
save()
tile(
    "ear", 212, 46, 44, 30, "58414a", lambda x, y: 0.93 + 0.18 * cos(x * 0.9 + 0.4 * y)
)
p(
    [
        (0, 1),
        (9, 16),
        (5, 15),
        (10, 28),
        (35, 29),
        (38, 23),
        (32, 25),
        (43, 1),
        (43, 29),
        (0, 29),
    ],
    "92887e",
)
p(
    [
        (1, 10),
        (15, 24),
        (13, 19),
        (21, 26),
        (30, 20),
        (30, 26),
        (42, 12),
        (43, 29),
        (0, 29),
    ],
    "bfb299",
)
save()
fur("slate", 0, 76, 32, 60, "5c5c69", "474652", "73727c")
fur("salt", 32, 76, 32, 60, "c3baaa", "a79d91", "e1d5bb")
fur("tarn", 64, 76, 32, 60, "969293", "7c787d", "bfb6a8")
fur("blackfur", 96, 76, 32, 60, "35343e", "24232e", "474553")
tile(
    "haft",
    128,
    76,
    32,
    60,
    "705142",
    lambda x, y: 0.9 + 0.1 * cos(x * 1.1 + 0.4 * sin(y * 0.46)) + 0.09 * cos(x * 2.7),
)
for i in range(40):
    x, y = rng.randrange(W), rng.randrange(H)
    l(
        [x, y, x + rng.randrange(-1, 2), y + rng.randrange(3, 19)],
        rng.choice(("523936", "996c49")),
    )
save()

# Oilcloth, wool and scale iron have different grain and reflected light.
tile(
    "slicker",
    160,
    76,
    96,
    60,
    "db8534",
    lambda x, y: (
        0.94
        + 0.12 * cos(0.39 * x + 0.025 * y)
        + 0.046 * sin(0.12 * x - 0.4 * y)
        - 0.2 * (y < 6)
    ),
)
nicks(65, "a85a2e")
nicks(44, "eea24a")
bar(0, "64312a 8e4328 d07933 eab047")
bar(
    46,
    "af5429 602929 52252a e8ac51 ffc869 995129 6c3528 4e2226 692d27 442329 ce7030 e59041 7b3725 341f26",
)
stitches(44, "f2ba66")
for i in range(0, W, 8):
    l([i, 53, i + 2, 51, i + 4, 53, i + 6, 51, i + 8, 53], "eb9a45")
save()

tile(
    "coat",
    0,
    136,
    96,
    66,
    "39605e",
    lambda x, y: (
        1
        + 0.13 * sin(x * 0.33 + y * 0.02)
        + 0.05 * cos(x * 0.89 + y * 0.08)
        - 0.20 * (y < 8)
        - 0.19 * (y < 4)
    ),
)
for i in [6, 21, 35, 59, 74, 89]:
    l([i, 5, i, 62], "294749")
    l([i + 1, 5, i + 1, 62], "47706b")
for i in range(3):
    x = 46 + i * 2
    l([x, 0, x, 62], ["1b3339", "182d32", "558072"][i])
for y in range(8, 46, 8):
    l([43, y + 1, 52, y + 1], "17262c", 2)
    l([44, y, 51, y], "925738")
    l([45, y, 46, y], "e9c16b")
    l([50, y, 51, y], "c49657")
nicks(33, "254044", 4)
bar(58, "244247 1c3339 c09556 84583e 1c3339 345356 426962 14262e")
stitches(56, "80917a")
save()
tile(
    "iron",
    96,
    136,
    80,
    66,
    "4a555e",
    lambda x, y: (
        0.93
        + 0.06 * cos(0.47 * x)
        + 0.12 * sin(0.1 * x)
        + 0.25 * (24 < y < 32)
        - 0.17 * (y > 40)
        + 0.08 * (y == 22)
    ),
)
nicks(130, "333741")
nicks(70, "747777")
nicks(22, "88533d")
bar(0, "241d26 8d5a32 e5b761 f9d07b b08046 633d2b 31272b 262432 869091")
bar(55, "1f202b 161823 b98950 e3b16f dfa254 9d643a 654132 36252c 262330 191b24 15151e")
studs(14, 10)
studs(49, 10)
save()
tile(
    "wool",
    176,
    136,
    40,
    66,
    "484653",
    lambda x, y: (
        0.89
        + 0.12 * cos(x * 0.74 + 0.86 * sin(y * 0.31))
        + 0.1 * sin(0.41 * y + 0.28 * x)
    ),
)
nicks(25, "393945", 3)
save()
tile(
    "boot",
    216,
    136,
    40,
    66,
    "573a33",
    lambda x, y: 0.92 + 0.10 * sin(x * 0.32) + 0.06 * cos(y * 0.45),
)
nicks(18, "86573b")
for i in [10, 27]:
    l([i, 0, i, 65], "352228", 2)
    l([i + 1, 0, i + 1, 65], "865744")
for y in [0, 6, 44, 58]:
    bar(y, "211821 b67443 73432d 61372c 482729 2d1b21")
    l([15, y + 1, 15, y + 4, 22, y + 4, 22, y + 1, 15, y + 1], "d39d52")
    l([18, y + 3, 22, y + 3], "f2d587")
for y in range(15, 39, 6):
    l([13, y, 24, y + 6], "352225", 2)
    l([13, y, 24, y + 6], "b49064")
    l([13, y + 6, 24, y], "cda571")
save()

tile("band", 0, 202, 64, 38, "663f30", lambda i, j: 1 + 0.12 * sin(j * 0.43))
bar(0, "1a121b 51302b b9834a 805034 2d1c22")
bar(30, "382227 a06743 bf854b 3b2224 301c22 20171a")
stitches(7, "ce9354")
stitches(27, "be7f44")
studs(17, 16)
save()
tile(
    "rope",
    64,
    202,
    24,
    38,
    "c19d68",
    lambda i, j: 0.88 + 0.18 * sin((j + i * 0.55) * pi / 4),
)
for j in range(-8, 55, 8):
    l([0, j, 24, j - 13], "5e392a", 2)
    l([0, j + 1, 24, j - 12], "f1cf83")
save()
tile(
    "wrap",
    88,
    202,
    20,
    38,
    "8c3623",
    lambda i, j: 1 + 0.07 * sin(i * 0.54) + 0.1 * cos(j * 0.54),
)
for y in range(-5, 40, 8):
    l([0, y, 20, y + 6], "3d2226", 3)
    l([0, y, 20, y + 6], "c85a30")
save()
fur("paw", 108, 202, 24, 38, "77717a", "57555d", "938a87")
tile(
    "shoe",
    132,
    202,
    40,
    38,
    "533b35",
    lambda x, y: 1.06 + 0.12 * cos(0.42 * x) - 0.1 * (y > 16),
)
nicks(17, "83573a", 3)
bar(22, "372229 231920 b67743 714532 362326 151420 221e27 29242c")
stitches(21, "c69554")
save()
tile(
    "blade",
    172,
    202,
    48,
    38,
    "899298",
    lambda x, y: (
        0.9 + 0.12 * sin(0.56 * x + 0.12 * y) + 0.17 * (x < 12) - 0.16 * (x > 28)
    ),
)
nicks(20, "c3c3ac")
nicks(14, "5c616d")
nicks(12, "83553e")
save()
tile("seal", 220, 202, 36, 38, "343342")
for r, c in [
    (17, "402522"),
    (16, "bf844d"),
    (15, "f4ca75"),
    (14, "8f5434"),
    (13, "56342a"),
    (12, "2e3540"),
]:
    d.ellipse((18 - r, 19 - r, 18 + r, 19 + r), fill="#" + c)
for off, c in [(1, "161923"), (0, "ecc67b")]:
    d.ellipse((16, 10 + off, 20, 14 + off), outline="#" + c, width=2)
    for pts in [
        [(18, 14), (18, 27)],
        [(14, 16), (22, 16)],
        [(10, 20), (13, 24), (18, 27), (23, 24), (26, 20)],
        [(10, 23), (10, 20), (13, 21)],
        [(26, 23), (26, 20), (23, 21)],
    ]:
        l([(x, y + off) for x, y in pts], c, 2)
save()
for i, (name, c) in enumerate(
    {
        "ink": "1b1822",
        "leather": "48302b",
        "brass": "c28d4f",
        "glint": "f5d994",
        "rust": "945431",
        "fog": "cbc5ac",
        "tooth": "fff2c7",
        "edge": "bec0b5",
        "black": "101019",
        "blood": "8d3325",
        "coal": "343442",
        "steel": "4f5661",
        "green": "203738",
        "shale": "62606a",
        "bone": "ac9f87",
        "ochre": "c26d2c",
    }.items()
):
    tile(name, 16 * i, 240, 16, 16, c, noise=0.035)
    save()

layout["skirt"] = [1, 136, 39, 66]
sheet.save(out / "Rook.png")
(out / "palette.json").write_text(json.dumps(layout, indent=2) + "\n")
