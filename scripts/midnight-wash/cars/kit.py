"""
Tools for building the cars of Midnight Wash from numbers.

A car is a few smooth surfaces given by functions (a lower body wrapped round its plan outline, a cabin ruled between two
outlines, height fields for bonnet and roof). Features such as windows, lamps, shut lines and arches are polygons drawn in
side, front or top view: `cut` slices the surface exactly along them, so an edge is crisp while the shading stays smooth.
Everything is built for the right-hand half (x > 0) and mirrored in the game, unless it goes in a one-sided group.

Car space: x right, y up, nose towards -z, origin on the tarmac midway between the axles. Metres.
"""
import math
import numpy as np
import shapely
from shapely import affinity
from shapely.geometry import Polygon, LineString, Point, box as sbox
from shapely.ops import unary_union

# ───────────────────────── curves ─────────────────────────

def curve(*pts):
    """Smooth monotone curve through (x, y) points (no overshoot); flat beyond its ends."""
    x = np.array([p[0] for p in pts], float); y = np.array([p[1] for p in pts], float); n = len(x)
    if n == 1: return lambda v: float(y[0])
    h = np.diff(x); d = np.diff(y) / h; m = np.zeros(n)
    if n == 2: m[:] = d[0]
    else:
        for i in range(1, n - 1):
            if d[i - 1] * d[i] > 0:
                a, b = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i])
        m[0], m[-1] = d[0], d[-1]
    def f(v):
        if v <= x[0]: return float(y[0])
        if v >= x[-1]: return float(y[-1])
        i = int(np.searchsorted(x, v)) - 1; t = (v - x[i]) / h[i]; a, b = t * t, t * t * t
        return float((2 * b - 3 * a + 1) * y[i] + (b - 2 * a + t) * h[i] * m[i] + (3 * a - 2 * b) * y[i + 1] + (b - a) * h[i] * m[i + 1])
    return f
def lin(*pts):
    x = [p[0] for p in pts]; y = [p[1] for p in pts]
    return lambda v: float(np.interp(v, x, y))
def smooth(a, b, v):
    t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t)
def bump(v, c, w):
    """1 at c, 0 beyond w either side, smooth."""
    t = max(0, 1 - abs(v - c) / w); return t * t * (3 - 2 * t)
def lerp(a, b, t): return a + (b - a) * t

class Outline:
    """Right half of a plan outline: front (t 0–1), front corner (1–2), side (2–3), rear corner (3–4), rear (4–5)."""
    def __init__(s, W, ZF, ZR, rf, rr, sharp=0.6):
        s.W, s.ZF, s.ZR, s.k = W, ZF, ZR, sharp
        zf = ZF(0) + rf
        s.xf = W(zf) - rf; s.zf = ZF(s.xf) + rf; s.zf2 = s.zf
        zr = ZR(0) - rr; s.xr = W(zr) - rr; s.zr = ZR(s.xr) - rr
    def pos(s, t):
        if t <= 1: x = s.xf * t; return np.array([x, s.ZF(x)])
        if t < 2: return s._corner((s.xf, s.ZF(s.xf)), (s.W(s.zf), s.zf), t - 1, s.ZF, s.xf)
        if t <= 3: z = lerp(s.zf, s.zr, t - 2); return np.array([s.W(z), z])
        if t < 4: return s._corner((s.xr, s.ZR(s.xr)), (s.W(s.zr), s.zr), 4 - t, s.ZR, s.xr)
        x = s.xr * (5 - t); return np.array([x, s.ZR(x)])
    def _corner(s, a, b, t, Z, xa):
        e = 1e-3; sl = (Z(xa) - Z(xa - e)) / e; sw = (s.W(b[1] + e) - s.W(b[1] - e)) / (2 * e)
        # where the two tangents meet
        # x = a0 + u, z = a1 + sl u ; x = b0 + sw (z - b1)
        u = (b[0] - a[0] + sw * (a[1] - b[1])) / (1 - sw * sl); c = (a[0] + u, a[1] + sl * u)
        k = s.k; p1 = (lerp(a[0], c[0], k), lerp(a[1], c[1], k)); p2 = (lerp(b[0], c[0], k), lerp(b[1], c[1], k))
        w = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3]
        return np.array([w[0] * a[i] + w[1] * p1[i] + w[2] * p2[i] + w[3] * b[i] for i in (0, 1)])
    def nrm(s, t):
        e = 2e-3; a, b = s.pos(max(0, t - e)), s.pos(min(5, t + e)); d = b - a; d /= max(1e-9, np.hypot(*d)); n = np.array([d[1], -d[0]])
        if t <= 0: n = np.array([0, -1.0])
        if t >= 5: n = np.array([0, 1.0])
        return n
    def tz(s, z): return 2 + (z - s.zf) / (s.zr - s.zf)
    def ts(s, front=5, cf=5, zs=(), cr=5, rear=5):
        """Sample positions: counts for the faces and corners, z stations for the side."""
        z = [2.0, *[s.tz(v) for v in zs if s.zf + .01 < v < s.zr - .01], 3.0]
        return [*np.linspace(0, 1, front + 1)[:-1], *np.linspace(1, 2, cf + 1)[:-1], *z[:-1], *np.linspace(3, 4, cr + 1)[:-1], *np.linspace(4, 5, rear + 1)]
    def polygon(s, inset=0, n=8):
        ts = s.ts(8, n, np.linspace(s.zf, s.zr, 24), n, 8); pts = [s.pos(t) for t in ts]
        full = Polygon([(p[0], p[1]) for p in pts] + [(-p[0], p[1]) for p in pts[::-1]]).buffer(0)
        return (full.buffer(-inset, join_style='mitre') if inset else full).intersection(sbox(-.001, -99, 99, 99))

