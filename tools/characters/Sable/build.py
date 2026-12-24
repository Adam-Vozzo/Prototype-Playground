"""Sable, the last singer of the Pearl. Generate the packed Blender source and GLB."""

import sys
from math import copysign, cos, exp, pi, radians, sin, tau
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from packet import (
    Skin,
    V,
    direction,
    identity,
    joint,
    publish,
    rx,
    ry,
    rz,
    setup,
)

sys.path.insert(0, str(Path(__file__).resolve().parent))
from stage import drape, armature, face_grid, fan, grip, ribbon, skirt, step

sc = setup(__file__)
root = joint("Sable · the Pearl")
waist = joint(
    "Breath", root, (0, 387, 0), ry(-8) @ rz(-4), identity, lambda t: rx(1.12 * sin(t)) @ rz(0.8 * sin(t))
)
head = joint(
    "Encore",
    waist,
    (0, 145, 0),
    ry(19) @ rz(10) @ rx(3),
    identity,
    lambda t: ry(-5 * sin(t)) @ rz(1.3 * sin(t)) @ rx(-2.4 * sin(t * 2)),
)


def bead(obj, point, r, c="pearl", stretch=1):
    x, y, z = point
    obj.cut(
        c,
        [
            (y + r * stretch * t, w * r, w * r, x, z, b)
            for t, w, b in [(0.96, 0.33, 1.1), (0.45, 0.91, 1.12), (-0.25, 1, 0.95), (-0.94, 0.4, 0.68)]
        ],
        7,
        caps=(c, c),
    )


def sweep(obj, tile, path, guide=(0, 0, 1), n=8, gain=1):
    """Oval sections perpendicular to the path. Transport the front through bends."""
    p = [V(entry[:3]) for entry in path]
    rows, light, vs = [], [], [0]
    z = V(guide)
    for i, (_, _, _, w, d) in enumerate(path):
        along = (p[min(i + 1, len(p) - 1)] - p[max(0, i - 1)]).normalized()
        x = z.cross(along).normalized()
        z = along.cross(x).normalized()
        rows.append(
            [p[i] + x * w * sin(a) + z * d * cos(a) for a in [tau * (k / n - 0.5) for k in range(n + 1)]]
        )
        light.append([gain * (0.81 + 0.24 * cos(tau * (k / n - 0.47))) for k in range(n + 1)])
        if i:
            vs.append(vs[-1] + (p[i] - p[i - 1]).length)
    obj.grid(rows, tile, vs=[v / vs[-1] for v in vs], light=light)
    cap = "hair" if tile == "marcel" else tile
    obj.f(rows[0][:-1], cap)
    obj.f(rows[-1][:-1][::-1], cap)


def cord(obj, path, w, tile="gold", guide=(0, 0, 1)):
    sweep(obj, tile, [(*p, w, w) for p in path], guide, 5, 1.05)


def pearls(obj, path, count, r):
    length = [0]
    path = [V(p) for p in path]
    for i, p in enumerate(path[1:]):
        length.append(length[-1] + (p - path[i]).length)
    for i in range(count):
        at = i * length[-1] / count
        j = next((a for a in range(1, len(path)) if at <= length[a]), len(path) - 1)
        bead(obj, path[j - 1].lerp(path[j], (at - length[j - 1]) / (length[j] - length[j - 1])), r)


# Portrait. Emphasise the outer cheekbone and nose in profile. The same paint
# runs all the way around the ear to the nape, down to the underside of the jaw.
face = Skin("Powder · cheeks and brow", head)
rings = [
    (111, 8, 11, -8),
    (105, 30, 31, -5),
    (94, 44, 43, -3),
    (76, 50, 50, -2),
    (59, 50, 50, 0),
    (48, 49, 50, 0),
    (40, 46, 48, 2),
    (32, 41, 44, 4),
    (23, 34, 38, 8),
    (14, 24, 29, 14),
    (8, 15, 21, 18),
    (5, 8, 9, 26),
]
rows, light = [], []
for y, w, d, z in rings:
    row, shade = [], []
    for j in range(33):
        a = tau * (j / 32 - 0.5)
        c = cos(a)
        nose = 6 * exp(-((a / 0.16) ** 2) - ((y - 41) / 9) ** 2)
        row.append((w * sin(a), y, z + d * copysign(abs(c) ** 0.70, c) + nose))
        shade.append((0.90 + 0.11 * c - 0.06 * sin(a)) * (0.83 if y < 9 else 1))
    rows.append(row)
    light.append(shade)
animate_face = face_grid(face,rings,rows,light)
face.f(rows[0][:-1], "hair")
# Continue the cylindrical cheek texture and its per-corner light under the chin.
for j in range(32):
    face.f(
        [rows[-1][j + 1], rows[-1][j], (0, 4, 26)],
        "face",
        [((j + 1) / 32, 1), (j / 32, 1), ((j + 0.5) / 32, 1)],
        [light[-1][j + 1], light[-1][j], 0.72],
    )
