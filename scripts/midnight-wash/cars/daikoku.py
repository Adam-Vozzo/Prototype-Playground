"""Daikoku (the god of full larders, and a car park everyone ends up in): a kei truck. A flat face, a cab for two people who like each other, drop sides, and a load under a blue sheet with a cat on it."""
from kit import *
from body import *
from parts import *
from box import *

AF, AR, R = -.98, .94, .265
STANCE, TAIL, OWN = (1.0, .470), (.470, None), ('cage',)

def build():
    zb = -.47      # the back of the cab
    W = curve((-1.60, .640), (-1.3, .680), (-.9, .690), (zb, .690))
    plan = Outline(W, lambda x: -1.60 + .060 * (x / .62) ** 2, lambda x: zb - .004 * (x / .6) ** 2, .13, .03, .6)
    H = lambda x, z: .945 + 0 * x
    side = curve((.18, .030), (.34, .006), (.55, .0), (.80, .0), (.945, .012)); nose = curve((.18, .040), (.34, .004), (.60, .0), (.80, .012), (.945, .045))
    fl = lambda z, y: .012 * bump(z, AF, .42) * smooth(.18, .4, y) * (1 - smooth(.52, .66, y))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: 0 * y, lambda t: .215, lambda t: .004, fl)
    zs = [-1.40, -1.32, -1.24, -1.15, -1.06, -.98, -.90, -.81, -.72, -.64, -.55]
    s = sh.sides(plan.ts(5, 6, zs, 2, 2), [-1, 0, .1, .22, .36, .5, .64, .78, .9, 1, 2]); s, e = arch(s, AF, .262, .300, inn=.42); X = surface_x(s)
    s = cut(s, TOP, [(sbox(.3, AF - .262, 1, AF + .262), None)], where=lambda c, n, t: c[1] < .23 and n[1] < -.9)     # no ledge through the wheel
    door = rpoly([(-1.285, .47), (-1.20, .30), (-.525, .30), (-.525, 2), (-1.20, 2), (-1.30, .9)], .02)
    s = cut(s, SIDE, [(ring(AF, .262, .292, .310), 'paint@4')], where=OUT); s = cut(s, SIDE, [(door, 'paint@1'), (sbox(-9, .665, 9, .680), 'soft')], where=OUT)
    # ── face: a black band from lamp to lamp, and not much else
    ahead = lambda c, n, t: n[2] < -.35 and c[2] < -1.35; band = rpoly([(-1, .590), (.610, .590), (.618, .745), (-1, .745)], .02); lamp = rpoly([(.365, .604), (.578, .604), (.582, .731), (.375, .731)], .018)
    s = cut(s, FRONT, [(rrect(.430, .495, .590, .545, .012), 'amber'), (rrect(-1, .845, .34, .880, .010), 'slot'), (band, 'band')], where=ahead); s = push(s, 'band', (0, 0, .016), 'gap'); s = push(s, 'slot', (0, 0, .020), 'gap')
    s = cut(s, FRONT, [(lamp.buffer(-.012), 'head'), (lamp, 'chrome'), (sbox(-1, .660, .355, .668), 'soft'), (sbox(-1, .628, .355, .636), 'soft'), (sbox(-1, .692, .355, .700), 'soft')], where=lambda c, n, t: t == 'band').retag({'band': 'trim', 'slot': 'gap'})
    parts = [s, e, floor(plan, .235, (AF, AF), .305, inn=.42)]
    blade = [(-.03, .0), (.030, .0), (.046, .018), (.046, .105), (.030, .122), (-.03, .122)]; parts.append(sweep(plan, [0, .4, .8, 1, 1.3, 1.6, 2, plan.tz(-1.33)], blade, 'bumper', y=.275))
    # ── cab: as upright as a telephone box
    base = Outline(lambda z: W(z) - .034, lambda x: -1.540 + .065 * (x / .62) ** 2, lambda x: zb - .006, .12, .05)
    parts.append(sh.top([0, .35, .70], [-1.62, -1.4, -1.0, -.7, zb], hole=base.polygon(.008)))
    roof = Outline(curve((-1.25, .560), (-.9, .590), (-.5, .585)), lambda x: -1.285 + .07 * (x / .55) ** 2, lambda x: -.505 - .01 * (x / .55) ** 2, .11, .10)
    Rf = lambda x, z: curve((-1.30, 1.655), (-1.05, 1.712), (-.75, 1.735), (-.48, 1.715))(z) - .040 * (abs(x) / .58) ** 2.4
    cab = Cabin(base, roof, lambda x, z: .940, Rf, lambda t: .010, lambda t: .060)
    w1 = rpoly([(-1.255, 1.025), (-1.095, 1.525), (-.600, 1.540), (-.585, 1.025)], .03); screen = rpoly([(-1, .985), (.580, .992), (.500, 1.570), (-1, 1.585)], .045); rear = rpoly([(-1, 1.120), (.470, 1.120), (.440, 1.530), (-1, 1.535)], .040)
    p, g = greenhouse(cab, [-1.30, -1.15, -1.0, -.85, -.7, -.60, -.49], [w1], screen, rear, xs=(0, .15, .3, .42, .52, .6), extra=[(SIDE, [(rpoly([(-1.30, .9), (-1.115, 1.60), (-1.08, 1.625), (-.545, 1.625), (-.545, .9)], .01), 'paint@1')], FLA)], vs=(0, .12, .3, .5, .7, .88, 1, 1.33, 1.66, 2))
    for q in p: q.tag = ['paint@3' if t == 'paint' else t for t in q.tag]     # one clean line where the cab stands on the body
    parts += p
    parts.append(tube([(.592, 1.615, -1.19), (.602, 1.630, -.9), (.596, 1.630, -.56)], .009, 4, 'trim', False))      # rain gutter
    # ── the bed: a floor, three boards that drop, ribs pressed in them so they don't bend
    z0, z1 = -.445, 1.600; yf, yt, xb = .665, .955, .695; zm, zl = (z0 + z1) / 2, z1 - z0
    parts += [rbox((0, yf, zm), (2 * xb - .01, .030, zl), .004, 'soft'), rbox((xb, (yf + yt) / 2, zm), (.026, yt - yf + .01, zl - .05), .006, 'paint@5'), rbox((0, (yf + yt) / 2, z1), (2 * xb - .06, yt - yf + .01, .026), .006, 'paint@6'), tube([(0, 1.615, z0), (.46, 1.615, z0), (.500, 1.580, z0), (.500, yt - .2, z0)], .014, 5, 'chrome', False)]
    parts += [rbox((xb + .016, y, zm), (.014, .050, zl - .22), .005, 'paint@7') for y in (.740, .880)] + [rbox((.345, y, z1 + .016), (.52, .050, .014), .005, 'paint@7') for y in (.740, .880)]
    parts += [rbox((xb, (yf + yt) / 2, z), (.046, yt - yf + .03, .040), .006, 'soft') for z in (z0 + .015, z1 - .004)] + [tube([(xb, yt + .002, z0), (xb, yt + .002, z1)], .014, 5, 'soft', False), tube([(0, yt + .002, z1), (xb, yt + .002, z1)], .014, 5, 'soft', False)]
    parts += [rbox((xb + .022, .855, z), (.022, .075, .030), .006, 'chrome') for z in (z0 + .09, z1 - .10)] + [rbox((xb - .09, .855, z1 + .024), (.030, .075, .022), .006, 'chrome')] + [rbox((xb + .016, yf - .002, z), (.02, .040, .07), .005, 'soft') for z in (-.1, .57, 1.24)] + [rbox((.42, yf - .002, z1 + .016), (.07, .040, .02), .005, 'soft')]
    # underneath: rails, a tank, guards over the back wheels, and the lamps in a row on their own beam
    parts += [rbox((0, .50, .36), (.72, .24, 2.30), .01, 'under'), rbox((.36, .590, .55), (.07, .10, 2.05), .005, 'under'), rbox((.50, .435, .16), (.26, .25, .52), .05, 'soft'), rbox((.50, .435, .16), (.265, .26, .03), .01, 'chrome'), flap(.455, .655, AR + R + .065, .235, .600, 'soft')]
    G = []; r_ = R + .050
    for a, b in zip(np.linspace(.18, 2.72, 11)[:-1], np.linspace(.18, 2.72, 11)[1:]):
        k = lambda q, x: np.array([x, R + r_ * math.sin(q), AR + r_ * math.cos(q)]); n = np.array([0, math.sin((a + b) / 2), math.cos((a + b) / 2)]); G += [poly3([k(a, .455), k(b, .455), k(b, .672), k(a, .672)], 'soft', n), poly3([k(a, .672), k(b, .672), k(b, .672) - n * .035, k(a, .672) - n * .035], 'soft', (1, 0, 0))]
    parts += G
    zt = 1.560; box_ = rrect(.345, .505, .672, .628, .016); L = total(rbox((0, .566, zt - .03), (1.36, .145, .06), .012, 'trim'), flat(box_, (0, 0, zt + .004), 'chrome'), flat(rpoly([(.505, .517), (.660, .517), (.660, .616), (.505, .616)], .010), (0, 0, zt + .009), 'red'), flat(rrect(.428, .517, .499, .616, .008), (0, 0, zt + .009), 'amber'), flat(rrect(.357, .517, .422, .616, .008), (0, 0, zt + .009), 'clear'))
    parts += [L, rbox((0, .375, 1.535), (1.10, .070, .050), .010, 'bumper'), rbox((.38, .46, 1.50), (.05, .16, .05), .006, 'under')]
    # ── the load: something lumpy under a sheet, and a step at the back just the size of a cat
    top_ = curve((z0 + .03, 1.08), (-.25, 1.185), (.20, 1.215), (.48, 1.185), (.66, 1.08), (.78, 1.015), (1.30, 1.005), (1.47, .985), (1.56, .800)); xt = .655
    def Y(x, z):
        u = min(1, abs(x) / xt); hump = top_(z) + (.030 * math.sin(7.1 * z + 2.2 * x) + .022 * math.cos(9 * x + 1.7 * z)) * (1 - smooth(.62, .76, z)) - .016 * sum(bump(z, q, .09) for q in (-.02, .42)); return hump - (hump - .76) * smooth(.60, 1.0, u) ** 1.25 - .020 * u * u
    xs_ = np.array([-1, -.93, -.84, -.74, -.62, -.45, -.25, 0, .25, .45, .62, .74, .84, .93, 1]) * xt; sheet = field(lambda x, z: Y(x, z), xs_, np.array([z0 + .03, -.34, -.22, -.10, -.02, .06, .20, .34, .42, .50, .58, .66, .74, .84, 1.0, 1.2, 1.36, 1.46, 1.52, 1.56]), 'pic1')
    ropes = [tube([(x, Y(x, z) + .008, z) for x in xs_], .012, 5, 'tape', False) for z in (-.02, .42)] + [tube([(x0 + (x1 - x0) * t, Y(x0 + (x1 - x0) * t, -.02 + .44 * t) + .009, -.02 + .44 * t) for t in np.linspace(0, 1, 9)], .009, 5, 'tape', False) for x0, x1 in ((-.40, .40), (.40, -.40))]
    parts += [total(tube([(.66, 1.01, -1.30), (.765, 1.17, -1.37)], .009, 4, 'chrome', False), rbox((.780, 1.21, -1.37), (.12, .19, .05), .022, 'trim'), flat(rrect(-.05, -.085, .05, .085, .02), (.780, 1.21, -1.343), 'glass')), handle(-.63, .800, X(-.63, .800), 'trim', .11),
              seat(.30, -.80, y=.47, h=.54), rbox((0, .88, -1.28), (1.18, .18, .22), .05, 'cabin'), rbox((.30, .96, -1.21), (.26, .08, .10), .03, 'trim')]
    sym = total(*parts)
    one = total(sheet, *ropes, plate((0, .440, 1.590), '湾岸 48', '77-45', kana='や', yellow=True, w=.31, h=.155), plate((0, .415, -1.640), '湾岸 48', '77-45', n=(0, 0, -1), kana='や', yellow=True, w=.29, h=.14), driver(.30, -.79, y=.455, wheel_y=.43, wheel_z=-.36), pipe(-.43, .300, 1.50, .026, .2), wiper((-.30, .985, -1.560), (.12, 1.05, -1.535)), wiper((.10, .985, -1.560), (.50, 1.05, -1.490)))
    slow, fast = wheel(R, .168, .145, 'steel', lip=.010, spokes='steel', face='steel')
    info = dict(axles=[AF, AR], track=[.590, .575], tyre=R, wide=[1, 1], size=[1.42, 1.740, 3.22], tail=[.560, .566, 1.58], head=[.490, .668, -1.57], exhaust=[[-.43, .300, 1.52]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))

def dress(c):
    """The cat rides on the load, or up on the edge of the cab roof for want of a bonnet. What hangs on a boot lid hangs on the tailgate, and the air pipe goes up the back of the cab."""
    g, info = c['groups'], c['info']; info['cat'] = [[-.05, info['size'][1] - .035, -.95, 0], [-.30, 1.000, 1.12, .88, .11]]
    def at(k, f): g[k] = (f(g[k][0]), g[k][1])
    at('longtail', lambda s: s.move((0, .972 - s.P[..., 1].min(), 0))); at('umbrella', lambda s: s.move((0, 1.000 - s.P[..., 1].max(), .035)))
    p = [(-.66, .58, -.505), (-.735, .66, -.505), (-.738, 1.20, -.505), (-.735, 1.86, -.505)]; g['snorkel'] = (total(tube(p, .032, 7, 'trim'), rbox((-.735, 1.89, -.520), (.10, .11, .10), .02, 'trim'), *[rbox((-.710, y, -.505), (.07, .025, .08), .006, 'chrome') for y in (.86, 1.50)]), False)
    return c
