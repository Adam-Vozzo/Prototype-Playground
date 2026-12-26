"""Pim Latchet: a tree frog in a crouch, knees over his ears, with somewhere to sit strapped across his back. Run after paint.py."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "folk"))
from model import Figure, V, cos, lerp, pi, rx, ry, rz, sin, tau

fig = Figure(__file__)


fig.joint("root")
fig.joint("hips", "root", (0, 42, -12))
fig.joint("chest", "hips", (0, 16, 5))
fig.joint("head", "chest", (0, 37, 16))
fig.joint("jaw", "head", (0, 0, -10))
fig.joint("throat", "head", (0, -7, 6))


def bend(p):
    k = max(0.0, min(1.0, (p.y - 46) / 22))
    k = k * k * (3 - 2 * k)
    return [("hips", 1 - k), ("chest", k)]


# ---- the little there is of him between the limbs

trunk = [(33, 9, 8, 0, -14, 0.8), (39, 15, 12.4, 0, -13), (48, 16.6, 14.4, 0, -10), (58, 16, 14, 0, -6), (68, 14.6, 12, 0, -1), (77, 13, 10.4, 0, 4), (86, 9.6, 8.6, 0, 9), (93, 9, 8, 0, 12)]
body = fig.part("root", sharp=60, soft=bend)
body.loft("belly", trunk[::-1], 12, vs=[0, 0.08, 0.2, 0.35, 0.55, 0.75, 0.9, 1])
seat = fig.part("root", sharp=45, soft=bend)
seat.loft("cord", [(50, 17.2, 15, 0, -9.4, 1.05), (46, 18.4, 16, 0, -10.6), (38, 17.6, 14.6, 0, -13), (31, 9, 8, 0, -14.4, 0.8)], 12, vs=[0, 0.1, 0.3, 0.5], repeat=2, caps=(None, "cord"))
seat.tube("strap", [(sin(t) * 18, 48.4, -9.8 + cos(t) * 15.8, 0.8, 1.9) for t in (tau * k / 12 for k in range(13))], 4, turns=4, normal=(0, 1, 0))
seat.box("brass", (0, 48.4, 6.8), (5, 4.6, 1.4))
OPEN = 0.075  # turns left open at the front
vest = [(83, 11.4, 9.6, 0, 7.4, 0.95), (77, 14.8, 12, 0, 4, 1.05), (68, 16.4, 13.8, 0, -1), (57, 18, 16, 0, -6), (47, 19.4, 17.6, 0, -9.8), (40, 21.6, 19.4, 0, -12, 1.05)]


def gape(p, i, t):
    """Never done up. The points hang lower than the back."""
    k = max(0, i - 2) / 3
    return (p.x * (1 + 0.05 * k * sin(t * 5)), p.y - 3.4 * k * max(0, cos(t)) ** 6 + 1.2 * k * cos(t * 4), p.z)


coat = fig.part("root", sharp=45, soft=bend)
coat.loft("coat", vest, 14, vs=[(83 - q[0]) / 43 for q in vest], warp=gape, start=0.5 + OPEN, arc=1 - 2 * OPEN)
coat.loft("lining", [(y, w - 0.7, d - 0.7, x, z, 0.8) for y, w, d, x, z, *_ in vest[1:]], 12, warp=lambda p, i, t: gape(p, i + 1, t), start=1.5 - OPEN, arc=-(1 - 2 * OPEN))
for y, t, w, h, turn in ((66, 0.72, 9, 7, 4), (66, -0.74, 9, 7, -3), (52, 0.86, 11, 9, -2), (52, -0.9, 11, 9, 5), (50, 1.75, 11, 9, 2), (50, -1.8, 11, 9, -4), (64, 1.72, 8, 6.6, 0), (55, 2.7, 10, 8, 3), (55, -2.7, 10, 8, -3), (76, 0.6, 5.6, 5, 8), (76, -0.62, 5.6, 5, 0)):
    for (y0, a0, b0, _, z0, *_), (y1, a1, b1, _, z1, *_) in zip(vest, vest[1:]):
        if y1 <= y <= y0:
            k = (y0 - y) / (y0 - y1)
            at, lean = (sin(t) * lerp(a0, a1, k), y, lerp(z0, z1, k) + cos(t) * lerp(b0, b1, k)), (b1 - b0) / (y0 - y1)
            spot = coat.sub(at, ry(t * 360 / tau) @ rx(-20 * lean - 12 * cos(t)) @ rz(turn))
    spot.box("pocket", (0, 0, 0.8), (w, h, 2), side="cord", taper=(1.04, 1.5), skip="B")
    if (y, t) == (66, 0.72):
        spot.tube("steel", [(-2, 2, 0.8, 0.5), (-2.6, 9, 1, 0.5)], 4)
        spot.disc("steel", (-2.8, 10.6, 1), 2.1, n=7, thick=0.5)
    elif (y, t) == (66, -0.74):
        spot.box("paper", (0.6, 5, 0.6), (5, 6, 0.8), rz(-9))
        spot.tube("brass", [(-2.6, 2, 1, 0.6), (-3.4, 9.4, 1, 0.6)], 4, ("brass", "steel"))
    elif (y, t) == (52, 0.86):
        spot.tube("wax", [(2, 2, 1, 1.4), (2.4, 9, 1, 1.3)], 6, (None, "wax"))
    elif (y, t) == (50, -1.8):
        spot.tube("cord", [(-1, 0, 1, 1.6), (0, 8, 1.6, 1.3)], 5)
        spot.box("steel", (0, 10, 2), (9, 3.4, 3), rz(10))

# A coil over the right shoulder, for tying to things he then doesn't let go of.
coil = fig.part("root", sharp=60, soft=bend)
for k, (dx, dy, grow) in enumerate(((0, 0, 1), (1.6, -2.4, 1.05), (-1.4, 1.8, 0.95), (3, -4.6, 1.02))):
    ring = []
    for j in range(13):
        t = tau * j / 12 + k * 0.4
        c, s = cos(t) * grow, sin(t) * grow
        ring.append((1 + dx - 17.4 * c, 63 + dy + 22 * c - 3 * s, -3 + 7.6 * c + 18.6 * s, 1.55))
    coil.tube("rope", ring, 4, turns=4, light=1 - 0.08 * k)
coil.tube("rope", [(18, 45, 2, 2.2), (21, 42, -4, 2.4), (18.6, 40, -10, 2.2)], 5, ("rope", "rope"))
coil.tube("rope", [(20.6, 41, -3, 1.5), (23.4, 30, -2, 1.4), (22.8, 21, -3.4, 1.5)], 4, (None, "rope"))

# ---- the plank: one level line across everything else

fig.joint("plank", "hips", (0, 9, -18))
seat = fig.part("plank", sharp=20)
seat.box("plank", (0, 0, 0), (110, 15, 3.2), side="plank")
for s in (-1, 1):
    seat.tube("rope", [(s * 49, 0, -3.4, 1.4), (s * 49, 0, 3.4, 1.4)], 5, ("rope", "rope"))
    seat.tube("rope", [(s * 49, 0, 3.2, 1.3), (s * 51, -10, 5, 1.3), (s * 47.6, -20, 3, 1.3), (s * 44.6, -11, 0, 1.3), (s * 47, -2, -3, 1.3)], 4)
for s in (-1, 1):
    fig.part("hips", sharp=40).tube("strap", [(s * 8, 9, -19.8, 0.8, 1.7), (s * 17.4, 9, -13, 0.8, 1.7), (s * 19.6, 8, 0, 0.8, 1.7), (s * 14, 7, 12.4, 0.8, 1.7)], 4, normal=(0, 1, 0), turns=2)

# ---- head: a wide flat box with an eye on each corner

skull = fig.part("head", sharp=60)


def snout(p, i, t):
    """Blunt in front, narrower behind."""
    c = cos(t)
    return (p.x * (1 - 0.1 * max(0, -c)), p.y - 1.6 * max(0, c) * (i == 3), p.z)


skull.loft("head", [(11.6, 11, 10, 0, 0, 1.05), (9.4, 19, 16, 0, 0.6), (4, 23.6, 20, 0, 1), (0, 24, 20.6, 0, 1)], 16, vs=[0, 0.2, 0.6, 1], warp=snout, caps=("skin", None), flat=0.92)
skull.loft("mouth", [(0.2, 23.4, 20, 0, 1, 0.8), (2.4, 12, 11, 0, 1, 0.5)], 12, warp=snout, caps=(None, None))
skull.face([(12 * sin(tau * k / 12), 2.4, 1 + 11 * cos(tau * k / 12)) for k in range(12)][::-1], "mouth", light=0.5)
low = fig.part("jaw", (0, 0, 10), sharp=60)
low.loft("chin", [(-0.2, 23.8, 20.4, 0, 1), (-4, 21.6, 18.6, 0, 0.6), (-8.4, 13, 12, 0, -1), (-9.6, 5, 5, 0, -1)], 14, vs=[0, 0.4, 0.8, 1], flat=0.92, caps=(None, "chin"))
low.loft("mouth", [(-1.6, 12, 10, 0, 1, 0.5), (-0.2, 23.2, 19.8, 0, 1, 0.8)], 12, flat=0.92)
low.face([(12 * sin(tau * k / 10), -1.6, 1 + 10 * cos(tau * k / 10)) for k in range(10)], "mouth", light=0.6)
low.sub((0, -1, 4), rx(-80)).dome("mouth", 9, 0.3, n=8, k=2, light=1.2)
gulp = fig.part("throat", sharp=70)
gulp.loft("belly", [(3, 12, 11, 0, -4), (-3, 13.4, 12.6, 0, -4), (-9, 9.6, 9, 0, -5), (-12, 4, 4, 0, -6)], 10, vs=[0, 0.3, 0.7, 1], caps=(None, "belly"))
for s in (-1, 1):
    side = "L" if s > 0 else "R"
    spot, look = V((s * 16.4, 10.4, 6)), ry(s * 40) @ rx(-14)
    bump = fig.part("head", spot, look, sharp=70)
    bump.sub((0, -1.6, -1.4)).dome("skin", 9.2, 0.9, n=9, k=3)
    back = bump.sub((0, -1.6, -1.4), ry(180))
    back.dome("skin", 9.2, 0.7, n=9, k=2)
    fig.joint("eye" + side, "head", spot, look)
    fig.part("eye" + side, sharp=70, ao=0.3).dome("eye", 8.2, 1, n=10, k=4)
    fig.joint("lid" + side, "head", spot, look @ rz(-s * 8))
    rows = [[(-9 * cos(pi * j / 7) * (0.3 + 0.7 * abs(cos(t))), 9 * sin(t) * 0.98, 8.8 * sin(pi * j / 7) * cos(t) + 0.2) for j in range(8)] for t in (2.5, 2, pi / 2, pi / 3.2, pi / 7, 0.03)]
    fig.part("lid" + side, sharp=70).grid(rows, "skin", us=[0.1 + 0.4 * j / 7 for j in range(8)], vs=[0, 0.03, 0.06, 0.09, 0.12, 0.15])

# Cap, and the goggles that hold it on. He has never needed either.
fig.joint("cap", "head", (1.5, 14.6, -5), rz(-8) @ rx(7))
cap = fig.part("cap", sharp=48)
cap.loft("tweed", [(11.4, 6, 7, 0, -1, 1.08), (10, 15, 16, 0, -0.4), (4.6, 19.6, 20.4, 0, 0.4, 1.02), (1.4, 17, 17.4, 0, 0.4), (-2.6, 13.6, 14, 0, 0, 0.7)], 11, vs=[0.1, 0.3, 0.7, 0.9, 1], caps=("tweed", "lining"), repeat=1)
cap.disc("tweed", (0, 12, -1), 1.8, rx(-90), n=6, thick=0.8)
peak = [[(x * w, y - 1.6 * x * x, z - 5 * x * x) for x in (-1, -0.5, 0, 0.5, 1)] for w, y, z in ((11.6, 1.6, 15), (12.6, -0.4, 21.4), (11.4, -1.6, 25))]
brim = fig.part("cap", sharp=48, ao=0.45)
brim.grid(peak, "tweed", vs=[0.3, 0.6, 1])
brim.grid([[(x, y - 0.9, z) for x, y, z in row[::-1]] for row in peak], "lining")
cap.tube("strap", [(sin(t) * 19.6, 3.4 + 0.8 * cos(t), 0.6 + cos(t) * 20.4, 0.7, 1.6) for t in (tau * k / 12 for k in range(13))], 4, turns=4, normal=(0, 1, 0))
for s in (-1, 1):
    cup = cap.sub((s * 6.2, 6, 19), ry(s * 17) @ rx(-22))
    cup.sub(turn=rx(90)).loft("brass", [(2.6, 5, 5, 0, 0, 1.1), (1.6, 5.6, 5.6), (-2, 4.8, 4.8)], 9, vs=[0, 0.3, 1])
    cup.disc("lining" if s > 0 else "glass", (0, 0, 0.6 if s > 0 else 2), 4.7, n=9)
cap.tube("brass", [(-2, 6, 20.6, 0.8), (2, 6, 20.6, 0.8)], 4)

# ---- limbs


def digits(part, tile, spread, root, bow, pad=2.5):
    """Long fingers fanned in the YZ plane, each with a round pad flat to whatever it holds (-X)."""
    for angle, long, r in spread:
        d = rx(-angle)
        pts = [V(root) + d @ V(q) for q in ((0, -1, 0), (bow, -long * 0.5, 0), (0.2, -long, 0))]
        part.tube(tile, [(*pts[0], r * 1.15), (*pts[1], r * 0.86), (*pts[2], r * 0.7)], 5, vs=[0.5, 0.75, 1])
        tip = part.sub(pts[2] + d @ V((0.4, -1, 0)), ry(-90))
        tip.dome("pad", pad, 0.42, n=7, k=2)
        tip.sub(turn=ry(180)).dome(tile, pad, 0.7, n=7, k=2)


def arm(side):
    s = 1 if side == "L" else -1
    f = s < 0
    # The hand that holds on has gone white.
    tile = "pale" if side == "L" else "skin"
    fist = (s * 58, 88, 20) if side == "L" else (s * 30, 40, 34)
    a = V((s * 14, 77, 6))
    elbow = V((s * 38, 60, -6)) if side == "L" else V((s * 40, 50, 0))
    fig.limb("arm" + side, "chest", a - fig.joints["chest"].pos, elbow - a, (0, 0, 1))
    fig.limb("fore" + side, "arm" + side, (0, -40, 0), V(fist) - elbow, (0, 0.2, 1))
    fig.limb("hand" + side, "fore" + side, (0, -44, 0), (0.3 * s, 0.9, 0.2) if side == "L" else (0, -0.6, 0.6), (0, 0, 1) if side == "L" else (0, 1, 0.6))
    up = fig.part("arm" + side, sharp=60, flip=f)
    up.tube("skin", [(0, 5, 0, 4.4), (0, 0, 0, 5.4), (0, -14, 0, 4.4), (0, -38, 0, 3.4), (0, -41, 0, 3.2)], 7, ("skin", "skin"), vs=[0, 0.05, 0.25, 0.5, 0.55])
    lo = fig.part("fore" + side, sharp=60, flip=f)
    lo.tube("skin", [(0, 2.6, 0, 3), (0, -1, 0, 4), (0, -9, 0.6, 4.4), (0, -30, 0, 3), (0, -44, 0, 2.6)], 7, ("skin", None), vs=[0.45, 0.5, 0.6, 0.85, 1])
    paw = fig.part("hand" + side, sharp=60, flip=f)
    paw.loft(tile, [(3, 2.4, 2.8), (-2, 2.6, 4), (-7, 2.4, 5.4), (-9.6, 1.8, 5)], 7, vs=[0, 0.2, 0.4, 0.5], caps=(tile, tile))
    fig.joint("grip" + side, "hand" + side, (0, -8, 0))
    digits(fig.part("grip" + side, sharp=60, flip=f), tile, ((-30, 15, 1.7), (-8, 19, 1.7), (14, 18, 1.7)), (0, 0, 0), 1.6)
    digits(paw, tile, ((66, 13, 1.7),), (0, -4, 3), 1.2)


def leg(side):
    s = 1 if side == "L" else -1
    f = s < 0
    hip, knee, heel = V((s * 10, 40, -12)), V((s * 37, 92, 6)), V((s * 43, 27, -4))
    fig.limb("thigh" + side, "hips", hip - fig.joints["hips"].pos, knee - hip, (0, -0.3, 1))
    fig.limb("shin" + side, "thigh" + side, (0, -60, 0), heel - knee, (0, 0, 1))
    fig.joint("foot" + side, "shin" + side, (0, -66, 0), fig.joints["shin" + side].turn.inverted() @ ry(s * 20))
    up = fig.part("thigh" + side, sharp=50, flip=f)
    up.loft("cord", [(5, 7, 7.6, 0, 0, 0.85), (-3, 9.6, 10.6), (-20, 9.4, 10.4), (-42, 7.6, 8.4), (-55, 7.8, 8.4, 0, 0, 1.04), (-57, 7, 7.4, 0, 0, 0.7)], 9, vs=[0, 0.1, 0.35, 0.7, 0.96, 1], caps=("cord", "lining"))
    lo = fig.part("shin" + side, sharp=60, flip=f, ao=0.5)
    lo.tube("skin", [(0, 6.4, 1, 3.4), (0, 4, 1, 5.4), (0, -2, 0.4, 5.6), (0, -12, -1.4, 5, 5.6), (0, -34, -1, 3.8, 4.2), (0, -62, 0, 2.9), (0, -67, 0, 3.2)], 7, ("skin", "skin"), vs=[0, 0.04, 0.1, 0.25, 0.6, 0.95, 1])
    foot = fig.part("foot" + side, sharp=60, flip=f, ao=0.6)
    foot.tube("skin", [(0, 2.4, -1, 2.6), (0, -1, -0.4, 3.5), (0, -11, 7, 2.8, 3.2), (0, -21, 15, 3.8, 2.6), (0, -23.6, 21, 4.6, 1.7)], 7, ("skin", "skin"), vs=[0.4, 0.45, 0.6, 0.8, 0.9])
    for angle, long in ((-46, 15), (-20, 20), (4, 23), (28, 20), (58, 13)):
        d = ry(angle)
        p0, p1, p2 = (V((0, -23.6, 19)) + d @ V(q) for q in ((0, 0, 0), (0, 2.6, long * 0.5), (0, -0.8, long)))
        foot.tube("skin", [(*p0, 2.1), (*p1, 1.6), (*p2, 1.2)], 5, vs=[0.6, 0.8, 1])
        foot.sub(p2 + d @ V((0, -0.6, 1)), rx(-90)).dome("skin", 2.9, 0.62, n=7, k=2)
    # One foot is always bandaged. Code decides which.
    fig.joint("wrap" + side, "foot" + side, (0, -11, 7))
    band = fig.part("wrap" + side, sharp=50, flip=f)
    band.tube("wrap", [(0, 9.4, -7, 4.2), (0, 0, 0, 3.9, 4.3), (0, -8.6, 7, 5, 4), (0, -12, 13, 6, 3)], 7, ("wrap", "wrap"))
    band.tube("wrap", [(3.4, 2, 1, 0.5, 1.4), (7, 5.6, 3, 0.4, 1.4), (9, 2, 5, 0.3, 1.2)], 4)
    band.tube("wrap", [(3.4, 2, 1, 0.5, 1.4), (7.4, -1, -2, 0.4, 1.4), (10, -4.6, -3, 0.3, 1.2)], 4)


arm("L")
arm("R")
leg("L")
leg("R")
# The one knot he ties, and unties, and ties.
fig.joint("knot", "root", (0, 66, 40))
knot = fig.part("knot", sharp=60)
knot.tube("rope", [(-15, -3, 0, 1.3), (-7, 1, 0, 1.4), (-2, 2.6, 1.6, 1.5), (2.6, -2, 1.4, 1.5), (0, -3.4, -1.4, 1.5), (-2.6, 1.6, -1.6, 1.5), (3, 2.6, 0, 1.5), (8, 0.4, 0, 1.4), (15, -4, 0, 1.3)], 4, ("rope", "rope"))
fig.joint("mouth", "head", (0, -1, 22))
fig.finish(reach=30, floor=20)