for s in [-1, 1]:
    face.cut(
        "skin",
        [
            (62, 4, 4, s * 48, 1, 0.9),
            (54, 8, 9, s * 49, 1, 1),
            (36, 7, 7, s * 48, 3, 0.88),
            (30, 4, 4, s * 47, 5, 0.8),
        ],
        8,
        caps=("cream", "shade"),
    )
animate_face(face.finish(smooth=True))
# A small pair of lashes lift free at each outside corner.
lashes = Skin("Kohl", head)
for s in (-1, 1):
    for y, dx, dy in [(60, 7, 4), (57, 5, 1)]:
        lashes.f([(s * 38, y + 1, 35), (s * 38, y - 1, 35), (s * (43 + dx), y + dy, 39)], "ink")
lashes.finish()
hair = Skin("Marcel · midnight blue", head)


def hairline(p, i, j, a):
    p.y += ((max(cos(a), 0) ** 1.2) * 61 + 5 * sin(a * 2)) * (i / 7) ** 1.7
    p.z -= max(cos(a), 0) * 22 * (i / 7) ** 3
    return p


hair.cut(
    "marcel",
    [
        (124, 1.5, 1.5, -4, -9, 1),
        (123, 18, 19, -4, -8, 1.02),
        (119, 37, 38, -4, -8, 1.1),
        (103, 53, 49, -3, -7, 0.96),
        (78, 59, 56, -2, -6, 0.94),
        (48, 55, 57, 0, -4, 0.83),
        (25, 49, 50, 0, -6, 0.78),
        (15, 36, 39, 0, -8, 0.64),
    ],
    24,
    warp=hairline,
    repeat=3,
    caps=("hair", "hair"),
)
# A low dark roll at the back supports the curls on the crown.
sweep(
    hair,
    "marcel",
    [
        (-43, 50, -16, 9, 12),
        (-44, 40, -38, 21, 19),
        (-22, 34, -54, 23, 22),
        (10, 37, -58, 24, 25),
        (35, 44, -47, 25, 24),
        (47, 50, -30, 18, 19),
        (47, 65, -7, 10, 12),
    ],
    (0, 1, 0),
    10,
    0.88,
)
for k in range(5):
    a = (k - 2) * 0.54

    def back(x, y, d, w, t, a=a):
        return (d * sin(a) + x * cos(a), y, -d * cos(a) + x * sin(a), w, t)

    sweep(
        hair,
        "marcel",
        [
            back(-7, 101, 27, 12, 9),
            back(-10, 82, 45, 17, 16),
            back(-6, 60, 59, 20, 18),
            back(6, 37, 61, 20, 17),
            back(8, 21, 54, 15, 13),
            back(3, 11, 46, 12, 11),
            back(-7, 9, 41, 6, 6),
            back(-12, 16, 41, 1, 1),
        ],
        (sin(a), 0, -cos(a)),
        10,
        0.84 + 0.05 * (k % 2),
    )

# One large S-wave swept across the forehead from a deliberately off-centre part.
for path in [
    [
        (30, 99, 21, 10, 9),
        (19, 109, 36, 18, 16),
        (-6, 112, 38, 21, 21),
        (-35, 104, 35, 23, 20),
        (-53, 88, 28, 21, 19),
        (-59, 63, 21, 19, 17),
        (-54, 39, 23, 19, 17),
        (-60, 20, 33, 18, 15),
        (-73, 2, 32, 15, 14),
        (-73, -12, 23, 12, 10),
        (-61, -20, 21, 8, 7),
        (-50, -15, 18, 4, 4),
        (-50, -7, 22, 0.6, 0.6),
    ],
    [
        (29, 99, 28, 6, 8),
        (23, 99, 40, 13, 13),
        (6, 93, 48, 18, 17),
        (-15, 86, 51, 18, 15),
        (-33, 78, 47, 17, 15),
        (-44, 64, 42, 14, 12),
        (-43, 46, 38, 11, 10),
        (-50, 29, 42, 10, 8),
        (-60, 23, 40, 8, 7),
        (-68, 28, 36, 4, 4),
        (-69, 36, 35, 0.6, 0.6),
    ],
    [
        (18, 96, 38, 5, 6),
        (7, 89, 50, 9, 9),
        (-10, 78, 54, 8, 8),
        (-27, 74, 55, 7, 7),
        (-38, 66, 51, 5, 6),
        (-40, 56, 51, 3, 3),
        (-35, 50, 48, 0.5, 0.6),
    ],
    [
        (-45, 95, 4, 14, 11),
        (-60, 74, -3, 20, 19),
        (-62, 51, 4, 17, 16),
        (-59, 30, 7, 18, 17),
        (-70, 10, 9, 14, 15),
        (-82, 7, 1, 8, 9),
        (-90, 13, -3, 3, 4),
        (-89, 20, -3, 0.6, 0.6),
    ],
    [
        (13, 103, 23, 9, 9),
        (31, 99, 36, 14, 12),
        (45, 88, 33, 16, 16),
        (50, 73, 21, 14, 15),
        (47, 58, 17, 9, 9),
        (42, 46, 21, 6, 5),
        (46, 37, 24, 4, 4),
        (53, 37, 24, 2, 2),
        (55, 41, 24, 0.6, 0.6),
    ],
    [
        (24, 112, 12, 12, 10),
        (48, 100, 10, 17, 18),
        (57, 77, -4, 17, 17),
        (60, 55, -12, 14, 14),
        (56, 37, -19, 16, 15),
        (63, 18, -20, 12, 13),
        (76, 11, -22, 8, 9),
        (86, 17, -24, 4, 4),
        (89, 28, -24, 0.7, 0.7),
    ],
]:
    sweep(hair, "marcel", path, n=10, gain=1.05)
