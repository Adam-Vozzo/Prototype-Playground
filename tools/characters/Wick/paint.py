"""Wick. Paint the livery, crown, plumage and lamp on one 256 px plate. CPython & Pillow."""

import json
from math import cos, exp, pi, sin
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw

here = Path(__file__).resolve().parent
sheet = Image.new("RGBA", (256, 256))
tiles = {}
rand = Random(5943)
ink = "#171624"
navy = "#303753"
blue = "#627390"
milk = "#fcebbb"
gold = "#d59a53"
rust = "#8e553d"
wine = "#9a3644"


def tile(name, x, y, c, w=64, h=64, light=lambda x, y: 1):
    global g
    tiles[name] = [x, y, w, h]
    g = ImageDraw.Draw(sheet)
    v = bytes.fromhex(c[1:])
    for j in range(h):
        for i in range(w):
            k = round((light(i, j) + rand.uniform(-0.074, 0.074)) * 24) / 24
            g.point((x + i, y + j), tuple(min(255, max(0, int(ch * k))) for ch in v))
    # Subsequent brushwork in a tile's local coordinates.
    g = ImageDraw.Draw(layer := sheet.crop((x, y, x + w, y + h)))
    return lambda: sheet.paste(layer, (x, y))


def line(c, *pts, width=1):
    g.line(pts, c, width)


def stripe(y, *colors):
    for i, c in enumerate(colors):
        line(c, 0, y + i, 128, y + i)


def kite(x, y, w, h, c, k):
    g.polygon((x - w, y, x, y - h, x + w, y, x, y + h), c, k)


def velvet(x, y):
    return (
        0.77
        + 0.3 * sin(pi * y / 64)
        + 0.15 * sin(x * 0.53)
        + 0.07 * cos(x * 0.22)
        + 0.08 * ((x + y) % 3 == 0)
    )


# Broadcloth with embroidery, paired brass buttons and punched thread.
done = tile("frock", 0, 0, "#3b4663", light=velvet)
for x in (0, 9, 55, 63):
    line(ink, x, 0, x, 63)
    line(blue, x + 1, 0, x + 1, 63)
for s in (-1, 1):
    for j in range(7):
        a, b = 32 + s * (11 - j), 10 + j * 7
        line(ink, a, b, a - 2 * s, b + 3, 32, b + 4)
        line(rust, a, b, a - 2 * s, b + 2, 32, b + 3)
        kite(a, b, 1, 2, gold, rust)
        line(milk, a, b - 1, a, b - 1)
for j in range(6):
    kite(32, j * 7 + 16, 2, 2, ink, rust)
