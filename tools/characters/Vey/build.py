"""Vey / the dead-letter clerk. Build with Blender 5.3 using factory startup."""

import math
import sys
from math import cos, pi, radians, sin, tau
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
    track,
)

setup(__file__)
root = joint("Vey • Dead letters")
body = joint(
    "Breath",
    root,
    (0, 313, 0),
    ry(-5) @ rz(2.6),
    identity,
    lambda t: rx(1.25 * sin(t)) @ rz(0.65 * sin(t)),
)
skull = joint(
    "Listening",
    body,
    (0, 133, 0),
    ry(11) @ rz(-4) @ rx(5),
    identity,
    lambda t: ry(-4 * sin(t)) @ rx(2.2 * sin(2 * t)),
)
# The head pivots 446cm above the floor. Coordinates for the portrait are local.
face = Skin("Chalk · cheeks and brow", skull)
rings = [
    (109, 24, 24, -6),
    (92, 46, 42, -1),
    (67, 52, 50, 0),
    (48, 51, 51, 0),
    (34, 45, 46, 4),
    (19, 31, 34, 11),
    (10, 19, 26, 13),
    (7, 8, 10, 24),
]
rows = []
for i, (y, w, d, z) in enumerate(rings):
    row = []
    for j in range(12):
        a = (j / 12 - 0.5) * tau
        x = w * sin(a)
        depth = math.copysign(abs(cos(a)) ** 0.63, cos(a))
        row.append((x, y, z + d * depth + (3 if j == 6 and i == 4 else 0)))
    rows.append(row)


def complexion(j, row):
    return (0.83 + 0.17 * cos((j - 6) * pi / 6) - 0.065 * sin((j - 6) * pi / 6)) * (
        0.77 if row in (0, 1) else 0.91 if row == 7 else 1
    )


for i in range(len(rows) - 1):
    for j in range(12):
        q = [(i, j), (i + 1, j), (i + 1, (j + 1) % 12), (i, (j + 1) % 12)]
        p = [rows[a][b] for a, b in q]
        front = 3 <= j < 9
        uv = [(0.5 + x / 106, (99 - y) / 92) for x, y, z in p]
        face.f(
            p,
            "face" if front else "nape",
            uv if front else [(v, u) for u, v in uv],
            [complexion(b, a) for a, b in q],
        )
for idx in (0, 7):
    loop = list(range(12)) if idx == 0 else list(reversed(range(12)))
    face.f(
        [rows[idx][j] for j in loop],
        "nape",
        [(float(idx == 7), 0.5 + rows[idx][j][0] / 106) for j in loop],
        light=[complexion(j, idx) for j in loop],
    )
face.finish(smooth=True)
# One bob around the back of the skull. Ragged tips are painted on folded cards.
hair = Skin("Soot · hair", skull)
hair.cut(
    "hair",
    [(111, 41, 38, 0, -6, 0.8), (85, 53, 49, 0, -4, 0.81), (66, 57, 55, 0, -3, 0.97)],
    14,
    caps=("ink", None),
)


def sweep(p, i, j, a):
    p.y += sin(a * 2 + 0.6) * i * 2.8 + cos(a * 5) * i
    p.z += 4 * sin(a * 4) * i / 3
    return p


# Use an arc around the occiput with the opening towards the face.
for k in range(6):
    arc = []
    lights = []
    for j, (y, w, d, z) in enumerate(
        [(87, 51, 50, -4), (61, 59, 56, -3), (32, 60, 59, -6), (-4, 68, 56, -8)]
    ):
        arc.append([])
        lights.append([])
        for col in range(3):
            a = (k + col / 2) * 0.77 + 0.83
            arc[-1].append(
                sweep(V((w * sin(a) - j * 1.3, y, z + d * cos(a))), j, col, a)
            )
            lights[-1].append((0.68, 0.99, 1, 0.85)[j])
    hair.grid(arc, "tress", vs=[0, 0.3, 0.64, 1], light=lights)
fringe = []
for i, (y, w, d) in enumerate([(94, 49, 51), (80, 53, 55), (64, 57, 59), (40, 58, 58)]):
    fringe.append(
        [
            (w * sin(a), y + 1.5 * sin(a * 3), d * cos(a) - 1)
            for a in [(j - 4) * 0.301 for j in range(9)]
        ]
    )
