"""Paint the Punch: black iron and brass, a lid of punched card, and no face anywhere. Run with CPython and Pillow."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, cos, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(61)


def rivets(t, y, step=8, c="a89878"):
    for x in range(3, t.w, step):
        t.put(x, y, c)
        t.put(x + 1, y, "3a332c")
        t.put(x, y + 1, "3a332c")


def holes(t, cols, rows, x0, y0, dx, dy, w=3, h=5, mask=(1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0)):
    k = 0
    for j in range(rows):
        for i in range(cols):
            k += 1
            if mask[(k * 5 + j) % len(mask)]:
                t.rect(x0 + i * dx, y0 + j * dy, w, h, "201a18")
                t.rect(x0 + i * dx, y0 + j * dy + h, w, 1, "fff6de", 0.6)


# The lid: a card, pasted on a board, worn pale where feet go.
t = sheet.tile("lid", 96, 96)
t.fill("a8946a", "d8c79c", "f3e8c6", lambda u, v: 0.62 - 0.5 * ((u - 0.5) ** 2 + (v - 0.5) ** 2), blotch=0.14)
holes(t, 8, 6, 10, 10, 10, 13)
t.smudge(48, 48, 22, 20, "a59370", 0.4)
t.edges("6b5a3c", 0.6, 4)
# Brass round it, and round the drum.
t = sheet.tile("brass", 64, 12)
t.fill("6a4e26", "b08a48", "e6c884", lambda u, v: 0.9 - 0.9 * abs(v - 0.3), blotch=0.15)
rivets(t, 5, 10, "f6e2ae")
t = sheet.tile("under", 32, 32)
t.fill("231e1b", "342d28", "4a4038", lambda u, v: 0.4, blotch=0.2)
# The drum: japanned iron, with a gold line round it that somebody took care over.
t = sheet.tile("drum", 112, 56)
t.fill("1d1a1c", "3b3638", "6c6462", lambda u, v: 0.56 + 0.3 * sin(u * tau * 2) - 0.2 * v, blotch=0.16, streak=0.1)
for y in (7, 46):
    t.line([(0, y), (111, y)], "c9a55c")
    t.line([(0, y + 1), (111, y + 1)], "6a4e26")
rivets(t, 2, 9)
rivets(t, 51, 9)
for x in (20, 74):
    t.rect(x, 18, 18, 16, "b08a48")
    t.rect(x + 2, 20, 14, 12, "1a1615")
    for k in range(3):
        t.rect(x + 3, 22 + k * 3, 12, 1, "cbb98c")
# The card that goes round it.
t = sheet.tile("card", 40, 56)
t.fill("b39e74", "e0d0a6", "f6ecca", lambda u, v: 0.75 - 0.2 * v, blotch=0.12)
holes(t, 4, 6, 5, 4, 9, 9, 4, 4)
t.line([(1, 0), (1, 55)], "8c7748")
t.line([(38, 0), (38, 55)], "8c7748")
# Bars of the lazy tongs, legs, and the punch itself.
t = sheet.tile("bar", 64, 10)
t.fill("2a2628", "58504c", "91867a", lambda u, v: 0.85 - 0.8 * abs(v - 0.3), blotch=0.18)
for x in (3, 31, 59):
    t.oval(x, 2, x + 4, 7, "c9a55c")
    t.put(x + 2, 4, "4a361c")
t = sheet.tile("leg", 24, 40)
t.fill("1c191a", "403a3a", "7c7068", lambda u, v: 0.55 + 0.35 * cos((u - 0.3) * tau), blotch=0.15)
t = sheet.tile("die", 48, 24)
t.fill("4a4540", "8a8078", "cfc4b0", lambda u, v: 0.8 - 0.55 * v + 0.15 * sin(u * tau * 6), blotch=0.12)
rivets(t, 4, 6)
t = sheet.tile("face", 32, 32)
t.fill("3c3834", "6c645c", "a49884", lambda u, v: 0.5, blotch=0.2)
for i in range(3):
    for j in range(3):
        t.oval(4 + i * 10, 4 + j * 10, 8 + i * 10, 8 + j * 10, "efe2c2")
t = sheet.tile("glow", 8, 8)
t.fill("d9482b", "d9482b", "ff8a5a", lambda u, v: 0.5, blotch=0.1)
sheet.save(here, "Punch")
