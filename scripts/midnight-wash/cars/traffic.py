"""
Everything else on the road, about 2,500 triangles each. One mesh per kind, wheels included. The glass is opaque: whoever's inside
is painted on it. Triangles go on outlines, wheels and one thing to remember each by, not on parts nobody sees.
"""
from kit import *
from body import *
from parts import plate as plate_, fit, glyphs

KINDS = ['kei', 'tora', 'sedan', 'wagon', 'van', 'tofu', 'taxi', 'truck', 'deko', 'bus', 'police']

def spout(x, y, z, r): return lathe([(-.10, r), (.09, r), (.088, 0)], 6, ['pipe', 'soot'], 'z', smooth_=False).move((x, y, z))

def tyre(z, x, R, w, cap='rim', hub='rim2', deep=.55):
    """A turning wheel, drawn blurred: tread, sidewall, a sunk dish and a hub. Round before anything else."""
    h = w / 2; big = R > .4
    if LEVEL[0] == 2: return lathe([(-h * .4, R), (h, R), (h, R * .64), (h * .7, 0)], 21 if big else 18, ['tyre', 'tyreside', cap], smooth_=False).move((x, R, z))
    n = 18 if big else 16
    out = [lathe([(-h * .7, R), (h * .82, R), (h, R * .66), (h * deep, R * .57), (h * deep, 0)], n, ['tyre', 'tyreside', 'rimdark', cap], smooth_=False), lathe([(h * deep, R * .22), (h * .9, R * .15), (h * .9, 0)], 6, [hub, cap], smooth_=False)]
    return total(*out).move((x, R, z))

def oval(x, y, a, b, n=10): return affinity.translate(affinity.scale(disc(0, 0, 1, n), a, b, origin=(0, 0)), x, y)
def behind(x, y, head='hair', lace=False):
    """Somebody at the wheel seen through the back window: seat, head, shoulders. y = chin."""
    seat_ = rpoly([(x - .15, y - .4), (x + .15, y - .4), (x + .15, y - .10), (x + .10, y + .005), (x - .10, y + .005), (x - .15, y - .10)], .02)
    out = [(rpoly([(x - .125, y - .13), (x + .125, y - .13), (x + .10, y + .03), (x - .10, y + .03)], .02), 'lace')] if lace else []
    top = [(rpoly([(x - .095, y + .105), (x + .095, y + .105), (x + .085, y + .185), (x - .085, y + .185)], .02), 'hat')] if head == 'hat' else []
    return [*out, (seat_, 'seat2'), *top, (oval(x, y + .085, .078, .098), 'hair'), (rpoly([(x - .22, y - .4), (x + .22, y - .4), (x + .20, y - .07), (x + .08, y - .0), (x - .08, y - .0), (x - .20, y - .07)], .03), 'shirt')]
def facing(x, y, head='hair'):
    """The same person from in front: face, hair or cap, collar, both hands on the wheel."""
    face = oval(x, y + .085, .073, .095); lid = [(rpoly([(x - .10, y + .115), (x + .10, y + .115), (x + .085, y + .19), (x - .085, y + .19)], .02), 'hat')] if head == 'hat' else [(oval(x, y + .10, .085, .10, 10).difference(oval(x, y + .055, .072, .085, 10)), 'hair')]
    rim_ = disc(x, y - .20, .175, 12).difference(disc(x, y - .20, .148, 12)); hands = [(oval(x + d * .13, y - .075, .034, .030, 8), 'hand') for d in (-1, 1)]
    return [*hands, (rim_, 'cabin'), *lid, (face, 'skin'), (Polygon([(x - .04, y - .03), (x + .04, y - .03), (x, y - .14)]), 'collar'), (rpoly([(x - .21, y - .4), (x + .21, y - .4), (x + .19, y - .08), (x + .06, y - .01), (x - .06, y - .01), (x - .19, y - .08)], .03), 'shirt')]
def paint_on(soup, view, layers, side, out=.007):
    """Shapes painted on the glass, following it: [(polygon, tag)], first on top. `side` = 1 back, -1 front."""
    if LEVEL[0] == 2: return Soup()
    g = soup.only('glass'); m = g.N[:, :, 2].mean(1) * side > .12; g = Soup(g.P[m], g.N[m], [t for t, q in zip(g.tag, m) if q])
    s = cut(g, view, layers, keep=unary_union([p for p, _ in layers])).without('glass'); return Soup(s.P + s.N * out, s.N, s.tag)

def shellcar(W, ZF, ZR, rf, rr, mid, crown, side, nose, tail, yb, rs, axles, Rw, zs, vs, arches=None, cut_side=(), flare=0):
    plan = Outline(W, ZF, ZR, rf, rr, .6); H = lambda x, z: mid(z) - crown * (abs(x) / W(0)) ** 2.6
    fl = (lambda z, y: flare * max(bump(z, a, .5) for a in axles) * smooth(.2, .42, y) * (1 - smooth(.6, .75, y))) if flare else None
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: yb, lambda t: rs, fl)
    s = sh.sides(plan.ts(2, 2, zs, 2, 2), vs); extra = []
    for z in axles: s, e = arch(s, z, Rw * .97, Rw * 1.14, inn=W(0) - .30, segs=(16, 18, 7)[LEVEL[0]], lip=.012); extra.append(e)
    return plan, H, sh, s, total(*extra, rbox((0, yb + .06, (ZF(0) + ZR(0)) / 2), (W(0) * 2 - .62, .10, ZR(0) - ZF(0) - .3), .001, 'under'))

def cabin(base, roof, ybase, R, sides, front, rear, zs, xs=(0, .25, .5, .7), bulge=.012, rs=.04, frame='trim', seal=.012, vs=(0, .3, .7, 1, 2), inside=(), shelf=(), dash=()):
    """`inside`, `shelf`, `dash`: what's painted on the side, back and front glass on both sides of the car alike."""
    if LEVEL[0] == 2: inside = shelf = dash = ()
    cab = Cabin(base, roof, ybase, R, bulge, rs); mid_ = [z for z in zs if roof.zf + .02 < z < roof.zr - .02]; c = cab.sides(roof.ts(2, 1, mid_, 1, 2), vs); on = lambda L, w: [(p.intersection(w), t) for p, t in L]
    c = cut(c, SIDE, on(inside, unary_union(sides)) + [(w, 'glass') for w in sides] + ([(unary_union([w.buffer(seal) for w in sides]), frame)] if seal else []), where=FLA)
    if front is not None: c = cut(c, FRONT, on(dash, front) + [(front, 'glass')] + ([(front.buffer(seal), frame)] if seal else []), where=FRO)
    if rear is not None: c = cut(c, FRONT, on(shelf, rear) + [(rear, 'glass')] + ([(rear.buffer(seal), frame)] if seal else []), where=BAC)
    return c, cab.roof(xs, zs)

def board(L, w, tag, line_, at, yaw=0):
    """A surfboard, deck up."""
    p = Polygon([(w / 2 * math.sin(math.pi * min(1, max(0, t)) ** .8) ** .55 * d, (t - .5) * L) for d, ts in ((1, np.linspace(0, 1, 9)), (-1, np.linspace(1, 0, 9)[1:-1])) for t in ts]).buffer(0)
    top = flat(p.difference(sbox(-.025, -9, .025, 9)), (0, .03, 0), tag, (0, 1, 0), (0, 0, -1)); st = flat(p.intersection(sbox(-.025, -9, .025, 9)), (0, .03, 0), line_, (0, 1, 0), (0, 0, -1)); ring = list(p.exterior.coords)
    side = walls([(np.array([a[0], .03, -a[1]]), np.array([b[0], .03, -b[1]]), np.zeros(3), np.zeros(3)) for a, b in zip(ring[:-1], ring[1:])], lambda q, n: np.array([0, -.055, 0]), tag); return total(top, st, side).turn('y', yaw).move(at)

