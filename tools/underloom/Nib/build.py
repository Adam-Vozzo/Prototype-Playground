"""Build the Nib: a thimble on two worried feet. 35 cm to the crown. Run with Blender's Python after paint.py."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, Pin, aim, cos, rx, ry, rz, sin, tau, vec

m = Model(__file__)
body = m.joint("Body", None, (0, 14, 0))

# One soft sack for head and body. Its front half is the face.
rows = [(-6.4, 2.6, 2.4, 0.8), (-5.2, 6.4, 6.0, 0.9), (-2.2, 9.1, 8.6, 1), (1.2, 9.5, 9.0, 1), (4.6, 8.6, 8.1, 0.95), (8.4, 6.2, 5.8, 0.7)]
sack = []
for y, w, d, _ in rows:
    # Cheeks: fuller at the front low down, flatter where the eyes sit.
    sack.append([vec((w * sin(tau * (k / 12 - 0.5)), y, d * cos(tau * (k / 12 - 0.5)) + (0.7 if y < 0 else 0))) for k in range(12)])
m.rings(
    body,
    sack,
    "face",
    parts=[("hide", 0, 3, 0, 0.5), ("face", 3, 9, 0.02, 0.98), ("hide", 9, 12, 0.5, 1)],
    vs=[1, 0.95, 0.74, 0.46, 0.18, 0],
    light=[r[3] for r in rows],
    smooth=True,
    caps=("hide", None),
)

# The thimble sits tipped back so the face can look out. It has a real lip and an inside.
hat = m.joint("Thimble", body, (0, 6.2, -0.8), rx(-11))
m.lathe(
    hat,
    "thimble",
    [(15.6, 0.6, 0.6), (15.4, 3.6, 3.6, 0.1), (14.2, 6.6, 6.5), (11.0, 8.1, 8.0), (4.0, 9.9, 9.8), (0.6, 10.9, 10.8), (-0.9, 12.0, 11.9), (-1.9, 11.8, 11.7), (-2.0, 10.9, 10.8)],
    n=14,
    vs=[0, 0.04, 0.12, 0.28, 0.68, 0.88, 0.93, 0.98, 1],
    smooth=True,
)
m.lathe(hat, "inside", [(-2.0, 10.9, 10.8), (2.5, 9.6, 9.5), (6, 8.8, 8.7)], n=14, inside=True)

for side, s in (("L", 1), ("R", -1)):
    # Big wet eyes with a heavy lid that tilts up in the middle: worry, permanently.
    socket = ry(s * 24)
    eye = m.joint(f"Eye{side}", body, (s * 4.9, 1.7, 7.0), socket)
    m.dome(eye, "eye", 3.1, n=10, deep=0.72)
    lid = m.joint(f"Lid{side}", body, (s * 4.9, 1.7, 7.0), socket @ rz(-s * 13))
    hood = []
    for k, (y, z) in enumerate(((1.75, 2.6), (2.7, 2.2), (3.4, 0.9), (3.7, -0.6))):
        r = (3.2, 2.7, 2.0, 1.6)[k]
        hood.append([(r * sin(tau * (i / 6 - 0.5) / 2.1), y - 0.25 * abs(i - 3), z * cos(tau * (i / 6 - 0.5) / 2.6)) for i in range(7)])
    m.grid(lid, hood, "lid", vs=[1, 0.6, 0.3, 0], smooth=True)

    # Lop ears of felt, sewn under the rim.
    root = m.joint(f"Ear{side}1", hat, (s * 10.6, -0.4, -0.8), aim((s * 0.62, -0.75, -0.16), (0.25 * s, 0.35, 1)))
    tip = m.joint(f"Ear{side}2", root, (0, -6, 0), rx(6) @ rz(-s * 20))
    leaf = [(root, 0.6, 1.6, 0.8), (root, -3, 2.9, 1.1), (root, -6, 3.3, 1.0), (tip, -3, 3.1, 0.8), (tip, -7.4, 2.2, 0.4)]
    for face, tile, z in ((1, "earin", 0.35), (-1, "ear", -0.35)):
        grid = []
        for k, (j, y, w, cup) in enumerate(leaf):
            row = []
            for x in (-1, 0, 1):
                p = vec((x * w, y + (0.8 * abs(x) if k == 4 else 0), z - cup * (abs(x) - 0.5) * -1.0 - 0.4 * (x == 0)))
                row.append(Pin((root, p, 1), (tip, p - vec((0, -6, 0)), 1)) if k == 2 else Pin((j, p, 1)))
            grid.append(row)
        m.grid(root, grid, tile, smooth=True, flip=face < 0)

    # Arms that only just meet in front: good for wringing.
    arm = m.joint(f"Arm{side}", body, (s * 8.0, -1.6, 4.4), aim((s * 0.5, -0.75, 0.6), (s, -0.4, 0)))
    m.tube(arm, "limb", [(0, 0.8, 0), (0, -1.8, 0), (0, -4.2, 0)], [1.3, 1.15, 0.8], 5, caps=("limb", None))
    fore = m.joint(f"Fore{side}", arm, (0, -4.4, 0), rx(70))
    m.tube(fore, "joint", [(0, 0.7, 0), (0, -0.7, 0)], [1.0, 1.0], 5, caps=("joint", "joint"))
    m.tube(fore, "limb", [(0, -0.4, 0), (0, -3.6, 0)], [0.8, 1.05], 5)
    hand = m.joint(f"Hand{side}", fore, (0, -4.4, 0))
    for k, a in enumerate((-26, 0, 26)):
        d = rz(a) @ vec((0, -1, 0))
        o = vec((0, 1.0, 0))
        m.tube(hand, "claw", [o + d * 0.1, o + d * (2.1 if k != 1 else 2.6)], [0.6, 0.22], 4)

    # Legs. Knees dark, shins short, feet twice the size they ought to be.
    thigh = m.joint(f"Thigh{side}", body, (s * 4.8, -3.4, 0), aim((s * 0.12, -0.75, 0.62)))
    m.tube(thigh, "limb", [(0, 1.2, 0), (0, -2.0, 0), (0, -5.6, 0)], [(2.6, 2.9), (2.3, 2.5), 1.3], 6, caps=("hide", None))
    shin = m.joint(f"Shin{side}", thigh, (0, -6, 0), rx(86))
    m.tube(shin, "joint", [(0, 1.3, 0), (0, 0, 0), (0, -1.5, 0)], [0.9, 1.6, 1.0], 6, caps=("joint", "joint"))
    m.tube(shin, "limb", [(0, -1.0, 0), (0, -5.0, 0)], [1.1, 0.95], 6)
    # The foot's own frame is level: +Z runs heel to toe, whatever the shin does.
    level = shin.world.to_3x3().inverted().to_4x4()
    foot = m.joint(f"Foot{side}", shin, (0, -6, 0), level @ ry(-s * 7))
    m.tube(foot, "joint", [(0, 1.0, 0), (0, -0.6, 0)], [1.35, 1.6], 6, caps=("joint", None))
    top = -0.1
    last = [(-4.2, 1.5, 1.3), (-2.6, 2.3, 1.9), (0.6, 2.2, 2.1), (4.2, 3.0, 1.9), (6.0, 3.5, 1.7)]
    sole = -2.0
    ring = lambda z, w, h: [(-w, sole, z), (-w * 1.02, sole + h * 0.5, z), (-w * 0.5, sole + h, z), (w * 0.5, sole + h, z), (w * 1.02, sole + h * 0.5, z), (w, sole, z)]
    rs = [ring(z, w, h) for z, w, h in last]
    ups = [[p for p in r] for r in rs]
    m.grid(foot, ups, "foot", vs=[0, 0.1, 0.32, 0.55, 0.68], smooth=True)
    m.grid(foot, [[r[0], r[5]] for r in rs], "sole", vs=[0, 0.1, 0.32, 0.55, 0.68], flip=True)
    m.f(foot, rs[0], "foot", [(0, 0), (0, 0.1), (0.3, 0.1), (0.7, 0.1), (1, 0.1), (1, 0)], flip=True)
    toe = m.joint(f"Toe{side}", foot, (0, -1.2, 5.8))
    base = vec((0, 1.2, -5.8))
    for k, (x, w, z) in enumerate(((-2.35, 1.35, 9.6), (0, 1.5, 11.2), (2.35, 1.35, 9.6))):
        a = [vec(p) + base for p in ((x - w, sole, 5.8), (x - w, sole + 1.0, 5.8), (x, sole + 1.75, 5.8), (x + w, sole + 1.0, 5.8), (x + w, sole, 5.8))]
        b = [vec(p) + base for p in ((x - w * 0.9, sole, z - 1.2), (x - w * 0.9, sole + 0.9, z - 1.4), (x, sole + 1.5, z - 1.3), (x + w * 0.9, sole + 0.9, z - 1.4), (x + w * 0.9, sole, z - 1.2))]
        c = [vec((x, sole + 0.45, z)) + base] * 5
        m.grid(toe, [a, b, c], "foot", us=[k / 3 + 0.02, k / 3 + 0.08, k / 3 + 0.16, k / 3 + 0.25, k / 3 + 0.31], vs=[0.66, 0.92, 1], smooth=True)
        m.f(toe, [a[0], b[0], c[0], b[4], a[4]], "sole", [(0.2, 0.6), (0.2, 0.9), (0.5, 1), (0.8, 0.9), (0.8, 0.6)])

# The tail is a frayed end somebody knotted and forgot.
t1 = m.joint("Tail1", body, (0, -3.2, -8.0), aim((0, -0.1, -1), (0, 1, 0)))
m.tube(t1, "thread", [(0, 1, 0), (0, -3.6, 0)], [0.7, 0.6], 5)
t2 = m.joint("Tail2", t1, (0, -3.6, 0), rx(-38))
m.tube(t2, "joint", [(0, 0.9, 0), (0, 0, 0), (0, -0.9, 0)], [0.6, 1.25, 0.8], 5)
for a in (0, 60, 120):
    d = ry(a)
    m.grid(t2, [[d @ vec((-0.7, -0.4, 0)), d @ vec((0.7, -0.4, 0))], [d @ vec((-1.9, -6.2, 0)), d @ vec((1.9, -6.2, 0))]], "tassel")
m.joint("Mouth", body, (0, -3.4, 10.2))
m.joint("Look", body, (0, 1.7, 8))

m.bake(reach=9, strength=0.7, skip=("EarL1", "EarL2", "EarR1", "EarR2"))
m.save()
