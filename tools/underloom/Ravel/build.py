"""Ravel, the hero of Underloom. Builds src/prototypes/underloom/models/Ravel.glb.

Run with Blender 5.3 as a Python module: python tools/underloom/Ravel/build.py
Design space is centimetres: +X is the figure's left, +Y up, +Z the way it faces. Every joint rests unrotated
(arms and legs hang straight down) except the hat, so the game can pose limbs from plain angles.
There are no baked animations: player/hero/*.ts moves the joints.
"""

import json
import struct
import sys
from math import asin, copysign, cos, exp, pi, radians, sin, tau
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "characters"))
import packet
from packet import Skin, V, identity, rx, ry, rz

packet.setup(__file__)
packet.out = packet.here.parents[2] / "src/prototypes/underloom/models/Ravel.glb"
joints = {}


def joint(name, parent, p, r=identity):
    joints[name] = packet.joint(name, joints.get(parent), p, r)
    return joints[name]


def power(v, k):
    return copysign(abs(v) ** k, v)


class Part(Skin):
    """A rigid piece on a joint. Shading is painted per vertex and is the same all round, since the camera orbits."""

    def __init__(self, name, parent, offset=(0, 0, 0), rot=identity):
        super().__init__(name, joints[parent], offset, rot)

    def tube(self, tile, rows, n=8, vs=None, us=(0, 1), arc=(0, 1), flat=1, warp=None, caps=(None, None), glow=None):
        """rows = (y, half width, half depth, x, z, light). Column 0 is at the spine, the middle one at the front."""
        pts, lights = [], []
        for i, (y, w, d, x, z, k) in enumerate(rows):
            line, shade = [], []
            for j in range(n + 1):
                a = tau * (arc[0] + (arc[1] - arc[0]) * j / n - 0.5)
                p = V((x + w * power(sin(a), flat), y, z + d * power(cos(a), flat)))
                line.append(V(warp(p, i, j, a)) if warp else p)
                shade.append(k * (glow(i, a) if glow else 1))
            pts.append(line)
            lights.append(shade)
        self.grid(pts, tile, us=[us[0] + (us[1] - us[0]) * j / n for j in range(n + 1)], vs=vs, light=lights)
        for i, cap in zip((0, -1), caps):
            if cap:
                ring = pts[i][:-1]
                self.f(ring if i == 0 else ring[::-1], cap, light=rows[i][5] * 0.8)
        return pts

    def rod(self, tile, path, n=6, light=1, caps=("shade", "shade"), us=None):
        """A round bar along path = (x, y, z, radius). u runs along it, v around it."""
        rings = []
        side = None
        for i, (x, y, z, r) in enumerate(path):
            a, b = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]
            d = (V(b[:3]) - V(a[:3])).normalized()
            if side is None:
                side = d.cross(V((0, 0, 1)) if abs(d.z) < 0.9 else V((1, 0, 0))).normalized()
            side = (side - d * side.dot(d)).normalized()
            up = side.cross(d)
            rings.append([V((x, y, z)) + (side * cos(tau * k / n) + up * sin(tau * k / n)) * r for k in range(n + 1)])
        us = us or [i / (len(path) - 1) for i in range(len(path))]
        for i in range(len(rings) - 1):
            for k in range(n):
                self.f(
                    [rings[i][k], rings[i + 1][k], rings[i + 1][k + 1], rings[i][k + 1]],
                    tile,
                    [(us[i], k / n), (us[i + 1], k / n), (us[i + 1], (k + 1) / n), (us[i], (k + 1) / n)],
                    light if isinstance(light, (int, float)) else [light[i], light[i + 1], light[i + 1], light[i]],
                )
        for i, cap in zip((0, -1), caps):
            if cap:
                ring = rings[i][:-1]
                self.f(ring[::-1] if i == 0 else ring, cap)

    def slab(self, tile, outline, z0, z1, side, light=1, back=None):
        """A flat shape with thickness, its picture on the front (+Z)."""
        xs, ys = [p[0] for p in outline], [p[1] for p in outline]
        uv = [((x - min(xs)) / (max(xs) - min(xs)), (max(ys) - y) / (max(ys) - min(ys))) for x, y in outline]
        self.f([(x, y, z1) for x, y in outline], tile, uv, light)
        self.f([(x, y, z0) for x, y in reversed(outline)], back or tile, uv[::-1], light * 0.8)
        for i, (x, y) in enumerate(outline):
            u, v = outline[i - 1]
            self.f([(u, v, z0), (x, y, z0), (x, y, z1), (u, v, z1)], side, light=light * 0.75)

    def finish(self):
        return super().finish(recalc=False)


def circle(r, n, turn=0.0):
    return [(r * cos(tau * i / n + turn), r * sin(tau * i / n + turn)) for i in range(n)]


# ---------- skeleton ----------
joint("hips", None, (0, 58, 0))
joint("chest", "hips", (0, 10, 0))
joint("neck", "chest", (0, 24, -0.5))
joint("head", "neck", (0, 5, 0.5))
joint("hat", "head", (0, 14.8, -2.6), rx(-24))
joint("clapper", "hat", (0, 0.5, -18.6), rx(24))
joint("hairBack", "head", (0, 17, -8))
for s, side in ((1, "L"), (-1, "R")):
    joint("hair" + side, "head", (s * 12, 17, 3))
    joint("lid" + side, "head", (s * 5.8, 15.9, 11.6))
    joint("arm" + side, "chest", (s * 12.4, 20.4, 0))
    joint("fore" + side, "arm" + side, (0, -16.5, 0))
    joint("hand" + side, "fore" + side, (0, -15.5, 0))
    joint("fingers" + side, "hand" + side, (0, -5.6, 0))
    joint("tips" + side, "fingers" + side, (0, -3.6, 0))
    joint("leg" + side, "hips", (s * 5.6, -1, 0))
    joint("shin" + side, "leg" + side, (0, -25, 0))
    joint("foot" + side, "shin" + side, (0, -23.5, 0))
joint("crook", None, (-30, 50, 0))
joint("spool", "crook", (0, -41, 0))
joint("tip", "crook", (0, 86.5, 7))

# ---------- head ----------
RINGS = [
    (27, 6, 6, -1.5),
    (23, 11, 10.5, -0.5),
    (17, 12.6, 12.2, 0),
    (12, 12.5, 12.2, 0.1),
    (8.2, 11.4, 11.4, 0.7),
    (4.8, 8.6, 9.2, 2.0),
    (2.4, 5.4, 6.8, 3.4),
    (1.4, 2.3, 3.0, 5.6),
]


def front(x, y):
    """Depth of the face at a point, for things that lie on it."""
    for (y1, *a), (y0, *b) in zip(RINGS, RINGS[1:]):
        if y0 <= y <= y1:
            k = (y - y0) / (y1 - y0)
            w, d, z = (p + (q - p) * k for p, q in zip(b, a))
            return z + d * cos(asin(max(-1, min(1, x / w)))) ** 0.63
    return 12


