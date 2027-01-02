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