def saloon(kind='sedan'):
    """
    sedan: a company director's, sixteen years old, curtains in the back and somebody asleep behind them. wagon: home from the sea, boards on the roof, children at the back window.
    taxi: upright, white lace over the seats, a driver in cap and gloves, mirrors out on the wings. police: two of them, looking straight ahead.
    """
    L, w, h, wb = dict(sedan=(4.62, 1.72, 1.40, 2.72), wagon=(4.6, 1.72, 1.43, 2.70), taxi=(4.6, 1.72, 1.52, 2.68), police=(4.8, 1.76, 1.45, 2.75))[kind]; old = kind == 'taxi'; far = LEVEL[0] == 2
    zf, zr = -L / 2 + .08, L / 2 + .08; hw = w / 2 - .01; ax = (-wb / 2, wb / 2 - .02); Rw = .315
    W = curve((zf, hw - .07), (-1.3, hw), (1.3, hw), (zr, hw - .05)); up = h - 1.42
    mid = curve((zf, .78), (-1.4, .87), (-.75, .925), (.5, .955), (1.5, .965), (zr, .93)) if old else curve((zf, .72), (-1.4, .85), (-.75, .925), (.5, .955), (1.5, .985), (zr, .965))
    side = curve((.17, .05), (.45, .008), (.66, 0), (.70, .006), (.95, .035)); nose = curve((.17, .05), (.35, .0), (.52, .0), (.545, .03), (.75, .05)); tail = curve((.17, .07), (.35, .0), (.54, .0), (.565, .03), (.95, .055))
    plan, H, sh, s, ex = shellcar(W, lambda x: zf + (.03 if old else .06) * (x / hw) ** 2, lambda x: zr - .05 * (x / hw) ** 2, .10, .10, mid, .025, side, nose, tail, .19, .025, ax, Rw, [-1.7, -1.35, -1, -.6, 0, .6, 1, 1.35, 1.75], [0, .3, .62, .70, 1, 2], flare=0)
    d1, d2 = rpoly([(-.62, .24), (.32, .24), (.32, 1.2), (-.52, 1.2), (-.62, .9)], .02), rpoly([(.34, .24), (.98, .24), (1.18, .72), (1.18, 1.2), (.34, 1.2)], .02)
    if kind == 'police': s = cut(s, SIDE, [(sbox(-9, -1, 9, .69), 'paint2')])
    if old: s = cut(s, SIDE, [(sbox(-9, .60, 9, .72), 'paint2')])
    if kind == 'wagon': s = cut(s, SIDE, [(rpoly([(-1.95, .50), (2.1, .50), (2.1, .69), (-1.95, .69)], .02), 'wood')], where=OUT)
    s = cut(s, SIDE, [(d1, lambda t: t + '@1'), (d2, lambda t: t + '@2')], where=OUT)
    if kind != 'wagon': s = cut(s, SIDE, [(sbox(-9, .46, 9, .49), 'chrome' if kind == 'sedan' else 'trim')], where=lambda c, n, t: n[0] > .3)
    metal = 'chrome' if kind in ('sedan', 'taxi', 'wagon') else 'soft'
    s = cut(s, FRONT, [(sbox(-1, .40, 1, .53), metal)], where=lambda c, n, t: abs(n[2]) > .5)      # bumpers
    eyes = [(disc(.62, .655, .062, 12), 'head'), (rrect(.52, .58, .78, .73, .02), 'gap')] if old else [(rrect(.58, .59, .79, .71, .012), 'head'), (rrect(.40, .59, .565, .71, .012), 'head')]
    s = cut(s, FRONT, eyes + [(rrect(.70, .42, .82, .50, .01), 'amber'), (rrect(-1, .585, .38, .715, .01), 'chrome'), (rrect(-1, .27, .42, .36, .02), 'gap')], where=AHEAD)
    if not far: s = cut(s, FRONT, [(sbox(-1, .605 + i * .036, .35, .624 + i * .036), 'gap') for i in range(3)], where=lambda c, n, t: t == 'chrome' and c[1] > .56)
    lamp = {'sedan': [(rrect(.36, .70, .60, .86, .01), 'red'), (rrect(.61, .70, .79, .775, .01), 'amber'), (rrect(.61, .785, .79, .86, .01), 'red'), (rrect(-1, .70, .35, .86, .01), 'reddim')],
            'wagon': [(rrect(.66, .60, .80, .80, .01), 'red'), (rrect(.66, .81, .80, .88, .01), 'amber')],
            'taxi': [(rrect(.52, .68, .80, .79, .01), 'red'), (rrect(.52, .80, .66, .86, .01), 'clear'), (rrect(.67, .80, .80, .86, .01), 'amber'), (rrect(-1, .68, .50, .86, .01), 'trim')],
            'police': [(rrect(.48, .70, .80, .775, .01), 'red'), (rrect(.48, .785, .62, .85, .01), 'clear'), (rrect(.63, .785, .80, .85, .01), 'amber')]}[kind]
    s = cut(s, FRONT, lamp + ([] if far else [(line([(-1, .555), (1, .555)], .012), 'gap')]), where=BEHIND)
    parts = [s, ex]; hb = hw - .13; zc, zb, rz0, rz1 = dict(sedan=(-.72, 1.62, -.02, .92), wagon=(-.72, 2.27, -.02, 1.93), taxi=(-.70, 1.58, -.16, 1.10), police=(-.72, 1.62, -.02, .95))[kind]
    base = Outline(curve((zc, hb - .05), (.2, hb), (zb, hb - .09)), lambda x: zc + .10 * (x / hb) ** 2, lambda x: zb - .05 * (x / hb) ** 2, .05, .06); rw = hb - (.11 if old else .15)
    roof = Outline(lambda z: rw, lambda x: rz0 + .06 * (x / rw) ** 2, lambda x: rz1 - .03 * (x / rw) ** 2, .05, .06)
    Rf = lambda x, z: curve((rz0 - .03, 1.375 + up), (.3, 1.415 + up), (.7, 1.41 + up), (rz1 + .05, 1.375 + up))(z) - .03 * (abs(x) / rw) ** 2.2
    t = 1.345 + up; w1 = rpoly([(zc + .26, .985), (rz0 + .02, t - .02), (rz0 + .08, t), (.30, t), (.32, .985)], .01)
    wins = [w1, rpoly([(.38, .985), (.36, t), (1.10, t), (1.16, .985)], .012), rpoly([(1.24, .985), (1.17, t), (rz1 - .06, t), (zb - .22, 1.0)], .012)] if kind == 'wagon' else [w1, rpoly([(.38, .985), (.36, t), (rz1 - .05, t), (rz1 + .03, t - .02), (zb - .40, 1.05), (zb - .42, .985)], .012)]
    rear = rpoly([(-1, 1.03), (hb - .16, 1.03), (rw - .07, t - .005), (-1, t + .01)], .025); front = rpoly([(-1, .965), (hb - .08, .965), (rw - .06, t - .005), (-1, t + .01)], .02)
    y = t - .245      # chins
    bench = [(unary_union([rpoly([(d * .30 - .13, 1.0), (d * .30 + .13, 1.0), (d * .30 + .11, 1.135), (d * .30 - .11, 1.135)], .025) for d in (0, 1)] + [sbox(-1, .9, 1, 1.068)]), 'lace')]
    drape = lambda a, b, k: (Polygon([(a, 2), (a, .9), *[(b + .018 * math.sin(i * 2.4) - k * i / 8, .9 + (1.45 - .9) * i / 8) for i in range(9)], (b - k, 2)]), 'curtain')
    shelf = dict(sedan=[(rpoly([(hb - .30, .9), (1, .9), (1, 2), (rw - .20, 2)], .01), 'curtain'), (sbox(-1, .9, 1, 1.05), 'seat2')], taxi=bench, wagon=[(sbox(-1, .9, 1, 1.05), 'seat2')], police=[(sbox(-1, .9, 1, 1.05), 'seat2')])[kind]
    head_side = lambda z, tag='hair': [(oval(z, y + .09, .085, .10), tag), (rpoly([(z - .06, .9), (z + .20, .9), (z + .17, y - .06), (z + .03, y)], .03), 'seat2')]
    inside = dict(sedan=[drape(1.12, .92, -.10), (Polygon([(.34, 2), (.34, .9), (.46, .9), (.44, 2)]), 'curtain')], taxi=[(rpoly([(.16, .9), (.34, .9), (.33, y + .03), (.20, y + .03)], .02), 'lace'), (rpoly([(.86, .9), (1.3, .9), (1.2, 1.10), (.94, 1.12)], .02), 'lace')], wagon=[], police=head_side(.12))[kind]
    c, r = cabin(base, roof, lambda x, z: H(x, z) - .01, Rf, wins, front, rear, [-.05, .35, .7, 1], inside=inside, shelf=shelf, dash=[(sbox(-1, .9, 1, 1.0), 'cabin')], frame='chrome' if kind == 'sedan' else 'trim')
    top = sh.top([0, .4, .7, hw], [zf, -1.7, -1.2, -.7, 0, .8, 1.6, 2, zr], hole=base.polygon(.012).union(sbox(-1, -.6, .3, 1.4)))
    parts += [c, r, cut(top, TOP, [(rpoly([(-1, zf - 1), (hw - .10, zf - 1), (hw - .10, -.70), (-1, -.76)], .01), 'paint@3')] + ([] if kind == 'wagon' else [(rpoly([(-1, 1.68), (hw - .16, 1.66), (hw - .12, zr + 1), (-1, zr + 1)], .01), 'paint@5')]), where=UP)]
    if old: parts += [rbox((hw - .10, .985, -1.18), (.13, .085, .07), .02, 'chrome'), rbox((hw - .10, .93, -1.17), (.02, .06, .02), .004, 'trim')]      # mirrors out on the wings
    else: parts.append(rbox((hw + .06, .985, -.42), (.17, .10, .09), .02, 'paint'))
    parts += [tyre(z, hw - .09, Rw, .19, cap='chrome' if old else 'rim', hub='paint' if old else 'rim2') for z in ax]
    if kind == 'wagon': parts += [tube([(0, h + .045, z), (rw - .02, h + .045, z), (rw + .02, h - .06, z)], .016, 4, 'trim', False) for z in (.18, 1.45)]
    sym = total(*parts); one = []
    num = dict(sedan='39', wagon='70', taxi='42', police='88')[kind]; one.append(plate_((0, .46, zr + .004), '湾岸 55', num, kana='み', holder=False, fine=False))
    at = lambda *q: [p for L_ in q for p in L_]
    if kind == 'sedan': one += [paint_on(c, FRONT, behind(.33, y), 1), paint_on(c, FRONT, facing(.33, y), -1), paint_on(c, FRONT, [(oval(.09, y + .03, .09, .075), 'hair'), (rpoly([(-.0, .9), (.24, .9), (.22, y - .03), (.02, y - .05)], .02), 'collar')], 1, .010)]
    if kind == 'taxi': one += [paint_on(c, FRONT, bench + behind(.33, y, 'hat', True), 1, .008), paint_on(c, FRONT, facing(.33, y, 'hat'), -1)]
    if kind == 'police': one += [paint_on(c, FRONT, behind(.33, y, 'hat'), 1), paint_on(c, FRONT, facing(.33, y, 'hat'), -1)]
    if kind == 'wagon':      # the big one's asleep; the small one waves
        kid = [(oval(.15, y + .055, .085, .088), 'hair'), (rpoly([(.02, .9), (.28, .9), (.26, y - .03), (.04, y - .03)], .03), 'accent')]; wave_ = [(oval(.375, y + .115, .036, .045, 8), 'skin'), (rpoly([(.27, .9), (.36, .9), (.40, y + .09), (.35, y + .09)], .01), 'accent'), (oval(.24, y + .02, .078, .085), 'skin')]
        one += [paint_on(c, FRONT, wave_ + kid, 1), paint_on(c, FRONT, facing(.33, y), -1), board(2.25, .48, 'decal', 'crate', (.27, h + .10, .80), .03), board(2.05, .46, 'kin', 'noren', (-.27, h + .10, .92), -.04), *([] if far else [flat(Polygon([(-.05, .0), (.07, .02), (.09, -.17), (.01, -.13), (-.04, -.20)]), (.27, h + .08, 1.93), 'crate')])]
    if old: one += [rbox((0, h + .055, .22), (.40, .02, .19), .006, 'trim'), rbox((0, h + .125, .22), (.34, .13, .13), .035, 'lampA'), swap(flat(glyphs('空', .10, bold=.004), (0, h + .125, .290), 'soot'), Soup(), 9)]
    if kind == 'police':
        one += [rbox((0, h + .055, .28), (1.18, .11, .25), .045, 'beacon'), rbox((0, h + .06, .28), (.22, .125, .27), .03, 'trim'), rbox((0, h + .0, .28), (1.0, .03, .2), .008, 'trim'), swap(flat(fit(glyphs('警察', .15, bold=.003), .44), (0, .83, zr - .018), 'soot'), Soup(), 9)]
    one.append(spout(-.5, .23, zr, .03)); return dict(size=[w, h, L], tail=[.62, .77, zr], head=[.6, .64, zf]), total(*one), sym

