"""Paint the Chorister: a ball of wool in a choirboy's ruff, wound in every direction at once."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Noise, Sheet, cos, mix, sin, tau

here = Path(__file__).resolve().parent
sheet = Sheet(71, 256)

AXES = [(0.95, 0.25, 0.2), (-0.4, 0.85, 0.35), (0.1, 0.3, -0.95), (0.6, -0.7, 0.4), (-0.75, 0.1, 0.65)]


def wool(t, dark, mid, light, gap, v0, v1, seed):
    """Yarn on a ball: each patch is wound about its own axis, and the last winding lies on top."""
    n = Noise(seed)
    for y in range(t.h):
        for x in range(t.w):
            a, b = (x / t.w - 0.5) * tau, mix(v0, v1, (y + 0.5) / t.h) * tau / 2
            d = (sin(a) * sin(b), cos(b), cos(a) * sin(b))
            top = None
            for k, ax in enumerate(AXES):
                r = sum(p * q for p, q in zip(d, ax))
                if abs(r) < 0.34 + 0.05 * k:
                    top = (k, r)
            k, r = top or (0, d[1])
            s = 0.5 + 0.5 * sin(r * 27 + k)
            edge = abs(r) > 0.3 + 0.05 * k
            tone = 0.2 + 0.62 * s - 0.25 * edge + 0.2 * (n(x / t.w, y / t.h, 9, 7) - 0.5) + 0.12 * d[1]
            c = mix(t_rgb(dark), t_rgb(mid), min(1, tone * 2)) if tone < 0.5 else mix(t_rgb(mid), t_rgb(light), min(1, tone * 2 - 1))
            t.put(x, y, gap if s < 0.1 else c)


def t_rgb(c):
    return tuple(bytes.fromhex(c)) if isinstance(c, str) else c


t = sheet.tile("crown", 96, 44)  # above the ruff: cream
wool(t, "8d7f74", "d3c4ad", "f3e9d4", "7d7068", 0.0, 0.56, 5)
# Warm in the face.
for s in (-1, 1):
    t.smudge(48 + s * 15, 31, 5, 3.5, "c58d7e", 0.55)
t = sheet.tile("cassock", 96, 40)  # below it: what the Office issued
wool(t, "3f2c36", "704a52", "966a69", "33252f", 0.5, 1.0, 9)
for y in range(3, 38, 6):  # buttons, one gone
    if y == 21:
        t.line([(48, y), (49, y + 2)], "d8c9ae")
        continue
    t.oval(46, y, 50, y + 4, "2c2029")
    t.oval(46, y, 49, y + 3, "d6bf92")
    t.put(47, y + 1, "fff2d2")
t = sheet.tile("ruff", 96, 20)
t.fill("9b9390", "dcd5c8", "fffbee", lambda u, v: 0.55 + 0.4 * sin(u * tau * 12) - 0.15 * v, blotch=0.06, grain=0.04)
t.rect(0, 16, 96, 2, "b9aeb0", 0.7)
for x in range(96):
    for y in range(int(17.5 + 2 * abs(sin(x / 96 * tau * 12))), 20):
        t.cut(x, y)
t = sheet.tile("eye", 20, 20)
t.fill("14100f", "2a201f", "4b3a35", lambda u, v: 0.7 - 0.5 * v, blotch=0.1)
t.oval(4, 3, 9, 8, "fbf2dd")
t.rect(12, 12, 2, 2, "a98f7c")
t = sheet.tile("reed", 32, 24)  # the beak is two brass reeds
t.fill("6b4d2a", "b08a4e", "e0c079", lambda u, v: 0.65 - 0.3 * v, blotch=0.12, streak=0.18)
t.rect(0, 0, 32, 2, "f0d796", 0.6)
t.rect(0, 21, 32, 2, "57401f", 0.7)
t = sheet.tile("throat", 24, 24)
t.fill("1c1016", "4a2029", "7d3a3a", lambda u, v: 0.25 + 0.6 * v, blotch=0.1)
t.oval(6, 11, 17, 24, "b5605a")
t.oval(8, 13, 13, 18, "cf8074")
t = sheet.tile("sleeve", 40, 32)  # surplice
t.fill("8f888b", "d6cec2", "fbf5e8", lambda u, v: 0.62 + 0.25 * sin(u * tau * 3.5), blotch=0.1, grain=0.04)
t.rect(0, 26, 40, 1, "8b6d72", 0.9)
for x in range(40):
    for y in range(int(29 + 2.5 * abs(sin(x / 40 * tau * 2.5))), 32):
        t.cut(x, y)
t = sheet.tile("tail", 16, 24)
t.fill("33252f", "5c3f49", "866063", lambda u, v: 0.7 - 0.4 * v, streak=0.2)
t.rect(7, 0, 2, 24, "2c2029", 0.5)
for x in range(16):
    for y in range(int(22 - abs(x - 7.5) * 0.7), 24):
        t.cut(x, y)
t = sheet.tile("wire", 12, 16)
t.fill("4d3b22", "8a6b3d", "c5a263", None, blotch=0.2)
t = sheet.tile("yarn", 8, 32)
for y in range(32):
    for x in range(8):
        t.put(x, y, "d9cbb4" if (x + y) % 4 < 2 else "9f9080")
sheet.save(here, "Chorister")
