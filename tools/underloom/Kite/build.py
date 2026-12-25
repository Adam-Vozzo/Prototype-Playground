"""Build the Kite: five metres of cloth on four sticks, a tail with bows on, and a stick to hold the string by."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, Pin, cos, rx, ry, rz, sin, tau, vec

m = Model(__file__)
body = m.joint("Body", None, (0, 0, 0))
neck = m.joint("Neck", body, (0, 0, 92))
# The middle, puffed up a little between the spars.
rows = []
for z in (112, 70, 20, -40, -95, -140):
    w = 28 if z > -100 else 14
    rows.append([vec((x * w, 5 * (1 - x * x) + 2, z)) for x in (-1, -0.45, 0, 0.45, 1)])
m.grid(body, rows, "back", vs=[0, 0.17, 0.37, 0.6, 0.82, 1], smooth=True, flip=True)
m.tube(body, "spar", [(0, 8.5, 122), (0, 9.5, 0), (0, 5, -146)], [2.0, 2.6, 1.6], 5)
m.tube(body, "spar", [(-34, 6, 48), (0, 10, 50), (34, 6, 48)], [2.0, 2.4, 2.0], 5)
# What everything is tied to, underneath, with two feet it is not proud of.
m.lathe(body, "twine", [(-13, 0.8, 0.8), (-9, 5, 5), (-3, 6.4, 6.4), (2, 3, 3)], n=7, at=(0, 0, 14), smooth=True, caps=("twine", None))
for s in (1, -1):
    m.tube(body, "spar", [(s * 12, 1, -28), (s * 15, -14, -36), (s * 15, -20, -26)], [1.8, 1.4, 0.4], 4)

# A head like the end of an envelope.
prof = [(0, 27), (16, 33), (34, 27), (50, 12), (58, 2)]
for up, h in ((1, 9), (-1, -7)):
    g = [[vec((x * w, h * (1 - x * x) * (1 - (z / 62) ** 2) + 1.5, z)) for x in (-1, -0.5, 0, 0.5, 1)] for z, w in prof]
    m.grid(neck, g, "face", vs=[0, 0.28, 0.58, 0.86, 1], smooth=True, flip=up > 0)
m.f(neck, [(-7, 3, 50), (0, 7, 50), (7, 3, 50), (0, -5, 74)], "beak", [(0, 0), (0.5, 0), (1, 0), (0.5, 1)], flip=True)
m.f(neck, [(-7, 2, 50), (0, -4, 50), (7, 2, 50), (0, -5, 74)], "beak", [(0, 0.3), (0.5, 0.5), (1, 0.3), (0.5, 1)])
for side, s in (("L", 1), ("R", -1)):
    # You can see its eyes from above and from below. It has never decided which way up it is.
    for up in (1, -1):
        c = vec((s * 19, (9.4 if up > 0 else -5.6), 21))
        ring = [c + vec((8.6 * sin(k * tau / 8), -s * 8.6 * sin(k * tau / 8) * 0.16 * up, 8.6 * cos(k * tau / 8))) for k in range(8)]
        m.f(neck, ring, "eye", [(0.5 + 0.5 * sin(k * tau / 8), 0.5 - 0.5 * cos(k * tau / 8)) for k in range(8)], flip=up < 0)
    # Two flaps either side of the beak, for tasting the wind.
    lobe = m.joint(f"Lobe{side}", neck, (s * 24, 1, 30), ry(s * 14))
    m.grid(lobe, [[vec((s * x * (7 - k * 1.2), -k * k * 0.9 - 2 * x * x, k * 11)) for x in (-1, 0, 1)] for k in range(5)], "bow3", us=[0, 0.5, 1], smooth=True, flip=s > 0)

WING = ((26, 112, -132), (62, 104, -112), (98, 86, -98), (134, 62, -90), (170, 34, -84), (204, 4, -76), (232, -24, -66), (252, -50, -58))
JOINTS = (26, 104, 182)
for side, s in (("L", 1), ("R", -1)):
    a = m.joint(f"Wing{side}1", body, (s * JOINTS[0], 3, 10))
    b = m.joint(f"Wing{side}2", a, (s * 78, 0, 0))
    c = m.joint(f"Wing{side}3", b, (s * 78, 0, 0))
    at = [vec((s * x, 3, 10)) for x in JOINTS]

    def hold(p, x):
        k = [0, 0, 0]
        for i, (lo, hi) in enumerate(((84, 124), (162, 202))):
            t = min(1, max(0, (x - lo) / (hi - lo)))
            k[i] = k[i] if i else 1
            k[i + 1] = t
            k[i] *= 1 - t
        return Pin(*((j, p - o, w) for j, o, w in zip((a, b, c), at, k) if w > 0))

    grid = []
    for x, lead, trail in WING:
        row = []
        for n in range(7):
            t = n / 6
            bay = abs(sin((x - 26) / 78 * tau / 2))
            puff = (4 + 7 * bay) * sin(t * tau / 2)
            row.append(hold(vec((s * x, 3 + puff, lead + (trail - lead) * t)), x))
        grid.append(row)
    m.grid(a, grid, "wing", us=[0.0, 0.17, 0.34, 0.5, 0.66, 0.83, 1], vs=[(x - 26) / 226 for x, _, _ in WING], smooth=True, flip=s < 0)
    # Its sticks: one along the front, one across.
    for j, o, x0, x1 in ((a, at[0], 26, 104), (b, at[1], 104, 182), (c, at[2], 182, 250)):
        front = lambda x: next(l0 + (l1 - l0) * (x - xa) / (xb - xa) for (xa, l0, _), (xb, l1, _) in zip(WING, WING[1:]) if xa <= x <= xb)
        thick = lambda x: 2.4 - 1.6 * (x - 26) / 226
        m.tube(j, "spar", [vec((s * x, 4, front(x))) - o for x in (x0, x1)], [thick(x0), thick(x1)], 4)
        if x1 < 250:
            m.tube(j, "spar", [vec((s * x, 5, 48 - (x - 26) * 0.42)) - o for x in (x0, x1)], [thick(x0) * 0.8, thick(x1) * 0.7], 4)

# The tail: a string, with bows on as anybody would draw it, and one missing.
last = body
for k in range(7):
    j = m.joint(f"Tail{k + 1}", last, (0, 3, -138) if k == 0 else (0, -56, 0), rx(90) if k == 0 else None)
    m.tube(j, "twine", [(0, 0, 0), (0, -56, 0)], [1.5, 1.5], 3)
    if k and k != 4:
        w = 25 - k * 1.2
        for s in (1, -1):
            m.f(j, [(0, 0, 0.6), (s * w, 11, 1), (s * w * 0.8, 0, 2.4), (s * w, -11, 1)], f"bow{k % 3 + 1}", [(0.5, 0.5), (1, 0), (0.85, 0.5), (1, 1)], flip=s < 0)
        m.lathe(j, f"bow{k % 3 + 1}", [(-3, 1.6, 1.6), (0, 3.6, 3.6), (3, 1.6, 1.6)], n=5, smooth=True)
    last = j
# And what the string is wound on, which used to have a hand round it.
w = m.joint("Winder", body, (0, -100, 0))
side = rz(90)
m.lathe(w, "spar", [(-47, 2.2, 2.2), (-45, 4.0, 4.0), (-41, 4.0, 4.0), (-39, 2.5, 2.5), (39, 2.5, 2.5), (41, 4.0, 4.0), (45, 4.0, 4.0), (47, 2.2, 2.2)], n=6, turn=side, smooth=True, caps=("spar", "spar"))
m.lathe(w, "twine", [(-13, 2.6, 2.6), (-9, 6.4, 6.4), (0, 7.6, 7.6), (9, 6.4, 6.4), (13, 2.6, 2.6)], n=7, turn=side, smooth=True)
m.bake(reach=30, strength=0.42, floor=False, skip=[j.name for j in m.joints if j.name[:4] in ("Wing", "Tail", "Lobe", "Wind")])
m.save()