ribbon(hair,hair.finish(smooth=True))

# Hinged fan comb on her left temple. Six engraved rays and graduated pearls.
comb = Skin("Scallop · tortoiseshell comb", head, (53, 78, 21), ry(23) @ rz(-30))
rays = []
for i in range(19):
    a = (i - 9) * 0.112
    d = 57 - 9 * abs(i - 9) / 9 - (2 if i % 3 == 0 else 0)
    rays.append(
        [
            V((sin(a) * t * d, cos(a) * t * d, 4 * cos(a * 1.5) - t**2 * 14 + 2 * (i % 3 != 0) * t))
            for t in [1, 0.76, 0.45, 0.12]
        ]
    )
comb.grid([list(row) for row in zip(*rays)], "comb", vs=[0, 0.25, 0.56, 1])
for i in range(0, 19, 3):
    row = rays[i]
    cord(comb, row + [V((0, 0, -1))], 1.22, "gold")
    bead(comb, row[0], 2.8)
for x, l in [(0, 85), (18, 72), (-18, 74)]:
    cord(comb, [(0, 0, 0), (x * 0.66, l * 0.64, -14), (x, l, -29)], 1.35)
    bead(comb, (x, l, -29), 3.25)
bead(comb, (0, 3, 2), 13, "bronze")
bead(comb, (0, 3, 10), 10, "teal")
bead(comb, (-2, 6, 17), 4, "pearl")
comb.finish()
drop = joint("Earring", head, (52, 40, 11), rz(-8), identity, lambda t: rz(4 * sin(t)))
gems = Skin("Pearl drop", drop)
bead(gems, (2, 0, 1), 5, "gold")
cord(gems, [(2, 0, 0), (6, -24, 0)], 1)
bead(gems, (5, -15, 0), 3, "teal")
bead(gems, (6, -29, 0), 5.5, "pearl", 1.68)
gems.finish()


# Stretch the sweetheart scallop continuously from the bust to a plunging back.
# Every loop along the top edge is shared by skin and cloth.
bodice = Skin("Sweetheart · shell corselet", waist)
n = 40
angles = [tau * j / n for j in range(n + 1)]


def section(y, w, d, z=0, curve=0):
    return [
        V((w * sin(a), y, z + d * cos(a) + curve * exp(-(((abs(a - pi) - 2.56) / 0.51) ** 2))))
        for a in angles
    ]


def mix(a, b, t):
    return [u.lerp(v, t) for u, v in zip(a, b)]


def offset(row, scale, lift=0):
    return [V((p.x * scale, p.y + lift, p.z * scale)) for p in row]


def shine(levels):
    return [[f * (0.86 + 0.12 * cos(a) - 0.08 * sin(a)) for a in angles] for f in levels]


edge = []
for a in angles:
    c = cos(a)
    arc = exp(-(((abs(a - pi) - 2.52) / 0.47) ** 2))
    h = 72 + 8 * c + 18 * arc - 13 * max(c, 0) ** 18 - 46 * max(0, -c) ** 2
    edge.append(V(((52 - 4 * abs(sin(a)) ** 5) * sin(a), h, (43 if c > 0 else 31) * c + 13 * arc + 1)))
collar = section(107, 52, 29, 1, 2)
skin = [
    section(163, 17, 16, 3),
    section(145, 16, 15, 1),
    section(130, 20, 19),
    section(123, 34, 23),
    section(117, 47, 26),
    collar,
    mix(collar, edge, 0.48),
    edge,
]
for row in skin[3:6]:
    for j, a in enumerate(angles):
        row[j].y += 3 * abs(sin(a)) ** 3 - 2 * max(cos(a), 0) ** 10