def boxcar(kind):
    """
    kei: somebody's grandmother's, round eyes, a bear in the back window and a learner's leaf. van: Sheep Express, last deliveries of the night. tofu: the tofu man's, with the horn he
    toots at five in the morning, a blue half-curtain and a white block for a sign.
    """
    kei, van, tofu = (kind == k for k in ('kei', 'van', 'tofu')); far = LEVEL[0] == 2; round_ = kei or tofu
    L, w, h, ax, Rw, belt, rake = dict(kei=(3.38, 1.47, 1.54, (-1.10, 1.14), .275, .955, .62), van=(4.68, 1.69, 2.08, (-1.42, 1.15), .325, 1.06, .55), tofu=(4.40, 1.66, 1.86, (-1.30, 1.10), .300, 1.02, .42))[kind]
    zf, zr = -L / 2 + .03, L / 2 + .03; hw = w / 2 - .01; by = belt
    W = curve((zf, hw - (.13 if tofu else .08)), (zf + .5, hw), (zr - .3, hw), (zr, hw - .03))
    mid = curve((zf, .76), (-1.25, .85), (-.80, .925), (0, .955), (zr, .97)) if kei else (lambda z: by)
    side = curve((.2, .04), (.45, .006), (.65, 0), (by, .03)); nose = curve((.2, .04), (.38, .0), (.6, .0), (by, .05 if kei else .07)); tail = curve((.2, .05), (.38, .0), (.6, .0), (by, .015))
    plan, H, sh, s, ex = shellcar(W, lambda x: zf + (.12 if tofu else .08) * (x / hw) ** 2, lambda x: zr - .03 * (x / hw) ** 2, .16, .09, mid, .02 if kei else .0, side, nose, tail, .20, .025 if kei else .006, ax, Rw, [ax[0] - .32, ax[0], ax[0] + .32, 0, ax[1] - .32, ax[1], ax[1] + .32], [0, .3, .6, 1, 2], flare=0)
    d = zf + (1.0 if kei else .42); m = .35 if kei else .02; doors = [(rpoly([(d, .27), (m, .27), (m, 2), (d + .1, 2)], .02), lambda t: t + '@1')] + ([] if kei else [(sbox(m + .04, .27, 1.05, 2), lambda t: t + '@2')])
    if kei: s = cut(s, SIDE, [(sbox(-9, 0, 9, .405), 'stripe2')], where=lambda c, n, t: t == 'paint'); s = cut(s, FRONT, [(sbox(-2, 0, 2, .405), 'stripe2')], where=lambda c, n, t: t == 'paint' and n[2] < -.5)
    if van: s = cut(s, SIDE, [(rpoly([(-9, .50), (.55, .50), (.85, .86), (9, .86), (9, .95), (.80, .95), (.50, .59), (-9, .59)], .004), 'letter')], where=OUT)
    if tofu:   # blue below a line that dips to a point under the windscreen
        dip = rpoly([(-9, 0), (9, 0), (9, .70), (-1.5, .70), (-9, .70)], .004); s = cut(s, SIDE, [(dip, 'noren'), (sbox(-9, .70, 9, .735), 'chrome')], where=lambda c, n, t: t == 'paint' and n[2] > -.35); v = Polygon([(-2, 0), (2, 0), (2, .82), (.70, .74), (0, .52), (-2, .52)]); s = cut(s, FRONT, [(v, 'noren'), (v.buffer(.03), 'chrome')], where=lambda c, n, t: t == 'paint' and n[2] < -.35)
    s = cut(s, SIDE, doors, where=OUT)
    if van: s = cut(s, SIDE, [(sbox(-9, .40, 9, .43), 'trim')], where=lambda c, n, t: n[0] > .3)
    lx = hw - .20
    if round_: ly, lr = (.62, .098) if kei else (.70, .105); s = cut(s, FRONT, [(disc(lx, ly, lr * .82, 14), 'head'), (disc(lx, ly, lr * 1.12, 16), 'chrome'), (rrect(lx - .07, ly - lr - .10, lx + .07, ly - lr - .04, .02), 'amber'), *([(rrect(-1, .57, lx - .16, .66, .03), 'gap')] if kei else [])], where=AHEAD)
    else: s = cut(s, FRONT, [(rrect(lx - .15, .60, lx + .13, .74, .02), 'head'), (rrect(-1, .63, lx - .17, .71, .01), 'gap'), (rrect(lx - .1, .42, lx + .1, .46, .01), 'amber')], where=AHEAD)
    tx = hw - .10; tl = [(disc(tx - .025, .72, .058, 12), 'red'), (disc(tx - .025, .58, .042, 10), 'amber')] if tofu else [(rrect(tx - .06, .82, tx + .045, 1.04 if van else by + .02, .01), 'red'), (rrect(tx - .06, .74, tx + .045, .81, .01), 'amber'), (rrect(tx - .06, .67, tx + .045, .73, .01), 'clear')]
    gate = rpoly([(-1, .44), (hw - .19, .44), (hw - .17, 3), (-1, 3)], .01); s = cut(s, FRONT, tl + ([(sbox(-1, .44, 1, .70), 'noren'), (sbox(-1, .70, 1, .735), 'chrome')] if tofu else [(gate, lambda t: t + '@5' if '@' not in t else t)]) + [(sbox(-1, .22, 1, .40), 'chrome' if round_ else 'soft')], where=BEHIND)
    s = cut(s, FRONT, [(sbox(-1, .30, 1, .40), 'chrome')], where=lambda c, n, t: round_ and n[2] < -.5)
    hb = hw - (.03 if kei else .012); z0 = zf + (.98 if kei else .13 if tofu else .10); base = Outline(curve((z0, hb - (.09 if tofu else .05)), (z0 + .5, hb), (zr, hb - .03)), lambda x: z0 + .10 * (x / hb) ** 2, lambda x: zr - .02 - .03 * (x / hb) ** 2, .12, .08); rw = hb - (.10 if kei else .09); r0 = z0 + rake; r1 = zr - (.26 if kei else .12 if van else .16)
    roof = Outline(lambda z: rw, lambda x: r0 + .07 * (x / rw) ** 2, lambda x: r1 - .03 * (x / rw) ** 2, .10, .09)
    Rf = lambda x, z: curve((r0 - .05, h - (.20 if van else .06)), (r0 + .5, h - (.03 if van else .0)), (r0 + 1.0, h), (r1 - .4, h), (r1 + .05, h - (.09 if tofu else .04)))(z) - (.07 if tofu else .04) * (abs(x) / rw) ** 2.4      # van: a raised roof, stepping up behind the cab
    t = (1.98 if van else h) - .15; b = by + (.06 if kei else .10); ws = [rpoly([(z0 + .20, b), (r0 + .10, t), (m - .04, t), (m - .04, b)], .03 if round_ else .02), rpoly([(m + .06, b), (m + .06, t), (r1 - .08 if kei else 1.0, t), (zr - .28 if kei else 1.0, b)], .04 if round_ else .02)] + ([rpoly([(1.10, b), (1.10, t), (r1 - .10, t), (zr - .22, b)], .04 if tofu else .02)] if not kei else [])
    front = rpoly([(-1, b - .04), (hb - .12, b - .04), (rw - .07, t), (-1, t + .015)], .04); rear = rpoly([(-1, b + .02), (hb - .13, b + .02), (rw - .09, t), (-1, t + .01)], .04); y = t - .27 if not kei else t - .24
    blue = [(unary_union([rpoly([(-.02 + i * .19, t - .17), (.15 + i * .19, t - .17), (.15 + i * .19, 3), (-.02 + i * .19, 3)], .003) for i in range(-1, 4)]), 'noren')]       # the half-curtain
    boxes = [(rrect(-.9, b - .2, .14, b + .16, .01), 'wood'), (rrect(.17, b - .2, .52, b + .27, .01), 'crate')]
    c, r = cabin(base, roof, (lambda x, z: H(x, z) - .035) if kei else (lambda x, z: by - .01), Rf, ws, front, rear, [r0 - .05, r0 + .5, .8, r1 + .02], frame='trim', seal=.012 if kei else 0, shelf=blue if tofu else [(sbox(-1, .5, 1, b + .05), 'seat2')] if kei else boxes, dash=[(sbox(-1, .5, 1, b), 'cabin')], inside=[(sbox(m + .2, b - .1, 9, b + .20), 'wood')] if van else [(sbox(m + .1, t - .16, 9, 3), 'noren')] if tofu else [])
    c = cut(c, SIDE, doors, where=lambda c, n, t: n[0] > .3 and '@' not in t and t == 'paint'); parts = [s, ex, c, r]
    if kei: parts.append(sh.top([0, .4, hw], [zf, -1.3, -.9, 0, zr], hole=base.polygon(.012)))
    parts.append(rbox((hw + .06, by + .14, z0 + .32), (.14, .17 if van else .10, .07), .02, 'trim' if van else 'chrome')); parts += [tyre(z, hw - .08, Rw, .16, cap='paint2w' if round_ else 'rim', hub='chrome' if round_ else 'rim2') for z in ax]
    if kei: parts += [tube([(rw - .10, h + .015, r0 + .15), (rw - .10, h + .05, r0 + .25), (rw - .10, h + .05, r1 - .2), (rw - .10, h + .0, r1 - .1)], .013, 4, 'chrome', False)]
    sym = total(*parts); one = [plate_((0, .33 if van else .565 if kei else .335, zr + .012), '湾岸', dict(kei='15', van='73', tofu='10')[kind], yellow=kei, holder=False, fine=False), spout(.35, .20, zr, .025), paint_on(c, FRONT, facing(.33, y - (.05 if not kei else 0)), -1)]
    if kei:       # the bear, a learner's leaf, a ball on the aerial
        x, q = -.20, b + .13; bear = [(disc(x, q - .028, .032, 8), 'shibaw'), (disc(x, q, .085, 14).union(disc(x - .070, q + .070, .034, 8)).union(disc(x + .070, q + .070, .034, 8)), 'shiba'), (oval(x, q - .16, .11, .11), 'shiba')]; one += [paint_on(c.mirror(), FRONT, bear, 1), paint_on(c, FRONT, behind(.33, y), 1)]
        a, y_, z = -.40, .70, zr + .006; one += [flat(Polygon([(a, y_ - .075), (a, y_ + .025), (a - .055, y_ + .080), (a - .055, y_ - .020)]), (0, 0, z), 'kin'), flat(Polygon([(a, y_ - .075), (a, y_ + .025), (a + .055, y_ + .080), (a + .055, y_ - .020)]), (0, 0, z), 'leaf')]
        if not far: one += [tube([(-.42, h - .03, r0 + .1), (-.44, h + .42, r0 + .32)], .006, 3, 'trim', False), lathe([(-.035, 0), (0, .035), (.035, 0)], 6, 'crate', 'y').move((-.44, h + .43, r0 + .325))]
    if van:
        X, Y, k_ = 0, .76, 1.85; wool = unary_union([disc(X + dx * k_, Y + dy * k_, q * k_, 9) for dx, dy, q in ((0, 0, .075), (-.08, .012, .050), (.08, .010, .052), (-.04, .055, .046), (.04, .055, .046), (-.04, -.045, .042), (.045, -.045, .042))]).simplify(.006); legs = unary_union([sbox(X + dx - .018, Y - .235, X + dx + .018, Y - .10) for dx in (-.10, -.05, .06, .11)])
        face = oval(X - .215, Y + .03, .062, .078, 10).union(oval(X - .275, Y + .06, .038, .018, 6)).union(oval(X - .155, Y + .075, .038, .018, 6)); z = zr + .008
        one += [flat(face, (0, 0, z + .004), 'soot'), flat(wool, (0, 0, z), 'decal'), flat(legs, (0, 0, z - .002), 'soot'), paint_on(c, FRONT, behind(.33, y - .05), 1)]
        fl = affinity.translate(affinity.scale(wool.union(legs), 1.1, 1.1, origin=(X, Y)), 0, -Y)
        for d_ in (-1, 1): one.append(swap(flat(fit(glyphs('ひつじ便', .24, bold=.004), 1.1), (d_ * (hw + .004), .77, -.36), 'letter', (d_, 0, 0)), Soup(), 14))
        one += [tube([(x, h + .07, -.35), (x, h + .07, 1.95)], .018, 4, 'steel', False) for x in (.12, .46)] + [rbox((.29, h + .07, q), (.34, .02, .03), .004, 'steel') for q in np.linspace(-.2, 1.8, 5)]
    if tofu:
        z = zr + .010; cube = lambda k: [(Polygon([(-.13 * k, -.10 * k), (.13 * k, -.10 * k), (.13 * k, .06 * k), (-.13 * k, .06 * k)]), 'decal'), (Polygon([(-.13 * k, .065 * k), (.13 * k, .065 * k), (.19 * k, .135 * k), (-.07 * k, .135 * k)]), 'shibaw'), (Polygon([(.135 * k, -.10 * k), (.195 * k, -.03 * k), (.195 * k, .13 * k), (.135 * k, .06 * k)]), 'lace')]
        one += [flat(p, (-.30, .575, z), t_) for p, t_ in cube(.78)] + [swap(flat(fit(glyphs('とうふ', .17, bold=.006), .52), (.26, .575, z), 'decal'), Soup(), 9)]
        for d_ in (-1, 1):
            q = (d_ * (hw + .006), .50, .55); one += [flat(p if d_ > 0 else p, q, t_, (d_, 0, 0)) for p, t_ in cube(1.1)]; one.append(swap(flat(fit(glyphs('とうふ', .24, bold=.006), .76), (d_ * (hw + .006), .50, -.12 if d_ > 0 else -.12), 'decal', (d_, 0, 0)), Soup(), 13))
        horn = lathe([(0, .03), (.16, .055), (.29, .155), (.17, .0)], 11, ['brass', 'brass', 'gap'], 'z'); one += [horn.turn('y', math.pi).move((-.16, h + .15, r0 + .42)), horn.move((-.16, h + .15, r0 + .52)), rbox((-.16, h + .03, r0 + .47), (.06, .14, .12), .01, 'trim'), *[rbox((.28, h + .09 + i * .125, r0 + 1.35), (.62, .115, .46), .012, 'wood' if i else 'decal') for i in range(2)]]
    return dict(size=[w, h, L], tail=[tx, .9, zr], head=[lx, .67, zf]), total(*one), sym

