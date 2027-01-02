"""Kuma (bear): a pickup from 1985 standing on its toes. A round-shouldered cab, tall tyres, a roll bar with four yellow lamps, and a toolbox in the bed where the cat rides."""
from kit import *
from body import *
from parts import *
from box import *

AF, AR, R = -1.36, 1.30, .400
STANCE, TAIL, OWN = (.95, .640), (.655, None), ('cage',)

def build():
    W = curve((-2.10, .770), (-1.8, .815), (-1.36, .832), (-.7, .836), (.47, .838), (1.3, .836), (2.16, .822))
    plan = Outline(W, lambda x: -2.10 + .060 * (x / .75) ** 2, lambda x: 2.15 - .010 * (x / .75) ** 2, .12, .05, .65)
    mid = curve((-2.12, 1.020), (-1.9, 1.052), (-1.36, 1.084), (-.72, 1.120), (0, 1.126), (2.16, 1.126))
    def H(x, z):
        x = abs(x); return mid(z) - .022 * (x / .82) ** 4 * (1 - smooth(.3, .45, z)) + .016 * smooth(.44, .36, x) * (1 - smooth(-.95, -.75, z))
    side = curve((.44, .050), (.56, .014), (.70, .002), (.84, .0), (.96, .006), (1.06, .030), (1.13, .046))
    nose = curve((.44, .03), (.60, .0), (.90, .0), (.98, .012), (1.04, .040)); tail = curve((.44, .0), (1.13, .0))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.9, .470), (3.3, .600))(t), lambda t: curve((0, .05), (2, .055), (2.5, .035), (3, .014), (5, .010))(t))
    zs = [-1.90, -1.80, -1.70, -1.59, -1.48, -1.36, -1.24, -1.13, -1.02, -.90, -.78, -.1, .46, .50, .78, .96, 1.07, 1.18, 1.30, 1.42, 1.53, 1.64, 1.76, 1.88, 2.0]
    s = sh.sides(plan.ts(5, 5, zs, 3, 4), [-1, 0, .1, .22, .35, .48, .60, .72, .84, .92, 1, 1.35, 1.7, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .440, .495, tag='trim'); extra.append(cut(e, SIDE, [(sbox(-9, -1, 9, .47), None)]))     # open underneath: that's the point of standing so high
    X = surface_x(s); fl = [ring(z, .44, .495, .560, .06, math.pi - .06) for z in (AF, AR)]
    s = cut(s, SIDE, [(f, 'fl') for f in fl], where=OUT); s = push(s, 'fl', (.055, 0, 0), 'trim').retag({'fl': 'trim'})
    door = rpoly([(-.60, .530), (.34, .530), (.385, .60), (.385, 1.6), (-.60, 1.6)], .03); gap = sbox(.470, 0, .492, 2)
    s = cut(s, SIDE, [(gap, 'gap'), (door, 'paint@1')], where=OUT); s = cut(s, SIDE, [(sbox(-9, .775, 9, .790), 'soft'), (rrect(-1.96, .80, -1.86, .86, .008), 'amber')], where=lambda c, n, t: n[0] > .5 and t.startswith('paint'))
    # ── face: a black grille with a round lamp at each end
    ahead = lambda c, n, t: n[2] < -.35 and c[2] < -1.9; band = rpoly([(-1, .690), (.720, .690), (.728, .945), (-1, .945)], .03); lx, ly = .585, .818
    s = cut(s, FRONT, [(band, 'band')], where=ahead); s = push(s, 'band', (0, 0, .030), 'chrome')
    s = cut(s, FRONT, [(disc(lx, ly, .112, 28), 'paint@4'), *[(sbox(-1, .722 + i * .040, .455, .736 + i * .040), 'chrome' if i == 2 else 'soft') for i in range(5)]], where=lambda c, n, t: t == 'band').retag({'band': 'gap'})
    zl = -2.10 + .060 * (lx / .75) ** 2 + .030; parts = [s, *extra, floor(plan, .47, (AF, AR), .495, inn=.44), total(lathe([(.02, .098), (-.014, .098), (-.024, .088), (-.014, .078)], 24, 'chrome', 'z'), lathe([(-.034, 0), (-.030, .045), (-.012, .080)], 18, 'head', 'z')).move((lx, ly, zl))]
    bar = [(-.02, .0), (.050, .0), (.070, .020), (.070, .110), (.050, .130), (-.02, .130)]; parts.append(sweep(plan, [0, .5, 1, 1.25, 1.5, 1.75, 2, plan.tz(-1.86)], bar, 'bumper', y=.500))
    parts += [tube([(0, .985, -2.255), (.34, .985, -2.250), (.40, .960, -2.245), (.42, .90, -2.240), (.42, .56, -2.170)], .022, 7, 'chrome', False), tube([(0, .800, -2.245), (.42, .800, -2.235)], .018, 6, 'chrome', False), rbox((0, .43, -1.95), (1.05, .20, .24), .03, 'under')]
    # ── tail: a board that drops, a tall lamp each side of it
    aft = lambda c, n, t: n[2] > .5 and c[2] > 2.0; gate = rpoly([(-1, .665), (.625, .665), (.625, 1.3), (-1, 1.3)], .012); lamp = rrect(.655, .735, .792, 1.034, .016)
    s = cut(s, FRONT, [(rpoly([(-1, .760), (.52, .760), (.52, .985), (-1, .985)], .03), 'press'), (gate, 'paint@5'), (lamp, 'lamp')], where=aft); s = push(s, 'press', (0, 0, -.014), 'paint@6').retag({'press': 'paint@6'}); s = push(s, 'lamp', (0, 0, .012), 'chrome')
    s = cut(s, FRONT, [(rrect(.667, .868, .780, 1.022, .010), 'red'), (rrect(.667, .806, .780, .860, .008), 'amber'), (rrect(.667, .748, .780, .798, .008), 'clear')], where=lambda c, n, t: t == 'lamp').retag({'lamp': 'trim'}); parts[0] = s
    parts += [rbox((.645, 1.06, 2.150), (.05, .06, .03), .008, 'chrome'), rbox((0, 1.02, 2.158), (.20, .045, .020), .008, 'trim')]
    parts += [rbox((0, .595, 2.235), (1.50, .105, .100), .024, 'chrome'), rbox((0, .650, 2.235), (.60, .012, .085), .003, 'trim'), rbox((.40, .56, 2.12), (.08, .10, .16), .01, 'under'), rbox((0, .45, 2.02), (1.10, .24, .12), .02, 'under')]
    # ── bonnet, and the bed: a hole with a floor
    base = Outline(curve((-.72, .680), (-.2, .735), (.3, .738), (.46, .715)), lambda x: -.735 + .13 * (x / .68) ** 2, lambda x: .450 - .010 * (x / .7) ** 2, .08, .07)
    bed = rpoly([(-1, .560), (.735, .560), (.735, 2.095), (-1, 2.095)], .02)
    top = sh.top([0, .18, .30, .38, .46, .62, .74, .80], [-2.12, -1.95, -1.70, -1.36, -1.05, -.82, -.70, -.3, .2, .47, .56, 1.3, 2.09, 2.16], hole=base.polygon(.012).union(sbox(-1, -.68, .3, .40)).union(bed))
    bon = rpoly([(-1, -3), (.740, -3), (.745, -.78), (.60, -.800), (-1, -.850)], .012); top = cut(top, TOP, [(rpoly([(.14, -.965), (.54, -.935), (.54, -.890), (.14, -.920)], .006), 'gap'), (bon, 'paint@3'), (sbox(-1, .470, 1, .492), 'gap'), (sbox(-1, 2.098, .625, 3), 'paint@5')], where=UP); parts.append(shut(top, (door, 'paint@1')))
    yf = .830; parts += [rbox((.600, .895, AR), (.28, .17, 1.03), .03, 'soft'), liner(bed, lambda x, z: 1.126, yf, 'soft'), flat(affinity.scale(bed.intersection(sbox(0, -9, 9, 9)), 1, -1, origin=(0, 0)), (0, yf, 0), 'soft', (0, 1, 0), (0, 0, -1)), *[rbox((x, yf + .006, 1.33), (.035, .014, 1.48), .004, 'trim') for x in (.11, .33, .55)], tube([(.772, 1.140, .58), (.772, 1.140, 2.06)], .013, 5, 'trim', False)]
    # ── cab
    roof = Outline(curve((-.25, .560), (0, .600), (.35, .590)), lambda x: -.270 + .09 * (x / .55) ** 2, lambda x: .345 - .020 * (x / .55) ** 2, .10, .11)
    Rf = lambda x, z: curve((-.30, 1.700), (-.10, 1.752), (.10, 1.766), (.36, 1.735))(z) - .050 * (abs(x) / .60) ** 2.4
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .014, Rf, lambda t: .018, lambda t: .065)
    wd = rpoly([(-.530, 1.175), (-.265, 1.575), (-.195, 1.612), (.235, 1.622), (.290, 1.175)], .030); screen = rpoly([(-1, 1.165), (.610, 1.158), (.500, 1.608), (-1, 1.630)], .04); rear = rpoly([(-1, 1.225), (.560, 1.222), (.500, 1.600), (-1, 1.612)], .04)
    p, g = greenhouse(cab, [-.30, -.20, -.10, .02, .15, .28, .36], [wd], screen, rear, xs=(0, .15, .3, .42, .52, .62), extra=[(SIDE, [(rpoly([(-.60, 1.0), (-.60, 1.15), (-.275, 1.640), (-.22, 1.668), (.285, 1.678), (.350, 1.0)], .01), 'paint@1')], FLA)]); parts += p
    # ── what it stands on: axles, a nose of a differential, springs and red dampers
    for z in (AF, AR): parts += [tube([(0, .385, z), (.62, .385, z)], .045, 8, 'soft', False), lathe([(-.13, 0), (-.11, .07), (-.04, .115), (.04, .115), (.11, .07), (.13, 0)], 12, 'soft', 'z').move((.10 if z > 0 else .22, .385, z)), rbox((.50, .435, z), (.07, .035, .72), .01, 'under'), tube([(.44, .40, z + .07), (.40, .66, z + .17)], .030, 7, 'crate', False)]
    parts += [rbox((.42, .48, .0), (.10, .11, 3.9), .01, 'under'), rbox((0, .50, 0), (1.1, .06, 1.7), .01, 'under'), rbox((.800, .455, -.08), (.085, .030, .92), .012, 'trim'), *[rbox((.740, .47, z), (.10, .05, .04), .008, 'trim') for z in (-.4, .25)]]
    parts += [mirror((.845, 1.190, -.515), (.15, .17, .07), 'trim', arm=.04), handle(.285, .990, X(.285, .990), 'trim', .13), seat(.35, .02, y=.62, h=.62), rbox((0, 1.085, -.50), (1.40, .16, .26), .05, 'cabin'), rbox((.35, 1.170, -.42), (.30, .08, .10), .03, 'trim'), rbox((0, 1.640, -.185), (.20, .05, .02), .015, 'cabin')]
    sym = total(*parts)
    # ── the bar over the bed, and what's tied down behind it
    zb, yb, xb = .640, 1.905, .700; hoop = [(xb, .84, zb), (xb, 1.15, zb), (xb - .030, 1.76, zb), (xb - .065, 1.855, zb), (xb - .150, yb, zb), (0, yb, zb)]; half = [tube(hoop, .033, 7, 'chrome', False), tube([(xb - .020, 1.62, zb + .01), (xb, 1.13, 1.30)], .026, 6, 'chrome', False), rbox((xb, 1.135, zb), (.10, .030, .12), .008, 'trim'), rbox((xb, 1.135, 1.30), (.09, .030, .11), .008, 'trim')]
    can = total(lathe([(-.050, 0), (-.050, .030), (-.030, .070), (.010, .098), (.040, .104)], 14, 'taxi', 'z'), lathe([(.040, .108), (.058, .108), (.064, .096)], 14, 'chrome', 'z'), lathe([(.052, .096), (.066, .05), (.070, 0)], 14, 'fog', 'z')).scale((1, 1, -1)); can.P, can.N = can.P[:, ::-1], can.N[:, ::-1]
    for x in (.150, .435): half += [can.move((x, yb + .135, zb)), rbox((x, yb + .034, zb), (.05, .05, .045), .008, 'trim')]
    half = total(*half); box_ = total(rbox((0, .965, 1.58), (1.30, .25, .50), .02, 'steel'), rbox((0, 1.100, 1.58), (1.34, .035, .54), .012, 'steel'), *[rbox((x, 1.065, 1.846), (.07, .07, .020), .006, 'trim') for x in (-.42, .42)], rbox((0, 1.02, 1.836), (.16, .030, .020), .008, 'trim'))
    cans = total(*[total(rbox((x, 1.035, .90), (.19, .41, .30), .03, 'crate'), rbox((x, 1.262, .90), (.05, .03, .20), .010, 'crate'), rbox((x + .0, 1.255, 1.02), (.05, .05, .05), .012, 'chrome')) for x in (.30, .53)], rbox((-.36, .97, .88), (.50, .28, .34), .02, 'wood'))
    one = total(half, half.mirror(), box_, cans, plate((0, .478, 2.285), '湾岸 11', '19-85', kana='く'), plate((0, .560, -2.190), '湾岸 11', '19-85', n=(0, 0, -1), kana='く', w=.30, h=.145), driver(.35, .02, y=.610, wheel_y=.50, wheel_z=-.40), pipe(-.50, .47, 2.16, .036, .26), wiper((-.34, 1.155, -.715), (.16, 1.235, -.650)), wiper((.18, 1.155, -.710), (.60, 1.235, -.585)), tube([(-.800, 1.10, -.80), (-.835, 1.78, -.70)], .004, 4, 'chrome', False))
    slow, fast = wheel(R, .205, .270, 'eight', lip=.030, spokes='rim2', face='rim')
    info = dict(axles=[AF, AR], track=[.765, .765], tyre=R, wide=[1, 1], size=[1.78, 1.775, 4.36], tail=[.725, .945, 2.16], head=[lx, ly, -2.08], exhaust=[[-.50, .47, 2.18]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))

def dress(c):
    """The cat rides on the toolbox. What hangs on a boot lid hangs on the tailgate."""
    g, info = c['groups'], c['info']; info['cat'][1] = [-.36, 1.112, 1.56, .88, .11]
    def at(k, f): g[k] = (f(g[k][0]), g[k][1])
    at('longtail', lambda s: s.move((0, 1.145 - s.P[..., 1].min(), 0))); at('umbrella', lambda s: s.move((0, 1.170 - s.P[..., 1].max(), .035)))
    return c
