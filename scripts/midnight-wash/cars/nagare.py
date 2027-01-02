"""Nagare (flow): a rotary coupé lost inside one smooth, enormous body. Hips like a wave about to break, a mouth in front of each back wheel, and a tail that curls up by itself over one thin red smile."""
from kit import *
from body import *
from parts import *

AF, AR, R = -1.225, 1.225, .322
STANCE, TAIL = (0.72, 0.50), (0.600, 1.36)

def build():
    W = curve((-2.12, .66), (-1.80, .845), (-1.225, .915), (-.55, .855), (.05, .850), (.50, .895), (1.225, .972), (1.75, .945), (2.16, .855))
    plan = Outline(W, lambda x: -2.15 + .25 * (abs(x) / .75) ** 2.2, lambda x: 2.17 - .13 * (abs(x) / .8) ** 2.2, .22, .18, .62)
    mid = curve((-2.15, .535), (-1.88, .600), (-1.25, .684), (-.75, .752), (-.45, .782), (.3, .808), (1.1, .850), (1.55, .872), (2.17, .895))
    def H(x, z):     # wings like pillows, hips higher than the doors, and the whole tail drawn up into one edge
        x = abs(x); return mid(z) - .060 * (x / .9) ** 4 + .100 * bump(z, -1.22, .82) * bump(x, .70, .38) + .105 * bump(z, 1.22, 1.10) * smooth(.42, .80, x) + .140 * smooth(1.50, 2.14, z) ** 1.3 * (1 - .42 * smooth(.45, .90, x))
    side = curve((.13, .085), (.26, .030), (.42, .006), (.56, 0), (.70, .014), (.90, .075))
    fl = lambda z, y: .030 * max(bump(z, AF, .60), bump(z, AR, .70)) * smooth(.18, .42, y) - .040 * bump(z, -.30, .72) * bump(y, .42, .27)
    nose = curve((.12, .10), (.20, .03), (.32, .0), (.44, .012), (.56, .075), (.66, .14)); tail = curve((.15, .20), (.30, .06), (.44, .004), (.56, .0), (.61, .022), (.66, .034), (.82, .085), (.94, .060), (1.03, .005))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .135), (3.4, .24))(t), lambda t: curve((0, .07), (1, .085), (2, .11), (2.5, .11), (3, .085), (3.6, .026), (5, .016))(t), fl)
    zs = [-1.80, -1.70, -1.59, -1.49, -1.40, -1.31, -1.225, -1.14, -1.05, -.95, -.8, -.6, -.4, -.2, .1, .34, .46, .56, .66, .78, .87, .96, 1.05, 1.13, 1.225, 1.31, 1.40, 1.49, 1.60, 1.74, 1.88]
    s = sh.sides(plan.ts(6, 7, zs, 7, 6), [-1, -.1, 0, .1, .22, .36, .5, .62, .74, .87, 1, 1.25, 1.5, 1.75, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .318, .354, inn=.52); extra.append(e)
    door = rpoly([(-.54, .19), (.30, .19), (.40, .40), (.42, 1.2), (-.44, 1.2), (-.62, .7)], .06); s = cut(s, SIDE, [(door, 'paint@1')], where=OUT)
    # the mouth in front of each back wheel: tall, leaning back with the hip, and a slot low behind the front one
    gill = rpoly([(.455, .345), (.655, .300), (.690, .46), (.640, .690), (.520, .742), (.500, .56)], .035); slash = rpoly([(-.80, .30), (-.70, .27), (-.60, .52), (-.66, .60), (-.74, .56)], .02)
    s = cut(s, SIDE, [(gill, 'g'), (slash, 'g')], where=OUT); s = push(s, 'g', (-.055, 0, 0), 'gap').retag({'g': 'gap'})
    s = cut(s, SIDE, [(disc(1.50, .80, .050, 18), 'paint@6')], where=OUT); s = cut(s, SIDE, [(sbox(-5, -1, 5, .20), lambda t: 'trim' if t.startswith('paint') else t)])
    # ── nose: long fixed lamps laid back along the wings, one wide mouth with the corners turned up, a duct each side
    ahead = lambda c, n, t: n[2] < -.08 and c[2] < -1.55
    eye = rpoly([(.455, .500), (.66, .520), (.800, .575), (.835, .690), (.76, .690), (.60, .615), (.450, .545)], .018); mouth = rpoly([(-1, .170), (.42, .170), (.52, .245), (.500, .370), (.40, .400), (-1, .400)], .035); duct = rpoly([(.600, .200), (.750, .225), (.775, .330), (.700, .420), (.610, .375)], .025)
    s = cut(s, FRONT, [(eye, 'eye'), (mouth, 'm'), (duct, 'm')], where=ahead); s = push(s, 'eye', (0, 0, .020), 'gap'); s = push(s, 'm', (0, 0, .09), 'gap')
    s = cut(s, FRONT, [(disc(.555, .548, .030, 18), 'head'), (disc(.655, .577, .036, 20), 'head'), (disc(.555, .548, .039, 18), 'gap'), (disc(.655, .577, .046, 20), 'gap'), (rpoly([(.735, .590), (.80, .605), (.822, .672), (.765, .665)], .006), 'amber')], where=lambda c, n, t: t == 'eye')
    s = cut(s, FRONT, [(sbox(-1, .278, .6, .288), 'steel')], where=lambda c, n, t: t == 'm').retag({'eye': 'chrome', 'm': 'gap'})
    # ── tail: one dark pool from corner to corner under the curl, and in it a thin red line that thickens as it runs out
    back = lambda c, n, t: n[1] < .8 and c[2] > 1.75 and t.startswith('paint'); y0, y1 = .665, .835
    pool = rpoly([(-1, .655), (.62, .655), (1.1, y0), (1.1, y1), (.62, .850), (-1, .850)], .012); low = rpoly([(-1, .375), (.215, .375), (.250, .585), (-1, .585)], .02)
    s = wrap(s, [(pool, 'p')], [(rpoly([(1.925, y0), (9, y0), (9, y1), (1.975, y1)], .006), 'p')], back, turn=.5); s = cut(s, FRONT, [(low, 'well')], where=BEHIND)
    s = wrap(s, [(sbox(-1, .600, 1.1, .6075), 'gap')], [(sbox(1.60, .600, 9, .6075), 'gap')], back, turn=.5); s = tray(s, ['p'], .014, 'gap'); s = push(s, 'well', (0, 0, -.03), 'paint').retag({'well': 'trim'})
    ym, yh = .700, .812; smile = rpoly([(-1, .684), (.58, .684), (.76, .700), (.86, .722), (1.1, .722), (1.1, yh), (.80, yh), (.72, .775), (.60, .720), (.50, .706), (-1, .706)], .003); lens = lambda c, n, t: t == 'p'
    s = wrap(s, [(smile, 'red'), (rpoly([(.44, .738), (.575, .738), (.655, .790), (.44, .790)], .006), 'amber'), (rpoly([(.285, .738), (.42, .738), (.42, .790), (.285, .790)], .006), 'clear')], [(rpoly([(1.945, .722), (9, .722), (9, yh), (1.985, yh)], .004), 'red')], lens, turn=.5).retag({'p': 'reddark'})
    s = cut(s, FRONT, [(rpoly([(-1, -1), (.66, -1), (.58, .315), (.30, .345), (-1, .345)], .02), 'trim')], where=lambda c, n, t: t.startswith('paint') and n[2] > .2 and c[2] > 1.75)
    parts = [s, *extra, floor(plan, .18, (AF, AR), .36, inn=.52)]
    parts.append(sweep(plan, [0, .4, .8, 1, 1.25, 1.5, 1.75, 2, plan.tz(-1.66)], [(-.09, .0), (.012, -.016), (.034, -.006), (.012, .020), (-.05, .05)], 'trim', y=.125))
    parts.append(sweep(plan, [plan.tz(z) for z in np.linspace(-.82, .80, 7)], [(-.10, -.02), (-.012, -.024), (.006, .016), (-.06, .085)], 'paint@8', y=.135))
    # ── bonnet, deck
    base = Outline(curve((-.4, .60), (0, .665), (.6, .672), (1.1, .61), (1.5, .48)), lambda x: -.62 + .30 * (x / .66) ** 2, lambda x: 1.52 - .16 * (x / .5) ** 2, .08, .16)
    top = sh.top([0, .15, .3, .4, .48, .56, .64, .72, .8, .88, .95], [-2.15, -2.03, -1.9, -1.73, -1.55, -1.4, -1.225, -1.05, -.9, -.7, -.5, -.2, .3, .7, .95, 1.15, 1.35, 1.5, 1.62, 1.74, 1.86, 1.97, 2.06, 2.17], hole=base.polygon(.012).union(sbox(-1, -.6, .25, 1.35)))
    bon = rpoly([(-1, -1.84), (.40, -1.80), (.56, -1.55), (.66, -1.20), (.62, -.32), (-1, -.60)], .03); vent = rpoly([(.20, -1.30), (.46, -1.22), (.44, -1.02), (.22, -1.08)], .02)
    top = cut(top, TOP, [(vent, 'gap'), (bon, 'paint@3'), (rpoly([(-1, 1.50), (.44, 1.40), (.60, 1.58), (.66, 1.90), (.66, 9), (-1, 9)], .03), 'paint@5')], where=UP); parts.append(shut(top, (door, 'paint@1')))
    # when the boot won't shut, the curl goes up with it, or you'd never see it from behind
    lid = top.only('paint@5'); rise = lambda p: np.array([0, .012 + .105 * (p[2] - 1.42) / .74 - .05 * p[0], 0]); up = Soup(lid.P + np.array([[rise(p) for p in t] for t in lid.P]), lid.N, lid.tag); ajar = total(up, walls(border(up), lambda p, n: np.array([0, -.022, 0]), 'paint@10'), walls([(a - [0, .022, 0], b - [0, .022, 0], n, m) for a, b, n, m in border(up)], lambda p, n: np.array([0, -rise(p)[1], -.012]), 'soot')); ajar = total(ajar, ajar.mirror())
    for x in (.18, -.02):
        q = [np.array(v) for v in ((x, 1.140, 2.06), (x + .004, 1.165, 2.172), (x + .012, 1.03, 2.190), (x + .03, .63, 2.192))]; w = np.array([.032, 0, 0]); ajar = total(ajar, *[poly3([a - w, a + w, b + w, b - w], 'tape', (0, .3, 1)) for a, b in zip(q[:-1], q[1:])])
    # ── canopy: a drop of dark glass, tiny between those shoulders
    roof = Outline(curve((0, .42), (.3, .455), (.65, .42)), lambda x: -.03 + .13 * (x / .45) ** 2, lambda x: .66 - .08 * (x / .45) ** 2, .07, .12)
    Rf = lambda x, z: curve((-.05, 1.150), (.12, 1.188), (.32, 1.204), (.5, 1.192), (.7, 1.152))(z) - .050 * (abs(x) / .46) ** 2.4 + .006 * bump(abs(x), .22, .22)
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .02, Rf, lambda t: .035 if 2 < t < 3 else .04, lambda t: .045)
    wd = rpoly([(-.30, .850), (.08, 1.082), (.16, 1.112), (.42, 1.116), (.50, .872)], .03); wq = rpoly([(.575, .890), (.505, 1.104), (.62, 1.078), (.84, .978), (.86, .915)], .03)
    screen = rpoly([(-1, .805), (.54, .835), (.375, 1.114), (-1, 1.142)], .03); hatch = rpoly([(-1, .955), (.40, .950), (.375, 1.084), (-1, 1.130)], .03)
    p, g = greenhouse(cab, [-.05, .08, .2, .34, .48, .58, .7], [wd, wq], screen, hatch, xs=(0, .12, .24, .34, .42, .5), vs=(0, .12, .26, .4, .55, .7, .85, 1, 1.33, 1.66, 2)); parts += p
    parts.append(flat(rrect(-.13, -.006, .13, .006, .003), (0, 1.100, .955), 'high', (0, .5, .85)))
    X = surface_x(s); parts += [mirror((.745, .830, -.31), (.17, .095, .1), 'paint@7', arm=.03), handle(.24, .730, X(.24, .730), 'trim', .11),
              seat(.34, .40, y=.16, bucket=True, h=.62), rbox((0, .68, -.22), (1.2, .15, .34), .05, 'cabin'), rbox((0, .78, 1.12), (.95, .02, .6), .008, 'cabin'), rbox((0, 1.107, .04), (.19, .05, .02), .015, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .480, 2.158), '湾岸 33', '20-06', kana='な'), plate((0, .345, -2.155), '湾岸 33', '20-06', n=(0, 0, -1), kana='な', w=.30, h=.13), driver(.34, .40, y=.13, wheel_y=.40), *[pipe(d * .36, .235, 2.13, .062, .3) for d in (-1, 1)],
                wiper((-.38, .800, -.50), (.12, .885, -.40)), wiper((.14, .795, -.55), (.52, .895, -.20)))
    slow, fast = wheel(R, .234, .235, 'six', lip=.040, spokes='rim2', face='rim')
    info = dict(axles=[AF, AR], track=[.800, .845], tyre=R, wide=[1.05, 1.14], size=[1.98, 1.21, 4.32], tail=[.76, .755, 2.07], head=[.605, .562, -1.98], exhaust=[[-.36, .235, 2.15], [.36, .235, 2.15]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False), ajar=(ajar, False)))
