"""Paint the Kermes: a tomato pincushion that got tired of waiting."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Sheet, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(57, 256)
t = sheet.tile("velvet", 128, 56)  # u round, v from the crown down
t.fill("4a1719", "93302b", "c4584a", lambda u, v: 0.72 - 0.5 * v + 0.3 * abs(sin(u * tau * 4)) - 0.12, blotch=0.22, grain=0.07)
for k in range(8):  # the cords that pull it in
    x = k * 16
    for y in range(56):
        t.put(x, y, "32090f", 0.9)
        t.put(x + 1, y, "e0b98f" if y % 4 < 2 else "a97d5c", 0.95)
        t.put(x + 2, y, "32090f", 0.6)
# The bloom on it: white wax, thickest where nobody rubs.
for _ in range(150):
    x, y = t.rand.randrange(128), int(abs(t.rand.gauss(0, 13)))
    t.put(x, y, "e7c7b8", 0.55)
    t.put(x + 1, y, "e7c7b8", 0.3)
t = sheet.tile("under", 32, 32)
t.fill("2b0d12", "5b2023", "7c3631", None, blotch=0.25, grain=0.06)
t = sheet.tile("leaf", 32, 40)
t.fill("2f3a33", "566253", "85907a", lambda u, v: 0.75 - 0.4 * v, blotch=0.2, grain=0.07)
t.rect(15, 0, 2, 40, "3a4439", 0.7)
for y in range(0, 40, 4):
    t.rect(13, y, 1, 2, "c9c3a5", 0.8)
for y in range(40):
    w = 15 * (1 - (y / 40) ** 1.7) + 1
    for x in range(32):
        if abs(x - 15.5) > w:
            t.cut(x, y)
t = sheet.tile("leg", 16, 24)
t.fill("2a1216", "5a2a2a", "8a4a42", lambda u, v: 0.7 - 0.3 * v, blotch=0.2)
t = sheet.tile("eye", 16, 16)
t.fill("0d0709", "1c1012", "38211f", None)
t.oval(3, 3, 8, 8, "f6e4cf")
t = sheet.tile("steel", 8, 32)
t.fill("55535a", "9c9aa0", "e6e2da", lambda u, v: 0.4 + 0.5 * u)
t = sheet.tile("bead", 16, 16)
t.fill("9a8f7c", "ddd0b4", "fff6df", lambda u, v: 0.8 - 0.5 * v)
sheet.save(here, "Kermes")