hair.grid(fringe, "bangs", vs=[0, 0.34, 0.61, 1])
for s in (-1, 1):
    hair.grid(
        [
            [(s * (31 + 9 * j), 82, 41 - 13 * j) for j in range(3)],
            [(s * (43 + 9 * j), 47, 39 - 11 * j) for j in range(3)],
            [(s * (46 + 12 * j) - 9, 3 + s * 4, 43 - 15 * j) for j in range(3)],
        ],
        "tress",
    )
    hair.grid(
        [
            [(s * (44 + 6 * j), 71, 17 - j * 25) for j in range(3)],
            [(s * (54 + j * 4), 34, 17 - j * 24) for j in range(3)],
            [(s * (78 - j * 5), 10 - j * 8, -2 - j * 24) for j in range(3)],
        ],
        "tress",
    )
hair.cut(
    "hair",
    [
        (79, 49, 44, 0, -6, 0.74),
        (51, 54, 51, 0, -3, 0.67),
        (21, 49, 44, 0, -9, 0.61),
        (13, 44, 41, 0, -13, 0.61),
    ],
    12,
    warp=lambda p, i, j, a: (
        p.x,
        p.y + max(0, cos(a)) ** 2 * 39 + 4 * cos(3 * a),
        p.z - 19 * max(0, cos(a)),
    ),
    caps=(None, "ink"),
)
# A few clumps lift off the silhouette in the sea wind.
for s in (-1, 1):
    hair.grid(
        [
            [(s * 52, 56, 4), (s * 55, 57, -18)],
            [(s * 64, 28, -11), (s * 65, 26, -28)],
            [(s * (84 - 7 * s), 16 + 5 * s, -36), (s * (80 - 7 * s), 9 + 5 * s, -50)],
        ],
        "tress",
    )
    hair.grid(
        [
            [(s * 26, 75, 48), (s * 37, 74, 40)],
            [(s * 35, 57, 47), (s * 44, 54, 40)],
            [(s * 39 - 4, 33 + s * 3, 43), (s * 45 - 4, 38 + s * 4, 39)],
        ],
        "bangs",
        us=[0.04, 0.27],
        vs=[0.12, 0.42, 0.99],
    )
hair.finish()
# Tilted crown, raised welt, projecting peak and stamped brass cap badge.
cap = Skin("District 07 · uniform cap", skull, (-6, 0, 0), rz(-4))
cap.cut(
    "hat",
    [
        (131, 6, 6, -7, -5, 1.1),
        (122, 56, 51, -5, -4, 1.12),
        (112, 67, 61, -3, 0, 1.07),
        (99, 67, 61, 0, 0, 1),
        (91, 60, 59, 0, 0, 1),
        (78, 61, 60, 0, 0, 0.89),
    ],
    12,
    vs=[0, 0.17, 0.36, 0.53, 0.63, 1],
    caps=("red", "ink"),
)
brim = []
for i in range(3):
    brim.append([])
    for j in range(9):
        a = (j - 4) * 0.32
        v = cos(a) ** 1.6
        brim[-1].append(
            (
                sin(a) * (57 + i * 5),
                80 - v * (3 + i * 3.7),
                cos(a) * 56 + i * (4 + 8 * v),
            )
        )
cap.grid(brim, "visor")
cap.medal((0, 96, 63.25), 12, "seal", rx(3), 12)
cap.finish(smooth=True)
for s in (-1, 1):
    rootp = (s * 38, 115, -14)
    feeler = joint(
        "Plumose antenna " + str(s),
        skull,
        rootp,
        rz(-s * (32 + s * 7)) @ rx(-13),
        sway=lambda t, s=s: rz(s * 2.3 * sin(t)),
    )
    pl = Skin("Comb " + str(s), feeler)
    # Shallow folded vanes carry the painted quill. Continue the single
    # central texel just under the crown so the roots stay seated in motion.
    pl.grid(
        [
            [(-w, y, z - depth), (0, y, z), (w, y, z - depth)]
            for w, y, z, depth in [
                (13, 92, -15, 2),
                (16, 63, -3, 3.6),
                (15, 29, 1, 3),
                (11, 13, 0.35, 1.9),
                (9, -2, 0, 1),
            ]
        ],
        "plume",
        us=[0, 15.3 / 31.6, 1],
        vs=[0, 0.34, 0.76, 0.93, 1],
    )
    pl.finish()


