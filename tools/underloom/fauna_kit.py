"""Paint, model and export for Underloom's animals.

Two halves:
- `Sheet` paints one 256-square atlas with Pillow (run by each animal's paint.py).
- `Model` builds low-poly parts on named joints and writes a GLB with a single skinned mesh, one bone per joint, so an
  animal is one draw call (run by build.py with Blender's Python, whose BVH bakes the painted-in shade).

Coordinates are centimetres, Y up, +Z forward, the same axes as the game. The file is written in metres.
"""

import json
import math
import struct
from math import cos, pi, radians, sin, tau
from pathlib import Path
from random import Random

# ---------------------------------------------------------------- paint


def rgb(c):
    return tuple(bytes.fromhex(c)) if isinstance(c, str) else tuple(c)


def mix(a, b, t):
    """Between two numbers, or two colours."""
    if isinstance(a, (int, float)):
        return a + (b - a) * t
    a, b = rgb(a), rgb(b)
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def clamp(v, a=0.0, b=1.0):
    return a if v < a else b if v > b else v


def ease(t):
    t = clamp(t)
    return t * t * (3 - 2 * t)


class Noise:
    """Tileable value noise."""

    def __init__(self, seed):
        self.seed = seed

    def at(self, i, j, sx, sy):
        return Random((i % sx) * 7919 + (j % sy) * 104729 + self.seed * 15485863).random()

    def __call__(self, u, v, sx, sy):
        x, y = u * sx, v * sy
        i, j = math.floor(x), math.floor(y)
        s, t = ease(x - i), ease(y - j)
        a = self.at(i, j, sx, sy) * (1 - s) + self.at(i + 1, j, sx, sy) * s
        b = self.at(i, j + 1, sx, sy) * (1 - s) + self.at(i + 1, j + 1, sx, sy) * s
        return a * (1 - t) + b * t


