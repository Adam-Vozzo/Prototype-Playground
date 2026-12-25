"""Mr Snell: a pair of embroidery scissors, shut, that is a gentleman. Run after paint.py.

Everything that comes off has bones of its own, so that code can take it off by scaling them away:
  coat     coat coatH coatL coatR coatSL coatSR slvL slvR cufL cufR
  gloves   glovL glovR and a pair for each finger (gfL0 ggL0 ... gfR3 ggR3); `limp` is a pair in the other hand
  hat      hat hatTop
  tape     tape tapeL tapeR; `tapeM` is a yard of it held out straight
  blades   billT billB, on the screw; the legs are two more, with the pivot at the hips
  things   umb umbTop cup saucer pot stream cloth folded stoolA stoolB seat
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "folk"))
from model import Figure, V, cos, lerp, pi, rx, ry, rz, sin, tau

fig = Figure(__file__)
J = fig.joints
fig.joint("root")
fig.joint("hips", "root", (0, 136, -2))
fig.joint("chest", "hips", (0, 24, 1))
fig.joint("neck", "chest", (0, 62, -1))
fig.joint("neck2", "neck", (0, 16, 3))
fig.joint("head", "neck2", (0, 16, 6))


def step(x, a, b):
    k = max(0.0, min(1.0, (x - a) / (b - a)))
    return k * k * (3 - 2 * k)


def spine(p):
    k = step(p.y, 146, 172)
    n = step(p.y, 216, 226)
    return [("hips", 1 - k), ("chest", k * (1 - n)), ("neck", n)]


# ---- what he is under the coat

body = fig.part("root", sharp=60, soft=spine)
trunk = [(222, 6, 5.8, 0, -2.6), (217.5, 9.4, 6.8, 0, -2.2), (212, 13.4, 8, 0, -1.4), (203, 14.6, 9.2, 0, -0.4), (186, 14, 9.8, 0, 0.6), (166, 11.8, 9, 0, 0.2), (150, 10.6, 8.4, 0, -0.6), (138, 11.4, 9, 0, -1.6), (130, 11, 8.6, 0, -1.8, 0.9)]
body.loft("vest", trunk, 12, vs=[0, 0.05, 0.12, 0.24, 0.45, 0.68, 0.84, 0.95, 1], caps=(None, "breech"))


def bent(p):
    a, b = step(p.y, 224, 240), step(p.y, 246, 256)
    return [("neck", 1 - a), ("neck2", a * (1 - b)), ("head", b)]


throat = fig.part("root", sharp=80, soft=bent)
throat.loft("neck", [(262, 4.6, 5.2, 0, 1), (252, 4.4, 4.8, 0, 3.6), (242, 4.6, 5, 0, 2.6), (232, 5.4, 5.6, 0, -0.4), (224, 6, 6, 0, -2.4), (216, 6.4, 6, 0, -2.6)], 9, vs=[0, 0.15, 0.4, 0.65, 0.9, 1])
ruff = fig.part("root", sharp=60, soft=lambda p: [("neck", 1)])
ruff.loft("card_hackle", [(232.4, 5.4, 5.6, 0, -0.6), (229, 8.2, 8.6, 0, -0.8), (222.6, 9, 10.4, 0, -1)], 10)

# ---- the head, which is mostly the hinge

skull = fig.part("head", sharp=60)
skull.loft("feather", [(13, 3.4, 4.4, 0, -1.8), (10.6, 6.8, 8.4, 0, -1.4), (5, 8.2, 10.4, 0, -0.8), (-1.6, 7.6, 9.4, 0, -1), (-7, 5.8, 6.8, 0, -2.4), (-10.6, 4.2, 4.6, 0, -3.6)], 12, vs=[0, 0.14, 0.4, 0.66, 0.9, 1], caps=("neck", None))
for y, z, long in ((3, -9.4, 9), (-1.6, -9.2, 8), (-5.6, -8, 7)):
    # The back of the head has not been told how tidy the rest is.
    skull.grid([[(-3.4, y, z + 0.6), (0, y + 0.8, z), (3.4, y, z + 0.6)], [(-2.2, y - long, z - 2.6), (0, y - long + 0.6, z - 3.6), (2.2, y - long, z - 2.6)]][::1], "card_hackle", us=[0.3, 0.2, 0.1])
fig.joint("mouth", "head", (0, -2, 16))


def half_blade(part, tile, zs, heights, widths, drop, up):
    """Half of a blade, thick along the back and thin along the edge. up 1 for the top one."""
    rows = []
    for k, (wide, high) in enumerate(((0, 1), (0.62, 0.94), (1, 0.5), (0.12, 0))):
        rows.append([(max(0, w * wide), d + up * h * high, z) for z, h, w, d in zip(zs, heights, widths, drop)])
    us = [(z - zs[0]) / (zs[-1] - zs[0]) for z in zs]
    # Seen from outside the tip is on the left, so the tile is laid tip first.
    order = [row[::-1] for row in rows] if up > 0 else [row[::-1] for row in rows][::-1]
    vs = [0, 0.16, 0.5, 1]
    part.grid(order, tile, us=us[::-1], vs=vs if up > 0 else vs[::-1])


for name, tile, up in (("billT", "billT", 1), ("billB", "billB", -1)):
    fig.joint(name, "head", (0, 0.4, 2), rx(4))
    zs = [-5, 3, 11, 24, 42, 58, 70]
    if up > 0:
        high, wide, drop = [3, 6.4, 6.4, 5, 3.7, 2.2, 0.2], [8.2, 8.2, 5.2, 3.2, 2.2, 1.3, 0.2], [0, 0, 0, -0.3, -1, -2.3, -3.6]
    else:
        high, wide, drop = [2, 4.6, 4.8, 3.8, 2.8, 1.8, 0.2], [7.8, 7.8, 4.8, 2.8, 1.9, 1.1, 0.2], [0, 0, 0, -0.2, -0.7, -1.9, -3.3]
    for mirror in (False, True):
        half_blade(fig.part(name, sharp=24, flip=mirror, ao=0.7), tile, zs, high, wide, drop, up)
for s in (-1, 1):
    side = "L" if s > 0 else "R"
    fig.part("head", (s * 8.3, 0.4, 2), ry(s * 90), sharp=40).disc("screw", (0, 0, 0.5), 3.5, n=10, thick=1.4, edge="gilt")
    spot, look = V((s * 6.2, 7.4, 4.4)), ry(s * 52) @ rx(2)
    fig.joint("eye" + side, "head", spot, look)
    fig.part("eye" + side, sharp=80, ao=0.4).dome("eye", 3, 0.9, n=8, k=2)
    fig.joint("lid" + side, "head", spot, look @ rz(-s * 10))
    rows = [[(-3.6 * cos(pi * j / 5) * (0.35 + 0.65 * abs(cos(t))), 3.6 * sin(t), 3.3 * sin(pi * j / 5) * cos(t) + 0.1) for j in range(6)] for t in (2.4, pi / 2, pi / 4, 0.12)]
    fig.part("lid" + side, sharp=80, ao=0.5).grid(rows, "lid", vs=[0, 0.3, 0.65, 1])

# The hat has a bone in the middle, being soft.
fig.layer = 1
fig.joint("hat", "head", (0, 11.6, -2.4), rx(-9) @ rz(3))
fig.joint("hatTop", "hat", (0, 17, 0))


def flop(p):
    k = step((p - J["hat"].pos).y, 5, 26)
    return [("hat", 1 - k), ("hatTop", k)]


def dent(p, i, t):
    """Every lintel in the building, left front."""
    k = max(0, cos(t - 0.5)) ** 3
    slump = (0, 0.6, 1, 1, 1, 0.2, 0)[i]
    return (p.x * (1 + 0.05 * slump * sin(t * 2 + i)), p.y - (4 * k if i < 3 else 0) + 1.3 * slump * sin(t * 2 + i * 1.3), p.z - (3 * k if i in (1, 2, 3) else 0))


top = fig.part("root", sharp=60, soft=flop)
place = top.sub(J["hat"].pos, J["hat"].turn)
crown = [(30.6, 2.6, 3, 2.2, -4.4), (32, 6.6, 7, 2, -4), (29, 9.2, 9.6, 1.6, -3.4), (21, 10, 10.6, 0.9, -1.8), (15.6, 8.8, 9.6, 0.2, -0.4), (9, 9, 10.2), (2, 9.4, 11)]
place.loft("hat", crown, 12, vs=[0, 0.08, 0.2, 0.42, 0.58, 0.8, 1], warp=dent, caps=("hat", None))



place.loft("brim", [(2, 9.4, 11), (0, 15.4, 17.6)], 12, warp=lambda p, i, t: (p.x, p.y + ((3.4 * abs(sin(t)) ** 3 - 1.4 * max(0, cos(t)) ** 4) if i == 1 else 0), p.z))
place.loft("brim", [(-0.7, 15.4, 17.6, 0, 0, 0.7), (1.2, 8.6, 10, 0, 0, 0.5)], 12, warp=lambda p, i, t: (p.x, p.y + ((3.4 * abs(sin(t)) ** 3 - 1.4 * max(0, cos(t)) ** 4) if i == 0 else 0), p.z))
place.face([(8.6 * sin(tau * k / 8), 1.6, 10 * cos(tau * k / 8)) for k in range(8)][::-1], "lining", light=0.5)

fig.layer = 0
# ---- arms: folded in front, elbows out. From any distance, two finger loops.

for side, s in (("L", 1), ("R", -1)):
    fig.layer = 0
    f = s < 0
    at = V((s * 14.6, 212, -2))
    fist = V((s * 9 - 3, 158, 18.4)) if s > 0 else V((s * 9 + 3, 155, 16.4))
    way = (fist - at).normalized()
    out = V((s, 0.1, -0.25))
    out = (out - way * out.dot(way)).normalized()
    c = (fist - at).length
    k = (50 * 50 + c * c - 48 * 48) / (2 * c)
    elbow = at + way * k + out * (2500 - k * k) ** 0.5
    # The game bends arms with their backs to the elbow, so -Z is the outside of the loop.
    fig.limb("arm" + side, "chest", at - J["chest"].pos, elbow - at, -out)
    fig.limb("fore" + side, "arm" + side, (0, -50, 0), fist - elbow, -out)
    fig.limb("hand" + side, "fore" + side, (0, -48, 0), (-s, -0.35, 0.25), (0, 0.8, 0.6))
    up = fig.part("arm" + side, sharp=60, flip=f)
    up.loft("shirt", [(4, 2.6, 2.6, 0, 1), (1.6, 4.6, 4.4), (-8, 4.7, 4.5, 0, -0.8), (-20, 3.6, 3.5, 0, -2.4), (-23, 4.4, 4.2, 0, -2.6), (-40, 4, 3.9, 0, -2.4), (-51, 3.5, 3.5, 0, -0.5)], 7, vs=[0, 0.1, 0.25, 0.4, 0.45, 0.65, 0.85], caps=("shirt", None))
    up.loft("garter", [(-19, 3.9, 3.8, 0, -2.4), (-21.6, 3.9, 3.8, 0, -2.5)], 7)
    lo = fig.part("fore" + side, sharp=60, flip=f)
    lo.loft("shirt", [(2.6, 2.6, 2.6, 0, 0.6), (-0.4, 3.7, 3.7, 0, -0.5), (-12, 3.8, 3.7, 0, -2), (-36, 3, 3, 0, -0.8), (-42, 3.5, 3.8), (-47.4, 3.3, 3.8)], 7, vs=[0.1, 0.2, 0.45, 0.8, 0.88, 1], caps=("shirt", "lining"))
    # His hands: gilt, worn to steel at the ends of the fingers. He keeps them folded because of what they look like when he doesn't.
    paw = fig.part("hand" + side, sharp=50, flip=f)
    paw.loft("hand", [(3, 1.7, 1.9), (-1, 1.5, 2.6), (-6, 1.4, 3.8), (-9.4, 1.1, 3.7)], 7, caps=("hand", "hand"))
    fig.layer = 1
    fig.joint("glov" + side, "hand" + side)
    mitt = fig.part("glov" + side, sharp=60, flip=f)
    mitt.loft("glove", [(4.4, 3.1, 3.4), (1.4, 2.1, 2.5), (-1, 2, 3.1), (-6, 1.9, 4.3), (-10, 1.6, 4.2)], 7, vs=[0, 0.2, 0.3, 0.7, 1], caps=("lining", "glove"), start=0.25)
    if s > 0:
        mitt.disc("button", (0.9, 2, -2.6), 1, rx(-90) @ rz(0), n=6)
    for i, (z, y, fan, a, b) in enumerate(((3.4, -2.6, 52, 5, 4.6), (2.7, -9, 9, 6, 5.6), (0, -9.6, 0, 6.6, 6), (-2.7, -9, -9, 5.6, 5.2))):
        knuckle = V((-0.9 * s if i == 0 else 0, y, z))
        one, two = f"f{side}{i}", f"g{side}{i}"
        fig.joint(one, "hand" + side, knuckle, rx(-fan) @ rz(-s * (14 if i else 6)))
        fig.joint(two, one, (0, -a, 0), rz(-s * (22 if i else 10)))
        fig.layer = 0
        fig.part(one, sharp=60, flip=f).tube("finger", [(0, 0.8, 0, 1.25), (0, -a, 0, 1)], 5, vs=[0, 0.42])
        # The last joint is a point, with one flat side.
        fig.part(two, sharp=60, flip=f).tube("finger", [(0, 0.5, 0, 1), (0, -b * 0.5, 0, 0.8), (-0.3, -b - 0.6, 0, 0.12)], 5, vs=[0.4, 0.65, 1])
        fig.layer = 1
        fig.joint("g" + one, one)
        fig.joint("g" + two, two)
        wool = "darn" if (side, i) == ("L", 0) else "gfinger"
        fig.part("g" + one, sharp=70, flip=f).tube(wool, [(0, 1, 0, 1.75), (0, -a, 0, 1.5)], 5, vs=[0, 0.45])
        fig.part("g" + two, sharp=70, flip=f).tube(wool, [(0, 0.7, 0, 1.5), (0, -b * 0.7, 0, 1.35), (0, -b - 0.9, 0, 0.7)], 5, (None, wool), vs=[0.4, 0.75, 0.95])

fig.layer = 0
# ---- legs: one straight line to the floor, with the edges on the inside

for side, s in (("L", 1), ("R", -1)):
    f = s < 0
    fig.joint("thigh" + side, "hips", (s * 5.2, -2, 1))
    fig.joint("shin" + side, "thigh" + side, (-s * 0.6, -63, 0))
    fig.joint("foot" + side, "shin" + side, (-s * 0.8, -63, 0))
    # x is measured from the inside edge out: the inner faces are flat and meet.
    up = fig.part("thigh" + side, sharp=60, flip=f)
    up.loft("breech", [(5, 5.4, 7, 0.4, -0.6), (-8, 5.4, 7.2, 0.3), (-34, 4.6, 6), (-54, 3.9, 5.2), (-60, 4.1, 5.4), (-66, 3.8, 5)], 7, vs=[0, 0.15, 0.5, 0.8, 0.88, 1], caps=("breech", "breech"))
    lo = fig.part("shin" + side, sharp=60, flip=f)
    lo.loft("sock", [(3, 3, 4), (0, 3.7, 4.9), (-13, 3.6, 5.2, 0, -0.8), (-32, 2.7, 3.9, -0.1, -0.4), (-54, 2, 2.9, -0.2), (-63, 2.1, 3.1, -0.2)], 7, vs=[0, 0.05, 0.25, 0.55, 0.85, 1], caps=("sock", None))
    toe = fig.part("foot" + side, sharp=50, flip=f)
    toe.grid([[(x * w, y * h - 9.6, z) for z, w, h in ((-4.6, 1.6, 4.6), (-1, 2.9, 11), (4, 2.9, 9.4), (10, 2.6, 5.4), (17, 1.7, 3.4), (24, 0.3, 2))] for x, y in ((0, 1), (0.8, 0.9), (1, 0.34), (0.9, 0))][::-1], "shoe", vs=[1, 0.8, 0.3, 0])
    toe.grid([[(-x * w, y * h - 9.6, z) for z, w, h in ((-4.6, 1.6, 4.6), (-1, 2.9, 11), (4, 2.9, 9.4), (10, 2.6, 5.4), (17, 1.7, 3.4), (24, 0.3, 2))] for x, y in ((0, 1), (0.8, 0.9), (1, 0.34), (0.9, 0))], "shoe", vs=[0, 0.3, 0.8, 1])
    toe.box("shoe", (0, -9, -2.2), (3.6, 2, 5))

fig.layer = 1
# ---- the coat, dove grey, buttoned to the neck

for name, parent in (("coat", "chest"), ("coatH", "hips"), ("coatL", "thighL"), ("coatR", "thighR"), ("coatSL", "shinL"), ("coatSR", "shinR"), ("slvL", "armL"), ("slvR", "armR"), ("cufL", "foreL"), ("cufR", "foreR")):
    fig.joint(name, parent)


def chesty(p):
    k = step(p.y, 146, 172)
    return [("coatH", 1 - k), ("coat", k)]


cloth = fig.part("root", sharp=60, soft=chesty)
rows = [(220, 8.6, 8, 0, -2.2), (214.6, 13.4, 9.6, 0, -1.2), (206, 16, 10.8, 0, -0.2), (190, 16, 11.8, 0, 0.8), (168, 13, 10.6, 0, 0.4), (154, 11.8, 9.8, 0, -0.4), (138, 15, 12, 0, -1.2)]
cloth.loft("coat", rows, 14, vs=[0, 0.07, 0.18, 0.39, 0.63, 0.83, 1], caps=("lining", None))
neckband = fig.part("root", sharp=60, soft=lambda p: [("coat", 1)])
neckband.loft("collar", [(228.4, 8, 8.4, 0, -1), (223, 8.2, 8.4, 0, -1.8), (216, 10.4, 9.4, 0, -2)], 12, vs=[0, 0.5, 1])
neckband.loft("lining", [(219, 7.4, 7.6, 0, -1.8), (228.4, 7.8, 8.2, 0, -1)], 12)


def front(y, x=0):
    """Where the front of the coat is, `x` off the middle, and how it slopes."""
    for (y0, a0, b0, _, z0), (y1, a1, b1, _, z1) in zip(rows, rows[1:]):
        if y1 <= y <= y0:
            k = (y0 - y) / (y0 - y1)
            return lerp(z0, z1, k) + lerp(b0, b1, k) * (1 - (x / lerp(a0, a1, k)) ** 2) ** 0.5, (b1 + z1 - b0 - z0) / (y0 - y1)
    return 10.4, 0


for k in range(8):
    y = 214 - k * 10.4
    z, slope = front(y)
    cloth.disc("button", (0.6, y, z + 0.4), 1.7, rx(-40 * slope), n=7)
for s in (-1, 1):
    cloth.disc("button", (s * 5, 146, -11.6), 1.5, ry(180 + s * -20), n=7)


def flap(side):
    thigh, shin = "coat" + side, "coatS" + side

    def soft(p):
        k = 1 - step(p.y, 100, 136)
        n = 1 - step(p.y, 52, 88)
        return [("coatH", 1 - k), (thigh, k * (1 - n)), (shin, k * n)]

    return soft


skirt = [(141, 14.4, 11.6, 0, -1.1), (126, 17, 14, 0, -1.6), (108, 17.4, 14.6, 0, -1.8), (84, 15.4, 13.4, 0, -1.6), (62, 12.8, 11.8, 0, -1.4), (43, 10.6, 10.4, 0, -1.2)]


def tail(p, i, t):
    """It closes over in front and is a hand longer behind, to a point."""
    k = max(0, i - 2) / 3
    return (p.x, p.y - 15 * k * max(0, -cos(t)) ** 2, p.z)


for side, s in (("L", 1), ("R", -1)):
    f = s < 0
    half = fig.part("root", sharp=60, flip=f, soft=flap(side))
    start, arc = (0.492, 0.51) if s > 0 else (0.5, 0.502)
    half.loft("skirt", skirt, 8, vs=[(141 - q[0]) / 98 for q in skirt], warp=tail, start=start, arc=arc)
    half.loft("lining", [(y, w - 0.9, d - 0.9, x, z, 0.75) for y, w, d, x, z in skirt[1:]], 6, warp=lambda p, i, t: tail(p, i + 1, t), start=start + arc, arc=-arc)
    up = fig.part("slv" + side, sharp=60, flip=f)
    up.loft("sleeve", [(5, 3.4, 3.4, 0, 1), (2.4, 5.4, 5.2, 0, 0.4), (-6, 5.8, 5.6, 0, -0.8), (-24, 5, 4.8, 0, -3), (-42, 4.8, 4.6, 0, -2.6), (-51.6, 4.7, 4.5, 0, -0.6)], 8, vs=[0, 0.05, 0.12, 0.28, 0.42, 0.5], caps=("sleeve", None))
    lo = fig.part("cuf" + side, sharp=60, flip=f)
    lo.loft("sleeve", [(3, 3.4, 3.4, 0, 0.8), (-0.6, 4.8, 4.6, 0, -0.6), (-9, 4.8, 4.7, 0, -2.4), (-26, 4.5, 4.4, 0, -2.4), (-40, 4.2, 4.2, 0, -0.5), (-46, 4.8, 5, 0, 0)], 8, vs=[0.45, 0.5, 0.58, 0.76, 0.92, 1], caps=("sleeve", "lining"))

# ---- the tape, where a scarf would be

for name, at in (("tape", (0, 62, -1)), ("tapeL", (8.4, 50, 9.4)), ("tapeR", (-8.4, 50, 9.4))):
    fig.joint(name, "chest", at)


def ribbon(part, path, tile, wide, v0, v1):
    """A flat strip along (x, y, z, outward) points."""
    rows = []
    for i, (x, y, z, n) in enumerate(path):
        a, b = V(path[max(0, i - 1)][:3]), V(path[min(len(path) - 1, i + 1)][:3])
        side = (b - a).cross(V(n)).normalized() * (wide / 2)
        rows.append([V((x, y, z)) + side, V((x, y, z)) - side])
    part.grid(rows, tile, vs=[lerp(v0, v1, i / (len(path) - 1)) for i in range(len(path))])


for s, ends in ((1, (0.5, 1)), (-1, (0.5, 0))):
    side = "L" if s > 0 else "R"

    def slack(p, side=side):
        k = 1 - step(p.y, 198, 212)
        return [("tape", 1 - k), ("tape" + side, k)]

    strip = fig.part("root", sharp=80, soft=slack)
    down = (200, 184, 168, 152, 140) if s > 0 else (200, 186, 172, 162)
    path = [(0, 226.4, -11, (0, 0.3, -1)), (s * 6.4, 226, -8.6, (s, 0.4, -1)), (s * 10.4, 222.4, -2, (s, 1, 0)), (s * 9.8, 217.6, 5.8, (s * 0.4, 1, 0.8)), (s * 8.4, 210, 9.4, (s * 0.2, 0.6, 1))]
    path += [(s * 8, y, front(y, 8)[0] + 0.6, (s * 0.4, 0, 1)) for y in down]
    ribbon(strip, path, "tape", 2.8, *ends)
fig.joint("tapeM", "root", (0, 170, 40))
span = fig.part("tapeM", sharp=20)
span.grid([[(x, 1.4, 0), (x, -1.4, 0)] for x in (0, 60)], "tape")
span.grid([[(x, -1.4, 0), (x, 1.4, 0)] for x in (0, 60)], "tape")

# ---- things he has with him

fig.layer = 2
fig.joint("umb", "root", (-26, 200, 24))
stick = fig.part("umb", sharp=60)
stick.tube("wood", [(0, -8, 9, 1.3), (0, -13, 8, 1.4), (0, -16, 4, 1.4), (0, -13, 0.6, 1.4), (0, -6, 0, 1.3), (0, 132, 0, 1)], 5, ("wood", None), vs=[0.9, 0.7, 0.5, 0.3, 0, 1])
stick.tube("steel", [(0, 132, 0, 1), (0, 144, 0, 0.3)], 5)
fig.joint("umbTop", "umb", (0, 132, 0))
shade = fig.part("umbTop", sharp=26)


def ribs(p, i, t):
    k = i / 3
    return (p.x, p.y - 3 * k * abs(sin(t * 4)) - 1.5 * k * k, p.z)


dome = [(2, 1.2, 1.2), (-2, 26, 26), (-13, 54, 54), (-31, 74, 74)]
shade.loft("brolly", dome, 16, warp=lambda p, i, t: ribs(p, i, t) if i == 3 else p, repeat=8, vs=[0, 0.35, 0.7, 1])
shade.loft("brolly", [(y - 1, a, b, 0, 0, 0.55) for y, a, b in dome[::-1]], 8, warp=lambda p, i, t: (p.x, p.y - 1.5 * (i == 0), p.z), vs=[1, 0.7, 0.35, 0])

fig.layer += 1
fig.joint("saucer", "root", (14, 150, 44))
dish = fig.part("saucer", sharp=50)
dish.loft("china", [(1.4, 7.6, 7.6), (0, 4, 4)], 8, vs=[0, 0.3], caps=(None, "china"))
dish.loft("china", [(0.6, 3.4, 3.4), (1.4, 7.6, 7.6)], 8, vs=[0.3, 0], caps=("china", None))
dish.face([(3.4 * sin(tau * k / 8), 0.6, 3.4 * cos(tau * k / 8)) for k in range(8)], "china")
fig.layer += 1
fig.joint("cup", "root", (14, 151, 44))
cup = fig.part("cup", sharp=50)
cup.loft("china", [(7.4, 5, 5), (3, 4.4, 4.4), (0, 2.4, 2.4)], 8, vs=[0, 0.6, 1], caps=(None, "china"))
cup.loft("china", [(6, 4.6, 4.6, 0, 0, 0.8), (7.4, 5, 5)], 8, vs=[0.2, 0])
cup.face([(4.6 * sin(tau * k / 8), 6, 4.6 * cos(tau * k / 8)) for k in range(8)], "tea")
cup.tube("china", [(-4.4, 6, 0, 0.7), (-7.8, 5.6, 0, 0.7), (-7.4, 2.4, 0, 0.7), (-3.6, 1.4, 0, 0.6)], 4)
fig.layer += 1
fig.joint("pot", "root", (-20, 200, 40))
pot = fig.part("pot", sharp=60)
pot.loft("china", [(14.4, 3, 3), (13, 5.4, 5.4), (7, 8.4, 8.4), (1.6, 6.4, 6.4), (0, 5, 5)], 8, vs=[0, 0.12, 0.5, 0.9, 1], caps=("china", "china"))
pot.sub((0, 14.4, 0), rx(-90)).dome("gilt", 1.3, 1, n=6, k=2)
pot.tube("china", [(0, 3.4, 6.6, 2.4), (0, 7.4, 11.4, 1.5), (0, 12.4, 14.4, 1.1)], 5, (None, "tea"))
pot.tube("gilt", [(0, 11.6, -6, 0.9), (0, 13, -11.4, 0.9), (0, 7.4, -13, 0.9), (0, 3.4, -8, 0.9)], 4)
fig.joint("stream", "root", (0, 180, 50))
fig.part("stream", sharp=60, ao=0).tube("tea", [(0, 0, 0, 0.55), (0, -1, 0, 0.45)], 4)
for name, tile, wide, thick, drop in (("cloth", "linen", 15, 1.2, 24), ("folded", "fold", 20, 3, 26)):
    # Both go over the left forearm, one for tea and one for the end.
    fig.joint(name, "foreL", (0, -28, 0))
    over = fig.part(name, sharp=60)
    ring = [(6.4, drop - 0), (6.2, 1), (4.2, -4.4), (0, -5.8), (-4.2, -4.4), (-6.2, 1), (-6.4, drop - 7)]
    # +Z is up when the arm is held across him.
    outer = [[(x * (1 + thick * 0.05), y, -z - 0.0) for y in (-wide / 2, wide / 2)] for x, z in ring]
    inner = [[(x * 0.9, y, -z - thick * 0.4) for y in (wide / 2, -wide / 2)] for x, z in ring]
    over.grid(outer, tile, vs=[0, 0.4, 0.5, 0.52, 0.55, 0.62, 1][::1])
    over.grid(inner, tile, light=[0.7] * 7)
fig.layer += 1
fig.joint("limp", "root", (-20, 170, 40))
limp = fig.part("limp", sharp=20)
for z, turn in ((0, 6), (0.8, -9)):
    for back in (0, 180):
        limp.sub((0, 0, z), rz(turn) @ ry(back)).grid([[(-4, 2, 0), (4, 2, 0)], [(-4, -16, 0), (4, -16, 0)]], "card_limp")
# A camp stool. It opens the way he would.
fig.layer += 1
fig.joint("seat", "root", (0, 0, -8))
for name, s in (("stoolA", 1), ("stoolB", -1)):
    fig.joint(name, "seat", (0, 31, 0))
    bars = fig.part(name, sharp=40)
    for z in (-14 - s, 14 + s):
        bars.tube("wood", [(-s * 19, 32, z, 1.4), (s * 17, -31, z, 1.2)], 4, (None, "steel"))
    bars.tube("wood", [(-s * 19, 32, -17, 1.5), (-s * 19, 32, 17, 1.5)], 4, ("steel", "steel"))
    bars.tube("wood", [(s * 15, -27, -14, 0.9), (s * 15, -27, 14, 0.9)], 4)
    if s > 0:
        for z in (-16.6, 16.6):
            bars.disc("screw", (0, 0, z), 2, ry(180 if z < 0 else 0), n=6, thick=1)


def slung(p):
    k = (p.x + 19) / 38
    return [("stoolA", 1 - k), ("stoolB", k)]


sling = fig.part("root", sharp=60, soft=slung)
across = [(-19.6, 64.2), (-8, 62), (8, 62), (19.6, 64.2)]
sling.grid([[(x, y, -8 + z) for x, y in across] for z in (-13, 13)], "canvas")
sling.grid([[(x, y - 0.6, -8 + z) for x, y in across] for z in (13, -13)], "canvas", light=[0.6, 0.6])
fig.finish(reach=30, floor=14)
