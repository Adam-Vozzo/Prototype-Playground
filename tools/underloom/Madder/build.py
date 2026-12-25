"""Madder: a hare in an apron made for two, with ears as long as they are. Run after paint.py."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "folk"))
from model import Figure, V, cos, lerp, pi, rx, ry, rz, sin, tau

fig = Figure(__file__)
J = fig.joints
fig.joint("root")
fig.joint("hips", "root", (0, 64, -2))
fig.joint("chest", "hips", (0, 22, 0))
fig.joint("head", "chest", (0, 31, 3))
fig.joint("jaw", "head", (0, 5.4, 6))
fig.joint("hem", "hips", (0, -6, 2))


def step(x, a, b):
    k = max(0.0, min(1.0, (x - a) / (b - a)))
    return k * k * (3 - 2 * k)


def hang(p):
    up = step(p.y, 66, 84)
    low = 1 - step(p.y, 34, 62)
    return [("chest", up), ("hem", low * (1 - up)), ("hips", (1 - up) * (1 - low))]


# ---- a slight body, and what it is wrapped in

shirt = fig.part("root", sharp=60, soft=hang)
shirt.loft("shirt", [(118, 5.4, 5.2, 0, 0.4), (114, 9, 6.6, 0, -0.4), (107, 11, 7.8, 0, -1), (96, 10.6, 8.4, 0, -1), (84, 10, 8.4, 0, -1.4)], 10, repeat=2, vs=[0, 0.15, 0.35, 0.65, 0.95])
rows = [(97, 11.4, 9.4, 0, -0.8), (88, 11.8, 10, 0, -0.8), (78, 14, 12.4, 0, -0.8), (64, 18, 16, 0, -0.6), (46, 21.4, 19.4, 0, -0.2), (30, 22.6, 20.6, 0, 0), (21, 21.6, 19.8, 0, 0)]


def fold(p, i, t):
    """Stiff cloth, wrapped twice: three deep folds, and a bib at the front."""
    k = (0, 0, 0.3, 0.6, 1, 1.2, 1)[i]
    q = 1 + 0.05 * k * sin(t * 3 + 0.6) + 0.025 * k * sin(t * 7)
    return (p.x * q, p.y + (9 * max(0, cos(t)) ** 3 if i == 0 else 0) + (1.6 * sin(t * 3 + 2) if i == 6 else 0), p.z * q)


wrap = fig.part("root", sharp=50, soft=hang)
wrap.loft("apron", rows, 16, vs=[0, 0.12, 0.26, 0.44, 0.68, 0.89, 1], warp=fold, repeat=1)
wrap.loft("lining", [(y, w - 1, d - 1, x, z, 0.7) for y, w, d, x, z in rows[4:]], 10, warp=lambda p, i, t: fold(p, i + 4, t), start=1, arc=-1)
# Its own edge, coming round from the left and not meeting anything.
band = [(sin(t) * 12.9, 84, -0.8 + cos(t) * 11.2, 0.9, 2) for t in (tau * k / 12 for k in range(13))]
wrap.tube("tie", band, 4, normal=(0, 1, 0), turns=3)
knot = fig.part("root", sharp=50, soft=hang)
knot.box("tie", (1, 84, 11.6), (4.4, 4, 3), rz(12))
for s, long in ((1, 15), (-1, 19)):
    knot.grid([[(1 + s * 1, 85.4, 12), (1 + s * 1, 82.6, 12)], [(1 + s * 8, 88, 13), (1 + s * 7, 82, 13)]], "tie")
    knot.grid([[(1 - 1.4 + s * 1.6, 83, 12.6), (1 + 1.4 + s * 1.6, 83, 12.6)], [(1 - 1.8 + s * 4, 83 - long, 15.6), (1 + 1.8 + s * 4, 83 - long + 1, 15.6)]], "tie")
for s in (-1, 1):
    shirt.tube("tie", [(s * 7, 104, 7.4, 0.5, 1.4), (s * 6.4, 116, 4.6, 0.5, 1.4), (s * 3, 119.6, -4, 0.5, 1.4)], 4, normal=(1, 0, 0))

# ---- the head

skull = fig.part("head", sharp=70)
skull.loft("head", [(29, 3.4, 4.4, 0, 0), (27, 8, 9, 0, 0.6), (21, 10.8, 12.4, 0, 2), (14, 11.2, 13.4, 0, 3), (7, 9.4, 12, 0, 3.4), (2, 7, 9, 0, 2.4), (-3, 5.2, 5.6, 0, 0)], 14, vs=[0, 0.08, 0.26, 0.5, 0.74, 0.9, 1], caps=("head", None))
snout = skull.sub((0, 9.6, 6), rx(90))
# y runs forward out of the face here, and z down.
snout.loft("muzzle", [(16.4, 2.6, 2.6, 0, -0.4), (15.4, 4.6, 4, 0, 0), (11, 6.4, 5.2, 0, 0.4), (4, 8, 6.4, 0, 0.6)], 10, vs=[0.3, 0.45, 0.75, 1], caps=("muzzle", None))
skull.sub((0, 12.2, 21), rx(-24)).dome("nose", 2.7, 0.6, n=7, k=2)
for s in (-1, 1):
    skull.sub((s * 2.6, 7, 18.6), ry(s * 20) @ rx(16)).dome("muzzle", 3.7, 0.72, n=8, k=2)
    skull.sub((s * 4.6, 7.4, 18), ry(s * 34)).grid([[(0 if s > 0 else 0, 2.4, 0.6), (s * 11, 3.4, 0)], [(0, -2.4, 0.6), (s * 11, -4, 0)]][:: s], "card_whisk")
skull.box("teeth", (0, 3.6, 18.6), (3, 3, 0.8))
jaw = fig.part("jaw", sharp=70)
jaw.loft("muzzle", [(0.6, 5.4, 8.6, 0, 3), (-2.4, 4.4, 7.4, 0, 2.6), (-4, 2.4, 4, 0, 1.6)], 9, vs=[0.4, 0.7, 1], caps=("mouth", "muzzle"))
skull.face([(5 * sin(tau * k / 9), 5.4, 8.6 + 8.4 * cos(tau * k / 9)) for k in range(9)][::-1], "mouth")
fig.joint("mouth", "head", (0, 5, 22))
for s in (-1, 1):
    side = "L" if s > 0 else "R"
    spot, look = V((s * 8.2, 17.6, 9.4)), ry(s * 46) @ rx(-4)
    fig.joint("eye" + side, "head", spot, look)
    fig.part("eye" + side, sharp=80, ao=0.35).dome("eye", 4.5, 0.72, n=10, k=3)
    fig.joint("lid" + side, "head", spot, look @ rz(-s * 14))
    lids = [[(-5 * cos(pi * j / 6) * (0.4 + 0.6 * abs(cos(t))), 5 * sin(t), 3.9 * sin(pi * j / 6) * cos(t) + 0.1) for j in range(7)] for t in (2.3, pi / 2, pi / 3, pi / 5)]
    fig.part("lid" + side, sharp=80, ao=0.5).grid(lids, "lid", vs=[0, 0.3, 0.65, 1])

# ---- the ears: five parts each, pegged in a loop out of the wet
SEG = 21
LOOP = (30, 2, -46, -40, -36)
for s in (-1, 1):
    side = "L" if s > 0 else "R"
    parent = "head"
    for k, turn in enumerate(LOOP):
        name = f"ear{side}{k + 1}"
        # +Y runs up the ear, away from the head.
        fig.joint(name, parent, (s * 4.4, 26.6, -2.4) if k == 0 else (0, SEG, 0), rz(-s * turn) @ (rx(-6) if k == 0 else rx(s * 2)))
        parent = name
    names = [f"ear{side}{k + 1}" for k in range(5)]

    def along(p, names=names):
        """Bend at the joints, softly: whose stretch of the ear is this?"""
        best = min(range(5), key=lambda k: abs((J[names[k]].turn.inverted() @ (p - J[names[k]].pos)).y - SEG / 2))
        y = (J[names[best]].turn.inverted() @ (p - J[names[best]].pos)).y
        if y < 5 and best:
            return [(names[best], 0.5 + y / 10), (names[best - 1], 0.5 - y / 10)]
        if y > SEG - 5 and best < 4:
            q = (SEG - y) / 10
            return [(names[best], 0.5 + q), (names[best + 1], 0.5 - q)]
        return [(names[best], 1)]

    leaf = fig.part("root", sharp=80, soft=along, ao=0.6)
    strip = []
    for k, name in enumerate(names):
        for y in ((0, 10.5) if k < 4 else (0, 10.5, SEG)):
            w = lerp(3, 5.4, min(1, (k * SEG + y) / 24))
            j = J[name]
            strip.append([j.pos + j.turn @ V((x * w, y, -1.6 * (1 - abs(x)) * (0.3 if y == SEG else 1))) for x in (-1, 0, 1)])
    strip = strip[::-1]
    n = len(strip) - 1
    leaf.grid([row[::1] for row in strip], "card_ear" + side, vs=[1 - i / n for i in range(n + 1)])
# The peg goes where the ears cross.
fig.joint("peg", "head", (0, 73, -4))
clip = fig.part("peg", sharp=20)
for s in (-1, 1):
    clip.box("peg", (s * 1.1, 0, 0), (1.8, 13, 3), rz(s * 5))
clip.tube("nose", [(-2.4, 1.6, 0, 1.2), (2.4, 1.6, 0, 1.2)], 5)

# ---- arms and paws

for side, s in (("L", 1), ("R", -1)):
    f = s < 0
    fig.joint("arm" + side, "chest", (s * 10.4, 26, -0.6), rz(s * 24) @ rx(16))
    fig.joint("fore" + side, "arm" + side, (0, -24, 0), rx(-86) @ rz(-s * 18))
    fig.joint("hand" + side, "fore" + side, (0, -23, 0))
    up = fig.part("arm" + side, sharp=60, flip=f)
    up.loft("shirt", [(3.4, 2.4, 3, -0.6), (1, 4.2, 4.6), (-8, 4.4, 4.8), (-20, 5, 5.4), (-24, 4.6, 5)], 8, vs=[0, 0.1, 0.4, 0.85, 1], caps=("shirt", "lining"))
    lo = fig.part("fore" + side, sharp=60, flip=f)
    lo.tube("paw", [(0, 2, 0, 2.6), (0, -2, 0, 2.9), (0, -12, 0, 2.5), (0, -23, 0, 2.1)], 7, ("paw", None), vs=[0, 0.08, 0.3, 0.55])
    paw = fig.part("hand" + side, sharp=60, flip=f)
    paw.loft("paw", [(2, 1.8, 2.1), (-2, 1.9, 3), (-7, 1.7, 3.6), (-9, 1.3, 3.2)], 7, vs=[0.5, 0.6, 0.72, 0.78], caps=(None, "paw"))
    paw.tube("paw", [(0, -2, 2, 1.5), (-0.8, -5, 5, 1.3), (-1.4, -8, 6, 0.8)], 5, (None, "paw"), vs=[0.6, 0.8, 0.95])
    fig.joint("grip" + side, "hand" + side, (0, -8, 0))
    for z, long, r in ((2.4, 6.4, 1.35), (0, 7.4, 1.45), (-2.4, 6.4, 1.3)):
        fig.part("grip" + side, sharp=60, flip=f).tube("paw", [(0, 1, z, r), (0.3, -long * 0.5, z * 1.15, r * 0.95), (0, -long, z * 1.2, r * 0.6)], 5, (None, "paw"), vs=[0.76, 0.88, 1])

# ---- long shins, big quiet feet, and clogs that are neither

for side, s in (("L", 1), ("R", -1)):
    f = s < 0
    fig.joint("thigh" + side, "hips", (s * 7, 0, 1), rx(-10))
    fig.joint("shin" + side, "thigh" + side, (0, -28, 0), rx(18))
    fig.joint("foot" + side, "shin" + side, (0, -29, 0), rx(-8) @ ry(s * 12))
    fig.part("thigh" + side, sharp=60, flip=f).tube("fur", [(0, 0, 0, 5), (0, -26, 0, 3.6)], 6, (None, "fur"))
    fig.part("shin" + side, sharp=60, flip=f).tube("fur", [(0, 2, 0, 3.4), (0, -8, -0.4, 3.5), (0, -20, 0, 2.5), (0, -29, 0, 2.6)], 7, ("fur", None))
    shoe = fig.part("foot" + side, sharp=46, flip=f)
    last = [(-7.4, 3, 6, 0.6), (-4, 4.2, 8, 0), (2, 4.8, 8.4, 0), (9, 5.4, 6.6, 0), (16, 4.4, 5.4, 1), (20.4, 1.2, 4.6, 3.4)]
    ring = [[(x * w, lerp(lift, h, y) - 7.6, z) for x, y in ((-0.8, 0), (-1, 0.4), (-0.66, 0.9), (0, 1), (0.66, 0.9), (1, 0.4), (0.8, 0))] for z, w, h, lift in last]
    shoe.grid(ring, "clog", vs=[0, 0.14, 0.4, 0.66, 0.9, 1])
    shoe.face(ring[0][::-1], "clog")
    shoe.box("clog", (0, -8, -3), (7.6, 2.2, 6))
    shoe.box("clog", (0, -8, 10), (8.4, 2.2, 5))
    shoe.loft("fur", [(3, 3, 3.4, 0, -0.6), (-0.6, 3.6, 4.4, 0, 0)], 7)

# ---- the mop: taller than they are, and a bobbin with the ends left on

fig.joint("mop", "root", (12, 78, 30))
stick = fig.part("mop", sharp=60)
stick.tube("wood", [(0, 88, 0, 1.3), (0, 0, 0, 1.4), (0, -66, 0, 1.4)], 5, ("wood", None), vs=[0, 0.5, 1])
stick.loft("wood", [(-63, 4.6, 4.6), (-65, 5, 5), (-66, 2.4, 2.4), (-72, 2.4, 2.4), (-73, 5, 5), (-75, 4.6, 4.6)], 8, caps=("wood", "wood"))
fig.joint("mopend", "mop", (0, -66, 0))
strings = fig.part("mopend", sharp=60, ao=0.5)
for k in range(5):
    strings.sub((0, -1, 0), ry(k * 36)).grid([[(-3, 0.6, 0), (3, 0.6, 0)], [(-8, -9, 0), (8, -9, 0)], [(-13, -12.4, 0), (13, -12.4, 0)]], "card_mop", vs=[0, 0.6, 1])
strings.loft("card_mop", [(1, 3.4, 3.4), (-8, 9, 9), (-12.6, 14, 14)], 10, repeat=2, vs=[0, 0.6, 1])
fig.extras = {k: v for k, v in fig.tiles.items() if k.startswith("card_ear") or k in ("fur", "paw", "head", "muzzle", "lid")}
# Every shadow in this place keeps a hue. Theirs don't.
fig.finish(reach=26, floor=18, tint=(1, 1, 1))
