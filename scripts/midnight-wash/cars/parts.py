"""Things every car has: wheels, plate, mirrors, seats, a driver, wipers, pipes."""
import math
from kit import *

def wheel(R=0.295, rim=0.178, w=0.185, design='eight', lip=0.03, spokes='rim2', face='rim', quality=1):
    """
    One wheel on the x axis, outer face towards +x, centred on the hub. R tyre radius, rim = radius of the metal, w width.
    Returns (slow, fast): with real spokes, and as the blur they turn into.
    """
    n = 30 if quality else 16; h = w / 2; s = 0.012
    tyre = lathe([(-h * .8, rim), (-h * .98, rim + .02), (-h, R - .05), (-h * .93, R - .018), (-h * .74, R), (h * .74, R), (h * .93, R - .018), (h, R - .05), (h * .99, rim + .022), (h * .9, rim + .002)], n,
                 ['tyreside', 'tyreside', 'tyreside', 'tyre', 'tyre', 'tyre', 'tyreside', 'tyreside', 'tyreside'])
    x0 = h * .9; ri = rim - .012
    barrel = lathe([(x0, rim + .002), (x0 + .004, rim - .006), (x0 - .004, ri), (x0 - lip, ri - .006), (x0 - lip - .09, ri - .012)], n, [face, face, face, 'rimdark'])
    back = lathe([(x0 - lip - .055, .0), (x0 - lip - .055, .128)], 20 if quality else 10, 'disc', smooth_=False)
    dark = lathe([(x0 - lip - .075, .0), (x0 - lip - .075, ri)], 20 if quality else 10, 'rimdark', smooth_=False)
    hub = lathe([(x0 - lip + .012, .0), (x0 - lip + .012, .024), (x0 - lip + .004, .03), (x0 - lip - .02, .032)], 12, [face, face, spokes])
    out = [tyre, barrel, back, dark]; X = x0 - lip
    def spoke(ang, r0, r1, w0, w1, x_0, x_1, tag, depth=.02, ridge=.35):
        """A spoke running out from r0 to r1: chamfered top, sides that go back into the wheel."""
        c, q = math.cos(ang), math.sin(ang); e = np.array([0, c, q]); t = np.array([0, -q, c]); ex = np.array([1.0, 0, 0]); f = ridge; P, N = [], []
        def ring(r, ww, x): return [e * r - t * ww + ex * (x - depth), e * r - t * ww + ex * (x - .005), e * r - t * ww * f + ex * x, e * r + t * ww * f + ex * x, e * r + t * ww + ex * (x - .005), e * r + t * ww + ex * (x - depth)]
        a, b = ring(r0, w0, x_0), ring(r1, w1, x_1)
        for i in range(5):
            m = np.cross(b[i] - a[i], a[i + 1] - a[i]); m /= max(1e-9, np.linalg.norm(m)); m = m if m @ (ex + (t * (-1 if i < 2 else 1 if i > 2 else 0))) > 0 else -m
            P += [[a[i], b[i], b[i + 1]], [a[i], b[i + 1], a[i + 1]]]; N += [[m] * 3] * 2
        return Soup(P, N, tag)
    T = 2 * math.pi
    if design == 'eight':       # eight straight thick spokes, round-ended: 1970s mag wheel
        out += [hub] + [spoke(T * i / 8, .026, ri - .004, .017, .014, X, X + .004, spokes, .03, .45) for i in range(8)]
    elif design == 'mesh':      # crossed lace
        for i in range(12):
            for d in (-1, 1):
                a = T * i / 12; c0, c1 = a, a + d * T / 24
                p, q = np.array([0, math.cos(c0), math.sin(c0)]) * .045, np.array([0, math.cos(c1), math.sin(c1)]) * (ri - .004); m = (q - p) / np.linalg.norm(q - p); t = np.cross([1, 0, 0], m) * .0065
                A, B, C, D = [v + [X + .004, 0, 0] for v in (p - t, q - t, q + t, p + t)]; out.append(poly3([A, B, C, D], spokes, (1, 0, 0)))
                k = np.array([-.018, 0, 0]); out += [poly3([A, B, B + k, A + k], spokes, -t), poly3([D, C, C + k, D + k], spokes, t)]
        out.append(lathe([(X + .016, 0), (X + .014, .03), (X + .004, .05), (X - .02, .052)], 14, [face, face, spokes]))
    elif design == 'five':      # five broad modern spokes
        out += [hub.scale((1, 1.25, 1.25))] + [spoke(T * i / 5, .03, ri - .003, .03, .021, X - .004, X + .012, spokes, .035, .55) for i in range(5)]
    elif design == 'six':       # six forged spokes
        out += [hub] + [spoke(T * i / 6 + .26, .026, ri - .003, .02, .024, X - .012, X + .014, spokes, .035, .4) for i in range(6)]
    elif design == 'twin':      # five pairs
        for i in range(5):
            for d in (-1, 1): out.append(spoke(T * i / 5 + d * .13, .03, ri - .003, .011, .012, X - .008, X + .01, spokes, .03, .5))
        out.append(hub.scale((1, 1.3, 1.3)))
    elif design == 'steel':     # pressed steel with round holes and a cap
        d = disc(0, 0, ri + .004, 32)
        for i in range(8): d = d.difference(disc(math.cos(T * i / 8) * ri * .74, math.sin(T * i / 8) * ri * .74, ri * .13, 8))
        out.append(Soup([[np.array([X - .012, q[1], q[0]]) for q in t] for t in _t(d)], [[np.array([1.0, 0, 0])] * 3] * len(_t(d)), spokes))
        out.append(lathe([(X + .02, 0), (X + .018, .03), (X + .008, .05), (X - .012, .055)], 14, face))
    elif design == 'moon':      # smooth dish
        out.append(lathe([(X + .03, 0), (X + .027, ri * .4), (X + .018, ri * .75), (X - .002, ri)], 24, face))
    fast = [tyre, barrel]; r = [0, .03, .06, ri * .55, ri * .8, ri]
    tags = [face, spokes, spokes, 'disc', spokes] if design != 'moon' else [face, face, face, 'steel', face]
    if design == 'eight' or spokes == 'rim2': tags = [face, 'rim2', 'rim2', 'rimdark', 'rim2']
    fast.append(lathe([(X - .002 * i, r[i]) for i in range(6)], 24 if quality else 12, tags, smooth_=False))
    for i in range(3):          # a few brush marks chasing round
        a = T * i / 3
        for rr, l in ((ri * .5, .9), (ri * .85, .6)): fast.append(lathe([(X + .002, rr), (X + .002, rr + .016)], 5, face, smooth_=False, arc=(a + rr * 9, a + rr * 9 + l)))
    return total(*out), total(*fast)