head = Part("head_m", "head")
rows = []
for y, w, d, z in RINGS:
    rows.append(
        [
            (w * sin(tau * (j / 12 - 0.5)), y, z + d * power(cos(tau * (j / 12 - 0.5)), 0.63))
            for j in range(13)
        ]
    )
for i in range(len(rows) - 1):
    for j in range(12):
        q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
        p = [rows[a][b] for a, b in q]
        shade = [(1.02, 1.02, 1.03, 1.02, 0.99, 0.93, 0.84, 0.76)[a] for a, _ in q]
        if i == 0 or (i == 1 and not 4 <= j < 8):
            head.f(p, "black", light=1.4)  # scalp, in case the hair parts
        elif 3 <= j < 9:
            head.f(p, "face", [(0.5 + x / 26, (24.6 - y) / 24) for x, y, _ in p], shade)
        else:
            head.f(p, "nape", [(b % 4 / 4, a / 7) for a, b in q], shade)
head.f(rows[0][:-1], "black", light=1.4)
head.f(rows[-1][:-1][::-1], "nape", light=0.62)
# The nose is one small wedge.
z = front(0, 9)
head.f([(-1.1, 8.6, z - 0.1), (0, 8.2, z + 1.2), (0, 12, z + 0.2)], "nape", light=0.9)
head.f([(1.1, 8.6, z - 0.1), (0, 12, z + 0.2), (0, 8.2, z + 1.2)], "nape", light=1.12)
head.f([(-1.1, 8.6, z - 0.1), (1.1, 8.6, z - 0.1), (0, 8.2, z + 1.2)], "nape", light=0.62)
# A cap of hair under the bell, open to the face.
head.tube(
    "hair",
    [(25, 10, 10, 0, -2, 0.6), (18, 13.6, 13.2, 0, -0.8, 0.9), (11, 14, 13.6, 0, -1, 1), (4, 12.6, 12, 0, -2, 0.7)],
    9,
    arc=(-0.33, 0.33),
    vs=[0, 0.3, 0.62, 1],
)
# The crown, seen only when the bell is held up as a parachute.
head.tube("hair", [(28.6, 3, 2.8, 0, -2, 1.05), (27.3, 7.4, 7, 0, -1.8, 1), (25, 11.3, 10.5, 0, -1.2, 0.9), (22.4, 12.6, 12, 0, -1, 0.75)], 10, vs=[0, 0.3, 0.62, 1], caps=("black", None))
fringe = []
for i, (y, w, d, z) in enumerate([(24.4, 10.5, 7.6, 0.6), (20.6, 13.2, 12.4, 0.8), (15.8, 13.8, 13.4, 0.8), (11, 13.9, 13.2, 0.8)]):
    fringe.append(
        [
            (w * sin(a), y + 0.4 * sin(3 * a + 1) * i, z + d * power(cos(a), 0.75) - 0.12 * i * (j % 2))
            for j, a in enumerate([(j - 5) * 0.262 for j in range(11)])
        ]
    )
head.grid(fringe, "fringe", vs=[0, 0.3, 0.64, 1], light=[[0.62] * 11, [0.86] * 11, [1.05] * 11, [1] * 11])
head.finish()

# The lids drop over the painted eyes to blink and to sleep.
for s, side in ((1, "L"), (-1, "R")):
    lid = Part(f"lid{side}_m", "lid" + side, (-s * 5.8, -15.9, -11.6))
    xs = [s * 1.7, s * 5.6, s * 9.6]
    lid.grid(
        [[(x, y, front(x, y) + 0.42) for x in xs] for y in (16.4, 11.4)], "eyelid", light=[[1.05] * 3, [1.12] * 3]
    )
    lid.grid([[(x, y, front(x, y) + 0.47) for x in xs] for y in (11.6, 10.7)], "shade")
    lid.finish()

# Loose hair: a back curtain and one long lock before each ear, all to the jaw.
back = Part("hairBack_m", "hairBack", (0, -17, 8))
for k in range(5):
    lines = []
    a0 = (k - 2) * 0.62 + pi
    for i, (y, r, z) in enumerate([(17, 13.6, -1), (9, 14.8, -1.2), (2.5, 15.4, -1.8), (-3.5 - 1.5 * (k % 2), 16.6 + (k % 2), -2)]):
        lines.append(
            [((r + 0.5 * (k % 2)) * sin(a0 + (j - 1) * 0.38), y + 0.8 * sin(k * 2.1), z + (r + 0.4 * (k % 2)) * cos(a0 + (j - 1) * 0.38)) for j in range(3)]
        )
    back.grid(lines, "tress", vs=[0, 0.3, 0.64, 1], light=[[0.7] * 3, [1.02] * 3, [1.08] * 3, [0.92] * 3])
back.finish()
for s, side in ((1, "L"), (-1, "R")):
    lock = Part(f"hair{side}_m", "hair" + side, (-s * 12, -17, -3))
    for (a, spread, drop, lift), us in (((1.1, 0.27, -1.5, 0), (0, 1)), ((1.55, 0.34, -4.5, 0.7), (1, 0))):
        lines = []
        for i, (y, r) in enumerate([(18, 13.8), (10, 14.6 + lift), (3, 15 + lift), (drop, 14.2 + 2 * lift)]):
            lines.append(
                [(s * r * sin(a + t * spread - 0.05 * i), y, r * cos(a + t * spread - 0.05 * i) - 0.4) for t in (-1, 0, 1)]
            )
        lock.grid(lines, "tress", us=[us[0], 0.5, us[1]], vs=[0, 0.3, 0.64, 1], light=[[0.7] * 3, [1.03] * 3, [1.1] * 3, [0.95] * 3])
    lock.finish()

# ---------- the bell, worn as a hood ----------
bell = Part("hat_m", "hat")
N = 14
BELL = [
    (25.4, 4.0, 1.0),
    (24.6, 8.2, 1.1),
    (22.0, 11.4, 1.12),
    (17.4, 12.9, 1.04),
    (11.0, 13.5, 0.98),
    (6.2, 14.9, 0.96),
    (2.6, 17.8, 1.02),
    (0.4, 21.4, 1.12),
    (-1.0, 21.6, 0.9),
]


def crack(p, i, j, a):
    """The lip has lost a bite at the crack, back left; the edges no longer quite meet."""
    if j == 12 and i >= 6:
        k, up = ((0.985, 0.5), (0.92, 2.4), (0.9, 3.4))[i - 6]
        return (p.x * k, p.y + up, p.z * k)
    if j == 11 and i >= 7:
        return (p.x * 1.03, p.y - 0.5, p.z * 1.03)
    return p


