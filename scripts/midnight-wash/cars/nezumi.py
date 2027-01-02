"""Nezumi (mouse): the smallest thing on the road. A round bubble from 1957 with a cloth roof rolled back, a rack behind the window, and its engine lid propped open because it boils otherwise."""
from kit import *
from body import *
from parts import *
from box import *

AF, AR, R = -.90, .92, .258
STANCE, TAIL = (.95, .415), (.385, None)

def build():
    W = curve((-1.47, .470), (-1.25, .585), (-.90, .640), (-.35, .645), (.35, .650), (.92, .662), (1.25, .620), (1.48, .520))
    plan = Outline(W, lambda x: -1.47 + .20 * (x / .55) ** 2, lambda x: 1.47 - .15 * (x / .55) ** 2, .17, .27, .6)
    mid = curve((-1.50, .545), (-1.34, .640), (-1.15, .722), (-.90, .790), (-.62, .842), (0, .858), (.60, .872), (.92, .876), (1.12, .850), (1.30, .785), (1.48, .690))
    def H(x, z):
        x = abs(x); return mid(z) - .050 * (x / .64) ** 3 + .030 * bump(z, -1.02, .55) * bump(x, .48, .26) + .024 * bump(z, AR, .55) * smooth(.30, .58, x)
    side = curve((.15, .070), (.26, .028), (.38, .006), (.50, .0), (.62, .004), (.72, .018), (.86, .050))
    fl = lambda z, y: .026 * max(bump(z, AF, .44), bump(z, AR, .46)) * smooth(.16, .34, y) * (1 - smooth(.50, .66, y))
    nose = curve((.14, .11), (.26, .03), (.38, .0), (.48, .012), (.58, .060)); tail = curve((.15, .10), (.28, .02), (.38, .0), (.50, .018), (.62, .055), (.74, .098))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .145), (3.4, .22))(t), lambda t: curve((0, .09), (2, .085), (3, .080), (5, .075))(t), fl)
    zs = [-1.20, -1.14, -1.07, -.99, -.90, -.81, -.73, -.66, -.60, -.50, -.3, -.1, .15, .40, .52, .62, .69, .76, .84, .92, 1.00, 1.08, 1.15]
    s = sh.sides(plan.ts(5, 7, zs, 6, 5), [-1, -.1, 0, .12, .25, .38, .5, .62, .75, .88, 1, 1.25, 1.5, 1.75, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .254, .292, inn=.36); extra.append(e)
    X = surface_x(s); door = rpoly([(-.42, .205), (.20, .205), (.27, .32), (.27, 1.2), (-.34, 1.2), (-.45, .70)], .05)
    s = cut(s, SIDE, [(door, 'paint@1'), (sbox(-1.10, .655, 1.02, .668), 'chrome')], where=OUT); s = cut(s, SIDE, [(sbox(-5, -1, 5, .205), lambda t: 'trim' if t.startswith('paint') else t)])
    # ── nose: no grille, for there's nothing behind it. A chrome moustache and two round eyes
    tache = rpoly([(-1, .495), (.05, .495), (.26, .512), (.26, .530), (.05, .528), (-1, .528)], .006); s = cut(s, FRONT, [(tache, 'chrome')], where=lambda c, n, t: n[2] < -.2 and c[2] < -1.2)
    ex, ey, ez = .440, .565, -1.335; eye = total(lathe([(.20, .088), (.02, .092), (-.005, .092)], 22, 'paint@6', 'z'), lathe([(.012, .098), (-.014, .098), (-.022, .086), (-.014, .078)], 22, 'chrome', 'z'), lathe([(-.034, 0), (-.030, .04), (-.012, .079)], 18, 'head', 'z')).move((ex, ey, ez))
    parts = [s, *extra, floor(plan, .175, (AF, AR), .292, inn=.36), eye, lathe([(.03, .030), (-.006, .030), (-.016, .018), (-.018, 0)], 12, 'amber', 'z').move((.445, .405, -1.375))]
    # ── tail: a hole where the lid was, a little lamp each side of it
    aft = lambda c, n, t: n[2] > .1 and c[2] > 1.05; hole = rpoly([(-1, .462), (.285, .462), (.300, .510), (.255, .705), (-1, .722)], .03); ox, oy = .462, .560; oval = lambda a, b: affinity.scale(disc(ox, oy, 1, 32), a, b, origin=(ox, oy))
    s = cut(s, FRONT, [(hole, 'hole'), (oval(.056, .088), 'lamp'), (oval(.067, .099), 'chrome')], where=aft); s = push(s, 'hole', (0, 0, -.20), 'gap'); s = push(s, 'lamp', (0, 0, .010), 'chrome')
    s = cut(s, FRONT, [(sbox(0, 0, 1, oy - .045), 'amber'), (oval(.047, .079), 'red')], where=lambda c, n, t: t == 'lamp').retag({'lamp': 'reddark', 'hole': 'gap'}); parts[0] = s
    # what's in there: a fan housing and a belt
    parts += [lathe([(0, .10), (.05, .10), (.06, .08), (.06, 0)], 16, ['steel', 'steel', 'soft'], 'z').move((.0, .560, 1.235)), rbox((.17, .50, 1.25), (.09, .12, .08), .02, 'crate'), rbox((0, .475, 1.27), (.50, .05, .08), .02, 'soft')]
    bar = [(-.01, .0), (.018, .0), (.030, .014), (.030, .034), (.018, .048), (-.01, .048)]
    parts += [sweep(plan, [0, .5, 1, 1.25, 1.5, 1.75, 2, plan.tz(-1.16)], bar, 'chrome', y=.300), sweep(plan, [plan.tz(1.18), 3, 3.25, 3.5, 3.75, 4, 4.5, 5], bar, 'chrome', y=.388), rbox((.27, .325, -1.455), (.035, .10, .035), .015, 'chrome'), rbox((.31, .420, 1.450), (.035, .10, .035), .015, 'chrome')]
    # ── top of the body
    base = Outline(curve((-.62, .500), (-.25, .560), (.45, .565), (.85, .520), (1.04, .470)), lambda x: -.615 + .15 * (x / .5) ** 2, lambda x: 1.030 - .13 * (x / .46) ** 2, .12, .14)
    top = sh.top([0, .12, .24, .32, .40, .48, .55, .62], [-1.48, -1.36, -1.25, -1.14, -1.02, -.90, -.78, -.66, -.55, -.42, -.2, .1, .4, .7, .85, .95, 1.03, 1.12, 1.21, 1.30, 1.40, 1.48], hole=base.polygon(.012).union(sbox(-1, -.55, .3, .9)))
    bon = rpoly([(-1, -1.36), (.24, -1.33), (.34, -1.20), (.45, -.62), (-1, -.68)], .03); top = cut(top, TOP, [(bon, 'paint@3')], where=UP); parts.append(shut(top, (door, 'paint@1')))
    # ── the bubble
    roof = Outline(curve((-.2, .405), (.2, .450), (.65, .415)), lambda x: -.190 + .09 * (x / .42) ** 2, lambda x: .625 - .07 * (x / .42) ** 2, .11, .12)
    Rf = lambda x, z: curve((-.22, 1.262), (-.05, 1.300), (.22, 1.316), (.45, 1.300), (.66, 1.240))(z) - .050 * (abs(x) / .44) ** 2.4
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .012, Rf, lambda t: .028 if t < 3 else .045, lambda t: .055)
    wd = rpoly([(-.395, .895), (-.190, 1.165), (-.130, 1.190), (.200, 1.208), (.225, .905)], .025); wq = rpoly([(.290, .908), (.268, 1.206), (.440, 1.190), (.565, 1.100), (.665, .935)], .035)
    screen = rpoly([(-1, .885), (.450, .885), (.365, 1.185), (-1, 1.215)], .045); rear = rpoly([(-1, .955), (.350, .950), (.325, 1.140), (.27, 1.165), (-1, 1.180)], .04); sky = rpoly([(-1, -.125), (.315, -.115), (.330, .320), (-1, .330)], .03)
    p, g = greenhouse(cab, [-.16, -.05, .08, .22, .36, .48, .58], [wd, wq], screen, rear, xs=(0, .1, .2, .3, .37, .44), extra=[(SIDE, [(sbox(.245, .86, .258, 1.25), 'gap')], FLA)], roof_cuts=[(TOP, [(sky, 'gap@9'), (sky.buffer(.022), 'trim')])], seals='chrome', seal=.010); p[-1] = cut(p[-1], TOP, [(sky, None)]); parts += p
    # the roof itself, folded up behind the hole in three rolls
    for i, (z, r) in enumerate(((.365, .036), (.430, .046), (.500, .038))): parts.append(tube([(x, Rf(x, z) + r * .55, z + .05 * (x / .36) ** 2) for x in (0, .12, .24, .32, .365)], [r, r, r, r * .9, r * .5], 7, 'cabin' if i != 1 else 'soft'))
    # ── a rack for the picnic
    ry = .925; z0, z1 = 1.045, 1.335; parts += [tube([(0, ry, z0), (.27, ry, z0), (.300, ry, z0 + .03), (.300, ry - .018, z1 - .03), (.27, ry - .020, z1), (0, ry - .020, z1)], .011, 5, 'chrome', False), *[tube([(x, ry, z0), (x, ry - .020, z1)], .008, 4, 'chrome', False) for x in (.095, .195)], *[tube([(.27, ry - .01, z), (.27, H(.27, z) - .02, z + .02)], .010, 4, 'chrome', False) for z in (z0 + .03, z1 - .05)]]
    parts += [total(lathe([(-.03, .0), (-.026, .042), (.0, .056), (.006, .048), (.006, 0)], 14, ['chrome', 'chrome', 'chrome', 'glass'], 'z'), tube([(0, -.05, -.01), (-.03, -.115, -.02)], .008, 4, 'chrome')).move((.640, .965, -.44)), handle(.155, .715, X(.155, .715), 'chrome', .09), seat(.27, .10, y=.27, h=.58), rbox((0, .46, .62), (.94, .10, .30), .04, 'seat'), rbox((0, .62, .80), (.92, .34, .09), .05, 'seat', rot=[('x', -.25)]), rbox((0, .775, -.44), (1.00, .11, .22), .05, 'paint@8'), rbox((.27, .840, -.36), (.16, .07, .08), .03, 'trim'), rbox((0, 1.185, -.150), (.14, .04, .02), .012, 'cabin')]
    parts.append(rbox((0, .31, -1.185), (1.06, .30, .02), .005, 'under')); sym = total(*parts); sym.N[..., 0] *= np.abs(sym.P[..., 0]) > 1e-4; low = (sym.P[..., 1].mean(1) < .215) & (np.abs(sym.N[..., 0].mean(1)) < .5); sym.tag = ['under' if q and t.startswith('paint') else t for q, t in zip(low, sym.tag)]     # no yellow peeping out behind the tyres
    # the lid, hinged at the top and held up with a stick
    hz, hy, a = 1.400, .728, 1.02; L = .350; P = lambda x, d, o=0: np.array([x, hy - d * math.cos(a) + o * math.sin(a), hz + d * math.sin(a) + o * math.cos(a)]); out_ = P(0, 0, 1) - P(0, 0); wl = lambda d: lerp(.262, .305, d / L); lid = []
    for a0, a1 in zip(np.linspace(-1, 1, 9)[:-1], np.linspace(-1, 1, 9)[1:]):
        k = lambda u, d, o: P(u * wl(d), d, o + .030 * (1 - u * u)); lid += [poly3([k(a0, 0, .016), k(a1, 0, .016), k(a1, L, .016), k(a0, L, .016)], 'paint@7', out_), poly3([k(a0, 0, 0), k(a1, 0, 0), k(a1, L, 0), k(a0, L, 0)], 'soft', -out_), poly3([k(a0, L, 0), k(a1, L, 0), k(a1, L, .016), k(a0, L, .016)], 'paint@7', (0, -1, .5))]
    for d in (-1, 1): lid += [poly3([P(d * wl(0), 0), P(d * wl(0), 0, .016), P(d * wl(L), L, .016), P(d * wl(L), L)], 'paint@7', out_), *[poly3([P(d * x0, e, .047 - .030 * (x0 / .3) ** 2), P(d * x1, e, .047 - .030 * (x1 / .3) ** 2), P(d * x1, e + .020, .047 - .030 * (x1 / .3) ** 2), P(d * x0, e + .020, .047 - .030 * (x0 / .3) ** 2)], 'gap', out_) for e in (.08, .125, .17, .215, .26) for x0, x1 in ((.045, .115), (.115, .185))]]
    one = total(*lid, tube([(.20, .47, 1.36), P(.20, L - .04, -.012)], .009, 5, 'chrome'), plate((0, .352, 1.512), '湾岸 50', '19-57', kana='ね', yellow=True, w=.30, h=.145), plate((0, .325, -1.525), '湾岸 50', '19-57', n=(0, 0, -1), kana='ね', yellow=True, w=.26, h=.12), driver(.27, .10, y=.262, wheel_z=-.27, wheel_y=.54), pipe(-.36, .235, 1.48, .032, .20), wiper((-.26, .872, -.615), (.06, .925, -.555)), wiper((.10, .872, -.62), (.38, .925, -.52)))
    slow, fast = wheel(R, .160, .145, 'moon', lip=.012, spokes='paint2w', face='rim')
    info = dict(axles=[AF, AR], track=[.572, .580], tyre=R, wide=[1, 1], size=[1.33, 1.330, 2.98], tail=[.462, .560, 1.39], head=[ex, ey, -1.36], exhaust=[[-.36, .235, 1.50]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))