# A close-cut coat under a short storm mantle. The back opens into a longer point.
coat = Skin("Bottle green · tunic", body)
coat.cut(
    "bodice",
    [
        (115, 26, 22, 0, 0, 0.66),
        (98, 52, 30, 0, 0, 0.81),
        (71, 51, 36, 0, 3, 1.1),
        (52, 46, 32, 0, 3, 1.02),
        (24, 38, 25, 0, 0, 0.85),
        (-5, 43, 29, 0, 0, 0.71),
    ],
    10,
    repeat=1,
    caps=("slate", "slate"),
)
coat.finish(smooth=True)


def cape_shape(p, i, j, a):
    end = i / 5
    return (
        p.x + 4 * end * end * sin(a) ** 5,
        p.y
        + end * (13 * abs(sin(a)) - 32 * max(0, -cos(a)) ** 6 + 3 * cos(4 * a))
        + 2 * sin(a * 3),
        p.z + sin(5 * a) * end * 2,
    )


cape = Skin("Red dispatch · shoulder cape", body)
hem = cape.cut(
    "cape",
    [
        (120, 36, 32, 0, 0, 0.63),
        (110, 48, 38, 0, 0, 1.14),
        (96, 71, 42, 0, 0, 1.16),
        (75, 81, 46, 0, 0, 0.99),
        (60, 84, 47, 0, 0, 0.97),
        (53, 84, 49, 0, 0, 0.95),
    ],
    16,
    vs=[0, 0.12, 0.34, 0.63, 0.8, 1],
    warp=cape_shape,
    caps=(None, None),
)
cape.grid(
    [hem[-1], [(x * 0.924, y + 2, z * 0.926) for x, y, z in hem[-1]]],
    "fold",
    light=[[0.65] * 17, [0.43] * 17],
)


# Construct the collar inwards from the mantle opening. All layers have
# the same 16 edges at the join. Nothing spans the aperture under the neck.
def throat(y, width, depth, drop=0, wave=0):
    loop = []
    for j in range(17):
        angle = tau * (j / 16 - 0.5)
        loop.append(
            (
                width * sin(angle),
                y - drop * max(0, cos(angle)) ** 3 + wave * sin(2 * angle + 0.15),
                depth * cos(angle),
            )
        )
    return loop


def courses(rows, tile, light, vs):
    cape.grid(
        rows,
        tile,
        vs=vs,
        light=[
            [
                value
                * (
                    0.84
                    + 0.16 * cos(tau * (j / 16 - 0.5))
                    - 0.055 * sin(tau * (j / 16 - 0.5))
                )
                for j in range(17)
            ]
            for value in light
        ],
    )


welt = [throat(120, 27, 25, 3), throat(121, 30, 27, 3), throat(122, 34, 30, 2), hem[0]]
courses(welt, "cape", [0.52, 0.79, 1.11, 0.8], [0.005, 0.022, 0.04, 0.06])
scarf = [
    throat(130, 16, 16, 2),
    throat(133, 19, 18, 3.5, 1),
    throat(134, 23, 22, 3.7, 1),
    throat(131, 25, 24, 3, 1.3),
    throat(126, 26, 25, 2, 1),
    throat(124, 25, 23, 2, 1),
    throat(123, 27, 25, 2),
    welt[0],
]
courses(
    scarf,
    "scarf",
    [0.48, 0.73, 0.9, 0.97, 0.86, 0.8, 1.02, 0.78],
    [0, 0.06, 0.14, 0.24, 0.46, 0.58, 0.73, 1],
)
neck = [throat(162, 15, 14), throat(143, 15, 14), scarf[0]]
cape.grid(
    neck,
    "nape",
    us=[0.67 - 0.06 * cos(tau * j / 16) for j in range(17)],
    vs=[0.3, 0.5, 0.7],
    light=[
        [k * (0.86 - 0.14 * cos(tau * j / 16)) for j in range(17)]
        for k in (0.56, 0.76, 0.79)
    ],
)
cape.f(neck[0][:-1], "nape", [(0.45, 0.46)] * 16, light=0.55)
cape.medal((0, 107, 40.8), 8.4, "seal", rx(-14))
mantle = cape.finish(smooth=True)
# Let the side panels ride up over the rotating sleeves. Leave the
# stitched collar and centre front unchanged by either shoulder.
mantle.shape_key_add(name="Basis")
for side in (-1, 1):
    lift = mantle.shape_key_add(name="Lift " + str(side))
    lift.value = 0
    for vertex in lift.data:
        x, z, y = vertex.co
        k = max(0, min(1, (0.99 - y) / 0.32)) * max(0, min(1, (side * x - 0.22) / 0.39))
        vertex.co += V(
            (side * 0.19 * k, -0.125 * k * min(1, max(0, (0.14 - z) / 0.35)), 0.064 * k)
        )
