"""Kitsune: a long nose and a short tail, early 1970s. Lamps deep in scoops, bolted-on arches, a fox-orange coat with a pale chin."""
from kit import *
from body import *
from parts import *

AF, AR, R = -1.20, 1.105, .302

def build():
    W = curve((-1.96, .60), (-1.7, .735), (-1.2, .792), (-.5, .792), (.2, .790), (1.1, .806), (1.7, .775), (2.05, .715))
    plan = Outline(W, lambda x: -1.99 + .19 * (x / .66) ** 2, lambda x: 2.06 - .05 * (x / .7) ** 2, .17, .13, .6)
    mid = curve((-1.97, .635), (-1.7, .715), (-1.2, .795), (-.6, .845), (-.25, .868), (.4, .880), (1.2, .905), (1.7, .905), (2.06, .860))
    front_ = lambda z: 1 - smooth(-.55, -.25, z)
    def H(x, z):
        x = abs(x); h = mid(z) - .055 * (x / .78) ** 4
        h += front_(z) * (.030 * bump(x, .60, .26) + .030 * (1 - smooth(.20, .34, x)) * smooth(-1.95, -1.5, z)) + .030 * bump(z, 1.12, .75) * smooth(.3, .62, x)   # wing crowns, bonnet bulge, hips
        return h
    side = curve((.15, .085), (.3, .035), (.48, .006), (.60, 0), (.74, .012), (.9, .05))
    fl = lambda z, y: .028 * max(bump(z, AF, .52), bump(z, AR, .56)) * smooth(.2, .45, y) * (1 - .6 * smooth(.62, .8, y))
    nose = curve((.15, .15), (.34, .05), (.50, .0), (.60, .004), (.72, .06)); tail = curve((.15, .16), (.35, .06), (.55, .02), (.66, .03), (.80, .02), (.9, .03))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .16), (3.4, .25))(t), lambda t: curve((0, .035), (1, .05), (2, .075), (2.6, .06), (3, .06), (3.6, .03), (5, .025))(t), fl)
    zs = [-1.72, -1.62, -1.53, -1.45, -1.37, -1.29, -1.2, -1.11, -1.03, -.94, -.84, -.65, -.4, -.1, .2, .5, .7, .8, .9, .98, 1.05, 1.12, 1.2, 1.28, 1.36, 1.45, 1.55, 1.68, 1.82]
    s = sh.sides(plan.ts(5, 6, zs, 6, 4), [-1, -.12, 0, .1, .2, .32, .44, .55, .66, .76, .88, 1, 1.25, 1.5, 1.75, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .292, .338, tag='trim'); extra.append(e)
    # overfenders: a band round each arch, stood off the flank
    fend = [ring(z, .292, .338, .402, .02, math.pi - .02) for z in (AF, AR)]; X = surface_x(s)
    s = cut(s, SIDE, [(f, 'fend') for f in fend], where=OUT); s = push(s, 'fend', lambda p, n: np.array([.042 + .0 * p[1], 0, 0]), 'soft').retag({'fend': 'soft'})
    extra += [rivets(z, .292, .385, lambda a, b: X(a, b) + .042, 8) for z in (AF, AR)]
    door = rpoly([(-.40, .22), (.42, .22), (.52, .34), (.56, 1.2), (-.33, 1.2), (-.42, .8)], .04)
    s = cut(s, SIDE, [(door, 'paint@1')], where=OUT)
    s = cut(s, SIDE, [(sbox(-5, -1, 5, .245), lambda t: 'trim' if t.startswith('paint') else t)])
    s = cut(s, SIDE, [(sbox(-1.30, .275, 5, .30), lambda t: 'stripe2' if t.startswith('paint') else t), (sbox(-1.30, .31, 5, .322), lambda t: 'stripe2' if t.startswith('paint') else t)], where=lambda c, n, t: n[0] > .35 and c[2] < 1.5)
    s = cut(s, SIDE, [(rrect(-1.74, .50, -1.62, .545, .008), 'amber')], where=OUT)
    # ── nose: wide low mouth, scoops, pale chin
    cx, cy, cr = .555, .622, .094
    U = disc(cx, cy, cr).union(sbox(cx - cr, cy, cx + cr, 1.2)); mouth = rpoly([(-1, .355), (.36, .355), (.47, .44), (.44, .515), (-1, .53)], .03)
    s = cut(s, FRONT, [(U, None), (mouth, 'mouth')], where=lambda c, n, t: c[2] < -1.62 and n[2] < -.05 or c[2] < -1.7)
    s = push(s, 'mouth', (0, 0, .07), 'gap'); s = cut(s, FRONT, [(sbox(-1, .40 + i * .042, 1, .410 + i * .042), 'chrome') for i in range(3)], where=lambda c, n, t: t == 'mouth').retag({'mouth': 'gap'})
    s = cut(s, FRONT, [(sbox(-1, -1, 1, .275), 'stripe2')], where=lambda c, n, t: t.startswith('paint') and c[2] < -1.5 and n[2] < -.1)
    # ── tail
    panel = rrect(-1, .575, .685, .765, .02); s = cut(s, FRONT, [(panel, 'panel')], where=BEHIND); s = push(s, 'panel', (0, 0, -.02), 'trim')
    pill = lambda x0, y0, x1, y1: rrect(x0, y0, x1, y1, min(x1 - x0, y1 - y0) * .42)
    cells = [(pill(.215, .682, .672, .750), 'red'), (pill(.375, .590, .562, .658), 'red'), (pill(.572, .590, .672, .658), 'amber'), (pill(.215, .590, .365, .658), 'clear')]
    s = cut(s, FRONT, cells + [(p.buffer(.010), 'chrome') for p, _ in cells], where=lambda c, n, t: t == 'panel').retag({'panel': 'trim'})
    parts = [s, *extra, floor(plan, .20, (AF, AR), .34)]
    # ── bumpers: thin chrome blades, split at the front
    blade = [(-.01, .0), (.03, .0), (.045, .012), (.045, .058), (.03, .07), (-.01, .07)]
    parts += [sweep(plan, [.55, .75, 1, 1.3, 1.6, 2, plan.tz(-1.60)], blade, 'chrome', y=.545), sweep(plan, [plan.tz(1.62), 3, 3.25, 3.5, 3.75, 4, 4.5, 5], blade, 'chrome', y=.47)]
    parts += [sweep(plan, [plan.tz(1.62), 3, 3.3, 3.6, 4, 4.5, 5], [(.045, .028), (.053, .03), (.053, .042), (.045, .044)], 'trim', y=.47)]
    parts.append(sweep(plan, [0, .4, .8, 1, 1.3, 1.6, 2, plan.tz(-1.58)], [(-.05, .0), (-.004, -.012), (.010, .0), (.004, .03), (-.03, .07)], 'stripe2', y=.175))
    # ── scoops
    zc = -1.735
    def rimz(a):   # where the nose skin is at this angle round the scoop
        x, y = cx + cr * math.cos(a), cy + cr * math.sin(a); return plan.ZF(x) + nose(y) + .0
    N_ = 14; P, Nn = [], []
    for i in range(N_):
        a, b = math.pi + math.pi * i / N_, math.pi + math.pi * (i + 1) / N_
        A, B = [np.array([cx + cr * math.cos(t), cy + cr * math.sin(t), rimz(t) + .0]) for t in (a, b)]; C, D = [np.array([q[0], q[1], zc + .06]) for q in (B, A)]; n = [np.array([-math.cos(t), -math.sin(t), 0]) for t in (a, b)]
        P += [[A, B, C], [A, C, D]]; Nn += [[n[0], n[1], n[1]], [n[0], n[1], n[0]]]
    parts.append(Soup(P, Nn, 'paint'))
    # ── bonnet and deck
    base = Outline(curve((-.35, .62), (-.05, .665), (.6, .680), (1.2, .650), (1.75, .56)), lambda x: -.335 + .19 * (x / .66) ** 2, lambda x: 1.76 - .08 * (x / .56) ** 2, .05, .10)
    top = sh.top([0, .2, .27, .34, .42, .5, .6, .68, .75, .82], [-2, -1.9, -1.78, -1.62, -1.4, -1.2, -1, -.75, -.5, -.3, 0, .5, .8, 1.1, 1.4, 1.7, 1.85, 1.96, 2.07], hole=base.polygon(.012).union(sbox(-1, -.33, .3, 1.6)))
    slot = sbox(cx - cr, -9, cx + cr, zc - .0).union(disc(cx, zc, cr)); top = cut(top, TOP, [(slot, None)])
    e = [k for k in border(top) + border(s) if k[0][2] < zc + cr + .01 and k[1][2] < zc + cr + .01 and slot.exterior.distance(Point(k[0][0], k[0][2])) < 3e-3 and slot.exterior.distance(Point(k[1][0], k[1][2])) < 3e-3 and k[0][1] > cy]
    parts.append(walls(e, lambda p, n: np.array([0, cy - p[1], 0]), 'paint'))
    ns = (0, 0, -1); parts += [flat(disc(0, 0, cr, 24), (cx, cy, zc + .02), 'gap', ns), lathe([(-.02, cr * .98), (-.035, cr * .95), (-.03, cr * .84)], 22, 'chrome', 'z', smooth_=False).move((cx, cy, zc + .03)), lathe([(-.035, 0), (-.03, .035), (-.012, .078)], 18, 'head', 'z').move((cx, cy, zc + .025))]
    bon = rpoly([(-1, -1.84), (.38, -1.80), (.45, -1.72), (.665, -1.60), (.70, -1.2), (.70, -.31), (.60, -.29), (-1, -.42)], .02)
    top = cut(top, TOP, [(rpoly([(.30, -.72), (.40, -.72), (.40, -.52), (.30, -.52)], .01), 'gap'), (bon, 'paint@3')], where=UP); top = cut(top, TOP, [(rpoly([(-1, 1.80), (.60, 1.72), (.68, 1.8), (.70, 2.2), (-1, 2.2)], .02), 'paint@5')], where=UP)
    top = shut(top, (door, 'paint@1')); parts.append(top)
    # ── cabin
    roof = Outline(curve((.2, .49), (.5, .515), (.95, .50)), lambda x: .235 + .09 * (x / .5) ** 2, lambda x: .84 - .03 * (x / .5) ** 2, .06, .08)
    Rf = lambda x, z: curve((.2, 1.222), (.35, 1.246), (.55, 1.255), (.8, 1.236), (.95, 1.205))(z) - .036 * (abs(x) / .5) ** 2.2
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .015, Rf, lambda t: .018 if 2 < t < 3 else .026, lambda t: .038)
    wd = rpoly([(-.10, .895), (.245, 1.150), (.32, 1.180), (.575, 1.185), (.66, .902)], .015); wq = rpoly([(.735, .912), (.66, 1.185), (.82, 1.165), (1.16, 1.02), (1.27, .955), (1.20, .925)], .025)
    screen = rpoly([(-1, .888), (.555, .892), (.432, 1.192), (-1, 1.208)], .025); hatch = rpoly([(-1, .985), (.475, .975), (.425, 1.182), (-1, 1.196)], .03)
    p, g = greenhouse(cab, [.2, .32, .45, .6, .75, .87], [wd, wq], screen, hatch, extra=[(FRONT, [(rpoly([(-1, .5), (.545, .5), (.55, .90), (.44, 1.235), (-1, 1.235)], .01), 'paint@5')], BAC)], seals='chrome', seal=.009); parts += p
    parts += [rbox((0, .925, 1.72), (.9, .012, .10), .004, 'trim')]
    # ── small things
    lip = sweep(plan, [3.35, 3.6, 4, 4.5, 5], [(-.12, -.02), (-.05, .016), (.008, .045), (.014, .036), (-.012, -.03)], 'trim', y=.855); parts.append(lip)
    # wing mirrors out on the front wings, as they were
    m = total(rbox((0, .075, 0), (.105, .085, .075), .034, 'chrome', taper=(.9, .9)), flat(rrect(-.045, -.034, .045, .034, .02), (0, .076, .0385), 'glass', (0, 0, 1)), tube([(0, 0, -.02), (0, .045, 0)], .010, 5, 'chrome')).move((.64, .80, -1.06)); parts.append(m)
    parts += [handle(.40, .755, X(.40, .755), 'chrome'), seat(.33, .56, y=.2, bucket=True, h=.60), rbox((0, .76, .05), (1.25, .16, .34), .05, 'cabin'), rbox((0, .80, 1.35), (1.05, .02, .7), .008, 'cabin'), rbox((0, 1.15, .28), (.19, .05, .02), .015, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .405, 2.075), '霧見 33', '24-70', kana='き'), plate((0, .455, -2.03), '霧見 33', '24-70', n=(0, 0, -1), kana='き', w=.30, h=.15), driver(.33, .56, y=.18, wheel_y=.42), pipe(-.42, .225, 2.10, .036), pipe(-.33, .225, 2.10, .036),
                wiper((-.30, .885, -.30), (.18, .935, -.185)), wiper((.20, .885, -.29), (.52, .945, -.10)))
    slow, fast = wheel(R, .186, .215, 'eight', lip=.055, spokes='rim2')
    info = dict(axles=[AF, AR], track=[.712, .718], tyre=R, wide=[1, 1.12], size=[1.72, 1.26, 4.1], tail=[.45, .69, 2.05], head=[cx, cy, -1.80], exhaust=[[-.42, .225, 2.12], [-.33, .225, 2.12]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))