def _t(d):
    from kit import _tris
    return _tris(d)

def fit(shape, w):
    """Squeeze lettering to a width."""
    b = shape.bounds; k = min(1, w / (b[2] - b[0])); return affinity.scale(shape, k, 1, origin=(0, 0))

def plate(at, top, num, n=(0, 0, 1), up=(0, 1, 0), kana='さ', yellow=False, w=.33, h=.165, holder=True, fine=True):
    """Number plate in the Japanese layout: small area and class over a kana and the big number."""
    n = np.asarray(n, float) / np.linalg.norm(n); at = np.asarray(at, float); A, B = ('plateK', 'inkK') if yellow else ('plate', 'ink')
    out = [flat(rrect(-w / 2, -h / 2, w / 2, h / 2, .012), at + n * .006, A, n, up)]
    if holder: out.append(flat(rrect(-w / 2 - .012, -h / 2 - .012, w / 2 + .012, h / 2 + .012, .014), at + n * .003, 'trim', n, up))
    r = np.cross(np.asarray(up, float), n); r /= np.linalg.norm(r); u = np.cross(n, r); k = n * .009
    if fine: out += [flat(glyphs(top, .036, bold=.0014), at + k + u * h * .31, B, n, up), flat(glyphs(kana, .042, bold=.0012), at + k - r * w * .405 - u * h * .14, B, n, up), flat(fit(glyphs(num, .082, bold=.0045), w * .76), at + k + r * w * .09 - u * h * .14, B, n, up)]
    out.append(flat(affinity.scale(fit(glyphs(num, .100, bold=.0085, gap=.008 if fine else .05), w * .88), 1, h / .165, origin=(0, 0)).simplify(.0005 if fine else .0008), at + k, B + ('F' if fine else 'T'), n, up))     # seen from the chase camera
    return total(*out)