# ───────────────────────── triangles ─────────────────────────

class Soup:
    """Loose triangles: positions and normals per corner, and a tag per triangle ('slot' or 'slot@seed')."""
    def __init__(s, P=None, N=None, tag=None):
        s.P = np.zeros((0, 3, 3)) if P is None else np.asarray(P, float).reshape(-1, 3, 3)
        s.N = np.zeros((0, 3, 3)) if N is None else np.asarray(N, float).reshape(-1, 3, 3)
        s.tag = [] if tag is None else ([tag] * len(s.P) if isinstance(tag, str) else list(tag))
    def __len__(s): return len(s.P)
    def __add__(s, o): return Soup(np.concatenate([s.P, o.P]), np.concatenate([s.N, o.N]), s.tag + o.tag)
    def pick(s, f):
        """Triangles whose tag passes `f`."""
        m = np.array([f(t) for t in s.tag], bool) if len(s) else np.zeros(0, bool)
        return Soup(s.P[m], s.N[m], [t for t, k in zip(s.tag, m) if k]), Soup(s.P[~m], s.N[~m], [t for t, k in zip(s.tag, m) if not k])
    def only(s, *names): return s.pick(lambda t: t in names)[0]
    def without(s, *names): return s.pick(lambda t: t in names)[1]
    def retag(s, d): s.tag = [d.get(t, t) for t in s.tag]; return s
    def move(s, v): return Soup(s.P + np.asarray(v, float), s.N, s.tag)
    def flip(s): return Soup(s.P[:, ::-1], -s.N[:, ::-1], s.tag)
    def mirror(s):
        k = np.array([-1, 1, 1.0]); return Soup((s.P * k)[:, ::-1], (s.N * k)[:, ::-1], s.tag)
    def turn(s, axis, ang, about=(0, 0, 0)):
        c, n = math.cos(ang), math.sin(ang); a = np.asarray(about, float)
        R = {'x': [[1, 0, 0], [0, c, -n], [0, n, c]], 'y': [[c, 0, n], [0, 1, 0], [-n, 0, c]], 'z': [[c, -n, 0], [n, c, 0], [0, 0, 1]]}[axis]
        R = np.array(R); return Soup((s.P - a) @ R.T + a, s.N @ R.T, s.tag)
    def scale(s, k):
        k = np.asarray(k, float) * np.ones(3); N = s.N / k; N /= np.maximum(1e-9, np.linalg.norm(N, axis=2, keepdims=True)); return Soup(s.P * k, N, s.tag)

def total(*parts):
    out = Soup()
    P = [p.P for p in parts if len(p)]; 
    if not P: return out
    return Soup(np.concatenate(P), np.concatenate([p.N for p in parts if len(p)]), [t for p in parts if len(p) for t in p.tag])

def grid(F, us, vs, tag='paint', eu=1e-3, ev=1e-3, urange=None, vrange=None, flip=False):
    """Surface P = F(u, v) with normals from the function itself, so they don't depend on how coarse the mesh is."""
    us, vs = list(us), list(vs); u0, u1 = urange or (us[0], us[-1]); v0, v1 = vrange or (min(vs), max(vs))
    pts = np.array([[F(u, v) for v in vs] for u in us]); nrm = np.zeros_like(pts)
    for i, u in enumerate(us):
        for j, v in enumerate(vs):
            du = np.subtract(F(min(u1, u + eu), v), F(max(u0, u - eu), v)); dv = np.subtract(F(u, min(v1, v + ev)), F(u, max(v0, v - ev)))
            n = np.cross(du, dv); l = np.linalg.norm(n)
            if l < 1e-12:
                w = v + 0.02 * (1 if v < (v0 + v1) / 2 else -1); q = u + 0.02 * (1 if u < (u0 + u1) / 2 else -1)
                du = np.subtract(F(min(u1, q + eu), w), F(max(u0, q - eu), w)); dv = np.subtract(F(q, w + ev), F(q, w - ev)); n = np.cross(du, dv); l = max(1e-12, np.linalg.norm(n))
            nrm[i, j] = n / l * (-1 if flip else 1)
    P, N = [], []
    for i in range(len(us) - 1):
        for j in range(len(vs) - 1):
            a, b, c, d = (i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)
            # split along the shorter diagonal
            tris = ((a, b, c), (a, c, d)) if np.linalg.norm(pts[a] - pts[c]) <= np.linalg.norm(pts[b] - pts[d]) else ((a, b, d), (b, c, d))
            for t in tris:
                q = [pts[k] for k in t]
                if np.linalg.norm(np.cross(q[1] - q[0], q[2] - q[0])) < 1e-9: continue
                P.append(q); N.append([nrm[k] for k in t])
    return Soup(P, N, tag)