bell.tube("hat", [(y, r, r, 0, 0, k) for y, r, k in BELL], N, vs=[0, 0.09, 0.22, 0.4, 0.62, 0.77, 0.89, 0.97, 1], warp=crack, caps=("patina", None))
lip = [(-1.0, 21.6, 0.85), (-0.6, 19.4, 0.72), (4.0, 14.9, 0.6), (14, 12.4, 0.42), (21.4, 8, 0.3)]
bell.tube("inside", [(y, r, r, 0, 0, k) for y, r, k in lip], N, vs=[1, 0.86, 0.55, 0.2, 0], us=(0, 3.999), warp=lambda p, i, j, a: crack(p, (8, 8, 6, 0, 0)[i], j, a), caps=(None, "black"))
bell.rod("brass", [(x, y, 0, r) for x, y, r in [(-3.6, 23.8, 1.5), (-3.4, 27.4, 1.2), (-1.6, 29.6, 1.05), (1.6, 29.6, 1.05), (3.4, 27.4, 1.2), (3.6, 23.8, 1.5)]], 5, 1.08)
bell.finish()

drop = Part("clapper_m", "clapper")
drop.rod("rope", [(0, 1.5, 0, 0.55), (0, -4.4, 0, 0.55)], 4, 0.95, (None, None))
drop.tube("brass", [(-3.8, 0.9, 0.9, 0, 0, 0.9), (-5.2, 1.2, 1.2, 0, 0, 1), (-8.4, 2.5, 2.5, 0, 0, 1.12), (-10.2, 2.7, 2.7, 0, 0, 1), (-11.8, 1.5, 1.5, 0, 0, 0.7)], 6, caps=("brass", "shade"))
drop.finish()

# ---------- body ----------
throat = Part("neck_m", "neck")
throat.tube("nape", [(9, 4.6, 4.8, 0, 1, 0.55), (3, 4.4, 4.6, 0, 0.6, 0.6), (-4, 5.4, 5.2, 0, 0, 0.5)], 6)


def coil(p, i, j, a):
    """The wrap sits higher at the nape, sags at the chest, and no two folds are level."""
    rise = -1.9 * cos(a) + 0.7 * sin(2 * a + 0.6) + 0.5 * sin(3 * a + i)
    return (p.x + 0.4 * sin(2 * a + i * 1.7), p.y + rise, p.z + 0.5 * cos(3 * a + i))


throat.tube(
    "scarf",
    [
        (5.6, 7.4, 7.2, 0, 0.9, 0.42),
        (8.4, 9.8, 9.4, 0, 0.5, 0.86),
        (8.4, 12.6, 12, 0, 0, 1.1),
        (5.2, 14.9, 13.8, 0, -0.3, 1.0),
        (3.6, 14.4, 13.4, 0, -0.3, 0.7),
        (2.0, 16.6, 15.2, 0, -0.2, 1.06),
        (-2.4, 17.2, 15.4, 0, 0, 0.96),
        (-5.4, 15.2, 13.2, 0, 0, 0.7),
        (-6, 11.4, 10, 0, 0, 0.4),
    ],
    12,
    vs=[0.02, 0.12, 0.24, 0.4, 0.5, 0.6, 0.8, 0.94, 1],
    warp=coil,
)
# The knot, a little left of the spine, where both tails leave.
throat.tube(
    "scarf",
    [(6.4, 3.0, 2.0, 3.2, -14.6, 0.9), (4.6, 4.6, 3.6, 3.2, -15.4, 1.1), (0.8, 4.8, 3.8, 3.2, -15.8, 1.04), (-2.6, 3.2, 2.6, 3.2, -15.2, 0.72)],
    6,
    vs=[0.1, 0.4, 0.7, 1],
    us=(0.1, 0.5),
    caps=("scarf", "scarf"),
)
throat.finish()


def blouse(p, i, j, a):
    """Cloth folds where it is gathered over the belt."""
    k = (0, 0, 0, 0.1, 0.35, 0.9, 0.4, 0)[i]
    return (p.x + k * 0.9 * sin(a * 5) * abs(sin(a)), p.y, p.z + k * 0.8 * cos(a * 4))


torso = Part("chest_m", "chest")
torso.tube(
    "chest",
    [
        (27, 7.6, 7, 0, 0, 0.5),
        (25, 11, 8.8, 0, -0.2, 0.8),
        (21.6, 13.4, 9.6, 0, -0.3, 1.04),
        (15.5, 13, 10.2, 0, 0, 1.04),
        (8.5, 11.8, 10, 0, 0.2, 1),
        (3.2, 12.4, 10.8, 0, 0.2, 1.0),
        (0.6, 11.4, 9.7, 0, 0, 0.7),
        (-3, 9, 7.6, 0, 0, 0.35),
    ],
    12,
    vs=[0, 0.06, 0.18, 0.4, 0.66, 0.88, 0.96, 1],
    flat=0.9,
    warp=blouse,
    caps=("shade", "shade"),
)
torso.finish()

pelvis = Part("hips_m", "hips")
pelvis.tube("breeches", [(13, 8.4, 7, 0, 0, 0.4), (9, 10.2, 8.6, 0, 0, 0.6), (2, 10.8, 9.4, 0, 0, 0.8), (-4.5, 8.2, 7.8, 0, 0, 0.6)], 8, us=(0, 3.999), caps=("shade", "shade"))
pelvis.tube("belt", [(12.6, 11, 9.4, 0, 0, 0.9), (12, 11.7, 10.1, 0, 0, 1.06), (8.8, 12, 10.4, 0, 0, 1), (8.2, 11.2, 9.7, 0, 0, 0.7)], 12, vs=[0, 0.12, 0.88, 1], flat=0.9)
pelvis.slab("buckle", [(-2.6, 7.7), (2.6, 7.7), (2.6, 13.1), (-2.6, 13.1)], 9.9, 11.3, "brass")
# A small tool pouch over the right buttock balances the scarf knot.
pelvis.tube("leather", [(10.4, 3.8, 2.2, -6.4, -10.4, 0.8), (9.6, 4.2, 2.8, -6.4, -10.6, 1.25), (3, 4.0, 3.0, -6.6, -11.4, 1.1), (1.6, 3.2, 2.2, -6.6, -11.2, 0.8)], 6, caps=("leather", "leather"))
pelvis.slab("belt", [(-10.4, 6.6), (-2.6, 6.6), (-2.6, 10.8), (-10.4, 10.8)], -14.0, -13.3, "leather")
pelvis.finish()


def flutes(p, i, j, a):
    """Eight stiff pleats that open towards the hem; the back hangs a touch lower."""
    k = 1 + (0, 0.012, 0.03, 0.05)[i] * (1 if j % 2 else -1)
    return (p.x * k, p.y - (0, 0, 0.5, 1.4)[i] * -cos(a) + (0, 0, 0.3, 0.7)[i] * sin(3 * a), p.z * k)