def cabbage(x, y, z, r, a):
    s = lathe([(-r * .35, r * .92), (r * .30, r), (r * .82, r * .55), (r * .95, 0)], 6, ['cabbage2', 'cabbage', 'cabbage'], 'y'); return s.turn('y', a).turn('x', a * .3).move((x, y, z))

def keitora():
    """The little lorry every farm has: up since two with cabbages for the market, and a dog who watches the road behind."""
    L, w, h = 3.38, 1.475, 1.76; zf, zr = -1.66, 1.70; hw = w / 2 - .01; ax = (-1.06, .86); Rw = .265; far = LEVEL[0] == 2; zc = -.44
    nose = curve((.30, .05), (.6, .0), (.95, .02), (1.76, .40)); plan, sh, s, top = bigbox(L, hw * 2, .28, h, zf, zc, .16, (0, .22, .45, .56, 1, 1.5, 2), curve((.3, .02), (.6, .0), (.95, .01), (1.76, .10)), [ax[0] - .3, ax[0], ax[0] + .3, -.62], rs=.10, nose=nose)
    s, e = arch(s, ax[0], Rw * .97, Rw * 1.16, inn=.40, segs=(16, 14, 7)[LEVEL[0]], lip=.012); parts = [e]
    win = rpoly([(-1.36, 1.02), (-1.16, 1.60), (-.60, 1.60), (-.60, 1.02)], .03); door = rpoly([(-1.44, .42), (-1.44, .95), (-1.21, 1.67), (-.53, 1.67), (-.53, .42)], .03); t = 1.60
    head_ = [(oval(-.80, 1.42, .085, .10), 'hat'), (oval(-.82, 1.37, .075, .095), 'skin'), (rpoly([(-.92, .9), (-.64, .9), (-.66, 1.24), (-.78, 1.29), (-.90, 1.22)], .03), 'shirt')]
    s = cut(s, SIDE, ([] if far else head_) + [(win, 'glass'), (win.buffer(.012), 'trim'), (door, 'paint@1'), (sbox(-9, .28, 9, .44), 'stripe2')], where=OUT)
    wf = rpoly([(-2, 1.0), (.60, 1.0), (.56, 1.60), (-2, 1.62)], .05); s = cut(s, FRONT, [(sbox(-2, .9, 2, 1.05), 'cabin'), (wf, 'glass'), (wf.buffer(.014), 'trim'), (disc(.50, .72, .088, 14), 'head'), (disc(.50, .72, .118, 16), 'chrome'), (rrect(.42, .52, .60, .57, .02), 'amber'), (rrect(-2, .60, .30, .66, .02), 'gap'), (sbox(-2, .28, 2, .46), 'stripe2')], where=AHEAD)
    s = cut(s, FRONT, [(sbox(-2, .28, 2, .46), 'stripe2')], where=lambda c, n, t: n[2] < -.5 and t == 'paint')
    wb = rpoly([(-2, 1.10), (.52, 1.10), (.49, 1.56), (-2, 1.57)], .04); s = cut(s, FRONT, [(sbox(-2, 1.0, 2, 1.16), 'seat2'), (wb, 'glass'), (wb.buffer(.012), 'trim')] if not far else [(wb, 'glass')], where=BEHIND)
    parts += [s, top, rbox((hw + .08, 1.14, -1.34), (.14, .16, .05), .02, 'trim')]
    # the bed: thin sides you can see over, a headboard, a bar under the tail
    parts += [rbox((hw - .015, .76, .65), (.03, .29, 2.09), .004, 'paint'), rbox((0, .76, zr - .015), (hw * 2 - .03, .29, .03), .004, 'paint'), rbox((0, .63, .65), (hw * 2 - .06, .04, 2.05), .004, 'belly'), rbox((0, .50, .55), (.95, .20, 2.1), .004, 'under'), tube([(0, 1.58, zc + .07), (hw - .10, 1.58, zc + .07), (hw - .06, .8, zc + .07)], .018, 4, 'steel', False), rbox((0, .42, zr - .06), (1.2, .08, .06), .01, 'trim')]
    parts += [flat(sbox(-.012, -.13, .012, .13), (hw + .002, .76, z), 'trim', (1, 0, 0)) for z in (-.1, .65, 1.4)] + [rbox((.545, .515, zr - .03), (.24, .095, .05), .01, 'red'), flat(sbox(-.045, -.035, .045, .035), (.60, .515, zr - .002), 'amber'), rbox((hw - .14, .30, ax[1] + .40), (.22, .26, .015), .003, 'trim')]
    parts += [tyre(ax[0], hw - .09, Rw, .15, cap='paint2w', hub='chrome'), tyre(ax[1], hw - .09, Rw, .15, cap='paint2w', hub='chrome')]; sym = total(*parts)
    one = [plate_((0, .40, zr + .012), '湾岸', '31', yellow=True, holder=False, fine=False, w=.30, h=.15), paint_on(s, FRONT, facing(.31, 1.27, 'hat'), -1), paint_on(s, FRONT, behind(.31, 1.27, 'hat'), 1)]
    rnd = np.random.default_rng(4); r = .155
    for i, (y, zs, xs) in enumerate(((.80, np.arange(-.12, 1.0, .285), (-.52, -.18, .18, .52)), (1.02, np.arange(.0, .80, .285), (-.36, .0, .36)), (1.22, (.18, .46), (-.17, .17)))):
        for z in zs:
            for x in xs:
                if i == 0 and abs(x) < .3 and z < .75 or i == 1 and x == 0 and z < .5: continue     # nobody can see these
                one.append(cabbage(x + rnd.uniform(-.03, .03), y + rnd.uniform(-.02, .03), z + rnd.uniform(-.03, .03), r * rnd.uniform(.92, 1.08), rnd.uniform(-1, 1)))
    # the dog
    x, z = .30, 1.34; dog = lambda *q: total(*q)
    body_ = lathe([(0, .13), (.12, .135), (.26, .105), (.36, .075)], 8, ['shiba'] * 3, 'y').move((x, .65, z)); chest = lathe([(.02, .10), (.18, .095), (.32, .055)], 6, 'shibaw', 'y', arc=(-1.0 + math.pi / 2, 1.0 + math.pi / 2)).move((x, .65, z + .045)) if False else flat(rpoly([(-.075, .02), (.075, .02), (.05, .30), (-.05, .30)], .02), (x, .66, z + .138), 'shibaw', (0, .18, 1))
    hd = total(lathe([(-.11, .04), (-.07, .115), (.03, .12), (.10, .07), (.115, 0)], 9, 'shiba', 'y'), flat(oval(0, -.035, .072, .055, 10), (0, 0, .117), 'shibaw', (0, -.1, 1)), rbox((0, -.03, .135), (.055, .05, .06), .012, 'shibaw'), flat(oval(0, 0, .018, .013, 6), (0, -.012, .168), 'soot'), *[flat(oval(d * .048, .035, .013, .016, 6), (0, 0, .121), 'soot') for d in (-1, 1)], *[poly3([(d * .10, .06, .0), (d * .02, .105, .0), (d * .085, .19, -.01)], 'shiba', (0, 0, 1)) for d in (-1, 1)]); one += [body_, chest, hd.turn('y', .25).move((x, 1.12, z + .02)), tube([(x - .05, .74, z - .12), (x - .19, .86, z - .10), (x - .16, .99, z - .04), (x - .08, .95, z - .03)], [.05, .055, .045, .02], 5, 'shiba', False), lathe([(0, .088), (.03, .088)], 8, 'crate', 'y').move((x, 1.0, z))]
    return dict(size=[w, h, L], tail=[.545, .515, zr], head=[.50, .72, zf]), total(*one), sym

