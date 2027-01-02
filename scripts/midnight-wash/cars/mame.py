"""Mame (bean): a tiny two-seater with no roof, from 1989. Pop-up eyes, a mouth like a smile, oval lamps, a hoop behind the seats and the whole sky on top."""
from kit import *
from kit import _tris
from body import *
from parts import *
from box import *

AF, AR, R = -1.10, 1.10, .278

def build():
    W = curve((-1.90, .58), (-1.6, .695), (-1.10, .752), (-.45, .728), (.15, .724), (1.10, .766), (1.5, .735), (1.90, .640))
    plan = Outline(W, lambda x: -1.91 + .20 * (x / .65) ** 2, lambda x: 1.88 - .11 * (x / .65) ** 2, .22, .20, .6)
    mid = curve((-1.94, .485), (-1.72, .560), (-1.10, .690), (-.62, .755), (-.30, .775), (.15, .768), (.60, .782), (1.10, .800), (1.5, .792), (1.90, .740))
    def H(x, z):
        x = abs(x); return mid(z) - .052 * (x / .74) ** 4 + .036 * bump(z, -1.14, .72) * bump(x, .58, .34) + .040 * bump(z, AR, .80) * smooth(.34, .68, x) + .016 * smooth(.30, .20, x) * smooth(-1.72, -1.35, z) * (1 - smooth(-.80, -.55, z))
    side = curve((.14, .085), (.26, .036), (.40, .006), (.52, .0), (.64, .012), (.80, .066))
    fl = lambda z, y: .020 * max(bump(z, AF, .50), bump(z, AR, .54)) * smooth(.16, .36, y) * (1 - smooth(.52, .68, y)) - .022 * bump(z, -.02, .62) * bump(y, .44, .24)
    nose = curve((.14, .11), (.23, .025), (.33, .0), (.42, .012), (.50, .060), (.58, .12)); tail = curve((.15, .17), (.30, .055), (.44, .006), (.55, .0), (.68, .014), (.78, .055))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .140), (3.4, .22))(t), lambda t: curve((0, .07), (1, .08), (2, .095), (2.5, .085), (3, .085), (3.6, .05), (5, .045))(t), fl)
    zs = [-1.58, -1.47, -1.38, -1.29, -1.20, -1.10, -1.00, -.92, -.83, -.74, -.64, -.45, -.2, .1, .4, .58, .68, .78, .87, .96, 1.03, 1.10, 1.18, 1.27, 1.36, 1.45, 1.56, 1.66]
    s = sh.sides(plan.ts(5, 7, zs, 7, 5), [-1, -.1, 0, .12, .25, .38, .5, .62, .75, .88, 1, 1.25, 1.5, 1.75, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .272, .313, inn=.42); extra.append(e)
    door = rpoly([(-.44, .205), (.40, .205), (.52, .36), (.52, 1.2), (-.36, 1.2), (-.50, .66)], .06); s = cut(s, SIDE, [(door, 'paint@1'), (rrect(-1.66, .400, -1.55, .432, .012), 'amber')], where=OUT)
    s = cut(s, SIDE, [(sbox(-5, -1, 5, .205), lambda t: 'trim' if t.startswith('paint') else t)])
    # ── nose: a small oval smile with a lamp at each corner of it
    smile = rpoly([(-1, .195), (.24, .200), (.345, .262), (.335, .315), (.25, .345), (-1, .352)], .035); wink = rpoly([(.435, .345), (.580, .350), (.575, .402), (.450, .392)], .018)
    s = cut(s, FRONT, [(smile, 'm'), (wink, 'w')], where=lambda c, n, t: n[2] < -.2 and c[2] < -1.45); s = push(s, 'm', (0, 0, .08), 'gap'); s = push(s, 'w', (0, 0, .008), 'gap'); s = cut(s, FRONT, [(sbox(.515, 0, 1, 1), 'clear')], where=lambda c, n, t: t == 'w').retag({'m': 'gap', 'w': 'amber'})
    # ── tail: an oval each side
    ox, oy = .468, .612; oval = lambda a, b: affinity.scale(disc(ox, oy, 1, 40), a, b, origin=(ox, oy)); aft = lambda c, n, t: n[2] > .2 and c[2] > 1.5
    well = rpoly([(-1, .425), (.205, .425), (.220, .600), (-1, .600)], .022)
    s = cut(s, FRONT, [(oval(.152, .074), 'lamp'), (well, 'well'), (line([(-1, .405), (1, .405)], .007), 'gap')], where=aft); s = push(s, 'lamp', (0, 0, -.010), 'gap'); s = push(s, 'well', (0, 0, -.026), 'paint')
    s = cut(s, FRONT, [(disc(ox - .066, oy, .036, 20), 'clear'), (disc(ox - .066, oy, .046, 20), 'reddark'), (oval(.144, .066), 'red')], where=lambda c, n, t: t == 'lamp').retag({'lamp': 'reddark', 'well': 'trim'})
    parts = [s, *extra, floor(plan, .17, (AF, AR), .32, inn=.42)]
    parts.append(sweep(plan, [0, .5, 1, 1.3, 1.6, 2, plan.tz(-1.44)], [(-.07, .0), (.006, -.010), (.018, .0), (.004, .020), (-.05, .045)], 'trim', y=.138))
    # ── bonnet, boot, and the hole you sit in
    hole = rpoly([(-1, -.345), (.34, -.335), (.520, -.280), (.560, -.16), (.560, .48), (.50, .58), (-1, .60)], .03)
    top = sh.top([0, .12, .20, .30, .40, .48, .56, .63, .70, .76], [-1.94, -1.8, -1.66, -1.5, -1.38, -1.24, -1.10, -.96, -.82, -.68, -.52, -.38, -.2, .1, .4, .6, .75, .9, 1.02, 1.1, 1.2, 1.35, 1.5, 1.62, 1.75, 1.9], hole=hole)
    lid = rpoly([(.375, -1.655), (.600, -1.625), (.600, -1.385), (.375, -1.385)], .022); bon = rpoly([(-1, -1.70), (.345, -1.67), (.365, -1.355), (.625, -1.32), (.575, -.50), (.40, -.55), (-1, -.60)], .025); boot = rpoly([(-1, .955), (.44, .925), (.53, 1.02), (.50, 1.45), (.47, 2.4), (-1, 2.4)], .03)
    top = cut(top, TOP, [(lid, 'hole'), (bon, 'paint@3'), (boot, 'paint@5')], where=UP); top = push(top, 'hole', (0, -.08, 0), 'gap').retag({'hole': 'gap'}); parts.append(top)
    edge = [k for k in border(top) if hole.exterior.distance(Point(k[0][0], k[0][2])) < 4e-3 and hole.exterior.distance(Point(k[1][0], k[1][2])) < 4e-3]
    parts += [walls(edge, lambda p, n: np.array([0, .19 - p[1], 0]), 'cabin'), flat(affinity.scale(hole.intersection(sbox(0, -9, 9, 9)), 1, -1, origin=(0, 0)), (0, .195, 0), 'cabin', (0, 1, 0), (0, 0, -1))]
    rail = [np.array([p[0], H(p[0], p[1]) + .006, p[1]]) for p in hole.exterior.coords if p[0] > -.001 and p[1] > -.30]; rail = sorted(rail, key=lambda p: -math.atan2(p[2] - .1, p[0])); parts.append(tube(rail, .014, 5, 'trim', False))
    # ── windscreen: one curved pane in a frame, standing on its own
    zb, zt, yt, wb, wt = (lambda x: -.545 + .20 * (x / .58) ** 2), (lambda x: -.165 + .12 * (x / .5) ** 2), (lambda x: 1.118 - .020 * (x / .5) ** 2), .598, .500
    F = lambda u, v: np.array([u * lerp(wb, wt, v), lerp(H(u * wb, zb(u * wb)) - .015, yt(u * wt), v) , lerp(zb(u * wb), zt(u * wt), v) - .020 * 4 * v * (1 - v)])
    g = grid(F, np.linspace(0, 1, 7), [0, .25, .5, .75, 1], 'window', urange=(0, 1), vrange=(0, 1)); m = g.N[..., 2:3].mean(1, keepdims=True) > 0; g = Soup(g.P, np.where(m, -g.N, g.N), g.tag)
    frame = [F(u, 1) for u in (0, .3, .6, .82, .93)] + [F(.985, .975)] + [F(1, v) for v in (.90, .6, .3, 0)]; parts.append(tube(frame, [.019] * 6 + [.021, .022, .023, .024], 6, 'paint@6', False)); parts.append(tube([F(u, .02) for u in np.linspace(0, 1, 6)], .015, 5, 'trim', False))
    parts.append(rbox((0, 1.060, -.185), (.19, .050, .022), .014, 'trim'))
    # ── a hoop with a small screen in it to keep the wind off your neck
    zh, xh, yh = .595, .495, 1.085; hoop = [(xh, .55, zh + .02), (xh, .88, zh), (xh - .010, 1.000, zh), (xh - .045, 1.058, zh), (xh - .11, yh, zh), (0, yh + .006, zh)]; parts.append(tube(hoop, .024, 9, 'chrome', False))
    parts.append(tube([(xh - .02, .80, zh + .03), (xh - .035, .775, zh + .30)], .016, 6, 'chrome', False))
    shade = rpoly([(-1, .812), (xh - .026, .812), (xh - .030, .985), (xh - .062, 1.030), (xh - .115, yh - .022), (-1, yh - .018)], .004); pane = Soup([[np.array([max(0, q[0]), q[1], zh]) for q in t] for t in _tris(shade.intersection(sbox(0, 0, 9, 9)))], None, 'window'); pane.N = np.tile([0, 0, 1.0], (len(pane), 3, 1)); g = g + pane
    parts.append(rbox((0, .800, zh), (2 * xh - .04, .018, .020), .004, 'trim'))
    # ── what's behind the seats: a shelf, and the hood folded away under its cover
    parts.append(rbox((0, .705, .50), (1.08, .03, .26), .008, 'cabin'))
    cover = Outline(lambda z: .565, lambda x: .600 + .02 * (x / .56) ** 2, lambda x: .885 - .05 * (x / .56) ** 2, .08, .11); c = field(lambda x, z: H(x, .74) - .004 + .050 * (1 - (abs(x) / .58) ** 4) * (1 - ((z - .745) / .160) ** 4), np.linspace(0, .58, 7), np.linspace(.59, .90, 6), 'soft'); parts.append(cut(c, TOP, [], keep=cover.polygon()))
    # ── dash, and the hump between the seats
    parts += [rbox((0, .690, -.36), (1.10, .13, .20), .045, 'cabin'), rbox((.27, .745, -.30), (.34, .07, .12), .03, 'trim'), rbox((0, .34, .10), (.17, .22, .90), .04, 'cabin'), lathe([(0, .018), (.05, .012), (.07, .022), (.10, .020), (.11, 0)], 8, 'trim', 'y').move((0, .45, -.06))]
    X = surface_x(s); parts += [mirror((.630, .765, -.37), (.145, .090, .085), 'paint@7', arm=.03), handle(.30, .655, X(.30, .655), 'chrome', .09), seat(.275, .15, y=.165, bucket=True, h=.64, tag='wood')]
    sym = total(*parts)
    one = total(plate((0, .512, 1.868), '湾岸 50', '89-09', kana='ま', w=.31, h=.155), plate((0, .405, -1.935), '湾岸 50', '89-09', n=(0, .2, -1), kana='ま', w=.27, h=.13), driver(.275, .15, y=.165, wheel_y=.47), pipe(.34, .225, 1.90, .044, .26),
                wiper((-.28, .775, -.52), (.14, .845, -.46)), wiper((.16, .775, -.53), (.48, .845, -.36)), tube([(-.57, .80, 1.05), (-.58, .84, 1.06), (-.62, 1.24, 1.26)], .003, 4, 'chrome', False))
    lids = popup(H, lid, (.375, .600), (-1.655, -1.385), raise_=.42)
    slow, fast = wheel(R, .182, .172, 'eight', lip=.020, spokes='rim', face='rim')
    # all four corners of a cage, for whoever wants one
    T = lambda q, r=.020: tube(q, r, 7, 'cage', False); cage = total(T([(-.43, .40, .47), (-.43, .95, .47), (-.37, 1.105, .47), (-.30, 1.135, .47), (.30, 1.135, .47), (.37, 1.105, .47), (.43, .95, .47), (.43, .40, .47)]), T([(-.37, 1.10, .475), (.43, .50, .475)], .017), *[T([(d * .37, 1.10, .47), (d * .47, .80, .88)], .017) for d in (-1, 1)])
    info = dict(axles=[AF, AR], track=[.654, .664], tyre=R, wide=[1, 1.10], pop=[round(H(.49, -1.385), 3), -1.385, .42], size=[1.55, 1.13, 3.79], tail=[ox, oy, 1.84], head=[.488, .66, -1.56], exhaust=[[.34, .225, 1.92]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), lids=(lids, True), wheel=(slow, False), fast=(fast, False), cage=(cage, False)))