SIDE = lambda p: p[..., [2, 1]]
FRONT = lambda p: p[..., [0, 1]]
TOP = lambda p: p[..., [0, 2]]

def _tris(poly):
    """Triangles of a shapely geometry."""
    out = []
    for g in getattr(poly, 'geoms', [poly]):
        if g.geom_type != 'Polygon' or g.area < 1e-9: continue
        c = np.array(g.exterior.coords)[:-1]
        if len(c) == 3 and not g.interiors: out.append(c); continue
        if len(c) == 4 and not g.interiors and abs(g.convex_hull.area - g.area) < 1e-12:
            out += [c[[0, 1, 2]], c[[0, 2, 3]]]; continue
        for t in shapely.constrained_delaunay_triangles(g).geoms: out.append(np.array(t.exterior.coords)[:3])
    return out

def cut(soup, view, regions, where=None, keep=None):
    """
    Slice triangles along polygons drawn in a view and retag what falls inside. `regions` = [(polygon, tag)], first wins.
    tag None drops the piece. `where(centre, normal, tag)` limits which triangles are touched. `keep` = polygon: drop everything outside it.
    """
    regs = [(p if p.is_valid else p.buffer(0), t) for p, t in regions]; bounds = [p.bounds for p, _ in regs]
    for p, _ in regs: shapely.prepare(p)
    P, N, T = [], [], []
    Q = view(soup.P)
    for k in range(len(soup)):
        q, tag = Q[k], soup.tag[k]
        if where and not where(soup.P[k].mean(0), soup.N[k].mean(0), tag): P.append(soup.P[k]); N.append(soup.N[k]); T.append(tag); continue
        lo, hi = q.min(0), q.max(0)
        hit = [i for i, b in enumerate(bounds) if b[0] < hi[0] and b[2] > lo[0] and b[1] < hi[1] and b[3] > lo[1]]
        area = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])
        if (not hit and keep is None) or abs(area) < 1e-8: P.append(soup.P[k]); N.append(soup.N[k]); T.append(tag); continue
        rest = Polygon(q); pieces = []
        if keep is not None: rest = rest.intersection(keep)
        for i in hit:
            r, t = regs[i]
            if rest.is_empty: break
            if r.contains(rest): pieces.append((rest, t)); rest = Polygon(); break
            if not r.intersects(rest): continue
            a = rest.intersection(r)
            if a.area < 1e-8: continue
            pieces.append((a, t)); rest = rest.difference(r)
        if not pieces and keep is None: P.append(soup.P[k]); N.append(soup.N[k]); T.append(tag); continue
        if not rest.is_empty: pieces.append((rest, tag))
        for g, t in pieces:
            if t is None: continue
            t = t(tag) if callable(t) else t
            for tri in _tris(g):
                d = tri - q[0]; e1, e2 = q[1] - q[0], q[2] - q[0]
                u = (d[:, 0] * e2[1] - d[:, 1] * e2[0]) / area; v = (d[:, 1] * e1[0] - d[:, 0] * e1[1]) / area; w = np.stack([1 - u - v, u, v], 1)
                n = w @ soup.N[k]; n /= np.maximum(1e-9, np.linalg.norm(n, axis=1, keepdims=True))
                P.append(w @ soup.P[k]); N.append(n); T.append(t)
    return Soup(P, N, T)

def _weld(P, eps=1.5e-4):
    """Index of a representative for every point, merging those within eps."""
    pts = P.reshape(-1, 3); cells = {}; ids = np.zeros(len(pts), int); reps = []
    for i, p in enumerate(pts):
        c = tuple(np.floor(p / eps).astype(int)); found = None
        for dx in (0, -1, 1):
            for dy in (0, -1, 1):
                for dz in (0, -1, 1):
                    for r in cells.get((c[0] + dx, c[1] + dy, c[2] + dz), ()):
                        if np.abs(reps[r] - p).max() < eps: found = r; break
                    if found is not None: break
                if found is not None: break
            if found is not None: break
        if found is None: found = len(reps); reps.append(p); cells.setdefault(c, []).append(found)
        ids[i] = found
    return ids.reshape(-1, 3)

def border(soup, skip_centre=True):
    """Edges used by only one triangle: [(pa, pb, na, nb)], wound so the surface is on the left seen from outside."""
    if not len(soup): return []
    ids = _weld(soup.P); seen = {}
    for k in range(len(soup)):
        for a in range(3):
            b = (a + 1) % 3; i, j = ids[k, a], ids[k, b]
            if i == j: continue
            seen.setdefault((min(i, j), max(i, j)), []).append((k, a, b))
    out = []
    for e in seen.values():
        if len(e) != 1: continue
        k, a, b = e[0]; pa, pb = soup.P[k, a], soup.P[k, b]
        if skip_centre and abs(pa[0]) < 2e-3 and abs(pb[0]) < 2e-3: continue
        out.append((pa, pb, soup.N[k, a], soup.N[k, b]))
    return out

