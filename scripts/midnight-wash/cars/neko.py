"""The cat who likes a warm bonnet: a calico, white with a ginger patch and a black one, which is the lucky kind (NEKO=tabby draws the ginger one). Two bodies (sitting up, and folded flat for the shelf behind the back seats) share a head, a pair of shut eyes and a tail. Drawn facing -z, standing at the origin."""
from kit import *
from shapely import affinity

NECK = (0, .335, -.060); LOW = (0, .135, -.120)        # where the head turns, sitting and lying: cars/cat.ts has the same numbers
ball = lambda c, r, tag, n=12, k=(1, 1, 1): lathe([(math.sin(a) * r, math.cos(a) * r) for a in np.linspace(-math.pi / 2, math.pi / 2, 7)], n, tag, 'y').scale(k).move(c)

def egg(rows, tag, n=14):
    """Rings up a body: (height, half width, front z, back z)."""
    def at(r, a): y, w, f, b = r; c, s = math.cos(a), math.sin(a); return np.array([w * c, y, (f + b) / 2 + (b - f) / 2 * s])
    P = []; A = np.linspace(0, 2 * math.pi, n + 1)
    for p, q in zip(rows[:-1], rows[1:]):
        for a, b in zip(A[:-1], A[1:]): P += [[at(p, a), at(q, a), at(q, b)], [at(p, a), at(q, b), at(p, b)]]
    P = np.array(P); N = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); L = np.linalg.norm(N, axis=1); P, N = P[L > 1e-9], N[L > 1e-9]; mid = np.array([0, np.mean([r[0] for r in rows]), np.mean([(r[2] + r[3]) / 2 for r in rows])])
    # one soft normal a corner
    near = {}
    for t, n_ in zip(P, N):
        for v in t: k = tuple(np.round(v, 5)); near[k] = near.get(k, 0) + n_
    if np.sum((P.mean(1) - mid) * N) < 0: P = P[:, ::-1]; near = {k: -v for k, v in near.items()}
    return Soup(P, [[near[tuple(np.round(v, 5))] / (np.linalg.norm(near[tuple(np.round(v, 5))]) + 1e-9) for v in t] for t in P], tag)

import os
CALICO = os.environ.get('NEKO', 'calico') == 'calico'
COAT = 'nekow' if CALICO else 'neko'
blob = lambda x, y, a, b, turn=0: affinity.rotate(affinity.scale(disc(0, 0, 1, 18), a, b), turn).buffer(0) if not (x or y) else affinity.translate(affinity.rotate(affinity.scale(disc(0, 0, 1, 18), a, b), turn), x, y)
band = lambda *p, w=.022: LineString(p).buffer(w / 2, cap_style='round')

def head():
    """About the neck. Round, with hardly any nose and big eyes: a long muzzle makes a fox of it."""
    C = (0, .082, -.034); skull = ball(C, .100, COAT, 18, (1.14, .98, .96)); up = lambda c, n, t: True
    if CALICO: skull = cut(skull, FRONT, [(blob(-.082, .135, .066, .070, 20), 'neko'), (blob(.090, .140, .060, .060, -20), 'nekok')], where=up)
    else: skull = cut(skull, FRONT, [(band((0, .20), (0, .136), w=.017), 'nekok'), (band((-.036, .20), (-.030, .140), w=.016), 'nekok'), (band((.036, .20), (.030, .140), w=.016), 'nekok'), *[(band((d * .13, .082 - i * .030), (d * .082, .074 - i * .022), w=.014), 'nekok') for d in (-1, 1) for i in (0, 1)]], where=up)
    H = [skull, *[ball((d * .026, .050, -.116), .030, 'nekow', 9, (1.05, .82, .62)) for d in (-1, 1)], ball((0, .030, -.108), .026, 'nekow', 8, (1.1, .8, .7)), rbox((0, .066, -.134), (.020, .012, .008), .004, 'pink')]
    for d in (-1, 1):
        ear = ('neko' if d < 0 else 'nekok') if CALICO else 'neko'
        a, b, c, t = (d * .030, .162, -.040), (d * .108, .112, -.030), (d * .070, .132, .012), (d * .098, .206, -.034); m = np.mean([a, b, c, t], 0)
        for f in ((a, b, t), (b, c, t), (c, a, t)): n = np.cross(np.subtract(f[1], f[0]), np.subtract(f[2], f[0])); n = n if n @ (np.mean(f, 0) - m) > 0 else -n; H.append(poly3(f, ear, n))
        H.append(poly3([np.add(p, (0, 0, -.004)) for p in ((d * .050, .156, -.040), (d * .096, .126, -.034), (d * .091, .184, -.037))], 'pink', (0, .1, -1)))
        n = (d * .42, .06, -1); at = np.array((d * .050, .088, -.1275)); H += [flat(affinity.scale(disc(0, 0, .0265, 14), .95, 1.05), at, 'nekoi', n), flat(affinity.scale(disc(0, 0, .0265, 8), .42, .84), at + np.array(n) * .002, 'soot', n)]
    return total(*H)

