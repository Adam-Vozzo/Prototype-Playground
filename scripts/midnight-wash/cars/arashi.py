"""Arashi (storm): a two-door rally coupé, about 1998. Arches blown out round the wheels, a scoop, lamps like saucers, a wing on tall legs, and mud flaps."""
from kit import *
from kit import _tris
from body import *
from parts import *
from box import *

AF, AR, R = -1.25, 1.25, .322
STANCE, TAIL, OWN = (0.62, 0.5), (0.59, 1.5), ('gt',)

def build():
    W = curve((-2.08, .745), (-1.8, .800), (-1.25, .822), (-.4, .818), (.4, .820), (1.25, .828), (1.9, .800), (2.24, .760))
    plan = Outline(W, lambda x: -2.08 + .11 * (x / .78) ** 2, lambda x: 2.22 - .07 * (x / .78) ** 2, .16, .13, .6)
    mid = curve((-2.1, .700), (-1.9, .762), (-1.25, .852), (-.72, .918), (-.3, .938), (.8, .962), (1.5, .992), (1.8, 1.000), (2.24, .986))
    def H(x, z):
        x = abs(x); return mid(z) - .034 * (x / .82) ** 3 + .016 * bump(z, AF, .7) * smooth(.45, .70, x) + .010 * smooth(.50, .42, x) * smooth(-1.95, -1.6, z) * (1 - smooth(-.95, -.8, z))
    side = curve((.15, .060), (.30, .026), (.46, .008), (.60, .0), (.74, .004), (.765, .012), (.96, .042))
    fl = blister(.318, .358, (AF, AR), .074, (.045, .265))
    nose = curve((.13, .05), (.24, .01), (.36, .0), (.50, .006), (.575, .030), (.60, .045), (.74, .085)); tail = curve((.16, .12), (.32, .03), (.44, .0), (.575, .004), (.605, .035), (.64, .042), (.86, .045), (.98, .06))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .16), (3.4, .24))(t), lambda t: curve((0, .03), (2, .045), (3, .04), (3.6, .024), (5, .022))(t), fl)
    zs = [-1.87, -1.81, -1.75, -1.69, -1.62, -1.55, -1.47, -1.40, -1.32, -1.25, -1.18, -1.10, -1.03, -.95, -.88, -.81, -.75, -.69, -.62, -.45, -.1, .3, .6, .68, .75, .81, .88, .95, 1.03, 1.10, 1.18, 1.25, 1.32, 1.40, 1.47, 1.55, 1.62, 1.69, 1.75, 1.81, 1.87, 1.98]
    s = sh.sides(plan.ts(5, 6, zs, 6, 5), [-1, -.1, 0, .1, .22, .34, .46, .57, .67, .74, .80, .86, .93, 1, 1.35, 1.7, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .318, .358, inn=.44); extra.append(e)
    s = cut(s, SIDE, [(ring(z, .318, .30, .374), 'paint@4') for z in (AF, AR)], where=OUT)
    door = rpoly([(-.62, .21), (.50, .21), (.62, .36), (.64, 1.3), (-.54, 1.3), (-.64, .82)], .04); s = cut(s, SIDE, [(door, 'paint@1')], where=OUT)
    s = cut(s, SIDE, [(sbox(-5, -1, 5, .215), lambda t: 'trim' if t.startswith('paint') else t)])
    # ── nose: slanted eyes, a small grille between them, two fog lamps like dinner plates
    eye = rpoly([(.395, .700), (.455, .602), (.99, .612), (.99, .715), (.43, .735)], .014); slot = rpoly([(-1, .622), (.345, .622), (.315, .712), (-1, .725)], .014)
    mouth = rpoly([(-1, .215), (.365, .215), (.385, .47), (-1, .47)], .03); fog = (.575, .362, .106)
    s = cut(s, FRONT, [(eye, 'eye'), (slot, 'slot'), (mouth, 'm'), (disc(*fog, 28), 'f'), (rrect(.44, .505, .74, .540, .008), 'amber'), (line([(-1, .576), (1, .576)], .008), 'gap')], where=lambda c, n, t: n[2] < -.10 and c[2] < -1.80)
    s = push(s, 'eye', (0, 0, .022), 'gap'); s = push(s, 'slot', (0, 0, .04), 'gap'); s = push(s, 'm', (0, 0, .09), 'gap'); s = push(s, 'f', (0, 0, .03), 'gap')
    s = cut(s, FRONT, [(disc(.555, .665, .043, 20), 'head'), (disc(.555, .665, .053, 20), 'chrome'), (sbox(.690, 0, 2, 2), 'amber')], where=lambda c, n, t: t == 'eye')
    s = cut(s, FRONT, [(sbox(-1, .668, .335, .677), 'soft')], where=lambda c, n, t: t == 'slot'); s = cut(s, FRONT, [(sbox(-1, .30 + i * .055, 1, .311 + i * .055), 'steel') for i in range(3)], where=lambda c, n, t: t == 'm')
    s = cut(s, FRONT, [(disc(fog[0], fog[1], .074, 24), 'fog'), (disc(fog[0], fog[1], .088, 24), 'chrome')], where=lambda c, n, t: t == 'f').retag({'eye': 'clear', 'slot': 'gap', 'm': 'gap', 'f': 'gap'})
    # ── tail: big square lamps that burn in a hook: along the top and down the outside
    lamp = rrect(.385, .690, .99, .900, .018); well = rpoly([(-1, .700), (.235, .700), (.215, .880), (-1, .880)], .015); aft = lambda c, n, t: n[2] > .12 and n[1] < .8 and c[2] > 1.97
    s = cut(s, FRONT, [(lamp, 'lamp'), (well, 'well'), (line([(-1, .590), (1, .590)], .008), 'gap')], where=aft); s = push(s, 'lamp', (0, 0, -.012), 'gap'); s = push(s, 'well', (0, 0, -.020), 'paint@5').retag({'well': 'trim'})
    hook = rrect(.398, .806, .99, .888, .008).union(rrect(.640, .702, .99, .888, .008))
    s = cut(s, FRONT, [(hook, 'red'), (rrect(.535, .702, .628, .794, .006), 'amber'), (rrect(.398, .702, .523, .794, .006), 'clear')], where=lambda c, n, t: t == 'lamp').retag({'lamp': 'reddark'})
    s = cut(s, FRONT, [(rpoly([(-1, -1), (.60, -1), (.56, .33), (-1, .33)], .01), 'trim')], where=lambda c, n, t: t.startswith('paint') and n[2] > .2 and c[2] > 1.8)
    parts = [s, *extra, floor(plan, .19, (AF, AR), .37)]
    parts.append(sweep(plan, [0, .5, 1, 1.25, 1.5, 1.75, 2, plan.tz(-1.68)], [(-.08, .0), (.008, -.014), (.026, -.002), (.010, .024), (-.05, .05)], 'trim', y=.135))
    parts.append(sweep(plan, [plan.tz(z) for z in np.linspace(-.90, .90, 7)], [(-.05, -.02), (.014, -.02), (.024, .03), (-.02, .10)], 'paint@8', y=.145))
    # ── bonnet and boot
    base = Outline(curve((-.74, .650), (-.3, .700), (.6, .712), (1.0, .695), (1.42, .635)), lambda x: -.76 + .15 * (x / .66) ** 2, lambda x: 1.41 - .05 * (x / .6) ** 2, .05, .08)
    top = sh.top([0, .15, .28, .36, .46, .56, .66, .74, .82], [-2.08, -2.0, -1.88, -1.7, -1.5, -1.25, -1.05, -.92, -.84, -.78, -.6, -.2, .5, 1.1, 1.3, 1.4, 1.5, 1.62, 1.8, 2, 2.1, 2.24], hole=base.polygon(.012).union(sbox(-1, -.74, .3, 1.3)))
    bon = rpoly([(-1, -2.0), (.66, -1.95), (.715, -.72), (.58, -.755), (-1, -.815)], .015); boot = rpoly([(-1, 1.495), (.62, 1.465), (.67, 1.56), (.69, 2.6), (-1, 2.6)], .015)
    vent = [rpoly([(.36, -1.28 + i * .075), (.50, -1.25 + i * .075), (.50, -1.215 + i * .075), (.36, -1.245 + i * .075)], .006) for i in range(4)]
    top = cut(top, TOP, [(v, 'gap') for v in vent] + [(bon, 'paint@3'), (boot, 'paint@5')], where=UP); parts.append(shut(top, (door, 'paint@1')))
    parts.append(scoop(H, .255, -1.34, -.90, .078))
    # ── cabin: upright, a proper boot behind it
    roof = Outline(curve((0, .505), (.4, .530), (.9, .515)), lambda x: -.03 + .08 * (x / .5) ** 2, lambda x: .93 - .05 * (x / .5) ** 2, .05, .07)
    Rf = lambda x, z: curve((-.06, 1.318), (.15, 1.352), (.42, 1.366), (.74, 1.356), (.96, 1.324))(z) - .036 * (abs(x) / .52) ** 2.2
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .012, Rf, lambda t: .018 if 2 < t < 3 else .024, lambda t: .036)
    wd = rpoly([(-.49, .974), (-.05, 1.262), (.03, 1.288), (.56, 1.294), (.62, .984)], .015); wq = rpoly([(.705, .990), (.645, 1.292), (.89, 1.274), (1.135, 1.05), (1.15, .998)], .025)
    screen = rpoly([(-1, .958), (.600, .955), (.455, 1.290), (-1, 1.312)], .02); rear = rpoly([(-1, 1.050), (.530, 1.044), (.445, 1.290), (-1, 1.308)], .03)
    p, g = greenhouse(cab, [-.05, .1, .25, .45, .63, .80, .95], [wd, wq], screen, rear); parts += p
    # ── the wing
    zW = 2.10; foil = [(-.17, .0), (-.09, .026), (.0, .034), (.060, .030), (.060, .016), (-.02, .002), (-.17, -.006)]; bl = Outline(lambda z: .70, lambda x: zW - 9, lambda x: zW + .015 * (x / .7) ** 2, .02, .02)
    parts.append(sweep(bl, [4.02, 4.3, 4.6, 5], foil, 'paint@6', y=1.265))
    leg = rpoly([(1.86, .97), (2.09, .97), (2.10, 1.12), (2.165, 1.30), (1.90, 1.285), (1.95, 1.12)], .02)
    for x, n in ((.700, 1), (.664, -1)): parts.append(Soup([[np.array([x, q[1], q[0]]) for q in t] for t in _tris(leg)], [[np.array([n, 0, 0.])] * 3] * len(_tris(leg)), 'paint@7'))
    rim_ = list(leg.exterior.coords); parts.append(walls([(np.array([.700, a[1], a[0]]), np.array([.700, b[1], b[0]]), 0, 0) for a, b in zip(rim_[:-1], rim_[1:])], (-.036, 0, 0), 'paint@7'))
    parts.append(flat(rrect(-.13, -.007, .13, .007, .003), (0, 1.288, zW + .062), 'high'))
    X = surface_x(s); parts += [mirror((.745, .972, -.44), (.17, .115, .1), 'paint@7', arm=.03), handle(.47, .81, X(.47, .81), 'paint@6', .14), rbox((X(1.45, .86) - .004, .86, 1.45), (.012, .11, .11), .004, 'paint@6'),
              seat(.36, .34, y=.25, bucket=True, h=.64), rbox((0, .5, 1.02), (1.2, .12, .42), .04, 'seat'), rbox((0, .72, 1.22), (1.2, .42, .12), .05, 'seat', rot=[('x', -.3)]), rbox((0, .79, -.42), (1.32, .2, .36), .05, 'cabin'), rbox((0, .875, 1.28), (1.15, .02, .3), .008, 'cabin'), rbox((0, 1.262, -.02), (.2, .055, .02), .015, 'cabin')]
    sym = total(*parts); fl_ = [flap(.60, .84, z, .095, y) for z, y in ((AF + R + .075, .28), (AR + R + .085, .30))]
    one = total(plate((0, .792, 2.160), '霧見 33', '55-22', kana='あ'), plate((0, .525, -2.092), '霧見 33', '55-22', n=(0, 0, -1), kana='あ', w=.30, h=.14), driver(.36, .34, y=.24, wheel_y=.44), pipe(.44, .235, 2.27, .070, .34),
                wiper((-.34, .955, -.74), (.22, .995, -.605)), wiper((.24, .950, -.72), (.60, 1.005, -.52)), *fl_, *[f.mirror() for f in fl_])
    slow, fast = wheel(R, .218, .215, 'five', lip=.022, spokes='gold', face='gold')
    info = dict(axles=[AF, AR], track=[.768, .775], tyre=R, wide=[1, 1.06], size=[1.79, 1.37, 4.30], tail=[.66, .80, 2.18], head=[.555, .665, -1.99], exhaust=[[.44, .235, 2.29]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))
