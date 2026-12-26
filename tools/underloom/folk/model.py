"""Low-poly figures made of rigid parts on named joints, written straight to a GLB.

Design space is centimetres: +X is the figure's left, +Y up, +Z the way it faces.
Every joint's rest frame is axis-aligned, so game code can animate with plain rotations. A joint may be posed
for the bake and for the file's default stance.

The whole figure is one skinned mesh with one bone per joint: one draw call. A second mesh holds the faces whose
tile name starts with "glow", which the game draws unlit and can fade.

Shade is baked here: rays from every corner find armpits, the inside of coats and the underside of brims.
Run with Blender's Python (bpy is only used for its ray caster).
"""

import json
import math
import struct
from math import cos, pi, radians, sin, tau
from pathlib import Path

import bpy  # noqa: F401  (loads mathutils)
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

V = Vector
I3 = Matrix.Identity(3)


def rx(t):
    return Matrix.Rotation(radians(t), 3, "X")


def ry(t):
    return Matrix.Rotation(radians(t), 3, "Y")


def rz(t):
    return Matrix.Rotation(radians(t), 3, "Z")


def facing(down, front):
    """World frame whose -Y runs along `down` and whose +Z leans to `front`."""
    y = -V(down).normalized()
    z = V(front)
    z = (z - y * z.dot(y)).normalized()
    return Matrix((y.cross(z), y, z)).transposed()


def lerp(a, b, t):
    return a + (b - a) * t


def curve(points, n):
    """Smooth path through control points (any tuple length), n samples."""
    out = []
    k = len(points) - 1
    for i in range(n):
        t = i / (n - 1) * k
        j = min(int(t), k - 1)
        u = t - j
        p = [points[max(0, min(k, j + d))] for d in (-1, 0, 1, 2)]
        out.append(
            tuple(
                0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u**3)
                for a, b, c, d in zip(*p)
            )
        )
    return out


class Joint:
    def __init__(self, name, parent, at, pose, index):
        self.name, self.parent, self.at, self.pose, self.index = name, parent, V(at), pose, index
        if parent:
            self.turn = parent.turn @ pose
            self.pos = parent.pos + parent.turn @ self.at
        else:
            self.turn, self.pos = pose, self.at.copy()


