"""Build the Fleece: a snowdrift with a face. Steep under the brow, long behind, legs nobody expects.
Run with Blender's Python after paint.py."""

import sys
from pathlib import Path
from random import Random

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, Pin, aim, clamp, cos, ease, mix, pi, rx, ry, rz, sin, tau, vec

m = Model(__file__)
rand = Random(5)
MID = 190
body = m.joint("Body", None, (0, MID, 0))
crown = m.joint("Crown", body, (0, 62, 14))
brow = m.joint("Brow", body, (0, 78, 96))
SIDES = 8
skirts = []
for k in range(SIDES):
    a = tau * k / SIDES
    skirts.append(m.joint(f"Skirt{k}", body, (sin(a) * 138, -52, cos(a) * (122 if cos(a) > 0 else 188)), ry(k * 360 / SIDES)))

# The hill, as rows from the top down: heights before and behind, half width, reach before and behind.
ROWS = [
    (338, 338, 0, 22, 21.9),
    (329, 324, 62, 88, -44),
    (303, 288, 110, 142, -108),
    (268, 236, 143, 182, -166),
    (231, 184, 160, 197, -210),
    (187, 134, 168, 170, -240),
    (128, 86, 167, 160, -260),
    (70, 38, 160, 158, -272),
]
LAST = len(ROWS) - 1


def hill(a, t, lump=1.0):
    """Point of the coat at angle `a` (0 is the front) and row `t`."""
    t = clamp(t, 0, LAST)
    i = min(int(t), LAST - 1)
    q = t - i
    # Through the rows on a curve, so the thatch laid between them lies on it.
    rows = [ROWS[max(0, i - 1)], ROWS[i], ROWS[i + 1], ROWS[min(LAST, i + 2)]]
    c = [0.5 * (2 * b + (d - a0) * q + (2 * a0 - 5 * b + 4 * d - e) * q * q + (3 * b - a0 - 3 * d + e) * q**3) for a0, b, d, e in zip(*rows)]
    yf, yb, w, zf, zb = c
    f = 0.5 + 0.5 * cos(a)
    mid, half = (zf + zb) / 2, (zf - zb) / 2
    s, k = sin(a), cos(a)
    y = mix(yb, yf, ease(f))
    # A tail behind and a flat face before: neither end is round.
    x = w * s * (1 - 0.2 * max(0, -k) ** 1.5) + 7 * (t / LAST) * cos(a * 2 + 1)
    z = mid + half * k
    u = clamp((t - 1.5) / 4) * lump
    out = u * (6.5 * sin(a * 5 + t * 1.7) + 4.5 * sin(a * 9 - t * 2.3 + 1))
    # It leans, as anything does that has stood in one wind.
    return vec((x + s * out + (y - 60) * 0.045, y, z + k * out))


def hold(p, a, t):
    """Who carries this bit of wool: the crown on top, eight skirts below, the brow over the face."""
    top = ease((3.4 - t) / 2.6)
    low = ease((t - 3.3) / 3.0)
    ahead = abs((a + pi) % tau - pi)
    lid = ease((0.95 - ahead) / 0.55) * ease((t - 1.6) / 1.4) * ease((6.4 - t) / 1.6)
    k = (a / tau * SIDES) % SIDES
    i, q = int(k), ease(k - int(k))
    parts = [(crown, top), (skirts[i], low * (1 - q)), (skirts[(i + 1) % SIDES], low * q)]
    parts = [(j, w * (1 - lid)) for j, w in parts] + [(brow, lid)]
    rest = 1 - sum(w for _, w in parts)
    parts.append((body, max(0, rest)))
    parts = sorted((x for x in parts if x[1] > 0.02), key=lambda x: -x[1])[:4]
    return Pin(*((j, j.world.inverted() @ p, w) for j, w in parts))


def place(a, t, out=0.0, drop=0.0, over=None):
    """On the coat, or `out` from it. With `over`, hung from row `over`: it clears whatever bulges on the way down."""
    p = hill(a, t)
    n = vec((sin(a), 0.25, cos(a)))
    if over is not None:
        far = vec((sin(a), 0, cos(a)))
        out += max(0, max(hill(a, over + (t - over) * k / 5).dot(far) for k in range(5)) - p.dot(far)) * 0.92
    return p + n * out - vec((0, drop, 0))


