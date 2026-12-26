"""Paint the Moth: an eiderdown with rings on it, two wooden combs, and a face with nothing on it but eyes."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(83, 256)


def wing(name, w, h, eye, bands, hem):
    """u runs from the leading edge back, v from the shoulder out."""
    t = sheet.tile(name, w, h)
    t.fill("8f8276", "cdbfaa", "f1e6d0", lambda u, v: 0.62 + 0.14 * sin(u * tau * 2.5 + 3 * v) - 0.18 * v, blotch=0.22, grain=0.05)
    # Wavy bands, dusty rose and slate, as if something had been spilt and dried.
    for at, wide, c, a in bands:
        for x in range(w):
            y = at * h + 4 * sin(x / w * tau * 1.3 + at * 9) + 1.5 * sin(x * 0.9)
            for k in range(int(wide)):
                t.put(x, y + k, c, a * (1 if (x + k) % 3 else 0.6))
    # The ring: a button that has lost its holes.
    cx, cy, r = eye
    for y in range(int(cy - r - 1), int(cy + r + 2)):
        for x in range(int(cx - r - 1), int(cx + r + 2)):
            d = (((x - cx) / r) ** 2 + ((y - cy) / (r * 1.1)) ** 2) ** 0.5 + t.rand.uniform(-0.05, 0.05)
            c = "2c2530" if d < 0.3 else "b3856f" if d < 0.52 else "e9dcc4" if d < 0.74 else "594d5e" if d < 1 else None
            if c:
                t.put(x, y, c)
    t.rect(cx - r * 0.2, cy - r * 0.35, 2, 2, "fbf3e2")
    # Quilting.
    for y in range(6, h - 8, 12):
        for x in range(w):
            yy = y + 5 * sin((x / w + 0.1) * tau * 0.5)
            t.put(x, yy, "857a72" if x % 4 < 2 else "f3ead6", 0.5)
    # A satin hem, scalloped.
    t.rect(0, h - 7, w, 3, hem, 0.85)
    for x in range(w):
        d = 4 * abs(sin(x / w * tau * 2.5))
        for y in range(int(h - 4 + d), h):
            t.cut(x, y)
    return t


wing("fore", 64, 96, (34, 56, 13), ((0.3, 3, "a8786c", 0.7), (0.8, 5, "7b7286", 0.75), (0.74, 1, "e9dcc4", 0.8)), "a8786c")
wing("hind", 56, 72, (30, 42, 10), ((0.28, 2, "7b7286", 0.6), (0.78, 4, "a8786c", 0.7)), "7b7286")

t = sheet.tile("fluff", 64, 48)
t.fill("7f7268", "c9baa6", "f4ead6", lambda u, v: 0.7 - 0.35 * v + 0.1 * sin(u * tau * 6), blotch=0.2, grain=0.09, streak=0.2)
for y in range(8, 48, 9):
    for x in range(64):
        t.put(x, y + (x // 2) % 3, "93857a", 0.6)
t.flecks(60, ["fdf5e4", "8d7f73"], 4, 0.55)
t = sheet.tile("ruff", 64, 24)
t.fill("a2968a", "e6dac5", "fffaea", lambda u, v: 0.75 - 0.2 * v, blotch=0.14, grain=0.08)
for x in range(64):
    d = t.rand.randrange(2, 10)
    for y in range(24 - d, 24):
        t.cut(x, y)
t = sheet.tile("face", 32, 32)
t.fill("9c8f84", "dccfba", "f8efdc", lambda u, v: 0.75 - 0.35 * v, blotch=0.1, grain=0.06)
t.line([(14, 21), (18, 21)], "b8aa99")  # where a mouth would go, a darn
t.line([(15, 20), (15, 23)], "b8aa99")
t.line([(17, 20), (17, 23)], "b8aa99")
t = sheet.tile("eye", 24, 24)
t.fill("0d0c11", "241f2a", "4a4354", lambda u, v: 0.7 - 0.5 * v, blotch=0.1)
t.oval(5, 4, 11, 10, "f8efe0")
t.rect(15, 15, 2, 2, "8d8296")
t = sheet.tile("comb", 32, 48)
t.fill("6d4f3c", "a77f5c", "d2ad80", lambda u, v: 0.6, blotch=0.16, streak=0.2)
for y in range(3, 48, 3):  # teeth
    for x in range(32):
        if not 13 <= x < 19:
            t.cut(x, y)
for y in range(48):
    for x in range(32):
        reach = 13 * sin(min(1, (y + 6) / 40) * tau / 2.2) + 3
        if abs(x - 16) > reach:
            t.cut(x, y)
t = sheet.tile("leg", 16, 16)
t.fill("4d4148", "7a6b6c", "a4948c", None, blotch=0.2)
sheet.save(here, "Moth")