stripe(57, ink, rust, gold, ink, blue, navy, ink)
done()
done = tile("satin", 64, 0, "#405173", light=velvet)
for y in range(14, 50, 10):
    for x in range((y // 10 % 2) * 8, 64, 16):
        line(blue, x - 2, y, x, y - 2, x + 2, y)
        line(navy, x - 2, y, x, y + 2, x + 2, y)
done()
done = tile(
    "quills",
    128,
    0,
    "#f6efcf",
    light=lambda x, y: (
        0.58 + 0.38 * sin(0.049 * y) + 0.14 * sin(0.29 * x) + 0.07 * sin(2 * x)
    ),
)
for i in range(135):
    x = rand.randrange(64)
    y = rand.randrange(64)
    line(
        rand.choice([milk, "#ae9e85", "#e1dcca", "#726d77"]),
        x,
        y,
        x + rand.randrange(-1, 2),
        y + rand.randrange(3, 16),
    )
done()
done = tile("wings", 192, 0, "#4a526d", light=velvet)
for y in range(-2, 54, 10):
    for x in range(-8, 72, 16):
        a = x + 8 * ((y // 10) % 2)
        line(ink, a, y, a + 1, y + 6, a + 8, y + 14, a + 15, y + 6, a + 16, y)
        line(blue, a + 1, y, a + 2, y + 6, a + 8, y + 12, a + 14, y + 6)
        line("#9196a2", a + 7, y + 11, a + 9, y + 11)
done()

# Broken gilding and hammered brass.
done = tile(
    "brass",
    0,
    64,
    "#cc904e",
    light=lambda x, y: 0.89 + 0.18 * sin(0.31 * x) + 0.13 * cos(0.62 * x),
)
for _ in range(95):
    x, y = rand.randrange(64), rand.randrange(64)
    c = rand.choice([rust, "#749181", "#6c4337"])
    line(c, x, y, x - 1, y + 2)
    line(milk, x, y + 2, x + 1, y + 2)
done()
done = tile(
    "frieze", 64, 64, "#ab6c39", 64, 32, light=lambda x, y: 0.93 + 0.14 * sin(0.5 * x)
)
for y in [0, 26]:
    stripe(y, ink, rust, gold, milk, rust, ink)
for x in range(0, 80, 16):
    kite(x, 16, 8, 10, ink, gold)
    kite(x, 16, 6, 8, navy, rust)
    kite(x, 16, 4, 6, gold, ink)
    kite(x, 16, 2, 4, milk, rust)
    for s in [-1, 1]:
        line(milk, x + 5 * s, 7, x + 7 * s, 9, x + 7 * s, 11)
        line(ink, x + 5 * s, 24, x + 7 * s, 22, x + 7 * s, 20)
done()
done = tile(
    "sash",
    64,
    96,
    "#ae3240",
    64,
    32,
    lambda x, y: 0.7 + 0.32 * sin(0.1 * y) + 0.16 * sin(x * 0.59),
)
stripe(1, ink, gold, rust)
stripe(28, rust, gold, ink)
done()
done = tile("leather", 128, 64, "#504041", light=velvet)
for i in range(140):
    x = rand.randrange(64)
    y = rand.randrange(64)
    line(
        rand.choice([ink, "#867057", "#aa825c"]), x, y, x + rand.randrange(1, 5), y + 1
    )
done()
done = tile("gaiter", 192, 64, "#604443", light=velvet)
for y in range(4, 63, 6):
    stripe(y, "#825a4c", ink)
    line(ink, 27, y + 1, 34, y + 5, 26, y + 10, width=2)
    line(gold, 27, y, 34, y + 4, 26, y + 9)
for x in [25, 35]:
    line(ink, x, 0, x, 64)
    line(rust, x + 1, 0, x + 1, 64)
stripe(0, ink, milk, gold, rust)
stripe(60, rust, gold, rust, ink)
done()

# Yellow leaded glass, with a flame reflected in every pane.
done = tile(
    "glass",
    0,
    128,
    "#ffad47",
    light=lambda x, y: (
        0.76 + 1.25 * exp(-(((x - 32) * 0.055) ** 2 + ((y - 36) * 0.049) ** 2))
    ),
)
g.polygon((32, 13, 31, 31, 39, 38, 42, 33, 42, 46, 32, 55, 23, 45, 24, 32), "#fffad1")
for s in (-1, 1):

    def path(*p, s=s):
        line(
            "#804139",
            *[32 + s * (q - 32) if i % 2 == 0 else q for i, q in enumerate(p)],
            width=2,
        )

    path(0, 0, 0, 63, 32, 63)
    path(0, 1, 17, 6, 26, 14, 32, 18)
    path(0, 3, 7, 22, 17, 6, 17, 18, 0, 36, 14, 58, 32, 63)
    path(0, 54, 9, 50, 0, 44)
    line(milk, 32 + 10 * s, 23, 32 + 9 * s, 31)
stripe(0, rust, gold)
stripe(62, rust, ink)
done()

for i, c in enumerate((gold, "#99adba", "#fffddd")):
    done = tile(("lamp", "pin", "eye")[i], 64 + i * 64, 128, ink)
    for r, col in (
        (31, ink),
        (29, rust),
        (28, gold),
        (26, milk),
        (25, rust),
        (24, ink),
        (20, c),
        (17, navy),
    ):
        g.ellipse((31 - r, 31 - r, 31 + r, 31 + r), col)
    if i == 2:
        for r, col in [(19, "#e5c083"), (17, milk), (13, "#ffffef")]:
            g.ellipse((31 - r, 31 - r, 31 + r, 31 + r), col)
    elif i == 0:
        g.polygon(
            (31, 11, 34, 27, 39, 24, 42, 34, 37, 41, 26, 41, 22, 35, 27, 27), gold, ink
        )
        kite(32, 33, 4, 9, milk, "#f2ba73")
        line(milk, 23, 44, 40, 44)
    else:
        kite(31, 31, 12, 16, gold, rust)
        kite(31, 31, 6, 11, milk, rust)
    done()

done = tile(
    "plume",
    0,
    192,
    "#e4dcc1",
    light=lambda x, y: 0.70 + 0.23 * sin(0.049 * y) + 0.09 * cos(0.22 * x),
)
for x in range(32):
    for s in (-1, 1):
        for y in range(4, 64, 6):
            g.point(
                (32 + s * x, y - x * 0.55), rand.choice(["#b3a697", milk, "#dccfba"])
            )
line("#91887a", 32, 0, 32, 64)
line(milk, 31, 0, 31, 64)
done()
done = tile(
    "bill",
    64,
    192,
    "#efad54",
    light=lambda x, y: 1.17 - 0.008 * y + 0.12 * cos(x * 0.59),
)
for x in (7, 57):
    g.ellipse((x - 2, 9, x + 2, 23), ink, rust)
    line(milk, x - 3, 10, x - 3, 19)
for x in (16, 48):
    line(rust, x, 0, x, 63, width=2)
    line(ink, x, 0, x, 63)
done()
done = tile("lapel", 128, 192, "#8a273a", light=velvet)
for s in (-1, 1):
    for i, c in enumerate((ink, gold, milk, rust, ink)):
        line(c, 32 + s * (31 - i), 0, 32 + s * (31 - i), 63)
for j in range(0, 64, 15):
    kite(31, j, 7, 9, wine, gold)
    kite(31, j, 3, 4, ink, gold)
done()
done = tile("ink", 192, 192, "#282332", light=velvet)
done()

(here / "palette.json").write_text(json.dumps(tiles, indent=2) + "\n")
sheet.save(here / "Wick.png")
