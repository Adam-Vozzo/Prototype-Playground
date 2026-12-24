"""Paint the fishmonger's 256px atlas with Python + Pillow."""

import json
from math import cos, pi, sin
from pathlib import Path
from random import Random

from PIL import Image, ImageColor, ImageDraw

here = Path(__file__).resolve().parent
atlas = Image.new("RGBA", (256, 256))
tiles = {}
rng = Random(129)
ink = "#261b25"
cream = "#ffe9b4"


def tile(name, x, y, w, h, colors, light=lambda x, y: 1, noise=0.06):
    global patch, brush
    tiles[name] = x, y, w, h
    patch = Image.new("RGBA", (w, h))
    brush = ImageDraw.Draw(patch)
    colors = [ImageColor.getrgb(c) for c in colors.split()]
    for j in range(h):
        t = j * (len(colors) - 1) / h
        i, u = int(t), t % 1
        for k in range(w):
            v = light(k, j) * rng.uniform(1 - noise, 1 + noise)
            patch.putpixel(
                (k, j),
                tuple(
                    round((a * (1 - u) + b * u) * v)
                    for a, b in zip(colors[i], colors[min(i + 1, len(colors) - 1)])
                ),
            )


def save():
    atlas.paste(patch, tuple(list(tiles.values())[-1][:2]))


def edge(y, colors):
    for i, c in enumerate(colors.split()):
        brush.line((0, i + y, 255, i + y), c)


def stitch(y, c, step=5):
    for x in range(0, patch.width, step):
        brush.line((x, y, x + step - 3, y), c)


def wear(count, colors):
    for i in range(count):
        x, y = rng.randrange(patch.width), rng.randrange(patch.height)
        brush.line(
            (x, y, x + rng.randrange(4), y + rng.randrange(-1, 3)),
            rng.choice(colors.split()),
        )


tile(
    "marsh",
    0,
    0,
    128,
    64,
    "#233f3c #517964 #83a374 #aab978 #b99560",
    lambda x, y: 1 + 0.05 * cos(0.5 * x + sin(y * 0.32)),
)
for i in range(165):
    x, y = rng.randrange(128), rng.randrange(0, 57)
    d = rng.choice([0, 1, 1, 2, 3, 4])
    brush.ellipse(
        (x, y, x + d, y + d), rng.choice(["#375643", "#4a614d", "#907a48", "#abb976"])
    )
    if d > 1:
        brush.point((x + 1, y), "#ecce79")
wear(82, "#c8cc7e #476d56")
save()

tile(
    "eye", 128, 0, 32, 32, "#381827 #b56423 #f9dc71 #f4eea6 #b28436 #57211c", noise=0.03
)
for i in range(60):
    a = i * 2 * pi / 60
    r = rng.randrange(8, 14)
    brush.line(
        (16 + 15 * cos(a), 16 + 15 * sin(a), 16 + r * cos(a), 16 + r * sin(a)),
        rng.choice(["#ffc762", "#fff8cd", "#af6e2c"]),
    )
brush.ellipse((5, 13, 27, 19), ink)
brush.ellipse((9, 11, 23, 20), "#1c1324")
brush.rectangle((4, 15, 28, 16), ink)
brush.ellipse((7, 8, 12, 13), "#ffffff")
brush.rectangle((14, 9, 15, 10), cream)
brush.point((25, 21), cream)
save()
tile("scale", 128, 32, 32, 32, "#342431 #8b5350 #cc733d #ffe494 #933c28")
for r in [13, 10, 7]:
    brush.ellipse((16 - r, 16 - r, 16 + r, 16 + r), outline=ink)
brush.ellipse((12, 12, 20, 20), cream)
save()

tile(
    "oil",
    160,
    0,
    96,
    64,
    "#bc5b28 #ffd670 #ffb233 #eb8e26 #fbba38 #c46221",
    lambda x, y: 1 + 0.046 * sin(x * 0.8) + 0.055 * cos(x * pi / 12),
)
wear(75, "#bd6027 #ffe5a1 #f09826")
for x in range(0, 97, 24):
    brush.line((x, 0, x, 63), "#b05420")
    for y in range(2, 63, 4):
        brush.line((x + 1, y, x + 1, y + 1), "#ffdc85")
edge(4, "#a6532b #ffe3aa")
edge(56, "#b6571d #fee291")
stitch(59, "#7f3e20")
save()

tile("wool", 0, 64, 96, 64, "#ffebbc #e5c497 #ad7668")
for y in range(0, 64, 16):
    for x in range(96):
        z = y + int(1.4 * sin(x / 8))
        brush.line((x, z, x, z + 8), rng.choice(["#ab3831", "#bf4235", "#b43833"]))
        brush.point((x, z), "#772337")
        brush.point((x, z + 8), "#db6843")
        if x % 3 == 1:
            brush.line((x, z + 9, x, z + 15), "#bca088")