class Tile:
    """A little canvas. Colours are hex; the ground is quantised to a few steps so texels read as paint."""

    def __init__(self, sheet, name, w, h):
        from PIL import Image, ImageDraw

        self.sheet, self.name, self.w, self.h = sheet, name, w, h
        self.im = Image.new("RGBA", (w, h))
        self.g = ImageDraw.Draw(self.im)
        self.rand = Random(sheet.seed * 131 + len(sheet.tiles) * 17)
        self.noise = Noise(sheet.seed * 31 + len(sheet.tiles))

    def put(self, x, y, c, a=1.0):
        x, y = int(x), int(y)
        if not (0 <= x < self.w and 0 <= y < self.h):
            return
        if a < 1:
            c = mix(self.im.getpixel((x, y))[:3], c, a)
        self.im.putpixel((x, y), tuple(int(clamp(round(k), 0, 255)) for k in rgb(c)) + (255,))

    def fill(self, dark, mid, light, fn=None, grain=0.05, blotch=0.22, streak=0.0, steps=12):
        """Three-tone ground: `fn(u, v)` gives 0..1 value, then blotches, vertical streaks and grain."""
        for y in range(self.h):
            for x in range(self.w):
                u, v = (x + 0.5) / self.w, (y + 0.5) / self.h
                k = fn(u, v) if fn else 0.5
                n = self.noise(u, v, 4, 4) * 0.6 + self.noise(u, v, 9, 9) * 0.4 - 0.5
                k += n * blotch * 2
                if streak:
                    k += (self.noise(u, v, max(4, self.w // 3), 3) - 0.5) * streak * 2
                k += self.rand.uniform(-grain, grain)
                k = clamp(round(clamp(k) * steps) / steps)
                self.put(x, y, mix(dark, mid, k * 2) if k < 0.5 else mix(mid, light, k * 2 - 1))
        return self

    def ink(self, c):
        return tuple(int(k) for k in rgb(c)) + (255,)

    def line(self, pts, c, w=1):
        self.g.line(pts, fill=self.ink(c), width=w)
        return self

    def poly(self, pts, c):
        self.g.polygon(pts, fill=self.ink(c))
        return self

    def oval(self, x0, y0, x1, y1, c):
        self.g.ellipse((x0, y0, x1, y1), fill=self.ink(c))
        return self

    def rect(self, x, y, w, h, c, a=1.0):
        for j in range(int(h)):
            for i in range(int(w)):
                self.put(x + i, y + j, c, a)
        return self

    def smudge(self, cx, cy, rx, ry, c, a=0.6):
        """Soft stain with a noisy edge."""
        for y in range(int(cy - ry - 1), int(cy + ry + 2)):
            for x in range(int(cx - rx - 1), int(cx + rx + 2)):
                d = math.hypot((x - cx) / rx, (y - cy) / ry)
                k = (1 - d) * 1.6 + self.rand.uniform(-0.18, 0.18)
                if k > 0.05:
                    self.put(x, y, c, a * min(1, round(k * 4) / 4))
        return self

    def flecks(self, n, colors, long=1, a=0.8):
        for _ in range(n):
            x, y = self.rand.randrange(self.w), self.rand.randrange(self.h)
            c = self.rand.choice(colors)
            for j in range(self.rand.randrange(1, long + 1)):
                self.put(x, y + j, c, a)
                x += self.rand.choice((0, 0, 0, 1, -1))
        return self

    def edges(self, c, a=0.5, depth=2):
        """Darken the rim of the tile, as if grime sat in the seam."""
        for y in range(self.h):
            for x in range(self.w):
                d = min(x, y, self.w - 1 - x, self.h - 1 - y)
                if d < depth:
                    self.put(x, y, c, a * (1 - d / depth))
        return self

    def cut(self, x, y):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.im.putpixel((int(x), int(y)), self.im.getpixel((int(x), int(y)))[:3] + (0,))

    def fray(self, depth, side="bottom", step=2):
        """Ragged cutout edge."""
        d = depth * 0.5
        span = self.w if side in ("bottom", "top") else self.h
        for k in range(span):
            if k % step == 0:
                d = clamp(d + self.rand.uniform(-depth * 0.6, depth * 0.6), 0, depth)
            for j in range(int(d)):
                if side == "bottom":
                    self.cut(k, self.h - 1 - j)
                elif side == "top":
                    self.cut(k, j)
                elif side == "right":
                    self.cut(self.w - 1 - j, k)
                else:
                    self.cut(j, k)
        return self


class Sheet:
    def __init__(self, seed, size=256, ground="1d1a1f"):
        from PIL import Image

        self.seed, self.size = seed, size
        self.im = Image.new("RGBA", (size, size), rgb(ground) + (255,))
        self.tiles = {}
        self.done = []

    def tile(self, name, w, h):
        assert name not in self.tiles, name
        t = Tile(self, name, w, h)
        self.tiles[name] = [0, 0, w, h]
        self.done.append(t)
        return t

    def pack(self):
        """Tallest first, each on the first shelf with room, so odd sizes don't waste much."""
        shelves, y = [], 0  # [y, height, x used]
        for name, (_, _, w, h) in sorted(self.tiles.items(), key=lambda i: (-i[1][3], -i[1][2])):
            shelf = next((s for s in shelves if s[1] >= h and s[2] + w <= self.size), None)
            if not shelf:
                assert y + h <= self.size, f"atlas full at {name}"
                shelf = [y, h, 0]
                shelves.append(shelf)
                y += h
            self.tiles[name][:2] = shelf[2], shelf[0]
            shelf[2] += w

    def save(self, folder, name):
        folder = Path(folder)
        self.pack()
        for t in self.done:
            x, y, _, _ = self.tiles[t.name]
            self.im.paste(t.im, (x, y))
        # 6 bits a channel is plenty for paint and halves the file.
        flat = self.im.point([round(k / 4) * 4 if k < 254 else 255 for k in range(256)] * 3 + list(range(256)))
        flat.save(folder / f"{name}.png", optimize=True)
        (folder / "tiles.json").write_text(json.dumps(self.tiles, indent=1) + "\n")
        used = sum(w * h for _, _, w, h in self.tiles.values())
        print(name, "atlas:", len(self.tiles), "tiles,", round(100 * used / self.size**2), "% used")


# ---------------------------------------------------------------- model


def vec(p):
    from mathutils import Vector

    return Vector(p)


def turn(axis, t):
    from mathutils import Matrix

    return Matrix.Rotation(radians(t), 4, axis)


def rx(t):
    return turn("X", t)


def ry(t):
    return turn("Y", t)


def rz(t):
    return turn("Z", t)


def aim(d, up=(0, 0, 1)):
    """Rotation that points local -Y along `d` (limbs hang down their own -Y) with +Z as near `up` as it can be."""
    from mathutils import Matrix

    y = -vec(d).normalized()
    u = vec(up)
    if abs(y.dot(u.normalized())) > 0.98:
        u = vec((0, 1, 0))
    x = y.cross(u).normalized()
    return Matrix((x, y, x.cross(y))).transposed().to_4x4()


class Joint:
    def __init__(self, model, name, parent, local):
        self.model, self.name, self.parent, self.local = model, name, parent, local
        self.world = parent.world @ local if parent else local
        self.index = len(model.joints)
        model.joints.append(self)


class Pin:
    """A vertex held by several joints: Pin((joint, local point, weight), …). For wings, strings and soft tubes."""

    def __init__(self, *parts):
        total = sum(p[2] for p in parts)
        self.parts = [(j, vec(p), w / total) for j, p, w in parts]

    def moved(self, off):
        """The same hold, shifted by a rest-pose offset."""
        return Pin(*((j, j.world.inverted() @ (j.world @ p + off), w) for j, p, w in self.parts))


class Model:
    def __init__(self, folder, name=None):
        import bpy  # noqa: F401  (makes mathutils importable)

        self.folder = Path(folder).resolve()
        if self.folder.is_file():
            self.folder = self.folder.parent
        self.name = name or self.folder.name
        self.out = self.folder.parents[2] / f"src/prototypes/underloom/models/{self.name}.glb"
        self.tiles = json.loads((self.folder / "tiles.json").read_text())
        self.joints = []
        self.corners = []  # per face corner: (rest position, uv, light, weights)
        self.faces = []  # (first corner, count, material, smooth group)
        self.groups = 0
        self.shade = None

    def joint(self, name, parent=None, at=(0, 0, 0), turn=None):
        """`at` is in the parent's space."""
        from mathutils import Matrix

        assert all(j.name != name for j in self.joints), name
        return Joint(self, name, parent, Matrix.Translation(vec(at)) @ (turn or Matrix.Identity(4)))

    def place(self, j, p):
        if isinstance(p, Pin):
            q = sum(((k.world @ v) * a for k, v, a in p.parts), vec((0, 0, 0)))
            return q, [(k.index, a) for k, _, a in p.parts]
        return j.world @ vec(p), [(j.index, 1.0)]

    # -- faces

    def f(self, j, pts, tile, uv=None, light=1.0, smooth=0, mat="skin", flip=False):
        n = len(pts)
        uv = uv or [(0, 0), (0, 1), (1, 1), (1, 0)][:n]
        x, y, w, h = self.tiles[tile]
        first = len(self.corners)
        for i in range(n - 1, -1, -1) if flip else range(n):
            q, weights = self.place(j, pts[i])
            u, v = uv[i]
            at = ((x + 0.15 + (w - 0.3) * clamp(u)) / 256, (y + 0.15 + (h - 0.3) * clamp(v)) / 256)
            k = light[i] if isinstance(light, (list, tuple)) else light
            self.corners.append((q, at, k, weights))
        self.faces.append((first, n, mat, smooth))

    def group(self):
        self.groups += 1
        return self.groups

    def grid(self, j, rows, tile, us=None, vs=None, light=1.0, smooth=False, mat="skin", flip=False):
        g = smooth if isinstance(smooth, int) and smooth is not True else self.group() if smooth else 0
        h, w = len(rows), len(rows[0])
        us = us or [i / (w - 1) for i in range(w)]
        vs = vs or [i / (h - 1) for i in range(h)]
        for a in range(h - 1):
            for b in range(w - 1):
                pts, uv, lit, seen = [], [], [], []
                for m, n in ((a, b), (a + 1, b), (a + 1, b + 1), (a, b + 1)):
                    q = self.place(j, rows[m][n])[0]
                    if any((q - s).length < 1e-4 for s in seen):
                        continue  # corners that meet at a pole
                    seen.append(q)
                    pts.append(rows[m][n])
                    uv.append((us[n], vs[m]))
                    lit.append(light[m][n] if isinstance(light, list) else light)
                if len(pts) >= 3:
                    self.f(j, pts, tile, uv, lit, g, mat, flip)

    def rings(self, j, rings, tile, repeat=1, vs=None, light=None, smooth=False, caps=(None, None), mat="skin", parts=None, inside=False, lengthwise=False):
        """Skin a stack of closed loops, each a list of points with the same count. Winding is made to face outwards.
        `parts` splits the way round between tiles: [(tile, first, last, u0, u1), …]. `lengthwise` lays a tile's long side
        along the stack instead of round it: for limbs and beams."""
        n = len(rings[0])
        assert n % repeat == 0
        step = n // repeat
        parts = parts or [(tile, k * step, k * step + step, 0, 1) for k in range(repeat)]
        at = [[self.place(j, p)[0] for p in r] for r in rings]
        mid = [sum(r, vec((0, 0, 0))) / n for r in at]
        vote = 0.0
        for a in range(len(rings) - 1):
            for b in range(n):
                p = (at[a][b], at[a + 1][b], at[a + 1][(b + 1) % n], at[a][(b + 1) % n])
                vote += (p[2] - p[0]).cross(p[3] - p[1]).dot(sum(p, vec((0, 0, 0))) / 4 - (mid[a] + mid[a + 1]) / 2)
        flip = (vote < 0) != inside
        if vs is None:
            d = [0.0]
            for a in range(1, len(rings)):
                d.append(d[-1] + sum((at[a][b] - at[a - 1][b]).length for b in range(n)) / n + 1e-6)
            vs = [k / d[-1] for k in d]
        g = self.group() if smooth else 0
        for t, first, last, u0, u1 in parts:
            w = last - first
            us = [u0 + (u1 - u0) * k / w for k in range(w + 1)]
            lit = [[light[a] if light else 1.0] * (w + 1) for a in range(len(rings))]
            rows = [[r[i % n] for i in range(first, last + 1)] for r in rings]
            if lengthwise:
                self.grid(j, [list(c) for c in zip(*rows)], t, vs, us, [list(c) for c in zip(*lit)], g, mat, not flip)
            else:
                self.grid(j, rows, t, us, vs, lit, g, mat, flip)
        for end, cap in ((0, caps[0]), (-1, caps[1])):
            if cap:
                uv = [(0.5 + 0.5 * sin(tau * k / n), 0.5 - 0.5 * cos(tau * k / n)) for k in range(n)]
                self.f(j, list(rings[end]), cap, uv, light[end] if light else 1.0, 0, mat)
                a, m, *_ = self.faces[-1]
                p = [self.corners[a + k][0] for k in range(m)]
                nrm = sum(((p[k] - p[0]).cross(p[k + 1] - p[0]) for k in range(1, m - 1)), vec((0, 0, 0)))
                if nrm.dot(mid[end] - mid[1 if end == 0 else -2]) < 0:
                    self.corners[a : a + m] = self.corners[a : a + m][::-1]

    def lathe(self, j, tile, rows, n=10, at=(0, 0, 0), turn=None, flat=1.0, warp=None, phase=0.5, **kw):
        """Rows of (y, x radius, z radius, x shift, z shift, light) turned around Y."""
        rings, light = [], []
        for i, (y, w, d, *rest) in enumerate(rows):
            sx, sz, k = (*rest, *(0, 0, 1)[len(rest) :])
            ring = []
            for m in range(n):
                a = tau * (m / n - phase)
                x, z = (math.copysign(abs(q) ** flat, q) for q in (sin(a), cos(a)))
                p = vec((sx + w * x, y, sz + d * z))
                if warp:
                    p = vec(warp(p, i, a))
                if turn:
                    p = turn @ p
                ring.append(p + vec(at))
            rings.append(ring)
            light.append(k)
        self.rings(j, rings, tile, light=light, **kw)
        return rings

    def tube(self, j, tile, pts, radii, n=6, up=(0, 0, 1), light=None, spin=0.5, **kw):
        """Tube through points (local to `j`, or Pins). Radii are numbers or (across, along `up`)."""
        pinned = isinstance(pts[0], Pin)
        line = [self.place(j, p)[0] if pinned else vec(p) for p in pts]
        rings = []
        for i, p in enumerate(line):
            d = (line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]).normalized()
            side = d.cross(vec(up))
            side = side.normalized() if side.length > 1e-3 else vec((1, 0, 0))
            lift = side.cross(d).normalized()
            r = radii[i] if isinstance(radii, (list, tuple)) else radii
            a, b = r if isinstance(r, (tuple, list)) else (r, r)
            ring = []
            for m in range(n):
                t = tau * (m + spin) / n
                off = side * (a * sin(t)) + lift * (b * cos(t))
                ring.append(pts[i].moved(off) if pinned else p + off)
            rings.append(ring)
        self.rings(j, rings, tile, light=light, **kw)
        return rings

    def dome(self, j, tile, r, at=(0, 0, 0), turn=None, n=8, deep=1.0, swell=((0, 1), (0.45, 0.9), (0.78, 0.6), (0.95, 0.25)), mat="skin"):
        """Eye: a half ball facing +Z whose paint is laid on flat from the front, so a highlight stays put."""
        rings = []
        for z, k in swell:
            ring = []
            for m in range(n):
                a = tau * (m + 0.5) / n
                p = vec((sin(a) * k * r, cos(a) * k * r, z * r * deep))
                ring.append((turn @ p if turn else p) + vec(at))
            rings.append(ring)
        g = self.group()
        uv = lambda k, m: (0.5 + 0.5 * sin(tau * (m + 0.5) / n) * k, 0.5 - 0.5 * cos(tau * (m + 0.5) / n) * k)
        for a in range(len(rings) - 1):
            for m in range(n):
                o = (m + 1) % n
                ks = swell[a][1], swell[a + 1][1]
                self.f(j, [rings[a][m], rings[a][o], rings[a + 1][o], rings[a + 1][m]], tile,
                       [uv(ks[0], m), uv(ks[0], o), uv(ks[1], o), uv(ks[1], m)], smooth=g, mat=mat, flip=True)  # fmt: skip
        k = swell[-1][1]
        self.f(j, rings[-1], tile, [uv(k, m) for m in range(n)], smooth=g, mat=mat, flip=True)

    def box(self, j, tile, at, size, turn=None, light=1.0, taper=(1, 1), sides=None, mat="skin"):
        """`taper` scales the top's x and z."""
        x, y, z = (k / 2 for k in size)
        p = []
        for b in (-1, 1):
            tx, tz = taper if b > 0 else (1, 1)
            for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                q = vec((a * x * tx, b * y, c * z * tz))
                p.append((turn @ q if turn else q) + vec(at))
        for i, ids in enumerate(((7, 3, 2, 6), (5, 1, 0, 4), (4, 0, 3, 7), (6, 2, 1, 5), (4, 7, 6, 5), (3, 0, 1, 2))):
            self.f(j, [p[k] for k in ids], tile if i < 2 else sides or tile, light=light, mat=mat)

    # -- export

    def normals(self):
        out = [None] * len(self.corners)
        shared = {}
        for a, n, _, g in self.faces:
            p = [self.corners[a + k][0] for k in range(n)]
            nrm = sum(((p[k] - p[0]).cross(p[k + 1] - p[0]) for k in range(1, n - 1)), vec((0, 0, 0)))
            unit = nrm.normalized() if nrm.length > 1e-9 else vec((0, 1, 0))
            for k in range(n):
                if g:
                    key = (g, *(round(c, 2) for c in p[k]))
                    shared[key] = shared.get(key, vec((0, 0, 0))) + nrm
                    out[a + k] = key
                else:
                    out[a + k] = unit
        return [shared[v].normalized() if isinstance(v, tuple) else v for v in out]

    def bake(self, reach=25.0, rays=40, floor=True, gamma=0.8, strength=0.62, skip=()):
        """Paint shade into the vertices: feelers against the model itself, and the floor below.
        Joints named in `skip` (things that move a lot) don't cast."""
        from mathutils.bvhtree import BVHTree

        loose = {j.index for j in self.joints if j.name in skip}
        polys = [
            list(range(a, a + n))
            for a, n, m, _ in self.faces
            if m == "skin" and not any(w[0] in loose for c in self.corners[a : a + n] for w in c[3])
        ]
        tree = BVHTree.FromPolygons([c[0] for c in self.corners], polys)
        dirs = []
        for i in range(rays):
            y = 1 - 2 * (i + 0.5) / rays
            r = math.sqrt(1 - y * y)
            dirs.append(vec((cos(i * 2.39996) * r, y, sin(i * 2.39996) * r)))
        cache = {}
        self.shade = []
        for c, n in zip(self.corners, self.normals()):
            key = (*(round(k, 2) for k in c[0]), *(round(k * 3) for k in n))
            if key not in cache:
                hit = total = 0.0
                o = c[0] + n * reach * 0.012
                for d in dirs:
                    w = d.dot(n)
                    if w < 0.08:
                        continue
                    total += w
                    dist = tree.ray_cast(o, d, reach)[3]
                    if floor and d.y < 0 < o.y and (dist is None or o.y / -d.y < dist):
                        dist = o.y / -d.y
                    if dist is not None:
                        hit += w * (1 - clamp(dist / reach)) ** 0.7
                cache[key] = 1 - hit / max(total, 1e-6)
            self.shade.append((1 - strength + strength * cache[key] ** gamma) * (0.87 + 0.13 * n.y))

    def save(self, shadow=(0.34, 0.29, 0.38), light=(1.0, 0.985, 0.95)):
        """Write the GLB: quantised attributes, one skin, one mesh per material."""
        from mathutils import Matrix

        if self.shade is None:
            self.bake()
        normals = self.normals()
        blob = bytearray()
        views, accessors = [], []

        def push(data, count, ctype, kind, target=None, normal=False, stride=None, bounds=None):
            while len(blob) % 4:
                blob.append(0)
            view = {"buffer": 0, "byteOffset": len(blob), "byteLength": len(data)}
            if target:
                view["target"] = target
            if stride:
                view["byteStride"] = stride
            views.append(view)
            blob.extend(data)
            a = {"bufferView": len(views) - 1, "componentType": ctype, "count": count, "type": kind}
            if normal:
                a["normalized"] = True
            if bounds:
                a["min"], a["max"] = bounds
            accessors.append(a)
            return len(accessors) - 1

        meshes, materials, tris = [], [], 0
        for mat in dict.fromkeys(f[2] for f in self.faces):
            index, verts, ids = {}, [], []
            for a, n, m, _ in self.faces:
                if m != mat:
                    continue
                loop = []
                for k in range(n):
                    q, uv, lit, weights = self.corners[a + k]
                    s = clamp(self.shade[a + k], 0, 1)
                    col = [clamp((shadow[i] + (light[i] - shadow[i]) * s) * lit) for i in range(3)]
                    if mat == "glow":
                        col = [clamp(lit)] * 3
                    w = sorted(weights, key=lambda t: -t[1])[:4]
                    w += [(0, 0.0)] * (4 - len(w))
                    wb = [round(t[1] * 255) for t in w]
                    wb[0] += 255 - sum(wb)
                    row = (
                        struct.pack("<3f", *(c * 0.01 for c in q))
                        + struct.pack("<4b", *(round(clamp(c, -1, 1) * 127) for c in normals[a + k]), 0)
                        + struct.pack("<2H", *(round(clamp(c) * 65535) for c in uv))
                        + struct.pack("<4B", *(round(c**2.2 * 255) for c in col), 255)
                        + struct.pack("<4B", *(t[0] for t in w))
                        + struct.pack("<4B", *wb)
                    )
                    if row not in index:
                        index[row] = len(verts)
                        verts.append(row)
                    loop.append(index[row])
                for k in range(1, n - 1):
                    ids += [loop[0], loop[k], loop[k + 1]]
            tris += len(ids) // 3
            cols = [b"".join(v[a:b] for v in verts) for a, b in ((0, 12), (12, 16), (16, 20), (20, 24), (24, 28), (28, 32))]
            pos = [struct.unpack("<3f", v[:12]) for v in verts]
            bounds = [min(p[i] for p in pos) for i in range(3)], [max(p[i] for p in pos) for i in range(3)]
            n = len(verts)
            attrs = {
                "POSITION": push(cols[0], n, 5126, "VEC3", 34962, bounds=bounds),
                "NORMAL": push(cols[1], n, 5120, "VEC3", 34962, True, 4),
                "TEXCOORD_0": push(cols[2], n, 5123, "VEC2", 34962, True),
                "COLOR_0": push(cols[3], n, 5121, "VEC4", 34962, True),
                "JOINTS_0": push(cols[4], n, 5121, "VEC4", 34962),
                "WEIGHTS_0": push(cols[5], n, 5121, "VEC4", 34962, True),
            }
            indices = push(struct.pack(f"<{len(ids)}H", *ids), len(ids), 5123, "SCALAR", 34963)
            materials.append(
                {
                    "name": mat,
                    "doubleSided": True,
                    "alphaMode": "MASK",
                    "alphaCutoff": 0.5,
                    "pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": 1},
                    "extensions": {"KHR_materials_unlit": {}},
                }
            )
            prim = {"attributes": attrs, "indices": indices, "material": len(materials) - 1}
            meshes.append({"name": mat, "primitives": [prim]})

        scale = Matrix.Scale(0.01, 4)
        inverse, nodes = b"", []
        for j in self.joints:
            m = (scale @ j.world @ scale.inverted()).inverted()
            inverse += struct.pack("<16f", *(m[r][c] for c in range(4) for r in range(4)))
            t, q, _ = j.local.decompose()
            node = {
                "name": j.name,
                "translation": [round(c * 0.01, 6) for c in t],
                "rotation": [round(c, 6) for c in (q.x, q.y, q.z, q.w)],
            }
            kids = [k.index for k in self.joints if k.parent is j]
            if kids:
                node["children"] = kids
            nodes.append(node)
        ibm = push(inverse, len(self.joints), 5126, "MAT4")
        for i, m in enumerate(meshes):
            nodes.append({"name": m["name"], "mesh": i, "skin": 0})
        top = [j.index for j in self.joints if not j.parent]
        nodes.append({"name": self.name, "children": top + [len(self.joints) + i for i in range(len(meshes))]})
        png = (self.folder / f"{self.name}.png").read_bytes()
        while len(blob) % 4:
            blob.append(0)
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(png)})
        blob.extend(png)
        while len(blob) % 4:
            blob.append(0)
        doc = {
            "asset": {"version": "2.0", "generator": "underloom fauna_kit"},
            "extensionsUsed": ["KHR_materials_unlit", "KHR_mesh_quantization"],
            "extensionsRequired": ["KHR_mesh_quantization"],
            "scene": 0,
            "scenes": [{"nodes": [len(nodes) - 1]}],
            "nodes": nodes,
            "meshes": meshes,
            "skins": [{"inverseBindMatrices": ibm, "joints": list(range(len(self.joints)))}],
            "materials": materials,
            "textures": [{"sampler": 0, "source": 0}],
            "samplers": [{"magFilter": 9728, "minFilter": 9986}],
            "images": [{"bufferView": len(views) - 1, "mimeType": "image/png"}],
            "accessors": accessors,
            "bufferViews": views,
            "buffers": [{"byteLength": len(blob)}],
        }
        head = json.dumps(doc, separators=(",", ":")).encode()
        head += b" " * (-len(head) % 4)
        self.out.parent.mkdir(exist_ok=True)
        self.out.write_bytes(
            struct.pack("<4sII", b"glTF", 2, 28 + len(head) + len(blob))
            + struct.pack("<I4s", len(head), b"JSON")
            + head
            + struct.pack("<I4s", len(blob), b"BIN\0")
            + bytes(blob)
        )
        print(f"{self.name}: {tris} triangles, {len(self.joints)} joints, {self.out.stat().st_size / 1000:.0f} kB")