def walls(edges, vec, tag, ends=None):
    """Ruled strip from each edge along `vec` (a vector, or a function of point and normal)."""
    P, N = [], []
    f = vec if callable(vec) else (lambda p, n: np.asarray(vec, float))
    for pa, pb, na, nb in edges:
        qa, qb = pa + f(pa, na), pb + f(pb, nb); n = np.cross(pb - pa, qa - pa); l = np.linalg.norm(n)
        if l < 1e-10: continue
        n /= l; P += [[pa, pb, qb], [pa, qb, qa]]; N += [[n] * 3] * 2
    return Soup(P, N, tag)

def push(soup, names, vec, wall):
    """Move the triangles tagged `names` by `vec`, leaving walls (tag `wall`) between old and new edge. Negative relief for lamps, positive for flares."""
    names = (names,) if isinstance(names, str) else names
    a, b = soup.pick(lambda t: t in names); f = vec if callable(vec) else (lambda p, n: np.asarray(vec, float))
    w = walls(border(a), f, wall)
    P = a.P.copy()
    for i in range(len(P)):
        for j in range(3): P[i, j] = P[i, j] + f(a.P[i, j], a.N[i, j])
    return total(b, w, Soup(P, a.N, a.tag))
def along(d):
    """Displacement of `d` metres along the surface normal."""
    return lambda p, n: n * d

# ───────────────────────── solid bits ─────────────────────────

def poly3(pts, tag, n=None):
    """Flat polygon through 3D points."""
    p = np.array(pts, float); m = np.cross(p[1] - p[0], p[2] - p[0]) if n is None else np.asarray(n, float); m = m / np.linalg.norm(m)
    return Soup([[p[0], p[i], p[i + 1]] for i in range(1, len(p) - 1)], [[m] * 3] * (len(p) - 2), tag)

LEVEL = [0]     # how plainly to build: 0 up close, 1 traffic, 2 traffic a long way off
def rbox(c, size, r=0.01, tag='trim', taper=(1, 1), rot=None):
    """Box with rounded (one chamfer, smooth-shaded) edges. taper = scale of the top face in x and z."""
    h = np.array(size, float) / 2; plain = LEVEL[0] == 2 or LEVEL[0] and (h.min() < .055 or r < .005); r = 0 if plain else min(r, h.min() * 0.98); P, N = [], []
    def p(sx, sy, sz, ax):  # corner point on the face normal to axis ax
        s = np.array([sx, sy, sz], float); v = s * (h - r); v[ax] = s[ax] * h[ax]
        if taper != (1, 1): k = (v[1] / h[1] + 1) / 2; v[0] *= lerp(1, taper[0], k); v[2] *= lerp(1, taper[1], k)
        return v
    def quad(a, b, c, d, na, nb, nc, nd): P.extend([[a, b, c], [a, c, d]]); N.extend([[na, nb, nc], [na, nc, nd]])
    I = np.eye(3)
    for ax in range(3):
        o = [(ax + 1) % 3, (ax + 2) % 3]
        for s in (-1, 1):
            q = []
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                v = [0, 0, 0]; v[ax] = s; v[o[0]] = a; v[o[1]] = b; q.append(p(*v, ax))
            quad(*q, *[I[ax] * s] * 4)
        if plain: continue
        for sa in (-1, 1):       # edge between faces o[0] and o[1], running along ax
            for sb in (-1, 1):
                q = []
                for end, f in ((-1, o[0]), (1, o[0]), (1, o[1]), (-1, o[1])):
                    v = [0, 0, 0]; v[ax] = end; v[o[0]] = sa; v[o[1]] = sb; q.append(p(*v, f))
                quad(*q, I[o[0]] * sa, I[o[0]] * sa, I[o[1]] * sb, I[o[1]] * sb)
    for sx in () if plain else (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1): P.append([p(sx, sy, sz, a) for a in range(3)]); N.append([I[0] * sx, I[1] * sy, I[2] * sz])
    s = Soup(P, N, tag)
    if rot:
        for axis, ang in rot: s = s.turn(axis, ang)
    return s.move(c)

