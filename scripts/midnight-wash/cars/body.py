"""The steps every car body shares: arches and wheel wells, glass set into frames, an inner skin, a floor, lamps as sunk trays."""
from kit import *

OUT = lambda c, n, t: n[0] > .35            # flank
AHEAD = lambda c, n, t: n[2] < -.12 and n[1] < .8     # nose
BEHIND = lambda c, n, t: n[2] > .12 and n[1] < .8     # tail
UP = lambda c, n, t: n[1] > .4

class Body:
    def __init__(s, axles, R, tread_in=.46): s.axles, s.R, s.inn, s.parts, s.side, s.glass, s.extra = axles, R, tread_in, [], [], [], []
    def add(s, *p): s.parts += p; return s
    def soup(s): return total(*s.parts)

def arch(soup, z, y, r, lip=.022, inn=.47, tag='paint', flat_=1.0, bottom=-1, segs=36, front=.0):
    """Cut a wheel arch and hang the wheel well inside it. `flat_` squashes the top of the arch. Returns (soup, extra)."""
    pts = [(z + r * math.cos(a), y + r * math.sin(a) * flat_) for a in np.linspace(0, math.pi, segs // 2 + 1)]
    shape = Polygon([(pts[0][0] , bottom), *pts, (pts[-1][0], bottom)])
    out = cut(soup, SIDE, [(shape, None)], where=lambda c, n, t: abs(c[2] - z) < r + .4 and n[0] > -.2)
    near = shape.exterior; e = [k for k in border(out) if near.distance(Point(k[0][2], k[0][1])) < 3e-3 and near.distance(Point(k[1][2], k[1][1])) < 3e-3 and k[0][1] > .06]
    l = walls(e, (-lip, 0, 0), tag); e2 = [(a - [lip, 0, 0], b - [lip, 0, 0], n, m) for a, b, n, m in e]
    well = walls(e2, lambda p, n: np.array([inn - p[0], 0, 0]), 'under')
    disc_ = Soup([[np.array([inn, q[1], q[0]]) for q in t] for t in _tri(shape.intersection(sbox(-9, .1, 9, 9)))], None, 'under'); disc_.N = np.tile([1.0, 0, 0], (len(disc_), 3, 1))
    return out, total(l, well, disc_)
def _tri(g):
    from kit import _tris
    return _tris(g)

def floor(outline, y, axles, r, inn=.47):
    p = outline.polygon(.13).intersection(sbox(0, -9, 9, 9))
    for z in axles: p = p.difference(sbox(inn - .02, z - r, 2, z + r))
    s = Soup([[np.array([q[0], y, q[1]]) for q in t] for t in _tri(p)], None, 'under'); s.N = np.tile([0, -1.0, 0], (len(s), 3, 1)); return s

def glaze(shell, names, depth=.02, seal='trim', inset=.012):
    """Take window areas out of a panel, leave a rubber-lined edge and return (frame, panes)."""
    pane, frame = shell.pick(lambda t: t in names); inn = lambda p, n: -n * depth
    rim_ = walls(border(pane, True), inn, seal); g = Soup(pane.P - pane.N * inset, pane.N, 'window'); return total(frame, rim_), g

def skin(cabin, ts, vs, holes, tag='cabin', inset=.035):
    """The inside of the roof and pillars, so you never see through from behind."""
    g = cabin.sides(ts, vs, tag)
    for view, regs, where in holes: g = cut(g, view, regs, where=where)
    return Soup(g.P - g.N * inset, g.N, g.tag).flip()

def tray(soup, names, depth, wall='gap'):
    """Sink lamp areas into the body."""
    return push(soup, names, along(-depth), wall)

FRO = lambda c, n, t: n[2] < -.12
BAC = lambda c, n, t: n[2] > .05
FLA = lambda c, n, t: n[0] > .15

def shut(top, *doors):
    """Carry the doors' edges over the shoulder to the foot of the window, so a door doesn't end in a line along the shoulder. `doors` = [(polygon in side view, tag)]."""
    y = float(np.median(top.P[..., 1])); out = []
    for d, tag in doors:
        b = d.intersection(sbox(-9, y - .02, 9, y + .02)).bounds; out.append((sbox(-1, b[0], 9, b[2]), tag))
    return cut(top, TOP, out, where=lambda c, n, t: t == 'paint')

def greenhouse(cab, zs, side, front, rear, xs=(0, .15, .3, .42, .5, .6, .7), extra=(), nf=5, nr=5, nc=5, seal=.013, vs=(0, .1, .25, .4, .55, .7, .85, 1, 1.33, 1.67, 2), depth=.02, roof_cuts=(), seals='trim', lining='cabin', coarse=False):
    """
    Cabin with glass: `side` = window polygons in side view, `front` / `rear` = screens in front view (or None),
    `extra` = [(view, regions, where)] painted on the frame before the windows are cut. Returns (parts, panes).
    """
    t = cab.t; mid_ = [z for z in zs if t.zf + .02 < z < t.zr - .02]; c = cab.sides(t.ts(nf, nc, mid_, nc, nr), vs); names = []
    regs = []
    for i, w in enumerate(side): names.append(f'w{i}'); regs.append((w, f'w{i}'))
    c = cut(c, SIDE, regs + [(w.buffer(seal), seals) for w in side], where=FLA)
    if front is not None: names.append('wf'); c = cut(c, FRONT, [(front, 'wf'), (front.buffer(seal), seals)], where=FRO)
    if rear is not None: names.append('wr'); c = cut(c, FRONT, [(rear, 'wr'), (rear.buffer(seal * 1.3), seals)], where=BAC)
    for view, r, wh in extra: c = cut(c, view, r, where=lambda a, n, t, wh=wh: t in ('paint', 'trim') and wh(a, n, t))
    c, g = glaze(c, names, depth); roof = cab.roof(xs, zs)
    for view, r in roof_cuts: roof = cut(roof, view, r)
    parts = [c, roof]
    holes = [(SIDE, [(w, None) for w in side], FLA)] + ([(FRONT, [(front, None)], FRO)] if front is not None else []) + ([(FRONT, [(rear, None)], BAC)] if rear is not None else [])
    parts.append(skin(cab, t.ts(2 if coarse else 3, 2, mid_[len(mid_) // 2:len(mid_) // 2 + 1], 2, 2 if coarse else 3), [0, .33, .67, 1, 2], holes, lining))
    parts.append(cab.roof([0, xs[len(xs) // 2], xs[-1]], [zs[0], zs[len(zs) // 2], zs[-1]], lining).move((0, -.03, 0)).flip())
    return parts, g

def ring(z, y, r0, r1, a0=0.0, a1=math.pi, bottom=None, n=28):
    """Band round a wheel arch in side view: an overfender or a lip."""
    a = np.linspace(a0, a1, n); p = [(z + r1 * math.cos(t), y + r1 * math.sin(t)) for t in a]; q = [(z + r0 * math.cos(t), y + r0 * math.sin(t)) for t in a[::-1]]
    if bottom is not None: p = [(p[0][0], bottom), *p, (p[-1][0], bottom)]; q = [(q[0][0], bottom), *q, (q[-1][0], bottom)]
    return Polygon(p + q).buffer(0)

def rivets(z, y, r, x, n=7, a0=.35, a1=math.pi - .35, tag='chrome'):
    """Bolt heads along an overfender; x = f(z, y) finds the surface."""
    bolt = lathe([(.008, 0), (.006, .009), (-.004, .012)], 6, tag); return total(*[bolt.move((x(z + r * math.cos(a), y + r * math.sin(a)), y + r * math.sin(a), z + r * math.cos(a))) for a in np.linspace(a0, a1, n)])

def surface_x(soup):
    """Look up x on the flank at (z, y), from its triangles."""
    f = soup.N[:, :, 0].mean(1) > .3; P = soup.P[f]
    def at(z, y):
        best = 0
        for t in P:
            q = t[:, [2, 1]]; d = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])
            if abs(d) < 1e-9 or z < q[:, 0].min() or z > q[:, 0].max() or y < q[:, 1].min() or y > q[:, 1].max(): continue
            u = ((z - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (y - q[0, 1])) / d; v = ((q[1, 0] - q[0, 0]) * (y - q[0, 1]) - (z - q[0, 0]) * (q[1, 1] - q[0, 1])) / d
            if u >= -1e-6 and v >= -1e-6 and u + v <= 1 + 1e-6: best = max(best, t[0, 0] + u * (t[1, 0] - t[0, 0]) + v * (t[2, 0] - t[0, 0]))
        return best
    return at

def popup(H, lid, xs, zs, raise_=.44, straight=None):
    """A lamp pod drawn raised, about a hinge at its back edge; its lid is a piece of the bonnet."""
    x0, x1 = xs; z0, z1 = zs; g = .005; c = (x0 + x1) / 2; w = x1 - x0 - 2 * g; hy = H(c, z1)
    top = cut(field(H, np.linspace(x0, x1, 5), np.linspace(z0, z1, 4)), TOP, [], keep=lid.buffer(-g)).turn('x', raise_, (0, hy, z1))
    skirt = walls(border(top), lambda p, n: np.array([0, min(0, H(p[0], p[2]) - .03 - p[1]), 0]), 'paint')
    front = top.P[..., 2].min() if straight is None else straight - .02; y1 = top.P[..., 1].max(); y0 = H(c, z0) - .02; h = y1 - y0 - .022; y = y0 + h / 2 + .002
    out = [top, skirt, flat(rrect(-w / 2 + .012, -h / 2, w / 2 - .012, h / 2, .012), (c, y, front - .003), 'gap', (0, 0, -1))]
    out += [flat(rrect(-w / 2 + .026, -h / 2 + .014, w / 2 - .026, h / 2 - .012, .012), (c, y, front - .006), 'chrome', (0, 0, -1)), flat(rrect(-w / 2 + .034, -h / 2 + .021, w / 2 - .034, h / 2 - .019, .01), (c, y, front - .009), 'head', (0, 0, -1))]
    return total(*out)

def wrap(soup, front, side, where, turn=.45, sign=1):
    """A lamp that goes round a corner: `front` regions are cut from behind (or ahead: sign=-1), `side` regions, drawn in side view, on what has turned past that. Give both the same heights and the edges meet."""
    soup = cut(soup, FRONT, front, where=lambda c, n, t: where(c, n, t) and n[2] * sign > turn)
    return cut(soup, SIDE, side, where=lambda c, n, t: where(c, n, t) and n[2] * sign <= turn and n[0] > .2)