class Part:
    """Faces on one joint. `at` and `turn` place it in the joint's frame."""

    def __init__(self, figure, joint, at, turn, sharp, flip, ao, soft):
        self.figure, self.joint, self.at, self.turn = figure, joint, V(at), turn
        self.sharp, self.flip, self.ao, self.soft = sharp, flip, ao, soft
        self.layer = figure.layer
        self.faces = []  # (points, uvs, lights, tile)

    def sub(self, at=(0, 0, 0), turn=I3):
        """The same part seen through another placement, for building repeated pieces."""
        p = Part.__new__(Part)
        p.__dict__ = dict(self.__dict__)
        p.at = self.at + self.turn @ V(at)
        p.turn = self.turn @ turn
        return p

    def face(self, pts, tile, uv=None, light=1.0):
        pts = [self.at + self.turn @ V(p) for p in pts]
        if self.flip:
            pts = [V((-p.x, p.y, p.z)) for p in pts]
        n = len(pts)
        if uv is None:
            uv = [(0, 0), (0, 1), (1, 1), (1, 0)][:n]
            if n > 4:
                uv = [(0.5 + 0.5 * sin(tau * i / n), 0.5 - 0.5 * cos(tau * i / n)) for i in range(n)]
        light = [light] * n if isinstance(light, (int, float)) else list(light)
        # Drop repeated corners, so grids may close to a point.
        keep = [i for i in range(n) if (pts[i] - pts[i - 1]).length > 1e-4]
        if len(keep) < 3:
            return
        order = keep[::-1] if self.flip else keep
        self.faces.append(([pts[i] for i in order], [uv[i] for i in order], [light[i] for i in order], tile))

    def grid(self, rows, tile, us=None, vs=None, light=None):
        """rows[i][j]: i goes down the tile, j goes right."""
        h, w = len(rows), len(rows[0])
        us = us or [j / (w - 1) for j in range(w)]
        vs = vs or [i / (h - 1) for i in range(h)]

        def at(i, j):
            if light is None:
                return 1.0
            k = light[i]
            return k if isinstance(k, (int, float)) else k[j]

        for i in range(h - 1):
            for j in range(w - 1):
                q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
                self.face([rows[a][b] for a, b in q], tile, [(us[b], vs[a]) for a, b in q], [at(a, b) for a, b in q])

    def loft(self, tile, rows, n=10, vs=None, warp=None, caps=(None, None), flat=1.0, repeat=1, mirror=False, start=0.0, arc=1.0):
        """Stack of rounded sections, top to bottom. row = (y, x radius, z radius[, x shift, z shift, light]).

        flat < 1 squares the section off. repeat = copies of the tile round the body, mirror = flip every second one
        so the seam vanishes. start/arc (turns) leave it open; 0 is the back seam and the front is at half way.
        """
        rings, lights = [], []
        for i, row in enumerate(rows):
            y, a, b, x, z, k = (*row, *(0, 0, 1)[len(row) - 3 :])
            ring = []
            for j in range(n + 1):
                t = tau * (start + arc * j / n) - pi
                s, c = sin(t), cos(t)
                p = V((x + a * math.copysign(abs(s) ** flat, s), y, z + b * math.copysign(abs(c) ** flat, c)))
                ring.append(V(warp(p, i, t)) if warp else p)
            rings.append(ring)
            lights.append([k] * (n + 1))
        step = n // repeat
        assert step * repeat == n
        for r in range(repeat):
            a, b = r * step, (r + 1) * step + 1
            us = [j / step for j in range(step + 1)]
            if mirror and r % 2:
                us = us[::-1]
            self.grid([q[a:b] for q in rings], tile, us, vs, [k[a:b] for k in lights])
        for top, ring, cap, k in ((True, rings[0], caps[0], lights[0][0]), (False, rings[-1], caps[1], lights[-1][0])):
            if cap:
                pts = ring[:-1] if arc == 1 else ring
                self.face(pts if top else pts[::-1], cap, light=k)
        return rings

    def tube(self, tile, path, n=6, caps=(None, None), vs=None, repeat=1, normal=(0, 0, 1), light=1.0, turns=1):
        """Round bar along points (x, y, z, r[, r2]). turns = times the tile wraps along the length."""
        ps = [V(p[:3]) for p in path]
        side = None
        rows = []
        length = [0.0]
        for a, b in zip(ps, ps[1:]):
            length.append(length[-1] + (b - a).length)
        for i, p in enumerate(ps):
            t = (ps[min(i + 1, len(ps) - 1)] - ps[max(i - 1, 0)]).normalized()
            if side is None:
                side = t.cross(V(normal))
                if side.length < 1e-3:
                    side = t.cross(V((1, 0, 0)))
            side = (side - t * side.dot(t)).normalized()
            up = t.cross(side)
            r = path[i][3]
            r2 = path[i][4] if len(path[i]) > 4 else r
            rows.append([p + side * (r * cos(tau * j / n)) - up * (r2 * sin(tau * j / n)) for j in range(n + 1)])
        step = n // repeat
        for i in range(len(rows) - 1):
            if vs:
                a, b = vs[i], vs[i + 1]
            else:
                a = length[i] / length[-1] * turns
                b = length[i + 1] / length[-1] * turns
                k = math.floor(a + 1e-6)
                a, b = a - k, min(1, b - k)
            for j in range(n):
                u = (j % step) / step
                self.face(
                    [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]],
                    tile,
                    [(u, a), (u, b), (u + 1 / step, b), (u + 1 / step, a)],
                    light,
                )
        if caps[0]:
            self.face(rows[0][:-1], caps[0], light=light)
        if caps[1]:
            self.face(rows[-1][:-1][::-1], caps[1], light=light)
        return rows

    def box(self, tile, at, size, turn=I3, side=None, taper=(1, 1), light=1.0, skip=""):
        """Tiles: front/back `tile`, other sides `side`. taper scales the top. skip letters: F B L R T D."""
        w, h, d = (s / 2 for s in size)
        side = side or tile
        v = {}
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    k = taper if sy > 0 else (1, 1)
                    v[sx, sy, sz] = V(at) + turn @ V((sx * w * k[0], sy * h, sz * d * k[1]))
        for name, t, ids in (
            ("F", tile, ((-1, 1, 1), (-1, -1, 1), (1, -1, 1), (1, 1, 1))),
            ("B", tile, ((1, 1, -1), (1, -1, -1), (-1, -1, -1), (-1, 1, -1))),
            ("L", side, ((1, 1, 1), (1, -1, 1), (1, -1, -1), (1, 1, -1))),
            ("R", side, ((-1, 1, -1), (-1, -1, -1), (-1, -1, 1), (-1, 1, 1))),
            ("T", side, ((-1, 1, -1), (-1, 1, 1), (1, 1, 1), (1, 1, -1))),
            ("D", side, ((-1, -1, 1), (-1, -1, -1), (1, -1, -1), (1, -1, 1))),
        ):
            if name not in skip:
                self.face([v[i] for i in ids], t, light=light)

    def disc(self, tile, at, r, turn=I3, n=8, thick=0, edge=None, light=1.0):
        """Round plate facing +Z of `turn`: buttons, lenses, seals."""
        angles = [tau * (i + 0.5) / n for i in range(n)]
        ring = [V(at) + turn @ V((r * sin(a), r * cos(a), 0)) for a in angles]
        uv = [(0.5 + 0.5 * sin(a), 0.5 - 0.5 * cos(a)) for a in angles]
        self.face(ring[::-1], tile, uv[::-1], light)
        if thick:
            back = [p + turn @ V((0, 0, -thick)) for p in ring]
            for i in range(n):
                k = (i + 1) % n
                self.face([ring[i], ring[k], back[k], back[i]][::-1], edge or tile, light=0.8 * light)

    def dome(self, tile, r, squash=1.0, n=8, k=3, light=1.0, size=1.0):
        """Half ball bulging towards +Z: eyes, knuckles, toes. The tile lies flat across its front, `size` of it."""
        ring = [(r * cos(t), r * squash * sin(t)) for t in (pi * 0.5 * i / k for i in range(k + 1))]

        def at(i, j):
            w, z = ring[i]
            a = tau * j / n
            p = V((w * sin(a), w * cos(a), z))
            return p, (0.5 + 0.5 * size * p.x / r, 0.5 - 0.5 * size * p.y / r)

        for i in range(k):
            for j in range(n):
                q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]
                self.face([c[0] for c in q][::-1], tile, [c[1] for c in q][::-1], light)