def at(a, t, *more):
    return hold(place(a, t, *more), a, t)


N = 24
g = m.group()
for i in range(LAST):
    tile = "crust" if i < 3 else "wool"
    for b in range(N):
        a0, a1 = tau * b / N, tau * (b + 1) / N
        pts = [at(a0, i), at(a0, i + 1), at(a1, i + 1), at(a1, i)]
        rep = 6
        u0, v0 = (b % rep) / rep, i / 3 if i < 3 else (i - 3) / 4
        u1, v1 = u0 + 1 / rep, v0 + (1 / 3 if i < 3 else 1 / 4)
        uv = [(u0, v0), (u0, v1), (u1, v1), (u1, v0)]
        t = tile
        if i == 0:
            pts, uv = pts[1:], uv[1:]
            pts[2] = at(0, 0)
            pts = [pts[2], pts[0], pts[1]]
            uv = [((u0 + u1) / 2, 0), uv[0], uv[1]]
        m.f(body, pts, t, uv, smooth=g)
# Underneath: dark, and further up than you would think.
under = []
for r, y, w in ((LAST, 0, 1), (LAST, 26, 0.86), (LAST, 60, 0.5), (LAST, 66, 0.0)):
    ring = []
    for b in range(N + 1):
        a = tau * b / N
        p = hill(a, r)
        q = vec((p.x * w, p.y + y if w else 124, (p.z + 40) * w - 40))
        ring.append(hold(q, a, r - y * 0.05) if w > 0.8 else Pin((body, body.world.inverted() @ q, 1)))
    under.append(ring)
m.grid(body, under, "under", us=[(k % 7) / 6 for k in range(N + 1)], smooth=True, flip=True)

# Thatch: rows of long locks, each lying over the next, so the edge of it is never a clean line.
for row, (t0, t1, out, n, gap) in enumerate(((2.5, 4.0, 10, 24, 0), (3.0, 4.8, 13, 24, 0), (3.9, 5.7, 14, 24, 0), (4.8, 6.6, 14, 26, 0), (5.7, 7.0, 11, 26, 16))):
    shift = row * 0.37
    top, low = [], []
    for b in range(n + 1):
        a = tau * ((b % n) + shift) / n
        r = Random(row * 100 + b % n)
        top.append(at(a, t0, -2.5 if row == 0 else 1.5))
        low.append(at(a, t1, out + r.uniform(-4, 5), r.uniform(2, 10) + gap, t0))
    g = m.group()
    for b in range(n):
        u0 = ((b * 3 + row) % 5) / 5  # a fifth of the paint each, out of order
        m.f(body, [top[b], low[b], low[b + 1], top[b + 1]], "locks" if row else "drip", [(u0, 0), (u0, 1), (u0 + 0.2, 1), (u0 + 0.2, 0)], smooth=g)

# The darn: a square of somebody else's jersey on the near flank, sewn on over everything. Not all of them have one,
# so it has a joint to itself.
spot = hill(1.72, 3.85)
darn = m.joint("Darn", body, spot - vec((0, MID, 0)))
m.grid(darn, [[place(1.42 + 0.2 * x, mix(3.0, 4.75, y / 3), 13 + 5 * y / 3 + 1.5 * sin(x * 2 + y)) - spot for x in range(4)] for y in range(4)], "darn", smooth=True)

# The lip of the drift hangs over the face, and has a fringe of its own.
for n, t0, t1, out, wide in ((8, 3.1, 4.7, 19, 0.6),):
    g = m.group()
    row = []
    for b in range(n + 1):
        a = mix(-wide, wide, b / n)
        r = Random(b + n * 31)
        row.append((at(a, t0, 2), at(a, t1, out + r.uniform(-3, 4), r.uniform(-4, 9) - 12 * (1 - abs(a) / wide), t0)))
    for b in range(n):
        u0 = (b % 5) / 5
        m.f(body, [row[b][0], row[b][1], row[b + 1][1], row[b + 1][0]], "locks", [(u0, 0), (u0, 1), (u0 + 0.2, 1), (u0 + 0.2, 0)], smooth=g)