save()
tile(
    "canvas",
    96,
    64,
    96,
    64,
    "#1b2b3a #354960 #466579 #394f5b #192934",
    lambda x, y: 1 + 0.058 * cos(x * 0.61 + 0.8 * sin(y / 7)) - 0.07 * (x % 3 == 0),
)
wear(95, "#667e82 #192f39 #3b5969")
for x in [1, 3, 92, 94]:
    brush.line((x, 0, x, 63), "#16232e")
    for y in range(2, 63, 5):
        brush.line((x + 1, y, x + 1, y + 2), "#c0a36f")
edge(0, "#1e1821 #815337 #dcaf75 #9a603f #1a1824")
stitch(6, "#c6a773")
stitch(58, "#b18658")
save()

tile(
    "boot",
    192,
    64,
    64,
    64,
    "#55404a #292330 #453944 #352432 #251b27",
    lambda x, y: 1 + 0.20 * cos(x * 0.28 + 0.4 * sin(y * 0.2)),
)
wear(26, "#594b4f #6f544b #2e2030")
edge(1, "#221620 #7d4436 #b86e4b #763b32 #25151c")
stitch(7, "#e29e59")
edge(48, "#18121a #b17749 #633328 #291722")
for i in range(0, 64, 5):
    brush.rectangle((i, 55, i + 3, 63), ink)
save()

tile("basket", 0, 128, 80, 64, "#d89946 #9e522f #79422e")
for y in range(0, 64, 4):
    for x in range(-8 if y % 8 else 0, 80, 16):
        brush.rectangle((x, y, x + 15, y + 3), "#673727")
        brush.rectangle(
            (x + 1, y, x + 14, y + 2), rng.choice(["#be7038", "#c4804b", "#ae5d2d"])
        )
        brush.line((x + 3, y, x + 13, y), "#f0ad63")
        brush.line((x + 6, y + 3, x + 6, y + 4), "#ed9958")
for x in range(0, 80, 20):
    brush.rectangle((x, 0, x + 3, 64), "#452333")
    brush.line((x + 1, 0, x + 1, 63), "#86543a")
save()

tile(
    "fish",
    80,
    128,
    80,
    64,
    "#3c677d #abc3b8 #7daaba #6088a8 #356e88 #163453",
    lambda x, y: 0.88 + 0.28 * sin(x * pi / 40) ** 2 - 0.42 * cos(x * pi / 20),
)
for y in range(0, 64, 5):
    for x in range(0, 80, 7):
        x += 3 * (y % 2)
        brush.arc(
            (x, y, x + 6, y + 4), 0, 158, rng.choice(["#b2d3c3", "#446986", "#f5d899"])
        )
wear(45, "#efb982 #305675 #e3ece0")
save()

tile(
    "fin",
    160,
    128,
    32,
    32,
    "#77404d #da5842 #ff9855 #602334",
    lambda x, y: 1 + 0.2 * cos(x * pi / 2),
)
save()
tile(
    "rope", 160, 160, 32, 32, "#deb77d", lambda x, y: 0.72 + 0.3 * sin((x + y) * pi / 5)
)
save()
tile(
    "hide",
    192,
    128,
    64,
    64,
    "#5f2d23 #a05a36 #583334 #3c2930",
    lambda x, y: 1 + 0.14 * cos(x / 3),
)
wear(58, "#b3754c #532634")
for x in [0, 61]:
    brush.line((x, 0, x, 63), ink)
    for y in range(0, 64, 4):
        brush.line((x + 1, y, x + 1, y + 1), "#e7b479")
save()

for i, (name, colors) in enumerate(
    {
        "ink": "#211726",
        "leather": "#714032 #462831",
        "brass": "#985328 #ffc570 #a55933",
        "salt": "#fff3c6 #edc589",
        "rouge": "#ff7548 #a22f38",
        "slate": "#36485a #171d2f",
        "moss": "#a4bf83 #558463 #3e634e",
        "throat": "#cad58c #dfb775 #90704c",
        "wine": "#842e34 #441e2d",
        "shadow": "#46202d #1a1421",
        "glint": "#fff1d1",
        "kelp": "#54896c #2b4d45",
        "amber": "#ffe19c #f3992f #a04c1d",
        "plank": "#ac693d #6a362b",
        "denim": "#334356 #456178 #273649",
    }.items()
):
    tile(name, (i % 8) * 32, 192 + (i // 8) * 32, 32, 32, colors, noise=0.035)
    save()
tiles["crest"] = (224, 224, 32, 32)
stamp = ImageDraw.Draw(atlas)
stamp.polygon(
    [
        (225, 229),
        (231, 234),
        (239, 231),
        (246, 231),
        (254, 239),
        (248, 246),
        (240, 248),
        (231, 243),
        (225, 249),
        (226, 241),
        (228, 238),
    ],
    cream,
)
stamp.ellipse((247, 236, 249, 240), ink)
stamp.arc((244, 231, 251, 247), 90, 270, ink)
stamp.line((235, 235, 238, 242), ink)
stamp.line((238, 235, 241, 242), ink)
atlas.save(here / "Brine.png")
(here / "palette.json").write_text(json.dumps(tiles, indent=2) + "\n")
