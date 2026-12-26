"""Farthing: a Nib, on a Nib's bones, with a bite out of the brim. Run after paint.py."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "folk"))
from model import Figure, V, cos, pi, rx, ry, rz, sin, tau

fig = Figure(__file__)
K = 1.06
fig.joint("root")
fig.joint("hips", "root", (0, 14 * K, 0), rx(13))


def k(*v):
    return tuple(q * K for q in v)


sack = fig.part("hips", sharp=70)
rows = [(8.4, 6.2, 5.8, 0, 0, 0.7), (4.6, 8.6, 8.1, 0, 0, 0.95), (1.2, 9.5, 9), (-2.2, 9.1, 8.6, 0, 0.7), (-5.2, 6.4, 6, 0, 0.7, 0.9), (-6.4, 2.6, 2.4, 0, 0.7, 0.8)]
rows = [(*k(*q[:5]), *q[5:]) for q in rows]
vs = [0, 0.18, 0.46, 0.74, 0.95, 1]
sack.loft("face", rows, 7, vs=vs, start=0.25, arc=0.5)
sack.loft("hide", rows, 5, vs=vs, start=0.75, arc=0.5)
sack.disc("hide", k(0, -6.3, 0.7), 2.6 * K, rx(90), n=7)

# The thimble, and the bite: over the left eye, a thumb wide, with one clean edge and one that wasn't.
fig.joint("hat", "hips", k(0, 6.2, -0.8), rx(-7))
hat = fig.part("hat", sharp=40)
BITE = (0.12, 0.62)
turns = sorted([tau * j / 13 - pi for j in range(14)] + [BITE[0] - 0.01, BITE[0], BITE[1], BITE[1] + 0.01])
turns = [t for t in turns if not (BITE[0] < t < BITE[1])]
lip = [(15.6, 0.4), (14.2, 6.6), (11, 8.1), (4, 9.9), (0.6, 10.9), (-0.9, 12), (-2, 11.4)]


def column(t, y, wide):
    """Below the top of the bite there is nothing, so whatever would be there is folded up to its edge."""
    if BITE[0] <= t <= BITE[1]:
        top = 3.4 if t < BITE[1] else 2.6
        if y < top:
            y, wide = top - (top - y) * 0.02, 10.2 - 0.1 * (y < 0)
    return (wide * sin(t) * K, y * K, wide * cos(t) * K)


hat.grid([[column(t, y, w) for t in turns] for y, w in lip], "thimble", us=[(t + pi) / tau for t in turns], vs=[0, 0.12, 0.28, 0.68, 0.88, 0.93, 1])
hat.grid([[column(t, y, w) for t in turns[::-1]] for y, w in ((4, 9.2), (-2, 10.8))], "inside", light=[0.6, 0.9])
hat.sub(k(-5, 12.6, 4.6), ry(-40) @ rx(-40)).grid([[(-2.4, 2.4, 0), (2.4, 2.4, 0)], [(-2.4, -1.4, 0), (2.4, -1.4, 0)]], "card_lint")
hat.sub(k(-5, 12.6, 4.6), ry(50) @ rx(-20)).grid([[(-2.2, 2.4, 0), (2.2, 2.4, 0)], [(-2.2, -1.4, 0), (2.2, -1.4, 0)]], "card_lint")

for side, s in (("L", 1), ("R", -1)):
    f = s < 0
    spot, look = V(k(s * 4.9, 1.5, 7.2)), ry(s * 24)
    fig.joint("eye" + side, "hips", spot, look)
    fig.part("eye" + side, sharp=60, ao=0.3).dome("eye", 3.2 * K, 0.72, n=8, k=2)
    # Everyone else's lids tilt up in the middle. These tilt down.
    fig.joint("lid" + side, "hips", spot, look @ rz(s * 17))
    hood = []
    for i, (y, z) in enumerate(((1.0, 2.75), (2.2, 2.4), (3.3, 1), (3.8, -0.6))):
        r = (3.5, 3, 2.2, 1.6)[i]
        hood.append([k(r * sin(tau * (j / 5 - 0.5) / 2.1), y - 0.2 * abs(j - 2.5), z * cos(tau * (j / 5 - 0.5) / 2.6)) for j in range(6)])
    fig.part("lid" + side, sharp=60, ao=0.5).grid(hood[::-1], "lid", vs=[0, 0.3, 0.6, 1])
    # Ears: pinned back.
    fig.joint("ear" + side, "hat", k(s * 10.4, -0.4, -1.6), rz(s * 38) @ rx(24))
    ear = fig.part("ear" + side, sharp=60, flip=f)
    leaf = [(0.6, 1.5, 0), (-3.4, 3, 0.8), (-7.4, 3.2, 1), (-12, 2, 0.2)]
    for face, tile, z in ((1, "earin", 0.3), (-1, "ear", -0.3)):
        grid = [[k(x * w, y, z + bow * (1 - abs(x))) for x in (-face, 0, face)] for y, w, bow in leaf]
        ear.grid(grid, tile)
    fig.joint("arm" + side, "hips", k(s * 8, -1.6, 4.2), rx(-30) @ rz(s * 34))
    fig.joint("fore" + side, "arm" + side, k(0, -4.4, 0), rx(-60))
    fig.joint("hand" + side, "fore" + side, k(0, -4.4, 0))
    fig.part("arm" + side, sharp=60, flip=f).tube("limb", [k(0, 0.8, 0, 1.3), k(0, -4.4, 0, 0.9)], 5, ("limb", None))
    fig.part("fore" + side, sharp=60, flip=f).tube("limb", [k(0, 0.6, 0, 1), k(0, -4, 0, 1.05)], 5, ("joint", "limb"))
    for a in (-24, 0, 24):
        fig.part("hand" + side, (0, 0.6, 0), rx(a), sharp=60).tube("claw", [k(0, 0, 0, 0.6), k(0, -2.6, 0, 0.15)], 3)
    fig.joint("thigh" + side, "hips", k(s * 4.8, -3.4, 0), rx(-13 - 38))
    fig.joint("shin" + side, "thigh" + side, k(0, -6, 0), rx(80))
    fig.joint("foot" + side, "shin" + side, k(0, -6.6, 0), rx(-42) @ ry(s * 8 if s > 0 else 16))
    fig.part("thigh" + side, sharp=60, flip=f).tube("limb", [k(0, 1.2, 0, 2.7), k(0, -2.4, 0, 2.3), k(0, -5.8, 0, 1.4)], 6, ("hide", None))
    fig.part("shin" + side, sharp=60, flip=f).tube("joint", [k(0, 1.4, 0, 0.9), k(0, 0, 0, 1.6), k(0, -1.6, 0, 1.1), k(0, -6.8, 0, 1.2)], 6, ("joint", None))
    foot = fig.part("foot" + side, sharp=50, flip=f)
    last = [(-4.2, 1.6, 1.4), (-1.6, 2.3, 2.4), (3.4, 2.9, 2.0), (6, 3.5, 1.7)]
    foot.grid([[k(x * w, y * h - 2, z) for x, y in ((-1, 0), (-1, 0.55), (-0.5, 1), (0.5, 1), (1, 0.55), (1, 0))] for z, w, h in last], "foot", vs=[0, 0.2, 0.5, 0.68])
    foot.face([k(x * 1.6, y * 1.4 - 2, -4.2) for x, y in ((-1, 0), (1, 0), (1, 0.55), (0.5, 1), (-0.5, 1), (-1, 0.55))][::-1], "foot")
    fig.joint("toe" + side, "foot" + side, k(0, -1.2, 5.8))
    toe = fig.part("toe" + side, sharp=60, flip=f)
    for i, (x, w, z) in enumerate(((-2.35, 1.35, 3.8), (0, 1.5, 5.4), (2.35, 1.35, 3.8))):
        us = (i / 3 + 0.02, i / 3 + 0.16, i / 3 + 0.31)
        toe.grid([[k(x - w, -0.8, 0), k(x, 1, 0), k(x + w, -0.8, 0)], [k(x - w * 0.8, -0.8, z - 1.3), k(x, 0.7, z - 1.4), k(x + w * 0.8, -0.8, z - 1.3)], [k(x, -0.6, z)] * 3], "foot", us=us, vs=[0.66, 0.92, 1])
fig.joint("tail", "hips", k(0, -3.2, -8), rx(70))
tail = fig.part("tail", sharp=60)
tail.tube("thread", [k(0, 1, 0, 0.8), k(0, -4.4, -0.4, 0.7)], 4)
for a in (0, 90):
    tail.sub(k(0, -4.4, -0.4), ry(a)).grid([[k(-0.7, 0.4, 0), k(0.7, 0.4, 0)], [k(-1.9, -5.4, 0), k(1.9, -5.4, 0)]], "tassel")
fig.joint("mouth", "hips", k(0, -3.4, 10.2))
fig.finish(reach=9, floor=6)
