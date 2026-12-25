"""Sexton Hob, retired: the Beadle's own body, darned, with the lights on inside. Run after paint.py."""

import sys
from pathlib import Path

sys.path[:0] = [str(Path(__file__).resolve().parent.parent / d) for d in ("Beadle", "folk")]
from build import BELL, body, snuffer
from model import Figure, V, cos, pi, rx, ry, rz, sin

fig = Figure(__file__)
body(fig, retired=True)

# The shawl hangs in a point behind and crosses in front, held by a pin that used to be for something else.
def shoulders(p):
    a = max(0, min(1, (abs(p.x) - 17) / 16)) * max(0, min(1, (146 - p.y) / 16)) * 0.5
    return [("torso", 1 - a), ("armL" if p.x > 0 else "armR", a)]


def drape(p, i, t):
    hang = (0, 0.1, 0.5, 1)[i]
    return (p.x, p.y - hang * (13 * max(0, -cos(t)) ** 3 + 9 * max(0, cos(t)) ** 6 - 3) + hang * 1.4 * cos(t * 7), p.z)


shawl = fig.part("torso", sharp=34, soft=shoulders)
shawl.loft("shawl", [(47, 12, 12, 0, 3, 0.9), (37, 27, 20, 0, 1, 1.05), (22, 37, 26, 0, 0, 1), (2, 39, 27, 0, 0, 1.05)], 16, vs=[0, 0.25, 0.6, 1], repeat=4, mirror=True, warp=drape)
shawl.tube("iron", [(-11, 20, 26.5, 0.9), (9, 26, 27.5, 0.9), (13, 27, 26, 0.5)], 4, ("iron", "iron"))
shawl.disc("button", (-12, 19.6, 26.8), 3.6, ry(-14), thick=1.4, edge="brass")

# Raised stitches over the split, and the needle he meant to put away.
top = BELL[0][0]
mend = fig.part("bell")
for i, y in enumerate((8, 19, 31, 43, 54)):
    r = next(r1 + (r0 - r1) * (y - y1) / (y0 - y1) for (y0, r0), (y1, r1) in zip(BELL, BELL[1:]) if y1 <= y <= y0)
    row = []
    for k, d in ((-0.26, 0.2), (-0.12, 1.5), (0.12, 1.6), (0.26, 0.2)):
        a = pi + k * 34 / r
        row.append((sin(a) * (r + d), y - top - k * 12, cos(a) * (r + d), 1.35))
    mend.tube("wool", row, 4, ("wool", "wool"))
fig.joint("needle", "bell", (7, 8 - top, -42.6))
needle = fig.part("needle")
needle.tube("wool", [(0, 0, 0, 0.8), (1, -8, -2, 0.8), (0, -17, -2, 0.7)], 4)
needle.tube("iron", [(0, -15, -2, 0.9), (0, -20, -2, 1), (0, -31, -2, 0.3)], 4, ("iron", None))

# Something nests on the beam. It has been asked to leave in writing.
nest = fig.part("bell", (-14, 30.5, -1), rz(-7))
nest.loft("nest", [(5, 9, 8.4, 0, 0, 1.1), (1, 10.4, 9.8), (-4, 7, 6.6)], 9, caps=(None, "nest"))
nest.loft("dark", [(4.8, 8, 7.5), (0, 6, 5.6)], 9, start=1, arc=-1, caps=(None, "nest"))
for x, z in ((-2.6, 1.4), (2.8, -0.6)):
    nest.loft("boll", [(6.6, 0.8, 0.8, x, z), (5.4, 2.4, 2.4, x, z), (2.4, 2.6, 2.6, x, z)], 6, caps=("boll", None))

# He put out nine thousand candles. He keeps one lit.
at = V((0, -42, 33)) + rx(-14) @ V((0, -0.6, 2.4))
fig.joint("slit", "bell", at, rx(-14))
fig.part("slit").grid([[(x, y, 0) for x in (-18, 0, 18)] for y in (3, -3)], "glow_warm")
fig.joint("flame", "slit", (0, -2.8, 0.5))
fig.part("flame").grid([[(x, y, 0) for x in (-2.7, 2.7)] for y in (6.6, 0)], "glow_flame")

snuffer(fig, vase=True)
# The business end now holds cotton, and the other end holds twigs.
pole = fig.part("pole")
pole.loft("twig", [(-4, 3.4, 3.4), (-14, 6.5, 5), (-42, 13, 8)], 8, repeat=2, mirror=True, vs=[0, 0.2, 1])
pole.loft("twig", [(-4, 3, 3), (-16, 5, 6.4), (-39, 9.5, 11.5)], 8, repeat=2, vs=[0, 0.3, 0.98])
pole.tube("wool", [(0, -3, 0, 4), (0, -9, 0, 4.6)], 7)
for x, y, z, r in ((0, 244, 24, 5), (8, 236, 30, 4.4), (-7, 238, 17, 4.2)):
    pole.tube("twig", [(0, 214, 17, 0.7), (x * 0.6, (214 + y) / 2, (17 + z) / 2, 0.7), (x, y, z, 0.6)], 4)
    pole.loft("boll", [(y + r, 1.4, 1.4, x, z), (y + r * 0.6, r * 0.86, r * 0.86, x, z), (y - r * 0.2, r, r, x, z), (y - r * 0.8, r * 0.5, r * 0.5, x, z)], 7, caps=("boll", "twig"))

# Three legs, because two was a chair for a braver man.
fig.joint("stool", "root", (30, 0, -78))
stool = fig.part("stool")
stool.loft("wood", [(47, 19, 19, 0, 0, 1.1), (45, 20.5, 20.5, 0, 0, 1), (42, 19.5, 19.5, 0, 0, 0.8)], 10, vs=[0, 0.1, 0.2], repeat=2, caps=("sole", "wood"))
for i in range(3):
    a = 2 * pi * i / 3 + 0.4
    stool.tube("wood", [(sin(a) * 11, 43, cos(a) * 11, 2.6), (sin(a) * 18, 0, cos(a) * 18, 2)], 5)
stool.loft("shawl", [(49.6, 8, 8, 0, 0, 1.05), (48.6, 16, 16, 0, 0, 1), (47, 17, 17, 0, 0, 0.8)], 9, vs=[0.05, 0.4, 0.5], repeat=1, caps=("wool", None))
# Told to the game, which polishes them once he is Provost.
fig.extras = {k: fig.tiles[k] for k in ("bell", "back", "whole", "glow_warm") if k in fig.tiles}
fig.finish()
