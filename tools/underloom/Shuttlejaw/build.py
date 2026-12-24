"""Build the Shuttlejaw: a long boat that splits open. 2.4 m from iron nose to rudder. Run with Blender's Python."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fauna_kit import Model, Pin, aim, cos, mix, rx, ry, rz, sin, tau, vec

m = Model(__file__)
from mathutils import Matrix  # noqa: E402  (Blender has to be up first)


def hull(z, w, up, down, y=0, deck=0.5):
    """One rib of the boat, starting at the crown of the deck and going round by the left gunwale."""
    left = [(w * 0.55, up * 0.8 + deck * 1.2, z), (w * 0.86, up * 0.72, z), (w * 0.95, up * 1.12, z), (w * 1.04, up * 0.86, z), (w * 0.86, -down * 0.42, z), (w * 0.36, -down * 0.9, z)]
    ring = [(0, up * 0.8 + deck * 4, z), *left, (0, -down, z), *[(-a, b, c) for a, b, c in reversed(left)]]
    return [vec((a, b + y, c)) for a, b, c in ring]


def boat(j, ribs, u0, u1, caps=(None, None)):
    n = len(ribs) - 1
    vs = [u0 + (u1 - u0) * i / n for i in range(n + 1)]
    # The planks' tile runs along the boat, so lay it with u and v exchanged.
    for flip, side in ((False, range(3, 8)), (True, range(11, 6, -1))):
        idx = list(side)
        rows = [[r[k] for r in ribs] for k in idx]
        m.grid(j, rows, "plank", us=vs, vs=[0, 0.12, 0.55, 0.88, 1], flip=not flip)
    ring = [11, 12, 13, 0, 1, 2, 3]
    m.grid(j, [[r[k] for k in ring] for r in ribs], "deck", us=[0, 0.1, 0.24, 0.5, 0.76, 0.9, 1], vs=[(k - u0) / (u1 - u0) for k in vs], flip=True)
    for end, cap in ((0, caps[0]), (-1, caps[1])):
        if cap:
            m.f(j, ribs[end], cap, [(0.5, 0.5)] * len(ribs[end]), light=0.6, flip=end != 0)


chest = m.joint("Chest", None, (0, 34, 0))
boat(chest, [hull(20, 9, 6, 9, 2, 0.4), hull(8, 15.5, 7.5, 13, 0.6, 0.8), hull(-10, 18.6, 8, 15.5, 0, 1), hull(-28, 18.4, 8, 15, 0, 1), hull(-39, 17.6, 9, 14, 0.8, 0.8)], 0, 0.52, ("joint", "joint"))
# From here back, joints hang along the spine (their -Y points aft) so the game can trail them like a tail.
aft = aim((0, 0, -1), (0, 1, 0))
loin = m.joint("Loin", chest, (0, -0.5, -34), aft)
stern = [hull(4, 14.4, 6.4, 11.6, 0, 0.6), hull(-10, 15.4, 7, 13, 0, 1), hull(-24, 12.6, 6.6, 11, 1.2, 0.9), hull(-38, 7.6, 6, 7, 3, 0.6)]
boat(loin, [[aft.inverted() @ p for p in rib] for rib in stern], 0.5, 1, ("joint", "joint"))
# Keelson: an iron-shod strip that takes the scraping.
m.tube(chest, "iron", [(0, -7.6, 21), (0, -13.4, 8), (0, -16.2, -10), (0, -15.8, -28), (0, -13.8, -38)], [(1, 1), (1.4, 1.2), (1.5, 1.2), (1.5, 1.2), (1.1, 1)], 4, up=(0, 1, 0), caps=("iron", "iron"))

# The reed: seven dents hinged on the shoulders, one lost.
comb = m.joint("Comb", chest, (0, 9.4, -2))
m.box(comb, "iron", (0, 0.4, -11), (3.0, 1.8, 28))
for k in range(7):
    if k == 4:
        continue
    z = 0.5 - k * 3.9
    h = 14.5 - abs(k - 2) * 1.5
    x = 0.5 * (-1) ** k
    m.tube(comb, "bone", [(x, 0.8, z), (x * 2, h * 0.6, z - 1.2), (x * 3.4, h, z - 4)], [(0.75, 1.2), (0.6, 1.0), 0.12], 4, up=(0, 0, 1))

# Neck: a bellows of tarred leather.
neck = m.joint("Neck", chest, (0, 1.5, 16))
head = m.joint("Head", neck, (0, 1.5, 11))
m.tube(neck, "joint", [Pin((chest, (0, 1.5, 14), 1)), Pin((neck, (0, 0.4, 3), 1)), Pin((neck, (0, 0.8, 6), 1)), Pin((head, (0, 0, -1), 1)), Pin((head, (0, 0, 4), 1))], [(8.6, 7.6), (6.4, 6), (7.4, 6.8), (6, 6), (7.2, 7)], 8, up=(0, 1, 0))

# The shuttle. Two halves, each a shell outside and a hollow inside.
st = [(0, 5.4, 6.4, 0), (6, 8.8, 8.8, 0.1), (16, 10.6, 10, 0.2), (27, 11, 10.1, 0.5), (38, 10.0, 9.3, 1.1), (48, 7.9, 7.4, 2.0), (56, 5.2, 4.9, 3.1), (63, 2.6, 2.5, 4.2), (69, 0.25, 0.25, 5.2)]
long = [s[0] / 69 for s in st]
for side, s in (("L", 1), ("R", -1)):
    jaw = m.joint(f"Jaw{side}", head, (0, 0, 3))
    shell, inner = [], []
    for z, w, h, y in st:
        shell.append([vec((s * w * sin(a) ** 0.85, y + h * (abs(cos(a)) ** 0.85) * (1 if cos(a) > 0 else -1), z)) for a in (0.0001, 0.62, 1.2, 1.94, 2.52, 3.1415)])
        inner.append([vec((s * d * w, y + h * k, z)) for k, d in ((1, 0), (0.76, 0.02), (0.42, 0.62), (-0.42, 0.62), (-0.76, 0.02), (-1, 0))])
    cols = lambda rows, a, b: [[r[k] for r in rows] for k in range(a, b + 1)]
    m.grid(jaw, cols(shell, 0, 5), "shell", us=long, vs=[0, 0.2, 0.4, 0.62, 0.8, 1], smooth=True, flip=s > 0)
    m.grid(jaw, cols(inner, 1, 4), "palate", us=long, vs=[0.02, 0.3, 0.7, 0.98], flip=s < 0)
    for a, b in ((0, 1), (4, 5)):
        m.grid(jaw, cols(inner, a, b), "gum", us=long, flip=s < 0)
    # The warning, hidden until it means it: a frill that stands out past the shell all round, to be seen from behind and
    # above, and the gum flushed most of the way down the palate, to be seen from in front. The middle stays pale: aim there.
    for k in (1, -1):
        rim, lip, wall = [], [], []
        for (z, w, h, y), t in zip(st, (0.4, 0.8, 1, 1, 1, 1, 1, 0.8, 0.2)):
            rim.append(vec((-s * 0.3, y + k * (h + 4.4 * t), z + 2.2 * t)))
            lip.append(vec((-s * 0.3, y + k * h * 0.76, z)))
            wall.append(vec((s * (0.43 * w - 0.35), y + k * h * 0.5, z)))
        m.grid(jaw, [rim, lip, wall], "glow", us=long, vs=[0, 0.5, 1], mat="glow")
    m.f(jaw, [shell[0][k] for k in range(6)], "joint", [(0.5, 0.5)] * 6, flip=s > 0)
    # Teeth: rows of stiff thread rooted in the gum, crossing the gap. The game draws them in when it shuts.
    teeth = m.joint(f"Teeth{side}", jaw)
    for k in (1, -1):
        for a in range(1, 7):
            z0, w0, h0, y0 = st[a]
            z1, w1, h1, y1 = st[a + 1]
            n = 0.5
            deep = (6, 7.5, 9, 10.5, 10, 6.5)[a - 1]
            root = [vec((s * 0.15, y0 + k * h0 * 0.86, z0)), vec((s * 0.15, y1 + k * h1 * 0.86, z1))]
            tip = [p + vec((-s * deep, -k * 1.6, 1.2)) for p in root]
            u = (a % 2) * 0.5
            m.f(teeth, [root[0], tip[0], tip[1], root[1]], "teeth", [(u, 0), (u, 1), (u + n, 1), (u + n, 0)])
    # A bead of an eye on each half, so the two look apart when it opens.
    at = vec((s * 8.3, 5.1, 12))
    out = vec((s * 0.80, 0.52, 0.30)).normalized()
    ex = vec((0, 1, 0)).cross(out).normalized()
    way = Matrix((ex, out.cross(ex), out)).transposed().to_4x4()
    m.lathe(jaw, "joint", [(0, 4.2, 4.2), (1.5, 3.7, 3.7), (1.3, 2.4, 2.4)], n=8, at=at - out * 0.6, turn=way @ rx(90))
    eye = m.joint(f"Eye{side}", jaw, at, way)
    m.dome(eye, "eye", 2.9, n=8, deep=0.85)

# Its tongue is the bobbin that came with the shuttle.
tongue = m.joint("Tongue", head, (0, 0.4, 5))
core = [(0, 1.6), (4, 4.0), (12, 4.6), (22, 3.6), (28, 2.0), (30, 1.6), (34, 0.5)]
m.grid(tongue, [[(r * sin(tau * i / 7), 0.06 * z + r * cos(tau * i / 7), z) for z, r in core] for i in range(8)], "pirn", us=[0, 0.07, 0.35, 0.7, 0.87, 0.9, 1], flip=True)
# A red throat behind it all.
m.f(head, [vec((7.4 * sin(tau * i / 9), 0.6 + 8 * cos(tau * i / 9), 4.4)) for i in range(9)], "glow", [(0.5 + 0.5 * sin(tau * i / 9), 0.5 + 0.5 * cos(tau * i / 9)) for i in range(9)], mat="glow")
# Spit, strung between the halves like warp. Slack to nothing when it shuts.
jl, jr = (next(j for j in m.joints if j.name == f"Jaw{k}") for k in "LR")
for z, y in ((14, 6.4), (24, -7.6), (33, 7.2), (43, -4.6), (52, 6.2)):
    rows = [[Pin((a, (0, y + e * 0.45, z + e * 0.2), 1)) for e in (-1, 1)] for a in (jl,)]
    rows += [[Pin((jl, (0, y - 1.4 + e * 0.22, z), 1), (jr, (0, y - 1.4 + e * 0.22, z), 1)) for e in (-1, 1)]]
    rows += [[Pin((jr, (0, y + e * 0.45, z + e * 0.2), 1)) for e in (-1, 1)]]
    m.f(jl, [rows[0][0], rows[0][1], rows[1][1], rows[1][0]], "strand", light=1.0)
    m.f(jl, [rows[1][0], rows[1][1], rows[2][1], rows[2][0]], "strand", light=1.0)

# Tail: empty bobbins on a cord, then a rudder.
parent, at = loin, aft.inverted() @ vec((0, 2.6, -38))
for k, r in enumerate((6.4, 5.6, 4.8, 4.1)):
    t = m.joint(f"Tail{k + 1}", parent, at)
    n = 13.5 - k * 0.8
    m.tube(t, "joint", [(0, 2.5, 0), (0, -1.5, 0)], [r * 0.45, r * 0.45], 5)
    rows = [(-0.6, r * 0.5), (-1.2, r), (-2.8, r * 0.96), (-3.4, r * 0.6), (-n + 3.0, r * 0.52), (-n + 2.4, r * 0.86), (-n + 1.0, r * 0.9), (-n + 0.5, r * 0.4)]
    ring = [[vec((q * sin(tau * i / 7), y, q * cos(tau * i / 7))) for y, q in rows] for i in range(8)]
    m.grid(t, ring, "bobbin", us=[0, 0.02, 0.13, 0.16, 0.84, 0.87, 0.98, 1], flip=False)
    parent, at = t, (0, -n, 0)
helm = m.joint("Rudder", parent, at)
blade = [((-2.5, 0.5), (3.5, 0.5)), ((-8.5, -5), (9.5, -4)), ((-12, -14), (13.5, -13)), ((-11, -24), (15, -22)), ((-5, -31), (11, -30))]
for x, f in ((0.8, False), (-0.8, True)):
    m.grid(helm, [[(x * (1 - i * 0.18), a[1], a[0]), (x * (1 - i * 0.18), b[1], b[0])] for i, (a, b) in enumerate(blade)], "rudder", us=[0, 0.92], flip=f)
rim = [(p[1], p[0]) for p, _ in blade] + [(q[1], q[0]) for _, q in reversed(blade)]
thick = [1 - i * 0.18 for i in range(5)] + [1 - i * 0.18 for i in range(4, -1, -1)]
for i in range(len(rim)):
    k = (i + 1) % len(rim)
    (y0, z0), (y1, z1) = rim[i], rim[k]
    a, b = 0.8 * thick[i], 0.8 * thick[k]
    m.f(helm, [(a, y0, z0), (b, y1, z1), (-b, y1, z1), (-a, y0, z0)], "rudder", [(0, 0), (0.2, 0), (0.2, 0.1), (0, 0.1)], light=0.8)

# Six legs, elbows above its back.
for k, (name, j, hip, foot) in enumerate(
    (
        ("F", chest, (14.5, 35.0, 9), (44, 0, 34)),
        ("M", chest, (17.5, 34.6, -17), (52, 0, -14)),
        ("H", loin, (14.2, 34.3, -47), (44, 0, -66)),
    )
):
    for side, s in (("L", 1), ("R", -1)):
        world = vec((s * hip[0], *hip[1:]))
        to = vec((s * foot[0], foot[1], foot[2])) - world
        a, b = 27.0, 50.0
        d = to.length
        c = (a * a + d * d - b * b) / (2 * a * d)
        pole = vec((s * 0.45, 1, 0))
        u = to.normalized()
        p = (pole - u * pole.dot(u)).normalized()
        knee = u * (a * c) + p * (a * (1 - c * c) ** 0.5)
        up = j.world.inverted()
        femur = m.joint(f"Femur{name}{side}", j, up @ world, up.to_3x3().to_4x4() @ aim(knee, pole))
        m.lathe(femur, "joint", [(3.6, 1.6, 1.6), (2.4, 4.4, 4.4), (-2.4, 4.4, 4.4), (-4, 2.4, 2.4)], n=6)
        ring = lambda y, r: [vec((r * sin(tau * i / 6), y, r * cos(tau * i / 6))) for i in range(7)]
        rows = [ring(-3, 2.2), ring(-8, 3.5), ring(-19, 2.7), ring(-26, 1.7)]
        m.grid(femur, [[r[i] for r in rows] for i in range(7)], "limb", us=[0, 0.2, 0.7, 1])
        q = femur.world.inverted() @ (world + to)
        shin = q - vec((0, -a, 0))
        tibia = m.joint(f"Tibia{name}{side}", femur, (0, -a, 0), aim(shin, (0, 0, 1)))
        m.lathe(tibia, "joint", [(3.2, 1.2, 1.2), (1.4, 3.0, 3.0), (-1.8, 2.9, 2.9), (-4.2, 1.6, 1.6)], n=6)
        rows = [ring(-3, 1.7), ring(-9, 2.6), ring(-24, 1.7), ring(-38, 1.25)]
        m.grid(tibia, [[r[i] for r in rows] for i in range(7)], "limb", us=[0, 0.2, 0.7, 1])
        m.tube(tibia, "iron", [(0, -36.5, 0), (0, -41, 0), (0, -47, 0.4), (0, -50, 0)], [2.0, 1.7, 1.0, 0.2], 5)
        m.joint(f"Tip{name}{side}", tibia, (0, -b, 0))

m.joint("Mouth", head, (0, 1.6, 44))
m.bake(reach=24, strength=0.72, skip=("Comb", "Tongue", "JawL", "JawR", "TeethL", "TeethR"))
m.save()
