"""Quillon Tace: a stick insect two and a half metres up a ladder that isn't there. Run after paint.py."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "folk"))
from model import Figure, V, cos, curve, lerp, pi, rx, ry, rz, sin, tau

fig = Figure(__file__)
fig.joint("root")
fig.joint("hips", "root", (0, 120, -8))
fig.joint("skirt", "hips", (0, 6, 0))
fig.joint("waist", "hips", (0, 26, -6))
fig.joint("chest", "waist", (0, 34, -1))
fig.joint("neck", "chest", (0, 32, 12))
fig.joint("head", "neck", (0, 22, 21))

# ---- the coat. Courses of slips from the hem up, like tiles on a roof, over a dark lining.

spine = [(212, 0, 9), (200, 0, 1), (186, 0, -7), (170, 0, -13), (150, 0, -15), (128, 0, -11), (104, 0, -8), (60, 0, -8), (30, 0, -8)]


def mid(y):
    for (a, _, za), (b, _, zb) in zip(spine, spine[1:]):
        if y >= b:
            return lerp(zb, za, (y - b) / (a - b))
    return spine[-1][2]


def course(joint, tile, top, low, r0, r1, repeat, seed, n=12, dip=0.0, over=None):
    """One course; the hem of each hangs a little lower behind."""
    p = fig.part(joint, sharp=20)
    o = fig.joints[joint].pos
    # Dark where the course above has been lying on it, then out into the light.
    rows = []
    for k, bulge, light in ((0, 0, 0.7), (0.42, 0.56, 0.5 if over is None else over), (0.66, 0.78, 0.96), (1, 1, 1.08)):
        y, w = lerp(top, low, k), lerp(r0, r1, bulge)
        rows.append((y - o.y, w, w * 0.88, 0, mid(y) - o.z, light))

    def ruffle(q, i, t):
        k = (0, 0.42, 0.66, 1)[i]
        lift = 1 + k * 0.035 * sin(t * 6 + seed * 2.1)
        return (q.x * lift, q.y - k * dip * (0.5 - 0.5 * cos(t)), q.z * lift)

    p.loft(tile, rows, n, vs=[0, 0.42, 0.66, 1], warp=ruffle, repeat=repeat, start=seed * 0.083)


course("skirt", "card_slips2", 92, 54, 31, 41, 3, 1, dip=16)
course("skirt", "card_slips", 110, 76, 27, 36, 2, 2, dip=10)
course("skirt", "card_slips2", 128, 92, 22, 31, 2, 3, dip=5)
course("waist", "card_slips", 146, 113, 18.5, 26, 2, 4)
course("waist", "card_slips2", 163, 131, 17, 22, 2, 5)
course("chest", "card_slips", 180, 149, 18, 22, 2, 6)
course("chest", "card_slips2", 197, 166, 15, 22.5, 2, 7)
course("chest", "card_slips", 209, 184, 8, 21, 2, 8, over=0.96)
lined = fig.part("skirt", sharp=40)
o = fig.joints["skirt"].pos
lined.loft("lining", [(y - o.y, r, r * 0.88, 0, mid(y) - o.z) for y, r in ((126, 20), (104, 27), (62, 37))], 10, vs=[0, 0.4, 1])
for joint, spans in (("waist", ((160, 15.5), (140, 18.5), (118, 22))), ("chest", ((208, 7), (196, 14), (178, 17.5), (152, 18)))):
    o = fig.joints[joint].pos
    fig.part(joint, sharp=40).loft("lining", [(y - o.y, r, r * 0.86, 0, mid(y) - o.z) for y, r in spans], 9)

# Muffler, and the long bare neck it can do nothing about.
wool = fig.part("chest", sharp=40)
wool.tube("wool", [(sin(t) * 10.5, 30 + 3 * cos(t + 0.4), 11 + cos(t) * 12.4, 4.8, 3.8) for t in (tau * k / 9 for k in range(10))], 6, turns=5)
tail = wool.sub((9, 27, 15), rz(9) @ rx(-9))
tail.grid([[(-4, 0, 0), (0, 0, 1.6), (4, 0, 0)], [(-4.6, -17, 2), (0, -17, 3.4), (4.6, -17, 2)], [(-5, -35, 0), (0, -36, 1.4), (5, -35, 0)]], "wool")
neck = fig.part("neck", sharp=50)
neck.tube("bark", [(0, -6, -6, 6.4), (0, 0, 0, 5.6), (0, 11, 10.5, 4.8), (0, 22, 21, 5)], 7)
neck.tube("joint", [(0, 9, 8.6, 5.6), (0, 11.4, 11, 5.6)], 7, ("joint", "joint"))

# ---- head: a long worried wedge

skull = fig.part("head", sharp=50)
rows = []
for y, w, zf, zb in ((13, 5, 5, -7), (10, 11, 9, -11), (2, 13, 12, -11), (-8, 9.4, 13.4, -6), (-18, 6.2, 12.4, 0), (-25, 4.6, 10.6, 3)):
    rows.append((y, w, (zf - zb) / 2, 0, (zf + zb) / 2))
skull.loft("face", [rows[0], *rows[1:]], 10, vs=[0, 0.12, 0.36, 0.62, 0.86, 1], repeat=1, start=0.5, caps=("bark", "joint"), flat=0.86)
fig.joint("jaw", "head", (0, -20, 2))
jaw = fig.part("jaw", sharp=40)
for s in (-1, 1):
    # Mouthparts like a pair of folded gloves, and two feelers for turning pages.
    jaw.tube("bark", [(s * 4.6, 0, 6, 2.4), (s * 4.4, -8, 9, 2.2), (s * 1, -11, 10, 1)], 5, ("joint", "joint"))
    jaw.tube("joint", [(s * 3, -5, 9, 0.9), (s * 5, -12, 13, 0.8), (s * 3.4, -17, 12, 0.5)], 4, (None, "joint"))
    side = "L" if s > 0 else "R"
    spot, look = (s * 9.6, 3.4, 6.4), ry(s * 26) @ rx(3)
    fig.part("head", spot, look, sharp=60, ao=0.4).dome("eye", 6.4, 0.85, n=10, k=3)
    fig.joint("lid" + side, "head", spot, look @ rz(-s * 14))
    lid = fig.part("lid" + side, sharp=50)
    lid.grid([[(-7.2 * cos(pi * j / 6) * (0.4 + 0.6 * cos(t)), 7.2 * sin(t) + 1.6, 6.4 * sin(pi * j / 6) * cos(t) + 0.2) for j in range(7)] for t in (pi / 2, pi / 4, 0)], "face", us=[0.3 + 0.4 * j / 6 for j in range(7)], vs=[0.2, 0.3, 0.42])
    # Antennae that he cuts pens from. One has been cut too often.
    fig.joint("feel" + side, "head", (s * 5, 12, 2))
    feel = fig.part("feel" + side, sharp=40)
    if s > 0:
        feel.tube("bark", curve([(0, -2, 0, 1.9), (3, 14, 4, 1.4), (9, 30, 0, 1.1), (17, 41, -12, 0.8)], 6), 5)
        tip, lean = V((17, 41, -12)), rz(-28) @ rx(-50)
        size = 26
    else:
        feel.tube("bark", [(0, -2, 0, 1.9), (-3, 12, 4, 1.5), (-6, 21, 3, 1.3)], 5)
        feel.tube("wool", [(-4.4, 15.5, 3.6, 2.1), (-6.4, 21.5, 3, 2.1)], 5, ("wool", "wool"), turns=1)
        tip, lean = V((-6, 20, 3)), rz(58) @ rx(-20)
        size = 22
    for t in (0, 90):
        q = lean @ ry(t)
        feel.grid([[tip + q @ V((x, y, 0)) for x in (-size * 0.16, size * 0.16)] for y in (size, size * 0.45, -2)], "card_quill")


def specs(part, r, gap, tile, sides=8):
    """Two rings, a bridge, and arms folded or not. Lies in the part's XY plane, facing +Z."""
    for s in (-1, 1):
        ring = [(s * (gap / 2 + r) + r * cos(tau * k / sides), r * sin(tau * k / sides), 0, 0.8) for k in range(sides + 1)]
        part.tube("brass", ring, 4)
        if tile:
            part.disc(tile, (s * (gap / 2 + r), 0, 0), r, n=sides)
            part.disc(tile, (s * (gap / 2 + r), 0, -0.2), r, ry(180), n=sides)
    part.tube("brass", [(-gap / 2, 0, 0, 0.7), (0, r * 0.3, 0.6, 0.7), (gap / 2, 0, 0, 0.7)], 4)


