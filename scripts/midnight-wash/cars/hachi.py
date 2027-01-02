"""Hachi: a light two-door fastback, about 1985. White over black, pop-ups, a black hatch panel and slim ribbed tail lamps."""
from kit import *
from body import *
from parts import *

AF, AR, R = -1.2, 1.2, .292

def build():
    W = curve((-1.95, .762), (-1.5, .795), (-.9, .812), (.1, .818), (1.2, .815), (1.8, .795), (2.1, .772))
    plan = Outline(W, lambda x: -1.94 + .055 * (x / .78) ** 2, lambda x: 2.1 - .05 * (x / .78) ** 2, .10, .10, .62)
    mid = curve((-1.95, .705), (-1.7, .752), (-1.2, .82), (-.72, .888), (-.2, .905), (.6, .915), (1.5, .935), (1.75, .952), (2.12, .948))
    def H(x, z): return mid(z) - .03 * (abs(x) / .78) ** 2.4 + .008 * smooth(.30, .36, abs(x)) * smooth(-1.9, -1.6, z) * (1 - smooth(-.95, -.8, z))   # shallow power bulge, inverted
    # flank: waist crease at .69, tucked hard below .5
    side = curve((.15, .062), (.32, .022), (.52, .004), (.665, 0), (.69, .003), (.90, .036))
    fl = lambda z, y: .02 * max(bump(z, AF, .5), bump(z, AR, .5)) * smooth(.2, .42, y) * (1 - smooth(.62, .74, y))
    nose = lin((.15, .06), (.3, .02), (.55, .012), (.7, 0)); tail = curve((.15, .10), (.4, .03), (.6, .004), (.72, 0), (.95, .03))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.8, .165), (3.3, .235))(t), lambda t: .022, fl)
    zs = [-1.8, -1.66, -1.56, -1.47, -1.38, -1.29, -1.2, -1.11, -1.02, -.93, -.84, -.7, -.4, 0, .4, .7, .84, .93, 1.02, 1.11, 1.2, 1.29, 1.38, 1.47, 1.56, 1.7, 1.85]
    ts = plan.ts(4, 5, zs, 5, 4)
    s = sh.sides(ts, [-1, -.12, 0, .12, .25, .4, .55, .66, .72, .76, .88, 1, 1.35, 1.7, 2])

    extra = []
    for z in (AF, AR):
        s, e = arch(s, z, .285, .335, tag='paint2'); extra.append(e)
    ylow = .50
    # flank: black below, a rubbing strip on the join, the door
    door = rpoly([(-.62, .2), (.55, .2), (.62, .3), (.64, 1.2), (-.52, 1.2), (-.62, .8)], .03)
    under = lambda t: 'paint2@2' if t.endswith('@1') else 'paint2'
    s = cut(s, SIDE, [(door, 'paint@1')], where=OUT)
    s = cut(s, SIDE, [(sbox(-5, ylow, 5, ylow + .03), 'trim'), (sbox(-5, -1, 5, ylow), under)], where=lambda c, n, t: True)
    # marker lamp ahead of the front wheel, filler flap
    s = cut(s, SIDE, [(rrect(-1.80, .55, -1.66, .60, .008), 'amber')], where=OUT)

    # ── nose
    f = [(rrect(-.2, .575, .55, .645, .008), 'grille'), (rrect(.575, .575, .725, .645, .008), 'side')]
    s = cut(s, FRONT, [(p, t) for p, t in f], where=AHEAD)
    s = push(s, 'grille', (0, 0, .05), 'gap'); s = push(s, 'side', (0, 0, .012), 'gap')
    s = cut(s, FRONT, [(sbox(-1, .592 + i * .018, 1, .598 + i * .018), 'soft') for i in range(3)], where=lambda c, n, t: t == 'grille')
    s.retag({'grille': 'gap', 'side': 'amber'})
    # ── tail: a black panel across, lamps sunk in it as two rows of ribs
    panel = rrect(-1, .625, .755, .815, .012); lampbox = rrect(.335, .642, .742, .800, .01)
    s = cut(s, FRONT, [(lampbox, 'lamp'), (panel, 'trim')], where=BEHIND)
    s = push(s, 'lamp', (0, 0, -.018), 'gap')
    cells = [(rrect(.700, .655, .730, .787, .005), 'amber'), (rrect(.348, .655, .425, .717, .006), 'clear'), (rrect(.348, .725, .425, .787, .006), 'red')]
    cells += [(rrect(.436 + i * .0655, y0, .494 + i * .0655, y0 + .062, .006), 'red') for i in range(4) for y0 in (.655, .725)]
    s = cut(s, FRONT, cells, where=lambda c, n, t: t == 'lamp'); s.retag({'lamp': 'reddark'})
    # ── shapes laid over
    parts = [s, *extra, floor(plan, .17, (AF, AR), .34)]
    T = lambda a, b, n: np.linspace(a, b, n)
    bump_ = [(-.03, .0), (.04, .0), (.062, .02), (.066, .10), (.058, .165), (.03, .19), (-.03, .195)]
    fr = [0, .5, 1, 1.25, 1.5, 1.75, 2, 2.06, plan.tz(-1.57)]; rr = [plan.tz(1.60), 2.94, 3, 3.25, 3.5, 3.75, 4, 4.5, 5]
    parts += [sweep(plan, fr, bump_, 'trim', y=.335), sweep(plan, rr, [(-.03, .0), (.04, .0), (.06, .02), (.066, .075), (.056, .08), (.056, .092), (.066, .097), (.06, .165), (.03, .19), (-.03, .195)], 'trim', y=.415), rbox((-.0, .235, 1.80), (.62, .13, .3), .05, 'soft')]
    parts.append(sweep(plan, fr[:-1], [(-.03, .0), (.035, .0), (.045, .012), (.02, .05), (.0, .17)], 'trim', y=.155))       # chin
    parts += [rbox((.42, .42, -1.985), (.17, .075, .03), .012, 'fog'), rbox((.60, .42, -1.965), (.11, .05, .03), .01, 'amber')]
    parts.append(sweep(plan, [plan.tz(z) for z in np.linspace(-.845, .845, 9)], [(-.02, 0), (.012, .0), (.016, .05), (-.01, .075)], 'trim', y=.15))
    # ── top
    base = Outline(curve((-.7, .655), (-.4, .695), (.5, .715), (1.2, .690), (1.75, .62)), lambda x: -.72 + .15 * (x / .68) ** 2, lambda x: 1.73 - .05 * (x / .6) ** 2, .05, .07)
    roof = Outline(curve((0, .515), (.3, .535), (.7, .525)), lambda x: .0 + .07 * (x / .5) ** 2, lambda x: .70 - .03 * (x / .5) ** 2, .05, .07)
    top = sh.top([0, .1, .2, .3, .33, .36, .45, .55, .65, .72, .8], [-1.95, -1.88, -1.75, -1.55, -1.35, -1.15, -.95, -.85, -.75, -.6, -.4, 0, .4, .8, 1.2, 1.5, 1.65, 1.75, 1.85, 2.0, 2.1], hole=base.polygon(.012).union(sbox(-1, -.7, .3, 1.6)))
    lid = rrect(.375, -1.875, .69, -1.63, .02); hood = rpoly([(-1, -3), (.70, -3), (.722, -1.7), (.70, -.66), (.45, -.70), (-1, -.74)], .01)
    top = cut(top, TOP, [(lid, 'hole'), (hood, 'paint@3')], where=UP); top = push(top, 'hole', (0, -.09, 0), 'gap').retag({'hole': 'gap'})
    top = cut(top, TOP, [(rpoly([(-1, -.83), (.55, -.79), (.55, -.755), (-1, -.795)], .008), 'gap')], where=UP)
    top = cut(top, TOP, [(rpoly([(-1, 1.75), (.64, 1.72), (.70, 1.9), (.72, 2.2), (-1, 2.2)], .01), 'paint@5')], where=UP)
    top = shut(top, (door, 'paint@1')); parts.append(top)
    # ── cabin
    Rf = lambda x, z: curve((-.05, 1.283), (.12, 1.308), (.35, 1.318), (.62, 1.305), (.75, 1.285))(z) - .032 * (abs(x) / .52) ** 2.2
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .012, Rf, lambda t: .014 if 2 < t < 3 else .02, lambda t: .03)
    cts = roof.ts(4, 3, [.2, .35, .5], 3, 4); cvs = [0, .1, .25, .4, .55, .7, .85, 1, 1.5, 2]
    c = cab.sides(cts, cvs)
    screen = rpoly([(-1, .925), (.605, .918), (.462, 1.258), (-1, 1.272)], .02); hatch = rpoly([(-1, 1.015), (.525, 1.005), (.455, 1.255), (-1, 1.268)], .025)
    wd = rpoly([(-.475, .932), (.0, 1.212), (.06, 1.236), (.545, 1.246), (.60, .932)], .012); wq = rpoly([(.69, .938), (.655, 1.242), (.76, 1.225), (1.17, 1.0), (1.20, .938)], .015)
    fro = lambda c, n, t: n[2] < -.12; bac = lambda c, n, t: n[2] > .05; flank = lambda c, n, t: n[0] > .15
    band = wd.buffer(.013).union(wq.buffer(.013)).union(rpoly([(.58, .92), (.545, 1.25), (.66, 1.255), (.70, .92)], .002)).union(rpoly([(-.62, .885), (-.52, .934), (1.25, .952), (1.36, .925), (1.36, .885)], .002))
    c = cut(c, SIDE, [(wd, 'w1'), (wq, 'w2'), (band, 'trim')], where=flank)
    c = cut(c, FRONT, [(screen, 'w3'), (screen.buffer(.012), 'trim')], where=fro); c = cut(c, FRONT, [(hatch, 'w4'), (hatch.buffer(.018), 'trim'), (rpoly([(-1, .5), (.60, .5), (.60, .93), (.475, 1.29), (-1, 1.29)], .01), 'paint@5')], where=bac)
    c, g = glaze(c, ('w1', 'w2', 'w3', 'w4')); parts.append(c)
    roofp = cab.roof([0, .15, .3, .42, .5, .6], [-.05, .06, .2, .35, .5, .62, .75]); parts.append(roofp)
    inner = skin(cab, roof.ts(3, 2, [.35], 2, 3), [0, .33, .67, 1, 2], [(SIDE, [(wd, None), (wq, None)], flank), (FRONT, [(screen, None)], fro), (FRONT, [(hatch, None)], bac)])
    parts.append(inner); parts.append(cab.roof([0, .3, .6], [-.05, .35, .75], 'cabin').move((0, -.03, 0)).flip())
    # ── ducktail, mirror, handle, wipers
    lipz = [3.0, 3.3, 3.6, 4, 4.5, 5]
    parts.append(sweep(plan, lipz, [(-.11, -.016), (-.045, .014), (.004, .034), (.008, .024), (-.012, -.03)], 'trim', y=.945))
    parts += [mirror((.735, .93, -.42)), handle(.44, .80, sh.at(plan.tz(.44), .86)[0]), rbox((.8, .74, 1.45), (.01, .11, .11), .004, 'paint@6')]
    # ── cabin contents that are symmetrical
    parts += [seat(.36, .28, bucket=True), rbox((.0, .42, .98), (1.1, .1, .4), .04, 'seat'), rbox((.0, .62, 1.2), (1.1, .42, .12), .05, 'seat', rot=[('x', -.35)]),
              rbox((0, .76, -.42), (1.3, .2, .34), .05, 'cabin'), rbox((0, .84, 1.5), (1.15, .02, .5), .008, 'cabin'), rbox((0, 1.21, -.02), (.2, .055, .02), .015, 'cabin')]
    sym = total(*parts)
    # ── one-sided: plate, driver, pipe, wipers
    one = total(plate((0, .475, 2.17), '湾岸 57', '86-05', kana='は'), plate((0, .43, -2.012), '湾岸 57', '86-05', n=(0, 0, -1), kana='は'), driver(.36, .28), pipe(-.46, .235, 2.2, .042),
                wiper((-.32, .925, -.70), (.20, .965, -.585)), wiper((.22, .92, -.69), (.60, .975, -.50)), tube([(-.55, .93, 1.80), (-.55, 1.0, 1.84), (-.56, 1.62, 2.02)], .003, 4, 'trim', False),
                rbox((.36, .87, -.56), (.24, .015, .03), .004, 'dash'))
    # ── pop-up lids: drawn about their hinge at the back edge, lowered
    lids = popup(H, lid, (.375, .69), (-1.875, -1.63))
    slow, fast = wheel(R, .186, .185, 'eight')
    pts = {'tail': [.58, .72, 2.1], 'head': [.53, .80, -1.86], 'exhaust': [[-.46, .235, 2.22]]}
    info = dict(axles=[AF, AR], track=[.708, .712], tyre=R, wide=[1, 1.06], pop=[round(H(.53, -1.63), 3), -1.63, .44], size=[1.68, 1.33, 4.22], **pts)
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), lids=(lids, True), wheel=(slow, False), fast=(fast, False)))