def dress(c):
    """Open the roof, now that everything that stands on it has found its height; put the cat on the bonnet rather than up the windscreen; and move what would have landed on the lid, or in the hole."""
    from extras import deck
    g, info = c['groups'], c['info']; b = g['body'][0]; g['body'] = (b.pick(lambda t: t != 'gap@9')[0], True); z = -.86; y = [deck(b, .07, z + d) for d in (-.12, .12)]; info['cat'][0] = [-.05, round(sum(y) / 2, 3), z, round(math.atan2(y[0] - y[1], .24), 3)]; info['cat'][1] = [-.25, .860, .545, .64, .10]     # nearer the middle than in most, or a parcel won't fit beside it
    def at(k, f): g[k] = (f(g[k][0]), g[k][1])
    mid = lambda s: (s.P.reshape(-1, 3).min(0) + s.P.reshape(-1, 3).max(0)) / 2; lo = lambda s: s.P.reshape(-1, 3).min(0); hi = lambda s: s.P.reshape(-1, 3).max(0)
    at('gt', lambda s: s.scale((.66, 1, 1)).move((0, -.02, 0)))                                                                  # legs on the deck either side of the rack
    at('lighthouse', lambda s: s.move((0, .924 - lo(s)[1], 1.19 - mid(s)[2])))                                                   # on the rack
    at('longtail', lambda s: s.move((0, .918 - lo(s)[1], -.28)))                                                                 # likewise, over the lid
    at('umbrella', lambda s: s.move(-np.array([.235, hi(s)[1], mid(s)[2]])).scale(.62).move((.235, .600, 1.69)))                 # hooked on the edge of the lid, and a child's, to clear the road
    for k in [k for k in g if k.split('.')[0] == 'paper']: at(k, lambda s: s.move(-mid(s)).scale(.84).turn('x', -1.02).move((0, .728 - .17 * math.cos(1.02) + .060, 1.392 + .17 * math.sin(1.02) + .034)))      # pasted to the lid
    return c