hem = [(9.4, 11.2, 9.6, 0, 0, 0.62), (4, 13, 11.4, 0, 0, 0.98), (-5, 16.2, 14.6, 0, 0, 1.02), (-13.4, 19.2, 17.4, 0, 0, 1.1)]
smock = Part("skirt_m", "hips")
smock.tube("skirt", hem, 16, vs=[0, 0.2, 0.6, 1], flat=0.94, warp=flutes)
smock.tube("lining", [(y + (0.4 if i == 3 else 0), w * 0.965, d * 0.965, x, z, (0.35, 0.5, 0.75, 0.95)[i]) for i, (y, w, d, x, z, _) in enumerate(hem)], 16, us=(0, 7.999), flat=0.94, warp=flutes)
smock.tube("skirt", [(-13.4, 19.2, 17.4, 0, 0, 0.8), (-13, 19.2 * 0.965, 17.4 * 0.965, 0, 0, 0.6)], 16, vs=[0.96, 0.99], flat=0.94, warp=lambda p, i, j, a: flutes(p, 3, j, a))
smock.finish()

# ---------- arms ----------
for s, side in ((1, "L"), (-1, "R")):
    arm = Part(f"arm{side}_m", "arm" + side)
    arm.tube(
        "sleeve",
        [
            (3.2, 2.4, 3.2, -s * 1.2, 0, 0.62),
            (1.8, 4.8, 5.2, -s * 0.5, 0, 0.98),
            (-2.5, 5.8, 5.9, s * 0.2, 0, 1.08),
            (-8.0, 6.3, 6.2, s * 0.2, 0, 1.0),
            (-10.8, 6.0, 5.9, 0, 0, 0.8),
            (-11, 6.9, 6.8, 0, 0, 1.12),
            (-14.2, 6.8, 6.7, 0, 0, 1.02),
        ],
        8,
        vs=[0, 0.12, 0.3, 0.56, 0.7, 0.72, 1],
        caps=("sleeve", None),
    )
    arm.tube("lining", [(-14.2, 6.8, 6.7, 0, 0, 0.8), (-13.7, 5.6, 5.5, 0, 0, 0.6), (-9, 4.2, 4.2, 0, 0, 0.4)], 8, caps=(None, "black"))
    arm.finish()
    fore = Part(f"fore{side}_m", "fore" + side)
    fore.tube(
        "bandage",
        [
            (4.2, 2.2, 2.2, 0, 0, 0.5),
            (2, 3.4, 3.4, 0, 0, 0.66),
            (-3, 3.7, 3.8, 0, 0, 0.94),
            (-8.5, 3.5, 3.5, 0, 0, 1.06),
            (-13, 2.8, 2.9, 0, 0, 1.02),
            (-16.4, 2.3, 2.7, 0, 0, 0.86),
        ],
        8,
        vs=[0, 0.08, 0.32, 0.6, 0.83, 1],
        caps=("bandage", "shade"),
    )
    # A loose end that never stays tucked in.
    fore.grid([[(s * 2.8, -11, -1.4), (s * 2.6, -12.4, -2.4)], [(s * 5.4, -13.6, -3.8), (s * 4.6, -14.6, -4.6)], [(s * 5.6, -17.2, -4.8), (s * 4.6, -17.6, -5.8)]], "bandage", us=[0.1, 0.3], light=[[0.9] * 2, [1.05] * 2, [1] * 2])
    fore.finish()

    # Hands hang with the palm to the thigh: thickness on X, thumb towards +Z.
    m = -s  # towards the palm
    palm = Part(f"hand{side}_m", "hand" + side)
    sections = [(1.2, 1.7, 2.3, 0), (-1.5, 1.7, 2.7, 0.1), (-4, 1.65, 3.2, 0.2), (-6.1, 1.45, 3.2, 0.1)]
    ring = [
        [(m * -t, y, z + w * 0.86), (m * -t * 1.1, y, z), (m * -t, y, z - w * 0.86), (m * t * 0.6, y, z - w), (m * t, y, z), (m * t * 0.6, y, z + w)]
        for y, t, w, z in sections
    ]
    for i in range(3):
        for k in range(6):
            q = (k + 1) % 6
            palm.f([ring[i][k], ring[i + 1][k], ring[i + 1][q], ring[i][q]], "hand", [(k / 6, i / 3), (k / 6, (i + 1) / 3), ((k + 1) / 6, (i + 1) / 3), ((k + 1) / 6, i / 3)], 0.94 if k < 2 else 0.84)
    palm.f(ring[0][::-1], "shade")
    palm.f(ring[3], "finger", light=0.7)

    def digit(part, stages, light=1):
        """A four-sided finger through (x, y, z, half thickness, half width)."""
        rings = [[(x + a * t, y, z + b * w) for a, b in ((-1, -1), (-1, 1), (1, 1), (1, -1))] for x, y, z, t, w in stages]
        for i in range(len(rings) - 1):
            for k in range(4):
                q = (k + 1) % 4
                part.f([rings[i][k], rings[i + 1][k], rings[i + 1][q], rings[i][q]], "finger", [(0.1, i / 3), (0.1, (i + 1) / 3), (0.9, (i + 1) / 3), (0.9, i / 3)], light * (0.98, 0.9, 0.86, 0.8)[k])
        part.f(rings[-1], "finger", [(0.2, 0.92), (0.8, 0.92), (0.8, 1), (0.2, 1)], light * 0.9)

    digit(palm, [(m * 0.6, -1.4, 1.8, 1.2, 1.3), (m * 1.8, -4.2, 4.4, 1.0, 1.05), (m * 2.6, -7.0, 5.1, 0.85, 0.85), (m * 2.9, -8.6, 5.0, 0.5, 0.5)])
    palm.finish()
    knuckles, ends = Part(f"fingers{side}_m", "fingers" + side), Part(f"tips{side}_m", "tips" + side)
    for k, (reach, w) in enumerate([(0.93, 0.72), (1.02, 0.78), (1.0, 0.76), (0.82, 0.66)]):
        z = 2.45 - k * 1.55
        digit(knuckles, [(0, 0.7, z, 1.1, w), (0, -3.9 * reach, z * 1.02, 0.95, w * 0.95)], 1.02 - 0.03 * k)
        digit(ends, [(0, 0.5, z * 1.02, 0.93, w * 0.93), (m * 0.2, -2.1 * reach, z * 1.03, 0.8, w * 0.86), (m * 0.5, -3.9 * reach, z * 1.03, 0.5, w * 0.6)], 1.02 - 0.03 * k)
    knuckles.finish()
    ends.finish()

