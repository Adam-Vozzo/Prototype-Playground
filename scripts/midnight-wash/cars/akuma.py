"""Akuma (devil): a four-door rally saloon from about 2005. All mouth in front, vents like scars, arches blown out round the wheels, a row of teeth along the roof and a black wing on legs."""
from kit import *
from body import *
from parts import *
from box import *

AF, AR, R = -1.31, 1.30, .322
STANCE, TAIL, OWN = (.60, .50), (.600, 1.62), ('gt',)

def build():
    W = curve((-2.10, .760), (-1.8, .806), (-1.31, .822), (-.4, .818), (.5, .820), (1.3, .830), (1.9, .806), (2.30, .765))
    plan = Outline(W, lambda x: -2.13 + .17 * (abs(x) / .78) ** 2.2, lambda x: 2.28 - .075 * (x / .78) ** 2, .17, .13, .6)
    mid = curve((-2.14, .690), (-1.9, .768), (-1.31, .868), (-.78, .948), (-.3, .972), (.8, .996), (1.6, 1.030), (1.9, 1.036), (2.30, 1.020))
    def H(x, z):     # a bonnet with a raised middle, falling to the nose
        x = abs(x); return mid(z) - .036 * (x / .82) ** 3 + .018 * smooth(.47, .38, x) * smooth(-2.0, -1.6, z) * (1 - smooth(-1.0, -.82, z)) + .016 * bump(z, AF, .7) * smooth(.45, .72, x)
    side = curve((.15, .070), (.30, .030), (.46, .010), (.60, .002), (.72, .0), (.80, .010), (1.0, .052))
    fl = blister(.322, .362, (AF, AR), .066, (.05, .25))
    nose = curve((.13, .03), (.22, .0), (.40, .004), (.56, .014), (.66, .040), (.78, .11)); tail = curve((.16, .11), (.32, .025), (.46, .0), (.600, .004), (.625, .034), (.88, .046), (1.02, .060))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .16), (3.4, .24))(t), lambda t: curve((0, .035), (2, .045), (3, .04), (3.6, .024), (5, .022))(t), fl)
    zs = [-1.87, -1.80, -1.74, -1.68, -1.61, -1.53, -1.46, -1.38, -1.31, -1.24, -1.16, -1.09, -1.01, -.94, -.87, -.81, -.74, -.68, -.45, -.1, .3, .62, .70, .76, .83, .90, .97, 1.05, 1.13, 1.21, 1.30, 1.39, 1.47, 1.55, 1.63, 1.70, 1.77, 1.84, 1.91, 2.02]
    s = sh.sides(plan.ts(6, 6, zs, 6, 5), [-1, -.1, 0, .1, .22, .34, .46, .57, .67, .76, .85, .93, 1, 1.35, 1.7, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .322, .362, inn=.45); extra.append(e)
    d1 = rpoly([(-.62, .21), (.28, .21), (.30, 1.4), (-.54, 1.4), (-.63, .82)], .04); d2 = rpoly([(.30, .21), (.72, .21), (.86, .56), (.98, .72), (1.00, 1.4), (.30, 1.4)], .04)
    s = cut(s, SIDE, [(d1, 'paint@1'), (d2, 'paint@2'), (rrect(1.56, .84, 1.68, .95, .02), 'paint@6')], where=OUT); s = cut(s, SIDE, [(rpoly([(-.90, .60), (-.74, .62), (-.74, .70), (-.86, .69)], .012), 'gap')], where=OUT)
    s = cut(s, SIDE, [(sbox(-5, -1, 5, .215), lambda t: 'trim' if t.startswith('paint') else t)])
    # ── nose: a mouth from the bonnet to the road, with the bumper hung across it, and eyes pulled back to the wings
    ahead = lambda c, n, t: n[2] < -.10 and c[2] < -1.72
    eye = rpoly([(.345, .600), (.56, .575), (.80, .610), (.99, .690), (.99, .760), (.70, .742), (.42, .690)], .012); top_ = rpoly([(-1, .598), (.255, .598), (.305, .690), (-1, .712)], .012)
    maw = rpoly([(-1, .185), (.475, .185), (.535, .30), (.440, .470), (-1, .470)], .03); duct = rpoly([(.615, .215), (.755, .235), (.770, .40), (.640, .44)], .025)
    s = cut(s, FRONT, [(eye, 'eye'), (top_, 'slot'), (maw, 'm'), (duct, 'd')], where=ahead); s = push(s, 'eye', (0, 0, .020), 'gap'); s = push(s, 'slot', (0, 0, .05), 'gap'); s = push(s, 'm', (0, 0, .12), 'gap'); s = push(s, 'd', (0, 0, .06), 'gap')
    s = cut(s, FRONT, [(disc(.485, .641, .036, 20), 'head'), (disc(.600, .645, .042, 22), 'head'), (disc(.485, .641, .046, 20), 'gap'), (disc(.600, .645, .052, 22), 'gap'), (rpoly([(.70, .665), (.86, .70), (.86, .735), (.70, .720)], .006), 'amber')], where=lambda c, n, t: t == 'eye')
    s = cut(s, FRONT, [(rrect(.02, .225, .40, .430, .012), 'steel'), (rrect(-1, .225, -.02, .430, .012), 'steel')], where=lambda c, n, t: t == 'm'); s = cut(s, FRONT, [(sbox(-1, .25 + i * .045, 1, .262 + i * .045), 'gap') for i in range(4)], where=lambda c, n, t: t == 'steel'); s = cut(s, FRONT, [(sbox(-1, .640, 1, .650), 'soft')], where=lambda c, n, t: t == 'slot')
    s = s.retag({'eye': 'chrome', 'slot': 'gap', 'm': 'gap', 'd': 'gap'})
    # ── tail: on each side a slanted dark glass with two round fires in it, the outer one bigger
    lamp = rpoly([(.415, .735), (.99, .700), (.99, .935), (.50, .925)], .014); well = rpoly([(-1, .650), (.235, .650), (.215, .850), (-1, .850)], .014); aft = lambda c, n, t: n[1] < .8 and c[2] > 1.85 and t.startswith('paint')
    s = wrap(s, [(lamp, 'p')], [(rpoly([(2.06, .700), (9, .700), (9, .935), (2.03, .935)], .008), 'p')], aft); s = cut(s, FRONT, [(well, 'well'), (rpoly([(-1, .628), (.40, .628), (.375, .74), (.47, .94), (.62, .965), (.64, 1.2), (-1, 1.2)], .02), 'paint@5')], where=lambda c, n, t: BEHIND(c, n, t) and c[2] > 1.85 and t != 'p')
    s = push(s, 'well', (0, 0, -.022), 'paint@5').retag({'well': 'trim'}); s = tray(s, ['p'], .012, 'gap'); A, B = (.655, .822, .084), (.525, .838, .046)
    s = cut(s, FRONT, [(disc(A[0], A[1], .036, 18), 'clear'), (disc(A[0], A[1], .046, 20), 'reddark'), (disc(*A, 30), 'red'), (disc(B[0], B[1], B[2], 22), 'red')], where=lambda c, n, t: t == 'p'); s = cut(s, SIDE, [(rrect(2.09, .735, 2.20, .900, .01), 'amber')], where=lambda c, n, t: t == 'p' and n[2] < .5).retag({'p': 'reddark'})
    s = cut(s, FRONT, [(rpoly([(-1, -1), (.62, -1), (.56, .36), (.28, .395), (-1, .395)], .015), 'trim')], where=lambda c, n, t: t.startswith('paint') and n[2] > .2 and c[2] > 1.85)
    s = cut(s, FRONT, [(rrect(.60, .475, .74, .505, .008), 'reddim')], where=BEHIND)
    parts = [s, *extra, floor(plan, .19, (AF, AR), .37)]
    parts.append(sweep(plan, [0, .5, 1, 1.25, 1.5, 1.75, 2, plan.tz(-1.72)], [(-.08, .0), (.014, -.014), (.034, -.002), (.014, .022), (-.05, .05)], 'trim', y=.128))
    parts.append(sweep(plan, [plan.tz(z) for z in np.linspace(-.92, .92, 7)], [(-.05, -.02), (.016, -.02), (.026, .03), (-.02, .10)], 'paint@8', y=.145))
    # ── bonnet: a big vent in the middle, two cuts behind it, and a duct to one side
    base = Outline(curve((-.78, .655), (-.3, .705), (.6, .715), (1.1, .700), (1.55, .650)), lambda x: -.80 + .15 * (x / .66) ** 2, lambda x: 1.52 - .05 * (x / .6) ** 2, .05, .08)
    top = sh.top([0, .12, .24, .36, .42, .50, .60, .70, .82], [-2.14, -2.02, -1.88, -1.7, -1.5, -1.31, -1.1, -.98, -.90, -.82, -.6, -.2, .5, 1.1, 1.4, 1.52, 1.62, 1.8, 2.0, 2.14, 2.30], hole=base.polygon(.012).union(sbox(-1, -.78, .3, 1.40)))
    bon = rpoly([(-1, -2.02), (.50, -1.96), (.66, -1.78), (.715, -.78), (.58, -.81), (-1, -.87)], .015); boot = rpoly([(-1, 1.600), (.62, 1.570), (.67, 1.66), (.69, 2.6), (-1, 2.6)], .015)
    vent = rpoly([(-1, -1.56), (.17, -1.54), (.235, -1.20), (-1, -1.20)], .02); gill = [rpoly([(.40, -1.36 + i * .10), (.57, -1.30 + i * .10), (.57, -1.25 + i * .10), (.40, -1.31 + i * .10)], .006) for i in range(3)]
    top = cut(top, TOP, [(vent, 'vent')] + [(v, 'gap') for v in gill] + [(bon, 'paint@3'), (boot, 'paint@5')], where=UP); top = cut(top, TOP, [(sbox(-1, -1.52 + i * .065, 1, -1.50 + i * .065), 'soft') for i in range(5)], where=lambda c, n, t: t == 'vent').retag({'vent': 'gap'}); parts.append(shut(top, (d1, 'paint@1'), (d2, 'paint@2')))
    # ── cabin: upright, four doors, room for the children
    roof = Outline(curve((0, .515), (.4, .540), (1.0, .520)), lambda x: -.06 + .08 * (x / .5) ** 2, lambda x: 1.04 - .05 * (x / .5) ** 2, .05, .08)
    Rf = lambda x, z: curve((-.10, 1.352), (.12, 1.388), (.44, 1.402), (.84, 1.390), (1.08, 1.352))(z) - .036 * (abs(x) / .53) ** 2.2
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .012, Rf, lambda t: .018 if 2 < t < 3 else .024, lambda t: .036)
    wd = rpoly([(-.53, 1.008), (-.085, 1.298), (-.01, 1.324), (.285, 1.330), (.285, 1.020)], .014); wq = rpoly([(.335, 1.020), (.335, 1.330), (.90, 1.318), (1.02, 1.290), (1.185, 1.075), (1.18, 1.030)], .022)
    screen = rpoly([(-1, .985), (.610, .982), (.465, 1.324), (-1, 1.346)], .02); rear = rpoly([(-1, 1.085), (.540, 1.080), (.452, 1.322), (-1, 1.342)], .03)
    p, g = greenhouse(cab, [-.08, .08, .25, .45, .65, .88, 1.06], [wd, wq], screen, rear, extra=[(SIDE, [(d2.intersection(sbox(-9, 0, 1.06, 9)), 'paint@2'), (d1, 'paint@1')], lambda c, n, t: n[0] > .5 and t == 'paint')] ); parts += p
    # ── teeth along the back of the roof
    tooth = rpoly([(.93, 1.335), (1.055, 1.335), (1.090, 1.402), (1.040, 1.398)], .006)
    parts += [slab(tooth, x + .005, .010, 'trim') for x in (.085, .255, .420)]
    # ── the wing: black blade, body-colour ends, two legs
    zW = 2.16; foil = [(-.20, .0), (-.11, .028), (.0, .038), (.070, .034), (.070, .018), (-.02, .002), (-.20, -.006)]; bl = Outline(lambda z: .735, lambda x: zW - 9, lambda x: zW + .02 * (x / .7) ** 2, .02, .02)
    parts.append(sweep(bl, [4.02, 4.3, 4.6, 5], foil, 'soft', y=1.318)); parts.append(slab(rpoly([(1.93, 1.255), (2.235, 1.27), (2.27, 1.40), (1.97, 1.365)], .018), .742, .022, 'paint@6'))
    parts.append(slab(rpoly([(1.88, 1.00), (2.11, 1.00), (2.13, 1.16), (2.185, 1.33), (1.97, 1.325), (1.98, 1.16)], .02), .575, .022, 'soft', lean=lambda y: -.10 * (y - 1.0)))
    parts.append(flat(rrect(-.16, -.006, .16, .006, .003), (0, 1.060, 2.13), 'high'))
    parts += [slab(rpoly([(1.90, .20), (2.26, .24), (2.26, .37), (1.90, .33)], .008), x, .010, 'trim') for x in (.10, .26)]     # blades under the bumper
    X = surface_x(s); parts += [mirror((.750, 1.010, -.47), (.17, .115, .1), 'paint@7', arm=.03), handle(.20, .85, X(.20, .85), 'paint@1', .13), handle(.90, .87, X(.90, .87), 'paint@2', .13),
              seat(.36, .28, y=.31, bucket=True, h=.64), rbox((0, .5, 1.00), (1.2, .12, .44), .04, 'seat'), rbox((0, .73, 1.24), (1.2, .44, .12), .05, 'seat', rot=[('x', -.3)]), rbox((0, .82, -.46), (1.32, .2, .36), .05, 'cabin'), rbox((0, .910, 1.34), (1.15, .02, .3), .008, 'cabin'), rbox((0, 1.298, -.06), (.2, .055, .02), .015, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .745, 2.236), '赤城 33', '66-60', kana='あ'), plate((0, .512, -2.142), '赤城 33', '66-60', n=(0, 0, -1), kana='あ', w=.31, h=.155), driver(.36, .28, y=.32, wheel_y=.50), pipe(.45, .250, 2.30, .078, .34),
                wiper((-.34, .985, -.78), (.22, 1.025, -.645)), wiper((.24, .980, -.76), (.60, 1.035, -.56)))
    slow, fast = wheel(R, .226, .225, 'twin', lip=.022, spokes='rim2', face='rim2')
    info = dict(axles=[AF, AR], track=[.775, .782], tyre=R, wide=[1, 1.06], size=[1.80, 1.405, 4.42], tail=[.655, .822, 2.20], head=[.545, .643, -2.02], exhaust=[[.45, .250, 2.32]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))
