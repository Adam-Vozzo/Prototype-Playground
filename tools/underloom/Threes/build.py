"""The Ha'penny Three: three Nibs, one coat, one tray, no agreement. Run after paint.py."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "folk"))
from model import Figure, V, cos, lerp, pi, rx, ry, rz, sin, tau

fig = Figure(__file__)
K = 1.15  # They are large for Nibs, or say so.
fig.joint("root")
fig.joint("low", "root", (0, 12, 0))
fig.joint("mid", "low", (0, 34, 0))
fig.joint("top", "mid", (0, 36, 0))
MARKS = (("low", 24), ("mid", 62), ("top", 92))


def lean(p):
    """The coat hangs on all three of them at once, so it bends between their opinions."""
    if p.y <= MARKS[0][1]:
        return [("low", 1)]
    for (a, ya), (b, yb) in zip(MARKS, MARKS[1:]):
        if p.y < yb:
            k = (p.y - ya) / (yb - ya)
            k = k * k * (3 - 2 * k)
            return [(a, 1 - k), (b, k)]
    return [("top", 1)]


# ---- the coat: closed all the way down, except where one button has gone and the middle one looks out

hems = [  # y, x radius, z radius, z shift, half the gap at the front (radians), light
    (101, 13.5, 12, 0, 0, 0.8),
    (97, 16, 14, 0, 0, 1.05),
    (91, 21.5, 17, 0, 0, 1.08),
    (82, 23.5, 19.5, 1, 0, 1.02),
    (75, 23, 20, 2, 0.03, 0.96),
    (71, 23.6, 21, 2.4, 0.36, 1),
    (65, 25, 22, 2.6, 0.52, 1.02),
    (59, 25, 22, 2.6, 0.42, 1.02),
    (54, 24, 21, 2, 0.03, 0.94),
    (44, 23, 20, 1, 0, 0.96),
    (32, 26, 23, 1, 0, 1.05),
    (20, 29, 25.5, 0, 0, 1.04),
    (12.5, 31, 27.5, -1, 0, 1),
]


def at(row, t, out=0.0, wave=0.0):
    y, a, b, z = row[:4]
    k = 1 + wave * sin(t * 5 + 1.3) * max(0, (44 - y) / 32)
    return ((a + out) * k * sin(t), y - wave * 14 * max(0, (30 - y) / 18) * (0.5 + 0.5 * sin(t * 3)), z + (b + out) * k * cos(t))


N = 16
coat = fig.part("root", sharp=42, soft=lean)
grid = [[at(h, h[4] + (tau - 2 * h[4]) * j / N, 0, 0.05) for j in range(N + 1)] for h in hems]
vs = [(hems[0][0] - h[0]) / 88.5 for h in hems]
for half in (0, 1):
    a, b = half * N // 2, (half + 1) * N // 2 + 1
    coat.grid([row[a:b] for row in grid], "coat", vs=vs, light=[h[5] for h in hems])
back = fig.part("root", sharp=42, soft=lean)
back.grid([[at(h, t, -1.6, 0.05) for t in (tau * (1 - j / 12) for j in range(13))] for h in hems[-4:]], "lining", vs=[0, 0.3, 0.7, 1])
# The dark behind the middle one. It has asked for a lamp.
back.grid([[(20 * x, y, z) for x, z in ((-1, 9), (-0.5, 4), (0.5, 4), (1, 9))] for y in (82, 48)], "lining", light=[0.5, 0.5])
back.grid([[(20 * x, 53, 5) for x in (-1, 1)], [(9 * x, 54, 21) for x in (-1, 1)]], "lining", light=[0.4, 0.7])
edge = fig.part("root", sharp=40, soft=lean)
# The buttoned edge, laid over the seam above and below the hole, and pulled aside round it.
for lo, hi in ((0, 5), (8, 13)):
    rows = [[at(h, x / h[2], out) for x, out in ((-4.6, 0.3), (-1.2, 1.3), (4.6, 0.5))] for h in hems[lo:hi]]
    edge.grid(rows, "placket", vs=[(101 - h[0]) / 88.5 for h in hems[lo:hi]])
for s in (-1, 1):
    edge.tube("placket", [(*at(h, s * max(0.05, h[4]), 0.4), r) for h, r in zip(hems[4:9], (1, 1.5, 1.7, 1.6, 1))], 5, vs=[0.3, 0.4, 0.5, 0.6, 0.7], light=1.1)
for y, tile, r, tilt in ((90, "button1", 3, 5), (78.5, "button2", 3.4, -14), (50, "button3", 3.2, 24), (37, "button1", 3.4, -4), (24, "button2", 3, 11)):
    i = next(k for k in range(len(hems) - 1) if hems[k + 1][0] <= y)
    k = (hems[i][0] - y) / (hems[i][0] - hems[i + 1][0])
    z = lerp(hems[i][3] + hems[i][2], hems[i + 1][3] + hems[i + 1][2], k)
    slope = (hems[i + 1][3] + hems[i + 1][2] - hems[i][3] - hems[i][2]) / (hems[i][0] - hems[i + 1][0])
    edge.disc(tile, (0, y, z + 2.2), r, rx(-slope * 45) @ rz(tilt), n=9, thick=0.9)
# The button that gave up, on the last of its thread.
edge.tube("thread", [(9.4, 58, 22.6, 0.35), (9.6, 52, 24.4, 0.35)], 3)
edge.disc("button3", (9.6, 49.6, 24.8), 2.9, ry(20) @ rz(30), n=9, thick=0.8)
for s in (-1, 1):
    # Pockets with flaps, both holding.
    y, t = 34, s * 0.95
    c, n = V(at(hems[10], t, 0.8)), ry(t * 360 / tau) @ rx(-6)
    edge.box("placket", c + V((0, 0, 0)), (14, 4.6, 1.4), n @ rz(s * 3))
collar = fig.part("top", sharp=40)
o = fig.joints["top"].pos
for s in (-1, 1):
    rows = []
    for k in range(6):
        t = s * lerp(0.16, pi, k / 5)
        rise = (-3.4, -1.4, 0, 0.8, 1.4, 1.6)[k]
        inner = V(at((100.5 + rise, 12.6, 11.4, 0), t))
        fold = V(at((103 + rise, 14.4, 13.2, 0), t))
        drop = (12, 9.6, 6.6, 5, 5, 5)[k]
        fall = V(at((103 - drop, 17.4 + drop * 0.3, 15.4 + drop * 0.22, 0.4), t * (1.12 if k == 0 else 1)))
        rows.append([inner - o, fold - o, fall - o])
    rows = list(zip(*rows))
    collar.grid([row[::s] for row in rows], "velvet", vs=[0, 0.3, 1])


# ---- Nibs. The same animal the fauna sheets show, cut down to what sticks out.


def sack(part, tile_front, lights=(0.8, 0.9, 1, 1, 0.95, 0.7), lo=0):
    rows = [(8.4, 6.2, 5.8), (4.6, 8.6, 8.1), (1.2, 9.5, 9), (-2.2, 9.1, 8.6), (-5.2, 6.4, 6), (-6.4, 2.6, 2.4)]
    vs = [0, 0.18, 0.46, 0.74, 0.95, 1]
    turned = [(y * K, a * K, b * K, 0, 0.7 * K if y < 0 else 0, lights[i]) for i, (y, a, b) in enumerate(rows)]
    part.loft(tile_front, turned, 7, vs=vs, start=0.25, arc=0.5)
    if not lo:
        part.loft("hide", turned, 6, vs=vs, start=0.75, arc=0.5)


def thimble(part, start=0.0, arc=1.0, n=14):
    rows = [(15.4, 3.6), (14.2, 6.6), (11, 8.1), (4, 9.9), (0.6, 10.9), (-0.9, 12), (-1.9, 11.8), (-2, 10.9)]
    vs = [0.04, 0.12, 0.28, 0.68, 0.88, 0.93, 0.98, 1]
    part.loft("thimble", [(y * K, r * K, r * K) for y, r in rows], n, vs=vs, start=start, arc=arc, caps=("inside" if arc == 1 else None, None))
    part.loft("inside", [(y * K, r * K, r * K) for y, r in ((6, 8.8), (-2, 10.9))], max(5, n - 4), start=start + arc, arc=-arc)


def eyes(tag, joint, lids):
    for side, s in (("L", 1), ("R", -1)):
        spot, look = V((s * 4.9, 1.7, 7)) * K, ry(s * 24)
        fig.part(joint, spot, look, sharp=60, ao=0.35).dome("eye", 3.2 * K, 0.72, n=9, k=3)
        name = f"lid{tag}{side}"
        fig.joint(name, joint, spot, look @ rz(-s * 13))
        rows = []
        for k, (y, z) in enumerate(((1.75, 2.6), (2.7, 2.2), (3.4, 0.9), (3.7, -0.6))):
            r = (3.3, 2.8, 2.1, 1.6)[k]
            rows.append([V((r * sin(tau * (i / 6 - 0.5) / 2.1), y - 0.25 * abs(i - 3), z * cos(tau * (i / 6 - 0.5) / 2.6))) * K for i in range(7)])
        fig.part(name, sharp=60).grid(rows[::-1], "lid", vs=[0, 0.3, 0.6, 1])


def paw(tag, joint, spot, s, one=4.6, two=4.6):
    f = s < 0
    fig.joint("arm" + tag, joint, spot, rx(-52) @ rz(s * 20))
    fig.joint("fore" + tag, "arm" + tag, (0, -one * K, 0), rx(-50))
    fig.joint("hand" + tag, "fore" + tag, (0, -two * K, 0))
    up = fig.part("arm" + tag, sharp=50, flip=f)
    up.tube("limb", [(0, 0.8, 0, 1.5), (0, -one * K, 0, 1.1)], 5, vs=[0, 0.6])
    low = fig.part("fore" + tag, sharp=50, flip=f)
    low.tube("joint", [(0, 0.8, 0, 1.25), (0, -0.8, 0, 1.25)], 5, ("joint", "joint"), vs=[0, 0.4])
    low.tube("limb", [(0, -0.5, 0, 0.95), (0, -two * K, 0, 1.3)], 5, vs=[0.4, 1], caps=(None, "limb"))
    hand = fig.part("hand" + tag, sharp=50, flip=f)
    for a in (-28, 0, 28):
        q = rz(a)
        hand.tube("claw", [(*(q @ V((0, 0.6, 0))), 0.75), (*(q @ V((0, -2.9, 0.7))), 0.25)], 4)


fig.joint("head", "top", (0, 28.5, 2))
sack(fig.part("head", sharp=55), "face")
eyes("", "head", True)
fig.joint("thimble", "head", V((0, 6.2, -0.8)) * K, rx(-13))
thimble(fig.part("thimble", sharp=40))
for side, s in (("L", 1), ("R", -1)):
    fig.joint("ear" + side, "thimble", V((s * 10.6, -0.4, -0.8)) * K, rz(s * 38) @ rx(8))
    fig.joint("tip" + side, "ear" + side, (0, -6 * K, 0), rz(-s * 22))
    leaf = [(0.6, 1.6, 0), (-3, 2.9, 0.3), (-6, 3.3, 0.4)], [(0, 3.3, 0.4), (-4, 3, 0.2), (-7.4, 2.2, 0)]
    for joint, rows, v0, v1 in (("ear" + side, leaf[0], 0, 0.45), ("tip" + side, leaf[1], 0.45, 1)):
        flap = fig.part(joint, turn=ry(s * 62), sharp=50)
        for tile, z, order in (("earin", 0.35, 1), ("ear", -0.35, -1)):
            g = [[V((x * w, y, z + dz * (1 - abs(x)) * order)) * K for x in (-1, 0, 1)][::order] for y, w, dz in rows]
            flap.grid(g, tile, vs=[lerp(v0, v1, k / 2) for k in range(3)])
paw("L", "head", V((7, -2, 5)) * K, 1, 6.4, 5.4)
paw("R", "head", V((-7, -2, 5)) * K, -1, 6.4, 5.4)
# A moustache, off a brush. A bowler, off a peg.
fig.joint("tache", "head", V((0, -2.9, 10.2)) * K)
hair = fig.part("tache", sharp=60)
hair.grid([[(x, y - abs(x) * 0.1, 1.4 - x * x * 0.05) for x in (-7.6, -3.8, 0, 3.8, 7.6)] for y in (2.8, -2.8)], "card_hair")
fig.joint("bowler", "thimble", V((1.4, 14.6, 0.6)) * K, rz(-9) @ rx(-5))
hat = fig.part("bowler", sharp=48)
hat.loft("felt", [(10, 3, 3.4, 0, 0, 1.1), (8.6, 7, 7.6, 0, 0, 1.08), (4.4, 8.8, 9.4), (3, 8.9, 9.5)], 10, vs=[0, 0.2, 0.5, 0.6], caps=("felt", None))
hat.loft("band", [(3.2, 9.2, 9.8), (0.6, 9.3, 9.9)], 10, repeat=2)
hat.loft("felt", [(0.6, 9, 9.6), (0, 12.6, 13.4), (1.6, 13.9, 14.6, 0, 0, 1.15), (0.6, 13.4, 14, 0, 0, 0.8), (-0.8, 8.4, 9, 0, 0, 0.6)], 12, vs=[0.6, 0.8, 0.9, 0.95, 1], caps=(None, "lining"))

fig.joint("peek", "mid", (0, 18.4, 12.6))
sack(fig.part("peek", sharp=55), "face", (0.5, 0.7, 0.95, 1, 0.9, 0.7), lo=1)
eyes("M", "peek", True)
under = fig.part("peek", V((0, 6.2, -0.8)) * K, rx(-4), sharp=40)
under.loft("thimble", [(r[0] * K, r[1] * K, r[1] * K, 0, 0, r[2]) for r in ((4, 9.9, 0.5), (0.6, 10.9, 0.7), (-0.9, 11.6, 0.9), (-1.9, 11.4, 0.9), (-2, 10.4, 0.7))], 6, vs=[0.68, 0.88, 0.93, 0.98, 1], start=0.3, arc=0.4)
paw("M", "mid", (-8.5, 14.5, 19), -1, 5.2, 6)

for side, s in (("L", 1), ("R", -1)):
    # The bottom one is mostly feet.
    B = 1.32
    fig.joint("foot" + side, "root", (s * 10, 2.7, 6), ry(s * 9))
    foot = fig.part("foot" + side, sharp=50)
    foot.tube("limb", [(0, 15, -2, 3), (0, 7, 0, 1.9), (0, 1, 0, 1.7)], 6)
    foot.tube("joint", [(0, 9, -0.5, 1.7), (0, 7.2, 0, 2.6), (0, 5.4, 0, 1.7)], 6, vs=[0, 0.5, 1])
    foot.tube("joint", [(0, 1.6, 0, 1.9), (0, -0.4, 0, 2.2)], 6, ("joint", None), vs=[0, 0.4])
    level = -2.05
    ring = lambda z, w, h: [V((x * w, level + y * h, z)) * B for x, y in ((-1, 0), (-1.02, 0.5), (-0.5, 1), (0.5, 1), (1.02, 0.5), (1, 0))]
    steps = [ring(*q) for q in ((-4.2, 1.5, 1.3), (-2.6, 2.3, 1.9), (0.6, 2.2, 2.1), (4.2, 3, 1.9), (6, 3.5, 1.7))]
    foot.grid([row for row in steps], "foot", vs=[0, 0.1, 0.32, 0.55, 0.68])
    foot.face(steps[0][::-1], "foot", [(0.2 + 0.1 * i, 0.05) for i in range(6)])
    fig.joint("toe" + side, "foot" + side, V((0, -1.2, 5.8)) * B)
    toe = fig.part("toe" + side, V((0, 1.2, -5.8)) * B, sharp=50)
    for k, (x, w, z) in enumerate(((-2.35, 1.35, 9.6), (0, 1.5, 11.2), (2.35, 1.35, 9.6))):
        a = [V(p) * B for p in ((x - w, level, 5.8), (x - w, level + 1, 5.8), (x, level + 1.75, 5.8), (x + w, level + 1, 5.8), (x + w, level, 5.8))]
        b = [V(p) * B for p in ((x - w * 0.9, level, z - 1.2), (x - w * 0.9, level + 0.9, z - 1.4), (x, level + 1.5, z - 1.3), (x + w * 0.9, level + 0.9, z - 1.4), (x + w * 0.9, level, z - 1.2))]
        c = [V((x, level + 0.45, z)) * B] * 5
        toe.grid([a, b, c], "foot", us=[k / 3 + 0.02, k / 3 + 0.08, k / 3 + 0.16, k / 3 + 0.25, k / 3 + 0.31], vs=[0.66, 0.92, 1])
fig.joint("tail1", "low", (4, 8, -23), rx(66))
fig.part("tail1", sharp=50).tube("thread", [(0, 4, 0, 0.9), (0, -6, 0, 0.8)], 5)
fig.joint("tail2", "tail1", (0, -6, 0), rx(-34))
knot = fig.part("tail2", sharp=50)
knot.tube("joint", [(0, 1.1, 0, 0.8), (0, 0, 0, 1.7), (0, -1.1, 0, 1)], 5)
for t in (0, 60, 120):
    q = ry(t)
    knot.grid([[q @ V((-0.9, -0.4, 0)), q @ V((0.9, -0.4, 0))], [q @ V((-2.6, -8, 0)), q @ V((2.6, -8, 0))]], "tassel")

# ---- arms, of a sort

for side, s in (("L", 1), ("R", -1)):
    fig.joint("sleeve" + side, "top", (s * 19, 9, 0), rz(s * 13) @ rx(-10))
    fig.joint("cuff" + side, "sleeve" + side, (0, -19, 0), rx(-52))
    up = fig.part("sleeve" + side, sharp=45)
    up.loft("coat", [(5, 5, 7, -s * 5, 0, 0.95), (2.6, 8, 9, -s * 1.6, 0, 1.08), (-6, 8.2, 8.8), (-19, 6.6, 7.2)], 9, vs=[0, 0.04, 0.18, 0.4], caps=("coat", None))
    low = fig.part("cuff" + side, sharp=45)
    low.loft("coat", [(4, 5.6, 6), (0, 7, 7.4), (-9, 6.8, 7), (-15, 7.2, 7.4)], 9, vs=[0.4, 0.46, 0.6, 0.72], caps=("coat", None))
    low.loft("velvet", [(-12.5, 7.5, 7.7, 0, 0, 1.05), (-17, 7.9, 8.1), (-17.2, 6, 6.2, 0, 0, 0.6)], 9, vs=[0, 0.85, 1], caps=(None, "lining"))
    low.disc("button1", (s * 7.9, -14.6, 1.6), 1.4, ry(s * 90), n=6)


def mitt(part):
    part.loft("glove", [(2.4, 3.2, 2.8, 0, 0, 0.9), (0, 3.8, 3, 0, 0, 1.05), (-5, 4.6, 2.8), (-6.6, 4.4, 2.4)], 7, vs=[0.7, 0.75, 0.95, 1], caps=("glove", None))
    for x, y, r in ((-3.1, -12.4, -8), (-1, -14, -2), (1.2, -13.8, 3), (3.2, -12, 9)):
        part.tube("glove", [(x, -5.6, 0, 1.25, 1.7), (x * 1.16, (y - 6) / 2, 0.4, 1.3, 1.6), (x * 1.24, y, 1.4, 0.8, 1)], 5, (None, "glove"), vs=[0.7, 0.35, 0])
    part.tube("glove", [(3.6, -1.6, 0.4, 1.5), (6.8, -5, 1.6, 1.4), (7.4, -8.4, 2.2, 0.8)], 5, (None, "glove"), vs=[0.7, 0.35, 0])


fig.joint("gloveL", "cuffL", (0, -27, 0))
wave = fig.part("gloveL", sharp=45)
wave.tube("wood", [(0, 26, 0, 1), (0, 0, 0, 1)], 5, turns=1)
wave.tube("thread", [(0, 3, 0, 1.9), (0, 0.6, 0, 1.9)], 6, ("thread", "thread"))
mitt(wave)
fig.joint("gloveR", "cuffR", (0, -18, 0))
still = fig.part("gloveR", sharp=45)
mitt(still.sub((0, -2, 0)))
for t in (20, 100, 160):
    q = ry(t)
    still.grid([[q @ V((x, 4, 0)) for x in (-5, 5)], [q @ V((x * 1.2, -6.4, 0)) for x in (-5, 5)]], "stuffing")

# ---- the shop

fig.joint("tray", "mid", (0, -2.5, 35))
shop = fig.part("tray", sharp=30)
W, D, H = 27, 12.5, 4.4
shop.face([(-W, 0.8, -D), (-W, 0.8, D), (W, 0.8, D), (W, 0.8, -D)], "tray")
shop.face([(-W, -0.6, -D), (W, -0.6, -D), (W, -0.6, D), (-W, -0.6, D)], "wood")
for z in (-D, D):
    shop.box("wood", (0, 1.7, z), (W * 2 + 1.6, H + 0.4, 1.4))
for x in (-W, W):
    shop.box("wood", (x, 1.7, 0), (1.4, H, D * 2 + 0.6), side="wood")
for i, (x, tilt, tile) in enumerate(((-21, 8, "card_price"), (-3, -6, "card_price"), (17, 5, "card_price"))):
    tag = shop.sub((x, 0.6, D + 1.1), rz(tilt - 90) @ ry(0))
    tag.grid([[(0, 3, 0), (9, 3, 0.4)], [(0, -3, 0), (9, -3, 0.4)]], tile)


def spool(part, x, z, u, h=6.4, r=2.4, turn=0):
    q = part.sub((x, 0.8, z), ry(turn))
    q.loft("wood", [(h, 1.6, 1.6), (h - 0.2, r + 0.7, r + 0.7), (h - 1.1, r + 0.7, r + 0.7)], 7, vs=[0, 0.5, 0.9], caps=("wood", "wood"))
    for k in range(7):
        a, b = tau * k / 7, tau * (k + 1) / 7
        q.face([(r * sin(t) * 1.1, y, r * cos(t) * 1.1) for t, y in ((a, h - 1), (a, 1), (b, 1), (b, h - 1))], "yarn", [(u, 0), (u, 1), (u + 0.3, 1), (u + 0.3, 0)])
    q.loft("wood", [(1.1, r + 0.7, r + 0.7), (0, r + 0.7, r + 0.7)], 7, caps=("wood", None))


spool(shop, 22, -7, 0.01, 7.4, 2.8, 20)
spool(shop, 15, -8, 0.35, 5.6, 2.4)
spool(shop, 21.6, 1, 0.68, 6, 2.6, 50)
cushion = shop.sub((8, 0.4, 3.4), rx(-90))
cushion.dome("velvet", 5, 0.86, n=8, k=2)
for x, z, lx, lz in ((-1.4, 1, -0.8, 0.6), (1.6, 0.4, 0.9, 0.3), (0.2, -1.8, 0.1, -0.9), (0.8, 2, 0.5, 1.2)):
    shop.tube("steel", [(8 + x, 4, 3.4 + z, 0.22), (8 + x + lx, 8.6, 3.4 + z + lz, 0.22)], 3)
    shop.sub((8 + x + lx, 8.6, 3.4 + z + lz), rx(-90)).dome("yarn", 0.8, 1, n=5, k=2)
for s in (-1, 1):
    shop.tube("steel", [(-10 + s * 3, 1.5, 7, 0.6), (-10, 1.7, 0, 0.8), (-10 - s * 2, 1.4, -8, 0.3)], 4)
    shop.tube("steel", [(-10 + s * 3 + 1.7 * sin(t), 1.5, 8.8 + 1.9 * cos(t), 0.5) for t in (tau * k / 6 for k in range(7))], 4)
# The strap goes round the top one's neck, which is why it complains.
for s in (-1, 1):
    fig.part("root", sharp=40, soft=lean).tube("strap", [(s * 24, 46, 25, 1.1, 0.4), (s * 21, 62, 24, 1.1, 0.4), (s * 16.6, 82, 19.4, 1.1, 0.4), (s * 14.4, 96, 11, 1.1, 0.4), (s * 11, 104, 0, 1.1, 0.4)], 4, turns=2)
# What the fourth wears on top of the thimble. Kept out of sight until there is a fourth.
fig.joint("crown", "root", (0, 0, 0))
crown = fig.part("crown", (0, 3.4, 2), rx(-16), sharp=40, ao=0)
crown.disc("button2", (0, 0, 0.6), 5.2, n=10, thick=1.2, edge="steel")
crown.disc("button2", (0, 0, -0.6), 5.2, ry(180), n=10, thick=0)
fig.joint("mouth", "head", V((0, -4.6, 11)) * K)
fig.finish(reach=16, floor=20, dark=0.36)
