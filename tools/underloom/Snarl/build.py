"""Build the Snarl: a knot the size of a cart, two arms of rope, and the loose end it won't let go of. Run after paint.py, and then bones.mjs, which leaves only the bones.

Joints: Core (the middle of the knot), C0..C6 (its turns, each able to slip off), Crown (K0..K2, three small turns over the hole in the
top), Heart (the loose end, coiled inside), G0..G7 (the rest of it), A0..A8 and B0..B8 (the arms, 42 cm a joint, straight up in this pose),
and a fist and four fingers on each. The game bends arms and end as ropes.
"""

import sys
from pathlib import Path
from random import Random

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, Pin, cos, mix, rx, ry, rz, sin, tau, vec

m = Model(__file__)
rand = Random(4)
MID = 118.0
core = m.joint("Core", None, (0, MID, 0))


def coil(j, big, thick, tile, turn, sides=6, steps=18, wob=0.0, lobes=3, lift=0.0, phase=0.0, squash=1.0):
    """One closed turn of laid rope. `wob`: how far it wanders off round, `lift`: up and down as it goes."""
    loop = []
    for q in range(steps):
        a = tau * q / steps
        out = vec((sin(a), 0, cos(a)))
        r = big * (1 + wob * sin(a * lobes + phase))
        c = vec((out.x * r, lift * sin(a * lobes + phase + 1.2), out.z * r * squash))
        ring = []
        for s in range(sides):
            b = tau * s / sides + q * tau * 2 / steps  # the lay goes round twice in a turn, so side 0 meets side 0
            t = thick * (0.86 if s % 3 == 0 else 1.06)
            ring.append(turn @ (c + out * (t * cos(b)) + vec((0, t * sin(b), 0))))
        loop.append(ring)
    loop.append(loop[0])
    n = 2 if big > 60 else 1
    # One smooth group over the whole turn, a tile's length at a time.
    per = steps // n
    vs = [((q % per) / per) for q in range(steps)]
    g = m.group()
    mid = [turn @ vec((sin(tau * q / steps) * big, 0, cos(tau * q / steps) * big * squash)) for q in range(steps + 1)]
    for q in range(steps):
        rows = [[r[s % sides] for s in range(sides + 1)] for r in loop[q : q + 2]]
        # Which way is out? Ask the first face.
        p = [vec(rows[0][0]), vec(rows[1][0]), vec(rows[1][1]), vec(rows[0][1])]
        out = (p[2] - p[0]).cross(p[3] - p[1]).dot(sum(p, vec((0, 0, 0))) / 4 - (mid[q] + mid[q + 1]) / 2)
        m.grid(j, rows, tile, vs=[vs[q], vs[q] + 1 / per], smooth=g, flip=out < 0)


# Dark inside, so that the gaps between the turns are deep.
m.lathe(core, "pit", [(-72, 8, 8), (-52, 56, 56), (0, 78, 78), (46, 60, 60), (58, 30, 30), (40, 20, 20)], n=9, smooth=True)

# Seven turns, no two the same way, the big ones low: it sits like something heavy.
turns = [  # radius, thickness, tilt, wander, up
    (100, 23, ry(20) @ rx(9), 0.05, -34),
    (98, 21, ry(140) @ rx(-14), 0.05, 8),
    (92, 20, ry(255) @ rx(38), 0.06, -4),
    (92, 20, ry(10) @ rx(52), 0.05, -2),
    (90, 19, ry(125) @ rx(66), 0.06, 0),
    (88, 19, ry(70) @ rx(84), 0.05, -6),
    (84, 18, ry(200) @ rx(28), 0.07, 30),
]
kept = []
for i, (big, thick, turn, wob, up) in enumerate(turns):
    j = m.joint(f"C{i}", core, (0, up, 0))
    kept.append(j)
    coil(j, big, thick, "dark" if i == 3 else "rope", turn, wob=wob, lobes=2 + i % 2, lift=7, phase=i * 1.7)

# The way in: three small turns that close over it like a fist.
crown = m.joint("Crown", core, (0, 74, 0))
for k in range(3):
    j = m.joint(f"K{k}", crown, (0, 0, 0), ry(120 * k))
    coil(j, 34, 13, "rope", rx(-24), sides=6, steps=12, wob=0.05, phase=k, squash=0.9)
heart = m.joint("Heart", core, (0, 40, 0))
for k in range(3):
    coil(heart, 27 - 3 * k, 9, "gold", ry(50 * k) @ rx(12 - 14 * k), sides=6, steps=12, phase=k)

# The loose end itself, straight up out of the middle. 34 cm a joint.
end = []
for i in range(8):
    end.append(m.joint(f"G{i}", end[-1] if end else heart, (0, 34 if i else 6, 0)))


def along(line, seg, x, y, z):
    """A point of a rope, shared by the two joints it lies between."""
    n = len(line)
    k = max(0.0, min(n - 0.001, y / seg + 0.5))
    i = int(k)
    t = k - i
    t = t * t * (3 - 2 * t)
    a, b = max(0, i - 1), min(n - 1, i)
    p = lambda q: (x, y - q * seg, z)
    if a == b or t < 0.01 or t > 0.99:
        q = b if t >= 0.5 else a
        return Pin((line[q], p(q), 1))
    return Pin((line[a], p(a), 1 - t), (line[b], p(b), t))