def lathe(profile, segs, tag, axis='x', smooth_=True, arc=(0, 2 * math.pi)):
    """Turn a profile [(along, radius)] about an axis through the origin."""
    if LEVEL[0] == 2: segs = max(5, segs * 2 // 3)
    prof = [np.array(p, float) for p in profile]; T = tag if isinstance(tag, (list, tuple)) else [tag] * (len(prof) - 1)
    full = abs(arc[1] - arc[0] - 2 * math.pi) < 1e-6; out = []
    def pt(p, a): return np.array([p[0], p[1] * math.cos(a), p[1] * math.sin(a)])
    seg_n = []
    for i in range(len(prof) - 1):
        d = prof[i + 1] - prof[i]; l = np.hypot(*d); seg_n.append(np.array([-d[1], d[0]]) / max(l, 1e-9))
    angs = np.linspace(arc[0], arc[1], segs + 1)
    for i in range(len(prof) - 1):
        n0 = n1 = seg_n[i]
        if smooth_:
            if i and seg_n[i - 1] @ n0 > 0.55: n0 = n0 + seg_n[i - 1]
            if i + 1 < len(seg_n) and seg_n[i + 1] @ n1 > 0.55: n1 = n1 + seg_n[i + 1]
            n0 = n0 / np.hypot(*n0); n1 = n1 / np.hypot(*n1)
        P, N = [], []
        for a, b in zip(angs[:-1], angs[1:]):
            A, B, C, D = pt(prof[i], a), pt(prof[i], b), pt(prof[i + 1], b), pt(prof[i + 1], a); nA, nB, nC, nD = pt(n0, a), pt(n0, b), pt(n1, b), pt(n1, a)
            if prof[i][1] > 1e-6: P.append([A, B, C] if prof[i + 1][1] > 1e-6 else [A, B, C]); N.append([nA, nB, nC])
            if prof[i + 1][1] > 1e-6: P.append([A, C, D]); N.append([nA, nC, nD])
        out.append(Soup(P, N, T[i]))
    s = total(*out)
    if axis == 'z': s = Soup(s.P[..., [1, 2, 0]], s.N[..., [1, 2, 0]], s.tag)
    if axis == 'y': s = Soup(s.P[..., [2, 0, 1]], s.N[..., [2, 0, 1]], s.tag)
    return s

def tube(path, r, segs=8, tag='chrome', caps=True):
    segs = (segs, min(segs, 5), 3)[LEVEL[0]]; path = [np.array(p, float) for p in path]; P, N, rings = [], [], []; R = r if isinstance(r, (list, tuple)) else [r] * len(path)
    up = None
    for i, p in enumerate(path):
        d = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]; d /= np.linalg.norm(d)
        a = np.cross(d, [0, 1, 0] if abs(d[1]) < 0.9 else [1, 0, 0]) if up is None else up - d * (up @ d); a /= np.linalg.norm(a); up = a; b = np.cross(d, a)
        rings.append([(p + (a * math.cos(t) + b * math.sin(t)) * R[i], a * math.cos(t) + b * math.sin(t)) for t in np.linspace(0, 2 * math.pi, segs + 1)])
    for r0, r1 in zip(rings[:-1], rings[1:]):
        for k in range(segs):
            A, B, C, D = r0[k], r0[k + 1], r1[k + 1], r1[k]; P += [[A[0], B[0], C[0]], [A[0], C[0], D[0]]]; N += [[A[1], B[1], C[1]], [A[1], C[1], D[1]]]
    s = Soup(P, N, tag)
    if caps:
        for ring, i, j in ((rings[0], 0, 1), (rings[-1], -1, -2)):
            n = path[i] - path[j]; s = s + poly3([q[0] for q in ring[:-1]], tag, n)
    return s

def sweep(outline, ts, profile, tag, caps=True, y=0.0, smooth_=True):
    """Run a section [(out, y)] along a plan outline: bumpers, mouldings, skirts, lips. `y` may be a function of t."""
    f = y if callable(y) else (lambda t: y); tags = tag if isinstance(tag, (list, tuple)) else [tag] * (len(profile) - 1)
    n = len(profile); seg = []
    for i in range(n - 1): d = np.subtract(profile[i + 1], profile[i]); d = d / max(1e-9, np.hypot(*d)); seg.append(np.array([d[1], -d[0]]))
    fr = [(outline.pos(t), outline.nrm(t), f(t)) for t in ts]; out = []
    def at(k, i): p, m, h = fr[k]; o, yy = profile[i]; return np.array([p[0] + m[0] * o, h + yy, p[1] + m[1] * o])
    def nv(k, v): m = fr[k][1]; return np.array([m[0] * v[0], v[1], m[1] * v[0]])
    for i in range(n - 1):
        n0 = n1 = seg[i]
        if smooth_:
            if i and seg[i - 1] @ n0 > 0.5: n0 = n0 + seg[i - 1]; n0 = n0 / np.hypot(*n0)
            if i + 2 < n and seg[i + 1] @ n1 > 0.5: n1 = n1 + seg[i + 1]; n1 = n1 / np.hypot(*n1)
        P, N = [], []
        for k in range(len(ts) - 1):
            A, B, C, D = at(k, i), at(k + 1, i), at(k + 1, i + 1), at(k, i + 1)
            P += [[A, B, C], [A, C, D]]; N += [[nv(k, n0), nv(k + 1, n0), nv(k + 1, n1)], [nv(k, n0), nv(k + 1, n1), nv(k, n1)]]
        out.append(Soup(P, N, tags[i]))
    if caps:
        for k, s in ((0, -1), (len(ts) - 1, 1)):
            if abs(fr[k][0][0]) < 1e-6: continue
            d = np.array([-fr[k][1][1], fr[k][1][0]]) * s; pts = [at(k, i) for i in range(n)]
            out.append(poly3(pts, tags[0], [d[0], 0, d[1]]))
    return total(*out)