class Figure:
    def __init__(self, filename, atlas=None):
        self.folder = Path(filename).resolve().parent
        self.name = self.folder.name
        self.out = self.folder.parents[2] / "src/prototypes/underloom/models" / f"{self.name}.glb"
        atlas = atlas or self.name
        self.sheet = self.folder.parent / atlas / f"{atlas}.png"
        self.tiles = json.loads((self.sheet.parent / "palette.json").read_text())
        self.joints, self.parts = {}, []
        # What the parts made from here on are: 0 the body, 1 what can be taken off it (which casts no shade on the
        # body beneath), 2 and up for loose things, shaded by nothing but themselves.
        self.layer = 0
        # Told to the game with the model: `node.userData` there.
        self.extras = {}

    def joint(self, name, parent=None, at=(0, 0, 0), pose=I3):
        assert name not in self.joints, name
        self.joints[name] = Joint(name, self.joints[parent] if parent else None, at, pose, len(self.joints))
        return name

    def limb(self, name, parent, at, down, front=(0, 0, 1)):
        """A joint posed by where it points in the world, for figures whose resting stance is worth baking."""
        return self.joint(name, parent, at, self.joints[parent].turn.inverted() @ facing(down, front))

    def part(self, joint, at=(0, 0, 0), turn=I3, sharp=30, flip=False, ao=1.0, soft=None):
        """sharp: faces meeting at less than this many degrees share a smooth normal. flip mirrors left to right.

        soft(point) -> [(joint name, weight), ...] in world cm lets cloth and necks bend between joints.
        """
        p = Part(self, self.joints[joint], at, turn, sharp, flip, ao, soft)
        self.parts.append(p)
        return p

    # ---- bake and write

    def finish(self, reach=34, rays=40, dark=0.34, tint=(1.0, 0.93, 0.88), floor=26):
        """reach: how far (cm) a surface feels its neighbours. floor: height of the shade gathered at the feet."""
        corners, faces, solid = [], [], {}
        for part in self.parts:
            j = part.joint
            for pts, uv, light, tile in part.faces:
                world = [j.pos + j.turn @ p for p in pts]
                nrm = V((0, 0, 0))
                for a, b in zip(world, world[1:] + world[:1]):
                    nrm += a.cross(b)
                area = nrm.length
                if area < 1e-6:
                    continue
                nrm /= area
                base = len(corners)
                for p, t, k in zip(world, uv, light):
                    corners.append([p, nrm, t, k, tile, part, area])
                faces.append(range(base, base + len(world)))
                if not tile.startswith(("glow", "card")):
                    solid.setdefault(part.layer, []).append([base + i for i in range(len(world))])
        self.normals(corners)
        layers = {part.layer for part in self.parts}
        spots = [c[0] for c in corners]
        trees = {k: BVHTree.FromPolygons(spots, [f for n, own in solid.items() if n == k or n < k < 2 for f in own]) for k in layers}
        fan = []
        for i in range(rays):
            y = 1 - (i + 0.5) / rays
            a = i * 2.39996
            r = math.sqrt(max(0, 1 - y * y))
            fan.append(V((cos(a) * r, y, sin(a) * r)))
        memo = {}

        def open_sky(p, n, layer):
            key = (layer, *(round(q, 1) for q in p), *(round(q, 1) for q in n))
            if key not in memo:
                turn = V((0, 1, 0)).rotation_difference(n)
                total = got = 0
                for d in fan:
                    hit = trees[layer].ray_cast(p + n * 0.8, turn @ d, reach)[3]
                    got += d.y * (1 if hit is None else (hit / reach) ** 0.75)
                    total += d.y
                memo[key] = got / total
            return memo[key]

        for c in corners:
            p, n, _, k, tile, part, _ = c
            if tile.startswith("glow"):
                c[3] = (k, k, k)
                continue
            o = open_sky(p, n, part.layer)
            if tile.startswith("card"):
                o = max(o, open_sky(p, -n, part.layer)) * 0.5 + 0.5
            v = 1 - (1 - (dark + (1 - dark) * o)) * part.ao
            v *= 0.9 + 0.1 * n.y
            if floor and part.layer < 2:
                v *= 1 - 0.3 * max(0, 1 - p.y / floor) ** 1.5
            shade = max(0.0, min(1.0, v))
            c[3] = tuple(min(1, k * shade * lerp(tint[i], 1, shade)) for i in range(3))
        self.write(corners, faces)

    def normals(self, corners):
        """Average neighbouring faces of the same part that meet at a shallow angle; keep the rest faceted."""
        spots = {}
        for c in corners:
            spots.setdefault((id(c[5].faces), *(round(q, 2) for q in c[0])), []).append((c[1], c[6]))
        flat = [c[1] for c in corners]
        for c, own in zip(corners, flat):
            limit = cos(radians(c[5].sharp))
            n = V((0, 0, 0))
            for m, a in spots[(id(c[5].faces), *(round(q, 2) for q in c[0]))]:
                if m.dot(own) >= limit - 1e-6:
                    n += m * a
            c[1] = n.normalized() if n.length > 1e-6 else own

    def weights(self, part, p):
        if not part.soft:
            return (part.joint.index, 0, 0, 0, 255, 0, 0, 0)
        pairs = sorted(((self.joints[n].index, w) for n, w in part.soft(p) if w > 0.004), key=lambda q: -q[1])[:4]
        total = sum(w for _, w in pairs)
        ks = [round(w / total * 255) for _, w in pairs]
        ks[0] += 255 - sum(ks)
        ids = [i for i, _ in pairs]
        pad = [0] * (4 - len(ids))
        return (*ids, *pad, *ks, *pad)

    def write(self, corners, faces):
        joints = list(self.joints.values())
        blob = bytearray()
        views, access = [], []

        def align():
            while len(blob) % 4:
                blob.append(0)

        def add(array, kind, component, normalized=False, target=None, bounds=False):
            align()
            data = array.tobytes()
            views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data), **({"target": target} if target else {})})
            blob.extend(data)
            a = {"bufferView": len(views) - 1, "componentType": component, "count": len(array), "type": kind}
            if normalized:
                a["normalized"] = True
            if bounds:
                a["min"], a["max"] = [float(x) for x in array.min(0)], [float(x) for x in array.max(0)]
            access.append(a)
            return len(access) - 1

        materials, meshes = [], []
        total = 0
        for glow in (False, True):
            index, rows, tris = {}, [], []
            for f in faces:
                if corners[f[0]][4].startswith("glow") != glow:
                    continue
                ids = []
                for i in f:
                    p, n, uv, col, tile, part, _ = corners[i]
                    x, y, w, h = self.tiles[tile]
                    # Stay a hair inside the tile so neighbours never bleed in.
                    u = (x + 0.06 + (w - 0.12) * max(0, min(1, uv[0]))) / 256
                    v = (y + 0.06 + (h - 0.12) * max(0, min(1, uv[1]))) / 256
                    key = (
                        *(round(q / 100, 5) for q in p),
                        *(round(q * 127) for q in n),
                        round(u * 65535),
                        round(v * 65535),
                        *(round(max(0, min(1, q**2.2)) * 255) for q in col),
                        *self.weights(part, p),
                    )
                    if key not in index:
                        index[key] = len(rows)
                        rows.append(key)
                    ids.append(index[key])
                tris += [t for k in range(1, len(ids) - 1) for t in (ids[0], ids[k], ids[k + 1])]
            if not tris:
                continue
            a = np.array(rows, dtype=np.float64)
            n = len(a)
            assert n < 65536
            prim = {
                "attributes": {
                    "POSITION": add(a[:, :3].astype("<f4"), "VEC3", 5126, target=34962, bounds=True),
                    "NORMAL": add(np.c_[a[:, 3:6], np.zeros(n)].astype("i1"), "VEC3", 5120, True, 34962),
                    "TEXCOORD_0": add(a[:, 6:8].astype("<u2"), "VEC2", 5123, True, 34962),
                    "COLOR_0": add(np.c_[a[:, 8:11], np.full(n, 255)].astype("u1"), "VEC4", 5121, True, 34962),
                    "JOINTS_0": add(a[:, 11:15].astype("u1"), "VEC4", 5121, target=34962),
                    "WEIGHTS_0": add(a[:, 15:19].astype("u1"), "VEC4", 5121, True, 34962),
                },
                "indices": add(np.array(tris, "<u2"), "SCALAR", 5123, target=34963),
                "material": len(materials),
            }
            views[access[prim["attributes"]["NORMAL"]]["bufferView"]]["byteStride"] = 4
            materials.append(
                {
                    "name": "glow" if glow else "paint",
                    "pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0},
                    "doubleSided": True,
                    "alphaMode": "MASK",
                }
            )
            meshes.append({"name": "Glow" if glow else "Figure", "primitives": [prim]})
            total += len(tris) // 3
        inverse = []
        for j in joints:
            m = j.turn.to_4x4()
            m.translation = j.pos / 100
            inverse.append([x for col in m.inverted().transposed() for x in col])
        binds = add(np.array(inverse, "<f4"), "MAT4", 5126)
        png = self.sheet.read_bytes()
        align()
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(png)})
        blob.extend(png)
        align()
        nodes = []
        for j in joints:
            node = {"name": j.name, "translation": [round(x / 100, 5) for x in j.at]}
            if j.pose != I3:
                q = j.pose.to_quaternion()
                node["rotation"] = [round(x, 6) for x in (q.x, q.y, q.z, q.w)]
            kids = [k.index for k in joints if k.parent is j]
            if kids:
                node["children"] = kids
            nodes.append(node)
        roots = [j.index for j in joints if not j.parent]
        for i, m in enumerate(meshes):
            nodes.append({"name": m["name"], "mesh": i, "skin": 0})
            roots.append(len(nodes) - 1)
        doc = {
            "asset": {"version": "2.0", "generator": "underloom folk"},
            "extensionsUsed": ["KHR_mesh_quantization"],
            "extensionsRequired": ["KHR_mesh_quantization"],
            "scene": 0,
            "scenes": [{"nodes": roots, **({"extras": self.extras} if self.extras else {})}],
            "nodes": nodes,
            "meshes": meshes,
            "materials": materials,
            "textures": [{"source": 0, "sampler": 0}],
            "samplers": [{"magFilter": 9728, "minFilter": 9986}],
            "images": [{"bufferView": len(views) - 1, "mimeType": "image/png"}],
            "skins": [{"joints": list(range(len(joints))), "inverseBindMatrices": binds}],
            "accessors": access,
            "bufferViews": views,
            "buffers": [{"byteLength": len(blob)}],
        }
        raw = json.dumps(doc, separators=(",", ":")).encode()
        raw += b" " * (-len(raw) % 4)
        self.out.parent.mkdir(exist_ok=True)
        self.out.write_bytes(
            struct.pack("<4sIIII", b"glTF", 2, 28 + len(raw) + len(blob), len(raw), 0x4E4F534A)
            + raw
            + struct.pack("<II", len(blob), 0x004E4942)
            + blob
        )
        size = self.out.stat().st_size
        tally = {}
        for part in self.parts:
            tally[part.joint.name] = tally.get(part.joint.name, 0) + sum(len(f[0]) - 2 for f in part.faces)
        low, high = min(c[0].y for c in corners), max(c[0].y for c in corners)
        print(f"{self.out.name}: {total} triangles, {len(joints)} joints, {size / 1000:.0f} kB, {low:.0f} to {high:.0f} cm")
        print("  by joint:", ", ".join(f"{k} {v}" for k, v in sorted(tally.items(), key=lambda q: -q[1])[:14]))
