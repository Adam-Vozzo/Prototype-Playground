"""Tsuru (crane): a grand tourer from 1967. A bonnet as long as a poem, a small round cabin far back, a lid in the flank behind each front wheel, and round lamps in chrome, two and two."""
from kit import *
from body import *
from parts import *
from box import *

AF, AR, R = -1.21, 1.13, .312
STANCE, TAIL = (.80, .46), (.448, 1.42)

def build():
    W = curve((-2.08, .600), (-1.75, .715), (-1.21, .775), (-.55, .758), (.3, .765), (1.13, .792), (1.6, .752), (2.08, .630))
    plan = Outline(W, lambda x: -2.10 + .22 * (abs(x) / .7) ** 2.2, lambda x: 2.06 - .17 * (abs(x) / .72) ** 2.2, .25, .22, .62)
    mid = curve((-2.12, .520), (-1.9, .580), (-1.5, .655), (-1.0, .725), (-.5, .772), (0, .790), (.6, .805), (1.1, .822), (1.55, .800), (1.85, .755), (2.08, .700))
    def H(x, z):     # wings that swell over each wheel, and a low spine up the bonnet
        x = abs(x); return mid(z) + .082 * bump(z, AF - .02, .80) * bump(x, .590, .30) + .060 * bump(z, AR, .66) * bump(x, .66, .32) + .016 * smooth(.20, .10, x) * smooth(-2.0, -1.6, z) * (1 - smooth(-.72, -.50, z)) - .040 * (x / .78) ** 4
    side = curve((.15, .080), (.28, .030), (.42, .004), (.52, .0), (.64, .014), (.76, .046), (.90, .10))
    fl = lambda z, y: .016 * max(bump(z, AF, .54), 1.2 * bump(z, AR, .56)) * smooth(.15, .38, y) - .012 * bump(z, -.1, .8) * bump(y, .40, .22)
    nose = curve((.15, .13), (.26, .04), (.38, .0), (.48, .012), (.58, .060), (.70, .16)); tail = curve((.16, .17), (.30, .06), (.45, .006), (.56, .0), (.66, .022), (.80, .09))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .15), (3.4, .22))(t), lambda t: curve((0, .05), (1, .075), (2, .085), (3, .085), (3.6, .07), (5, .05))(t), fl)
    zs = [-1.84, -1.73, -1.62, -1.52, -1.43, -1.35, -1.28, -1.21, -1.14, -1.07, -.99, -.90, -.79, -.6, -.3, 0, .3, .5, .66, .75, .83, .91, .99, 1.06, 1.13, 1.20, 1.28, 1.36, 1.45, 1.55, 1.67, 1.80]
    s = sh.sides(plan.ts(6, 7, zs, 7, 6), [-1, -.1, 0, .1, .22, .36, .5, .62, .74, .87, 1, 1.25, 1.5, 1.75, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .304, .342, inn=.45); extra.append(e)
    door = rpoly([(-.22, .215), (.60, .215), (.72, .46), (.74, 1.3), (-.14, 1.3), (-.25, .70)], .06); box_ = rpoly([(-.80, .345), (-.42, .345), (-.42, .655), (-.77, .655)], .035)
    s = cut(s, SIDE, [(door, 'paint@1'), (box_, 'paint@4'), (rrect(-.470, .49, -.450, .53, .006), 'chrome'), (disc(1.52, .675, .045, 20), 'paint@6')], where=OUT)
    s = cut(s, SIDE, [(sbox(-5, -1, 5, .215), lambda t: 'trim' if t.startswith('paint') else t), (sbox(-.84, .232, .76, .250), lambda t: 'chrome' if t.startswith('paint') else t)], where=OUT)
    # ── nose: a small mouth with a bar through it, and a driving lamp behind glass at each side
    ahead = lambda c, n, t: n[2] < -.10 and c[2] < -1.5
    mouth = rpoly([(-1, .300), (.225, .300), (.270, .345), (.255, .420), (-1, .435)], .03); eye = rpoly([(.335, .330), (.600, .350), (.625, .400), (.600, .490), (.345, .485)], .030)
    s = cut(s, FRONT, [(mouth, 'm'), (mouth.buffer(.010), 'chrome'), (eye, 'eye'), (eye.buffer(.010), 'chrome'), (rrect(.43, .245, .56, .290, .016), 'amber')], where=ahead); s = push(s, 'm', (0, 0, .07), 'gap'); s = push(s, 'eye', (0, 0, .030), 'gap')
    s = cut(s, FRONT, [(sbox(-1, .362, .3, .374), 'chrome')], where=lambda c, n, t: t == 'm'); s = cut(s, FRONT, [(rrect(.360, .356, .580, .466, .022), 'head')], where=lambda c, n, t: t == 'eye').retag({'m': 'gap', 'eye': 'chrome'})
    # ── tail: two round lamps a side, each in its own chrome cup
    aft = lambda c, n, t: n[2] > .15 and c[2] > 1.6 and t.startswith('paint'); L_ = [(.522, .590), (.372, .598)]
    s = cut(s, FRONT, [(disc(x, y, .070, 28), 'cup') for x, y in L_] + [(rpoly([(-1, .420), (.215, .420), (.215, .600), (-1, .600)], .02), 'well'), (disc(.452, .505, .020, 14), 'reddim')], where=aft); s = push(s, 'well', (0, 0, -.016), 'chrome').retag({'well': 'trim'})
    ns = (0, 0, 1); zl = lambda x, y: 2.06 - .17 * (x / .72) ** 2.2 - tail(y)
    s = s.retag({'cup': 'gap'}); parts = [s, *extra, floor(plan, .19, (AF, AR), .35)]
    for x, y in L_:
        yaw = lambda q, a=.44 if x > .45 else .20: q.turn('y', a)     # each looks the way the tail curves there
        parts += [yaw(total(lathe([(-.05, .070), (.022, .070), (.032, .064), (.026, .056), (.010, .054)], 24, 'chrome', 'z'), lathe([(.010, .054), (.020, .044), (.026, .030)], 20, 'red', 'z'), lathe([(.026, .030), (.027, .022)], 18, 'reddark', 'z'), lathe([(.027, .022), (.030, .0)], 14, 'red', 'z'))).move((x, y, zl(x, y) - (.016 if x > .45 else .006)))]
    # ── bumpers: two small chrome moustaches in front, two behind, and nothing in the middle
    bar = [(-.03, .0), (.022, .002), (.034, .016), (.034, .040), (.022, .054), (-.03, .056)]
    parts += [sweep(plan, [.62, .8, 1, 1.25, 1.5, 1.75, 2, plan.tz(-1.72)], bar, 'chrome', y=.300), sweep(plan, [plan.tz(1.66), 3, 3.25, 3.5, 3.75, 4, 4.2, 4.40], bar, 'chrome', y=.395)]
    parts.append(sweep(plan, [0, .5, 1, 1.3, 1.6, 2, plan.tz(-1.64)], [(-.08, .0), (-.016, -.008), (.0, .002), (-.014, .022), (-.07, .04)], 'trim', y=.150))
    # ── bonnet, and the tail it all runs down to
    base = Outline(curve((-.25, .560), (.08, .612), (.58, .622), (1.08, .560), (1.53, .400)), lambda x: -.25 + .22 * (x / .6) ** 2, lambda x: 1.55 - .22 * (x / .45) ** 2, .07, .15)
    top = sh.top([0, .08, .15, .22, .32, .42, .50, .58, .66, .74, .80], [-2.12, -2.0, -1.88, -1.72, -1.55, -1.38, -1.21, -1.04, -.88, -.72, -.55, -.40, -.28, -.1, .2, .6, .9, 1.13, 1.3, 1.45, 1.6, 1.75, 1.9, 2.08], hole=base.polygon(.012).union(sbox(-1, -.19, .25, 1.32)))
    bon = rpoly([(-1, -1.90), (.34, -1.85), (.52, -1.55), (.58, -.52), (.50, -.27), (-1, -.37)], .05); lid = rpoly([(-1, 1.50), (.36, 1.43), (.48, 1.47), (.46, 1.92), (-1, 1.94)], .03)
    top = cut(top, TOP, [(rpoly([(.20, -.510), (.44, -.485), (.44, -.455), (.20, -.480)], .005), 'gap'), (bon, 'paint@3'), (lid, 'paint@5')], where=UP); parts.append(shut(top, (door, 'paint@1')))
    # ── cabin: a little glass egg, far back
    roof = Outline(curve((.29, .400), (.54, .428), (.94, .390)), lambda x: .27 + .11 * (x / .43) ** 2, lambda x: .89 - .09 * (x / .43) ** 2, .07, .12)
    Rf = lambda x, z: curve((.12, 1.128), (.26, 1.160), (.46, 1.176), (.66, 1.162), (.86, 1.118))(z - .09) - .052 * (abs(x) / .43) ** 2.3
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .012, Rf, lambda t: .030, lambda t: .050)
    wd = rpoly([(-0.010, .842), (0.305, 1.062), (0.375, 1.090), (0.690, 1.092), (0.730, .855)], .026); wq = rpoly([(0.780, .862), (0.745, 1.088), (0.870, 1.064), (1.090, .950), (1.150, .905), (1.090, .880)], .030)
    screen = rpoly([(-1, .815), (.500, .825), (.366, 1.092), (-1, 1.120)], .035); rear = rpoly([(-1, .910), (.395, .902), (.350, 1.066), (-1, 1.108)], .04)
    p, g = greenhouse(cab, [.25, .37, .49, .61, .73, .83, .93], [wd, wq], screen, rear, xs=(0, .1, .2, .29, .36, .44), seals='chrome', seal=.009); parts += p
    X = surface_x(s); m = total(lathe([(-.05, .0), (-.045, .030), (-.01, .048), (.03, .052), (.034, .046)], 16, 'chrome', 'z'), lathe([(.034, .046), (.034, 0)], 16, 'glass', 'z', smooth_=False), tube([(0, -.03, -.01), (0, -.13, .01)], .012, 5, 'chrome'), lathe([(0, .028), (.014, .020), (.018, 0)], 10, 'chrome', 'y').move((0, -.130, .01))).move((.630, .940, -.98)); parts.append(m)
    parts += [handle(.50, .640, X(.50, .640), 'chrome', .12), seat(.30, .52, y=.16, bucket=True, h=.58), rbox((0, .70, .03), (1.14, .13, .26), .04, 'wood'), rbox((0, .52, .98), (1.0, .30, .40), .05, 'cabin'), rbox((0, .775, 1.14), (.84, .02, .30), .008, 'cabin'), rbox((0, 1.085, .34), (.15, .038, .018), .012, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .505, 2.058), '湾岸 3', '19-67', kana='つ'), plate((0, .255, -2.075), '湾岸 3', '19-67', n=(0, 0, -1), kana='つ', w=.29, h=.145), driver(.30, .52, y=.155, wheel_z=-.44, wheel_y=.40), pipe(-.07, .225, 2.08, .036), pipe(.07, .225, 2.08, .036),
                wiper((-.26, .815, -.27), (.16, .875, -.13)), wiper((.16, .815, -.25), (.46, .875, .01)))
    slow, fast = wheel(R, .196, .182, 'eight', lip=.026, spokes='rim', face='rim')
    info = dict(axles=[AF, AR], track=[.700, .712], tyre=R, wide=[1, 1.08], size=[1.62, 1.18, 4.16], tail=[.522, .590, 2.00], head=[.470, .412, -2.00], exhaust=[[-.07, .225, 2.10], [.07, .225, 2.10]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))