for label, end in [("Idle", 144), ("TPose", 1)]:
    for key in mantle.data.shape_keys.key_blocks[1:]:
        for f in (0, end):
            key.keyframe_insert("value", frame=f)
    track(mantle.data.shape_keys, label)
dress = Skin("Rain-stained wool · fluted skirt", root)


def pleat(p, i, j, a):
    k = 1 + (i * 0.004 + 0.018) * (-1) ** j
    return (
        p.x * k + sin(a * 3) * i * 0.43 - i * 0.66,
        p.y + (i / 6) ** 3 * (12 * cos(a) - 7 * sin(a) + 3.3 * sin(a * 4)),
        p.z * k - i * i * 0.43,
    )


hem = dress.cut(
    "skirt",
    [
        (340, 38, 26, 0, 0, 0.76),
        (318, 45, 32, 0, 0, 0.86),
        (287, 57, 43, 0, 0, 1),
        (237, 64, 50, 0, 0, 1),
        (159, 76, 60, 0, 0, 0.95),
        (124, 84, 65, 0, 0, 1.08),
        (97, 88, 68, 0, 0, 0.99),
    ],
    24,
    warp=pleat,
    vs=[0, 0.07, 0.2, 0.4, 0.726, 0.845, 1],
    caps=("slate", None),
)
folds = [
    hem[-1],
    [(x * 0.94, y + 3, z * 0.94) for x, y, z in hem[-1]],
    [(x * 0.6, 178, z * 0.6) for x, y, z in hem[-1]],
]
dress.grid(folds, "slate", light=[[0.9] * 25, [0.65] * 25, [0.43] * 25])
inner = dress.cut(
    "fold",
    [
        (140, 69, 52, -2, -10, 0.58),
        (114, 78, 57, -4, -11, 0.73),
        (93, 81, 61, -5, -13, 0.68),
    ],
    16,
    warp=lambda p, i, j, a: (p.x, p.y + 12 * cos(a) - 7 * sin(a) + 2 * sin(4 * a), p.z),
    caps=(None, None),
)
dress.grid(
    [
        inner[-1],
        [(x * 0.95, y + 5, z * 0.95) for x, y, z in inner[-1]],
        [(x * 0.76, 161, z * 0.76) for x, y, z in inner[-1]],
        [(x * 0.6, 189, z * 0.6) for x, y, z in inner[-1]],
    ],
    "fold",
    light=[[0.45] * 17, [0.26] * 17, [0.12] * 17, [0.08] * 17],
)
dress.f([(x * 0.6, 189, z * 0.6) for x, y, z in inner[-1][:-1]], "black")
dress.cut(
    "band",
    [(344, 42, 31, 0, 1, 1), (332, 43, 32, 0, 1, 1), (324, 46, 33, 0, 0, 0.94)],
    12,
)
dress.box("brass", (-6, 334, 34), (18, 13, 4), sides="iron")
dress.box("leather", (-6, 334, 37), (12, 7, 3))


def travel_keys(obj, drivers):
    obj.shape_key_add(name="Basis")
    for name, delta in drivers.items():
        shape = obj.shape_key_add(name=name, from_mix=False)
        for vertex in shape.data:
            x, z, y = vertex.co
            vertex.co += V(delta(x, z, y))
    for label, end in [("Idle", 144), ("TPose", 1)]:
        for key in obj.data.shape_keys.key_blocks[1:]:
            for f in (0, end):
                key.keyframe_insert("value", frame=f)
        track(obj.data.shape_keys, label)


def sweep(s, direction):
    def push(x, z, y):
        side = min(1, max(0, 0.55 + s * x * 1.45))
        weight = min(1, max(0, (2.62 - y) / 1.53)) * side
        return (
            s * 0.045 * weight,
            -direction * weight * (0.45 if direction > 0 else 0.29),
            0.18 * weight,
        )

    return push


