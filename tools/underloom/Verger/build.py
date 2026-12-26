"""Build the Verger: a round felt gown, slippers forty sizes too many, and a lamp worn over the head. 1.42 m with the lamp on, 1.18 without.
Run with Blender's Python after paint.py.

The lamp is meshes of its own (`lamp`, `lens`) on one joint, so that it can be taken off and stood on the ground.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, Pin, aim, cos, math, mix, pi, rx, ry, rz, sin, tau, vec

m = Model(__file__)
root = m.joint("Swift")
hips = m.joint("Hips", root, (0, 26, 0))
belly = m.joint("Belly", hips, (0, 22, 0))
hem = m.joint("Hem", hips, (0, 6, 0))
chest = m.joint("Chest", belly, (0, 28, 0))
neck = m.joint("Neck", chest, (0, 13, 1))
head = m.joint("Head", neck, (0, 6, 0))

# ---- the gown, all the way round bar the front, and the front, which has given up trying to meet it
# y, half width, half depth, forward shift, how much of it swings with the hem
SHAPE = [(90, 7.5, 7, 1, 0), (84, 16, 13, 0.5, 0), (77, 22.5, 18.5, 1, 0), (66, 29, 26, 3, 0), (54, 33.5, 31.5, 5, 0), (42, 34.5, 33, 5, 0.12), (30, 31.5, 29.5, 3.5, 0.5), (20, 27.5, 25, 1.8, 0.85), (12, 27, 24.5, 1, 1)]
OPEN = 34  # degrees either side of the middle


def skin(first, last, n, out, rows, wave=0.0):
    grid = []
    for i, (y, w, d, z, swing) in enumerate(rows):
        row = []
        for k in range(n):
            a = mix(first, last, k / (n - 1)) * pi / 180
            f = 1 + wave * max(0, (60 - y) / 60) * cos(k * pi)
            p = vec(((w + out) * f * sin(a), y, z + (d + out) * f * cos(a)))
            top = chest if y > 74 else belly
            pins = [(j, j.world.inverted() @ p, q) for j, q in ((top, 1 - swing), (hem, swing)) if q > 0]
            row.append(Pin(*pins))
        grid.append(row)
    return grid


vs = [0, 0.06, 0.15, 0.28, 0.42, 0.56, 0.72, 0.87, 1]
m.grid(belly, skin(OPEN, 360 - OPEN, 15, 0, SHAPE, 0.035), "gown", None, vs, smooth=True, flip=True)
m.grid(belly, skin(-OPEN - 5, OPEN + 5, 6, -1.6, SHAPE[1:-1] + [(14.5, 26, 23.8, 1, 1)]), "front", None, None, smooth=True, flip=True)
# Turned-back edges, so it has a thickness where you look.
for s in (1, -1):
    a = skin(s * OPEN, s * OPEN, 2, 0, SHAPE[1:])
    b = skin(s * (OPEN + 5), s * (OPEN + 5), 2, 1.9, SHAPE[1:])
    c = skin(s * (OPEN + 9), s * (OPEN + 9), 2, 0, SHAPE[1:])
    m.grid(belly, [[p[0], q[0], r[0]] for p, q, r in zip(a, b, c)], "sleeve", [0.1, 0.5, 0.9], None, smooth=True, flip=s < 0)
# Shut underneath: there is only dark up there.
ring = skin(0, 330, 12, -2, [(15.5, 26, 23.4, 1.5, 1)])[0]
m.f(hem, ring, "inside", [(0.5 + 0.5 * sin(tau * k / 12), 0.5 + 0.5 * cos(tau * k / 12)) for k in range(12)])
# White bands at the throat.
bands = m.joint("Bands", chest, (0, 9, 12.5), rx(-24))
for s in (1, -1):
    m.f(bands, [(s * 0.4, 0, 0), (s * 1.4, -13, 1.2), (s * 7.4, -12, 0.2), (s * 4.6, 0, -0.6)], "bands", flip=s < 0)

# ---- slippers
for side, s in (("L", 1), ("R", -1)):
    f = m.joint("Foot" + side, root, (s * 12, 8, 4), ry(s * 14))
    y0 = -8
    loop = lambda z, w, h, lift=0.0: [(-w * 0.8, y0 + lift, z), (-w, y0 + lift + h * 0.4, z), (-w * 0.55, y0 + lift + h, z), (w * 0.55, y0 + lift + h, z), (w, y0 + lift + h * 0.4, z), (w * 0.8, y0 + lift, z)]
    # One is trodden down at the heel.
    heel = 8.6 if s > 0 else 4.8
    m.rings(f, [loop(-14, 5.2, heel * 0.8, 0.8), loop(-9, 8.2, heel), loop(0, 9.2, 11), loop(9, 10.8, 11.6), loop(20, 10.6, 8.8), loop(28, 7.2, 6.6, 1.8), loop(30.4, 3.0, 3.2, 4.8)], "slipper", caps=("slipper", "slipper"), smooth=True)
    if s > 0:
        m.dome(f, "fluff", 5, at=(0, 3.0, 17), turn=rx(-68), n=7)
    m.tube(f, "sole", [(0, -2, -2), (0, 9, -3)], 3.4, 5)

# ---- arms. The right has the rod; the left is a size up, for ears.
arms = {}
for side, s in (("L", 1), ("R", -1)):
    k = 1.0 if s > 0 else 0.86
    a = m.joint("Arm" + side, chest, (s * 18.5, 3, 1), aim((s * 0.55, -0.8, 0.2)))
    b = m.joint("Fore" + side, a, (0, -19, 0), rx(-28))
    h = m.joint("Hand" + side, b, (0, -19, 0), rx(-8))
    arms[side] = a, b, h
    line = [Pin((a, vec((0, 3, 0)), 1)), Pin((a, vec((0, -8, 0)), 1)), Pin((a, vec((0, -18, 0)), 0.5), (b, vec((0, 1, 0)), 0.5)), Pin((b, vec((0, -8, 0)), 1)), Pin((b, vec((0, -16.5, -1)), 1))]
    m.tube(a, "sleeve", line, [3.4, 7.2, 7.8, 8.4, 10.4], 8, up=(0, 0, 1), smooth=True, vs=[0, 0.25, 0.5, 0.75, 1])
    m.tube(b, "cuff", [(0, -9, 0), (0, -16, 0), (0, -19.5, 0)], [5.2, 5.4, 6.2], 7, smooth=True)
    m.tube(h, "mitt", [(0, 2, 0), (0, -3 * k, 0), (0, -9 * k, 0.2), (0, -13.5 * k, 0)], [(3.4, 3.0), (5.6 * k, 3.4 * k), (6.0 * k, 3.4 * k), (4.0 * k, 2.4 * k)], 8, smooth=True, caps=(None, "mitt"))
a, b, h = arms["R"]
curl = m.joint("CurlR", h, (0, -9.5, 1), rx(60))
m.box(curl, "mitt", (0, -4.4, 0), (10, 9, 4.2), taper=(0.92, 1))
m.tube(h, "mitt", [(4.4, -3, 1), (7.0, -7.4, 2.6), (6.2, -11, 5.0)], [2.6, 2.3, 1.6], 6, smooth=True, caps=(None, "mitt"))
# The finger and thumb, each with a thimble on.
h = arms["L"][2]
for name, x, turn, n in (("Finger", -2.4, 0, 1.0), ("Thumb", 5.0, 46, 0.86)):
    f1 = m.joint(name + "1", h, (x, -9 if name == "Finger" else -4.5, 0.6), rz(turn))
    f2 = m.joint(name + "2", f1, (0, -9.5 * n, 0))
    m.tube(f1, "mitt", [(0, 2, 0), (0, -9.5 * n, 0)], [3.0, 2.7], 6, smooth=True)
    m.lathe(f2, "thimble", [(2, 3.5, 3.5), (1.2, 3.6, 3.6), (-7 * n, 3.0, 3.0), (-9.6 * n, 1.7, 1.7)], n=8, smooth=True, caps=(None, "thimble"))
    m.lathe(f2, "glow", [(-3.0, 3.7, 3.7), (-7.2 * n, 3.4, 3.4), (-10.2 * n, 2.0, 2.0)], n=8, mat="glow", caps=(None, "glow"))
m.tube(h, "mitt", [(2.6, -6, 1.4), (3.4, -12, 2.8), (2.2, -15.5, 5.6)], [3.4, 3.2, 2.0], 6, smooth=True, caps=(None, "mitt"))
m.joint("Pinch", h, (1.5, -23, 1))

rod = m.joint("Rod", arms["R"][2], (0, -9, 4.6), rx(90))
m.tube(rod, "rod", [(0, 33, 0), (0, 10, 0), (0, -26, 0)], [1.1, 1.35, 1.7], 6, lengthwise=True, caps=("rod", "rod"), up=(0, 0, 1), smooth=True)
m.lathe(rod, "rim", [(-25, 1.9, 1.9), (-27, 3.0, 3.0), (-30, 2.6, 2.6), (-31.4, 1.0, 1.0)], n=6, smooth=True, caps=(None, "rim"))
# Keys, on the hip it doesn't wear its patch on. Wrapped, so they don't jingle.
keys = m.joint("Keys", belly, (-27.5, -4, 13), rz(-6))
m.tube(keys, "rim", [(2.6 * sin(tau * k / 7), 2.6 * cos(tau * k / 7) - 2.6, 0) for k in range(8)], 0.55, 4, up=(0, 0, 1), smooth=True)
for x, z, l in ((-1.8, -1.2, 11), (0.4, 0.6, 14), (2.2, 0, 9)):
    m.box(keys, "key", (x, -5 - l / 2, z), (2.4, l, 0.9), turn=rz(x * 5))
m.tube(keys, "bands", [(-3, -9, 0), (3.4, -9.6, 0)], [3.0, 3.0], 6, up=(0, 1, 0))

# ---- under the lamp
m.lathe(neck, "cork", [(7, 5.4, 5.4), (5.6, 5.8, 5.8), (4.6, 4.2, 4.2), (0, 4.2, 4.2), (-1.4, 6.4, 6.4), (-4, 6.8, 6.8)], n=8, smooth=False)
m.lathe(head, "clapper", [(22.6, 2.0, 2.0, 0, -0.6), (20.6, 6.4, 6.4), (16, 10.0, 10.0), (10.4, 11.2, 11.2), (5, 9.6, 9.6), (1.6, 5.2, 5.2), (0, 3.6, 3.6)], n=10, smooth=True, caps=("clapper", None))
for s in (1, -1):
    m.dome(head, "muff", 6.2, at=(s * 9.4, 10.5, -0.6), turn=ry(s * 90), n=8, deep=0.7)
m.tube(head, "rim", [(sin(t) * 12, 10.5 + cos(t) * 12.6, -0.6) for t in (-1.5, -0.9, -0.3, 0.3, 0.9, 1.5)], [(1.5, 0.6)] * 6, 4, up=(0, 0, 1), smooth=True)

# ---- the lamp: a drum on its feet, a big eye in front, a chimney
lamp = m.joint("Lamp", head, (0, -3, 0))
Z = dict(mat="lamp")
m.lathe(lamp, "tin", [(30.5, 17.4, 17.4), (28.8, 18.2, 18.2), (27.4, 16.8, 16.8), (4.4, 16.8, 16.8), (3.0, 18.4, 18.4), (0.4, 18.4, 18.4)], n=12, smooth=False, vs=[0, 0.08, 0.14, 0.86, 0.92, 1], **Z)
m.lathe(lamp, "dull", [(0.6, 18.2, 18.2), (3.5, 16.0, 16.0), (16, 15.6, 15.6)], n=12, inside=True, **Z)
m.lathe(lamp, "cap", [(43.6, 3.6, 3.6), (43.2, 6.6, 6.6), (39.4, 7.4, 7.4), (38.6, 4.6, 4.6), (35.8, 5.2, 5.2), (35.2, 9.6, 9.6), (30.2, 17.8, 17.8)], n=12, smooth=False, caps=("cap", None), **Z)
eye = (0, 15.6, 0)
for r0, r1, z0, z1 in ((13.0, 12.4, 13.0, 20.4),):
    loop = lambda r, z: [(r * sin(tau * (k + 0.5) / 12), 15.6 + r * cos(tau * (k + 0.5) / 12), z) for k in range(12)]
    m.rings(lamp, [loop(r0 - 1.6, 11.5), loop(r0, 15), loop(r0, 18.6), loop(r1 + 1.4, 19.0), loop(r1 + 1.4, 21.4), loop(r1 - 1.2, 21.8), loop(r1 - 1.8, 18.6)], "rim", **Z)
m.dome(lamp, "lens", 11.4, at=(0, 15.6, 17.4), n=12, deep=0.42, mat="lens")
# Two lids that close on it, like a pair of tiles.
for name, s in (("LidT", 1), ("LidB", -1)):
    j = m.joint(name, lamp, (0, 15.6, 12), rx(-s * 74))
    rows = []
    for b in (0, 0.55, 1.15, 1.62):
        rows.append([vec((11.0 * sin(t) * cos(b * 0.98), s * 11.6 * sin(b * 0.98), 11.6 * cos(t) * cos(b * 0.98) * 0.95 + 0.6)) for t in (-1.5, -0.9, -0.3, 0.3, 0.9, 1.5)])
    m.grid(j, rows, "dull", smooth=True, flip=s < 0, **Z)
# Carrying hoop at the back, and a hinge with a bit of string through it.
m.tube(lamp, "rim", [(sin(t) * 9, 34 + cos(t) * 13.5, -13) for t in (-1.7, -1.1, -0.4, 0.4, 1.1, 1.7)], 0.9, 5, lengthwise=True, up=(0, 0, 1), smooth=True, **Z)
for y in (9, 23):
    m.box(lamp, "rim", (-17.4, y, 0), (3, 4.6, 6), **Z)
m.joint("Flame", lamp, (0, 15.6, 24))

m.bake(reach=24, strength=0.66, skip=["ArmL", "ForeL", "HandL", "ArmR", "ForeR", "HandR", "Rod", "Finger1", "Finger2", "Thumb1", "Thumb2", "CurlR"])
m.save()