def bigbox(L, w, y0, h, zf, zr, r=.12, vs=(0, 1, 2), side=None, zs=(), yb=None, rs=.05, nose=None, tail=None):
    hw = w / 2; plan = Outline(lambda z: hw, lambda x: zf + .0 * x, lambda x: zr + .0 * x, r, .06, .6); z0 = lambda y: 0
    sh = Shell(plan, lambda x, z: h - .02 * (abs(x) / hw) ** 3, lambda y, z: side(y) if side else 0, lambda y, x: nose(y) if nose else 0, lambda y, x: tail(y) if tail else 0, lambda t: y0, lambda t: rs)
    return plan, sh, sh.sides(plan.ts(1, 3, zs, 1, 1), vs), sh.top([0, hw * .6, hw], [zf, (zf + zr) / 2, zr])

def mural(D, layers, at, n):
    """Overlapping shapes, first on top, as flat pieces that don't lie on one another."""
    used = Polygon(); out = []
    for q, t in layers: a = q.buffer(0).intersection(D).difference(used); used = used.union(a); out.append(flat(a, at, t, n))
    return total(*out)

def lorry(deko):
    """truck: Star Express, a shooting star down its side and a row of toys on the dashboard. deko: the same lorry, loved for twenty years: a wave the length of it, and lamps."""
    L, w = 9.5, 2.36; zf, zr = -4.72, 4.72; hw = w / 2; ax = (-3.35, 1.95, 3.10); Rw = .47; parts, one = [], []; far = LEVEL[0] == 2
    # cab
    nose = curve((.55, .06), (.9, .0), (1.4, .0), (2.55, .22)); plan, sh, s, top = bigbox(L, w - .04, .52, 2.62, zf, zf + 1.92, .24, (0, .2, .42, .6, 1, 1.5, 2), curve((.5, .0), (1.5, .0), (2.6, .08)), [ax[0] - .55, ax[0], -2.95], rs=.16, nose=nose)
    s, e = arch(s, ax[0], Rw, Rw * 1.16, inn=.78, segs=(14, 14, 7)[LEVEL[0]]); parts.append(e)
    win = rpoly([(-4.35, 1.62), (-4.20, 2.36), (-3.30, 2.36), (-3.30, 1.62)], .06); arm = [(oval(-3.66, 2.06, .13, .15), 'hat'), (oval(-3.69, 1.99, .115, .15), 'skin'), (rpoly([(-3.95, 1.5), (-3.42, 1.5), (-3.45, 1.80), (-3.60, 1.87), (-3.85, 1.78)], .04), 'shirt')]
    s = cut(s, SIDE, ([] if far else arm) + [(win, 'glass')], where=OUT); s = cut(s, SIDE, [(rpoly([(-4.45, .80), (-4.30, 2.45), (-3.22, 2.45), (-3.22, 1.0), (-2.9, .9)], .03), lambda t: t if t != 'paint' else 'paint@1')] + ([] if deko else [(sbox(-9, 1.18, 9, 1.40), 'shop')]), where=OUT)
    if not deko: s = cut(s, SIDE, [(sbox(-9, 1.18, 9, 1.40), 'shop')], where=lambda c, n, t: t == 'paint@1')
    toys = [(p, t) for x, t in ((.14, 'shiba'), (.44, 'decal'), (.72, 'pink')) for p, t in ((oval(x, 1.66, .085, .085, 9).union(disc(x - .06, 1.735, .034, 6)).union(disc(x + .06, 1.735, .034, 6)), t),)]
    screen = rpoly([(-2, 1.52), (.98, 1.55), (.93, 2.33), (-2, 2.36)], .07)
    s = cut(s, FRONT, ([] if far else [(p.intersection(screen), t) for p, t in toys + [(sbox(-2, 1.4, 2, 1.61), 'cabin')]]) + [(screen, 'glass'), (disc(.80, .92, .115, 14) if deko else rrect(.62, .82, 1.04, 1.0, .03), 'head'), (rrect(-2, .84, .54, .98, .02), 'gap'), (rrect(-2, 1.12, .80, 1.30, .02), 'soft'), (sbox(-2, .3, 2, .74), 'chrome' if deko else 'soft'), *([(rpoly([(-2, 1.33), (.60, 1.33), (1.3, 1.46), (1.3, 1.52), (.55, 1.42), (-2, 1.42)], .005), 'kin')] if deko else []), (rrect(.86, 1.08, 1.06, 1.16, .02), 'amber')], where=AHEAD)
    parts += [s, top, rbox((hw + .13, 1.95, zf + .30), (.16, .46, .10), .03, 'trim'), rbox((hw + .02, 2.22, zf + .33), (.24, .03, .03), .004, 'trim')]
    if not deko: one.append(rbox((0, .40, zf + .10), (w - .36, .20, .12), .03, 'trim'))
    one += [paint_on(s, FRONT, facing(.55, 1.92, 'hat'), -1)]
    # chassis, seen under the box
    parts += [rbox((.42, .72, 1.0), (.12, .24, 7.2), .004, 'under'), rbox((hw - .12, .60, -.6), (.06, .46, 3.2), .004, 'steel' if deko else 'belly')]; one.append(rbox((0, .50, zr - .05), (w - .3, .12, .10), .004, 'steel'))
    # the box
    b0, b1, h0, h1 = zf + 2.02, zr, .98, 3.30; bh = w / 2 + .02
    p2, sh2, bs, bt = bigbox(L, bh * 2, h0, h1, b0, b1, .05, (0, 1, 2), None, [], rs=.04); bs.tag = ['box' if t == 'paint' else t for t in bs.tag]; bt.tag = ['box'] * len(bt); frame_ = 'chrome' if deko else 'steel'
    bs = cut(bs, FRONT, [(sbox(-2, h0 + .08, bh - .07, h1 - .08), 'box@2'), (sbox(-2, h0, 2, h1), frame_)], where=BEHIND); bs = cut(bs, SIDE, [(sbox(-9, h0, 9, h0 + .09), frame_), (sbox(-9, h1 - .09, 9, h1), frame_)], where=OUT)
    parts += [bs, bt, rbox((.028, (h0 + h1) / 2, b1 + .012), (.014, h1 - h0 - .18, .02), .004, 'steel'), rbox((.30, (h0 + h1) / 2, b1 + .025), (.022, h1 - h0 - .14, .03), .004, 'chrome')]
    # tail lamps in a bar, flaps
    if deko: parts += [flat(disc(.40 + i * .24, .74, .092, 10), (0, 0, zr + .035), 'red') for i in range(3)] + [rbox((.64, .74, zr + .01), (.76, .22, .04), .004, 'chrome')]
    else: parts.append(rbox((.83, .74, zr + .012), (.50, .14, .05), .004, 'red')); parts.append(flat(sbox(-.06, -.06, .06, .06), (1.0, .74, zr + .040), 'amber'))
    parts += [rbox((hw - .24, .42, ax[2] + .62), (.42, .50, .02), .004, 'trim')]
    parts += [tyre(ax[0], hw - .17, Rw, .28, deep=.95, hub='steel')] + [tyre(z, hw - .20, Rw, .36, deep=-.1, hub='steel') for z in ax[1:]]
    O = np.array([bh + .006, 0, 0])      # murals on the flank: x runs forward from the middle of the lorry
    if deko:
        cols = ['lampA', 'lampG', 'lampR', 'lampB']; q = 0
        for y, z0, z1, m in ((h0 - .06, b0 + .3, b1 - .2, 8), (h1 + .035, b0 + .3, b1 - .2, 6)):
            for z in np.linspace(z0, z1, m): parts.append(poly_lamp((bh + .012, y, z), .060, cols[q % 4])); q += 1
        for i, x in enumerate(np.linspace(.16, bh - .08, 4)): parts += [poly_lamp((x, h1 + .05, b1 + .01), .055, cols[i % 4], 'z'), poly_lamp((x, h0 - .055, b1 + .03), .05, cols[(i + 2) % 4], 'z')]
        one += [rbox((0, 2.86, zf + .42), (2.1, .34, .16), .004, 'chrome'), rbox((0, 2.86, zf + .345), (1.6, .24, .05), .004, 'lampW'), rbox((0, .60, zf - .05), (2.3, .34, .22), .05, 'chrome')]; parts += [poly_lamp((x, 3.07, zf + .42), .055, 'lampA', '-z') for x in (.2, .55, .9)]
        swell = lambda pts, w0, w1: Polygon([(x, y) for x, y in pts] + [(9, -9), (-9, -9)])
        curl = Polygon([(2.55, 1.0), (2.45, 1.50), (2.05, 1.95), (1.45, 2.42), (.70, 2.78), (-.10, 2.92), (-.85, 2.80), (-1.35, 2.48), (-1.50, 2.10), (-1.36, 1.86), (-1.12, 1.98), (-1.05, 2.22), (-.72, 2.42), (-.22, 2.42), (.22, 2.18), (.48, 1.84), (.50, 1.52), (.20, 1.32), (-.50, 1.24), (-3.6, 1.42), (-3.6, .9), (2.55, .9)])
        lip = unary_union([curl.intersection(affinity.translate(curl, .0, -.0)).difference(affinity.translate(affinity.scale(curl, .985, .90, origin=(0, .9)), .10, 0)), *[disc(-1.42 + i * .13, 1.92 + .05 * (i % 2), .10, 8) for i in range(3)], *[disc(x, y, .09, 8) for x, y in ((-1.52, 2.30), (-1.20, 2.62), (-.62, 2.90))]]).simplify(.035)
        fore = Polygon([(-3.6, .9), (-3.6, 1.22), (-2.8, 1.36), (-2.0, 1.20), (-1.1, 1.05), (-.1, 1.22), (.9, 1.42), (1.7, 1.24), (2.55, 1.30), (2.55, .9)])
        parts.append(mural(sbox(-b1 + .06, h0 + .11, -b0 - .06, h1 - .11), [(lip, 'decal'), (fore, 'pic2'), (curl.simplify(.02), 'pic1'), (disc(-2.55, 2.45, .46, 22), 'kin')], O, (1, 0, 0)))
        # the doors: a red sun, the mountain, a breaking wave
        z = b1 + .006; D = sbox(-bh + .10, h0 + .10, bh - .10, h1 - .10)
        sun = disc(-.28, 2.55, .46, 24); mt = Polygon([(-2, 1.3), (-.95, 1.62), (-.22, 2.38), (-.05, 2.44), (.10, 2.38), (.98, 1.60), (2, 1.3)]); snow = Polygon([(-.50, 2.08), (-.22, 2.38), (-.05, 2.44), (.10, 2.38), (.40, 2.10), (.24, 2.14), (.12, 2.02), (-.02, 2.16), (-.16, 2.00), (-.30, 2.15)])
        wave = Polygon([(-2, .9), (-2, 1.62), (-.95, 1.56), (-.5, 1.42), (-.1, 1.46), (.25, 1.70), (.55, 1.98), (.92, 2.02), (1.14, 1.80), (1.10, 1.60), (.98, 1.76), (.80, 1.76), (.74, 1.55), (.92, 1.34), (2, 1.25), (2, .9)]); foam = Polygon([(.25, 1.70), (.55, 1.98), (.92, 2.02), (1.14, 1.80), (1.10, 1.60), (1.02, 1.78), (.90, 1.90), (.62, 1.86), (.36, 1.62)]); wave2 = Polygon([(-2, .9), (-2, 1.36), (-.8, 1.26), (-.2, 1.10), (.5, 1.28), (2, 1.05), (2, .9)])
        one += [mural(D, [(foam, 'decal'), (wave2, 'pic2'), (wave, 'pic1'), (snow, 'decal'), (mt, 'pic3'), (sun, 'crate'), (D, 'pic4')], (0, 0, z), (0, 0, 1)), swap(total(flat(glyphs('一番', .34, bold=.012).simplify(.018), (-.71, 2.98, z + .004), 'soot'), flat(glyphs('星', .34, bold=.012).simplify(.018), (.71, 2.98, z + .004), 'soot')), Soup(), 16)]
    else:
        # a wind deflector, marker lamps along the cab
        a, b = zf + .55, zf + 1.95; X = .92; pts = [np.array(p) for p in ((X, 2.60, a), (X - .10, 3.20, b), (X, 2.60, b), (0, 3.24, b), (0, 2.62, a))]
        parts += [poly3([pts[0], pts[2], pts[1]], 'paint', (1, .12, 0)), poly3([pts[4], pts[0], pts[1], pts[3]], 'paint@3', (0, 1, -.9)), *[rbox((x, 2.63, zf + .50), (.11, .055, .07), .004, 'lampA') for x in (.34, .82)]]
        # the star and its tail, all the way down the side
        S_ = star(1.55, 2.28, .56, .25); trail = lambda y0, h_, x1, bend: Polygon([(1.35, y0 + h_), *[(1.35 - (1.35 - x1) * t, y0 + h_ * (1 - t) ** .8 - bend * t * t) for t in (.35, .7)], (x1, y0 - bend), *[(1.35 - (1.35 - x1) * t, y0 - h_ * (1 - t) ** .8 - bend * t * t) for t in (.7, .35)], (1.35, y0 - h_)])
        parts.append(mural(sbox(-9, 0, 9, 9), [(S_, 'kin'), (trail(2.30, .13, -4.2, .30), 'shop'), (trail(2.62, .07, -2.6, .20), 'pic1'), (trail(1.96, .08, -3.3, .38), 'pic1')], O, (1, 0, 0)))
        for d in (-1, 1): one.append(swap(flat(glyphs('ほし', .46, bold=.006), (d * (bh + .006), 1.40, 3.0 if d > 0 else 3.0), 'shop', (d, 0, 0)), Soup(), 20))
        one += [flat(star(-.02, 2.05, .62, .28), (-.0, .10, b1 + .046), 'kin'), swap(flat(glyphs('ほし', .30, bold=.006), (-.62, 1.32, b1 + .006), 'shop') + flat(glyphs('便', .30, bold=.006), (.68, 1.32, b1 + .006), 'shop'), Soup(), 16)]
    one.append(plate_((0, .30, zr + .02), '湾岸', '10' if deko else '55', w=.44, h=.22, holder=False, fine=False))
    return dict(size=[w, 3.35, L], tail=[.83, .74, zr], head=[.83, .91, zf]), total(*one), total(*parts)