def flat(shape, at, tag, n=(0, 0, 1), up=(0, 1, 0)):
    """A 2D shape (shapely) laid on a plane at a point: letters, plates, stickers. Its x runs to the viewer's right."""
    n = np.asarray(n, float) / np.linalg.norm(n); up = np.asarray(up, float); r = np.cross(up, n); r /= np.linalg.norm(r); u = np.cross(n, r); T = _tris(shape)
    return Soup([[np.asarray(at) + r * q[0] + u * q[1] for q in t] for t in T], [[n] * 3] * len(T), tag)

# ───────────────────────── car surfaces ─────────────────────────

class Shell:
    """
    Lower body: plan outline × height, with separate leans for flank, nose and tail, rounded over into a height field H(x, z)
    (bonnet, wing tops, waist, deck). v: -1…0 tucks under, 0…1 the side, 1…2 the rounded shoulder.
    """
    def __init__(s, outline, H, side_in, front_in, rear_in, ybot, rs, flare=None, waist=None):
        s.o, s.H, s.si, s.fi, s.ri, s.yb, s.rs, s.fl, s.waist = outline, H, side_in, front_in, rear_in, ybot, rs, flare, waist
    def _in(s, t, y, extra=0.0):
        p, n = s.o.pos(t), s.o.nrm(t); x, z = p
        ix = s.si(y, z) - (s.fl(z, y) if s.fl else 0) * max(0, n[0]) ** 2; iz = s.fi(y, x) if n[1] < 0 else s.ri(y, x)
        return np.array([x - n[0] * (ix + extra), z - n[1] * (iz + extra)]), n
    def rim(s, t):
        """The shoulder: radius and height there."""
        p = s.o.pos(t); r = s.rs(t); q = p - s.o.nrm(t) * r; return r, s.H(q[0], q[1])
    def at(s, t, v):
        r, top = s.rim(t); p = s.o.pos(t); yb = s.yb(t)
        if v <= 0:
            a = -v; q, n = s._in(t, yb, 0.16 * a); return np.array([q[0], yb - 0.0 * a, q[1]])
        y1 = top - r * 0.85
        if v <= 1: y = lerp(yb, y1, v); q, n = s._in(t, y); return np.array([q[0], y, q[1]])
        w = v - 1; q, n = s._in(t, y1); a = np.array([q[0], y1, q[1]]); q2, _ = s._in(t, top); lean = s._in(t, y1)[0] - s._in(t, y1 - 0.02)[0]
        b = np.array([q[0] + lean[0] * (top - y1) / 0.02 * 0.6, 0, q[1] + lean[1] * (top - y1) / 0.02 * 0.6]); c = np.array([q[0] - n[0] * r, 0, q[1] - n[1] * r])
        c[1] = s.H(c[0], c[2]); e = 0.004; c2 = np.array([c[0] + n[0] * e, 0, c[2] + n[1] * e]); sl = (s.H(c2[0], c2[2]) - c[1]) / e
        b[1] = c[1] + sl * float(np.hypot(b[0] - c[0], b[2] - c[2])); b[1] = max(b[1], y1 + 0.1 * (c[1] - y1))
        return a * (1 - w) ** 2 + b * 2 * w * (1 - w) + c * w * w
    def sides(s, ts, vs, tag='paint'): s.ts = list(ts); return grid(s.at, ts, vs, tag, urange=(0, 5), vrange=(-1, 2), flip=True)
    def edge(s, n=8, grow=0.002):
        """Plan polygon of the shoulder's inner edge."""
        ts = s.o.ts(8, n, np.linspace(s.o.zf, s.o.zr, 40), n, 8); pts = []
        for t in ts: p = s.at(t, 2); m = s.o.nrm(t); pts.append((max(0, p[0] + m[0] * grow), p[2] + m[1] * grow))
        return Polygon([(-0.0, pts[0][1]), *pts, (-0.0, pts[-1][1])]).buffer(0)
    def top(s, xs, zs, tag='paint', hole=None):
        g = field(s.H, xs, zs, tag); e, line = rim(s, s.edge); return hem(cut(g, TOP, [(hole, None)] if hole is not None else [], keep=e), line)

def field(H, xs, zs, tag='paint'):
    """Height field y = H(x, z)."""
    return grid(lambda x, z: np.array([x, H(x, z), z]), xs, zs, tag, eu=2e-3, ev=2e-3, urange=(-9, 9), vrange=(-9, 9), flip=True)

