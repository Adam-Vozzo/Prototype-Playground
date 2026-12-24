"""Mirren's russet winter coat, lampblack mask and poppy brocade. Run with Pillow."""

import json
from math import cos, exp, pi, sin, tau
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw, ImageOps

home = Path(__file__).resolve().parent
atlas = Image.new("RGB", (256, 256), "#200f1b")
rand = Random(1313)
tiles = {}
ink = "#211322"
dark = "#441727"
red = "#9d1934"
scarlet = "#ec4e39"
rose = "#f5946f"
honey = "#f4c164"
ivory = "#fff4ce"
cream = "#f8dcaa"
russet = "#cc5228"
teal = "#185156"
glow = "#a9f6d8"
brass = "#b77839"


def panel(name, x, y, w, h, color, lighting=lambda i, j: 1, grain=0.058):
    global img, draw
    img = Image.new("RGB", (w, h), color)
    draw = ImageDraw.Draw(img)
    base = img.getpixel((0, 0))
    tiles[name] = x, y, w, h
    for i in range(w):
        for j in range(h):
            k = round(36 * lighting(i, j) * rand.uniform(1 - grain, 1 + grain)) / 36
            img.putpixel((i, j), tuple(int(min(max(0, v * k), 255)) for v in base))


def done(mirror=False):
    x, y, w, h = list(tiles.values())[-1]
    if mirror:
        img.paste(ImageOps.mirror(img.crop((0, 0, w // 2, h))), (w // 2, 0))
    atlas.paste(img, (x, y))


def line(c, *p, w=1):
    draw.line(p, fill=c, width=w)


def fill(c, *p):
    draw.polygon(p, fill=c)


def stripe(y, *colors):
    for j, c in enumerate(colors):
        line(c, 0, y + j, img.width, y + j)


def stone(x, y, w, h, c):
    fill(c, x - w, y, x, y - h, x + w, y, x, y + h)


def glow_at(r, w):
    return exp(-(r * r) / (w * w))


def poppy(x, y, size):
    for k in range(5):
        a = k * tau / 5

        def leaf(d, r=0, a=a):
            return (
                x + round((d * cos(a) + r * sin(a)) * size),
                y + round((d * sin(a) - r * cos(a)) * size),
            )

        draw.polygon([leaf(0), leaf(0.74, 0.43), leaf(1), leaf(0.77, -0.42)], red)
        draw.line([leaf(0.24), leaf(0.78, 0.12)], rose)
    stone(x, y, max(1, size // 4), max(1, size // 4), honey)


# A single cylindrical face including both cheeks, the muzzle and the nape.
panel(
    "fox",
    0,
    0,
    160,
    72,
    "#e97135",
    lambda x, y: 1 - 0.25 * (1 - y / 72) - 0.12 * cos(0.3 * x) * sin(0.14 * y),
)
for i in range(176):
    x = rand.randrange(0, 80)
    y = rand.randrange(0, 69)
    line(
        rand.choice([russet, "#d85d31", "#ee8e46"]),
        x,
        y,
        x + 1,
        y + rand.randrange(1, 5),
    )
fill("#973323", 42, 38, 58, 32, 79, 40, 79, 71, 28, 71)
fill("#edd4b5", 24, 41, 44, 47, 40, 43, 54, 46, 49, 43, 68, 44, 79, 36, 79, 71, 28, 71)
fill("#fff1cf", 42, 47, 60, 49, 57, 46, 69, 46, 79, 37, 79, 62, 63, 62, 56, 58)
fill("#60202b", 38, 21, 52, 26, 61, 22, 72, 28, 73, 37, 67, 46, 56, 41, 47, 44, 50, 39)
fill("#351725", 38, 23, 54, 29, 63, 28, 71, 30, 74, 40, 62, 43, 56, 38, 48, 40, 51, 38)
fill(ink, 37, 24, 47, 28, 65, 30, 72, 34, 73, 40, 64, 41, 57, 38, 47, 33)
line(ink, 57, 32, 44, 29, 39, 30)
line(ink, 47, 36, 54, 34)
fill("#d5ad77", 53, 31, 65, 32, 71, 36, 72, 39, 62, 38, 57, 36)
fill(ivory, 55, 32, 65, 33, 71, 36, 71, 38, 63, 38, 59, 36)
line("#ffffff", 59, 33, 66, 34, 68, 36, w=2)
line("#ebb980", 48, 19, 60, 14, 70, 21)
fill(cream, 54, 20, 65, 16, 69, 19, 68, 22)
fill("#ffd686", 73, 33, 79, 15, 79, 45, 76, 41)
stone(52, 44, 1, 4, scarlet)
stone(57, 44, 1, 2, brass)
stone(79, 14, 2, 6, ivory)
line("#652324", 67, 52, 71, 55, 79, 57)
line(ink, 69, 53, 74, 55, 79, 56, 79, 49)
line("#ce7647", 72, 56, 78, 58)
for x, y in [(69, 49), (64, 50), (72, 52), (66, 48)]:
    draw.point((x, y), dark)
done(True)

panel("ear", 160, 0, 48, 72, ink, lambda x, y: 1.2 + 0.5 * sin(x * 0.28))
fill("#b54c32", 0, 14, 24, 27, 47, 16, 47, 71, 0, 71)
fill("#402034", 4, 13, 22, 19, 44, 12, 42, 68, 6, 68)
fill("#96333a", 9, 22, 23, 26, 39, 20, 41, 68, 6, 68)
fill("#eb9562", 13, 32, 25, 38, 35, 34, 40, 65, 8, 64)
for x in range(1, 47, 2):
    y = 53 + rand.randrange(-5, 6)
    fill(
        rand.choice([cream, rose, ivory]),
        x - 4,
        71,
        x - 3,
        y - 5,
        x,
        y + 2,
        x + 3,
        y - rand.randrange(1, 14),
        x + 1,
        71,
    )
done()
panel(
    "fur",
    208,
    0,
    48,
    72,
    "#ee7a36",
    lambda x, y: (
        0.94 + 0.12 * sin(0.49 * x - 0.17 * y) + 0.1 * cos(0.82 * x + 0.03 * y)
    ),
)
for i in range(128):
    x, y = rand.randrange(48), rand.randrange(72)
    line(rand.choice([russet, "#f79149", "#da6135"]), x, y, x + 2, y + 6)
fill("#9e3923", 0, 46, 47, 45, 47, 71, 0, 71)
fill(cream, 0, 49, 47, 49, 47, 71, 0, 71)
for x in range(0, 48, 2):
    fill(
        rand.choice([ivory, cream, "#e9bd8d"]),
        x - 3,
        59,
        x - 1,
        rand.randrange(39, 51),
        x + 3,
        56,
    )
done()

panel(
    "brocade",
    0,
    72,
    128,
    104,
    "#dd2e31",
    lambda x, y: (
        0.82
        + 0.21 * cos(3 * tau * (x + 0.025 * y) / 128)
        + 0.085 * sin(0.28 * x)
        - 0.26 * glow_at(y, 13)
    ),
)
for i in range(8):
    x = 8 + i * 16
    for y in range(12 + (i % 2) * 9, 64, 18):
        stone(x, y, 3, 6, "#8a1831")
        stone(x, y, 2, 4, "#c22730")
        stone(x, y, 1, 2, "#ef6743")
    for sign in [-1, 1]:
        line("#f59354", x, 77, x + 6 * sign, 73, x + 6 * sign, 67, x, 57)
        line(brass, x, 66, x + 6 * sign, 59, x + 6 * sign, 54)
        line(honey, x, 55, x, 51)
    stone(x, 72, 4, 7, ink)
    stone(x, 71, 2, 5, honey)
    stone(x, 70, 1, 4, ivory)
stripe(78, dark, brass, honey, ink)
draw.rectangle((0, 82, 127, 95), teal)
for i in range(8):
    x = 8 + 16 * i
    line("#77917c", x - 9, 93, x - 4, 89, x + 7, 84)
    line("#ebbf78", x - 7, 87, x - 4, 89, x + 7, 94)
    poppy(x, 88, 6)
stripe(96, ink, honey, cream, red, dark, dark, honey, ink)
done()

panel(
    "canopy",
    128,
    72,
    56,
    104,
    cream,
    lambda x, y: 0.97 + 0.1 * sin(x * pi / 55) - 0.11 * glow_at(y - 95, 10),
)
for k in range(2):
    for x, c in [(0, ink), (1, red), (2, honey), (4, brass), (6, "#d7a971")]:
        i = x if k == 0 else 55 - x
        line(c, i, 0, i, 102)
    x = 18 + 20 * k
    line(teal, x, 95, x, 81, x - 4, 68, x + 6, 48, x, 28)
    for y in (46, 60, 73):
        fill(teal, x, y, x + 6, y - 9, x + 6, y - 4)
        fill("#40726c", x, y - 2, x - 7, y - 11, x - 5, y - 4)
    poppy(x, 66, 8)
    poppy(x, 29, 5)
    poppy(x, 82, 6)
poppy(28, 46, 10)
stone(28, 17, 3, 13, red)
draw.rectangle((0, 89, 55, 103), red)
for j in range(7):
    stone(4 + j * 8, 96, 3, 5, ink)
    stone(4 + j * 8, 96, 2, 3, brass)
stripe(89, ink, brass, honey)
stripe(101, brass, honey, ink)
done()
panel(
    "bodice",
    184,
    72,
    72,
    104,
    red,
    lambda x, y: 0.96 + 0.22 * cos(0.56 * x) - 0.09 * cos(0.2 * x) * sin(0.48 * y),
)
for i in (3, 14, 26):
    line(dark, i, 0, i, 103, w=2)
    line(brass, i + 1, 0, i + 1, 103)
fill("#251c2c", 32, 16, 35, 20, 35, 95, 26, 88)
for y in range(27, 92, 10):
    stone(31, y, 2, 2, brass)
    line(honey, 31, y, 35, y + 5)
    line(cream, 31, y, 35, y - 5)
stripe(93, dark, honey, teal, teal, teal, teal, teal, teal, teal, brass, ink)
done(True)

panel(
    "boot",
    0,
    176,
    64,
    80,
    "#401c29",
    lambda x, y: 0.94 + 0.15 * sin(0.5 * x) + 0.18 * cos(x * 0.28 + y * 0.11),
)
stripe(1, ink, scarlet, brass, honey, dark)
fill(ink, 24, 6, 39, 6, 38, 59, 25, 59)
for i in range(6, 59, 8):
    line(rose, 25, i, 39, i + 7)
    line(cream, 25, i + 7, 39, i)
    stone(24, i, 2, 2, honey)
    stone(39, i, 2, 2, honey)
stripe(60, dark, red, red, brass, dark)
stripe(74, honey, ink, ink, ink, ink, ink)
done()
panel("stocking", 64, 176, 32, 80, cream)
for i in range(8):
    stripe(i * 10, red, dark, dark, dark, red)
done()
panel(
    "taffeta",
    96,
    176,
    48,
    80,
    "#fff2d2",
    lambda x, y: 0.88 + 0.13 * sin(0.61 * x + 0.055 * y) + 0.07 * cos(0.87 * x),
)
for i in range(6):
    x = i * 8 + 4
    line("#c78863", x - 4, 65, x, 73, x + 4, 65)
    stone(x, 65, 1, 2, "#b36c4a")
stripe(74, brass, ivory, ivory, honey, brass, ink)
done()
for i, (name, c) in enumerate(
    [("silk", red), ("jet", "#322132"), ("velveteen", teal), ("ruff", ivory)]
):
    panel(
        name,
        144 + i * 28,
        176,
        28,
        48,
        c,
        lambda x, y: 0.86 + 0.18 * sin(0.43 * x - 0.026 * y) + 0.1 * cos(0.7 * x),
    )
    done()
for i, (name, c) in enumerate(
    [
        ("ink", ink),
        ("night", dark),
        ("red", red),
        ("cream", cream),
        ("teal", teal),
        ("pearl", ivory),
        ("gold", honey),
        ("brass", brass),
        ("jade", glow),
        ("bright", scarlet),
        ("rose", rose),
        ("rust", russet),
        ("bone", "#dbc39d"),
        ("mahogany", "#6c3124"),
    ]
):
    panel(
        name,
        144 + i % 7 * 16,
        224 + i // 7 * 16,
        16,
        16,
        c,
        lambda x, y: 1.02 - 0.15 * y / 16,
    )
    done()
atlas.save(home / "Mirren.png")
(home / "palette.json").write_text(json.dumps(tiles, indent=2) + "\n")