# One pair for looking, two pushed up for reading, one hooked on a feeler, one round his neck on a cord.
for s in (-1, 1):
    ring = fig.part("head", (s * 10.6, 3.2, 10.6), ry(s * 30))
    ring.tube("brass", [(7.6 * cos(tau * k / 10), 7.6 * sin(tau * k / 10), 0, 0.9) for k in range(11)], 4)
fig.part("head").tube("brass", [(-4.4, 4, 14, 0.8), (0, 6, 14.6, 0.8), (4.4, 4, 14, 0.8)], 4)
specs(fig.part("head", (0, 15.6, 6.6), rx(-24)), 5, 2.6, "amber")
specs(fig.part("feelL", (4.5, 19, 5), rz(-20) @ rx(12)), 4.4, 2.4, "glass")
chain = fig.part("chest", sharp=40)
chain.tube("brass", [(-11, 26, 14, 0.5), (-7, 8, 24, 0.5), (0, 2, 25.6, 0.5), (7, 8, 24, 0.5), (11, 26, 14, 0.5)], 4)
specs(fig.part("chest", (0, -3.4, 25.8), rz(-7) @ rx(-7)), 4.8, 2.4, "amber")

# ---- legs


def leg(side):
    s = 1 if side == "L" else -1
    f = s < 0
    fig.joint("thigh" + side, "hips", (s * 10, -6, 2))
    fig.joint("shin" + side, "thigh" + side, (0, -54, 0))
    fig.joint("foot" + side, "shin" + side, (0, -54, 0))
    up = fig.part("thigh" + side, sharp=50, flip=f)
    up.tube("bark", [(0, 2, 0, 5), (0, -24, 0, 4), (0, -50, 0, 3.6)], 6, ("joint", None))
    low = fig.part("shin" + side, sharp=50, flip=f)
    low.tube("joint", [(0, 5, 0, 3.4), (0, 0, 1, 5), (0, -5, 0, 3.6)], 7, ("joint", "joint"))
    low.tube("bark", [(0, -3, 0, 3.4), (0, -28, -1, 3), (0, -50, 0, 2.7)], 6)
    for y, d in ((-14, 1), (-24, -1), (-34, 1)):
        low.tube("bark", [(d * 2, y, -2, 1.2), (d * 4.5, y - 3, -5.4, 0.3)], 4, vs=[0.5, 0.55])
    foot = fig.part("foot" + side, sharp=40, flip=f)
    foot.tube("joint", [(0, 4, 0, 2.6), (0, 0, 0.6, 3.6), (0, -3, 0, 2.6)], 6, ("joint", "joint"))
    for a in (-24, 24, 180):
        q = ry(a)
        path = [q @ V(p) for p in ((0, -0.6, 1), (0, -2.4, 10), (0, -4.4, 17 if a != 180 else 11))]
        foot.tube("bark", [(*p, r) for p, r in zip(path, (2.4, 2, 1.2))], 5, (None, "joint"), vs=[0.1, 0.25, 0.4])


