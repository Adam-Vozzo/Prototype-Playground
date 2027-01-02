"""Momo (peach): a roadster from about 2000 that somebody spent a whole summer's wages on. All bonnet, two seats against the back axle, a hoop behind each, lamps like cut glass, wide arches, and a wing fit for an aeroplane."""
from kit import *
from kit import _tris
from body import *
from parts import *
from box import *

AF, AR, R = -1.285, 1.165, .318
STANCE, TAIL, OWN, OPEN = (0.68, 0.49), (0.588, 1.14), ('gt', 'cage'), True

def build():
    W = curve((-2.06, .66), (-1.82, .790), (-1.285, .842), (-.4, .806), (.30, .806), (1.165, .858), (1.70, .838), (2.06, .770))
    plan = Outline(W, lambda x: -2.09 + .22 * (abs(x) / .75) ** 2.0, lambda x: 2.06 - .10 * (abs(x) / .75) ** 2.1, .18, .16, .6)
    mid = curve((-2.11, .560), (-1.88, .640), (-1.285, .758), (-.75, .826), (-.35, .852), (.4, .862), (1.165, .886), (1.7, .900), (2.08, .892))
    def H(x, z):     # a bonnet as long as the evening, with a keel down the middle
        x = abs(x); return mid(z) - .046 * (x / .82) ** 3.6 + .034 * bump(z, AF + .02, .74) * bump(x, .66, .34) + .026 * bump(z, AR, .82) * smooth(.40, .72, x) + .014 * smooth(.34, .24, x) * smooth(-1.95, -1.5, z) * (1 - smooth(-.70, -.45, z))
    side = curve((.14, .075), (.27, .028), (.42, .005), (.55, .0), (.66, .010), (.74, .020), (.92, .070))
    edge = curve((-1.0, .585), (0, .630), (1.0, .680), (2.1, .735)); round_ = blister(.316, .352, (AF, AR), .052, (.05, .27))
    fl = lambda z, y: round_(z, y) + .012 * smooth(edge(z) - .10, edge(z) - .012, y) * (1 - smooth(edge(z) + .004, edge(z) + .035, y)) * smooth(-.95, -.6, z)
    nose = curve((.12, .05), (.20, .006), (.32, .0), (.44, .010), (.55, .048), (.70, .13)); tail = curve((.15, .14), (.28, .035), (.42, .0), (.570, .006), (.602, .030), (.70, .042), (.82, .057), (.92, .070))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .145), (3.4, .235))(t), lambda t: curve((0, .05), (1, .06), (2, .065), (2.5, .060), (3, .060), (3.6, .034), (5, .026))(t), fl)
    zs = [-1.88, -1.82, -1.75, -1.67, -1.59, -1.51, -1.43, -1.36, -1.285, -1.21, -1.14, -1.06, -.98, -.90, -.82, -.74, -.66, -.5, -.2, .2, .5, .58, .66, .73, .80, .87, .94, 1.02, 1.09, 1.165, 1.24, 1.31, 1.39, 1.46, 1.53, 1.60, 1.68, 1.76, 1.84]
    s = sh.sides(plan.ts(6, 6, zs, 6, 5), [-1, -.1, 0, .1, .22, .34, .46, .57, .66, .74, .82, .91, 1, 1.3, 1.65, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .312, .350, inn=.46); extra.append(e)
    s = cut(s, SIDE, [(ring(z, .312, .30, .366), 'paint@4') for z in (AF, AR)], where=OUT)
    door = rpoly([(-.28, .205), (.52, .205), (.64, .36), (.66, 1.2), (-.20, 1.2), (-.32, .74)], .05); gill = rpoly([(-.815, .500), (-.555, .470), (-.520, .560), (-.780, .600)], .015); s = cut(s, SIDE, [(door, 'paint@1'), (gill, 'g')], where=OUT); s = push(s, 'g', (-.030, 0, 0), 'gap').retag({'g': 'gap'})
    s = cut(s, SIDE, [(rrect(-1.80, .395, -1.68, .428, .010), 'amber'), (disc(1.55, .760, .050, 18), 'paint@6')], where=OUT); s = cut(s, SIDE, [(sbox(-5, -1, 5, .20), lambda t: 'trim' if t.startswith('paint') else t)])
    # ── nose: two splinters of glass, and a kit bumper that is mostly mouth
    ahead = lambda c, n, t: n[2] < -.08 and c[2] < -1.45
    eye = rpoly([(.395, .505), (.600, .508), (.800, .580), (.850, .720), (.680, .645), (.440, .565)], .006); mouth = rpoly([(-1, .165), (.400, .165), (.520, .250), (.400, .420), (-1, .420)], .02); duct = rpoly([(.600, .205), (.735, .235), (.745, .400), (.640, .350)], .015)
    s = cut(s, FRONT, [(eye, 'eye'), (mouth, 'm'), (duct, 'd')], where=ahead); s = push(s, 'eye', (0, 0, .022), 'gap'); s = push(s, 'm', (0, 0, .10), 'gap'); s = push(s, 'd', (0, 0, .05), 'gap')
    s = cut(s, FRONT, [(disc(.508, .538, .027, 18), 'head'), (disc(.600, .556, .033, 20), 'head'), (disc(.508, .538, .035, 18), 'gap'), (disc(.600, .556, .042, 20), 'gap'), (disc(.706, .600, .026, 14), 'amber')], where=lambda c, n, t: t == 'eye')
    s = cut(s, FRONT, [(sbox(-1, .285, .6, .295), 'steel')], where=lambda c, n, t: t == 'm').retag({'eye': 'chrome', 'm': 'gap', 'd': 'gap'})
    # ── tail: clear glass cut to a point, two red rounds burning in it
    back = lambda c, n, t: n[1] < .8 and c[2] > 1.55 and t.startswith('paint'); y0, y1 = .672, .828; lens = lambda c, n, t: t == 'p'
    lamp = rpoly([(.315, .790), (.420, y0), (1.2, y0), (1.2, y1), (.330, y1)], .008); well = rpoly([(-1, .395), (.215, .395), (.240, .570), (-1, .570)], .015)
    s = wrap(s, [(lamp, 'p')], [(rpoly([(1.745, y0), (9, y0), (9, y1), (1.725, y1)], .008), 'p')], back); s = cut(s, FRONT, [(well, 'well')], where=BEHIND); s = cut(s, FRONT, [(rpoly([(-1, .622), (.360, .622), (.285, .795), (.305, .846), (.56, .852), (.58, 1.2), (-1, 1.2)], .015), 'paint@5')], where=lambda c, n, t: c[2] > 1.6 and n[2] > .02 and t == 'paint')
    s = wrap(s, [(sbox(-1, .588, 1.2, .5955), 'gap')], [(sbox(1.54, .588, 9, .5955), 'gap')], back); s = tray(s, ['p'], .020, 'gap'); s = push(s, 'well', (0, 0, -.03), 'paint').retag({'well': 'trim'})
    rounds = [(.655, .750, .066), (.500, .752, .055)]; s = cut(s, FRONT, [q for x, y, r in rounds for q in ((disc(x, y, r * .40, 16), 'clear'), (disc(x, y, r * .54, 18), 'reddark'), (disc(x, y, r, 26), 'red'), (disc(x, y, r + .010, 26), 'gap'))], where=lambda c, n, t: t == 'p' and n[2] > .35); s = cut(s, SIDE, [(rpoly([(1.760, y0 + .018), (9, y0 + .018), (9, y1 - .018), (1.745, y1 - .018)], .004), 'amber')], where=lambda c, n, t: t == 'p' and n[2] <= .45).retag({'p': 'clear'})
    s = cut(s, FRONT, [(rpoly([(-1, -1), (.64, -1), (.56, .310), (.30, .350), (-1, .350)], .015), 'trim')], where=lambda c, n, t: t.startswith('paint') and n[2] > .2 and c[2] > 1.6)
    parts = [s, *extra, floor(plan, .18, (AF, AR), .365, inn=.46)]
    parts.append(sweep(plan, [0, .4, .8, 1, 1.25, 1.5, 1.75, 2, plan.tz(-1.73)], [(-.09, .0), (.014, -.014), (.038, -.004), (.014, .022), (-.05, .05)], 'trim', y=.122))
    parts.append(sweep(plan, [plan.tz(z) for z in np.linspace(-.87, .74, 7)], [(-.08, -.02), (.022, -.024), (.036, .014), (-.03, .095)], 'paint@8', y=.135))
    for k, y in enumerate((.300, .385)): parts.append(sweep(plan, [1.35, 1.6, 1.85, 2, plan.tz(-1.72)], [(-.03, .0), (.050 - .012 * k, .006), (.050 - .012 * k, .014), (-.03, .012)], 'trim', y=lambda t, y=y: y + .05 * smooth(1.3, 2.1, t)))     # two little planes at each corner
    # ── bonnet, boot, and the hole you sit in
    hole = rpoly([(-1, -.100), (.36, -.090), (.560, -.035), (.605, .09), (.605, .70), (.545, .785), (-1, .805)], .03)
    top = sh.top([0, .14, .26, .36, .46, .55, .62, .70, .78, .84], [-2.1, -2.0, -1.86, -1.7, -1.55, -1.42, -1.285, -1.14, -1.0, -.84, -.66, -.45, -.28, -.12, .05, .4, .7, .82, .95, 1.08, 1.2, 1.35, 1.5, 1.7, 1.9, 2.08], hole=hole)
    bon = rpoly([(-1, -1.94), (.40, -1.90), (.55, -1.70), (.64, -1.40), (.64, -.42), (.50, -.38), (-1, -.46)], .025); boot = rpoly([(-1, 1.12), (.50, 1.09), (.585, 1.20), (.56, 1.60), (.56, 9), (-1, 9)], .025); vent = rpoly([(.24, -1.10), (.46, -1.02), (.44, -.82), (.26, -.88)], .012)
    top = cut(top, TOP, [(vent, 'gap'), (bon, 'paint@3'), (boot, 'paint@5')], where=UP); parts.append(shut(top, (door, 'paint@1')))
    parts += [liner(hole, H), flat(affinity.scale(hole.intersection(sbox(0, -9, 9, 9)), 1, -1, origin=(0, 0)), (0, .205, 0), 'cabin', (0, 1, 0), (0, 0, -1))]
    rail = [np.array([p[0], H(p[0], p[1]) + .006, p[1]]) for p in hole.exterior.coords if p[0] > -.001 and p[1] > -.05]; rail = sorted(rail, key=lambda p: -math.atan2(p[2] - .35, p[0])); parts.append(tube(rail, .014, 5, 'trim', False))
    # ── windscreen: one raked pane in a black frame
    zb, zt, yt, wb, wt = (lambda x: -.325 + .22 * (x / .62) ** 2), (lambda x: .105 + .12 * (x / .52) ** 2), (lambda x: 1.190 - .022 * (x / .52) ** 2), .640, .525
    F = lambda u, v: np.array([u * lerp(wb, wt, v), lerp(H(u * wb, zb(u * wb)) - .015, yt(u * wt), v), lerp(zb(u * wb), zt(u * wt), v) - .020 * 4 * v * (1 - v)])
    g = grid(F, np.linspace(0, 1, 7), [0, .25, .5, .75, 1], 'window', urange=(0, 1), vrange=(0, 1)); m = g.N[..., 2:3].mean(1, keepdims=True) > 0; g = Soup(g.P, np.where(m, -g.N, g.N), g.tag)
    frame = [F(u, 1) for u in (0, .3, .6, .82, .93)] + [F(.985, .975)] + [F(1, v) for v in (.90, .6, .3, 0)]; parts.append(tube(frame, [.019] * 6 + [.021, .022, .023, .024], 6, 'trim', False)); parts.append(tube([F(u, .02) for u in np.linspace(0, 1, 6)], .015, 5, 'trim', False)); parts.append(rbox((0, 1.130, .085), (.19, .050, .022), .014, 'trim'))
    # ── a hoop behind each seat, and a little screen between you and the wind
    zh, xh = .865, .335; hoop = [(xh - .150, .84, zh + .02), (xh - .150, 1.010, zh), (xh - .140, 1.070, zh), (xh - .110, 1.118, zh), (xh - .060, 1.140, zh), (xh + .060, 1.140, zh), (xh + .110, 1.118, zh), (xh + .140, 1.070, zh), (xh + .150, 1.010, zh), (xh + .150, .84, zh + .02)]; parts.append(tube(hoop, .025, 9, 'chrome', False))
    zp = .805; shade = rpoly([(-1, .918), (.518, .918), (.505, 1.055), (.465, 1.092), (-1, 1.098)], .010); pane = Soup([[np.array([max(0, q[0]), q[1], zp]) for q in t] for t in _tris(shade.intersection(sbox(0, 0, 9, 9)))], None, 'window'); pane.N = np.tile([0, 0, 1.0], (len(pane), 3, 1)); g = g + pane
    parts.append(tube([(0, 1.098, zp), (.465, 1.092, zp), (.497, 1.074, zp), (.505, 1.050, zp), (.520, .870, zp)], .010, 5, 'trim', False)); parts.append(rbox((0, .908, zp), (1.02, .024, .018), .004, 'trim'))     # its foot is above the seats, so there's room behind them for somebody small
    # the hood folded away under its cover, hoops coming through it
    parts.append(rbox((0, .770, .72), (1.10, .03, .18), .008, 'cabin'))
    cover = Outline(lambda z: .600, lambda x: .815 + .02 * (x / .56) ** 2, lambda x: 1.065 - .05 * (x / .56) ** 2, .07, .10); c = field(lambda x, z: H(x, .94) - .004 + .040 * (1 - (abs(x) / .62) ** 4) * (1 - ((z - .94) / .140) ** 4), np.linspace(0, .62, 7), np.linspace(.80, 1.08, 6), 'soft'); parts.append(cut(c, TOP, [], keep=cover.polygon()))
    # ── dash, and the tunnel
    parts += [rbox((0, .765, -.10), (1.18, .14, .22), .045, 'cabin'), rbox((.335, .825, -.05), (.36, .07, .12), .03, 'trim'), rbox((0, .36, .36), (.19, .24, .90), .04, 'cabin'), lathe([(0, .018), (.05, .012), (.07, .022), (.10, .020), (.11, 0)], 8, 'chrome', 'y').move((0, .48, .17))]
    # ── the wing: a long blade with its tips turned down, far too much of it, and just low enough to see over who's in front of it
    zW, yW = 2.01, 1.145; foil = [(-.205, .0), (-.12, .034), (.0, .048), (.065, .042), (.065, .022), (-.02, .002), (-.205, -.010)]; bl = Outline(lambda z: .760, lambda x: zW - 9, lambda x: zW + .012 * (x / .76) ** 2, .02, .02); drop = lambda t: yW - .050 * (1 - smooth(4.15, 4.62, t))
    parts.append(sweep(bl, [4.01, 4.1, 4.2, 4.3, 4.4, 4.5, 4.62, 5], foil, 'soft', y=drop)); parts.append(rbox((.762, yW - .035, zW - .055), (.016, .150, .290), .005, 'paint@6')); parts.append(flat(rrect(-.13, -.007, .13, .007, .003), (0, yW + .028, zW + .067), 'high'))
    leg = rpoly([(1.73, .885), (1.93, .885), (1.960, 1.02), (2.030, 1.160), (1.870, 1.158), (1.820, 1.02)], .015)
    for x, n in ((.428, 1), (.404, -1)): parts.append(Soup([[np.array([x, q[1], q[0]]) for q in t] for t in _tris(leg)], [[np.array([n, 0, 0.])] * 3] * len(_tris(leg)), 'trim'))
    rim_ = list(leg.exterior.coords); parts.append(walls([(np.array([.428, a[1], a[0]]), np.array([.428, b[1], b[0]]), 0, 0) for a, b in zip(rim_[:-1], rim_[1:])], (-.024, 0, 0), 'trim'))
    X = surface_x(s); parts += [mirror((.715, .860, -.17), (.155, .095, .085), 'paint@7', arm=.03), handle(.47, .735, X(.47, .735), 'paint@7', .12), seat(.335, .385, y=.205, bucket=True, h=.64)]
    sym = total(*parts)
    one = total(plate((0, .482, 2.050), '湾岸 33', '20-00', kana='も'), plate((0, .300, -2.100), '湾岸 33', '20-00', n=(0, 0, -1), kana='も', w=.30, h=.13), driver(.335, .385, y=.215, wheel_y=.47), *[pipe(d * .44, .235, 2.04, .062, .32, tilt=.05) for d in (-1, 1)],
                wiper((-.30, .870, -.30), (.16, .940, -.20)), wiper((.18, .868, -.30), (.54, .940, -.10)))
    slow, fast = wheel(R, .226, .215, 'six', lip=.034, spokes='rim', face='rim')
    T = lambda q, r=.020: tube(q, r, 7, 'cage', False); zc = .665; cage = total(T([(-.50, .40, zc), (-.50, 1.00, zc), (-.44, 1.175, zc), (-.36, 1.210, zc), (.36, 1.210, zc), (.44, 1.175, zc), (.50, 1.00, zc), (.50, .40, zc)]), T([(-.44, 1.17, zc + .005), (.50, .55, zc + .005)], .017), *[T([(d * .45, 1.165, zc), (d * .545, .88, 1.12)], .017) for d in (-1, 1)])
    info = dict(axles=[AF, AR], track=[.768, .785], tyre=R, wide=[1, 1.10], size=[1.80, 1.215, 4.15], tail=[.63, .752, 1.99], head=[.555, .548, -1.93], exhaust=[[-.44, .245, 2.06], [.44, .245, 2.06]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False), cage=(cage, False)))
