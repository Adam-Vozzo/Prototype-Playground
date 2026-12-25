"""Build the Chorister: perfectly round, which it owes to never letting anything out."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, cos, rx, ry, rz, sin, tau, vec

m = Model(__file__)
R = 11.5
body = m.joint("Body", None, (0, 15.5, 0))
ball = lambda b, k=1.0: (R * k * cos(b * tau / 2), R * k * sin(b * tau / 2), R * k * sin(b * tau / 2))
g = m.group()
CROWN = [0.02, 0.13, 0.26, 0.4, 0.55]
COAT = [0.52, 0.66, 0.8, 0.98]
m.lathe(body, "crown", [ball(b) for b in CROWN], n=12, vs=[b / 0.56 for b in CROWN], smooth=g)
m.lathe(body, "cassock", [ball(b, 1.015) for b in COAT], n=12, vs=[(b - 0.5) / 0.5 for b in COAT], smooth=g)
# The ruff tips forward, so there is always a face in it.
tip = rx(9)
m.lathe(body, "ruff", [(-1.4, R * 0.94, R * 0.94), (-0.2, R * 1.24, R * 1.24), (-1.5, R * 1.4, R * 1.4)], n=14, turn=tip, vs=[0, 0.5, 1], smooth=True)
for side, s in (("L", 1), ("R", -1)):
    a = s * 43
    at = ry(a) @ rx(-17) @ vec((0, 0, R * 0.95))
    eye = m.joint(f"Eye{side}", body, tuple(at), ry(a) @ rx(-17))
    m.dome(eye, "eye", 2.0, n=7, deep=0.55, swell=((0, 1), (0.6, 0.8), (0.95, 0.35)))
# Two reeds that meet in a point. Behind them, when they part, the whole inside of the bird.
mouth = m.joint("Mouth", body, tuple(rx(-9) @ vec((0, 0, R * 0.95))), rx(-9))
m.dome(mouth, "throat", 2.6, at=(0, 0, -0.6), n=8, deep=0.25, swell=((0, 1), (0.9, 0.72)))
for name, k in (("Upper", 1), ("Lower", -1)):
    j = m.joint(name, mouth, (0, 0, 0.2))
    w = 3.3 if k > 0 else 2.9
    base = [vec((w * sin(t * tau / 4), k * w * 0.62 * cos(t * tau / 4), 0)) for t in (-1, -0.5, 0, 0.5, 1)]
    end = vec((0, 0, 5.6 if k > 0 else 5.0))
    for a, b in zip(base, base[1:]):
        m.f(j, [a, b, end], "reed", [(0.1, 0.9), (0.9, 0.9), (0.5, 0.05)], flip=k < 0)
    m.f(j, [base[0], base[2], base[4], end], "reed", [(0, 0.2), (0.5, 0.1), (1, 0.2), (0.5, 0.05)], light=0.5, flip=k > 0)
for side, s in (("L", 1), ("R", -1)):
    w = m.joint(f"Wing{side}", body, (s * R * 0.96, -2.4, -0.5))
    tip_ = m.joint(f"Cuff{side}", w, (s * 6, 0, 0))
    row = lambda x, lead, trail, y: [vec((s * x, y, lead)), vec((s * x, y + 0.9, (lead + trail) / 2)), vec((s * x, y, trail))]
    m.grid(w, [row(0, 3, -3, 0), row(6.4, 4.2, -5, 0.6)], "sleeve", us=[0, 0.5, 1], vs=[0, 0.55], smooth=True, flip=s > 0)
    m.grid(tip_, [row(0, 4.2, -5, 0.6), row(6, 2.4, -6, 0)], "sleeve", us=[0, 0.5, 1], vs=[0.5, 1], smooth=True, flip=s > 0)
    leg = m.joint(f"Leg{side}", body, (s * 3.6, -R * 0.9, 0.6))
    m.tube(leg, "wire", [(0, 1, 0), (0, -4.0, 0.2)], [0.5, 0.42], 3)
    foot = m.joint(f"Foot{side}", leg, (0, -4.0, 0.2))
    for a in (-32, 0, 32, 180):
        d = ry(a) @ vec((0, 0, 3.2 if a != 180 else 2.0))
        m.tube(foot, "wire", [(0, 0, 0), tuple(d * 0.6 + vec((0, 0.35, 0))), tuple(d + vec((0, -0.8, 0)))], [0.42, 0.38, 0.12], 3)
tail = m.joint("Tail", body, (0, -2.5, -R * 0.93), rx(38))
for a in (-24, 0, 24):
    t = rz(0) @ ry(a)
    pts = [vec((x, 0.25 * k, -z)) for z, k in ((0, 0), (8.5 if a == 0 else 7.2, 1)) for x in (-1.9, 1.9)]
    q = [t @ p for p in pts]
    m.f(tail, [q[0], q[2], q[3], q[1]], "tail", [(0, 0), (0, 1), (1, 1), (1, 0)])
# The loose end. Every one of them has been told not to pull it.
curl = m.joint("Tuft", body, (0.8, R * 0.97, 0.6), rz(-12))
pts = [vec((1.7 * sin(t * 5.2) * t * 1.4, 5.4 * t, 1.7 * (1 - cos(t * 5.2)) * t)) for t in (0, 0.25, 0.5, 0.75, 1.0)]
m.tube(curl, "yarn", [tuple(p) for p in pts], [0.62, 0.6, 0.55, 0.5, 0.32], 3)
m.joint("Grip", body, (0, -R, 0))
m.bake(reach=14, strength=0.5, floor=False, skip=[j.name for j in m.joints if j.name[:4] in ("Wing", "Cuff", "Uppe", "Lowe")])
m.save()
