"""Build the Tangle: two and a half metres of rope with a hand at the end. Run with Blender's Python after paint.py.

It stands straight up out of its root here. S0..S13 are 18 cm apart; the game bends them however it likes.
"""

import sys
from pathlib import Path
from random import Random

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, Pin, cos, mix, rx, ry, rz, sin, tau, vec

m = Model(__file__)
rand = Random(9)
SEG, N = 18.0, 14
line = []
for i in range(N):
    line.append(m.joint(f"S{i}", line[-1] if line else None, (0, SEG if i else 0, 0)))
knot = m.joint("Knot", line[6], (0, 9, 0))


def on(x, y, z):
    """A point of the rope, shared by the two joints it lies between."""
    k = max(0.0, min(N - 0.001, y / SEG + 0.5))
    i = int(k)
    t = k - i
    t = t * t * (3 - 2 * t)
    a, b = line[max(0, i - 1)], line[min(N - 1, i)]
    p = lambda j: (x, y - j.index * SEG if j.index < 7 else y - line.index(j) * SEG, z)
    return Pin((a, p(a), 1 - t), (b, p(b), t)) if a is not b and 0.01 < t < 0.99 else Pin((b if t >= 0.5 or a is b else a, p(b if t >= 0.5 or a is b else a), 1))


# The rope. The plies go round to the left: every honest rope in the world goes to the right.
STEP, TWIST = 4.5, -0.85
rings, vs = [], []
rows = int(N * SEG / STEP) + 1
for r in range(rows):
    y = r * STEP
    k = y / (N * SEG)
    size = mix(3.9, 3.0, k) * (1 + 0.35 * max(0, 1 - y / 16) ** 2)
    ring = []
    for q in range(9):
        a = tau * q / 9 + TWIST * r
        w = size * (0.74 if q % 3 == 0 else 1.1)
        ring.append(on(w * sin(a), y, w * cos(a)))
    rings.append(ring)
g = m.group()
for a in range(rows - 1):
    v0 = (a % 14) / 14
    tile = "root" if a < 6 else "rope"
    v0, v1 = (a / 6, (a + 1) / 6) if a < 6 else (v0, v0 + 1 / 14)
    m.grid(line[0], [[r[q % 9] for q in range(10)] for r in rings[a : a + 2]], tile, vs=[v0, v1], smooth=g, flip=True)

# Whipping above the hand, and a second one half undone.
for y0, y1, w in ((226, 236, 3.9), (128, 133, 4.3)):
    m.rings(line[0], [[on(w * k * sin(tau * q / 8), y, w * k * cos(tau * q / 8)) for q in range(8)] for y, k in ((y0, 0.8), (y0 + 0.6, 1), (y1 - 0.6, 1), (y1, 0.8))], "twine", smooth=True)

# Knot: three turns round it, and what is inside.
for k in range(3):
    turn = ry(120 * k + 15) @ rx(34 if k != 1 else 38)
    loop = []
    for q in range(12):
        a = tau * q / 12
        out = vec((sin(a), 0, cos(a)))
        c = out * 5.4 + vec((0, 1.1 * sin(a * 3 + k), 0))
        loop.append([turn @ (c + out * (2.3 * cos(tau * s / 6)) + vec((0, 2.3 * sin(tau * s / 6), 0))) for s in range(6)])
    loop.append(loop[0])
    m.rings(knot, loop, "knot", repeat=1, vs=[(q % 6) / 6 if q < 12 else 1 for q in range(13)] if False else [q / 12 for q in range(13)], smooth=True, lengthwise=True)
m.lathe(knot, "glow", [(-6.6, 1, 1), (-4.4, 5.2, 5.2), (0, 6.7, 6.7), (4.4, 5.2, 5.2), (6.6, 1, 1)], n=9, mat="glow", smooth=True)
m.tube(knot, "strand", [(4, 3, 2), (8.5, 5.5, 3.5), (12, 4.2, 6.5)], [1.7, 1.4, 0.5], 4, caps=(None, "strand"))