hem_keys = {
    f"{name} {s}": sweep(s, sign)
    for name, sign in (("Ahead", 1), ("Behind", -1))
    for s in (-1, 1)
}
hem_keys["Sway"] = lambda x, z, y: (0.14 * max(0, 2.6 - y) / 1.8, 0, 0.04 * x)
travel_keys(dress.finish(), hem_keys)
for s in (-1, 1):
    lower = joint(
        "Step " + str(s),
        root,
        (s * 32 + 4, 0, -s * 18),
        ry(s * 13 + 7),
        identity,
        rest=(s * 32, 0, 0),
    )
    leg = Skin("Gaiter " + str(s), lower)
    leg.cut(
        "sock",
        [
            (200, 15, 15, -s * 14, 0, 0.2),
            (133, 14, 13, 0, 0, 0.42),
            (108, 14, 13, 0, 0, 0.65),
            (68, 12, 13, 0, 0, 0.86),
        ],
        8,
    )
    leg.cut(
        "boot",
        [
            (90, 18, 19, 0, 0, 0.64),
            (79, 17, 18, 0, 0, 0.95),
            (56, 16, 16, 0, -2, 1),
            (32, 12, 14, 0, -1, 1),
            (22, 14, 16, 0, 2, 1.09),
            (14, 15, 17, 0, 5, 0.93),
        ],
        8,
        vs=[0, 0.14, 0.43, 0.75, 0.88, 1],
        caps=("brown", "ink"),
    )
    leg.cut(
        "shoe",
        [
            (28, 12, 14, 0, 0, 0.74),
            (22, 15, 21, 0, 5, 1.2),
            (16, 16, 30, 0, 14, 1.11),
            (11, 17, 32, 0, 15, 0.92),
            (7, 17, 32, 0, 15, 0.86),
            (0, 17, 31, 0, 15, 0.74),
        ],
        10,
        vs=[0, 0.16, 0.32, 0.49, 0.66, 1],
        flat=0.77,
        caps=("iron", "black"),
    )

    def recenter(sign):
        return lambda x, z, y: (0, sign * 0.69 * min(1, max(0, (y - 0.79) / 1.19)), 0)

    travel_keys(leg.finish(smooth=True), {"Ahead": recenter(1), "Behind": recenter(-1)})

# The bag sits against the near hip. Each side of the strap follows the coat's depth.
sling = Skin("Shoulder sling", body)


def ribbon(track, w):
    # Transport the leather's cross-section from the back around the hip.
    rows = []
    for i, (x, y, z, tilt) in enumerate(track):
        p = V((x, y, z))
        d = V(track[min(len(track) - 1, i + 1)][:3]) - V(track[max(i - 1, 0)][:3])
        right = V((sin(radians(tilt)), 0, cos(radians(tilt)))).cross(d).normalized()
        rows.append([p - right * w * 0.5, p + right * w * 0.5])
    for i in range(len(rows) - 1):
        sling.f(
            [rows[i][0], rows[i + 1][0], rows[i + 1][1], rows[i][1]],
            "strap",
            [(0, 0), (1, 0), (1, 1), (0, 1)],
        )


ribbon(
    [
        (-42, 102, 19, 0),
        (-18, 71, 38, 0),
        (1, 49, 36, 0),
        (16, 36, 32, 12),
        (28, 21, 30, 19),
        (33, -3, 35, 30),
        (32, -26, 47, 34),
        (30, -57, 60, 36),
    ],
    12,
)
ribbon(
    [
        (-36, 100, -20, 180),
        (-3, 54, -35, 180),
        (22, 22, -28, 154),
        (42, 1, -20, 133),
        (56, -16, -12, 116),
        (70, -34, 0, 95),
        (81, -49, 17, 80),
    ],
    12,
)
sling.finish()
bag = Skin("Returned post · satchel", body, (59, -70, 35), ry(40) @ rz(9))
bag.box("bag", (0, 0, 0), (67, 64, 30))
bag.box("bag", (0, 13, 14), (69, 45, 9))
for s in (-1, 1):
    bag.box("brass", (s * 34, 19, 2), (5, 9, 12))
bag.finish()


