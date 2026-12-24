"""Sexton Hob: the Beadle's atlas after forty years of being let alone, plus his shawl, broom and candle."""

import sys
from pathlib import Path

sys.path[:0] = [str(Path(__file__).resolve().parent.parent / d) for d in ("Beadle", "folk")]
from atlas import Atlas, cos, exp, pi, sin
from paint import DUTY, beadle

OLD = {
    **DUTY,
    # Worn bright by weather and by being leaned on.
    "bronze": "#a5946a #8d7c57 #7b6c4c #6a5f45 #5b5340",
    "shine": "#cdbd8f #b5a67c #e0d3aa",
    "green": "#74897a",
    "scale": "#45412f",
    "coat": "#6b6250 #5f5747 #575041 #4c463a #403b32",
    "braid": "#5d5140 #8b7f66 #a39677 #756a52 #474034",
    "glove": "#cfc3a4 #c0b292 #ab9c7c #8c7e64",
    "wrap": "#a69a80 #8f836a #74694f",
    "wood": "#94805f #837053 #6d5b43",
    "mud": "#85765a",
}

if __name__ == "__main__":
    a = beadle(Atlas(__file__, 29), OLD, retired=True)
    a.tiles = [t for t in a.tiles if t.name not in ("cape", "tin", "shard")]

    # Knitted from whatever was left over, in the order it was left over.
    shawl = a.tile("shawl", 64, 48, clear=True)
    bands = "#9a6248 #9a6248 #cbbb97 #6d7f76 #6d7f76 #cbbb97 #8b5442 #cbbb97 #9a6248".split()
    for y in range(48):
        for x in range(64):
            c = bands[min(8, y // 5)]
            v = 0.86 + 0.16 * ((x + (y // 2 % 2) * 2) % 4 < 2) - 0.12 * (y % 2)
            if y < 43 or (x % 4 < 2 and y < 43 + (x * 7 % 5) + 1):
                shawl.dot(x, y, c, v * a.r.uniform(0.92, 1.06))
    shawl.grime(0.2, (5, 4))
    for x, y in ((14, 18), (46, 28)):
        shawl.rect(x, y, x + 6, y + 5, "#5f5747")
        shawl.stitch(y, "#dccfa8", 2, 1, x, x + 7)
        shawl.stitch(y + 5, "#dccfa8", 2, 1, x, x + 7)

    twig = a.tile("twig", 32, 48, clear=True)
    for i in range(70):
        x = a.r.uniform(0, 31)
        lean = a.r.uniform(-3, 3)
        end = a.r.randint(36, 47)
        c = a.r.choice("#8d7450 #6f5a3d #a68a60 #574630 #7c6646".split())
        twig.line([(x, 0), (x + lean, end)], c)
    twig.rows(3, "#c9b98f #9d6a4f #c9b98f")
    wool = a.tile("wool", 8, 16).fill("#b98a63 #a27350 #8a5d41", lambda x, y: 0.9 + 0.18 * ((x + y) % 4 < 2), 0.05)
    wool.rows(15, "#7d4431")
    boll = a.tile("boll", 16, 16).fill("#efe7d2 #d9ceb2 #b3a78a", lambda x, y: 1 + 0.08 * sin(x * 2) * cos(y * 2), 0.07)
    boll.speck(14, "#ffffff #a39877")
    nest = a.tile("nest", 32, 12).fill("#8d8064 #6b6049", noise=0.12)
    nest.scratch(60, "#b8aa85 #4b4334 #a08f6c #cfc3a0", (1, 3), 4)

    warm = a.tile("glow_warm", 40, 10)
    for y in range(10):
        for x in range(40):
            k = exp(-(((x - 19.5) / 15) ** 2) - ((y - 6) / 6) ** 2)
            warm.dot(x, y, (92 + 163 * k, 50 + 128 * k, 18 + 62 * k), a.r.uniform(0.94, 1.05))
    flame = a.tile("glow_flame", 12, 16, clear=True)
    for y in range(16):
        t = y / 15
        half = 5.2 * sin(pi * min(1, t * 0.62 + 0.36)) ** 1.3 * min(1, (y + 1) / 7)
        for x in range(12):
            d = abs(x - 5.5)
            if d <= half:
                q = d / max(half, 0.5)
                flame.dot(x, y, (255, 214 - 70 * q + 22 * t, 128 - 80 * q + 60 * t))
    a.save()