class Cabin:
    """Greenhouse: ruled from a base outline up to a roof outline, bulged a little, rounded into the roof. v 0–1 side, 1–2 shoulder."""
    def __init__(s, base, top, ybase, R, bulge=0.012, rs=0.04, power=1.0):
        s.b, s.t, s.y, s.R, s.k, s.r, s.pw = base, top, ybase, R, s._even(bulge), s._even(rs), power
    @staticmethod
    def _even(f):
        """One value for the screen, one for the side, one for the back, eased into each other round the pillars. A step there tears the pillar open: its normals turn inside out, and the lining pokes through."""
        if not callable(f): return lambda t: f
        a, b, c = f(.5), f(2.5), f(4.5); return lambda t: lerp(a, b, smooth(1, 2, t)) if t < 2.5 else lerp(b, c, smooth(3, 4, t))
    def at(s, t, v, inset=0.0):
        a, b = s.b.pos(t), s.t.pos(t); n = s.b.nrm(t) + s.t.nrm(t); n /= np.hypot(*n); r = s.r(t); ya = s.y(a[0], a[1]); q = b - s.t.nrm(t) * r; yb = s.R(q[0], q[1])
        def ruled(w): p = a + (b - a) * w + n * s.k(t) * 4 * w * (1 - w); return np.array([p[0], lerp(ya, yb, w), p[1]])
        L = max(0.05, np.linalg.norm(ruled(1) - ruled(0))); w1 = 1 - r / L
        if v <= 1: p = ruled(v * w1)
        else:
            w = v - 1; A = ruled(w1); d = ruled(w1) - ruled(w1 - 0.01); d = d / np.linalg.norm(d); C = np.array([q[0], yb, q[1]]); e = 2e-3
            gx, gz = (s.R(q[0] + e, q[1]) - s.R(q[0] - e, q[1])) / (2 * e), (s.R(q[0], q[1] + e) - s.R(q[0], q[1] - e)) / (2 * e); run = d[1] - gx * d[0] - gz * d[2]     # where the line of the side meets the plane of the roof: bend there, and there's no crease on either side
            B = A + d * min(2.5 * r, max(0.3 * r, (yb + gx * (A[0] - C[0]) + gz * (A[2] - C[2]) - A[1]) / (run if abs(run) > 0.05 else 0.05)))
            p = A * (1 - w) ** 2 + B * 2 * w * (1 - w) + C * w * w
        if inset:
            e = 1e-3; du = s.at(min(5, t + e), v) - s.at(max(0, t - e), v); dv = s.at(t, min(2, v + e)) - s.at(t, max(0, v - e)); m = np.cross(du, dv); m /= max(1e-9, np.linalg.norm(m)); p = p + m * inset
        return p
    def sides(s, ts, vs, tag='paint'): s.ts = list(ts); return grid(s.at, ts, vs, tag, urange=(0, 5), vrange=(0, 2), flip=True)
    def edge(s, grow=0.002):
        ts = s.t.ts(8, 8, np.linspace(s.t.zf, s.t.zr, 20), 8, 8); pts = []
        for t in ts: p = s.at(t, 2); m = s.t.nrm(t); pts.append((max(0, p[0] + m[0] * grow), p[2] + m[1] * grow))
        return Polygon([(0, pts[0][1]), *pts, (0, pts[-1][1])]).buffer(0)
    def roof(s, xs, zs, tag='paint'): e, line = rim(s, s.edge); return hem(cut(field(s.R, xs, zs, tag), TOP, [], keep=e), line)

def rim(surf, plan):
    """Where a top (bonnet, roof) ends: on the very edge of the sides last drawn from `surf`, so the two meet point for point. Returns (polygon, points)."""
    if not getattr(surf, 'ts', None): return plan(), None
    L = [surf.at(t, 2) for t in surf.ts]; L = np.array([p for k, p in enumerate(L) if not k or np.abs(p - L[k - 1]).max() > 1e-6]); L[:, 0] = np.maximum(0, L[:, 0]); e = Polygon([(0, L[0][2]), *[(p[0], p[2]) for p in L], (0, L[-1][2])])
    return (e, L) if e.is_valid else (plan(), None)
def hem(top, line):
    """Bring the edge of a top to the height of the line it was cut to."""
    if line is None or not len(top): return top
    V = top.P.reshape(-1, 3).copy(); A, B = line[:-1], line[1:]; d = (B - A)[:, [0, 2]]; k = np.clip(np.einsum('vsi,si->vs', V[:, None, [0, 2]] - A[None, :, [0, 2]], d) / np.maximum(1e-12, (d * d).sum(1)), 0, 1); q = A[None] + (B - A)[None] * k[..., None]; r = np.hypot(q[..., 0] - V[:, None, 0], q[..., 2] - V[:, None, 2]); i = r.argmin(1); j = np.arange(len(V)); near = r[j, i] < 2e-4; V[near] = q[j, i][near]
    return Soup(V.reshape(-1, 3, 3), top.N, top.tag)