# A cowlick, which way the wind was going when it was last asleep.
lick = m.joint("Lick", crown, (6, 82, -4))
for a, h, w, lean in ((10, 34, 17, 12), (70, 27, 15, 20), (130, 30, 16, 4)):
    e = ry(a) @ vec((w, 0, 0))
    curve = [(-6, 0), (h * 0.55, lean * 0.4), (h, lean * 1.5)]
    m.grid(lick, [[vec((0, y, z)) - e * k, vec((0, y, z)) + e * k] for (y, z), k in zip(reversed(curve), (0.55, 0.9, 1))], "wisp", smooth=True)

# Neck: two short lengths of felt nobody sees until it reaches for the ground.
n1 = m.joint("Neck1", body, vec((0, 164 - MID, 70)))
n2 = m.joint("Neck2", n1, (0, -4, 54))
head = m.joint("Head", n2, (0, -5, 72))
tubes = [Pin((n1, (0, 0, -10), 1)), Pin((n1, (0, 0, 28), 1)), Pin((n1, (0, -4, 54), 1), (n2, (0, 0, 0), 1)), Pin((n2, (0, 0, 36), 1)), Pin((n2, (0, -5, 72), 1), (head, (0, 0, 0), 1))]
m.tube(n1, "leg", tubes, [(25, 27), (24, 26), (22, 25), (20, 23), (19, 21)], 8, up=(0, 1, 0), smooth=True, lengthwise=True)

# Head: broad, mild, and a third of the size you would have guessed.
line = [(-14, 2, 19, 19), (0, 4, 30, 29), (14, 3, 33, 31), (28, -3, 30, 27), (41, -10, 28, 22.5), (51, -14, 26, 20), (58, -15, 19, 14)]
H = 12
g = m.group()
rings = [[vec((w * (abs(sin(tau * (q / H))) ** 0.85) * (1 if sin(tau * q / H) >= 0 else -1), y + h * cos(tau * q / H), z)) for q in range(H)] for z, y, w, h in line]
# The tile wraps from under the chin, over the nose and back: u goes left to right across the top half.
u = lambda q: 0.5 + 0.5 * ((q + H / 2) % H - H / 2) / (H / 2)
for a in range(len(rings) - 1):
    v0, v1 = (line[a][0] + 14) / 78, (line[a + 1][0] + 14) / 78
    for q in range(H):
        o = (q + 1) % H
        uq, uo = u(q), u(q) + 1 / H
        m.f(head, [rings[a][q], rings[a + 1][q], rings[a + 1][o], rings[a][o]], "face", [(uq, v0), (uq, v1), (uo, v1), (uo, v0)], smooth=g)
m.f(head, rings[-1], "snout", [(0.5 + 0.48 * sin(tau * q / H), 0.5 - 0.48 * cos(tau * q / H)) for q in range(H)], smooth=g, flip=True)
m.f(head, rings[0], "under", [(0.5, 0.5)] * H)
# A cap of its own wool.
m.lathe(head, "wool", [(60, 9, 8, 3, -12, 1.4), (54, 24, 19, 2, -10, 1.35), (41, 35, 27, 0, -7, 1.3), (24, 36, 27, 0, -9, 1.2)], n=9, smooth=True, caps=("wool", None), warp=lambda p, i, a: p + vec((sin(a * 3) * 1.6, sin(a * 4 + i) * 1.4, 0)))
g = m.group()
for q in range(9):
    a0, a1 = tau * q / 9, tau * (q + 1) / 9
    p = lambda a, r, y, z: vec((sin(a) * r, y + 2.2 * sin(a * 5), cos(a) * r * 0.86 + z))
    m.f(head, [p(a0, 34, 38, -7), p(a0, 42, 13, -7), p(a1, 42, 13, -7), p(a1, 34, 38, -7)], "locks", [(q % 5 / 5, 0.1), (q % 5 / 5, 1), (q % 5 / 5 + 0.2, 1), (q % 5 / 5 + 0.2, 0.1)], light=1.25, smooth=g)