# ---------- legs ----------
for s, side in ((1, "L"), (-1, "R")):
    thigh = Part(f"leg{side}_m", "leg" + side)
    thigh.tube("breeches", [(4, 3, 4, 0, 0, 0.5), (1.5, 5.0, 5.9, 0, 0, 0.7), (-4, 5.5, 6.1, 0, 0, 0.8), (-9.5, 5.6, 5.9, 0, 0, 0.95), (-10.4, 4.6, 4.9, 0, 0, 0.6)], 8, us=(0, 1.999), caps=("shade", None))
    thigh.tube("stocking", [(-8, 4.5, 4.9, 0, 0, 0.62), (-14, 4.3, 4.7, 0, 0, 0.94), (-20, 3.8, 4.1, 0, 0.1, 1.02), (-25, 3.7, 4.0, 0, 0.3, 1), (-28, 2.5, 2.7, 0, 0, 0.7)], 8, vs=[0, 0.15, 0.3, 0.42, 0.5], caps=(None, "stocking"))
    thigh.finish()
    shin = Part(f"shin{side}_m", "shin" + side)
    shin.tube("stocking", [(2.6, 2.5, 2.7, 0, 0, 0.8), (0.6, 3.6, 3.95, 0, 0.2, 1), (-5, 3.7, 4.2, 0, -0.6, 1.02), (-10, 3.6, 4.0, 0, -0.7, 0.72)], 8, vs=[0.42, 0.48, 0.62, 0.74], caps=("stocking", None))
    shin.tube(
        "boot",
        [(-9.4, 3.8, 4.0, 0, -0.5, 0.35), (-9, 5.2, 5.6, 0, -0.5, 0.95), (-8.6, 6.0, 6.4, 0, -0.5, 1.12), (-11.4, 5.7, 6.0, 0, -0.5, 0.98), (-16.6, 4.8, 5.5, 0, -0.4, 1.0), (-21.5, 4.8, 5.9, 0, 0, 0.96), (-25.4, 4.8, 5.9, 0, 0.4, 0.66)],
        8,
        vs=[0.99, 0.02, 0.0, 0.13, 0.48, 0.82, 1],
        caps=(None, "shade"),
    )
    shin.finish()
    foot = Part(f"foot{side}_m", "foot" + side)
    ring = foot.tube(
        "shoe",
        [
            (3.4, 4.8, 5.6, 0, 0, 0.7),
            (0.8, 5.5, 7.2, 0, 0.9, 1.08),
            (-1.8, 6.1, 10.6, s * 0.3, 3.8, 1.1),
            (-4.0, 6.6, 12.8, s * 0.5, 5.2, 1.04),
            (-5.4, 6.7, 13, s * 0.5, 5.3, 0.96),
            (-5.6, 7.3, 13.7, s * 0.5, 5.3, 1.06),
            (-7.0, 7.3, 13.7, s * 0.5, 5.3, 0.95),
            (-8.5, 7.0, 13.2, s * 0.5, 5.3, 0.8),
        ],
        10,
        vs=[0, 0.14, 0.3, 0.54, 0.67, 0.7, 0.84, 1],
        flat=0.8,
        caps=("shoe", None),
    )[-1][:-1]
    foot.f(ring[::-1], "sole", [((p.x - s * 0.5) / 14.4 + 0.5, 1 - (p.z + 8) / 26.6) for p in ring[::-1]], 0.95)
    foot.finish()

# ---------- the Crook ----------
staff = Part("crook_m", "crook")
staff.rod("brass", [(0, -48, 0, 1.0), (0, -20, 0, 1.25), (0, -13, 0, 1.3)], 6, 0.95, us=[0, 0.42, 0.52])
staff.rod("grip", [(0, -13.4, 0, 1.75), (0, -12.6, 0, 2.0), (0, 11.6, 0, 1.95), (0, 12.4, 0, 1.7)], 6, [0.8, 1, 1.04, 0.8], us=[0, 0.05, 0.95, 1])
staff.rod("brass", [(0, 12, 0, 1.3), (0, 22, 0, 1.3), (0, 24, 0, 1.9), (0, 26, 0, 1.3), (0, 58, 0, 1.15), (0, 61, 0, 1.75), (0, 64, 0, 1.2)], 6, [0.9, 1, 1.12, 0.92, 1, 1.15, 1], us=[0, 0.14, 0.17, 0.2, 0.86, 0.93, 1])
# A crochet hook's throat, drawn large: a slim neck, a full turn over the top and a barb that points home.
HOOK = [(0, 64, 0, 1.3), (0, 71, -0.9, 1.35), (0, 77.5, -0.7, 1.7), (0, 83, 1.6, 2.0), (0, 86, 5.6, 2.0), (0, 85, 9.8, 1.75), (0, 81, 12.2, 1.35), (0, 77.4, 11.7, 0.9), (0, 75, 9.4, 0.3)]
staff.rod("bright", HOOK, 6, [0.95, 1, 1.02, 1.05, 1.12, 1.1, 1.05, 1, 1])
staff.rod("brass", [(0, -46.6, 0, 1.2), (0, -48, 0, 2.1), (0, -50.4, 0, 1.9), (0, -52, 0, 0.8)], 6, 1.05)
staff.finish()
spool = Part("spool_m", "spool")
spool.tube("wood", [(4.6, 1.4, 1.4, 0, 0, 0.9), (4.4, 4.2, 4.2, 0, 0, 1.12), (3.1, 4.2, 4.2, 0, 0, 0.95), (2.9, 3, 3, 0, 0, 0.6)], 8)
spool.tube("thread", [(3.2, 3.1, 3.1, 0, 0, 0.72), (1.8, 3.7, 3.7, 0, 0, 1.08), (-1.8, 3.8, 3.8, 0, 0, 1.08), (-3.2, 3.1, 3.1, 0, 0, 0.74)], 8)
spool.tube("wood", [(-2.9, 3, 3, 0, 0, 0.6), (-3.1, 4.2, 4.2, 0, 0, 1.12), (-4.4, 4.2, 4.2, 0, 0, 0.95), (-4.6, 1.4, 1.4, 0, 0, 0.8)], 8)
spool.finish()

# ---------- the lens, kept up a sleeve ----------
joint("lens", "handL", (-2.4, -8.6, 2.0))
glass = Part("lens_m", "lens")
for i in range(9):
    a, b = (tau * (i + q) / 9 for q in (0, 1))
    for r0, z0, r1, z1, k in ((3.6, 0.5, 4.8, 0.5, 1.12), (4.8, 0.5, 4.8, -0.5, 0.9), (4.8, -0.5, 3.6, -0.5, 0.8), (3.6, -0.5, 3.6, 0.5, 0.7)):
        glass.f([(z0, r0 * sin(a), r0 * cos(a)), (z1, r1 * sin(a), r1 * cos(a)), (z1, r1 * sin(b), r1 * cos(b)), (z0, r0 * sin(b), r0 * cos(b))], "bright", light=k)
glass.f([(0, 3.7 * sin(tau * i / 9), 3.7 * cos(tau * i / 9)) for i in range(9)], "steel", light=1.1)
glass.rod("grip", [(0, -4.4, 0, 0.7), (0, -9.5, 0, 0.9)], 5)
glass.finish()

