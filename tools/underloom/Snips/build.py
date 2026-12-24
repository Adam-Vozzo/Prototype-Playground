"""Build the Snips: a bat made of scissors, a metre across. Run with Blender's Python after paint.py."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, Pin, aim, cos, rx, ry, rz, sin, tau, vec

m = Model(__file__)
body = m.joint("Body", None, (0, 22, 0))

# A pincushion with ribs.
rows = [(-15, 2.2, 2.0, 0.4), (-12, 4.2, 3.8, 0.2), (-5, 6.2, 5.8, 0), (2, 6.6, 6.4, 0), (7, 5.2, 5.2, 0.6), (10, 3.2, 3.2, 1.2)]
m.rings(
    body,
    [[vec((w * sin(tau * (k / 9 - 0.5)), y + d * cos(tau * (k / 9 - 0.5)), z)) for k in range(9)] for z, w, d, y in rows],
    "felt",
    vs=[1, 0.85, 0.6, 0.35, 0.12, 0],
    smooth=True,
    caps=("felt", None),
)

# Head: a felt muzzle hung under the pivot of the shears.
head = m.joint("Head", body, (0, 1.6, 9))
skull = [(-2.4, 4.2, 4.0, 0.2), (1.5, 6.6, 5.8, 0), (6, 6.8, 5.6, -0.4), (10, 5.2, 4.2, -1.4), (13, 2.8, 2.4, -2.6)]
ring = lambda z, w, d, y: [vec((w * sin(tau * (k / 10 - 0.5)), y + d * cos(tau * (k / 10 - 0.5)), z)) for k in range(10)]
m.rings(head, [ring(*r) for r in skull[:3]], "felt", vs=[0, 0.25, 0.5], smooth=True)
# The face is painted on flat from the front, where people look, and runs back over the cheeks.
paint = lambda p: (0.5 + p.x / 14.2, 0.46 - (p.y + 0.4) / 11.6)
soft = m.group()
front = [ring(*r) for r in skull[2:]] + [[vec((0, -3.0, 13.9))] * 10]
for a, b in zip(front, front[1:]):
    for k in range(10):
        o = (k + 1) % 10
        pts = [a[k], a[o], b[o], b[k]] if b is not front[-1] else [a[k], a[o], b[k]]
        m.f(head, pts, "face", [paint(p) for p in pts], smooth=soft, flip=True)
for side, s, tile, r in (("L", 1, "horn", 4.2), ("R", -1, "bone", 3.2)):
    eye = m.joint(f"Eye{side}", head, (s * (5.5 if s > 0 else 5.0), 1.0 if s > 0 else 0.6, 8.4 if s > 0 else 9.4), ry(s * 47) @ rx(-8))
    m.dome(eye, tile, r, n=10, deep=0.3, swell=((-0.6, 1.02), (0.55, 1.0), (1.0, 0.84), (0.72, 0.66)))

# The shears lie in one tilted plane: finger bows up and back for ears, blades down and forward for a beak.
pivot = m.joint("Pivot", head, (0, 6.0, 8.0), rx(20))
m.lathe(pivot, "screw", [(2.5, 0.01, 0.01), (2.5, 2.0, 2.0), (1.2, 2.4, 2.4), (-1.4, 2.2, 2.2)], n=8, vs=[0.5, 0.95, 0.97, 1])
m.f(pivot, [vec((2.0 * sin(tau * k / 8), 2.55, 2.0 * cos(tau * k / 8))) for k in range(8)], "screw", [(0.5 + 0.5 * sin(tau * k / 8), 0.5 + 0.5 * cos(tau * k / 8)) for k in range(8)])
for side, s in (("L", 1), ("R", -1)):
    # Blade on this side, bow on the other: that is how shears work. One lies a hair above the other.
    half = m.joint(f"Blade{side}", pivot, (0, 0.45 * s, 0))
    prof = [(-2.0, 2.2, 1.9), (3, 2.7, 0.5), (11, 2.9, 0.1), (20, 2.3, 0.05), (27, 1.4, 0.0), (33, 0.1, 0.0)]
    top, low = [], []
    for z, out, inn in prof:
        t = 0.5 if z < 31 else 0.1
        curve = 0.0002 * z * z * s
        top.append([vec((s * out + curve, 0.0, z)), vec((s * (out * 0.45) + curve, t, z)), vec((-s * inn + curve, 0.08, z))])
        low.append([vec((s * out + curve, 0.0, z)), vec((s * (out * 0.45) + curve, -t, z)), vec((-s * inn + curve, -0.08, z))])
    z01 = [(p[0] + 2) / 35 for p in prof]
    for rows_, f in ((top, s > 0), (low, s < 0)):
        m.grid(half, [[r[k] for r in rows_] for k in range(3)], "blade", us=z01, vs=[0, 0.5, 1], flip=not f)
    edge = [vec((-s * (inn + 0.14) + 0.0002 * z * z * s, 0, z)) for z, _, inn in prof[1:]]
    for lift in (0.6, -0.6):
        m.grid(half, [[p + vec((0, lift, 0)) for p in edge], [p + vec((s * 1.1, lift * 1.15, 0)) for p in edge]], "glow", mat="glow")
    # Shank and bow.
    m.tube(half, "enamel", [(0, 0, -1), (-s * 2.6, 0.2, -5.5), (-s * 4.2, 0.4, -9.5)], [(1.7, 0.9), (1.3, 0.9), (1.4, 1.1)], 5, up=(0, 1, 0))
    centre = vec((-s * 7.4, 0.6, -15.6))
    loop = []
    for k in range(11):
        a = tau * k / 10 + s * 0.4
        w = 1.35 if k % 10 not in (4, 5, 6) else 0.95
        spoke = vec((sin(a) * 0.86, 0, cos(a)))
        c = centre + spoke * 6.9
        loop.append([c + spoke * (w * sin(tau * q / 5)) + vec((0, w * 1.05 * cos(tau * q / 5), 0)) for q in range(5)])
    loop[10] = loop[0]
    m.rings(half, loop, "enamel", smooth=True)

# Wings. Three heddle wires fan out from each wrist; the cloth is held by whatever is nearest.
for side, s in (("L", 1), ("R", -1)):
    arm = m.joint(f"Arm{side}", body, (s * 4.6, 2.2, 3))
    out = lambda x, y, z, s=s: vec((s * x, y, z))
    m.tube(arm, "joint", [out(-1.5, 0, 0), out(1.2, 0, 0.3)], [2.0, 1.7], 5, up=(0, 1, 0), caps=("joint", "joint"))
    m.tube(arm, "wire", [out(0.6, 0, 0.2), out(9, 0.4, 2.2), out(19.6, 0, 4)], [1.0, 0.8, 0.7], 4, up=(0, 1, 0))
    wrist = (s * 20, 0, 4)
    rays = []
    for k, tip in enumerate(((27, 0, 1), (21.5, 0, -14.5), (8, 0, -22.5))):
        f = m.joint(f"Wire{side}{k + 1}", arm, wrist)
        rays.append((f, out(*tip)))
        m.tube(f, "wire", [out(0, 0, 0), out(tip[0] * 0.5, 0.35, tip[2] * 0.5), out(*tip)], [0.62, 0.5, 0.22], 3, up=(0, 1, 0))
    m.lathe(rays[0][0], "joint", [(1.7, 0.3, 0.3), (0.9, 1.7, 1.7), (-0.9, 1.7, 1.7), (-1.7, 0.3, 0.3)], n=6)
    # The thumb is a bent pin.
    m.tube(rays[0][0], "wire", [out(0, 0, 0.8), out(0.6, 0.4, 3.6), out(-0.8, 0.6, 5.4)], [0.6, 0.5, 0.1], 4, up=(0, 1, 0))

    along = lambda j, p, k: Pin((j, p * k + vec((0, 0.1, 0)), 1))
    between = lambda a, b, k, t, inset: Pin((a[0], a[1] * k * inset, 1 - t), (b[0], b[1] * k * inset, t))
    f1, f2, f3 = rays
    # Between wires: from the wrist out to a scalloped hem.
    for a, b, u0, u1 in ((f1, f2, 1.0, 0.72), (f2, f3, 0.72, 0.42)):
        grid = []
        for k in (0.02, 0.36, 0.7, 1.0):
            grid.append([along(*a, k), between(a, b, k, 0.5, 0.97 if k < 0.9 else 0.84), along(*b, k)])
        m.grid(arm, grid, "linen", us=[u0, (u0 + u1) / 2, u1], vs=[0, 0.36, 0.7, 1], smooth=True)
    # Between the last wire and the ribs.
    inner = []
    for k in (0, 0.36, 0.7, 1.0):
        hip = vec((s * (4.4 - 1.6 * k), 2.0 - 1.2 * k, 3 - 17.5 * k))
        last = along(*f3, max(k, 0.02))
        q = body.world.inverted() @ m.place(arm, last)[0]
        a = arm.world.inverted() @ body.world
        mid = lambda t, dip: Pin((body, hip + (q - hip) * t * dip, 1 - t), (f3[0], f3[0].world.inverted() @ (body.world @ (hip + (q - hip) * t * dip)), t))
        inner.append([last, mid(0.62, 1.0 if k < 0.9 else 0.96), mid(0.3, 1.0), Pin((body, hip, 1))])
    m.grid(body, inner, "linen", us=[0.42, 0.26, 0.12, 0.0], vs=[0, 0.36, 0.7, 1], smooth=True)

    # Clothes pegs for feet.
    leg = m.joint(f"Leg{side}", body, (s * 2.6, -0.6, -13), aim((0, 0, -1), (0, 1, 0)))
    m.tube(leg, "joint", [(0, 1.2, 0), (0, -1, 0), (0, -2.4, 0)], [1.0, 1.3, 0.8], 5, caps=("joint", "joint"))
    peg = m.joint(f"Peg{side}", leg, (0, -2, 0))
    for d in (1, -1):
        jaw = m.joint(f"Prong{side}{'A' if d > 0 else 'B'}", peg, (0, -2.4, 0))
        m.box(jaw, "peg", (0, -1.4, d * 0.72), (1.9, 7.6, 1.15), rx(d * 5), taper=(1, 0.8))
    m.lathe(peg, "wire", [(1.15, 0.85, 0.85), (-1.15, 0.85, 0.85)], n=6, at=(0, -2.2, 0), turn=rz(90), caps=("wire", "wire"))

# A tailor's tape, for a tail.
t1 = m.joint("Tail1", body, (0, 1.2, -14.5), aim((0, 0, -1), (0, 1, 0)))
t2 = m.joint("Tail2", t1, (0, -11, 0), rz(12))
t3 = m.joint("Tail3", t2, (0, -11, 0), rz(-20))
strip = [Pin((t1, (0, 1, 0), 1)), Pin((t1, (0, -5.5, 0), 1)), Pin((t1, (0, -11, 0), 1), (t2, (0, 0, 0), 1)), Pin((t2, (0, -5.5, 0), 1)), Pin((t2, (0, -11, 0), 1), (t3, (0, 0, 0), 1)), Pin((t3, (0, -5.5, 0), 1)), Pin((t3, (0, -10.5, 0), 1))]
m.grid(t1, [[p.moved(vec((-1.25, 0, 0))) for p in strip], [p.moved(vec((1.25, 0, 0))) for p in strip]], "tape", smooth=True)

m.joint("Grip", body, (0, -0.6, -22))
loose = [j.name for j in m.joints if j.name[:3] in ("Arm", "Wir", "Leg", "Peg", "Pro", "Tai")]
m.bake(reach=12, strength=0.62, floor=False, skip=loose)
m.save()
