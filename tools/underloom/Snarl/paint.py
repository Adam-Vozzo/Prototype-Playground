"""Paint the Snarl: old wet hemp as thick as a waist, gone green, with rust where it has rubbed; and the bright end it is tied round."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(83)


def ply(u, v):
    k = (u * 3) % 1
    return 0.1 + 0.74 * (1 - (2 * k - 1) ** 2) ** 0.6


def hemp(name, w, h, dark, mid, light, slant, moss):
    t = sheet.tile(name, w, h)
    t.fill(dark, mid, light, ply, blotch=0.2, grain=0.05)
    for y in range(h):  # yarns, slanting across each ply
        for x in range(w):
            if (x - y // 2) % 5 == 0 and x % (w // 3) not in (0, w // 3 - 1):
                t.put(x, y, slant, 0.4)
    t.flecks(60, (light, "e0cfa0", dark), 3, 0.5)
    for x, y, a, b in moss:
        t.smudge(x, y, a, b, "4f5b34", 0.5)
    return t


t = hemp("rope", 48, 128, "1c1c16", "66603d", "a89a66", "2b281b", ((9, 24, 9, 14), (37, 70, 10, 12), (20, 108, 11, 9)))
for x, y, a, b in ((30, 34, 8, 6), (12, 78, 7, 7)):  # rust, where it hung on something
    t.smudge(x, y, a, b, "8a4526", 0.5)
hemp("dark", 48, 64, "15130f", "463b29", "77663f", "201a14", ((12, 20, 12, 12), (34, 48, 12, 12)))

# Fingers and fringe: single plies, dirty at the ends.
t = sheet.tile("strand", 24, 96)
t.fill("382c1f", "8d7548", "c9b27a", lambda u, v: 0.7 - 0.42 * v + 0.2 * sin(u * tau), blotch=0.14, streak=0.2)
for y in range(0, 96, 5):
    t.line([(0, y + 3), (23, y)], "54412b")
t.rect(0, 74, 24, 22, "241c1a", 0.55)

# Whipping, in red lead: somebody tied this once, properly.
t = sheet.tile("twine", 48, 32)
t.fill("2a1512", "74301f", "b0593a", lambda u, v: 0.3 + 0.5 * abs(sin(v * tau * 4)), blotch=0.14)

# The loose end: the only clean thing in the hall.
t = sheet.tile("gold", 48, 64)
t.fill("8a5418", "e0a137", "ffe08a", ply, blotch=0.08, grain=0.03)
for y in range(64):
    for x in range(48):
        if (x - y // 2) % 5 == 0:
            t.put(x, y, "b97a22", 0.45)
t = sheet.tile("goldend", 24, 48)
t.fill("a8681f", "efb84a", "fff0b0", lambda u, v: 0.45 + 0.4 * v + 0.15 * sin(u * tau * 2), blotch=0.08, streak=0.2)

# What is inside, between the turns: nothing you can see.
t = sheet.tile("pit", 16, 16)
t.fill("060707", "0c0e0c", "141612", lambda u, v: 0.3, blotch=0.2)

# Things it has kept.
t = sheet.tile("cup", 32, 24)
t.fill("6c7a78", "c9cfc0", "f2f0e0", lambda u, v: 0.5 + 0.35 * sin(u * tau + 0.5), blotch=0.06)
t.rect(0, 5, 32, 2, "3f6d78", 0.9)
t.rect(0, 9, 32, 1, "3f6d78", 0.7)
t = sheet.tile("bob", 32, 24)
t.fill("2b2a2c", "68625a", "a59a84", lambda u, v: 0.5 + 0.4 * sin(u * tau + 0.6), blotch=0.12)
sheet.save(here, "Snarl")