for side, s in (("L", 1), ("R", -1)):
    socket = ry(s * 36) @ rx(-3)
    eye = m.joint(f"Eye{side}", head, (s * 26, 5, 26), socket)
    m.dome(eye, "eye", 12, n=9, deep=0.6)
    lid = m.joint(f"Lid{side}", head, (s * 26, 5, 26), socket @ rz(-s * 16))
    hood = []
    for e in (34, 54, 74, 94):
        r = 13.2
        hood.append([vec((r * sin(tau * a / 360) * cos(tau * e / 360), r * sin(tau * e / 360), r * 0.72 * cos(tau * a / 360) * cos(tau * e / 360))) for a in (-86, -46, 0, 46, 86)])
    m.grid(lid, hood, "lid", vs=[1, 0.6, 0.3, 0], smooth=True)
    # Ears: straight out, then down, as if they had been hung there to dry.
    e1 = m.joint(f"Ear{side}1", head, (s * 26, 13, -2), aim((s * 0.95, -0.3, -0.1), (0, 0.3, 1)))
    e2 = m.joint(f"Ear{side}2", e1, (0, -19, 0), rz(-s * 34))
    leaf = [(e1, 1, 5, 3), (e1, -9, 9, 4), (e1, -19, 11, 4), (e2, -11, 11.5, 3), (e2, -23, 8, 2), (e2, -31, 1.5, 0.5)]
    for f, off in ((False, 0.7), (True, -0.7)):
        grid = []
        for k, (j, y, w, cup) in enumerate(leaf):
            row = []
            for x in (-1, 0, 1):
                p = vec((x * w, y, off * (1 if w > 2 else 0.3) + cup * (abs(x) - 0.5)))
                row.append(Pin((e1, p, 1), (e2, e2.local.inverted() @ p, 1)) if k == 2 else Pin((j, p, 1)))
            grid.append(row)
        m.grid(e1, grid, "ear", smooth=True, flip=f)

# Legs: four felt boots, far too small, close together, and quite unembarrassed.
A, B = 54, 54
for fore, z in ((1, 84), (0, -118)):
    for side, s in (("L", 1), ("R", -1)):
        k = f"{'F' if fore else 'H'}{side}"
        hip, ankle = vec((s * 78, 112, z)), vec((s * 80, 13, z + (4 if fore else -2)))
        pole = vec((s * 0.25, 0, -1 if fore else 1)).normalized()
        d = ankle - hip
        half = d.length / 2
        d.normalize()
        out = (pole - d * pole.dot(d)).normalized()
        knee = hip + d * half + out * (A * A - half * half) ** 0.5
        thigh = m.joint(f"Thigh{k}", body, hip - vec((0, MID, 0)), aim(knee - hip, out))
        shin = m.joint(f"Shin{k}", thigh, (0, -A, 0), thigh.world.to_3x3().to_4x4().inverted() @ aim(ankle - knee, out))
        foot = m.joint(f"Foot{k}", shin, (0, -B, 0), shin.world.to_3x3().to_4x4().inverted())
        m.tube(thigh, "leg", [Pin((thigh, (0, 6, 0), 1)), Pin((thigh, (0, -30, 0), 1)), Pin((thigh, (0, -A, 0), 1), (shin, (0, 0, 0), 1)), Pin((shin, (0, -26, 0), 1)), Pin((shin, (0, -B + 3, 0), 1))], [24, 21, 18, 16, 18], 8, smooth=True)
        m.lathe(foot, "sole", [(9, 17, 17, 0, 0), (2, 21, 23, 0, 2), (-8, 23, 27, 0, 4), (-13, 21, 25, 0, 4)], n=9, smooth=True, vs=[0, 0.35, 0.8, 1], caps=(None, "under"))

# On the far flank, a hand-card, tines in. She was being combed when she remembered somewhere to be.
p = hill(tau * 0.69, 2.75) + vec((-7, 4, 0))
card = m.joint("Card", crown, crown.world.inverted() @ p, ry(-111) @ rx(-38) @ rz(24))
m.box(card, "board", (0, 0, 4), (44, 27, 4))
m.tube(card, "board", [(0, -12, 4), (0, -30, 6), (0, -47, 5)], [3.2, 2.6, 3.6], 5, lengthwise=True, caps=("board", "board"))
for y in (-8, 0, 8):
    m.f(card, [(-19, y, 3), (-19, y - 2, -7), (19, y - 2, -7), (19, y, 3)], "wires")

m.joint("Mouth", head, (0, -26, 58))
loose = [j.name for j in m.joints if j.name[:3] in ("Thi", "Shi", "Foo", "Ear", "Lic", "Dar", "Car")]
m.bake(reach=60, strength=0.6, floor=False, skip=loose)
m.save()