# Each glove is cut from the same pattern. Knuckle quads share the end
# of the palm and the short thumb starts within the radial side panel.
def make_hand(parent, s):
    h = Skin("Letter gloves " + str(s), parent)

    def point(x, y, z):
        return V((-s * x, -y, z))

    stages = [(0, 7.2, 4, 0), (7, 8.7, 5, 0.7), (14, 11, 4.8, 0.6), (22, 10.6, 4, 0.25)]
    rows = []
    for i, (y, w, d, x) in enumerate(stages):
        rows.append(
            [
                [
                    point(
                        x + w * (j / 2 - 1),
                        y + ([-0.9, 0.8, 1.5, 1, 0][j] if i == 3 else 0),
                        k * d + (0.6 - abs(j - 2) * 0.48),
                    )
                    for j in range(5)
                ]
                for k in (1, -1)
            ]
        )
    for k in (0, 1):
        h.grid([r[k] for r in rows], "glove", vs=[0, 0.33, 0.62, 1])
    for i in range(3):
        for j in [0, 4]:
            if j == 4 and i == 1:
                continue
            h.f(
                [rows[i][0][j], rows[i + 1][0][j], rows[i + 1][1][j], rows[i][1][j]],
                "shadow",
            )

    def digit(base, sections):
        v = [0, 0.28, 0.58, 0.91, 1]
        for i, sec in enumerate(sections):
            x, y, z, w, d = sec
            current = [
                point(x - w, y, z + d),
                point(x + w, y, z + d),
                point(x + w, y, z - d),
                point(x - w, y, z - d),
            ]
            for j in range(4):
                h.f(
                    [base[j - 1], current[j - 1], current[j], base[j]],
                    "finger",
                    [(0.07, v[i]), (0.07, v[i + 1]), (0.49, v[i + 1]), (0.49, v[i])],
                    light=[0.88, 1, 0.81, 0.73][j],
                )
            base = current
        h.f(base, "milk", light=0.81)

    for j, length in enumerate([14.1, 18.5, 20, 18]):
        x = (j - 1.5) * 5.2 + 0.35
        reach = 22 + [-0.4, 0.8, 1.3, 0.45][j]
        base = [rows[3][0][j], rows[3][0][j + 1], rows[3][1][j + 1], rows[3][1][j]]
        bend = (j - 1.6) * 1.9
        turn = 4.36
        digit(
            base,
            [
                (x, reach + 4, -0.05, 2.38, 3),
                (x + 0.37 * bend, reach + length * 0.55, -0.4, 2.15, 2.48),
                (x + 0.86 * bend, reach + length * 0.9, -turn * 0.69, 1.8, 1.82),
                (x + bend, reach + length, -turn, 1.35, 1.1),
            ],
        )
    base = [rows[1][0][4], rows[2][0][4], rows[2][1][4], rows[1][1][4]]
    digit(
        base,
        [
            (13.5, 14, -5.4, -2.9, 3.1),
            (15, 17, -10.6, -2.65, 2.6),
            (15.3, 22, -11.15, -2.18, 2.05),
            (15, 24, -11.8, -1.65, 1.36),
        ],
    )
    h.finish(smooth=True, recalc=True)