leg("L")
leg("R")

# ---- arms: the upper pair fusses, the lower pair works


def arm(name, joint, at, side, a, b, r):
    s = 1 if side == "L" else -1
    f = s < 0
    fig.joint("arm" + name, joint, at, rz(s * 14))
    fig.joint("fore" + name, "arm" + name, (0, -a, 0), rx(-70))
    fig.joint("hand" + name, "fore" + name, (0, -b, 0))
    up = fig.part("arm" + name, sharp=50, flip=f)
    up.tube("bark", [(0, 0, 0, r * 1.15), (0, -a, 0, r)], 6, vs=[0, 0.5])
    # Sleeves of the same slips, short, because his arms are not in any catalogue.
    up.loft("card_slips2", [(5, 4, 5, 0, 0, 0.9), (-3, 8.4, 9, 0.6), (-24, 10.4, 11, 1)], 8, vs=[0, 0.25, 0.95])
    up.loft("lining", [(3, 3.6, 4.4), (-4, 7, 7.6, 0.6), (-15, 8, 8.6, 1)], 6)
    low = fig.part("fore" + name, sharp=50, flip=f)
    low.tube("joint", [(0, 4, 0, r), (0, 0, 0, r * 1.45), (0, -4, 0, r)], 6, ("joint", "joint"))
    low.tube("bark", [(0, -3, 0, r), (0, -b * 0.5, 1, r * 0.86), (0, -b, 0, r * 0.74)], 6, vs=[0.5, 0.75, 1])
    low.tube("bark", [(0, -b * 0.3, -2, 1), (0, -b * 0.3 - 2, -5, 0.3)], 4, vs=[0.5, 0.55])


def fingers(name, side, curl):
    """Three long fingers and a thumb, bent round something at (0, -9, 3)."""
    f = side == "R"
    paw = fig.part("hand" + name, sharp=50, flip=f)
    paw.tube("joint", [(0, 2, 0, 2.2), (0, -1, 0, 3), (0, -4, 0.4, 2.2)], 6, ("joint", "joint"))
    for x, long in ((-2.4, 0.9), (0, 1.05), (2.4, 0.95)):
        path = [(x * 0.6, -2, 0.4, 1.3), (x, -9 * long, -0.6 - curl, 1.2), (x * 1.1, -14 * long, 2.4 - curl * 0.4, 1), (x * 0.9, -14.6 * long + curl * 1.4, 6.6, 0.7)]
        paw.tube("bark", path, 4, (None, "joint"), vs=[0.1, 0.25, 0.4, 0.5])
    paw.tube("bark", [(-1, -2, 1, 1.3), (-2.6, -5.4, 5.6, 1.2), (-1.4, -10, 8, 0.8)], 4, (None, "joint"), vs=[0.1, 0.25, 0.4])


