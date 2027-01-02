"""Yoake (daybreak): built in 1991 to be driven for a day and a night without stopping. A glass bubble in the middle of something very low, wheels inside four long wings, and a blade right across the back."""
from kit import *
from body import *
from parts import *
from box import *

AF, AR, R = -1.34, 1.28, .322
STANCE, TAIL, OWN = (.88, .47), (.560, 1.52), ('gt',)

def build():
    W = curve((-2.22, .800), (-1.9, .915), (-1.34, .945), (-.5, .935), (.5, .935), (1.28, .950), (2.0, .945), (2.26, .930))
    plan = Outline(W, lambda x: -2.24 + .26 * (abs(x) / .85) ** 2.4, lambda x: 2.24 - .02 * (x / .9) ** 2, .26, .06, .62)
    mid = curve((-2.26, .345), (-2.0, .395), (-1.7, .455), (-1.34, .535), (-.9, .615), (-.4, .655), (.3, .690), (.9, .735), (1.4, .765), (2.26, .770))
    hill = curve((-2.24, .02), (-2.0, .125), (-1.7, .235), (-1.40, .275), (-1.1, .235), (-.75, .125), (-.4, .060), (.1, .045), (.6, .075), (1.0, .125), (1.35, .140), (1.8, .110), (2.26, .085))
    def H(x, z):     # four wings like long loaves, and a valley between them
        x = abs(x); return mid(z) + hill(z) * smooth(.40, .640, x) - .030 * smooth(.72, .94, x)
    side = curve((.11, .040), (.22, .010), (.36, .0), (.60, .0), (.74, .020), (.86, .055))
    fl = lambda z, y: -.030 * bump(z, -.05, .8) * bump(y, .46, .26)
    nose = curve((.10, .03), (.18, .0), (.28, .006), (.38, .050), (.50, .135), (.64, .250)); tail = curve((.16, .10), (.30, .02), (.45, .0), (.80, .0), (.90, .01))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.8, .115), (3.4, .22))(t), lambda t: curve((0, .05), (1, .07), (2, .075), (3, .07), (3.6, .03), (5, .018))(t), fl)
    zs = [-1.92, -1.82, -1.72, -1.63, -1.55, -1.48, -1.41, -1.34, -1.27, -1.20, -1.12, -1.04, -.94, -.84, -.6, -.3, 0, .3, .55, .74, .86, .95, 1.04, 1.12, 1.20, 1.28, 1.36, 1.44, 1.52, 1.61, 1.71, 1.84, 2.0]
    s = sh.sides(plan.ts(6, 7, zs, 4, 5), [-1, -.1, 0, .1, .22, .36, .5, .62, .74, .87, 1, 1.25, 1.5, 1.75, 2]); extra = []
    for z, f in ((AF, .96), (AR, .74)): s, e = arch(s, z, .314, .352, inn=.55, flat_=f); extra.append(e)     # the back wheels are half shut in
    duct = rpoly([(-.90, .215), (-.20, .215), (-.10, .300), (-.26, .560), (-.84, .600)], .04); door = rpoly([(-.04, .300), (.46, .300), (.54, .44), (.50, .95), (-.30, .95), (-.20, .600)], .05)
    s = cut(s, SIDE, [(duct, 'duct'), (door, 'paint@1'), (rrect(.66, .50, .80, .60, .02), 'paint@6')], where=OUT); s = push(s, 'duct', (-.10, 0, 0), 'gap').retag({'duct': 'gap'})
    s = cut(s, SIDE, [(sbox(-5, -1, 5, .175), lambda t: 'trim' if t.startswith('paint') else t)])
    # ── nose: a wide thin slot by the road, and a pair of lamps behind a clear cover in the front of each wing
    ahead = lambda c, n, t: n[2] < -.06 and c[2] < -1.55
    eye = rpoly([(.560, .400), (.800, .385), (.850, .440), (.820, .585), (.740, .625), (.600, .590), (.550, .470)], .045); slot = rrect(-1, .165, .52, .250, .03)
    s = cut(s, FRONT, [(eye, 'eye'), (eye.buffer(.009), 'gap'), (slot, 'm')], where=ahead); s = push(s, 'm', (0, 0, .09), 'gap'); s = push(s, 'eye', (0, -.004, .016), 'gap')
    s = cut(s, FRONT, [(disc(.640, .480, .050, 24), 'head'), (disc(.756, .488, .050, 24), 'head'), (disc(.640, .480, .060, 24), 'chrome'), (disc(.756, .488, .060, 24), 'chrome')], where=lambda c, n, t: t == 'eye').retag({'eye': 'soft', 'm': 'gap'}); s = cut(s, FRONT, [(sbox(-.01, 0, .012, 1), 'trim')], where=lambda c, n, t: t == 'gap' and c[1] < .25 and c[2] < -2)
    # ── tail: cut straight off. A dark mesh from side to side, and two little square lamps at each end of it
    aft = lambda c, n, t: n[2] > .3 and c[2] > 2.0
    open_ = rrect(-1, .585, .885, .775, .018); s = cut(s, FRONT, [(open_, 'net')], where=aft); s = push(s, 'net', (0, 0, -.030), 'gap')
    cells = [(rrect(.760, .625, .865, .735, .010), 'red'), (rrect(.630, .625, .735, .735, .010), 'red'), (rrect(.560, .625, .605, .735, .008), 'amber')]
    s = cut(s, FRONT, [(c.buffer(.009), 'chrome') for c, _ in cells[:2]] + [(sbox(-1, .600 + i * .033, .54, .607 + i * .033), 'soft') for i in range(6)], where=lambda c, n, t: t == 'net'); s = cut(s, FRONT, cells, where=lambda c, n, t: t in ('net', 'chrome') and c[2] > 2.0 and c[1] > .58).retag({'net': 'gap'})
    s = cut(s, FRONT, [(rpoly([(-1, -1), (.70, -1), (.66, .345), (-1, .345)], .015), 'trim')], where=lambda c, n, t: aft(c, n, t) and t.startswith('paint'))
    parts = [s, *extra, floor(plan, .14, (AF, AR), .36, inn=.55)]
    parts.append(sweep(plan, [0, .4, .8, 1, 1.25, 1.5, 1.75, 2, plan.tz(-1.78)], [(-.10, .0), (.012, -.012), (.030, -.002), (.010, .016), (-.05, .030)], 'trim', y=.100))
    parts.append(sweep(plan, [plan.tz(z) for z in np.linspace(-.92, .86, 6)], [(-.10, -.01), (.006, -.014), (.014, .006), (-.04, .030)], 'trim', y=.120))
    parts += [slab(rpoly([(1.85, .18), (2.22, .20), (2.22, .36), (1.85, .33)], .008), x, .010, 'trim') for x in (.08, .24, .42)]
    # ── the back of it all: louvres over the front wheels, the long flat deck
    base = Outline(curve((-.86, .440), (-.35, .560), (.3, .560), (.9, .470), (1.42, .340)), lambda x: -.88 + .34 * (x / .55) ** 2, lambda x: 1.42 - .16 * (x / .45) ** 2, .09, .16)
    top = sh.top([0, .15, .30, .40, .46, .52, .58, .64, .70, .78, .86, .95], [-2.24, -2.1, -1.95, -1.8, -1.63, -1.48, -1.34, -1.2, -1.04, -.9, -.75, -.55, -.3, 0, .3, .6, .9, 1.1, 1.28, 1.45, 1.6, 1.8, 2.05, 2.26], hole=base.polygon(.012).union(sbox(-1, -.80, .22, 1.20)))
    gill = [rpoly([(.700, -1.44 + i * .070), (.830, -1.44 + i * .070), (.830, -1.405 + i * .070), (.700, -1.405 + i * .070)], .006) for i in range(4)]
    bon = rpoly([(-1, -1.98), (.36, -1.94), (.40, -1.60), (.38, -1.00), (-1, -1.02)], .03); lid = rpoly([(-1, 1.49), (.86, 1.49), (.86, 2.14), (-1, 2.14)], .02)
    top = cut(top, TOP, [(g, 'gap') for g in gill] + [(rrect(.10, 1.62, .34, 1.90, .02), 'gr'), (bon, 'paint@3'), (lid, 'paint@5')], where=UP); top = cut(top, TOP, [(sbox(-1, 1.64 + i * .052, 1, 1.662 + i * .052), 'soft') for i in range(5)], where=lambda c, n, t: t == 'gr').retag({'gr': 'gap'}); parts.append(shut(top, (door, 'paint@1')))
    # ── the bubble
    roof = Outline(curve((-.2, .360), (.1, .400), (.48, .360)), lambda x: -.24 + .15 * (x / .4) ** 2, lambda x: .48 - .08 * (x / .4) ** 2, .07, .11)
    Rf = lambda x, z: curve((-.28, 1.030), (-.10, 1.072), (.12, 1.092), (.34, 1.082), (.52, 1.044))(z) - .060 * (abs(x) / .41) ** 2.3
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .014, Rf, lambda t: .046 if 2 < t < 3 else .036, lambda t: .050)
    wd = rpoly([(-.56, .750), (-.235, .965), (-.150, .996), (.260, 1.002), (.300, .745), (.20, .735)], .030); wq = rpoly([(.350, .760), (.315, 1.000), (.44, .975), (.70, .870), (.74, .815), (.68, .780)], .030)
    screen = rpoly([(-1, .675), (.420, .690), (.325, .995), (-1, 1.032)], .045); rear = rpoly([(-1, .845), (.385, .835), (.345, .985), (-1, 1.026)], .04)
    p, g = greenhouse(cab, [-.25, -.12, .02, .16, .28, .40, .50], [wd, wq], screen, rear, xs=(0, .1, .2, .28, .35, .41), extra=[(SIDE, [(rpoly([(-.9, .70), (-.62, .70), (-.24, .995), (-.16, 1.016), (.46, 1.016), (.82, .86), (.86, .76), (.80, .70)], .02), 'trim')], lambda c, n, t: n[0] > .4)], seal=.010); parts += p
    parts.append(total(rbox((0, 1.098, .18), (.150, .060, .20), .022, 'paint@6', taper=(.9, .9)), flat(rrect(-.052, -.016, .052, .016, .008), (0, 1.100, .078), 'gap', (0, 0, -1))))     # the engine's nostril
    # ── the blade: as wide as the car, standing on its own sides and two legs
    zW = 2.18; foil = [(-.20, .0), (-.11, .026), (.0, .038), (.080, .046), (.080, .032), (-.02, .008), (-.20, -.008)]; bl = Outline(lambda z: .905, lambda x: zW - 9, lambda x: zW, .01, .01)
    parts.append(sweep(bl, [4.02, 4.3, 4.6, 5], foil, 'soft', y=.985)); parts.append(slab(rpoly([(1.84, .78), (2.20, .78), (2.31, .94), (2.31, 1.075), (1.98, 1.045), (1.90, .94)], .025), .918, .016, 'paint@6'))
    parts.append(slab(rpoly([(1.96, .76), (2.12, .76), (2.18, .99), (2.04, .99)], .01), .300, .016, 'trim')); parts.append(flat(rrect(-.14, -.006, .14, .006, .003), (0, 1.022, zW + .084), 'high'))
    X = surface_x(s); parts += [mirror((.735, .900, -.86), (.15, .080, .09), 'paint@7', arm=.02), rbox((.720, .835, -.86), (.030, .10, .05), .008, 'trim'), rbox((X(.36, .62) + .002, .600, .36), (.014, .028, .10), .005, 'trim'),
              seat(.235, .10, y=.06, bucket=True, h=.60), rbox((0, .630, -.44), (.92, .12, .24), .04, 'cabin'), rbox((0, .46, .60), (1.0, .56, .06), .03, 'cabin'), rbox((0, .720, .84), (.84, .02, .42), .008, 'cabin'), rbox((0, .985, -.20), (.14, .034, .018), .012, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .455, 2.244), '湾岸 33', '19-91', kana='よ'), plate((0, .330, -2.262), '湾岸 33', '19-91', n=(0, .12, -1), kana='よ', w=.29, h=.145), driver(.235, .10, y=.075, wheel_z=-.50, wheel_y=.36), pipe(-.50, .290, 2.24, .060, .30), pipe(-.64, .290, 2.24, .060, .30),
                wiper((.02, .672, -.86), (.10, .880, -.56)))
    slow, fast = wheel(R, .232, .280, 'five', lip=.020, spokes='rim2', face='rim2')
    info = dict(axles=[AF, AR], track=[.782, .758], tyre=R, wide=[1, 1.06], size=[1.90, 1.10, 4.50], tail=[.812, .680, 2.22], head=[.700, .484, -2.02], exhaust=[[-.50, .290, 2.26], [-.64, .290, 2.26]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))
