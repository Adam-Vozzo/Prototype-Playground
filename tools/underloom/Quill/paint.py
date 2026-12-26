"""Paint the Quill: a crab the colour of old candle ends, clean at the front, where people can see it."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, clamp, cos, mix, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(61)


def pips(t, n, dark, light, a=0.7):
    """The little raised dots of a shell, each lit from above."""
    for _ in range(n):
        x, y = t.rand.randrange(t.w), t.rand.randrange(t.h)
        t.put(x, y, light, a)
        t.put(x + 1, y, light, a * 0.6)
        t.put(x, y + 1, dark, a)
        t.put(x + 1, y + 1, dark, a * 0.7)


t = sheet.tile("shell", 80, 64)
t.fill("8b6a5e", "caa78d", "f0dcbf", lambda u, v: 0.72 - 0.5 * v - 0.3 * abs(u - 0.5), blotch=0.2, grain=0.04)
t.smudge(40, 12, 26, 14, "b9796a", 0.5)
for s in (-1, 1):
    t.line([(40 + s * 7, 4), (40 + s * 11, 24), (40 + s * 5, 44)], "7b5449")
    t.line([(40 + s * 8, 4), (40 + s * 12, 24), (40 + s * 6, 44)], "f3e2c8")
pips(t, 60, "7f5a4c", "f8ead0")
# The claw it can't have been born with.
t = sheet.tile("claw", 96, 64)
t.fill("7d4f49", "c08c78", "efd2b2", lambda u, v: 0.62 + 0.3 * cos(v * tau) - 0.35 * u, blotch=0.22, grain=0.04)
pips(t, 90, "6d423b", "f6e2c6", 0.8)
for x in range(58, 96):
    for y in range(64):
        t.put(x, y, "4a2a2c", clamp((x - 58) / 30) * 0.85)
t = sheet.tile("leg", 64, 32)
t.fill("8d6a5c", "cda98e", "f0dabb", lambda u, v: 0.56 + 0.3 * cos(v * tau), blotch=0.16, grain=0.03)
for x0, w in ((0, 7), (28, 8), (57, 7)):
    for x in range(x0, x0 + w):
        for y in range(32):
            t.put(x, y, "4c3036", 0.85)
pips(t, 26, "7a5649", "f8e8cc", 0.6)
t = sheet.tile("dark", 32, 32)
t.fill("22181e", "3b2a31", "5f474c", lambda u, v: 0.45 + 0.2 * sin(u * tau), blotch=0.3, streak=0.1)
t = sheet.tile("stalk", 32, 48)
t.fill("9a7766", "d5b294", "f4e0c2", lambda u, v: 0.55 + 0.3 * sin(u * tau), blotch=0.1, grain=0.03)
for y in range(3, 48, 7):
    t.rect(0, y, 32, 2, "a36f60", 0.75)
# Eyes: black, shiny, and worried.
t = sheet.tile("eye", 32, 24)
t.fill("0d090e", "1d151b", "6b4c42", lambda u, v: 0.12 + 1.1 * max(0, v - 0.62), blotch=0.03, grain=0.02)
for x0 in (3, 19):
    t.rect(x0, 5, 5, 5, "fff4dc")
    t.rect(x0 + 6, 11, 2, 2, "b79a8a")
t.line([(0, 19), (31, 19)], "a47d66")
t = sheet.tile("mouth", 40, 24)
t.fill("5c3d3f", "8d6058", "bb8d78", lambda u, v: 0.6 - 0.2 * v, blotch=0.2)
for x in range(4, 40, 6):
    t.line([(x, 4), (x + (1 if x < 20 else -1), 22)], "38232a")
    t.line([(x + 1, 4), (x + 1 + (1 if x < 20 else -1), 22)], "cda088")
# What it would rather you hadn't seen.
t = sheet.tile("soft", 48, 48)
t.fill("b77a78", "dfa89c", "f7d6c4", lambda u, v: 0.55 + 0.25 * sin(u * tau) , blotch=0.14, grain=0.02)
for y in range(4, 48, 8):
    t.rect(0, y, 48, 1, "a4605f", 0.7)
    t.rect(0, y + 1, 48, 1, "fbe3d4", 0.5)
t.smudge(24, 40, 14, 8, "c77f7c", 0.5)
t = sheet.tile("feeler", 8, 48)
t.fill("4a2f33", "7a504a", "c08a72", lambda u, v: 0.7 - 0.7 * v, blotch=0.1)
for y in range(0, 48, 5):
    t.rect(0, y, 8, 1, "2f1d22", 0.7)
sheet.save(here, "Quill")