# ---------- scarf tails: a row of vertices for each simulated knot of cloth ----------
for name, x, length, count in (("tailA", 4.6, 84, 9), ("tailB", 1.6, 64, 8)):
    joint(name, None, (x, 92, -16))
    ribbon = Part(name + "_m", name)
    lines, light = [], []
    for i in range(count):
        k = i / (count - 1)
        w = 4.2 + 2.6 * min(1, k * 1.8)
        lines.append([(-w, -length * k, 0), (0, -length * k, 0.9), (w, -length * k, 0)])
        light.append([1.0 - 0.3 * exp(-k * 9), 1.12 - 0.3 * exp(-k * 9), 0.98 - 0.3 * exp(-k * 9)])
    w0 = 1 - length / 84  # the short tail starts further along the same cloth
    for i in range(count - 1):
        for j in range(2):
            u0, u1 = (w0 + (1 - w0) * q / (count - 1) for q in (i, i + 1))
            v0, v1 = j / 2, (j + 1) / 2
            ribbon.f(
                [lines[i][j], lines[i + 1][j], lines[i + 1][j + 1], lines[i][j + 1]],
                "tail",
                [(u0, v0), (u1, v0), (u1, v1), (u0, v1)],
                [light[i][j], light[i + 1][j], light[i + 1][j + 1], light[i][j + 1]],
            )
    ribbon.finish()

# ---------- notions: worn size, centred, facing +Z ----------
joint("notions", None, (0, 0, 0))


def notion(name):
    joint("n_" + name, "notions", (0, 0, 0))
    return Part("n_" + name + "_m", "n_" + name)


p = notion("thimble")
p.tube("thimble", [(4.2, 0.6, 0.6, 0, 0, 1.1), (3.6, 2.3, 2.3, 0, 0, 1.1), (-2.6, 3.2, 3.2, 0.3, 0, 1), (-3.6, 3.8, 3.8, 0.4, 0, 1.08), (-4, 3.4, 3.4, 0.4, 0, 0.7), (1.5, 2.2, 2.2, 0, 0, 0.3)], 8, vs=[0, 0.04, 0.78, 0.92, 1, 0.98], caps=("thimble", "black"))
p.finish()
p = notion("button")
p.slab("horn", circle(4.6, 10), -0.7, 0.7, "leather", 1.1)
p.finish()
p = notion("eyelet")
for i in range(8):
    a, b = (tau * (i + q) / 8 for q in (0, 1))
    for r0, z0, r1, z1, k in ((2.4, 0.2, 3.3, 1.1, 1.15), (3.3, 1.1, 4.4, 0.1, 1), (4.4, 0.1, 2.4, -0.8, 0.7), (2.4, -0.8, 2.4, 0.2, 0.6)):
        p.f([(r0 * cos(a), r0 * sin(a), z0), (r1 * cos(a), r1 * sin(a), z1), (r1 * cos(b), r1 * sin(b), z1), (r0 * cos(b), r0 * sin(b), z0)], "bright", light=k)
p.finish()
p = notion("bodkin")
p.rod("steel", [(0, -17, 0, 0.12), (0, -11, 0, 0.62), (0, 9, 0, 0.8), (0, 11, 0, 0.7)], 5, 1.05)
p.tube("bone", [(10.6, 0.8, 0.8, 0, 0, 0.8), (12, 2.1, 2.1, 0, 0, 1), (14.2, 2.1, 2.1, 0, 0, 1.1), (15.8, 0.7, 0.7, 0, 0, 1.12)], 6, caps=(None, "bone"))
p.finish()
p = notion("bobbin")
p.tube("steel", [(4.4, 1, 1, 0, 0, 0.7), (4.2, 3.6, 3.6, 0, 0, 1.05), (3.4, 3.6, 3.6, 0, 0, 0.9), (3.2, 2.4, 2.4, 0, 0, 0.6)], 8, caps=("shade", None))
p.tube("thread", [(3.4, 2.6, 2.6, 0, 0, 0.8), (0, 3.4, 3.4, 0, 0, 1.08), (-3.4, 2.6, 2.6, 0, 0, 0.8)], 8)
p.tube("steel", [(-3.2, 2.4, 2.4, 0, 0, 0.6), (-3.4, 3.6, 3.6, 0, 0, 1.05), (-4.2, 3.6, 3.6, 0, 0, 0.9), (-4.4, 1, 1, 0, 0, 0.7)], 8, caps=(None, "shade"))
p.finish()
p = notion("felt")  # a spat: open below, laced at the front
p.tube("felt", [(5, 6.0, 6.8, 0, 0, 1.05), (0, 6.2, 7.6, 0, 0.6, 1), (-3.4, 7.0, 11.4, 0, 3.4, 1.04), (-4.4, 7.4, 12.4, 0, 4.0, 0.9)], 10, flat=0.85, vs=[0, 0.4, 0.8, 1])
p.finish()
p = notion("wax")
p.box("wax", (0, 0, 0), (9, 6.2, 4), rz(4), "wax")
p.finish()
p = notion("chalk")
p.slab("chalk", [(-4.2, -3.2), (4.2, -3.2), (3.4, -1.8), (0.6, 4.2), (-0.6, 4.2), (-3.4, -1.8)], -0.8, 0.8, "bone", 1.05)
p.finish()
p = notion("pinch")
p.slab("tin", circle(3.9, 9), -1.2, 1.2, "copper", 1.08)
p.finish()
p = notion("button-eye")
p.slab("eye", circle(4.3, 10), -0.6, 0.6, "shade", 1.15)
p.f([(-1.2, -1.6, 0.75), (-0.5, -1.9, 0.75), (1.4, 1.6, 0.75), (0.7, 1.9, 0.75)], "bone")
p.finish()


def ball(part, tile, r, squash=1.0, y=0.0, n=8, light=1.0):
    """A round thing in four rings, lit from above."""
    rows = [(y + r * squash * cos(a), max(0.3, r * sin(a)), max(0.3, r * sin(a)), 0, 0, light * k) for a, k in ((0.25, 1.15), (0.8, 1.12), (1.4, 1.02), (2.05, 0.86), (2.7, 0.66))]
    part.tube(tile, rows, n, caps=(tile, "shade"))


p = notion("muffle")  # a skirt of green baize, tied at the top
p.tube("baize", [(4.6, 2.2, 2.2, 0, 0, 1.1), (3.4, 1.7, 1.7, 0, 0, 0.75), (1, 3.4, 3.4, 0, 0, 1.05), (-4.4, 5.2, 5.2, 0, 0, 0.92)], 8, vs=[0, 0.15, 0.4, 1], warp=lambda q, i, j, a: q if i < 3 else (q[0], q[1] - (1.6 if j % 2 else 0), q[2]), caps=("baize", None))
p.tube("rope", [(3.9, 2.1, 2.1, 0, 0, 1.1), (2.9, 2.1, 2.1, 0, 0, 0.8)], 8)
p.finish()
p = notion("metronome")
for z, k in ((2.6, 1), (-2.6, 0.7)):
    q = [(-4, -6, z), (4, -6, z), (1.7, 6, z * 0.5), (-1.7, 6, z * 0.5)]
    p.f(q if z > 0 else q[::-1], "wood", light=k)