# The shoulder bridge is part of the torso. Only this bridge and the upper arm
# need a neutral-shape key. The elbow, wrist and hand use their own pivots.
arms = {-1: direction((-69, -57, 33)), 1: direction((58, -90, -15))}
sun = shine([0.75, 0.83, 0.89, 0.99, 1.04, 1.04, 1, 1.04])
for s, mid in ((1, 10), (-1, 30)):
    for i in range(-4, 5):
        j = mid + i
        skin[6][j].x -= s * 8 * (1 - abs(i / 4) ** 2)
        skin[6][j].y = 88 + 4 * abs(i / 4) ** 2 - 2 * i * s
        skin[6][j].z = skin[6][j].z * 0.8
for i in range(7):
    for j in range(n):
        if 3 <= i < 6 and (6 <= j < 14 or 26 <= j < 34):
            continue
        ids = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
        bodice.f(
            [skin[a][b] for a, b in ids],
            "skin",
            [(0.03 + 0.94 * b / n, 0.03 + 0.94 * a / 7) for a, b in ids],
            [sun[a][b] for a, b in ids],
        )
rest_arms = []
bridge={-1:[],1:[]}
for s, mid in ((1, 10), (-1, 30)):
    indices = (
        [(3, j) for j in range(mid - 4, mid + 5)]
        + [(i, mid + 4) for i in (4, 5)]
        + [(6, j) for j in range(mid + 4, mid - 5, -1)]
        + [(i, mid - 4) for i in (5, 4, 3)]
    )
    rim = [skin[a][b] for a, b in indices]
    shoulder = V((s * 54, 105, 0))
    straight = V((s, 0, 0))
    axis = arms[s] @ V((0, -1, 0))
    q = straight.rotation_difference(axis)
    phases = [radians(-53 + 106 * j / 8) for j in range(9)] + [radians(x) for x in (78, 103)]
    phases += [a + pi for a in phases] + [radians(307)]
    bridges = [rim]
    values = [[sun[a][b] for a, b in indices]]
    profile = ((1, 20), (11, 20.5), (26, 19.5), (40, 18), (47, 17))
    for i, (u, r) in enumerate(profile):
        ring = []
        intensity = []
        for j, a in enumerate(phases):
            length = u + max(0, -cos(a)) ** 2 * [21, 14, 5, 0, 0][i]
            vector = V((0, r * cos(a), -s * r * sin(a)))
            posed = shoulder + axis * length + q @ vector
            posed.x += s * max(-cos(a), 0) ** 2 * [3, 3, 2, 0, 0][i]
            if i == 0:
                posed = posed.lerp(rim[j], 0.1)
            ring.append(posed)
            intensity.append(0.866 + 0.082 * cos(a) - s * 0.105 * sin(a) - s * 0.035)
        bridges.append(ring)
        values.append(intensity)
    # Smooth the two control loops that round off the shoulder.
    neutral_rings = [rim]
    for u, r in profile:
        row = [shoulder + straight * u + V((0, r * cos(a), -s * r * sin(a))) for a in phases]
        if u == 1:
            row = mix(row, rim, 0.23)
        neutral_rings.append(row)
    for group in [bridges, neutral_rings]:
        for i in (1, 2):
            row = group[i]
            group[i] = [p * 0.6 + 0.2 * (a + b) for a, p, b in zip(group[i - 1], row, group[i + 1])]
    for i in range(1, len(bridges)):
        rest_arms.extend(zip(bridges[i], neutral_rings[i]))
        bridge[s].extend((p,[0,.33,.64,.93,1,1][i]) for p in bridges[i])
    bodice.grid(
        bridges,
        "skin",
        us=[0.03 + 0.94 * j / 22 for j in range(23)],
        light=values,
        vs=[0.04, 0.2, 0.46, 0.62, 0.8, 0.95],
    )
    bodice.f(bridges[-1][:-1][::-1], "shade")
bodice.f(skin[0][:-1], "cream")
cup = mix(edge, section(47, 51, 34, 3, 13), 0.36)
for j, a in enumerate(angles):
    c = max(0, cos(a))
    arc = exp(-(((abs(a - pi) - 2.55) / 0.55) ** 2))
    cup[j].z += 6 * c + 8 * arc
    cup[j].y -= 2 * c
top = offset(edge, 1.022, -1.7)
upper_cup = mix(top, cup, 0.48)
lower_cup = mix(cup, section(41, 48, 32, 2), 0.45)
for j, a in enumerate(angles):
    upper_cup[j].z += 1.9 * max(cos(a), 0)
    lower_cup[j].z += 5 * max(cos(a), 0)
rows = [
    edge,
    top,
    upper_cup,
    cup,
    lower_cup,
    section(41, 46, 33, 1, 6),
    section(27, 40, 30),
    section(7, 33, 25),
    section(-10, 35, 26),
    section(-21, 40, 31),
]
# The centre back dips below the bust seam, compress the boning to follow the cut.
for j, a in enumerate(angles):
    c = max(-cos(a), 0)
    if c:
        for i in range(2, 8):
            t = [0, 0, 0.05, 0.1, 0.26, 0.43, 0.65, 0.87][i]
            rows[i][j].y = (1 - t) * (edge[j].y - 2) + t * (-9)
