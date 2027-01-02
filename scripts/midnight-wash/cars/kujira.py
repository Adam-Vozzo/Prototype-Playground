"""Kujira (whale): an American fastback from 1967 with somebody else's engine in it. A bonnet like a landing strip, one long slope from the roof to the tail, three upright lamps a side, and no bumpers left."""
from kit import *
from body import *
from parts import *
from box import *

AF, AR, R = -1.42, 1.36, .330
STANCE, TAIL = (0.74, 0.47), (0.560, 1.98)

def build():
    W = curve((-2.34, .770), (-1.9, .850), (-1.42, .895), (-.5, .880), (.4, .882), (1.36, .940), (1.9, .915), (2.42, .850))
    plan = Outline(W, lambda x: -2.34 + .07 * (x / .8) ** 2, lambda x: 2.40 - .06 * (x / .8) ** 2, .11, .12, .65)
    mid = curve((-2.36, .842), (-2.0, .876), (-1.42, .926), (-.75, .968), (-.2, .975), (.5, .968), (1.36, 1.010), (1.9, 1.022), (2.42, 1.000))
    def H(x, z):
        x = abs(x); return mid(z) - .040 * (x / .88) ** 3 + .016 * smooth(.42, .34, x) * (1 - smooth(-.98, -.80, z)) + .018 * bump(z, AR, .9) * smooth(.45, .78, x)
    side = curve((.15, .075), (.28, .034), (.42, .012), (.56, .006), (.70, .002), (.80, .0), (.83, .010), (1.0, .046))
    fl = lambda z, y: .026 * max(bump(z, AF, .62), bump(z, AR, .66)) * smooth(.16, .36, y) * (1 - smooth(.56, .76, y)) - .030 * bump(z, .10, .95) * bump(y, .50, .22)
    nose = curve((.14, .10), (.26, .05), (.36, .045), (.46, .075), (.60, .060), (.76, .015), (.84, .0)); tail = curve((.15, .15), (.30, .045), (.42, .010), (.52, .0), (.60, .045), (.74, .072), (.86, .046), (.95, .0), (1.02, .0))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .16), (3.4, .25))(t), lambda t: curve((0, .03), (2, .040), (3, .042), (3.6, .022), (5, .018))(t), fl)
    zs = [-2.02, -1.92, -1.83, -1.75, -1.67, -1.59, -1.50, -1.42, -1.34, -1.25, -1.17, -1.08, -1.0, -.8, -.5, -.1, .3, .6, .78, .88, .97, 1.05, 1.13, 1.22, 1.30, 1.38, 1.47, 1.55, 1.64, 1.73, 1.82, 1.95]
    s = sh.sides(plan.ts(5, 5, zs, 5, 5), [-1, -.1, 0, .12, .25, .38, .50, .60, .70, .78, .86, .93, 1, 1.35, 1.7, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .322, .368); extra.append(e)
    X = surface_x(s)
    door = rpoly([(-.66, .22), (.56, .22), (.66, .36), (.66, 1.3), (-.58, 1.3), (-.68, .82)], .03); gill = rpoly([(.745, .660), (.935, .705), (.945, .835), (.775, .805)], .018); gill2 = rpoly([(.745, .480), (.870, .505), (.905, .640), (.750, .600)], .018)
    s = cut(s, SIDE, [(gill, 'gill'), (gill2, 'gill'), (door, 'paint@1')], where=OUT); s = push(s, 'gill', (-.040, 0, 0), 'gap').retag({'gill': 'gap'})
    s = cut(s, SIDE, [(sbox(-5, -1, 5, .222), lambda t: 'trim' if t.startswith('paint') else t)])
    # ── nose: a mouth you could park in, one lamp at each end, two more inside it
    mouth = rpoly([(-1, .470), (.52, .470), (.565, .560), (.545, .745), (-1, .765)], .03); low_ = rrect(-1, .250, .52, .372, .03); ahead = lambda c, n, t: n[2] < -.3 and c[2] < -2.0
    s = cut(s, FRONT, [(mouth, 'm'), (disc(.675, .625, .098, 28), 'eye'), (low_, 'low'), (rrect(.60, .395, .74, .430, .010), 'amber')], where=ahead); s = push(s, 'm', (0, 0, .13), 'paint'); s = push(s, 'low', (0, 0, .07), 'gap'); s = push(s, 'eye', (0, 0, .050), 'trim')
    s = cut(s, FRONT, [(sbox(-1, .512 + i * .046, 1, .521 + i * .046), 'soft') for i in range(5)], where=lambda c, n, t: t == 'm').retag({'m': 'gap', 'low': 'gap', 'eye': 'trim'})
    zl = -2.34 + .07 * (.675 / .8) ** 2 + .062; lens = lambda r, tag: total(lathe([(.045, r), (-.006, r), (-.014, r * .92), (-.006, r * .82)], 22, 'chrome', 'z'), lathe([(-.028, 0), (-.022, r * .5), (-.004, r * .84)], 18, tag, 'z'))
    parts = [*extra, floor(plan, .20, (AF, AR), .368), lens(.092, 'head').move((.675, .625, zl - .012)), lens(.066, 'fog').move((.325, .625, -2.255))]
    # ── tail: hollowed out, three upright bars a side, a cap in the middle
    aft = lambda c, n, t: n[2] > .2 and c[2] > 1.9; bars = [rrect(.372 + i * .143, .608, .486 + i * .143, .836, .012) for i in range(3)]
    s = cut(s, FRONT, [(b, 'bar') for b in bars] + [(b.buffer(.012), 'chrome') for b in bars] + [(line([(-1, .560), (1, .560)], .008), 'gap')], where=aft); s = push(s, 'bar', (0, 0, -.016), 'gap')
    s = cut(s, FRONT, [(b.buffer(-.010), 'red') for b in bars], where=lambda c, n, t: t == 'bar').retag({'bar': 'reddark'}); parts.insert(0, s)
    capz = 2.40 - .072; parts.append(total(lathe([(-.02, .098), (.014, .098), (.024, .088), (.016, .078), (.016, .0)], 26, ['chrome', 'chrome', 'chrome', 'trim'], 'z'), lathe([(.018, .046), (.030, .038), (.032, 0)], 16, 'chrome', 'z')).move((0, .716, capz)))
    chin = [0, .5, 1, 1.3, 1.6, 2, plan.tz(-1.86)]; parts.append(sweep(plan, chin, [(-.08, .0), (.012, -.012), (.030, .0), (.008, .030), (-.05, .085)], 'trim', y=.150))
    # ── bonnet with a scoop, and a boot that's hardly there
    base = Outline(curve((-.85, .660), (-.4, .712), (.5, .722), (1.2, .680), (2.02, .560)), lambda x: -.84 + .17 * (x / .7) ** 2, lambda x: 2.05 - .12 * (x / .55) ** 2, .07, .14)
    top = sh.top([0, .17, .28, .36, .44, .55, .66, .74, .80, .87], [-2.36, -2.24, -2.0, -1.75, -1.55, -1.42, -1.25, -1.05, -.9, -.75, -.4, .1, .6, 1.0, 1.36, 1.7, 1.95, 2.1, 2.25, 2.44], hole=base.polygon(.012).union(sbox(-1, -.80, .3, 1.8)))
    bon = rpoly([(-1, -2.26), (.66, -2.20), (.73, -1.9), (.735, -.80), (.62, -.84), (-1, -.95)], .015); boot = rpoly([(-1, 2.075), (.56, 2.010), (.66, 2.06), (.70, 2.2), (.70, 3), (-1, 3)], .015)
    top = cut(top, TOP, [(rpoly([(.30, -.965), (.50, -.945), (.50, -.90), (.30, -.92)], .006), 'gap'), (bon, 'paint@3'), (boot, 'paint@5')], where=UP); parts.append(shut(top, (door, 'paint@1')))
    parts.append(scoop(H, .200, -1.72, -1.02, .070))
    # ── one line from the roof to the tail
    roof = Outline(curve((-.2, .530), (.2, .560), (.8, .530)), lambda x: -.235 + .09 * (x / .5) ** 2, lambda x: .74 - .05 * (x / .5) ** 2, .07, .10)
    Rf = lambda x, z: curve((-.26, 1.268), (-.05, 1.304), (.22, 1.318), (.5, 1.306), (.78, 1.268))(z) - .034 * (abs(x) / .55) ** 2.3
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .014, Rf, lambda t: .020 if t < 3 else .030, lambda t: .042)
    wd = rpoly([(-.62, .990), (-.245, 1.205), (-.16, 1.232), (.440, 1.240), (.500, 1.000)], .018); slats = [rpoly([(.625 + i * .125, 1.062), (.590 + i * .125, 1.190 - i * .022), (.652 + i * .125, 1.184 - i * .022), (.687 + i * .125, 1.062)], .006) for i in range(3)]
    screen = rpoly([(-1, .992), (.625, .988), (.480, 1.236), (-1, 1.256)], .025); rear = rpoly([(-1, 1.052), (.455, 1.046), (.420, 1.232), (-1, 1.252)], .025)
    p, g = greenhouse(cab, [-.22, -.08, .08, .25, .42, .58, .72], [wd], screen, rear, xs=(0, .15, .3, .42, .5, .6), extra=[(SIDE, [(q, 'gap') for q in slats], FLA)], seals='chrome', seal=.009); parts += p
    # ── a lip like a whale's tail
    parts.append(sweep(plan, [3.3, 3.55, 3.8, 4, 4.5, 5], [(-.16, -.010), (-.07, .020), (.010, .058), (.018, .046), (-.012, -.024)], 'paint@6', y=.990))
    parts += [mirror((.800, .962, -.52), (.13, .085, .08), 'chrome', arm=.035), handle(.47, .770, X(.47, .770), 'chrome', .15), seat(.36, .40, y=.24, h=.60), rbox((0, .50, 1.02), (1.2, .12, .40), .04, 'seat'), rbox((0, .66, 1.24), (1.16, .34, .12), .05, 'seat', rot=[('x', -.45)]), rbox((0, .845, -.48), (1.36, .18, .36), .05, 'cabin'), rbox((0, .88, 1.62), (1.0, .02, .62), .008, 'cabin'), rbox((0, 1.215, -.17), (.20, .05, .02), .015, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .445, 2.404), '湾岸 33', '19-67', kana='く'), plate((0, .310, -2.305), '湾岸 33', '19-67', n=(0, 0, -1), kana='く', w=.30, h=.14), driver(.36, .40, y=.225, wheel_y=.46), *[pipe(d * .46, .235, 2.43, .056, .26) for d in (-1, 1)],
                wiper((-.30, .985, -.86), (.20, 1.030, -.76)), wiper((.22, .982, -.85), (.60, 1.030, -.70)))
    slow, fast = wheel(R, .198, .215, 'five', lip=.045, spokes='rim2', face='rim')
    info = dict(axles=[AF, AR], track=[.790, .822], tyre=R, wide=[1.05, 1.14], size=[1.88, 1.320, 4.74], tail=[.572, .722, 2.34], head=[.675, .625, -2.27], exhaust=[[d * .46, .235, 2.45] for d in (-1, 1)])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))