for s in (1, -1):
    q = [(s * 4, -6, 2.6), (s * 4, -6, -2.6), (s * 1.7, 6, -1.3), (s * 1.7, 6, 1.3)]
    p.f(q if s > 0 else q[::-1], "wood", light=0.8)
p.box("brass", (0, -6.4, 0), (9.4, 1.4, 6.4), identity, "brass")
p.rod("bright", [(-0.4, -4, 2.9, 0.4), (3.2, 8.4, 1.4, 0.35)], 4, 1.1)
p.box("copper", (1.9, 3.8, 2), (2.2, 1.6, 1.2), rz(-16), "copper")
p.finish()
p = notion("tape")  # over the shoulders, an end down either side
half = [(5.2, -4.5, 13.6), (5.6, 4, 13.8), (6.6, 12, 13.4), (8.4, 20, 9.6), (9.6, 24.4, 3), (8.4, 25.4, -4.4), (4.4, 25, -9.4)]
path = [V(q) for q in half] + [V((-x, y, z)) for x, y, z in half[::-1]]
for a, b, i in ((path[i], path[i + 1], i) for i in range(len(path) - 1)):
    out_a, out_b = (V((q.x * 0.4, 0.6, q.z)).normalized() for q in (a, b))
    d = (b - a).normalized()
    wa, wb = (d.cross(o).normalized() * 1.5 for o in (out_a, out_b))
    p.f([a - wa, a + wa, b + wb, b - wb], "tape", [(i / 13, 1), (i / 13, 0), ((i + 1) / 13, 0), ((i + 1) / 13, 1)], 1.05 if a.z > 0 else 0.8)
for s in (1, -1):
    p.box("bright", (s * 5.2, -5, 13.7), (3.4, 1.2, 0.6), identity, "bright")
p.finish()
p = notion("magpie")
p.slab("black", [(-6.8, -3.4), (-2.6, -1.6), (0.6, -3), (3.4, -1), (4, 1.6), (6.6, 2.4), (4.2, 3.8), (2, 4.2), (0.2, 2.6), (-3, 0.6)], -0.5, 0.5, "steel", 1.3)
p.slab("wing", [(-5.4, -1.8), (-0.6, -2), (1.8, 0.2), (0.8, 1.9), (-2, 0.8)], 0.5, 1.1, "bone", 1.1)
p.slab("bone", [(0.8, -2.5), (3.2, -0.9), (2.4, 0.2), (1.4, -0.6)], 0.5, 0.9, "bone", 1.05)
p.finish()
p = notion("kitetail")  # hangs from the knot at the top
fall = [(0, 0, 0), (0.8, -8, -1), (-0.6, -16, 0.4), (0.7, -24, -0.6), (0, -32, 0.4)]
p.rod("bone", [(*q, 0.35) for q in fall], 3, 0.9)
for i, tile in enumerate(("tomato", "bone", "wing", "tomato", "flame")):
    x, y, z = fall[i]
    y -= 1.5
    for s in (1, -1):
        q = [(x, y, z), (x + s * 4.4, y + 2.1, z + 0.6), (x + s * 3.7, y - 2.1, z + 0.6)]
        p.f(q if s < 0 else q[::-1], tile, light=1.05 if s > 0 else 0.86)
p.finish()
p = notion("lightningrod")
p.rod("copper", [(0, -7, 0, 1.6), (0, -4, 0, 1.2), (0, 3, 0, 1.0)], 6, 1.05)
ball(p, "patina", 2.5, 1, 4.4)
p.rod("bright", [(0, 6, 0, 0.95), (0, 12, 0, 0.7), (0, 18, 0, 0.1)], 5, 1.1)
for a in (0.4, 2.5, 4.6):
    p.rod("copper", [(0, 6.2, 0, 0.5), (2.6 * cos(a), 7.6, 2.6 * sin(a), 0.45), (3.2 * cos(a), 10.4, 3.2 * sin(a), 0.1)], 4, 1.05)
p.finish()
p = notion("weathervane")
p.rod("steel", [(0, -7, 0, 0.6), (0, 2.5, 0, 0.5)], 5)
p.rod("copper", [(0, -1.8, -6.6, 0.45), (0, -1.8, 5.4, 0.45)], 4, 1.05)
bird = [(-5.4, 7.6), (-4.2, 3.6), (-1.6, 1.8), (1.4, 1.8), (3.2, 4), (3.4, 6.6), (5, 7), (3.4, 8), (3.6, 9.8), (2.2, 9), (1.2, 9.6), (1.4, 6.6), (-1.2, 5), (-2.8, 6), (-3.4, 9.4)]
for x, order in ((0.45, 1), (-0.45, -1)):
    p.f([(x, b, a) for a, b in bird][::-order], "steel", [(0.5 + a / 12, 1 - b / 10) for a, b in bird][::-order], 1.12 if order > 0 else 0.95)
for i in range(len(bird)):
    (a, b), (c, d) = bird[i - 1], bird[i]
    p.f([(-0.45, b, a), (0.45, b, a), (0.45, d, c), (-0.45, d, c)], "steel", light=0.75)