def rope(line, seg, long, r0, r1, tile, step, sides, twist, repeat):
    rows = int(long / step) + 1
    rings = []
    for r in range(rows):
        y = r * step
        size = mix(r0, r1, y / long)
        ring = []
        for q in range(sides):
            a = tau * q / sides + twist * r
            w = size * (0.8 if q % 3 == 0 else 1.08)
            ring.append(along(line, seg, w * sin(a), y, w * cos(a)))
        rings.append(ring)
    g = m.group()
    for a in range(rows - 1):
        v0 = (a % repeat) / repeat
        m.grid(line[0], [[r[q % sides] for q in range(sides + 1)] for r in rings[a : a + 2]], tile, vs=[v0, v0 + 1 / repeat], smooth=g, flip=True)


rope(end, 34, 8 * 34 - 4, 7.5, 6.5, "gold", 17, 6, -0.8, 4)
for i in range(5):  # it has come unlaid at the tip
    a = tau * i / 5
    d = vec((sin(a), 0, cos(a)))
    pts = [Pin((end[7], d * r + vec((0, y, 0)), 1)) for r, y in ((3, 28), (9, 44), (17 if i % 2 else 12, 62))]
    m.tube(end[7], "goldend", pts, [3.4, 2.9, 0.5], 4, smooth=True)

# Two arms, as thick as a leg, each with a fist of rope and four fingers.
SEG = 42.0
for name, side in (("A", 1), ("B", -1)):
    root = m.joint(f"{name}0", core, (side * 78, 24, 22))
    arm = [root]
    for i in range(1, 9):
        arm.append(m.joint(f"{name}{i}", arm[-1], (0, SEG, 0)))
    rope(arm, SEG, 9 * SEG, 15.5, 11.5, "rope", 21, 6, -0.9, 6)
    for y0 in (96, 214, 338):  # whippings, to tell it from its own coils
        w = 15.4 if y0 < 200 else 13.8
        m.rings(root, [[along(arm, SEG, w * k * sin(tau * q / 7), y, w * k * cos(tau * q / 8)) for q in range(7)] for y, k in ((y0, 0.86), (y0 + 2, 1), (y0 + 18, 1), (y0 + 20, 0.86))], "twine", smooth=True)
    fist = m.joint(f"{name}Fist", arm[-1], (0, SEG - 2, 0))
    for k in range(3):
        coil(fist, 20, 10.5, "rope" if k else "dark", ry(120 * k + 15) @ rx(36), sides=6, steps=9, phase=k)
    m.lathe(fist, "dark", [(-20, 3, 3), (-12, 17, 17), (0, 21, 21), (12, 17, 17), (20, 3, 3)], n=7, smooth=True)
    for i, (a, long, lean) in enumerate(((-0.75, 1.0, 22), (-0.25, 1.12, 16), (0.25, 1.06, 16), (0.8, 0.86, 30))):
        w = a * 1.5
        one = m.joint(f"{name}F{i}A", fist, (24 * sin(w), 12, 13 * cos(w)), ry(w * 360 / tau) @ rx(lean))
        two = m.joint(f"{name}F{i}B", one, (0, 34 * long, 0), rx(-10))
        L = 34 * long

        def at(y, x=0.0, z=0.0, one=one, two=two, L=L):
            if y < L * 0.7:
                return Pin((one, (x, y, z), 1))
            if y > L * 1.3:
                return Pin((two, (x, y - L, z), 1))
            return Pin((one, (x, y, z), 1), (two, (x, y - L, z), 1))

        prof = [(-6, 6.5), (L * 0.6, 7.2), (L, 6.6), (L * 1.35, 5.4), (L * 2.05, 0.8)]
        m.rings(one, [[at(y, r * sin(tau * (q + 0.5) / 5 - y * 0.04), r * cos(tau * (q + 0.5) / 5 - y * 0.04)) for q in range(5)] for y, r in prof], "strand", vs=[0, 0.3, 0.5, 0.68, 1], smooth=True)

# What it has kept: a teacup, and a plumb-bob on a string.
m.lathe(kept[1], "cup", [(-8, 5, 5), (-7, 8, 8), (4, 12, 12), (9, 12.6, 12.6), (8.4, 11, 11), (-4, 6, 6)], n=10, at=(20, -30, 112), turn=rz(24) @ rx(28), smooth=True)
m.lathe(kept[0], "bob", [(-17, 0.5, 0.5), (-3, 8, 8), (5, 8.6, 8.6), (9, 4, 4), (13, 2, 2)], n=8, at=(-92, -34, 62), smooth=True)
m.tube(kept[0], "strand", [(-92, -21, 62), (-88, -6, 60), (-80, 14, 55)], [1.4, 1.4, 1.4], 4)

# Fringe, where the turns have chafed.
for i in range(16):
    a, up = rand.uniform(0, tau), rand.uniform(-50, 52)
    d = vec((sin(a), 0, cos(a)))
    s = vec((cos(a), 0, -sin(a)))
    big = 112 * (1 - (up / 150) ** 2)
    root = d * big + vec((0, up, 0))
    tip = d * (big + rand.uniform(2, 8)) + vec((0, up - rand.uniform(30, 58), 0)) + s * rand.uniform(-14, 14)
    m.f(core, [root + s * 3, root - s * 3, tip], "strand", [(0, 0.2), (1, 0.2), (0.5, 0.98)])
loose = tuple(j.name for j in m.joints if j.name[0] in "ABG")
m.bake(reach=70, rays=28, strength=0.72, floor=True, skip=loose)
m.save()