for j, a in enumerate(angles):
    rows[-2][j].y -= 3 * max(cos(a), 0) ** 5
    rows[-1][j].y -= 7 * max(cos(a), 0) ** 5
for lo, hi in [(0, n // 2), (n // 2, n)]:
    order = slice(lo, hi + 1)
    bodice.grid(
        [row[order] for row in rows],
        "corset",
        us=[(k if lo == 0 else n // 2 - k) / (n // 2) for k in range(n // 2 + 1)],
        vs=[0, 0.04, 0.13, 0.24, 0.39, 0.51, 0.64, 0.82, 0.91, 1],
        light=[row[order] for row in shine([1, 1, 1.04, 1.07, 0.9, 0.83, 0.93, 1, 0.91, 0.79])],
    )
bodice.f(rows[-1][:-1][::-1], "deep")
top = bodice.finish(smooth=True)
armature(top,bodice,rest_arms,bridge,arms)
neck = Skin("Black velvet · throat ribbon", waist)
neck.cut(
    "band",
    [(143, 17.4, 16.9, 0, 1, 1), (137, 19, 18, 0, 0.7, 1), (132, 20.8, 20, 0, 0.3, 0.93)],
    16,
    caps=(None, None),
)
bead(neck, (0, 135, 20), 6.4, "gold")
bead(neck, (0, 135, 23), 5.5, "teal")
bead(neck, (0, 125, 25), 3.4, "pearl", 1.45)
for s in [-1, 1]:
    path = [
        (s * 16, 135, 9),
        (s * 21, 119, 22),
        (s * 21, 107, 30),
        (s * 16, 98, 38),
        (s * 9, 93, 40),
        (0, 90, 42),
    ]
    cord(neck, path, 0.8)
    pearls(neck, path, 11, 2.2)
bead(neck, (0, 90, 42), 4.6, "bronze")
bead(neck, (0, 85, 45), 4, "teal", 1.54)
# The catch for her choker follows the spine, ending in a single pearl.
path = [(0, 136, -18), (0, 126, -22), (0, 110, -29), (0, 92, -31), (0, 73, -32), (0, 53, -32)]
cord(neck, path, 0.8)
pearls(neck, path, 14, 1.9)
bead(neck, (0, 54, -33), 5, "bronze")
bead(neck, (0, 54, -36), 4, "teal")
bead(neck, (0, 46, -34), 3, "pearl", 1.5)
neck.finish()

keeper=joint("Band keeper",waist,neutral=identity)
belt = Skin("Jet belt", keeper)
belt.cut(
    "band",
    [(7, 34, 26, 0, 0, 1.03), (-2, 35, 27, 0, 0, 1), (-14, 40, 30, 0, 0, 1)],
    24,
    repeat=3,
    caps=(None, None),
    warp=lambda p, i, j, a: (p.x, p.y - i * 2.2 * max(cos(a), 0) ** 5, p.z),
)
bead(belt, (0, -8, 28), 9, "bronze")
bead(belt, (0, -8, 33), 7, "teal", 1.1)
bead(belt, (-2, -6, 39), 2, "pearl")
belt.finish()

# The train is a single flared panel with a bias opening along her left thigh.
# Height, horizontal radii, centre, limits of the slit, ripple, light and UV.
train = Skin("Wine velvet · low tide", root)
cuts = [
    (380, 36, 29, 0, 0, 0.57, 0.57, 0.00, 0.69, 0),
    (363, 47, 35, -4, 0, 0.57, 0.57, 0.01, 0.88, 0.05),
    (342, 62, 44, -8, -1, 0.57, 0.57, 0.01, 1, 0.11),
    (319, 70, 50, -10, 0, 0.57, 0.57, 0.02, 1.12, 0.17),
    (295, 71, 50, -9, 1, 0.61, 0.61, 0.01, 1.02, 0.22),
    (275, 69, 50, -8, 1, 0.39, 1.10, 0.02, 1.02, 0.27),
    (236, 65, 47, -7, 0, 0.21, 1.39, 0.03, 0.96, 0.37),
    (195, 57, 43, -8, -2, 0.12, 1.56, 0.04, 0.94, 0.48),
    (151, 57, 48, -9, -6, 0.09, 1.73, 0.06, 1, 0.6),
    (106, 68, 60, -10, -14, 0.08, 1.78, 0.08, 1.04, 0.73),
    (64, 91, 79, -11, -28, 0.06, 1.68, 0.1, 1.05, 0.83),
    (37, 110, 94, -12, -38, 0.05, 1.48, 0.13, 1.08, 0.9),
    (25, 117, 99, -14, -42, 0.04, 1.39, 0.15, 1.06, 0.955),
    (17, 121, 106, -15, -46, 0.03, 1.34, 0.15, 1, 0.98),
    (13, 123, 109, -15, -47, 0.02, 1.32, 0.15, 0.89, 1),
]
rows, lights = [], []
for i, (h, w, d, x, z, l, r, q, b, u) in enumerate(cuts):
    row, light = [], []
    for j in range(41):
        a = r + (tau + l - r) * j / 40
        k = 1 + q * (0.78 * cos(j * pi / 2) + 0.22 * sin(5 * a))
        flare = max(0, 1 - h / 112)
        y = h + flare * (42 * max(0, cos(a)) ** 4 - 10 * max(0, -cos(a)) ** 0.8 + 3 * cos(a * 6))
        y -= 5 * sin(a) * max(0, 1 - abs(h - 320) / 53)
        row.append(V((x + w * sin(a) * k, y, z + d * cos(a) * k)))
        light.append((0.88 + 0.13 * cos(a) - 0.06 * sin(a) + q * cos(j * pi / 2)) * b)
    rows.append(row)
    lights.append(light)
train.grid(rows, "silk", vs=[cut[-1] for cut in cuts], light=lights)
# Fold the lining under the floor-length hem and return it around the slit.
inner = []
for row, cut in zip(rows[4:], cuts[4:]):
    x, z = cut[3], cut[4]
    inner.append([V((x + 0.961 * (p.x - x), p.y, z + 0.961 * (p.z - z))) for p in row])
for j in (0, -1):
    fold = [[row[j] for row in rows[4:]], [row[j] for row in inner]]
    train.grid(fold if j == 0 else fold[::-1], "bronze")
train.grid([rows[-1], inner[-1]], "deep")
for i in range(len(inner) - 1):
    for j in range(40):
        train.f(
            [inner[i][j], inner[i][j + 1], inner[i + 1][j + 1], inner[i + 1][j]],
            "deep",
            [(0.5, 0.5)] * 4,
            light=0.65,
        )
# Finish the lining above the slit so looking up from the soles shows dark
# fabric rather than the unlined back of the velvet. The thighs tuck through it.
lining = [V((p.x * 0.98, 317, p.z * 0.98)) for p in inner[0]]
train.grid([inner[0], lining], "deep", light=[[0.65] * 41, [0.3] * 41])
train.f(lining[:-1][::-1], "deep", light=0.3)
skirt(train,train.finish(smooth=True))
festoon = joint("Chain keeper",root,neutral=identity)
chain = Skin("Festoon · garnet and pearl", festoon)
for i in [0, 1]:
    path = [
        (-31, 379, 13),
        (-52, 361 - 4 * i, 14 + 2 * i),
        (-65, 343 - 6 * i, 20 + 3 * i),
        (-62, 329 - 11 * i, 36),
        (-39, 319 - 18 * i, 50),
        (-14, 316 - 17 * i, 54),
        (10, 321 - 15 * i, 51),
        (27, 327 - 8 * i, 44),
    ]
    cord(chain, path, 1.25, "gold")
    if i:
        pearls(chain, path, 32, 2.34)
bead(chain, (26, 321, 44), 10, "gold")
bead(chain, (26, 321, 49), 8, "teal")
bead(chain, (24, 324, 55), 3, "pearl")
cord(chain, [(26, 321, 49), (29, 296, 48)], 1.3)
bead(chain, (29, 295, 48), 4, "pearl", 1.6)
drape(chain, chain.finish())

for s in [-1, 1]:
    # Both thigh and calf return to vertical on the TPose track. The ankle
    # compensates for the pitch and yaw of the knee to keep the heel planted.
    bend = rz(2) @ rx(-13) if s > 0 else rz(-1.6) @ rx(1)
    shin = rz(1.5) @ rx(2.5) if s > 0 else rz(0.75) @ rx(-2)
    pelvis = V((s * 25, 324, 1))
    d = 141
    e = 145
    floor = (pelvis + bend @ V((0, -d, 0)) + shin @ V((0, -e, 0))).y
    pelvis.y += 39 - floor
    rest = V((s * 28, d + e + 39, 0))
    thigh = joint("Step " + str(s), root, pelvis, bend, identity, rest=rest)
    knee = joint("Knee " + str(s), thigh, (0, -d, 0), bend.transposed() @ shin, identity)
    heel = joint(
        "Ankle " + str(s), knee, (0, -e, 0), shin.transposed() @ ry(s * 15), identity, rest=(0, -e, 0)
    )
    leg = Skin("Thigh " + str(s), thigh)
    leg.cut(
        "skin",
        [
            (0, 19, 19, 0, 0, 0.25),
            (-17, 25, 25, 0, -3, 0.55),
            (-45, 25, 26, 0, -1, 0.98),
            (-72, 24, 25, 0, 0, 0.99),
            (-84, 23, 24, 0, 0, 0.96),
        ],
        14,
        caps=("shade", None),
    )
    leg.cut(
        "nylon",
        [
            (-75, 24.8, 25, 0, 0, 0.94),
            (-87, 24, 24, 0, 0, 0.99),
            (-102, 22, 22, 0, 0, 0.98),
            (-124, 18, 18, 0, 0, 0.96),
            (-138, 16, 16, 0, 0, 1),
            (-147, 15, 14, 0, 0, 0.99),
            (-155, 9, 8, 0, 0, 0.84),
        ],
        14,
        vs=[0, 0.08, 0.18, 0.29, 0.35, 0.38, 0.4],
        caps=(None, "ink"),
    )
    step(leg,leg.finish(smooth=True),bend,pelvis)
    calf = Skin("Seamed stocking " + str(s), knee)
    calf.cut(
        "nylon",
        [
            (11, 10, 10, 0, 0, 0.89),
            (3, 15.8, 15.7, 0, 0, 1),
            (-13, 15, 15, 0, 0, 1),
            (-43, 18, 19, s, -2, 1.05),
            (-65, 17, 18, s, -3, 0.99),
            (-109, 11, 12, 0, -2, 0.94),
            (-133, 9, 10, 0, 0, 0.93),
            (-152, 10, 11, 0, 0, 0.9),
        ],
        14,
        vs=[0.31, 0.36, 0.43, 0.55, 0.65, 0.83, 0.93, 1],
        caps=("ink", "ink"),
    )
    calf.finish(smooth=True)
    # Shoe floor is 39 cm below the ankle pivot at rest.
    shoe = Skin("Dancing shoe " + str(s), heel, (0, -39, 0))
    shoe.cut(
        "band",
        [(50, 11.5, 12, 0, 0, 1), (43, 11, 12, 0, 0, 0.94), (37, 11.4, 12.5, 0, 0, 0.9)],
        12,
        caps=(None, None),
    )
    bead(shoe, (0, 44, 12), 3, "gold")
    shoe.cut(
        "satin",
        [
            (40, 11, 12, 0, 0, 1),
            (32, 12, 17, 0, 4, 1.08),
            (24, 13, 22, 0, 9, 1.07),
            (19, 14, 22, 0, 16, 1.06),
            (12, 15, 20, 0, 25, 0.94),
            (5, 14, 17, 0, 29, 0.95),
            (0, 14, 17, 0, 29, 0.72),
        ],
        12,
        vs=[0, 0.22, 0.4, 0.58, 0.72, 0.83, 1],
        caps=("ink", "ink"),
    )
    shoe.cut(
        "satin",
        [
            (26, 9, 9, 0, -2, 0.8),
            (17, 5, 5, 0, -3, 0.8),
            (3, 3.5, 3.5, 0, -3, 0.82),
            (0, 4, 4, 0, -3, 0.87),
        ],
        8,
    )
    shoe.finish(smooth=True)


def glove(wrist, s):
    """The thumb web and each digit grow from a different panel of the palm."""
    obj = Skin("Opera glove " + str(s), wrist)

    def v(x, y, z):
        return V((-s * x, -y, z))

    rows = []
    for i, (h, w, d, u) in enumerate(
        [(-3, 7, 5, 0), (7, 8, 5.7, 1), (15, 10, 4.8, 0.8), (23, 10.5, 3.8, 0.3)]
    ):
        rows.append(
            [
                [
                    v(
                        u + w * (j / 2 - 1),
                        h + ([-1, 1, 2, 1, 0][j] if i == 3 else 0),
                        k * d + 0.7 - 0.29 * abs(j - 2) ** 2,
                    )
                    for j in range(5)
                ]
                for k in (1, -1)
            ]
        )
    for k in (0, 1):
        obj.grid([row[k] for row in rows], "glove", vs=[0, 0.1, 0.19, 0.32])
    for i in range(3):
        for j in (0, 4):
            if j == 4 and i == 1:
                continue
            obj.f([rows[i][0][j], rows[i + 1][0][j], rows[i + 1][1][j], rows[i][1][j]], "ink")
    for j in range(4):
        obj.f([rows[0][0][j], rows[0][1][j], rows[0][1][j + 1], rows[0][0][j + 1]], "ink")

    def digit(prev, knots):
        for i, (x, y, z, w, d) in enumerate(knots):
            if w > 0:
                ring = [v(x - w, y, z + d), v(x + w, y, z + d), v(x + w, y, z - d), v(x - w, y, z - d)]
            else:
                # Turn from the side of the hand to face across the palm.
                t = [1, 0.78, 0.34, 0.09][i]
                ring = [
                    v(x + a * w * (1 - t) - b * d * t / 2, y - a * w * t, z + b * d)
                    for a, b in [(-1, 1), (1, 1), (1, -1), (-1, -1)]
                ]
            for j in range(4):
                obj.f(
                    [prev[j - 1], ring[j - 1], ring[j], prev[j]],
                    "glove",
                    [(0.32, 0.25 * i), (0.32, 0.25 * i + 0.25), (0.65, 0.25 * i + 0.25), (0.65, 0.25 * i)],
                    [1.13, 1.21, 0.83, 0.93][j],
                )
            prev = ring
        obj.f(prev, "ink")

    for j, l in enumerate([16, 20, 22.5, 21]):
        x = (j - 1.5) * 5.22 + 0.3
        y = 23 + [-1, 0.7, 1.5, 0.7][j]
        fan = [-4.8, -1.2, 0.7, 4.5][j]
        curl = [6, 7, 5, 3][j]
        digit(
            [rows[3][0][j], rows[3][0][j + 1], rows[3][1][j + 1], rows[3][1][j]],
            [
                (x + fan * 0.16, y + 4, -0.25, 2.26, 2.88),
                (x + fan * 0.48, y + l * 0.55, -curl * 0.25, 2.17, 2.18),
                (x + fan * 0.91, y + l * 0.88, -curl * 0.69, 1.7, 1.76),
                (x + fan, y + l, -curl, 1.21, 1.1),
            ],
        )
    digit(
        [rows[1][0][4], rows[2][0][4], rows[2][1][4], rows[1][1][4]],
        [
            (13, 13, -2.4, -3.3, 3.5),
            (15, 17, -6.7, -2.65, 2.6),
            (16.5, 23, -10, -2.1, 2),
            (16.3, 26, -11, -1.35, 1.29),
        ],
    )
    hand=obj.finish(smooth=True,recalc=True)
    if s>0:
        grip(obj,hand)
    jewel = Skin("Pearl button " + str(s), wrist)
    bead(jewel, (0, -11, 5.2), 3, "gold")
    bead(jewel, (0, -11, 7), 2, "pearl")
    jewel.finish()


for s in [-1, 1]:
    length = 101
    reach = 89
    shoulder = V((s * 54, 105, 0))
    if s < 0:
        a = arms[s]
        b = direction((44, 60, 46))
        c = direction((0.89, 0.64, 0.04), (-0.1, 0.38, 1))
    else:
        a = arms[s]
        b = direction((-28, -79, 54))
        c = direction((-0.47, -0.73, 0.18), (0.52, 0, 1))
    arm = joint("Shoulder " + str(s), waist, shoulder, a, direction((s, 0, 0), (0, 1, 0)))
    elbow = joint(
        "Elbow " + str(s),
        arm,
        (0, -length, 0),
        a.transposed() @ b,
        identity,
        lambda t, s=s: rz((2.2 if s < 0 else 0.7) * sin(t)),
    )
    wrist = joint(
        "Wrist " + str(s),
        elbow,
        (0, -reach, 0),
        b.transposed() @ c,
        identity,
        lambda t: rz(3 * sin(t)) @ ry(3 * sin(t * 2)),
    )
    opera = Skin("Black velvet " + str(s), arm)
    opera.cut(
        "glove",
        [
            (-45, 18, 18, 0, 0, 0.8),
            (-60, 17.6, 17, 0, 0, 1),
            (-82, 15, 15, 0, 0, 1.04),
            (-99, 13, 13, 0, 0, 0.91),
            (-107, 11, 12, 0, 0, 0.84),
            (-113, 7, 7, 0, 0, 0.87),
        ],
        12,
    )
    opera.cut(
        "band",
        [(-40, 19.8, 19, 0, 0, 1.08), (-48, 19.1, 19, 0, 0, 1), (-56, 18.8, 18.8, 0, 0, 0.96)],
        12,
        repeat=2,
        caps=(None, None),
    )
    opera.finish(smooth=True)
    silk = Skin("Silk sleeves " + str(s), elbow)
    silk.cut(
        "glove",
        [
            (12, 6, 6, 0, 0, 0.84),
            (6, 12, 12, 0, 0, 0.9),
            (-4, 13.5, 14, 0, 0, 1),
            (-25, 15, 15, 0, 0, 1.18),
            (-43, 13, 13, 0, 0, 1.1),
            (-75, 8.5, 9, 0, 0, 1),
            (-89, 8, 8.4, 0, 0, 0.97),
            (-94, 6, 6, 0, 0, 0.84),
        ],
        12,
    )
    silk.cut(
        "band",
        [(-74, 10, 10, 0, 0, 1), (-80, 10, 10, 0, 0, 1), (-87, 9, 9, 0, 0, 0.94)],
        12,
        caps=(None, None),
    )
    silk.finish(smooth=True)
    glove(wrist, s)
    if s == 1:
        fan(wrist,bead,cord)

publish(center=3.49, span=7.5)
