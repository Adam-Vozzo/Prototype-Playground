"""Hien (flying swallow): a sheet of paper folded into a wedge, about 1986. The engine is behind the seats, under slats, between two sails that run from the roof to the tail."""
from kit import *
from body import *
from parts import *
from box import *

AF, AR, R = -1.17, 1.15, .300
STANCE, TAIL = (.74, .46), (.560, 1.06)

def build():
    W = curve((-1.98, .755), (-1.6, .790), (-1.17, .802), (0, .806), (1.15, .812), (1.7, .800), (1.98, .785))
    plan = Outline(W, lambda x: -1.98 + .10 * (x / .76) ** 2, lambda x: 1.97 - .03 * (x / .78) ** 2, .10, .06, .7)
    mid = curve((-2.0, .560), (-1.8, .610), (-1.17, .742), (-.72, .838), (-.3, .866), (.5, .890), (1.1, .918), (1.97, .962))
    def H(x, z): x = abs(x); return mid(z) - .016 * (x / .8) ** 3
    side = curve((.15, .060), (.34, .020), (.50, .006), (.575, .0), (.60, .004), (.95, .070))
    fl = lambda z, y: .020 * max(bump(z, AF, .52), bump(z, AR, .54)) * smooth(.18, .38, y) * (1 - smooth(.52, .60, y))
    nose = curve((.15, .09), (.28, .02), (.36, .0), (.48, .004), (.52, .022), (.62, .05)); tail = curve((.16, .10), (.32, .02), (.44, .0), (.560, .004), (.58, .020), (.95, .028))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .15), (3.4, .23))(t), lambda t: .014, fl)
    zs = [-1.72, -1.63, -1.54, -1.46, -1.38, -1.31, -1.24, -1.17, -1.10, -1.03, -.96, -.88, -.79, -.6, -.3, 0, .3, .52, .66, .76, .86, .95, 1.01, 1.08, 1.15, 1.22, 1.29, 1.36, 1.44, 1.53, 1.64, 1.78]
    s = sh.sides(plan.ts(4, 4, zs, 4, 4), [-1, -.1, 0, .12, .25, .40, .52, .58, .64, .78, .90, 1, 1.5, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .292, .332, flat_=.97); extra.append(e)
    door = rpoly([(-.66, .205), (.36, .205), (.47, .36), (.47, 1.3), (-.56, 1.3), (-.68, .78)], .03); duct = rpoly([(.60, .660), (.80, .680), (.82, .845), (.66, .840)], .012)
    s = cut(s, SIDE, [(duct, 'duct'), (door, 'paint@1')], where=OUT); s = push(s, 'duct', (-.035, 0, 0), 'gap'); s = cut(s, SIDE, [(sbox(-1, .69 + i * .038, 2, .70 + i * .038), 'soft') for i in range(4)], where=lambda c, n, t: t == 'duct').retag({'duct': 'gap'})
    s = cut(s, SIDE, [(rrect(1.50, .745, 1.61, .835, .012), 'paint@6'), (sbox(-9, .560, 9, .590), 'trim'), (rrect(-1.80, .46, -1.66, .50, .006), 'amber'), (rrect(1.72, .47, 1.84, .51, .006), 'reddim')], where=OUT)
    s = cut(s, SIDE, [(sbox(-5, -1, 5, .215), lambda t: 'trim' if t.startswith('paint') else t)])
    # ── nose: nothing but a fold, a slot for lamps and a black bumper strip
    ahead = lambda c, n, t: n[2] < -.10 and c[2] < -1.6 and n[1] < .8
    band = sbox(-1, .395, 1, .505); mouth = rrect(-1, .215, .44, .330, .014)
    s = cut(s, FRONT, [(band, 'trim'), (mouth, 'm')], where=ahead); s = push(s, 'm', (0, 0, .07), 'gap').retag({'m': 'gap'})
    s = cut(s, FRONT, [(rrect(.50, .415, .735, .485, .008), 'amber'), (rrect(.27, .420, .44, .480, .008), 'fog')], where=lambda c, n, t: t == 'trim' and n[2] < -.3 and .39 < c[1] < .51)
    # ── tail: a flat black face, edge to edge, with a long slab of red ruled across each end
    aft = lambda c, n, t: n[2] > .2 and n[1] < .8 and c[2] > 1.75
    face = rrect(-1, .640, .745, .872, .010); s = cut(s, FRONT, [(face, 'face')], where=aft); s = push(s, 'face', (0, 0, -.018), 'gap')
    cells = [(rrect(.245, .662, .565, .850, .006), 'red'), (rrect(.575, .662, .655, .850, .006), 'amber'), (rrect(.665, .662, .735, .850, .006), 'red')]
    s = cut(s, FRONT, [(sbox(.24, .662 + .047 * i - .003, .74, .662 + .047 * i + .003), 'gap') for i in range(1, 4)] + cells + [(rrect(.175, .662, .235, .850, .006), 'clear')], where=lambda c, n, t: t == 'face').retag({'face': 'gap'})
    s = cut(s, FRONT, [(rrect(-1, .375, .735, .545, .012), 'trim')], where=aft); s = cut(s, FRONT, [(sbox(-1, -1, 1, .30), 'trim')], where=lambda c, n, t: aft(c, n, t) and t.startswith('paint'))
    parts = [s, *extra, floor(plan, .19, (AF, AR), .34)]
    parts.append(sweep(plan, [0, .5, 1, 1.3, 1.6, 2, plan.tz(-1.52)], [(-.07, .0), (.002, -.012), (.018, .0), (.004, .024), (-.04, .07)], 'trim', y=.135))
    parts.append(sweep(plan, [plan.tz(z) for z in np.linspace(-.81, .79, 5)], [(-.05, -.02), (.004, -.02), (.012, .02), (-.02, .075)], 'trim', y=.150))
    # ── lid, and what hides the engine: slats from the back window to the tail
    base = Outline(curve((-.72, .640), (-.3, .690), (.5, .695), (.86, .685)), lambda x: -.74 + .12 * (x / .66) ** 2, lambda x: .80, .05, .03)
    top = sh.top([0, .15, .30, .42, .52, .60, .70, .80], [-1.99, -1.9, -1.72, -1.5, -1.17, -.9, -.76, -.5, 0, .5, .78, .95, 1.1, 1.3, 1.5, 1.7, 1.85, 1.975], hole=base.polygon(.010).union(sbox(-1, -.70, .3, .70)))
    eye = rpoly([(.335, -1.800), (.655, -1.770), (.655, -1.530), (.335, -1.530)], .012); bon = rpoly([(-1, -1.90), (.30, -1.89), (.305, -1.50), (.70, -1.49), (.70, -.72), (.56, -.755), (-1, -.82)], .010); lid = rpoly([(-1, .99), (.500, .99), (.500, 1.62), (-1, 1.62)], .008)
    top = cut(top, TOP, [(eye, 'hole'), (bon, 'paint@3'), (lid, 'slat'), (rpoly([(-1, 1.665), (.66, 1.665), (.66, 3), (-1, 3)], .01), 'paint@5')], where=UP); top = push(top, 'hole', (0, -.07, 0), 'gap'); top = push(top, 'slat', (0, -.030, 0), 'gap').retag({'hole': 'gap', 'slat': 'gap'}); parts.append(shut(top, (door, 'paint@1')))
    parts += [rbox((0, H(0, z) - .002, z), (.985, .012, .066), .004, 'trim', rot=[('x', -.30)]) for z in np.arange(1.035, 1.60, .088)]
    parts.append(popup(H, eye, (.335, .655), (-1.800, -1.530), .40))
    # ── cabin: a short flat roof with two lift-out panels, a back window that stands straight up
    roof = Outline(curve((0, .485), (.4, .500), (.7, .495)), lambda x: -.10 + .05 * (x / .48) ** 2, lambda x: .68, .04, .03)
    Rf = lambda x, z: curve((-.13, 1.168), (.04, 1.196), (.34, 1.204), (.69, 1.190))(z) - .018 * (abs(x) / .5) ** 2.4
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .010, Rf, lambda t: .010 if 2 < t < 3 else .014, lambda t: .022)
    wd = rpoly([(-.50, .892), (-.12, 1.120), (-.05, 1.148), (.425, 1.156), (.455, .908)], .010); wq = rpoly([(.500, .912), (.470, 1.154), (.640, 1.150), (.665, .918)], .010)
    screen = rpoly([(-1, .880), (.590, .878), (.445, 1.146), (-1, 1.160)], .016); rear = rpoly([(-1, .965), (.560, .962), (.462, 1.142), (-1, 1.158)], .014)
    p, g = greenhouse(cab, [-.11, 0, .15, .35, .5, .60, .675], [wd, wq], screen, rear, xs=(0, .07, .2, .35, .44, .5), roof_cuts=[(TOP, [(rrect(.075, .02, .430, .42, .02), 'glass')])], seal=.010); parts += p
    # ── the sails: each side wall goes on behind the back window, down to the tail
    xo = surface_x(total(*p)); foot = lambda z: H(.66, z) - .012; yy = lambda z: curve((.60, 1.168), (.95, 1.082), (1.35, .992), (1.66, .936))(z)
    sail = Polygon([(.64, foot(.64)), *[(z, foot(z)) for z in np.linspace(.8, 1.66, 5)], *[(z, yy(z)) for z in np.linspace(1.66, .60, 8)]])
    slope = lambda y: .190 * (y - .90) / .27
    parts.append(slab(sail, .668, .060, 'paint', lean=slope))
    # ── a black blade along the tail
    parts.append(sweep(plan, [3.05, 3.2, 3.6, 4, 4.5, 5], [(-.16, -.010), (-.07, .020), (.022, .066), (.030, .054), (.004, -.020)], 'trim', y=.945)); parts.append(flat(rrect(-.13, -.006, .13, .006, .003), (0, .988, 2.004), 'high'))
    X = surface_x(s); parts += [mirror((.735, .905, -.42), (.165, .095, .09), 'trim', arm=.035), handle(.26, .74, X(.26, .74), 'trim', .13),
              seat(.34, .12, y=.20, bucket=True, h=.60), rbox((0, .72, -.40), (1.26, .17, .34), .04, 'cabin'), rbox((0, .55, .62), (1.25, .62, .05), .02, 'cabin'), rbox((0, .845, .56), (1.15, .02, .16), .006, 'cabin'), rbox((0, 1.115, -.05), (.18, .045, .02), .014, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .462, 1.982), '湾岸 57', '11-16', kana='ひ'), plate((0, .322, -1.996), '湾岸 57', '11-16', n=(0, 0, -1), kana='ひ', w=.31, h=.155), driver(.34, .12, y=.20, wheel_y=.45), pipe(.34, .215, 2.0, .045), pipe(.45, .215, 2.0, .045),
                wiper((-.34, .875, -.70), (.18, .925, -.60)), wiper((.20, .872, -.69), (.56, .925, -.52)))
    slow, fast = wheel(R, .190, .205, 'eight', lip=.030, spokes='rim', face='rim')
    info = dict(axles=[AF, AR], track=[.722, .730], tyre=R, wide=[1, 1.10], size=[1.66, 1.205, 3.95], tail=[.50, .756, 1.96], head=[.495, .70, -1.78], exhaust=[[.34, .215, 2.02], [.45, .215, 2.02]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))
