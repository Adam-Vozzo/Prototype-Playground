"""Paint the Teasel: a dried seed head with one ring of flowers left on it, and a small cross face nobody asked for."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, clamp, cos, mix, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(47)


def cells(t, w, h, dark, light, a=0.7):
    """Chaff: pointed scales in rows, each row half a scale along from the last."""
    for y in range(t.h):
        for x in range(t.w):
            row = int(y // h)
            u = ((x + (row % 2) * w / 2) % w) / w - 0.5
            v = (y % h) / h
            if abs(u) > 0.5 - v * 0.42:
                t.put(x, y, dark, a)
            elif abs(abs(u) - (0.5 - v * 0.42)) < 0.13 and u < 0:
                t.put(x, y, light, a * 0.7)


# The head between its hooks: straw going brown, with the last ring of lilac round the middle.
t = sheet.tile("husk", 96, 128)
t.fill("6a5848", "a18c6f", "d6c39d", lambda u, v: 0.62 - 0.22 * cos(v * tau), blotch=0.2, grain=0.04)
for y in range(44, 78):
    k = clamp(min(y - 44, 78 - y) / 7)
    for x in range(96):
        if t.rand.random() < k * 0.92:
            t.put(x, y, mix("7b6688", "bda9c6", clamp(0.5 + 0.5 * sin(x * 1.3 + (y % 6) * 1.1) + t.rand.uniform(-0.2, 0.2))), 0.88)
cells(t, 8, 8, "4d3d38", "e3d2ad", 0.62)
t.flecks(40, ["efe2c2", "5a463c"], 2, 0.4)
# Hooks: pale at the root, burnt at the tip.
t = sheet.tile("hook", 16, 40)
t.fill("8d7553", "c4ab7c", "ecd9ac", lambda u, v: 0.8 - 0.2 * v + 0.2 * cos((u - 0.4) * tau), blotch=0.1, grain=0.03)
for y in range(18, 40):
    for x in range(16):
        t.put(x, y, "4a2f2c", clamp((y - 18) / 14) * 0.92)
# The long bracts: a pale rib, sage going to straw, thorns along the edge.
t = sheet.tile("bract", 32, 96)
t.fill("5d5a47", "938d69", "c9c096", lambda u, v: 0.5 + 0.26 * v - 0.5 * abs(u - 0.5), blotch=0.18, streak=0.1, grain=0.03)
t.line([(16, 0), (16, 95)], "ddd3a8", 2)
for y in range(6, 96, 9):
    t.rect(1, y, 4, 2, "4b3a34")
    t.rect(27, y + 4, 4, 2, "4b3a34")
for y in range(76, 96):
    for x in range(32):
        t.put(x, y, "4a332e", clamp((y - 76) / 16) * 0.85)
t = sheet.tile("stem", 48, 32)
t.fill("4f4a3a", "857d5c", "b8ad82", lambda u, v: 0.6 + 0.25 * cos(v * tau), blotch=0.16, streak=0.04)
for y in range(3, 32, 6):
    t.line([(0, y), (47, y)], "5f5842")
t.flecks(26, ["41332c"], 2, 0.8)
t = sheet.tile("brass", 32, 16)
t.fill("5a4220", "a37e3c", "e4c579", lambda u, v: 0.5 + 0.42 * sin(u * tau * 2 + 0.6), blotch=0.14)
t.rect(0, 2, 32, 1, "4b3518", 0.8)
t.rect(0, 13, 32, 1, "4b3518", 0.8)
t.smudge(22, 9, 5, 4, "6f8a78", 0.7)
# Face: felt, the palest thing on it, so that you can find it in the dark.
t = sheet.tile("face", 64, 48)
t.fill("8d7468", "cbb59c", "efe0c4", lambda u, v: 0.78 - 0.62 * abs(u - 0.5) - 0.12 * v, blotch=0.12, grain=0.04)
for s in (-1, 1):
    t.smudge(32 + s * 13, 20, 8, 8, "7a5f58", 0.55)
    t.smudge(32 + s * 12, 36, 6, 4, "d59c86", 0.5)
t.smudge(32, 5, 26, 7, "7d665a", 0.6)
t = sheet.tile("muzzle", 32, 32)
t.fill("b79c86", "dcc7ab", "f3e6cc", lambda u, v: 0.6, blotch=0.1, grain=0.03)
t.oval(10, 6, 21, 14, "31222a")
t.rect(12, 8, 3, 2, "a78f8e")
t.line([(16, 14), (16, 19)], "6d5148")
t.line([(8, 25), (12, 21), (16, 19), (20, 21), (24, 25)], "4c3434", 1)
t = sheet.tile("eye", 24, 24)
t.fill("120b10", "241a1f", "6a4a3a", lambda u, v: 0.12 + 1.2 * max(0, v - 0.48), blotch=0.04, grain=0.02)
t.line([(5, 18), (9, 21), (15, 21), (19, 18)], "b58a63")
t.rect(6, 4, 6, 6, "fff6e0")
t.rect(15, 14, 3, 3, "c7a890")
t = sheet.tile("lid", 24, 12)
t.fill("7b6257", "a88f7c", "cdb79b", lambda u, v: 0.7 - 0.3 * v, blotch=0.12)
t.rect(0, 10, 24, 2, "2b1c20")
t = sheet.tile("leg", 32, 48)
t.fill("2b2023", "4d3b3a", "7a6254", lambda u, v: 0.5 + 0.25 * sin(u * tau), blotch=0.24, streak=0.16)
for y in (10, 24, 37):
    t.rect(0, y, 32, 2, "241a1d", 0.8)
t = sheet.tile("under", 32, 24)
t.fill("2a2024", "433439", "62504e", lambda u, v: 0.4, blotch=0.4)
# What it was carrying before you: a twist of somebody's wool.
t = sheet.tile("snag", 32, 32)
t.fill("8b6a2c", "c79a3e", "ecc768", lambda u, v: 0.55 + 0.35 * sin(u * tau * 2 + v * 6), blotch=0.16)
t.fray(9, "bottom", 2)
sheet.save(here, "Teasel")