def seal(soup, eps=3e-4):
    """Where the edge of one panel runs past the corner of another, give it a corner there too: with no point left lying on the middle of an edge there's nothing for daylight to show through, and slim() can thin both together."""
    for _ in range(3):
        ids = _weld(soup.P); pos = {}; seen = {}
        for k in range(len(ids)):
            for a in range(3): pos.setdefault(ids[k, a], soup.P[k, a]); i, j = ids[k, a], ids[k, (a + 1) % 3]; seen.setdefault((min(i, j), max(i, j)), []).append((k, a))
        loose = [(e, f[0]) for e, f in seen.items() if len(f) == 1 and e[0] != e[1]]; pts = sorted({i for e, _ in loose for i in e}); V = np.array([pos[i] for i in pts]); more = {}
        for (i, j), (k, a) in loose:
            p, q = pos[i], pos[j]; d = q - p; l = d @ d; t = (V - p) @ d / l; on = np.nonzero((t > 1e-6) & (t < 1 - 1e-6))[0]; on = [n for n in on if np.linalg.norm(p + d * t[n] - V[n]) < eps and pts[n] not in (i, j)]
            if on and k not in more: more[k] = (a, [V[n] for n in sorted(on, key=lambda n: t[n])] if ids[k, a] == i else [V[n] for n in sorted(on, key=lambda n: -t[n])])
        if not more: break
        P, N, T = [], [], []
        for k in range(len(soup)):
            if k not in more: P.append(soup.P[k]); N.append(soup.N[k]); T.append(soup.tag[k]); continue
            a, ins = more[k]; p, n = np.roll(soup.P[k], -a, 0), np.roll(soup.N[k], -a, 0); l = np.linalg.norm(p[1] - p[0]); row = [(p[0], n[0])]
            for v in ins: t = np.linalg.norm(v - p[0]) / l; m = n[0] * (1 - t) + n[1] * t; row.append((v, m / max(1e-9, np.linalg.norm(m))))
            row.append((p[1], n[1]))
            for u, v in zip(row[:-1], row[1:]): P.append([u[0], v[0], p[2]]); N.append([u[1], v[1], n[2]]); T.append(soup.tag[k])
        soup = Soup(P, N, T)
    return soup

def poly(*pts): return Polygon(pts)
def rpoly(pts, r):
    """Polygon with rounded corners."""
    p = Polygon(pts); return p.buffer(-r, join_style='mitre').buffer(r, quad_segs=(3, 2, 1)[LEVEL[0]])
def rrect(x0, y0, x1, y1, r=0.01): return rpoly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], r)
def disc(x, y, r, n=32): return Polygon([(x + r * math.cos(a), y + r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)])
def line(pts, w=0.006): return LineString(pts).buffer(w / 2, cap_style='flat', join_style='mitre')

# ───────────────────────── letters ─────────────────────────

_font = None
def glyphs(text, size, font='/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf', bold=0.0, gap=0.0):
    """Outline of a line of text, centred on the origin, `size` high (cap height roughly)."""
    global _font
    from fontTools.ttLib import TTFont
    from fontTools.pens.recordingPen import DecomposingRecordingPen
    if _font is None: _font = TTFont(font, fontNumber=0) if font.endswith('c') else TTFont(font)
    gs, cm, upm = _font.getGlyphSet(), _font.getBestCmap(), _font['head'].unitsPerEm; x = 0; shapes = []
    for ch in text:
        name = cm.get(ord(ch)); pen = DecomposingRecordingPen(gs); g = gs[name]; g.draw(pen); rings, cur = [], []
        for op, a in pen.value:
            if op == 'moveTo': cur = [a[0]]
            elif op == 'lineTo': cur.append(a[0])
            elif op == 'qCurveTo':
                pts = [cur[-1], *a]; ctrl = pts[1:-1]; p0 = pts[0]
                for i, c in enumerate(ctrl):
                    e = pts[-1] if i == len(ctrl) - 1 else ((c[0] + ctrl[i + 1][0]) / 2, (c[1] + ctrl[i + 1][1]) / 2)
                    cur.append((.25 * p0[0] + .5 * c[0] + .25 * e[0], .25 * p0[1] + .5 * c[1] + .25 * e[1])); cur.append(e); p0 = e
            elif op == 'curveTo': cur.append(a[-1])
            elif op in ('closePath', 'endPath'):
                if len(cur) > 2: rings.append(Polygon(cur).buffer(0))
        shape = Polygon()
        for r in sorted(rings, key=lambda r: -r.area): shape = shape.symmetric_difference(r)
        shapes.append(affinity.translate(shape, x, 0)); x += g.width * (1 + gap)
    out = affinity.scale(unary_union(shapes), size / (0.78 * upm), size / (0.78 * upm), origin=(0, 0)); b = out.bounds
    out = affinity.translate(out, -(b[0] + b[2]) / 2, -(b[1] + b[3]) / 2)
    if bold: out = out.buffer(bold, join_style='mitre')
    return out.simplify(size * (.018, .02 if size < .11 else .045, .035 if size < .11 else .07)[LEVEL[0]])

def swap(near, far, mm):
    """Lettering while a pixel covers less than `mm` millimetres of it, one simple mark from any further. See celMaterial."""
    if LEVEL[0] == 2: return far
    k = max(1, min(39, round(mm / 2))); re = lambda s, b: Soup(s.P, s.N, [f"{t.split('@')[0]}@{b + k}" for t in s.tag]); return total(re(near, 100), re(far, 140))
