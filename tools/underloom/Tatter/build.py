"""Build the Tatter: a tied-up bundle with a coat button for a face. 90 cm to the ends of its knot. Run with Blender's Python after paint.py.

Its rags are meshes of their own (hoodA, hoodB, capeA, capeB): the game shows one of each, so four outfits come out of one file.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, Pin, aim, cos, mix, pi, rx, ry, rz, sin, tau, vec

m = Model(__file__)
body = m.joint("Body", None, (0, 26, 0))
chest = m.joint("Chest", body, (0, 12, 0))
head = m.joint("Head", chest, (0, 11, 1), rx(4))

# A shirt, pear-shaped, tied at the middle with somebody's garter.
m.lathe(body, "shirt", [(-9, 4, 3.6, 0, 0, 0.6), (-7.5, 9.6, 8.8, 0, 0, 0.8), (-1, 10.4, 9.6, 0, 0.6), (6, 8.6, 7.6), (9, 7.6, 6.6)], n=10, smooth=True, caps=("shirt", None))
m.lathe(body, "tassel", [(6.4, 8.9, 7.9), (8.4, 8.4, 7.5)], n=10, vs=[0, 0.25])
m.lathe(chest, "shirt", [(-4, 7.8, 6.8), (3, 8.2, 6.4), (8, 6.4, 5.2), (11, 3.4, 3.4)], n=10, smooth=True)

# ---- the head: cloth drawn up round nothing much, and tied.
rows = [(-3.5, 3.4, 3.4, 0, 0, 0.6), (-1, 7.6, 7.4, 0, 0, 0.75), (4, 11.4, 10.6, 0, 0, 0.95), (11, 12.6, 11.4, 0, -0.4), (17, 10.4, 9.4, 0, -1), (21.5, 5.4, 5, 0, -1.4, 0.9), (23.5, 2.6, 2.6, 0, -1.6, 0.7), (25.5, 3.4, 3.2, 0, -1.6, 0.9)]


def drawn(p, i, a):
    """Gathers running up to the knot."""
    k = 1 + (0.055 if i > 2 else 0.03) * cos(a * 6)
    # Flat in front, where the button is sewn on.
    return (p[0] * k, p[1], min(p[2] * k, 7.0) if i < 5 else p[2] * k)


for cut in "AB":
    m.lathe(head, "hood" + cut, rows, n=12, warp=drawn, smooth=True, repeat=2, mat="hood" + cut)
m.lathe(head, "tassel", [(22.6, 3.3, 3.3, 0, -1.5), (24.4, 3.2, 3.2, 0, -1.6)], n=8, vs=[0, 0.25])

# The button stands off the cloth a little. Its holes are holes: the eyes go about behind them.
face = m.joint("Button", head, (0, 9.6, 9.7), rx(3))
R = 10.6
disc = [(R * sin(tau * k / 16), R * cos(tau * k / 16)) for k in range(16)]
uv = [(0.5 + 0.49 * x / R, 0.5 - 0.49 * y / R) for x, y in disc]
m.f(face, [(x, y, 1.2) for x, y in disc][::-1], "button", uv[::-1], smooth=0)
m.f(face, [(x, y, -0.9) for x, y in disc], "button", uv, light=0.6)
for k in range(16):
    (x0, y0), (x1, y1) = disc[k], disc[(k + 1) % 16]
    m.f(face, [(x0, y0, 1.2), (x0, y0, -0.9), (x1, y1, -0.9), (x1, y1, 1.2)], "button", [(0.1, 0.02), (0.1, 0.06), (0.2, 0.06), (0.2, 0.02)], light=0.8)
well = [(8.6 * sin(tau * k / 10), 8.2 * cos(tau * k / 10)) for k in range(10)]
m.f(face, [(x, y, -2.6) for x, y in well][::-1], "dark", [(0.5 + x / 20, 0.5 - y / 20) for x, y in well][::-1])
m.rings(face, [[(x, y, -0.95) for x, y in well], [(x, y, -2.6) for x, y in well]], "dark", inside=True)
for side, s in (("L", 1), ("R", -1)):
    eye = m.joint("Eye" + side, face, (s * 3.28, 2.9, -0.6))
    m.dome(eye, "eye", 2.05, n=8, deep=0.5)

# Two ends of the knot. They stand up for a friend and lie down for a stranger.
for side, s in (("L", 1), ("R", -1)):
    root = m.joint(f"Knot{side}1", head, (s * 1.6, 24.6, -1.6), aim((s * 0.62, 0.78, -0.12), (s * 0.3, 0, 1)))
    tip = m.joint(f"Knot{side}2", root, (0, -7.5, 0), rz(s * 20) @ rx(8))
    long = 1.0 if s > 0 else 0.82
    leaf = [(root, 0.6, 1.3, 1.2), (root, -3.6, 3.0, 1.2), (root, -7.5, 4.0, 1.0), (tip, -3.6 * long, 4.1, 0.7), (tip, -9.6 * long, 3.0, 0.2)]
    for cut in "AB":
        grid = []
        for k, (j, y, w, cup) in enumerate(leaf):
            row = []
            for x in (-1, 0, 1):
                p = vec((x * w, y, cup * (1 - abs(x)) * 1.2))
                row.append(Pin((root, p, 1), (tip, tip.local.inverted() @ p, 1)) if k == 2 else Pin((j, p, 1)))
            grid.append(row)
        m.grid(root, grid, "knot" + cut, smooth=True, flip=s < 0, mat="hood" + cut)

# ---- the cape: open in front, longer on one side, frayed all round.
cape = m.joint("Cape", chest, (0, 9, 0))
hems = []
for name, a in (("FL", 62), ("BL", 145), ("BR", 215), ("FR", 298)):
    t = a * pi / 180
    d = vec((sin(t), 0, cos(t)))
    hems.append((a, m.joint("Hem" + name, cape, d * 9.5 + vec((0, -10, 0)), aim((d.x * 0.3, -1, d.z * 0.3), (0, 0, 1)))))


def weigh(a, down):
    """Who holds the cloth at this bearing, this far down."""
    k = max(0.0, min(1.0, (down - 8) / 13))
    out = [(cape, 1 - k)]
    for b, j in hems:
        near = max(0.0, 1 - abs(a - b) / 84)
        if near and k:
            out.append((j, k * near + 1e-4))
    return [(j, w) for j, w in out if w > 1e-3]


for cut in "AB":
    rowsets = []
    for down, w, d in ((0, 4.6, 4.4), (2.2, 8.8, 6.6), (6, 12, 8.2), (12, 13.2, 10), (20, 14.6, 12), (29, 16.6, 14.4)):
        row = []
        for k in range(13):
            a = mix(38, 322, k / 12)
            t = a * pi / 180
            # Left side hangs lower; deep folds near the hem.
            fold = 1 + 0.07 * (down / 29) * cos(k * pi)
            drop = down * (1.0 + 0.16 * sin(t)) if down > 6 else down
            p = vec((w * fold * sin(t), -drop, d * fold * cos(t) - (0.8 if down > 2 else 0)))
            row.append(Pin(*((j, j.world.inverted() @ (cape.world @ p), wt) for j, wt in weigh(a, down))))
        rowsets.append(row)
    vs = [0, 0.09, 0.22, 0.42, 0.7, 1]
    m.grid(cape, rowsets, "cape" + cut, vs=vs, smooth=True, flip=True, mat="cape" + cut)
# A lace cuff for a ruff, worn at a tilt. One Tatter in three has one.
ruff = m.joint("Ruff", chest, (0, 9.5, 0.6), rx(8) @ rz(-7))
m.lathe(ruff, "lace", [(2.6, 5.0, 5.0), (1.4, 9.5, 9.2), (-2.4, 13.4, 12.2, 0, 0.6)], n=16, repeat=2, warp=lambda p, i, a: (p[0], p[1] + 0.8 * i * cos(a * 8), p[2]))

# ---- limbs. The arms were made for somebody else.
for side, s in (("L", 1), ("R", -1)):
    arm = m.joint("Arm" + side, chest, (s * 7.4, 6, 0.4), aim((s * 0.45, -1, 0.1)))
    m.tube(arm, "wound", [(0, 1.5, 0), (0, -3, 0), (0, -9, 0), (0, -15, 0)], [2.6, 2.7, 2.1, 1.7], 6, vs=[0, 0.15, 0.55, 1], caps=("wound", None), smooth=True)
    fore = m.joint("Fore" + side, arm, (0, -15, 0), rx(-38))
    m.tube(fore, "wound", [(0, 1.2, 0), (0, -2, 0), (0, -9, 0), (0, -14, 0)], [1.7, 1.9, 2.1, 1.7], 6, vs=[0, 0.15, 0.6, 1], caps=("wound", None), smooth=True)
    hand = m.joint("Hand" + side, fore, (0, -15, 0))
    m.tube(hand, "mitt", [(0, 1.6, 0), (0, 0.4, 0), (0, -2.4, 0.2), (0, -4.2, 0.4)], [(2.3, 2.4), (2.0, 2.2), (1.7, 2.7), (1.3, 2.3)], 6, caps=("mitt", "mitt"), smooth=True)
    # Three fingers and a thumb, half shut on whatever is going.
    for k, z in enumerate((-1.5, 0.3, 2.1)):
        n = (3.6, 4.4, 3.9)[k]
        m.tube(hand, "mitt", [(0, -3.4, z), (-s * 0.5, -3.4 - n * 0.55, z * 1.15), (-s * 1.9, -3.4 - n, z * 1.2)], [0.95, 0.85, 0.5], 4, smooth=True)
    m.tube(hand, "mitt", [(-s * 0.6, -0.8, 2.0), (-s * 1.5, -2.8, 3.6), (-s * 2.6, -4.6, 3.4)], [0.9, 0.85, 0.5], 4, smooth=True)

    thigh = m.joint("Thigh" + side, body, (s * 5.2, -3.4, 0), aim((s * 0.12, -0.92, 0.36)))
    m.tube(thigh, "wound", [(0, 1.5, 0), (0, -4, 0), (0, -10.6, 0)], [(3.6, 3.8), 3.1, 2.3], 6, smooth=True)
    shin = m.joint("Shin" + side, thigh, (0, -10.6, 0), rx(44))
    m.tube(shin, "wound", [(0, 1.2, 0), (0, -2, 0), (0, -9.6, 0)], [2.2, 2.6, 2.0], 6, smooth=True)
    level = shin.world.to_3x3().inverted().to_4x4()
    foot = m.joint("Foot" + side, shin, (0, -10.6, 0), level @ ry(s * 14))
    # Shoes of sacking, tied on. The left one is a size larger.
    g = 1.12 if s > 0 else 1.0
    ring = lambda z, w, h, y=-2.6: [(-w, y, z), (-w * 1.05, y + h * 0.5, z), (-w * 0.55, y + h, z), (w * 0.55, y + h, z), (w * 1.05, y + h * 0.5, z), (w, y, z)]
    rs = [ring(z * g, w * g, h) for z, w, h in ((-4.6, 1.6, 2.2), (-3.2, 2.9, 4.6), (0.4, 3.1, 5.2), (4.4, 3.6, 3.7), (7.8, 3.3, 3.0), (9.6, 1.9, 1.7))]
    m.rings(foot, rs, "shoe", caps=("shoe", "shoe"), smooth=True)
    m.tube(foot, "tassel", [(0, 3.6, 0.2), (0, 1.8, 0.2)], [2.7, 3.1], 6, vs=[0, 0.25], smooth=True)

# ---- what it carries. A bobbin on its back for a hamper, wound with rag to trade.
pack = m.joint("Pack", chest, (0, -1.5, -15.5), rz(90) @ rx(8))
for y in (-9.5, 9.5):
    m.lathe(pack, "end", [(y - 0.9, 6.8, 6.8), (y + 0.9, 6.8, 6.8)], n=10, caps=("end", "end"), vs=[0.3, 0.5])
m.lathe(pack, "rags", [(-8.6, 3.4, 3.4), (-7.6, 5.0, 5.0), (0, 5.7, 5.7), (7.2, 4.7, 4.7), (8.6, 3.2, 3.2)], n=8, smooth=True)
m.tube(pack, "wood", [(0, -13, 0), (0, 13, 0)], [1.5, 1.5], 6, lengthwise=True, caps=("end", "end"))


def needle(j, turn, at, glow=False):
    """A darning needle, eye end down."""
    p = lambda y: turn @ vec((0, y, 0)) + vec(at)
    if glow:
        m.tube(j, "glow", [p(28), p(34), p(44.4)], [1.15, 1.0, 0.12], 5, mat="glow", up=(1, 0, 0))
        return
    m.tube(j, "steel", [p(-24), p(-16), p(10), p(34), p(44)], [0.75, 0.95, 0.95, 0.75, 0.1], 5, lengthwise=True, up=(1, 0, 0))
    # The eye is a loop, with a bit of the last thread in it.
    ring = [p(-24) + turn @ vec((1.3 * sin(tau * k / 6), -2.6 + 2.8 * cos(tau * k / 6), 0)) for k in range(7)]
    m.tube(j, "steel", ring, 0.5, 4, lengthwise=True, up=turn @ vec((0, 0, 1)))
    for a in (0, 90):
        d = turn @ ry(a)
        m.grid(j, [[d @ vec((-0.5, -25.6, 0)) + vec(at), d @ vec((0.5, -25.6, 0)) + vec(at)], [d @ vec((-1.7, -33, 0)) + vec(at), d @ vec((1.7, -33, 0)) + vec(at)]], "tassel")


hand = next(j for j in m.joints if j.name == "HandR")
spear = m.joint("Spear", hand, (0.8, -3.6, 0.6))
needle(spear, rx(90), (0, 0, 0))
needle(spear, rx(90), (0, 0, 0), glow=True)
stow = m.joint("Stow", chest, (3, 0, -10.6), rz(-34) @ rx(-7))
needle(stow, rx(0), (0, 0, 0))

m.joint("Mouth", chest, (0, -2, 17))
m.joint("Look", face, (0, 2.8, 0))
m.bake(reach=16, strength=0.68, skip=("Spear", "Stow", "KnotL1", "KnotL2", "KnotR1", "KnotR2", "ArmL", "ArmR", "ForeL", "ForeR", "HandL", "HandR"))
# The eyes are lamps in a cupboard: whatever shade the button throws, they keep their own light.
lit = {j.index for j in m.joints if j.name.startswith("Eye")}
m.shade = [1.0 if c[3][0][0] in lit else k for c, k in zip(m.corners, m.shade)]
m.save()
