"""Shiro (white): a mid-engined car nobody saw in daylight. Cab forward, long tail, one unbroken line of light across the back, buttresses over a glass engine lid."""
from kit import *
from body import *
from parts import *

AF, AR, R = -1.25, 1.28, .315

def build():
    W = curve((-2.02, .62), (-1.75, .80), (-1.25, .878), (-.45, .845), (.2, .852), (.75, .885), (1.28, .910), (1.8, .895), (2.18, .83))
    plan = Outline(W, lambda x: -2.07 + .20 * (abs(x) / .7) ** 2.2, lambda x: 2.22 - .07 * (x / .8) ** 2, .18, .13, .6)
    mid = curve((-2.1, .53), (-1.85, .585), (-1.25, .672), (-.95, .74), (-.6, .79), (.2, .82), (.9, .885), (1.6, .915), (2.2, .905))
    def H(x, z):
        x = abs(x); return mid(z) - .045 * (x / .88) ** 4 + .085 * bump(z, -1.26, .78) * bump(x, .68, .36) + .055 * bump(z, 1.25, .95) * smooth(.45, .78, x)
    side = curve((.13, .09), (.27, .04), (.42, .01), (.56, 0), (.70, .012), (.88, .06))
    fl = lambda z, y: .024 * max(bump(z, AF, .55), bump(z, AR, .62)) * smooth(.18, .42, y) - .045 * smooth(.98, .55, z) * smooth(-.35, .45, z) * bump(y, .52, .30)
    nose = curve((.13, .10), (.22, .02), (.34, .0), (.45, .02), (.56, .085), (.66, .15)); tail = curve((.15, .16), (.30, .05), (.45, .0), (.62, .0), (.64, .02), (.86, .02), (.96, .04))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .135), (3.4, .22))(t), lambda t: curve((0, .06), (1, .08), (2, .09), (3, .08), (3.6, .03), (5, .02))(t), fl)
    zs = [-1.80, -1.68, -1.57, -1.48, -1.40, -1.32, -1.25, -1.17, -1.08, -.98, -.85, -.6, -.3, 0, .25, .45, .62, .78, .9, 1.0, 1.1, 1.19, 1.28, 1.37, 1.46, 1.56, 1.66, 1.8, 1.95]
    s = sh.sides(plan.ts(6, 7, zs, 6, 5), [-1, -.1, 0, .1, .22, .36, .5, .62, .74, .87, 1, 1.25, 1.5, 1.75, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .308, .348); extra.append(e)
    duct = rpoly([(.60, .40), (.86, .46), (.90, .66), (.70, .70)], .025); door = rpoly([(-.72, .19), (.42, .19), (.56, .50), (.50, 1.3), (-.60, 1.3), (-.80, .7)], .06)
    s = cut(s, SIDE, [(duct, 'duct'), (door, 'paint@1')], where=OUT); s = push(s, 'duct', (-.07, 0, 0), 'gap').retag({'duct': 'gap'}); s = cut(s, SIDE, [(sbox(-5, -1, 5, .20), 'trim')], where=lambda c, n, t: t.startswith('paint'))
    s = cut(s, SIDE, [(rrect(-1.80, .43, -1.69, .46, .012), 'amber')], where=OUT)
    # ── nose: slim fixed eyes under clear covers
    eye = rpoly([(.36, .478), (.66, .520), (.74, .595), (.60, .580), (.37, .520)], .012); mouth = rpoly([(-1, .19), (.50, .19), (.56, .315), (-1, .33)], .03)
    s = cut(s, FRONT, [(eye, 'eye'), (mouth, 'm'), (rpoly([(.44, .395), (.64, .405), (.66, .435), (.44, .425)], .01), 'amber')], where=lambda c, n, t: c[2] < -1.45 and n[2] < -.10); s = push(s, 'm', (0, 0, .09), 'gap'); s = push(s, 'eye', (0, -.012, .012), 'gap')
    s = cut(s, FRONT, [(rpoly([(.40, .490), (.655, .528), (.655, .562), (.40, .512)], .008), 'head')], where=lambda c, n, t: t == 'eye').retag({'m': 'gap', 'eye': 'chrome'})
    # ── tail: black panel, a single thin line right across, and a fine second one beneath
    fr = rpoly([(-1, .655), (.80, .655), (.845, .70), (.845, .80), (.80, .845), (-1, .845)], .03); s = cut(s, FRONT, [(fr, 'fr')], where=BEHIND); s = push(s, 'fr', (0, 0, -.03), 'gap')
    bar = rrect(-1, .765, .815, .800, .012); low = [(rrect(.52, .690, .655, .728, .01), 'red'), (rrect(.67, .690, .80, .728, .01), 'amber'), (rrect(.37, .690, .505, .728, .01), 'clear')]
    s = cut(s, FRONT, [(bar, 'red'), *low, (rrect(-1, .825, .40, .831, .002), 'chrome')], where=lambda c, n, t: t == 'fr').retag({'fr': 'gap'})
    s = cut(s, FRONT, [(rpoly([(-1, -1), (.62, -1), (.56, .36), (-1, .38)], .02), 'trim')], where=lambda c, n, t: t.startswith('paint') and n[2] > .2 and c[2] > 1.8)
    parts = [s, *extra, floor(plan, .18, (AF, AR), .355), sweep(plan, [0, .4, .8, 1, 1.3, 1.6, 2, plan.tz(-1.63)], [(-.08, .0), (.006, -.012), (.018, -.002), (.004, .02), (-.05, .045)], 'trim', y=.128), sweep(plan, [plan.tz(z) for z in np.linspace(-.87, .90, 7)], [(-.07, -.01), (-.02, -.016), (-.012, .04), (-.055, .08)], 'trim', y=.13)]
    parts += [Soup(*(lambda b: (b.P, b.N, b.tag))(rbox((x, .27, 2.13), (.012, .14, .20), .004, 'trim'))) for x in (.12, .28, .44)]
    # ── top
    base = Outline(curve((-.95, .60), (-.5, .69), (.1, .705), (.8, .665), (1.55, .60)), lambda x: -1.04 + .32 * (x / .68) ** 2, lambda x: 1.62 - .05 * (x / .6) ** 2, .07, .07)
    top = sh.top([0, .15, .3, .4, .5, .6, .7, .8, .9], [-2.08, -1.95, -1.8, -1.6, -1.42, -1.25, -1.08, -.95, -.8, -.5, 0, .5, .8, 1, 1.25, 1.5, 1.65, 1.85, 2.05, 2.24], hole=base.polygon(.012).union(sbox(-1, -1.0, .25, 1.45)))
    top = cut(top, TOP, [(rpoly([(-1, -1.72), (.40, -1.66), (.52, -1.40), (.55, -.86), (.35, -1.02), (-1, -1.12)], .03), 'paint@3'), (rpoly([(.22, -1.50), (.38, -1.47), (.42, -1.30), (.22, -1.34)], .015), 'gap'), (rpoly([(-1, 1.67), (.66, 1.63), (.74, 1.75), (.75, 3), (-1, 3)], .02), 'paint@5')], where=UP); top = shut(top, (door, 'paint@1')); parts.append(top)
    roof = Outline(curve((-.3, .43), (0, .47), (.4, .455)), lambda x: -.30 + .12 * (x / .45) ** 2, lambda x: .42 - .05 * (x / .45) ** 2, .07, .08)
    Rf = lambda x, z: curve((-.33, 1.108), (-.15, 1.142), (.08, 1.156), (.3, 1.146), (.45, 1.118))(z) - .042 * (abs(x) / .47) ** 2.3
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .02, Rf, lambda t: .03 if 2 < t < 3 else .03, lambda t: .04)
    wd = rpoly([(-.62, .835), (-.18, 1.045), (-.10, 1.068), (.20, 1.070), (.34, .880), (.33, .858)], .025); wq = rpoly([(.43, .885), (.29, 1.066), (.44, 1.045), (.86, .945), (.88, .905)], .02)
    screen = rpoly([(-1, .800), (.52, .845), (.385, 1.068), (-1, 1.098)], .03); lid = rpoly([(-1, .935), (.44, .925), (.375, 1.055), (-1, 1.094)], .025)     # the glass over the engine: a mid-engined car you can still see out of, and into
    p, g = greenhouse(cab, [-.33, -.15, .02, .2, .33, .45], [wd, wq], screen, lid, xs=(0, .15, .3, .42, .5), extra=[(SIDE, [(rpoly([(.20, .7), (.20, 1.076), (.46, 1.076), (1.0, .94), (.95, .7)], .002), 'trim')], lambda c, n, t: n[0] > .5), (FRONT, [(rpoly([(-1, .9), (.455, .9), (.40, 1.075), (-1, 1.11)], .01), 'trim')], lambda c, n, t: n[2] > .1)], vs=(0, .12, .3, .5, .7, .85, 1, 1.4, 1.7, 2), seal=.010); parts += p
    parts += [rbox((0, .775, .98), (1.10, .03, .98), .01, 'under'), *[rbox((0, .800, z), (.62, .030, .05), .006, 'trim') for z in (.78, .92, 1.06, 1.20)]]     # the engine's ribbed lid, under the glass
    # a wing that is only an edge
    parts.append(sweep(plan, [2.97, 3.15, 3.4, 3.7, 4, 4.5, 5], [(-.14, -.02), (-.05, .020), (.016, .052), (.022, .040), (-.012, -.03)], 'paint@6', y=lambda t: .900 + .015 * smooth(3, 4, t)))
    parts.append(flat(rrect(-.16, -.006, .16, .006, .002), (0, .930, 2.245), 'high'))
    X = surface_x(s); parts += [mirror((.735, .800, -.62), (.17, .085, .1), 'paint@7', arm=.05), handle(.32, .70, X(.32, .70), 'paint@7', .10), seat(.36, .06, y=.14, bucket=True, h=.60), rbox((0, .66, -.60), (1.2, .14, .40), .05, 'cabin'), rbox((0, .66, .42), (1.25, .44, .08), .03, 'cabin'), rbox((0, 1.06, -.22), (.18, .045, .02), .014, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .515, 2.226), '白川 33', '04-00', kana='あ'), plate((0, .39, -2.075), '白川 33', '04-00', n=(0, 0, -1), kana='あ', w=.28, h=.12), driver(.36, .06, y=.10, wheel_y=.40, hair='bun'), pipe(-.13, .235, 2.24, .045), pipe(.13, .235, 2.24, .045), wiper((-.10, .785, -.98), (.34, .885, -.66)))
    slow, fast = wheel(R, .220, .235, 'twin', lip=.014, spokes='rim', face='rim')
    info = dict(axles=[AF, AR], track=[.765, .785], tyre=R, wide=[1, 1.2], size=[1.82, 1.15, 4.28], tail=[.62, .765, 2.2], head=[.53, .53, -1.80], exhaust=[[-.13, .235, 2.26], [.13, .235, 2.26]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))