def star(x, y, a, b): return Polygon([(x + (a if i % 2 == 0 else b) * math.sin(math.pi * i / 5), y + (a if i % 2 == 0 else b) * math.cos(math.pi * i / 5)) for i in range(10)])
def poly_lamp(p, r, tag, face='x'):
    s = lathe([(0, r), (r * .7, 0)], 6, tag, smooth_=False)
    if face == 'z': s = s.turn('y', -math.pi / 2)
    if face == '-z': s = s.turn('y', math.pi / 2)
    return s.move(p)

def coach():
    """The night coach to the coast: curtains drawn, heads against the glass, and one person still reading."""
    L, w = 10.8, 2.46; zf, zr = -5.36, 5.36; hw = w / 2; ax = (-3.0, 2.75); Rw = .48; h = 3.22; far = LEVEL[0] == 2
    nose = curve((.35, .05), (.7, .0), (1.2, .02), (3.2, .40)); tail = curve((.35, .04), (.7, .0), (1.6, .0), (3.2, .16)); side = curve((.35, .02), (.8, .0), (1.6, .0), (3.2, .10))
    plan, sh, s, top = bigbox(L, w, .34, h, zf, zr, .34, (0, .14, .42, .80, 1, 1.5, 2), side, [ax[0] - .56, ax[0], ax[0] + .56, 0, ax[1] - .56, ax[1], ax[1] + .56], rs=.18, nose=nose, tail=tail); parts = []
    for z in ax: s, e = arch(s, z, Rw, Rw * 1.14, inn=.8, segs=(14, 14, 7)[LEVEL[0]]); parts.append(e)
    ys0, ys1 = 1.62, 2.62; X = lambda i: -4.30 + i * 1.22; wins = [sbox(X(i) + .04, ys0 + .04, X(i) + 1.10, ys1 - .04).buffer(.04, quad_segs=1) for i in range(8)]; people = []
    if not far:
        z = X(3) + .52; people += [(oval(z, 2.10, .12, .145), 'hair'), (rpoly([(z - .18, 1.6), (z + .22, 1.6), (z + .20, 1.92), (z - .10, 1.96)], .04), 'accent'), (rpoly([(z - .42, 1.78), (z - .20, 1.72), (z - .16, 1.92), (z - .38, 2.00)], .01), 'decal'), (wins[3], 'reading')]      # reading
        for i in (0, 5): z = X(i) + .60; people += [(oval(z, 1.96, .13, .13), 'hair'), (rpoly([(z - .06, 1.6), (z + .34, 1.6), (z + .30, 1.86), (z, 1.84)], .04), 'shirt')]
    curt = [(rpoly([(X(i) + .02, ys0), (X(i) + (.40 if i in (2, 5) else 1.12), ys0), (X(i) + (.30 if i in (2, 5) else 1.12), ys1), (X(i) + .02, ys1)], .02), 'curtain') for i in (1, 2, 4, 5, 6, 7)]
    band_ = rpoly([(-9, .92), (-1.5, .92), (1.0, 1.36), (9, 1.36), (9, 1.50), (.9, 1.50), (-1.6, 1.06), (-9, 1.06)], .01); band2 = rpoly([(-9, .74), (-1.4, .74), (1.1, 1.18), (9, 1.18), (9, 1.28), (1.05, 1.28), (-1.5, .84), (-9, .84)], .01)
    crescent = disc(3.95, .92, .24, 18).difference(disc(4.06, .98, .21, 16)).buffer(0)
    s = cut(s, SIDE, people + curt + [(w_, 'glass') for w_ in wins] + [(sbox(X(0) - .05, ys0 - .05, X(7) + 1.19, ys1 + .05), 'trim'), (crescent, 'kin'), (band_, 'paint2'), (band2, 'stripe2')], where=OUT)
    screen = rpoly([(-2, 1.30), (1.06, 1.32), (.98, 2.52), (-2, 2.56)], .10)
    s = cut(s, FRONT, ([] if far else [(sbox(-2, 1.2, 1.2, 1.46).intersection(screen), 'cabin')]) + [(screen, 'glass'), (disc(.94, .78, .10, 12), 'head'), (disc(.70, .78, .085, 12), 'head'), (rrect(-2, 2.66, .62, 2.92, .03), 'lampW'), (rrect(.62, .94, 1.06, 1.02, .02), 'amber'), (sbox(-2, .3, 2, .56), 'chrome')], where=AHEAD)
    s = cut(s, FRONT, [(sbox(.06, 1.78, .90, 2.46), 'curtain'), (rpoly([(-2, 1.75), (.98, 1.75), (.92, 2.48), (-2, 2.50)], .08), 'glass'), (rrect(-2, 2.60, .52, 2.82, .03), 'lampW'), (disc(1.03, 1.26, .085, 10), 'red'), (disc(1.03, 1.05, .085, 10), 'red'), (disc(1.03, .84, .075, 10), 'amber'), (rrect(-2, .72, .84, 1.30, .03), 'soft'), (sbox(-2, .3, 2, .52), 'chrome'), (sbox(-2, 1.42, 2, 1.56), 'paint2'), (sbox(-2, 1.36, 2, 1.40), 'stripe2')], where=BEHIND)
    if not far: s = cut(s, FRONT, [(sbox(-2, .82 + i * .16, .78, .88 + i * .16), 'gap') for i in range(3)], where=lambda c, n, t: t == 'soft' and c[2] > 5 and c[1] > .6)
    middle = [rbox((.0, h + .03, 1.6), (1.5, .20, 2.4), .004, 'paint', taper=(.86, .90)), rbox((0, .46, 0), (1.55, .2, L - .4), .004, 'under')]
    parts += [s, top, rbox((hw + .14, 2.25, zf + .10), (.16, .42, .14), .004, 'trim'), rbox((hw + .02, 2.52, zf + .16), (.28, .04, .05), .004, 'trim')]
    parts += [tyre(ax[0], hw - .16, Rw, .28, deep=.95, hub='steel'), tyre(ax[1], hw - .20, Rw, .38, deep=-.1, hub='steel')] + [poly_lamp((x, h - .06, zr - .20), .05, 'lampA', 'z') for x in (.5, .95)]
    one = [swap(flat(fit(glyphs('夜行', .20, bold=.004).simplify(.008), .94), (0, 2.71, zr - .058), 'soot'), flat(sbox(-.34, -.045, .34, .045), (0, 2.71, zr - .058), 'soot'), 12), plate_((0, .60, zr + .012), '湾岸', '24', w=.44, h=.22, holder=False, fine=False), paint_on(s, FRONT, facing(.62, 1.80, 'hat'), -1), *middle]
    for d in (-1, 1): one.append(swap(flat(glyphs('ツキヨ', .34, bold=.004).simplify(.012), (d * (hw + .006), .76, 1.0), 'shop', (d, 0, 0)), Soup(), 16))
    return dict(size=[w, h, L], tail=[1.06, 1.17, zr], head=[.83, .76, zf]), total(*one), total(*parts)

