"""Shapes the cars out of the mystery box share, on top of kit.py and body.py."""
from kit import *

def blister(y, r, axles, deep, w=(.10, .30), flat_=1.0):
    """A flare pressed out of the flank: full depth close round each arch, gone `w[1]` further out. For Shell's `flare`."""
    def f(z, yy):
        d = min(math.hypot(z - a, (yy - y) / flat_) for a in axles) - r; return deep * (1 - smooth(w[0], w[1], d)) * smooth(.14, .30, yy)
    return f

def flap(x0, x1, z, y0, y1, tag='stripe', t=.012, lean=.05):
    """Mud flap behind a wheel, hanging back a little. One side: mirror it for the other."""
    return rbox(((x0 + x1) / 2, (y0 + y1) / 2, z), (x1 - x0, y1 - y0, t), .003, tag, rot=[('x', -lean)])

def scoop(H, x, z0, z1, h, tag='paint@6', n=5, mouth=.72):
    """Air scoop on a bonnet: open at the front (z0), running back into the panel (z1). Half of it, for a mirrored group."""
    up = curve((z0, h), (lerp(z0, z1, .45), h * .93), (z1, .0)); wide = curve((z0, x), (z1, x * .86)); lip = .012
    top = lambda u, v: (lambda z, xx: np.array([xx, H(xx, z) + .002 + up(z) * (1 - .10 * (u / .82) ** 2 if u < .82 else .90 * (1 - ((u - .82) / .18) ** 2)), z]))(lerp(z0, z1, v), wide(lerp(z0, z1, v)) * (u if u < .82 else lerp(.82, 1, (u - .82) / .18)))
    s = grid(top, [0, .4, .82, .89, .96, 1], np.linspace(0, 1, n), tag, urange=(0, 1), vrange=(0, 1))
    s = Soup(s.P, np.where(s.N.mean(1)[:, None, 1:2] < 0, -s.N, s.N), s.tag)
    y0 = H(0, z0); edge = [top(u, 0) for u in (0, .4, .82, .89, .96, 1)]; c = np.array([0, y0 + .004, z0]); out = [s]
    # a rolled lip, and the dark behind it
    for a, b in zip(edge[:-1], edge[1:]):
        k = lambda p: np.array([p[0] * .95, max(y0 - .01, lerp(H(p[0], z0), p[1], mouth) if p[1] - H(p[0], z0) > .01 else p[1]), z0 + .012]); out.append(poly3([a, b, k(b), k(a)], tag, (0, .2, -1)))
        out.append(poly3([k(a), k(b), np.array([k(b)[0], H(b[0], z0) - .01, z0 + .014]), np.array([k(a)[0], H(a[0], z0) - .01, z0 + .014])], 'gap', (0, 0, -1)))
    return total(*out)

def liner(poly, H, y0=.19, tag='cabin'):
    """The inside of a cockpit: a dark wall round its edge from the sill down, so you don't see the back of the paint. Right half, facing in."""
    c = np.array([0, poly.centroid.y]); T, N = [], []
    P = [np.array(p) for p in poly.intersection(sbox(0, -9, 9, 9)).exterior.coords]
    for a, b in zip(P[:-1], P[1:]):
        if max(a[0], b[0]) < 1e-6 or np.hypot(*(b - a)) < 1e-6: continue
        n = np.array([b[1] - a[1], 0, a[0] - b[0]]); m = (a + b) / 2 - c; n = n / np.linalg.norm(n) * (-1 if n[0] * m[0] + n[2] * m[1] > 0 else 1)
        q = [np.array([a[0], y0, a[1]]), np.array([b[0], y0, b[1]]), np.array([b[0], H(*b) - .004, b[1]]), np.array([a[0], H(*a) - .004, a[1]])]; T += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]; N += [[n] * 3] * 2
    return Soup(T, N, tag)

def slab(shape, x, t, tag, lean=lambda y: 0.0):
    """A plate standing along the car: `shape` in side view (z, y), its outer face at `x`, `t` thick, `lean(y)` metres further in at that height."""
    from kit import _tris
    at = lambda q, d: np.array([x - d - lean(q[1]), q[1], q[0]]); T = _tris(shape); out = []
    for d, s in ((0, 1), (t, -1)):
        f = Soup([[at(q, d) for q in tri] for tri in T], None, tag); f.N = np.tile([float(s), 0, 0], (len(f), 3, 1)); flip = np.cross(f.P[:, 1] - f.P[:, 0], f.P[:, 2] - f.P[:, 0])[:, 0] * s < 0; f.P[flip] = f.P[flip][:, ::-1]; out.append(f)
    for a, b in zip(shape.exterior.coords[:-1], shape.exterior.coords[1:]):
        n = np.array([0, a[0] - b[0], b[1] - a[1]]) * (1 if shape.exterior.is_ccw else -1); q = [at(a, 0), at(b, 0), at(b, t), at(a, t)]; out.append(poly3(q if np.cross(q[1] - q[0], q[2] - q[0]) @ n > 0 else q[::-1], tag, n))
    return total(*out)
