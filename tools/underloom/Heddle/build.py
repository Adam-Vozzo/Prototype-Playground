"""Build the Heddle: a harp that got up and walked, six metres to the ears. Run with Blender's Python after paint.py."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, Pin, aim, cos, mix, rx, ry, rz, sin, tau, vec

m = Model(__file__)
TOP = 470
body = m.joint("Body", None, (0, TOP, 0))
at = lambda x, y, z: vec((x, y - TOP, z))

# Two loom beams with the cloth stretched between them. That is the back, and people stand on it.
across = rz(90)
FRONT, REAR = 102, -106
for z, r, y in ((FRONT, 12.5, 468), (REAR, 18.5, 465)):
    m.lathe(body, "roll", [(-70, r, r), (70, r, r)], n=8, at=at(0, y, z), turn=across, caps=("joint", "joint"))
    m.lathe(body, "joint", [(-84, 6, 6), (84, 6, 6)], n=5, at=at(0, y, z), turn=across)
    for s in (1, -1):
        # Ratchet wheels, for hips.
        n = 16
        rings = []
        for x, k in ((70, 0.7), (72, 1), (79, 1), (81, 0.7)):
            rings.append([at(s * x, y + sin(tau * q / n) * (22 if q % 2 else 27) * k, z + cos(tau * q / n) * (22 if q % 2 else 27) * k) for q in range(n)])
        m.rings(body, rings, "cog", parts=[("cog", 0, n, 0, 1)], vs=[0.45, 0.2, 0.05, 0.3])
        ring = [at(s * 81.2, y + sin(tau * q / n) * (22 if q % 2 else 27) * 0.7, z + cos(tau * q / n) * (22 if q % 2 else 27) * 0.7) for q in range(n)]
        m.f(body, ring, "cog", [(0.5 + 0.48 * cos(tau * q / n), 0.5 - 0.48 * sin(tau * q / n)) for q in range(n)], flip=s > 0)
deck = []
for k in range(7):
    t = k / 6
    z = mix(FRONT, REAR, t)
    y = mix(480.8, 483.8, t) - 2.6 * sin(t * tau / 2)
    deck.append([at(x, y - (0.9 if abs(x) > 60 else 0) + (0.8 if x == 0 else 0), z) for x in (-68, -34, 0, 34, 68)])
m.grid(body, deck, "cloth", smooth=True)
for s in (1, -1):
    # Selvedge: the cloth hangs over the rails and has begun to fray.
    drop = [[deck[k][4 if s > 0 else 0] for k in range(7)], [deck[k][4 if s > 0 else 0] + vec((s * 5, -9, 0)) for k in range(7)], [deck[k][4 if s > 0 else 0] + vec((s * (3 + 2.5 * sin(k * 2.2)), -27, 2 * cos(k * 3))) for k in range(7)]]
    m.grid(body, drop, "fringe", smooth=True, flip=s < 0)
    m.box(body, "wood", at(s * 60, 470, -2), (9, 7, 196), sides=None)
beam = [at(0, 466, FRONT - 8), at(0, 463, 0), at(0, 460, REAR + 14)]
m.tube(body, "wood", beam, [(5, 6), (6, 7.5), (5, 6)], 4, up=(0, 1, 0), caps=("joint", "joint"), lengthwise=True)

# Soundbox, low in front, and the pillar that holds it off the neck.
KEEL = [(108, 316, 8, 7), (66, 326, 17, 10), (10, 351, 21, 12), (-46, 385, 16, 10), (-98, 420, 8, 6)]


def keel(z):
    for a, b in zip(KEEL, KEEL[1:]):
        if a[0] >= z >= b[0]:
            t = (a[0] - z) / (a[0] - b[0])
            return [mix(p, q, t) for p, q in zip(a, b)]
    return list(KEEL[0] if z > 0 else KEEL[-1])


m.tube(body, "sound", [at(0, y, z) for z, y, _, _ in KEEL], [(w, d) for _, _, w, d in KEEL], 8, up=(0, 1, 0), smooth=True, caps=("joint", "joint"), lengthwise=True)
m.tube(body, "wood", [at(0, 312, 104), at(0, 350, 126), at(0, 412, 128), at(0, 466, 110)], [(7, 6), (8, 9), (7, 8), (9, 9)], 6, up=(0, 0, 1), smooth=True, lengthwise=True)
m.tube(body, "wood", [at(0, 419, -96), at(0, 440, -106), at(0, 462, -104)], [(5, 5), (6, 6), (7, 7)], 5, up=(0, 0, 1))
# Ribs: four pairs, one gone. They stand between the strings so the light comes through both.
for i, z in enumerate((70, 30, -10, -50)):
    _, ky, kw, kd = keel(z)
    for s in (1, -1):
        if s < 0 and i == 2:
            continue
        low = ky + kd * 0.2
        pts = [at(s * 56, 468, z), at(s * 74, 446, z + 1), at(s * 76, mix(low, 460, 0.55), z + 2), at(s * 58, mix(low, 460, 0.18), z + 3), at(s * kw * 0.8, low, z + 3)]
        m.tube(body, "wood", pts, [(3.2, 3.6), (3.0, 3.4), (2.8, 3.2), (2.5, 2.8), (2, 2.4)], 4, up=(0, 0, 1), smooth=True, lengthwise=True)

# Strings. Nine places and eight strings; each has an eyelet halfway, as heddles do, and a joint there to shake.
slot = 0
for i in range(9):
    z = 80 - i * 20
    _, ky, _, kd = keel(z)
    hi, lo = at(0, 459, z), at(0, ky + kd * 0.8, z)
    if i == 5:
        a = m.joint("Loose1", body, hi)
        b = m.joint("Loose2", a, (0, -17, 0), rx(-24))
        m.tube(a, "string", [Pin((a, (0, 0, 0), 1)), Pin((a, (0, -9, 0), 1)), Pin((a, (0, -17, 0), 1), (b, (0, 0, 0), 1)), Pin((b, (0, -9, 1.5), 1)), Pin((b, (0, -17, 5), 1))], 1.5, 3)
        continue
    mid = m.joint(f"String{slot}", body, (hi + lo) / 2)
    half = (hi - lo).length / 2
    stay = lambda k: Pin((body, hi + (lo - hi) * (0.5 - k / 2), abs(k)), (mid, (0, half * k, 0), 1 - abs(k)))
    m.tube(mid, "string", [stay(k) for k in (0.999, 0.5, 0.12)], 2.7, 3, lengthwise=True)
    m.tube(mid, "string", [stay(k) for k in (-0.12, -0.5, -0.999)], 2.7, 3, lengthwise=True)
    ring = [(sin(tau * q / 5), cos(tau * q / 5)) for q in range(5)]
    for w in (-1.4, 1.4):
        m.grid(mid, [[(w, c * r * 1.5, s * r) for s, c in [*ring, ring[0]]] for r in (6.4, 3.4)], "eyelet", flip=w < 0)
    m.grid(mid, [[(w, c * 6.4 * 1.5, s * 6.4) for s, c in [*ring, ring[0]]] for w in (-1.4, 1.4)], "eyelet")
    slot += 1

# Neck: the harp's own, cut into four so it can bow its head. Pegs along it, thread still wound on them.
path = [vec((0, 464, 104)), vec((0, 497, 146)), vec((0, 541, 169)), vec((0, 581, 180)), vec((0, 606, 206))]
fat = [(12, 14), (10.5, 12.5), (9, 11), (8, 10), (7.4, 8.6)]
up = body
neck = []
for k in range(4):
    a, b = path[k], path[k + 1]
    world = aim(b - a, (0, 0, -1))
    n = m.joint(f"Neck{k + 1}", up, up.world.inverted() @ a, up.world.to_3x3().to_4x4().inverted() @ world)
    neck.append(n)
    up = n
    long = (b - a).length
    f, g = fat[k], fat[k + 1]
    m.tube(n, "wood", [(0, -2.5, 0), (0, -long * 0.32, 0), (0, -long + 2, 0)], [(f[0] * 0.8, f[1] * 0.8), f, (g[0] * 0.92, g[1] * 0.92)], 6, up=(0, 0, 1), smooth=True, caps=("joint", "joint"), lengthwise=True, vs=[0.7, 0.78, 1])
    m.lathe(n, "joint", [(5, 3, 3), (1, g[0] * 0.86, g[1] * 0.86), (-3.5, f[0] * 0.7, f[1] * 0.7)], n=6)
    if k:
        for q, y in enumerate((-long * 0.3, -long * 0.68)):
            s = 1 if q == 0 else -1
            m.tube(n, "eyelet", [(-s * 7, y, 0), (s * 15, y, 0)], 1.5, 4, up=(0, 1, 0))
            m.box(n, "eyelet", (s * 18.5, y, 0), (8, 6.4, 1.8))
            m.lathe(n, "string", [(2, 2.6, 2.6), (-2, 2.6, 2.6)], n=4, at=(s * 11.5, y, 0), turn=across)

# Head: long, mild, and hung from the front of the neck like a coat.
head = m.joint("Head", up, up.world.inverted() @ path[4], up.world.to_3x3().to_4x4().inverted())
line = [(-13, 1, 8, 8), (0, 1, 15.5, 15), (16, -6, 17.5, 17.5), (32, -17, 14, 13.5), (48, -30, 10.5, 10), (60, -40, 11, 9.4), (67, -46, 7.6, 6.2)]
tilt = rx(34)
rings = [[vec((0, y, z)) + tilt @ vec((w * sin(tau * (q / 10 - 0.5)), h * cos(tau * (q / 10 - 0.5)), 0)) for q in range(10)] for z, y, w, h in line]
along = [(z + 13) / 80 for z, *_ in line]
for a in range(len(rings) - 1):
    for q in range(10):
        o = (q + 1) % 10
        v = lambda k: 0.5 - 0.48 * cos(tau * (k / 10 - 0.5))
        m.f(head, [rings[a][q], rings[a][o], rings[a + 1][o], rings[a + 1][q]], "face", [(along[a], v(q)), (along[a], v(o)), (along[a + 1], v(o)), (along[a + 1], v(q))], smooth=900, flip=True)
m.f(head, rings[-1], "face", [(0.98, 0.3 + 0.03 * q) for q in range(10)], smooth=900, flip=True)
m.f(head, rings[0], "felt", [(0.5, 0.5)] * 10)
for side, s in (("L", 1), ("R", -1)):
    socket = ry(s * 58) @ rx(20)
    eye = m.joint(f"Eye{side}", head, (s * 13.4, -2.0, 18), socket)
    m.dome(eye, "eye", 8.4, n=8, deep=0.66)
    # A heavy lid with lashes of spare thread.
    lid = m.joint(f"Lid{side}", head, (s * 13.4, -2.0, 18), socket @ rz(s * 9))
    hood = []
    for e in (22, 46, 70, 92):
        r = 9.3
        hood.append([vec((r * sin(tau * a / 360) * cos(tau * e / 360), r * sin(tau * e / 360), r * 0.76 * cos(tau * a / 360) * cos(tau * e / 360))) for a in (-84, -48, 0, 48, 84)])
    m.grid(lid, hood, "lid", vs=[1, 0.6, 0.3, 0], smooth=True)
    m.grid(lid, [hood[0], [p + vec((p.x * 0.28, -2.6, 6.4)) for p in hood[0]]], "lash", flip=True)
    # Ears: two tongues of felt that have given up.
    ear = m.joint(f"Ear{side}", head, (s * 13, 11, -2), aim((s * 0.86, -0.5, -0.12), (0, 0, 1)))
    shape = [(0, 4), (-12, 8.6), (-28, 10.4), (-42, 7.6), (-50, 1.8)]
    for face, f in ((1.1, False), (-1.1, True)):
        m.grid(ear, [[vec((-w, y, -abs(y) * 0.05)), vec((0, y, face * (1 if w > 2 else 0.3) + abs(y) * 0.06)), vec((w, y, -abs(y) * 0.05))] for y, w in shape], "felt", smooth=True, flip=f)
# A beard of raw lint.
b1 = m.joint("Beard1", head, (0, -39, 42))
b2 = m.joint("Beard2", b1, (0, -21, 0))
for a in (0, 90):
    e = ry(a + 20) @ vec((1, 0, 0))
    rows = [(Pin((b1, (0, 6, 0), 1)), 6), (Pin((b1, (0, -9, 0), 1)), 8), (Pin((b1, (0, -21, 0), 1), (b2, (0, 0, 0), 1)), 7), (Pin((b2, (0, -24, 0), 1)), 5)]
    m.grid(b1, [[p.moved(e * -w), p.moved(e * w)] for p, w in rows], "lint", vs=[0, 0.3, 0.6, 1])

# Legs: stilts with bobbins for knees and piano hammers for feet.
A = B = 236
for z, fore in ((FRONT, 1), (REAR, -1)):
    for side, s in (("L", 1), ("R", -1)):
        k = f"{'F' if fore > 0 else 'H'}{side}"
        hip = vec((s * 88, 468 if fore > 0 else 465, z))
        ankle = vec((s * 104, 24, z + fore * 22))
        pole = vec((s * 0.45, 0, fore * 0.9)).normalized()
        d = ankle - hip
        half = d.length / 2
        d.normalize()
        out = (pole - d * pole.dot(d)).normalized()
        knee = hip + d * half + out * (A * A - half * half) ** 0.5
        thigh = m.joint(f"Thigh{k}", body, hip - vec((0, TOP, 0)), aim(knee - hip, out))
        shin = m.joint(f"Shin{k}", thigh, (0, -A, 0), thigh.world.to_3x3().to_4x4().inverted() @ aim(ankle - knee, out))
        foot = m.joint(f"Foot{k}", shin, (0, -B, 0), shin.world.to_3x3().to_4x4().inverted())
        m.lathe(thigh, "joint", [(12, 5, 5), (6, 11, 11), (-6, 11, 11), (-14, 7, 7)], n=6)
        m.tube(thigh, "wood", [(0, -9, 0), (0, -40, 0), (0, -130, 0), (0, -A + 9, 0)], [6, 10, 7.6, 6.2], 6, smooth=True, lengthwise=True)
        m.lathe(shin, "cog", [(-9, 15, 15), (-6, 15, 15), (-5.5, 8.5, 8.5), (5.5, 8.5, 8.5), (6, 15, 15), (9, 15, 15)], n=8, turn=across, vs=[0.02, 0.1, 0.4, 0.6, 0.9, 0.98], caps=("cog", "cog"))
        m.tube(shin, "stilt", [(0, -6, 0), (0, -46, 0), (0, -120, 0), (0, -B + 6, 0)], [5.6, 8.4, 5.6, 5.2], 6, smooth=True, lengthwise=True)
        m.lathe(foot, "joint", [(9, 5.4, 5.4), (3, 8, 8), (-3, 8, 8)], n=6)
        m.lathe(foot, "sole", [(1, 5, 5, 0, 0), (-3, 14, 15, 0, 1), (-10, 20, 22, 0, 2), (-18, 21, 24, 0, 2), (-24, 17, 20, 0, 2)], n=8, smooth=True, vs=[0, 0.2, 0.5, 0.8, 1], caps=(None, "felt"))
        # Seen from underneath, or from beside, it says where it is about to be.
        sole = m.joint(f"Sole{k}", foot, (0, -18, 2))
        m.lathe(sole, "glow", [(3, 21.4, 24.4), (-1, 21.8, 24.8), (-6.4, 17.5, 20.5)], n=8, mat="glow", caps=(None, "glow"))
        if fore > 0:
            # A reed down each shin: what it combs the air with.
            m.box(shin, "wood", (0, -112, 8.4), (3.4, 116, 3.4))
            for q in range(13):
                if q == (4 if s > 0 else 9):
                    continue
                y = -58 - q * 9
                m.tube(shin, "string", [(0, y, 9), (0, y - 1.5, 30 - 0.16 * (q - 6) ** 2)], [1.25, 0.35], 3, up=(0, 1, 0))

# Tail: a plait with the end let go.
t = m.joint("Tail1", body, at(0, 456, REAR - 18), rx(16))
tail = [t]
for k in range(3):
    tail.append(m.joint(f"Tail{k + 2}", tail[-1], (0, -27, 0), rx(-5)))
pts = [Pin((tail[0], (0, 3, 0), 1))]
for a, b in zip(tail, tail[1:]):
    pts += [Pin((a, (0, -13, 0), 1)), Pin((a, (0, -27, 0), 1), (b, (0, 0, 0), 1))]
m.tube(t, "plait", pts, [3.2, 4.4, 3.4, 4.2, 3.2, 3.8, 3.0], 4, vs=[0, 0.4, 0.8, 0.4, 0, 0.5, 1])
m.lathe(tail[-1], "joint", [(2, 3.6, 3.6), (-3, 3.6, 3.6)], n=5)
for a in (0, 90):
    e = ry(a) @ vec((1, 0, 0))
    m.grid(tail[-1], [[e * -w + vec((0, y, 0)), e * w + vec((0, y, 0))] for y, w in ((-1, 3), (-14, 9), (-44, 10))], "lint", vs=[0, 0.3, 1])

# Loom weights, still tied on.
for k, (x, z, y, long) in enumerate(((63, -78, 462, 62), (66, -52, 462, 44), (-64, 44, 462, 74))):
    w = m.joint(f"Weight{k + 1}", body, at(x, y, z))
    m.tube(w, "string", [(0, 0, 0), (0, -long, 0)], 0.8, 3)
    rows = []
    for q in range(8):
        a = tau * q / 7
        c = vec((0, sin(a) * 6.4, cos(a) * 6.4))
        rows.append([c * (1 + 0.42 * cos(tau * e / 4)) + vec((3.2 * sin(tau * e / 4), -long - 7, 0)) for e in range(4)])
    m.rings(w, rows, "clay", smooth=True)

m.joint("Mouth", head, (0, -52, 64))
loose = [j.name for j in m.joints if j.name[:4] in ("Thig", "Shin", "Foot", "Sole", "Tail", "Loos", "Wei", "Bear", "Stri", "Weig")]
m.bake(reach=70, strength=0.62, floor=False, skip=loose)
m.save()