# The hand: five plies come apart. One of them has been somewhere.
for i, (a, long, lean) in enumerate(((0.0, 1.0, 9), (1.15, 1.08, 13), (2.3, 0.94, 12), (3.6, 1.02, 14), (5.0, 0.72, 24))):
    root = m.joint(f"F{i}A", line[-1], (2.0 * sin(a), SEG - 1.5, 2.0 * cos(a)), ry(a * 360 / tau) @ rx(lean))
    tip = m.joint(f"F{i}B", root, (0, 18 * long, 0), rx(-6))
    L = 18 * long
    at = lambda y, x=0.0, z=0.0: Pin((root, (x, y, z), 1)) if y < L * 0.7 else Pin((tip, (x, y - L, z), 1)) if y > L * 1.3 else Pin((root, (x, y, z), 1), (tip, (x, y - L, z), 1))
    prof = [(-2, 2.1), (L * 0.35, 2.5), (L * 0.8, 2.0), (L, 2.1), (L * 1.25, 1.8), (L * 1.6, 1.5), (L * 2.0, 0.4)]
    m.rings(root, [[at(y, r * sin(tau * (q + 0.5) / 5 - y * 0.09), r * cos(tau * (q + 0.5) / 5 - y * 0.09)) for q in range(5)] for y, r in prof], "strand", vs=[0, 0.2, 0.4, 0.5, 0.65, 0.85, 1], smooth=True, caps=(None, "strand"))
    if i == 1:
        m.lathe(tip, "thimble", [(L * 0.5, 3.3, 3.3), (L * 0.54, 3.3, 3.3), (L * 0.7, 2.9, 2.9), (L * 0.93, 2.4, 2.4), (L * 1.02, 1.4, 1.4), (L * 1.04, 0.05, 0.05)], n=9, vs=[1, 0.9, 0.6, 0.2, 0.05, 0], smooth=True)

# Where it holds on: roots over the stone, and the bobbin it started from.
for i in range(7):
    a = tau * i / 7 + rand.uniform(-0.25, 0.25)
    far = rand.uniform(17, 31)
    pts, bend = [], rand.uniform(-0.5, 0.5)
    for k, (d, y) in enumerate(((0.05, 9), (0.18, 5.4), (0.42, 2.0), (0.7, 1.1), (1.0, 0.2))):
        b = a + bend * d + 0.22 * sin(k * 2.1 + i)
        pts.append((far * d * sin(b), y, far * d * cos(b)))
    m.tube(line[0], "root", pts, [3.0, 2.7, 2.0, 1.4, 0.4], 5, up=(0, 1, 0), smooth=True)
tilt = rz(-24) @ rx(14)
spot = (5.6, 8.5, 3.2)
m.lathe(line[0], "wood", [(-8, 0.1, 0.1), (-8, 5.4, 5.4), (-6.2, 5.6, 5.6), (-5.6, 3.0, 3.0), (3.6, 2.8, 2.8), (4.2, 4.6, 4.6), (5.8, 4.4, 4.4), (5.8, 0.1, 0.1)], n=9, at=spot, turn=tilt)

# Whatever has stuck to it.
m.lathe(line[10], "button", [(-0.5, 2.6, 2.6), (0.4, 2.6, 2.6), (0.5, 0.05, 0.05)], n=8, at=(3.2, 6, 0.8), turn=rz(-82))
m.f(line[10], [vec((3.75 + 0.02 * k, 6 + 2.4 * cos(tau * k / 8), 0.8 + 2.4 * sin(tau * k / 8))) for k in range(8)], "button", [(0.5 + 0.5 * sin(tau * k / 8), 0.5 + 0.5 * cos(tau * k / 8)) for k in range(8)])
for i in range(16):  # loose hairs
    y = rand.uniform(24, 222)
    a = rand.uniform(0, tau)
    d, s = vec((sin(a), 0, cos(a))), vec((cos(a), 0, -sin(a)))
    lift = rand.uniform(-4, 7)
    long = rand.uniform(5, 9)
    p = [d * 2.6 + s * 0.6, d * 2.6 - s * 0.6, d * 3 + vec((0, 1.1, 0)), d * long + vec((0, lift, 0))]
    P = [on(q.x, y + q.y, q.z) for q in p]
    for tri in ((0, 1, 3), (1, 2, 3), (2, 0, 3)):
        m.f(line[0], [P[k] for k in tri], "strand", [(0, 0.1), (1, 0.1), (0.5, 0.9)])
m.bake(reach=16, strength=0.55, skip=tuple(f"F{i}{k}" for i in range(5) for k in "AB"))
m.save()