p.f([(0.5, 9.4, 1.2), (0.5, 11, 2), (0.5, 9.7, 2.5), (0.5, 11, 3.4), (0.5, 9.2, 3.6)], "tomato", light=1.1)
p.f([(-0.5, 9.2, 3.6), (-0.5, 11, 3.4), (-0.5, 9.7, 2.5), (-0.5, 11, 2), (-0.5, 9.4, 1.2)], "tomato", light=1)
p.f([(0, -3.6, 5), (0, -1.8, 8.6), (0, 0, 5)], "copper", light=1.2)
p.finish()
p = notion("patchwork")
rows = [[(x * 8.4, -y * 8.4, 1.6 - 0.09 * (x * 3) ** 2 + (0.5 if (i + j) % 2 else 0)) for j, x in enumerate((-1, -1 / 3, 1 / 3, 1))] for i, y in enumerate((-1, -1 / 3, 1 / 3, 1))]
p.grid(rows, "quilt", light=[[1.08 - 0.07 * i] * 4 for i in range(4)])
p.slab("quilt", [(-8.6, -8.6), (8.6, -8.6), (8.6, 8.6), (-8.6, 8.6)], -0.4, 0.2, "bone", 0.7)
p.finish()
p = notion("salt")  # alum, in a twist of paper
p.tube("bone", [(5.6, 2.6, 2.6, 0, 0, 1.12), (3.2, 0.9, 0.9, 0, 0, 0.7), (1, 3, 3, 0, 0, 1), (-2.4, 3.8, 3.8, 0, 0, 0.96), (-4.6, 2.2, 2.2, 0, 0, 0.75)], 7, caps=("alum", "shade"))
p.slab("alum", [(-2.4, -3), (1.6, -3.2), (2.9, -0.6), (1.2, 1.8), (-1.9, 1.3)], 2.6, 4.6, "alum", 1.25)
p.finish()
p = notion("soap")
p.slab("rose", [(-2.6, -5), (2.6, -5), (3.1, 0), (2.3, 4.6), (0, 5.8), (-2.3, 4.6), (-3.1, 0)], -0.9, 0.9, "rose", 1.1)
p.finish()
p = notion("spore")
ball(p, "puff", 5, 0.86, 0, 9)
p.tube("shade", [(4.0, 1.5, 1.5, 0, 0, 1.2), (4.9, 1.2, 1.2, 0, 0, 1.5)], 6, caps=(None, None))
p.f([(1.2 * cos(tau * i / 6), 4.5, -1.2 * sin(tau * i / 6)) for i in range(6)], "black")
p.finish()
p = notion("candle")
p.tube("bone", [(4.2, 1.9, 1.9, 0, 0, 1.25), (3.6, 2.3, 2.3, 0, 0, 1.2), (-2.6, 2.4, 2.4, 0, 0, 1), (-4, 3.8, 3.6, 0.3, 0, 0.9)], 8, caps=("bone", "shade"))
p.rod("bone", [(1.9, 3.6, 1.3, 0.7), (2.4, 0, 1.6, 0.8), (2.5, -1.6, 1.7, 0.5)], 4, 1.25)
p.rod("black", [(0, 4, 0, 0.35), (0.4, 6.2, 0, 0.25)], 4)
p.finish()
p = notion("partner")
p.slab("paper", [(-3.6, -5), (3.6, -5), (3.6, 5), (-3.6, 5)], -0.3, 0.3, "bone", 1.1)
p.finish()
p = notion("whistle")
for s in (1, -1):
    p.rod("rope", [(s * 5.2, 13, -1.6, 0.4), (s * 2.6, 6, 0, 0.4), (0, 2.6, 0, 0.4)], 3, 1.05)
p.tube("thimble", [(2.8, 1.2, 1.2, 0, 0, 1.15), (2.2, 2, 2, 0, 0, 1.12), (-2.8, 2.7, 2.7, 0, 0, 1), (-3.5, 3.1, 3.1, 0, 0, 1.1)], 8, vs=[0, 0.05, 0.8, 1], caps=("thimble", "black"))
p.f([(-1.2, -0.6, 2.6), (1.2, -0.6, 2.6), (1.1, 0.7, 2.5), (-1.1, 0.7, 2.5)], "black")
p.finish()
p = notion("sinker")
p.tube("lead", [(6, 0.5, 0.5, 0, 0, 1.2), (3, 1.4, 1.4, 0, 0, 1.2), (0, 2.8, 2.8, 0, 0, 1.1), (-2.8, 3.6, 3.6, 0, 0, 0.95), (-5, 2.4, 2.4, 0, 0, 0.7)], 8, caps=("lead", "shade"))
p.rod("bright", [(1.3 * sin(0.6 + tau * i / 9), 7 - 1.3 * cos(0.6 + tau * i / 9), 0, 0.4) for i in range(9)], 4)
p.finish()
p = notion("cushion")  # a tomato, with its small one on a string
ball(p, "tomato", 4.8, 0.74, 0, 9, 1.05)
for i in range(5):
    a = tau * i / 5
    p.f([(0, 3.7, 0), (2.6 * cos(a + 0.35), 3.5, -2.6 * sin(a + 0.35)), (4.4 * cos(a), 2.4, -4.4 * sin(a)), (2.6 * cos(a - 0.35), 3.5, -2.6 * sin(a - 0.35))][::-1], "leaf", light=1.05)
for a, r in ((0.6, 2.6), (2.7, 3), (4.4, 2.4)):
    p.rod("steel", [(r * cos(a), 2.6, r * sin(a), 0.22), (r * 1.7 * cos(a), 6.6, r * 1.7 * sin(a), 0.22)], 3, 1.1)
    p.rod("bone", [(r * 1.7 * cos(a), 6.4, r * 1.7 * sin(a), 0.7), (r * 1.85 * cos(a), 7.4, r * 1.85 * sin(a), 0.5)], 4, 1.1, caps=("bone", "bone"))
p.finish()
p = notion("seed")
p.rod("leaf", [(0, -6, 0, 0.45), (0.3, -1, 0.3, 0.45), (-0.4, 3, 0, 0.35)], 4, 0.8)
for s, y, k in ((1, 3, 1.15), (-1, 1.4, 0.98)):
    q = [(0, y, 0), (s * 2.6, y + 2.8, 1.2), (s * 6.4, y + 3.4, 0.6), (s * 3.8, y + 0.4, 1.4)]
    p.f(q if s < 0 else q[::-1], "leaf", light=k)
p.finish()


# ---------- export ----------
def export():
    shader = packet.node("BsdfPrincipled", 140, 580)
    packet.link(packet.tex.outputs[0], shader.inputs["Base Color"])
    packet.link(packet.tex.outputs[1], shader.inputs["Alpha"])
    packet.link(shader.outputs[0], packet.dest.inputs[0])
    bpy.ops.export_scene.gltf(filepath=str(packet.out), export_format="GLB", export_vertex_color="ACTIVE", export_normals=False, export_animations=False)
    data = packet.out.read_bytes()
    length = struct.unpack_from("<I", data, 12)[0]
    j = json.loads(data[20 : 20 + length])
    for m in j["materials"]:
        m.update(name="ravel", extensions={"KHR_materials_unlit": {}}, doubleSided=True, alphaMode="MASK", alphaCutoff=0.5)
    j.setdefault("extensionsUsed", []).append("KHR_materials_unlit")
    j["samplers"] = [{"magFilter": 9728, "minFilter": 9986}]
    for t in j["textures"]:
        t["sampler"] = 0
    raw = json.dumps(j, separators=(",", ":")).encode()
    raw += b" " * (-len(raw) % 4)
    rest = data[20 + length :]
    packet.out.write_bytes(struct.pack("<4sIIII", b"glTF", 2, 20 + len(raw) + len(rest), len(raw), 0x4E4F534A) + raw + rest)
    names = [n.get("name", "") for n in j["nodes"] if "mesh" in n]
    count = {n["name"]: sum(j["accessors"][p["indices"]]["count"] // 3 for p in j["meshes"][n["mesh"]]["primitives"]) for n in j["nodes"] if "mesh" in n}
    body = sum(v for k, v in count.items() if not k.startswith("n_"))
    print("Ravel:", body, "triangles;", sum(count.values()) - body, "in notions;", len(names), "parts;", packet.out.stat().st_size // 1024, "kB")
    print(count)


export()