def mirror(at, size=(.17, .1, .09), tag='trim', arm=.05, splay=.15):
    """Door mirror: a rounded pod on a foot, glass facing back."""
    x, y, z = at; s = rbox((0, 0, 0), size, .022, tag, taper=(.92, .9)); g = flat(rrect(-size[0] * .43, -size[1] * .4, size[0] * .43, size[1] * .4, .012), (0, 0, size[2] / 2 + .002), 'chrome', (0, 0, 1))
    pod = (s + g).turn('y', -splay).move((x + arm + size[0] / 2, y + .035, z)); foot = rbox((x + arm * .6, y - .02, z), (arm * 1.6 + .04, .03, .05), .008, tag)
    return pod + foot

def handle(z, y, x, tag='trim', w=.13): return rbox((x + .004, y, z), (.022, .022, w), .006, tag)

def wiper(a, b, tag='trim', lift=.012):
    a, b = np.array(a, float), np.array(b, float); m = (a + b) / 2 + [0, lift, -lift]; return tube([a, m, b], [.007, .006, .004], 4, tag)

def seat(x, z, y=.24, bucket=False, tag='seat', h=.62):
    """Front seat, seen mostly from behind: shoulders, a stitched panel, and a head rest on two posts. A bucket is one piece with holes for the belts."""
    h *= .80; lean = lambda s: s.turn('x', .20, (0, .05, .02)).move((0, 0, .11)); lace = tag == 'lace'
    def slab(pts, d, t, z=0, r=.03):
        a = rpoly(pts, r); f, b = flat(a, (0, 0, z + d / 2), t), flat(a, (0, 0, z - d / 2), t, (0, 0, -1)); ring = list(a.exterior.coords); w = [(np.array([p[0], p[1], z + d / 2]), np.array([q[0], q[1], z + d / 2]), np.zeros(3), np.zeros(3)) for p, q in zip(ring[:-1], ring[1:])]
        return total(f, b, walls(w, lambda p, n: np.array([0, 0, -d]), t))
    base = rbox((0, .08, -.26), (.48, .15, .5), .045, tag)
    if bucket:
        back = slab([(-.21, .02), (.21, .02), (.25, .30), (.24, h * .80), (.14, h * .93), (.12, h * 1.18), (-.12, h * 1.18), (-.14, h * .93), (-.24, h * .80), (-.25, .30)], .10, tag)
        back = total(back, *[flat(rrect(d * .075 - .032, h * .90, d * .075 + .032, h * .96, .012), (0, 0, .052), 'gap') for d in (-1, 1)], flat(rpoly([(-.09, h * .30), (.09, h * .30), (.11, h * .72), (-.11, h * .72)], .02), (0, 0, .052), 'seat2'))
        return total(base, lean(back)).move((x, y, z))
    back = slab([(-.21, .02), (.21, .02), (.235, h * .45), (.215, h * .80), (.15, h * .90), (-.15, h * .90), (-.215, h * .80), (-.235, h * .45)], .12, tag)
    panel = flat(rpoly([(-.13, .10), (.13, .10), (.15, h * .45), (.135, h * .76), (-.135, h * .76), (-.15, h * .45)], .03), (0, 0, .062), tag if lace else 'seat2'); seam = [flat(sbox(-.14, h * k, .14, h * k + .007), (0, 0, .064), 'gap') for k in (.36, .56)]
    head = total(rbox((0, h * 1.10, .0), (.27, .15, .09), .035, tag), *[tube([(d * .055, h * .86, 0), (d * .055, h * 1.06, 0)], .008, 4, 'chrome', False) for d in (-1, 1)])
    return total(base, lean(total(back, panel, *seam, head))).move((x, y, z))

SEAT = []
def driver(x, z, y=.24, wheel_z=-.44, wheel_y=.44, hair=None):
    """Notes where the driver sits and where the wheel is. Who it is comes from people.py, put in by the game."""
    SEAT[:] = [x, y, z, wheel_y, wheel_z]; return Soup()

def pipe(x, y, z, r=.05, l=.22, tag='pipe', segs=12, tilt=0.0, squash=1.0):
    """Exhaust tip poking out to z, with a sooty throat."""
    s = lathe([(-l, r * .9), (-.02, r * .96), (0, r), (.004, r * .93), (-.03, r * .86), (-.1, r * .8), (-.1, 0)], segs, [tag, tag, tag, 'soot', 'soot', 'soot'], 'z')
    return s.turn('x', -tilt).scale((1, squash, 1)).move((x, y, z))