def make(kind):
    f = {'truck': lambda: lorry(False), 'deko': lambda: lorry(True), 'bus': coach, 'tora': keitora}.get(kind) or (lambda: boxcar(kind) if kind in ('kei', 'van', 'tofu') else saloon(kind)); info, one, sym = f()
    # where its lamps really are, for whoever draws their glow: the middle of the lens, right-hand side, on its surface
    for k, tags, end in (('head', ('head',), -1), ('tail', ('red',), 1)):
        q = sym.pick(lambda t: t.split('@')[0] in tags)[0].P; q = q[np.sign(q[..., 2].mean(1)) == end]; b = q.reshape(-1, 3); info[k] = [round(float((b[:, a].min() + b[:, a].max()) / 2), 3) for a in (0, 1)] + [round(float((b[:, 2] * end).max() * end), 3)]
    info = dict(axles=[0, 0], track=[0, 0], tyre=.3, wide=[1, 1], exhaust=[], **info)
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False)))

def build(kind):
    """Up close, and a plain version for further away: no seams, no small parts, the same colours in the same places."""
    LEVEL[0] = 1; near = make(kind); LEVEL[0] = 2; far = make(kind); LEVEL[0] = 0; s, o = far['groups']['body'][0], far['groups']['one'][0]
    for q in (s, o): q.tag = [t.split('@')[0] for t in q.tag]
    s = s.without('under'); near['groups'].update(far=(s, True), farone=(o, False)); return near
