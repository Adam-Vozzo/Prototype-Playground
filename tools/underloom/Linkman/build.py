"""Build the Linkman: a folding clothes-horse in a footman's livery, 2.6 m, 3.1 when it stretches, knee-high when it folds. Run with Blender's
Python after paint.py.

Torso, arms and legs are lazy tongs: every slat is a joint of its own under `Swift`, and the rig works them all out from two points. Whatever is
white (wig, gloves, jabot, stockings, buttons) is a mesh of its own, so it can catch the light when the rest does not.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, Pin, aim, cos, math, mix, pi, rx, ry, rz, sin, tau, vec

m = Model(__file__)
from mathutils import Matrix  # noqa: E402  (comes with Blender)

root = m.joint("Swift")
W = dict(mat="white")


def tongs(name, a, b, normal, n, slat, wide):
    """n crossings between a and b. `slat`: how long each bar is."""
    a, b = vec(a), vec(b)
    d = (b - a).normalized()
    h = (b - a).length / n
    c = min(0.998, h / slat)
    s = math.sqrt(1 - c * c)
    w = vec(normal).cross(d).normalized()
    z = d.cross(w)
    for i in range(n):
        at = a + d * h * (i + 0.5)
        for k, t in ((0, 1), (1, -1)):
            y = d * c + w * s * t
            x = y.cross(z)
            j = m.joint(f"{name}{i}{'ab'[k]}", root, at, Matrix((x, y, z)).transposed().to_4x4())
            off, u, v, lit = 0.8 if k else -0.8, wide / 2, slat / 2, 1.0 if k else 0.86
            # Four sides and no ends: the ends are never seen, and there are thirty-four of them.
            for p, q, u0, u1 in (((-u, 0.65), (u, 0.65), 0, 1), ((u, 0.65), (u, -0.65), 0.8, 1), ((u, -0.65), (-u, -0.65), 0, 1), ((-u, -0.65), (-u, 0.65), 0, 0.2)):
                m.f(j, [(p[0], v, p[1] + off), (p[0], -v, p[1] + off), (q[0], -v, q[1] + off), (q[0], v, q[1] + off)], "slat", [(u0, 0), (u0, 1), (u1, 1), (u1, 0)], light=lit)
            if k:
                # The pin it all turns on.
                m.tube(j, "pin", [(0, 0, -1.9), (0, 0, 1.9)], 1.1, 5, caps=(None, "pin"), up=(0, 1, 0), smooth=True)


def button(j, at, turn, r):
    """A flat disc: nobody will ever see its edge."""
    p = [(sin(tau * k / 6), cos(tau * k / 6)) for k in range(6)]
    m.f(j, [vec(at) + turn @ vec((x * r, y * r, 0.6)) for x, y in p][::-1], "button", [(0.5 + x / 2, 0.5 - y / 2) for x, y in p][::-1], **W)


HIP, TOP = 118, 222
tongs("T", (0, HIP, 0), (0, TOP - 2, 0), (0, 0, 1), 3, 43, 3.6)
hips = m.joint("Hips", root, (0, HIP, 0))
m.tube(hips, "rail", [(-15, 0, 0), (15, 0, 0)], 1.8, 6, lengthwise=True, caps=("pin", "pin"), up=(0, 1, 0))

# ---- shoulders: a coat hanger. Its hook is all the neck there is.
chest = m.joint("Chest", root, (0, TOP, 0))
m.tube(chest, "rail", [(-22, -5, 0), (-13, 0.4, 0), (0, 2.4, 0), (13, 0.4, 0), (22, -5, 0)], [1.4, 1.9, 2.2, 1.9, 1.4], 6, lengthwise=True, caps=("rail", "rail"), up=(0, 0, 1), smooth=True)
neck = m.joint("Neck", chest, (0, 2, 0))
m.tube(neck, "steel", [(0, 0, 0), (0, 9, -0.6), (0, 16, -3.4), (0, 22, -4), (0, 27, -1), (0, 28.4, 4)], 0.95, 5, lengthwise=True, up=(1, 0, 0), smooth=True)
head = m.joint("Head", neck, (0, 24.6, 4.4))

# ---- the face: a dolly peg, knob up, two legs down.
m.lathe(head, "peg", [(6.6, 0.8, 0.8), (6.0, 2.6, 2.6), (3.8, 3.7, 3.7), (1.4, 3.3, 3.3), (0.2, 2.3, 2.3), (-1.4, 3.1, 3.1), (-5, 3.3, 3.3), (-9.5, 3.4, 3.1)], n=8, smooth=True, caps=("peg", None), vs=[0, 0.03, 0.1, 0.18, 0.23, 0.28, 0.38, 0.5])
for s in (1, -1):
    ring = lambda y, w0, w1, d: [(s * w0, y, -d), (s * w1, y, -d * 0.75), (s * w1, y, d * 0.75), (s * w0, y, d)]
    m.rings(head, [ring(-9.5, 0.15, 3.4, 3.1), ring(-16, 0.5, 3.3, 2.6), ring(-24, 1.2, 3.1, 1.9)], "peg", vs=[0.5, 0.75, 1], caps=("peg", "peg"))
    eye = m.joint("Tack" + ("L" if s > 0 else "R"), head, (s * 1.62, -3.6, 2.5), ry(s * 12))
    m.dome(eye, "tack", 1.35, n=7, deep=0.55, **W)

# ---- the wig: off the forehead, two rolls a side, tied behind.
rows = []
for y, w, d, z in ((9.6, 1.2, 1.2, -2.4), (8.6, 6.2, 6.4, -2.4), (5.0, 9.0, 8.8, -2.4), (0.2, 9.4, 9.4, -2.8), (-5.4, 8.2, 8.8, -3.4), (-8.6, 6.4, 7.6, -4.2)):
    row = []
    for k in range(13):
        # Open in front, more of it lower down.
        gap = 0.18 + 0.035 * max(0.0, 5 - y)
        a = mix(gap, 2 - gap, k / 12) * pi
        wave = 1 + 0.05 * cos(k * pi)
        row.append(vec((w * wave * sin(a), y, z + d * wave * cos(a))))
    rows.append(row)
m.grid(head, rows, "wig", smooth=True, flip=True, **W)
m.tube(head, "roll", [(-6.6, 8.0, 3.0), (-3.4, 9.8, 5.0), (0, 10.4, 5.8), (3.4, 9.8, 5.0), (6.6, 8.0, 3.0)], [1.8, 2.8, 3.1, 2.8, 1.8], 6, smooth=True, up=(0, 0, 1), **W)
for s in (1, -1):
    for y, r, x in ((1.6, 3.5, 11.4), (-5.4, 3.1, 10.6)):
        m.tube(head, "roll", [(s * x, y, -7.5), (s * x, y, 3.4)], r, 8, smooth=True, up=(0, 1, 0), caps=("curl", "curl"), **W)
q1 = m.joint("Queue1", head, (0, -7, -11), rx(14))
q2 = m.joint("Queue2", q1, (0, -11, 0), rx(-6))
m.box(q1, "ribbon", (0, 0.2, -0.4), (9.5, 3.6, 2.4))
m.tube(q1, "roll", [(0, 1, 0), (0, -5, 0), (0, -11, 0)], [2.6, 2.4, 2.1], 6, smooth=True, **W)
m.tube(q2, "roll", [(0, 0.6, 0), (0, -6, 0), (0, -14, 0.6)], [2.1, 1.8, 0.4], 6, smooth=True, **W)

# ---- the coat. Hung, not worn: it touches the hanger and nothing else.
coat = m.joint("Coat", chest, (0, 0, 0))
tails = {}
for side, s in (("L", 1), ("R", -1)):
    a = m.joint(f"Tail{side}1", coat, (s * 9, -56, -9), rx(4))
    tails[side] = a, m.joint(f"Tail{side}2", a, (0, -26, 0), rx(-3))


def cloth(rows, tile, us, vs, first, last, n, wave, **kw):
    grid = []
    for down, w, d, z in rows:
        row = []
        for k in range(n):
            a = mix(first, last, k / (n - 1)) * pi / 180
            f = 1 + wave * (down / 56) * cos(k * pi)
            row.append(vec((w * f * sin(a), -down, z + d * f * cos(a))))
        grid.append(row)
    m.grid(coat, grid, tile, us, vs, smooth=True, flip=True, **kw)
    return grid


body = cloth([(-3, 5.5, 5, -1), (0, 12, 6, -1), (5, 23.5, 7.4, 0), (14, 22, 10, 0), (30, 17, 10.4, 0), (42, 15.4, 9.6, 0), (56, 19, 12, -0.6)], "coat", None, [0, 0.05, 0.13, 0.26, 0.52, 0.73, 1], 24, 336, 15, 0.05)
# Standing collar.
cloth([(1, 7.6, 6.6, -1), (-7.5, 8.8, 7.8, -1.6)], "cuff", None, [1, 0], 34, 326, 11, 0)
# Tails, cut away in front: each hangs from its own half of the back.
for side, s in (("L", 1), ("R", -1)):
    a, b = tails[side]
    grid = []
    for down, k in ((0, 0), (12, 0.0), (26, 0.5), (40, 1), (54, 1)):
        row = []
        for i in range(5):
            u = i / 4
            ang = mix(182, 262, u) if s < 0 else mix(178, 98, u)
            t = ang * pi / 180
            grow = 1 + down * 0.004 + 0.05 * cos(i * pi)
            p = coat.world @ vec((19 * grow * sin(t) * (1 - 0.18 * u * down / 54), -56 - down * (1 - 0.12 * u), -0.6 + 12 * grow * cos(t) - down * 0.05))
            pins = [(j, j.world.inverted() @ p, w) for j, w in ((a, 1 - k), (b, k)) if w > 0]
            row.append(Pin(*pins))
        grid.append(row)
    m.grid(a, grid, "tail", [1 - i / 4 for i in range(5)] if s < 0 else [1 - i / 4 for i in range(5)], None, smooth=True, flip=s > 0)
# Buttons down both fronts, and no buttonholes.
for s in (1, -1):
    for k in range(6):
        y = 8 + k * 8.4
        r0, r1 = next((a, b) for a, b in zip(body, body[1:]) if -a[0].y <= y <= -b[0].y)
        t = (y + r0[0].y) / (r0[0].y - r1[0].y)
        p = r0[0 if s > 0 else -1].lerp(r1[0 if s > 0 else -1], t)
        button(coat, p + vec((s * 2.0, 0, 0.2)), ry(s * 22), 1.8)
# The jabot: two falls of lace where a shirt would be.
jab = m.joint("Jabot", coat, (0, 0.5, 5.4), rx(-10))
for y, w, l, z in ((0, 7.5, 24, 0), (0.5, 6.6, 14, 1.6)):
    g = [[vec((x * w * mix(0.55, 1, v), y - l * v, z + (1.5 if i % 2 else 0) * (0.4 + v) + 2.2 * v)) for i, x in enumerate((-1, -0.5, 0, 0.5, 1))] for v in (0, 0.45, 1)]
    m.grid(jab, g, "lace", smooth=True, flip=False, **W)

# ---- arms, sleeves, gloves
for side, s in (("L", 1), ("R", -1)):
    a = vec((s * 20.5, TOP - 5, 0))
    b = vec((s * 27, 132, 34))
    tongs("A" + side, a, b, (1, 0, 0.2), 4, 30, 2.6)
    d = (b - a).normalized()
    sleeve = m.joint("Sleeve" + side, root, a, aim(d, (0, 0, 1)))
    m.lathe(sleeve, "sleeve", [(4.5, 4.6, 5.2), (1.5, 7.4, 7.0), (-14, 6.6, 6.2), (-33, 7.0, 6.6)], n=8, smooth=True)
    m.lathe(sleeve, "cuff", [(-24, 9.6, 9.0), (-35, 8.2, 7.8), (-34.4, 6.6, 6.2)], n=8, smooth=True, vs=[0, 0.8, 1])
    for k in range(3):
        button(sleeve, (s * 9.0, -27, (k - 1) * 4.2), ry(s * 90), 1.4)
    # Gloves two sizes too long in the finger, with nobody in them. They hang along -Y; the back of the hand is +Z.
    g = m.joint("Glove" + side, root, b, aim((0, -0.5, 0.86), (0, 0.86, 0.5)))
    f1 = m.joint(f"Fing{side}1", g, (0, -11, 0))
    f2 = m.joint(f"Fing{side}2", f1, (0, -7.5, 0))
    m.tube(g, "glove", [(0, 6, 0), (0, 2.4, 0), (0, -3, 0.2), (0, -8.4, 0.2), (0, -11.4, 0)], [(5.4, 4.0), (3.4, 2.4), (5.0, 2.1), (5.4, 1.8), (4.8, 1.3)], 8, caps=(None, "glove"), smooth=True, **W)
    for k, x in enumerate((-3.9, -1.3, 1.3, 3.9)):
        n = (14.5, 17.5, 17.0, 13.0)[k if s > 0 else 3 - k]
        at = lambda y, z=0.0: vec((x * (1 + 0.012 * -y), y, z))
        end = lambda y: f2.local.inverted() @ at(y)
        pts = [Pin((f1, at(1), 1)), Pin((f1, at(-7.5), 0.5), (f2, end(-7.5), 0.5)), Pin((f2, end(-n + 2.5), 1)), Pin((f2, end(-n), 1))]
        m.tube(f1, "finger", pts, [(1.45, 1.1), (1.35, 1.0), (1.15, 0.8), (0.5, 0.4)], 5, smooth=True, **W)
    m.tube(g, "finger", [(-s * 3.8, -1.5, -0.4), (-s * 7.4, -6.4, -1.6), (-s * 8.4, -12.4, -2.0)], [(1.8, 1.3), (1.5, 1.1), (0.7, 0.5)], 5, smooth=True, **W)

# ---- what is up its right sleeve
hook = m.joint("Hook", next(j for j in m.joints if j.name == "GloveR"), (0, -1, -2.6))
R = 8.5
line = [(0, 10, 0), (0, -4, 0), (0, -15, 0)] + [(0, -15 - R * sin(t), -R + R * cos(t)) for t in (0.5, 1.05, 1.6, 2.15, 2.7, 3.2)] + [(0, -11.5, -2 * R + 1.5)]
m.tube(hook, "steel", line, [1.5, 1.6, 1.7, 1.7, 1.7, 1.6, 1.4, 1.1, 0.8, 0.15], 6, lengthwise=True, up=(1, 0, 0), smooth=True)
m.tube(hook, "glow", line[5:], [1.9, 1.7, 1.4, 1.05, 0.25], 6, mat="glow", up=(1, 0, 0))
m.joint("Tip", hook, (0, -15 - R * 0.6, -R))

# ---- legs: nothing but bars down to the garter, then stockings with bars in them.
for side, s in (("L", 1), ("R", -1)):
    a, b = vec((s * 10, HIP, 0)), vec((s * 12, 9, 2))
    tongs("G" + side, a, b, (0, 0, 1), 3, 46, 3.0)
    d = (a - b).normalized()
    sock = m.joint("Sock" + side, root, b, aim(-d, (0, 0, 1)))
    m.lathe(sock, "stocking", [(47, 6.2, 4.8, 0, -0.6), (44, 5.2, 4.2, 0, -0.6), (31, 6.6, 6.0, 0, -1.6), (17, 4.8, 4.2, 0, -0.8), (5, 3.4, 3.4), (-1, 3.7, 4.0)], n=8, smooth=True, **W)
    m.lathe(sock, "ribbon", [(44.6, 5.7, 4.8, 0, -0.6), (41.6, 5.8, 4.9, 0, -0.7)], n=8)
    shoe = m.joint("Shoe" + side, root, b, ry(s * 9))
    y0 = -9.0
    ring = lambda z, w, h, lift=0.0: [(-w * 0.86, y0 + lift, z), (-w, y0 + lift + h * 0.45, z), (-w * 0.5, y0 + lift + h, z), (w * 0.5, y0 + lift + h, z), (w, y0 + lift + h * 0.45, z), (w * 0.86, y0 + lift, z)]
    m.rings(shoe, [ring(-6.4, 2.4, 5.0, 3.4), ring(-4.8, 3.8, 8.6, 3.0), ring(1, 4.1, 8.0, 1.6), ring(6, 4.6, 5.4), ring(12, 4.5, 4.2), ring(16.5, 2.9, 3.0)], "shoe", caps=("shoe", "shoe"), smooth=True)
    m.box(shoe, "shoe", (0, y0 + 1.9, -4.0), (5.8, 3.8, 4.6), taper=(1.14, 1.1))
    m.box(shoe, "buckle", (0, y0 + 6.6, 5.6), (6.4, 5.4, 0.9), turn=rx(-62), **W)

# ---- the lantern, hung from the hand
lamp = m.joint("Lamp", root, (27, 126, 42))
hexa = lambda r, y, k=6: [(r * sin(tau * (i + 0.5) / k), y, r * cos(tau * (i + 0.5) / k)) for i in range(k)]
m.tube(lamp, "steel", [(2.4 * sin(tau * k / 8), 2.4 * cos(tau * k / 8) - 2.4, 0) for k in range(9)], 0.5, 3, lengthwise=True, up=(0, 0, 1), smooth=True)
m.rings(lamp, [hexa(1.2, -4.4), hexa(3.4, -6.4), hexa(3.6, -9), hexa(9.6, -13), hexa(9.4, -14.2)], "tin", caps=("tin", "tin"))
m.rings(lamp, [hexa(6.9, -14.2), hexa(7.3, -31)], "pane", repeat=6, mat="lamp")
m.rings(lamp, [hexa(9.0, -31), hexa(9.4, -33.4), hexa(5, -34.6)], "tin", caps=("tin", "tin"))
for i in range(6):
    a = tau * (i + 0.5) / 6
    m.tube(lamp, "tin", [(7.4 * sin(a), -14, 7.4 * cos(a)), (7.8 * sin(a), -31.4, 7.8 * cos(a))], 0.8, 4, up=(sin(a), 0, cos(a)), smooth=True)

movers = [j.name for j in m.joints if j.name[0] in "ATG" and j.name[-1] in "ab"] + ["GloveL", "GloveR", "FingL1", "FingL2", "FingR1", "FingR2", "Hook", "Lamp", "SleeveL", "SleeveR"]
m.bake(reach=22, strength=0.66, skip=movers)
m.save()