for s in (-1, 1):
    a = V((s * 49, 94, 0))
    e = V((-80, 9, 8) if s < 0 else (84, 10, -5))
    u = V((-31, 28, 64) if s < 0 else (111, -63, -3))
    # Share bone lengths on both sides. e and u determine direction only.
    d, forearm = 91, 76.5
    ru = direction(e - a)
    rf = direction(u - e)
    rw = (
        direction((1, 0.18, -0.028), (0, 0.21, 1))
        if s < 0
        else direction((0.078, -1, 0.23), (0.91, 0.12, 0.56))
    )
    upper = joint(
        "Shoulder " + str(s),
        body,
        a,
        ru,
        direction((s, 0, 0), (0, 1, 0)),
        lambda t, s=s: rx(1.25 * sin(t)) if s > 0 else identity,
    )
    elbow = joint("Elbow " + str(s), upper, (0, -d, 0), ru.transposed() @ rf, identity)
    wrist = joint(
        "Wrist " + str(s), elbow, (0, -forearm, 0), rf.transposed() @ rw, identity
    )
    arm = Skin("Oilcloth · sleeve " + str(s), upper)
    arm.cut(
        "sleeve",
        [
            (8, 11, 12, 0, 0, 0.53),
            (-13, 17, 17, 0, 0, 0.79),
            (-39, 22, 21, 0, 0, 1),
            (-d + 21, 18, 18, 0, 0, 0.92),
            (-d + 4, 15, 15, 0, 0, 0.81),
            (-d - 4, 12, 12, 0, 0, 0.8),
            (-d - 8, 7, 8, 0, 0, 0.84),
            (-d - 9, 3, 3, 0, 0, 0.76),
        ],
        8,
        vs=[0, 0.15, 0.37, 0.68, 0.83, 0.9, 0.95, 1],
        caps=("shadow", "shadow"),
    )
    arm.finish(smooth=True)
    fa = Skin("Gauntlet " + str(s), elbow)
    fa.cut(
        "sleeve",
        [
            (10, 5, 5, 0, 0, 0.75),
            (6, 12, 12, 0, 0, 0.77),
            (-8, 16, 17, 0, 0, 0.94),
            (-forearm * 0.48, 17, 16, 0, 0, 1.05),
            (-forearm + 16, 12, 12, 0, 0, 0.97),
        ],
        8,
        vs=[0.4, 0.42, 0.56, 0.66, 0.85],
    )
    fa.cut(
        "cuff",
        [
            (-forearm + 23, 14.5, 14, 0, 0, 1.06),
            (-forearm + 6, 12.2, 11, 0, 0, 1),
            (-forearm + 1, 10, 9.6, 0, 0, 1),
            (-forearm - 3, 10, 9.6, 0, 0, 0.84),
        ],
        8,
        vs=[0, 0.63, 0.73, 1],
    )
    fa.finish(smooth=True)
    make_hand(wrist, s)
    if s < 0:
        letters = joint("Custody", wrist, (2, -50, -6.4), rz(-85))
        post = Skin("Unopened letters", letters)
        post.box("letter", (7, 8, -1.7), (61, 41, 1.65), rz(14), "paper")
        post.box("letter", (4, 6, 0.1), (59, 41, 1.65), rz(-8), "paper")
        post.finish()
        for f in (0, 144):
            letters.keyframe_insert("scale", frame=f)
        track(letters, "Idle")
        for f in (0, 1):
            letters.scale = (0.00001,) * 3
            letters.keyframe_insert("scale", frame=f)
        track(letters, "TPose")
        letters.scale = (1, 1, 1)


# The brass moth unfolds from the wax seal in Moth Mail. Both wings
# hinge on the thorax, echoing the quills and the insignia on the hat.
moth = joint("Express post", body)
for label, stop in (("Idle", 144), ("TPose", 1)):
    for f in (0, stop):
        moth.scale = (0.001,) * 3
        moth.keyframe_insert("scale", frame=f)
    track(moth, label)
insect = Skin("Wax moth", moth)
insect.cut(
    "brass",
    [
        (11, 1, 1, 0, 0, 1.1),
        (7, 3, 2.5, 0, 0, 1.3),
        (3, 2, 1.9, 0, 0, 1.5),
        (-9, 1, 1, 0, 0, 1),
    ],
    6,
)
for s in (-1, 1):
    insect.f([(s * 0.4, 8, 0), (s * 8, 16, 1), (s * 1.9, 8, 0)], "milk")
insect.finish()
for s in (-1, 1):
    hinge = joint("Wing " + str(s), moth, (s * 1.5, 2, 0), neutral=identity)
    wing = Skin("Moon wings " + str(s), hinge)
    for lower in (False, True):
        outline = (
            [
                (0, 0),
                (14, 1),
                (26, -6),
                (23, -13),
                (17, -16),
                (23, -28),
                (15, -22),
                (6, -12),
                (0, -6),
            ]
            if lower
            else [(0, 3), (17, 16), (33, 19), (29, 8), (24, 1), (17, -3), (2, -3)]
        )
        for i, (x, y) in enumerate(outline):
            u, v = outline[i - 1]
            a = (s * x, y, 0)
            b = (s * u, v, 0)
            A = (s * x * 0.88, y * 0.85, 0.2)
            B = (s * u * 0.88, v * 0.85, 0.2)
            wing.f([a, b, B, A], "wine" if i % 3 else "brass", light=1.5)
            wing.f(
                [A, B, (s * 9, -6 if lower else 1, 1)],
                "paper" if i % 2 else "wick",
                light=1.65,
            )
    wing.medal((s * 18, 7, 1.6), 5.3, "seal", n=8)
    wing.medal((s * 15, -8, 1.5), 2.7, "red", n=6)
    wing.finish()

publish()
