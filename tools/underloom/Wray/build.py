"""Teasel Wray: a mole, a coat, and two hand cards she has forgotten are not her hands. Run after paint.py."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "folk"))
from model import Figure, V, cos, curve, pi, rx, ry, rz, sin, tau

fig = Figure(__file__)
fig.joint("root")
fig.joint("hips", "root", (0, 34, 0))
fig.joint("chest", "hips", (0, 28, 0))
fig.joint("head", "chest", (0, 24, 18))
fig.joint("jaw", "head", (0, -9.4, 7))


def bend(p):
    """The felt gives a little at the waist. Below that it is a bell, and moves like one."""
    k = max(0.0, min(1.0, (p.y - 34) / 30))
    k = k * k * (3 - 2 * k)
    return [("hips", 1 - k), ("chest", k)]


# ---- the coat: one wedge, high behind

rows = [  # y, x radius, z radius, x shift, z shift, light
    (103, 13, 11, 0, -13, 0.9),
    (99, 25, 19, 0, -11, 1),
    (89, 36, 28, 0, -7, 1.02),
    (74, 42, 34, 0, -3, 1),
    (57, 44, 37, 0, 0, 0.98),
    (42, 46, 39.5, 0, 1, 0.96),
    (27, 52, 44, 0, 1.4, 1),
    (15, 57.5, 48, 0, 1.6, 1.06),
]


def lumps(p, i, t):
    """No two folds alike; the hem dips behind, where she sits on it."""
    k = max(0, (i - 3) / 4)
    w = 1 + k * (0.035 * sin(t * 5 + 0.6) + 0.03 * sin(t * 8 + 2.1))
    return (p.x * w, p.y - (3.4 * k * (0.5 - 0.5 * cos(t)) + 1.8 * k * sin(t * 6 + 1)) * (i >= 6), p.z * w)


coat = fig.part("root", sharp=38, soft=bend)
coat.loft("coat", rows, 16, vs=[(103 - q[0]) / 88 for q in rows], warp=lumps, caps=("coat", None))
under = fig.part("root", sharp=40, soft=bend)
under.loft("lining", [(46, 40, 34, 0, 0.6), (27, 48, 40, 0, 1.4), (17, 53, 43.6, 0, 1.6)], 16, vs=[0, 0.6, 1], warp=lambda p, i, t: lumps(p, i + 5, t), caps=("lining", None))
# The overlap, left over right, held with pegs. It has been let out twice.
edge = fig.part("root", sharp=40, soft=bend)
flap = [(94, 7, 19), (80, 8, 29.4), (62, 6, 37.4), (44, 4, 41.4), (27, 5, 46), (13.5, 7, 51)]
edge.grid([[(x - 6, y, z - 1.6), (x, y, z + 0.8), (x + 4, y, z - 1.2)] for y, x, z in flap], "coat", us=[0.36, 0.42, 0.45], vs=[(103 - q[0]) / 88 for q in flap])
for y, x, z, tilt in ((74, 7, 33.4, 8), (57, 5.6, 39.4, -10), (40, 4.4, 43, 5)):
    q = edge.sub((x, y, z), rz(tilt))
    q.tube("claw", [(-6, 0, 0.6, 1.1), (0, 0, 1.6, 1.9), (6, 0, 0.6, 1.1)], 5, ("claw", "claw"), vs=[0.2, 0.5, 0.8])
    q.tube("leather", [(-9, 0.6, -1.4, 0.7), (0, 0.4, 2.6, 0.7), (-9, -0.8, -1.4, 0.7)], 4)
collar = fig.part("chest", sharp=40)
collar.loft("fur", [(38, 21, 17, 0, 5, 0.8), (30, 26, 23, 0, 4, 1)], 10, vs=[0.2, 0.6])

# Belt, and a bell that has been asked to be quiet.
belt = fig.part("hips", sharp=40)
belt.tube("leather", [(sin(t) * 46.4, 12 - 1.6 * cos(t), 0.6 + cos(t) * 39.8, 1.3, 2.9) for t in (tau * k / 14 for k in range(15))], 4, turns=5)
belt.box("brass", (-9, 10.6, 41), (8, 7.6, 1.6), ry(-13))
fig.joint("bell", "hips", (24, 8, 37.4), ry(32))
bell = fig.part("bell", sharp=40)
bell.tube("leather", [(0, 2, -1, 0.7), (0, -2, 0.6, 0.7)], 4)
bell.loft("brass", [(-1.6, 1.8, 1.8, 0, 1, 1.1), (-2.6, 3.8, 3.8, 0, 1), (-7, 4.6, 4.6, 0, 1), (-9.6, 6.4, 6.4, 0, 1), (-10.4, 6, 6, 0, 1, 0.7)], 9, vs=[0, 0.1, 0.6, 0.9, 1], caps=("brass", "lining"))
bell.loft("wool", [(-9, 4.6, 4.6, 0, 1, 0.9), (-13, 5.4, 5.4, 0, 1), (-16.4, 3, 3, 0, 1)], 7, vs=[0, 0.1, 0.2], caps=(None, "wool"))
bell.tube("leather", [(5.4 * sin(t), -10.6, 1 + 5.4 * cos(t), 0.6) for t in (tau * k / 6 for k in range(7))], 3)

# ---- the bolster: a season's combing, over both shoulders and down the front, tied so it stays where she put it


def hang(p):
    k = max(0.0, min(1.0, (84 - p.y) / 22)) * (p.z > 0)
    return [("chest", 1 - k), ("endL" if p.x > 0 else "endR", k)]


for s in (-1, 1):
    fig.joint("end" + ("L" if s > 0 else "R"), "chest", (s * 26, 20, 26))
way = curve([(-29, 47, 43, 7.6), (-33, 67, 36, 10), (-36, 88, 23, 11), (-31, 104, 2, 11.6), (0, 111, -14, 13), (31, 104, 2, 11.6), (36, 88, 23, 11), (33, 65, 36, 10), (28, 42, 44, 7.6)], 23)
roll = fig.part("root", sharp=52, soft=hang)
tied = (4, 8, 14, 18)
roll.tube("wool", [(x, y, z, w * (0.72 if i in tied else 1.04)) for i, (x, y, z, w) in enumerate(way)], 8, turns=5, normal=(1, 0, 0))
for i in tied:
    x, y, z, w = way[i]
    d = (V(way[i + 1][:3]) - V(way[i - 1][:3])).normalized()
    roll.tube("leather", [(*(V((x, y, z)) - d * 1.4), w * 0.8), (*(V((x, y, z)) + d * 1.4), w * 0.8)], 8, vs=[0.2, 0.8], normal=(1, 0, 0))
for i in (0, -1):
    x, y, z, _ = way[i]
    end = roll.sub((x, y + 2, z), rx(-10))
    for t in (0, 60, 120):
        q = ry(t)
        end.grid([[q @ V((-7.4, 1, 0)), q @ V((7.4, 1, 0))], [q @ V((-9.6, -15, 0)), q @ V((9.6, -15, 0))]], "card_tuft")
# One hank not yet put away, tucked behind.
back = roll.sub((8, 113, -22), rz(-14))
for t in (10, 100):
    q = ry(t)
    back.grid([[q @ V((-10, 9, 0)), q @ V((10, 9, 0))], [q @ V((-10, -7, 0)), q @ V((10, -7, 0))]], "card_puff")

# ---- the head: pushed out of the coat like a drawer, and never quite shut again

H = 1.13
skull = fig.part("head", sharp=60)
rings = [tuple(q * H for q in ring) for ring in [(-16, 15, 14, 13, 0), (-8, 20.6, 18, 16, 0), (3, 22, 17.6, 15.6, -1), (13, 18.6, 14.4, 12.6, -2.6), (22, 13.6, 10.6, 9.4, -4), (30, 9, 7.6, 6.8, -4.6), (35, 6.6, 6, 5.4, -4.4)]]
N = 12
skin = []
for z, w, up, dn, y in rings:
    skin.append([(-w * sin(tau * j / N), y - (up if cos(tau * j / N) < 0 else dn) * cos(tau * j / N), z) for j in range(N + 1)])
skull.grid(skin, "fur", vs=[0, 0.16, 0.34, 0.54, 0.74, 0.9, 1])
skull.face(skin[0][:-1][::-1], "fur")
chin = fig.part("jaw", sharp=50)
chin.grid([[(w, 0, z), (w * 0.8, -d, z), (-w * 0.8, -d, z), (-w, 0, z)] for z, w, d in ((0, 9, 4), (10, 7.6, 4), (18, 5, 3), (22.6, 2.4, 1.4))], "fur", vs=[0.3, 0.5, 0.8, 1], us=[0, 0.1, 0.2, 0.3])
chin.face([(9, 0, 0), (7.6, 0, 10), (5, 0, 18), (2.4, 0, 22.6), (-2.4, 0, 22.6), (-5, 0, 18), (-7.6, 0, 10), (-9, 0, 0)], "mouth")
# Two joints of nose. It is never all in one place.
fig.joint("nose1", "head", (0, -4.9, 38.6))
fig.joint("nose2", "nose1", (0, 0.4, 11))
n1 = fig.part("nose1", sharp=60)
n1.tube("skin", [(0, 0, -2, 6.4, 5.6), (0, 0.4, 5, 5.2, 4.6), (0, 0.6, 12, 4.6, 4.1)], 8, vs=[0, 0.4, 0.75])
n2 = fig.part("nose2", sharp=60)
n2.tube("skin", [(0, 0, -1.4, 4.4, 3.9), (0, 0.6, 5, 4, 3.6), (0, 1.2, 8, 5.2, 4.5), (0, 1.6, 10.6, 5, 4.2)], 8, vs=[0.6, 0.85, 0.95, 1])
n2.sub((0, 1.6, 10.5), rx(-9)).dome("tip", 4.9, 0.42, n=8, k=2)
for s in (-1, 1):
    side = "L" if s > 0 else "R"
    pad = n1.sub((s * 4.4, -0.6, 7), ry(s * 62))
    pad.grid([[(0, 5.5, 0), (15 * s, 7.5, 4)], [(0, -5.5, 0), (15 * s, -7.5, 4)]], "card_whisk")
    spot, look = (s * 15, 4.6, 18.2), ry(s * 50) @ rx(-22)
    socket = fig.part("head", spot, look, sharp=60, ao=0.5)
    socket.dome("bead", 3.6, 0.7, n=7, k=2)
    fig.joint("lid" + side, "head", spot, look @ rz(-s * 10))
    lid = fig.part("lid" + side, sharp=70, ao=0.6)
    lid.grid([[(x * 6.4, y * 4.7 + 0.3, 3.3 - 1.7 * (x * x) - 1.1 * y * y) for x in (-1, -0.5, 0, 0.5, 1)] for y in (1, 0, -1)], "eye", us=[0, 0.25, 0.5, 0.75, 1] if s > 0 else [1, 0.75, 0.5, 0.25, 0])

# ---- arms: short, and then a great deal of hand


def arm(side):
    s = 1 if side == "L" else -1
    f = s < 0
    fig.joint("arm" + side, "chest", (s * 34, 15, 8), rz(s * 52) @ rx(-12))
    fig.joint("fore" + side, "arm" + side, (0, -24, 0), rx(-22))
    fig.joint("hand" + side, "fore" + side, (0, -22, 0))
    up = fig.part("arm" + side, sharp=40, flip=f)
    up.loft("coat", [(9, 9, 10, -6, 0, 0.95), (4, 14, 15, -2, 0, 1.05), (-8, 13.6, 14.4), (-20, 12.6, 13), (-28, 11.4, 12)], 9, vs=[0, 0.05, 0.2, 0.34, 0.42], caps=("coat", None))
    low = fig.part("fore" + side, sharp=40, flip=f)
    low.loft("coat", [(5, 9, 9.6), (-2, 12, 12.4), (-9, 12.4, 12.6), (-13, 13.4, 13.6, 0, 0, 1.06), (-13.4, 10, 10, 0, 0, 0.6)], 9, vs=[0.4, 0.5, 0.6, 0.66, 0.68], caps=("coat", "lining"))
    low.loft("fur", [(-10, 8, 8.6), (-23, 7, 8.4)], 8, vs=[0, 0.6], caps=(None, "fur"))
    low.loft("wool", [(-12.6, 12.6, 12.8, 0, 0, 0.9), (-15, 13.8, 14), (-17.4, 11.6, 11.8, 0, 0, 0.9)], 9, vs=[0, 0.08, 0.16], repeat=3)
    # Broad, square and turned out: a spade with a thumb at each end.
    paw = fig.part("hand" + side, sharp=46, flip=f)
    paw.loft("skin", [(3, 5, 7.6, 1.6, 0, 0.9), (-3, 5.2, 11, 2.4), (-11, 4.6, 13.6, 2.8), (-17, 3.8, 13, 2.6)], 9, flat=0.8, vs=[0.1, 0.3, 0.6, 0.9], caps=("skin", "skin"))
    for z, y, long, tilt in ((-13, -8, 9, -38), (-9.6, -15, 11.6, -14), (-3.4, -17, 13, -4), (3.4, -17, 13, 4), (9.6, -15, 11.6, 14), (13, -8, 9, 38)):
        d = rx(-tilt)
        p0, p1, p2 = (V((2.8, y, z)) + d @ V(q) for q in ((0, 2, 0), (1.4, -long * 0.5, 0), (-1.2, -long, 0)))
        paw.tube("claw", [(*p0, 2.5), (*p1, 2.3), (*p2, 0.7)], 4, (None, "claw"), vs=[1, 0.4, 0])
    # The card. The left one has met something with opinions.
    W, H, X = 23, 14.5, -2.2
    mid = -15.5
    shape = [(-W, H), (-W, -H), (W, -H), (W, H)]
    if side == "L":
        shape = [(-W, H), (-W, -H), (W - 13, -H), (W - 11.6, -H + 4.6), (W - 7.4, -H + 4), (W - 6.6, -H + 8.8), (W - 2, -H + 8.4), (W, -H + 12), (W, H)]
    uv = [((z + W) / (2 * W), (H - y) / (2 * H)) for z, y in shape]
    front = [(X - 2.4, mid + y, z) for z, y in shape]
    rear = [(X, mid + y, z) for z, y in shape]
    paw.face(front, "wire", uv)
    paw.face(rear[::-1], "wood", uv[::-1])
    n = len(shape)
    for i in range(n):
        k = (i + 1) % n
        paw.face([rear[i], rear[k], front[k], front[i]], "wood", [(0, 0), (1, 0), (1, 0.12), (0, 0.12)], 0.9)
    for y in (10, 5, 0, -5, -10):
        w = W - 1.5 if side == "R" or y > -3 else W - (7 if y > -8 else 12.5)
        paw.grid([[(X - 5.4, mid + y - 1.6, -W + 1.5), (X - 5.4, mid + y - 1.6, w)], [(X - 2.4, mid + y, -W + 1.5), (X - 2.4, mid + y, w)]], "card_teeth", us=[0, (w + W) / (2 * W)])
    for y, out in ((-5.6, 8.4), (-13, 7.9)):
        paw.tube("leather", [(X, y, -16.6, 0.5, 2.3), (4.4, y, -14, 0.5, 2.3), (out, y, -6, 0.5, 2.3), (out, y, 6, 0.5, 2.3), (4.4, y, 14, 0.5, 2.3), (X, y, 16.6, 0.5, 2.3)], 4, normal=(0, 1, 0), turns=2)
    paw.box("brass", (8.6, -5.6, 4), (1.2, 5.4, 4.4))


arm("L")
arm("R")
# What she is combing. Code lays it on a card, and holds it up to her nose.
fig.joint("hank", "root", (40, 60, 60))
hank = fig.part("hank", sharp=60)
hank.tube("wool", [(-15, 0, 0, 1.6), (-8, 1, 0.6, 4.4, 3), (0, 1.4, 0, 5.2, 3.4), (8, 1, -0.6, 4.4, 3), (15, 0, 0, 1.6)], 6, turns=1)
for s in (-1, 1):
    hank.grid([[(s * 11, 0.4, -5), (s * 11, 0.4, 5)], [(s * 25, -2, -7), (s * 25, -2, 7)]], "card_tuft")

# ---- legs, and feet in embroidery hoops


def step(side):
    def soft(p):
        k = max(0.0, min(1.0, (32 - p.y) / 22))
        return [("hips", 1 - k), ("foot" + side, k)]

    return soft


for s in (-1, 1):
    side = "L" if s > 0 else "R"
    fig.joint("foot" + side, "root", (s * 23, 5, 5), ry(s * 12))
    leg = fig.part("root", sharp=50, soft=step(side))
    leg.tube("sock", [(s * 17, 36, 0, 10), (s * 23, 22, 0, 9), (s * 24, 11, 2, 7.4), (s * 23, 5, 4, 7.6)], 7, turns=1)
    foot = fig.part("foot" + side, sharp=40)
    foot.loft("leather", [(5, 7, 8, 0, 0), (1, 8.4, 11, 0, 3), (-2, 8.8, 12, 0, 3.4)], 8, vs=[0, 0.5, 1], caps=("leather", None))
    for w, h, d in ((19.4, 2.8, 1.5), (17, 2.4, 1.1)):
        foot.tube("hoop", [(sin(t) * w, -2.6, 2 + cos(t) * w, d, h * 0.72) for t in (tau * k / 14 for k in range(15))], 4, turns=3, normal=(0, 1, 0))
    foot.grid([[(x * 17, -2.7, 2 + z * 17) for x in (-1, 1)] for z in (-1, 1)], "card_web")
    # The screw that tightens the hoop. It is also how you tell left from right.
    foot.box("brass", (s * 4, -2.4, 22.6), (5, 3, 3.4), ry(s * 12))
    foot.tube("brass", [(s * 1, -2.4, 23, 0.8), (s * 10, -2.4, 21.4, 0.8)], 4, ("brass", "brass"))
    for q in (-1, 1):
        foot.tube("leather", [(q * 13, -1.6, 8, 0.7, 1.2), (q * 8, 3.4, 7, 0.7, 1.2), (0, 4.6, 7, 0.7, 1.2)], 4, normal=(0, 1, 0))
fig.joint("mouth", "head", (0, -8, 28))
fig.finish(reach=32, floor=24)