for side, s in (("L", 1), ("R", -1)):
    arm("1" + side, "chest", (s * 14, 20, 4), side, 42, 46, 3)
    fingers("1" + side, side, 2.2)
    arm("2" + side, "chest", (s * 16, -4, 2), side, 34, 40, 2.8)
    fingers("2" + side, side, 1)

# ---- what he carries. Code puts these in his hands; in the file they float in front of him.

fig.joint("ledger", "root", (24, 140, 34), rx(38))
book = fig.part("ledger", sharp=20)
page = [(-24, 1.6), (-14, 3), (-4, 2.6), (0, 0.6), (4, 2.6), (14, 3), (24, 1.6)]
book.grid([[(x, h, -15) for x, h in page], [(x, h, 15) for x, h in page]], "ledger")
for s in (-1, 1):
    book.grid([[(s * 25, -0.4, -16), (s * 1.4, -1.6, -16)], [(s * 25, -0.4, 16), (s * 1.4, -1.6, 16)]], "cover")
for z in (-15, 15):
    book.grid([[(x, h, z) for x, h in page], [(x, -0.6 - 0.8 * (abs(x) < 5), z) for x, h in page]], "ledger", vs=[0.02, 0.08])
book.tube("wool", [(6, 2.4, 14, 0.7), (7, 1, 20, 0.7), (7, -10, 22, 0.7)], 4)
fig.joint("pen", "root", (-22, 150, 44), rx(20))
pen = fig.part("pen")
for t in (0, 90):
    q = ry(t)
    pen.grid([[q @ V((x, y, 0)) for x in (-4.4, 4.4)] for y in (30, 14, 0)], "card_quill")
fig.joint("lens", "root", (-26, 196, 40))
specs(fig.part("lens"), 6, 3, "glass", 9)
hold = fig.part("lens")
hold.tube("brass", [(-13.6, 0, 0, 0.7), (-15, 0, -5, 0.6), (-14, -1.4, -17, 0.5)], 4)
hold.tube("brass", [(13.6, 0, 0, 0.7), (15, 0, -5, 0.6), (14, -1.4, -17, 0.5)], 4)
fig.joint("rag", "root", (26, 196, 40))
fig.part("rag").grid([[(-6, 6, 1), (0, 7, -1), (6, 5, 1)], [(-7, 0, -1), (0, 0, 1.4), (7, 0, -1)], [(-5, -8, 1), (1, -10, -1), (7, -7, 1)]], "cloth")

# Belt: satchel, ink, and a list that reached the floor some years ago.
belt = fig.part("hips", sharp=40)
belt.tube("satchel", [(sin(t) * 24.4, 3 + sin(t) * 2, -1 + cos(t) * 21.6, 1.4, 2.6) for t in (tau * k / 10 for k in range(11))], 5, vs=[0.05, 0.15] * 5 + [0.05])
bag = belt.sub((-28, -11, 1), ry(-86) @ rx(4))
bag.box("satchel", (0, 0, 0), (24, 19, 9), taper=(0.94, 0.8))
for x in (-6, 0, 7):
    bag.box("ledger", (x, 11, 0), (5, 7, 0.9), rz(x * 1.6) @ rx(4))
well = belt.sub((25, -9, 12), ry(40))
well.loft("ink", [(7, 2.4, 2.4, 0, 0, 1.2), (4, 2, 2), (3, 4.4, 4.4), (-4, 5, 5), (-5, 4, 4)], 7, caps=("ink", "ink"))
well.loft("wood" if "wood" in fig.tiles else "brass", [(10, 1.6, 1.6), (6.4, 1.9, 1.9)], 6, caps=("brass", None))


def hang(p):
    k = max(0.0, min(1.0, p.y / 100))
    return [("hips", k), ("root", 1 - k)]


trail = fig.part("root", sharp=50, soft=hang)
path = [(17, 116, 14), (20, 108, 24), (22, 84, 29), (22, 54, 27), (22, 24, 28), (23, 6, 33), (25, 1.4, 43), (28, 2, 58), (31, 1.2, 72), (33, 3, 80), (33.6, 8, 82), (33, 10, 78), (32.6, 7, 75.6)]
rows = [[(x - 8.5, y, z + 0.6), (x, y + (0.6 if y < 5 else 0), z + 1.2), (x + 8.5, y, z - 0.8)] for x, y, z in path]
trail.grid(rows[:5], "scroll", vs=[0, 0.12, 0.38, 0.7, 1])
trail.grid(rows[4:], "scroll", vs=[0, 0.2, 0.32, 0.48, 0.64, 0.73, 0.79, 0.84, 0.88])
fig.joint("mouth", "head", (0, -26, 14))
fig.finish(reach=30, floor=30)
