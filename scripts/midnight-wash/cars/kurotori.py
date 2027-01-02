"""Kurotori (black bird): the engine hangs out behind the back wheels, about 1990. Two round lamps on tall wings, a back that slopes all the way down, hips like a wrestler, and a wing like a tea tray."""
from kit import *
from body import *
from parts import *
from box import *

AF, AR, R = -1.24, 1.07, .318
STANCE, TAIL, OWN = (.74, .48), (.640, 1.52), ('gt',)

def build():
    W = curve((-2.06, .700), (-1.75, .800), (-1.24, .838), (-.5, .806), (.2, .818), (.65, .868), (1.07, .898), (1.5, .880), (1.9, .800), (2.13, .700))
    plan = Outline(W, lambda x: -2.06 + .24 * (abs(x) / .75) ** 2.2, lambda x: 2.12 - .20 * (abs(x) / .78) ** 2.2, .24, .24, .62)
    mid = curve((-2.08, .585), (-1.9, .640), (-1.5, .715), (-1.0, .810), (-.65, .880), (-.2, .905), (.6, .915), (1.1, .910), (1.5, .890), (1.85, .850), (2.13, .790))
    def H(x, z):     # the wings stand over the bonnet like two arms; behind, everything rolls down and out over the wheels
        x = abs(x); return mid(z) + .125 * curve((-2.1, .78), (-1.75, 1), (-1.3, .78), (-.8, .22), (-.55, 0))(z) * bump(x, .625, .27) - .050 * smooth(.50, .86, x) * smooth(-.7, -.2, z) - .020 * smooth(.3, .9, x)
    side = curve((.14, .085), (.28, .035), (.44, .006), (.56, .0), (.68, .010), (.80, .040), (.95, .085))
    fl = lambda z, y: .020 * bump(z, AF, .56) * smooth(.15, .4, y) - .012 * bump(z, -.25, .6) * bump(y, .5, .25)
    nose = curve((.13, .10), (.20, .02), (.32, .0), (.46, .006), (.54, .050), (.64, .100), (.78, .185)); tail = curve((.15, .17), (.28, .05), (.42, .0), (.60, .006), (.640, .034), (.78, .060), (.90, .13))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .15), (3.4, .22))(t), lambda t: curve((0, .06), (1, .075), (2, .085), (3, .10), (3.6, .09), (5, .07))(t), fl)
    zs = [-1.83, -1.73, -1.63, -1.54, -1.45, -1.38, -1.31, -1.24, -1.17, -1.10, -1.02, -.93, -.82, -.6, -.3, 0, .25, .45, .6, .68, .76, .84, .92, 1.0, 1.07, 1.14, 1.22, 1.30, 1.38, 1.48, 1.60, 1.74]
    s = sh.sides(plan.ts(6, 7, zs, 7, 6), [-1, -.1, 0, .1, .22, .36, .5, .62, .74, .87, 1, 1.25, 1.5, 1.75, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .310, .350); extra.append(e)
    door = rpoly([(-.62, .205), (.36, .205), (.54, .50), (.56, 1.3), (-.50, 1.3), (-.64, .76)], .05)
    s = cut(s, SIDE, [(door, 'paint@1'), (disc(-1.02, .70, .058, 20), 'paint@6')], where=OUT)
    s = cut(s, SIDE, [(sbox(-5, -1, 5, .205), lambda t: 'trim' if t.startswith('paint') else t), (sbox(-.86, .255, .66, .285), lambda t: 'trim' if t.startswith('paint') else t)], where=OUT)
    # ── nose: a round lamp at the end of each wing, a plain bumper on a black bellows
    ahead = lambda c, n, t: n[2] < -.08 and c[2] < -1.5; cx, cy, r = .610, .660, .108
    s = cut(s, FRONT, [(disc(cx, cy, r, 34), 'lamp')], where=lambda c, n, t: ahead(c, n, t) and c[1] > .5); s = tray(s, ['lamp'], .008, 'gap')
    s = cut(s, FRONT, [(disc(cx, cy - .004, .058, 24), 'head'), (disc(cx, cy, .088, 30), 'clear')], where=lambda c, n, t: t == 'lamp').retag({'lamp': 'chrome'})
    s = cut(s, FRONT, [(line([(-1, .512), (1, .512)], .018), 'trim'), (rrect(.455, .370, .735, .445, .020), 'ind'), (rrect(-1, .225, .36, .305, .018), 'm'), (rrect(.50, .220, .70, .295, .015), 'm')], where=ahead); s = push(s, 'm', (0, 0, .06), 'gap'); s = push(s, 'ind', (0, 0, .010), 'gap')
    s = cut(s, FRONT, [(sbox(.600, 0, 1, 1), 'amber')], where=lambda c, n, t: t == 'ind').retag({'m': 'gap', 'ind': 'fog'})
    # ── tail: one band of red from hip to hip, lit at both ends, over a fat bumper
    back = lambda c, n, t: n[1] < .8 and c[2] > 1.45 and t.startswith('paint'); y0, y1 = .662, .768
    s = wrap(s, [(sbox(-1, y0, 1, y1), 'band')], [(rpoly([(1.66, y1), (1.72, y0), (9, y0), (9, y1)], .010), 'band')], back); s = tray(s, ['band'], .008, 'gap'); g_ = lambda a, b: rrect(a, y0 + .008, b, y1 - .008, .006)
    s = wrap(s, [(g_(.475, .595), 'red'), (sbox(.601, y0 + .008, 1, y1 - .008), 'red'), (g_(.370, .469), 'clear'), (g_(-1, .364), 'reddim')], [(sbox(1.755, y0 + .008, 9, y1 - .008), 'red'), (sbox(1.680, y0 + .008, 1.749, y1 - .008), 'amber')], lambda c, n, t: t == 'band').retag({'band': 'gap'})
    s = wrap(s, [(sbox(-1, .632, 1, .650), 'trim')], [(sbox(1.56, .632, 9, .650), 'trim')], back)
    s = cut(s, FRONT, [(rrect(.245, .405, .300, .560, .010), 'trim'), (sbox(-1, -1, 1, .30), 'trim')], where=lambda c, n, t: BEHIND(c, n, t) and c[2] > 1.7 and t.startswith('paint'))
    parts = [s, *extra, floor(plan, .18, (AF, AR), .36)]
    parts.append(sweep(plan, [0, .4, .8, 1, 1.25, 1.5, 1.75, 2, plan.tz(-1.67)], [(-.07, .0), (.004, -.014), (.022, -.002), (.004, .020), (-.05, .045)], 'trim', y=.128))
    parts.append(sweep(plan, [plan.tz(z) for z in np.linspace(-.84, .68, 6)], [(-.07, -.01), (-.016, -.016), (-.006, .03), (-.05, .085)], 'paint@8', y=.145))
    # ── bonnet between the wings, and the lid at the back
    base = Outline(curve((-.72, .600), (-.3, .672), (.4, .690), (.9, .640), (1.40, .520)), lambda x: -.72 + .22 * (x / .66) ** 2, lambda x: 1.44 - .18 * (x / .55) ** 2, .07, .16)
    top = sh.top([0, .14, .26, .36, .43, .50, .56, .62, .68, .75, .82, .90], [-2.08, -1.97, -1.85, -1.7, -1.5, -1.24, -1.05, -.9, -.78, -.68, -.4, 0, .4, .8, 1.1, 1.3, 1.45, 1.6, 1.75, 1.9, 2.02, 2.13], hole=base.polygon(.012).union(sbox(-1, -.68, .3, 1.20)))
    bon = rpoly([(-1, -1.96), (.34, -1.92), (.46, -1.72), (.56, -.84), (.50, -.66), (-1, -.80)], .04); lid = rpoly([(-1, 1.40), (.40, 1.34), (.56, 1.40), (.54, 2.00), (.42, 2.6), (-1, 2.6)], .03)
    top = cut(top, TOP, [(rpoly([(-1, -.865), (.30, -.830), (.30, -.795), (-1, -.830)], .004), 'gap'), (bon, 'paint@3'), (lid, 'paint@5')], where=UP); parts.append(shut(top, (door, 'paint@1')))
    # ── cabin: a round little turret that runs on down to the tail
    roof = Outline(curve((0, .470), (.3, .492), (.62, .460)), lambda x: -.06 + .11 * (x / .48) ** 2, lambda x: .60 - .07 * (x / .48) ** 2, .06, .11)
    Rf = lambda x, z: curve((-.10, 1.236), (.06, 1.270), (.28, 1.286), (.46, 1.274), (.64, 1.232))(z) - .050 * (abs(x) / .49) ** 2.4
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .012, Rf, lambda t: .026, lambda t: .046)
    wd = rpoly([(-.43, .935), (-.03, 1.168), (.04, 1.196), (.42, 1.200), (.46, .950)], .022); wq = rpoly([(.515, .955), (.480, 1.198), (.62, 1.168), (.90, 1.030), (.96, .985), (.90, .965)], .030)
    screen = rpoly([(-1, .922), (.560, .925), (.418, 1.196), (-1, 1.226)], .03); rear = rpoly([(-1, 1.000), (.450, .990), (.405, 1.172), (-1, 1.216)], .035)
    p, g = greenhouse(cab, [-.08, .06, .2, .36, .48, .56, .64], [wd, wq], screen, rear, xs=(0, .12, .24, .34, .42, .5)); parts += p
    # ── the tea tray: a flat blade with a rubber rim turned up all round, on a black skirt
    tr = Outline(lambda z: .640, lambda x: 1.44, lambda x: 2.10 - .05 * (x / .6) ** 2, .10, .12, .6); yt = .990; ty = lambda z: yt + .030 * smooth(1.5, 2.1, z)
    deck_ = cut(field(lambda x, z: ty(z), [0, .2, .4, .6, .7], [1.40, 1.6, 1.8, 1.95, 2.12], 'paint@6'), TOP, [(rrect(-1, 1.56, .40, 1.90, .03), 'gr')], keep=tr.polygon()); deck_ = cut(deck_, TOP, [(sbox(-1, 1.59 + i * .055, 1, 1.612 + i * .055), 'soft') for i in range(6)], where=lambda c, n, t: t == 'gr').retag({'gr': 'gap'})
    under_ = cut(field(lambda x, z: ty(z) - .035, [0, .35, .7], [1.40, 1.75, 2.12], 'trim'), TOP, [], keep=tr.polygon()).flip(); loop = [2.0, 2.15, 2.5, 2.85, 3, 3.25, 3.5, 3.75, 4, 4.5, 5]
    parts += [deck_, under_, sweep(tr, loop, [(-.02, -.040), (.014, -.030), (.026, .012), (.020, .042), (.004, .044), (-.010, .004)], 'trim', y=lambda t: yt + .030 * smooth(2.1, 3.1, t)), rbox((0, .920, 1.72), (1.02, .17, .50), .05, 'trim', taper=(1.1, 1.1))]
    parts.append(flat(rrect(-.13, -.006, .13, .006, .003), (0, yt + .036, 2.128), 'high'))
    X = surface_x(s); parts += [mirror((.735, .925, -.44), (.16, .110, .1), 'paint@7', arm=.035), handle(.34, .735, X(.34, .735), 'paint@7', .13),
              seat(.34, .22, y=.25, bucket=True, h=.64), rbox((0, .48, .82), (1.0, .12, .34), .04, 'seat'), rbox((0, .68, 1.00), (1.0, .36, .11), .05, 'seat', rot=[('x', -.35)]), rbox((0, .79, -.36), (1.25, .16, .32), .05, 'cabin'), rbox((0, .855, 1.16), (.90, .02, .28), .008, 'cabin'), rbox((0, 1.180, -.02), (.19, .05, .02), .015, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .485, 2.140), '湾岸 33', '00-90', kana='く'), plate((0, .400, -2.078), '湾岸 33', '00-90', n=(0, 0, -1), kana='く', w=.31, h=.155), driver(.34, .22, y=.255, wheel_y=.48), pipe(-.44, .235, 2.10, .062, .30, squash=.8), pipe(.44, .235, 2.10, .062, .30, squash=.8),
                wiper((-.34, .905, -.68), (.18, .970, -.56)), wiper((.20, .902, -.67), (.54, .970, -.44)))
    slow, fast = wheel(R, .216, .235, 'five', lip=.030, spokes='rim', face='rim')
    info = dict(axles=[AF, AR], track=[.752, .785], tyre=R, wide=[1, 1.16], size=[1.81, 1.29, 4.24], tail=[.60, .715, 2.02], head=[.610, .658, -1.90], exhaust=[[-.44, .245, 2.12], [.44, .245, 2.12]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))