def lids():
    """Shut eyes: two contented curves."""
    L = []
    for d in (-1, 1):
        n = np.array((d * .42, .06, -1)); at = np.array((d * .050, .088, -.1275)) + n * .005; L += [flat(affinity.scale(disc(0, 0, .029, 12), .98, 1.08), at, COAT, n), flat(LineString([(-.022, .004), (-.011, -.006), (0, -.009), (.011, -.006), (.022, .004)]).buffer(.0048, cap_style='flat'), at + n * .002, 'soot', n)]
    return total(*L)

def coat(s, tall):
    """Patches, or stripes: seen from the sides and from behind, never on the chest."""
    back = lambda c, n, t: t == COAT and c[2] > -.07
    if CALICO:
        if tall: return cut(cut(s, SIDE, [(blob(-.01, .235, .075, .075, 25), 'nekok')], where=lambda c, n, t: t == COAT and c[0] > .01), SIDE, [(blob(.075, .115, .080, .075), 'neko')], where=lambda c, n, t: back(c, n, t) and c[0] < .03)
        return cut(s, TOP, [(blob(.075, -.02, .085, .080, 20), 'neko'), (blob(-.060, .085, .095, .085, -15), 'nekok')], where=back)
    if tall: return cut(s, SIDE, [(band((-.03, y + .012), (.03, y), (.20, y + .045), w=.022), 'nekok') for y in (.100, .165, .230)], where=back)
    return cut(s, TOP, [(band((-.2, z - .02), (0, z + .012), (.2, z - .02), w=.024), 'nekok') for z in (-.045, .020, .085)], where=back)

def sit():
    B = [coat(egg([(0, .100, -.085, .120), (.05, .122, -.105, .150), (.12, .118, -.110, .140), (.20, .096, -.112, .100), (.28, .074, -.112, .040), (.345, .060, -.100, -.002), (.37, .03, -.08, -.03)], COAT), True), ball((0, .225, -.085), .066, 'nekow', 10, (.80, 1.5, .62))]
    for d in (-1, 1): B += [tube([(d * .046, .20, -.085), (d * .050, .07, -.118), (d * .050, .0, -.122)], [.034, .030, .030], 7, COAT, False), ball((d * .050, .022, -.138), .034, 'nekow', 8, (1, .70, 1.25)), ball((d * .098, .070, .010), .076, 'neko' if CALICO and d > 0 else COAT, 10, (.72, .95, 1.15)), ball((d * .112, .020, -.070), .030, 'nekow', 8, (1, .7, 1.4))]
    return total(*B)

def loaf():
    """Folded up, paws in."""
    return total(coat(egg([(0, .125, -.170, .165), (.04, .150, -.190, .190), (.10, .140, -.175, .180), (.145, .100, -.140, .140), (.165, .04, -.08, .07)], COAT, 16), False), ball((0, .070, -.160), .068, 'nekow', 10, (1, .9, .7)), *[ball((d * .060, .018, -.196), .034, 'nekow', 8, (1, .7, 1)) for d in (-1, 1)])

def tail():
    """From the root at the origin, out to one side and up, where you can see it; the tip (above y .10) is the second bone's. Thin and the same all the way along: a brush belongs to a fox."""
    path = [(0, .045, .05), (.12, .030, .09), (.205, .032, .08), (.262, .064, .05), (.285, .125, .03), (.280, .190, .02), (.255, .245, .015), (.222, .272, .012)]; r = [.024, .022, .021, .021, .020, .020, .019, .015]; bands = ['neko', 'neko', 'neko', 'nekow', 'nekow', 'nekok', 'nekok'] if CALICO else ['neko', 'nekok', 'neko', 'nekok', 'neko', 'nekok', 'neko']
    return total(*[tube(path[i:i + 2], r[i:i + 2], 7, t, False) for i, t in enumerate(bands)], *[ball(p, k, t, 7) for p, k, t in zip(path[1:], r[1:], bands)])

def groups():
    K = 1.16; return {f'neko.{n}': (f().scale(K), False) for n, f in (('head', head), ('lids', lids), ('sit', sit), ('loaf', loaf), ('tail', tail))}
