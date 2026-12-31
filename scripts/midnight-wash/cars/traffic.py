"""Everything else on the road, about 2,000 triangles each. One mesh per kind, wheels included, opaque glass with somebody's shape behind it."""
from kit import *
from body import *
from parts import plate as plate_, fit, glyphs, pipe

KINDS = ['kei', 'sedan', 'van', 'taxi', 'truck', 'deko', 'bus', 'police']

def tyre(z, x, R, w, rim='steel', cap='rim'):
    """A turning wheel, drawn blurred: tyre, a pale dish, a dark ring."""
    h = w / 2
    if LEVEL[0] == 2: return lathe([(-h, R), (h, R), (h, R * .62), (h, 0)], 15, ['tyre', 'tyreside', cap], smooth_=False).move((x, R, z))
    p = [(-h, R * .5), (-h * .8, R), (h * .7, R), (h, R - .03), (h, R * .64), (h * .62, R * .56), (h * .62, R * .30), (h * .9, 0)]
    return lathe(p, 14 if R > .4 else 12, ['gap', 'tyre', 'tyreside', 'tyreside', cap, rim, cap], smooth_=False).move((x, R, z))

def shellcar(W, ZF, ZR, rf, rr, mid, crown, side, nose, tail, yb, rs, axles, Rw, zs, vs, arches=None, cut_side=(), flare=0):
    plan = Outline(W, ZF, ZR, rf, rr, .6); H = lambda x, z: mid(z) - crown * (abs(x) / W(0)) ** 2.6
    fl = (lambda z, y: flare * max(bump(z, a, .5) for a in axles) * smooth(.2, .42, y) * (1 - smooth(.6, .75, y))) if flare else None
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: yb, lambda t: rs, fl)
    s = sh.sides(plan.ts(2, 2, zs, 2, 2), vs); extra = []
    for z in axles: s, e = arch(s, z, Rw * .97, Rw * 1.14, inn=W(0) - .38, segs=(16, 14, 7)[LEVEL[0]], lip=.012); extra.append(e)
    return plan, H, sh, s, total(*extra, floor(plan, yb + .01, axles, Rw * 1.16, inn=W(0) - .38))

def cabin(base, roof, ybase, R, sides, front, rear, zs, xs=(0, .25, .5, .7), bulge=.012, rs=.04, frame='trim', seal=.012, vs=(0, .3, .7, 1, 2)):
    cab = Cabin(base, roof, ybase, R, bulge, rs); mid_ = [z for z in zs if roof.zf + .02 < z < roof.zr - .02]; c = cab.sides(roof.ts(2, 1, mid_, 1, 2), vs)
    c = cut(c, SIDE, [(w, 'glass') for w in sides] + [(unary_union([w.buffer(seal) for w in sides]), frame)], where=FLA)
    if front is not None: c = cut(c, FRONT, [(front, 'glass'), (front.buffer(seal), frame)], where=FRO)
    if rear is not None: c = cut(c, FRONT, [(rear, 'glass'), (rear.buffer(seal), frame)], where=BAC)
    return c, cab.roof(xs, zs)

def saloon(L=4.6, w=1.72, h=1.42, wb=2.70, kind='sedan'):
    zf, zr = -L / 2 + .08, L / 2 + .08; hw = w / 2 - .01; ax = (-wb / 2, wb / 2 - .02); Rw = .315
    W = curve((zf, hw - .07), (-1.3, hw), (1.3, hw), (zr, hw - .05)); up = h - 1.42
    mid = curve((zf, .74), (-1.4, .86), (-.75, .925), (.5, .955), (1.5, .975), (zr, .955))
    side = curve((.17, .05), (.45, .008), (.66, 0), (.70, .006), (.95, .035)); nose = curve((.17, .05), (.35, .0), (.52, .0), (.545, .03), (.75, .05)); tail = curve((.17, .07), (.35, .0), (.54, .0), (.565, .03), (.95, .055))
    plan, H, sh, s, ex = shellcar(W, lambda x: zf + .05 * (x / hw) ** 2, lambda x: zr - .05 * (x / hw) ** 2, .10, .10, mid, .025, side, nose, tail, .19, .025, ax, Rw, [-1.7, -1.35, -1, -.6, 0, .6, 1, 1.35, 1.75], [0, .3, .62, .70, 1, 2])
    d1, d2 = rpoly([(-.62, .24), (.32, .24), (.32, 1.2), (-.52, 1.2), (-.62, .9)], .02), rpoly([(.34, .24), (.98, .24), (1.18, .72), (1.18, 1.2), (.34, 1.2)], .02)
    doors = [(d1, lambda t: t + '@1'), (d2, lambda t: t + '@2')]
    if kind == 'police': s = cut(s, SIDE, [(sbox(-9, -1, 9, .69), 'paint2')])
    if kind == 'taxi': s = cut(s, SIDE, [(sbox(-9, .60, 9, .72), 'paint2')])
    s = cut(s, SIDE, doors, where=OUT); s = cut(s, SIDE, [(sbox(-9, .46, 9, .49), 'trim')], where=lambda c, n, t: n[0] > .3)
    s = cut(s, FRONT, [(rrect(.40, .58, .78, .70, .01), 'head'), (rrect(-1, .585, .38, .70, .01), 'chrome'), (rrect(.45, .40, .72, .45, .01), 'amber'), (rrect(-1, .27, .42, .36, .02), 'gap')], where=AHEAD)
    s = cut(s, FRONT, [(sbox(-1, .60 + i * .034, .36, .617 + i * .034), 'gap') for i in range(3)], where=lambda c, n, t: t == 'chrome')
    lamp = {'sedan': [(rrect(.36, .70, .60, .86, .01), 'red'), (rrect(.61, .70, .79, .775, .01), 'amber'), (rrect(.61, .785, .79, .86, .01), 'red'), (rrect(-1, .70, .35, .86, .01), 'reddim')],
            'taxi': [(rrect(.52, .68, .80, .79, .01), 'red'), (rrect(.52, .80, .66, .86, .01), 'clear'), (rrect(.67, .80, .80, .86, .01), 'amber'), (rrect(-1, .68, .50, .86, .01), 'trim')],
            'police': [(rrect(.48, .70, .80, .775, .01), 'red'), (rrect(.48, .785, .62, .85, .01), 'clear'), (rrect(.63, .785, .80, .85, .01), 'amber')]}[kind]
    s = cut(s, FRONT, lamp + [(line([(-1, .555), (1, .555)], .012), 'gap')], where=BEHIND)
    parts = [s, ex]
    hb = hw - .13; zc, zb = -.72, 1.62; rz0, rz1 = -.02, .95
    base = Outline(curve((zc, hb - .05), (.2, hb), (zb, hb - .09)), lambda x: zc + .10 * (x / hb) ** 2, lambda x: zb - .05 * (x / hb) ** 2, .05, .06); rw = hb - .15
    roof = Outline(lambda z: rw, lambda x: rz0 + .06 * (x / rw) ** 2, lambda x: rz1 - .03 * (x / rw) ** 2, .05, .06)
    Rf = lambda x, z: curve((-.05, 1.375 + up), (.3, 1.415 + up), (.7, 1.41 + up), (1, 1.375 + up))(z) - .03 * (abs(x) / rw) ** 2.2
    t = 1.345 + up; w1 = rpoly([(-.46, .985), (.0, t - .02), (.06, t), (.30, t), (.32, .985)], .01); w2 = rpoly([(.38, .985), (.36, t), (.90, t), (.98, t - .02), (1.22, 1.05), (1.20, .985)], .012)
    c, r = cabin(base, roof, lambda x, z: H(x, z) - .01, Rf, [w1, w2], rpoly([(-1, .965), (hb - .08, .965), (rw - .06, t - .005), (-1, t + .01)], .02), rpoly([(-1, 1.03), (hb - .16, 1.03), (rw - .07, t - .005), (-1, t + .01)], .025), [-.05, .35, .7, 1])
    top = sh.top([0, .4, .7, hw], [zf, -1.7, -1.2, -.7, 0, .8, 1.6, 2, zr], hole=base.polygon(.012).union(sbox(-1, -.6, .3, 1.4)))
    parts += [c, r, cut(top, TOP, [(rpoly([(-1, zf - 1), (hw - .10, zf - 1), (hw - .10, -.70), (-1, -.76)], .01), 'paint@3'), (rpoly([(-1, 1.68), (hw - .16, 1.66), (hw - .12, zr + 1), (-1, zr + 1)], .01), 'paint@5')], where=UP)]
    if kind == 'taxi': parts.append(rbox((hw - .10, .955, -1.18), (.13, .08, .07), .02, 'trim'))      # wing mirrors
    else: parts.append(rbox((hw + .06, .985, -.42), (.17, .10, .09), .02, 'paint'))
    parts += [tyre(z, hw - .09, Rw, .19, cap='chrome' if kind == 'taxi' else 'rim') for z in ax]; sym = total(*parts); one = []
    num = {'sedan': '39-14', 'taxi': '42-10', 'police': '88-91'}[kind]; one.append(plate_((0, .455, zr + .004), '湾岸 55', num, kana='あ' if kind == 'taxi' else 'み', holder=False, fine=False))
    if kind == 'taxi':
        one += [rbox((0, h + .065, .30), (.34, .13, .13), .035, 'lampA'), flat(glyphs('空', .085, bold=.003), (0, h + .065, .372), 'soot'), rbox((0, h - .002, .30), (.40, .02, .17), .006, 'trim')]
    if kind == 'police':
        one += [rbox((0, h + .055, .28), (1.18, .11, .25), .045, 'beacon'), rbox((0, h + .06, .28), (.22, .125, .27), .03, 'trim'), rbox((0, h + .0, .28), (1.0, .03, .2), .008, 'trim'), flat(fit(glyphs('警察', .13, bold=.004), .4), (0, .83, zr - .020), 'soot')]
    one.append(pipe(-.5, .23, zr, .03, .12, segs=8)); return total(sym, total(*one, )), dict(size=[w, h, L], tail=[.62, .77, zr], head=[.6, .64, zf]), total(*one), sym

def boxcar(L, w, h, ax, Rw, belt, zn, rake, kind):
    """Kei hatch and van: a short nose or none, upright back."""
    zf, zr = -L / 2 + .03, L / 2 + .03; hw = w / 2 - .01; van = kind == 'van'
    W = curve((zf, hw - .08), (zf + .5, hw), (zr - .3, hw), (zr, hw - .03)); by = belt
    mid = (lambda z: by) if van else curve((zf, .74), (-1.2, .84), (-.75, .925), (0, .955), (zr, .97))
    side = curve((.2, .04), (.45, .006), (.65, 0), (by, .03)); nose = curve((.2, .04), (.38, .0), (.6, .0), (by, .07 if van else .05)); tail = curve((.2, .05), (.38, .0), (.6, .0), (by, .015))
    plan, H, sh, s, ex = shellcar(W, lambda x: zf + .06 * (x / hw) ** 2, lambda x: zr - .03 * (x / hw) ** 2, .13, .09, mid, .0 if van else .02, side, nose, tail, .20, .006 if van else .025, ax, Rw, [ax[0] - .32, ax[0], ax[0] + .32, 0, ax[1] - .32, ax[1], ax[1] + .32], [0, .3, .6, 1, 2])
    d = zf + (.42 if van else 1.0); m = .02 if van else .35; doors = [(rpoly([(d, .27), (m, .27), (m, 2), (d + .1, 2)], .02), lambda t: t + '@1')] + ([(sbox(m + .04, .27, 1.05, 2), lambda t: t + '@2')] if van else [])
    if not van: s = cut(s, SIDE, [(sbox(-9, 0, 9, .405), 'stripe2')], where=lambda c, n, t: t == 'paint'); s = cut(s, FRONT, [(sbox(-2, 0, 2, .405), 'stripe2')], where=lambda c, n, t: t == 'paint' and n[2] < -.5)
    else: s = cut(s, SIDE, [(rpoly([(-9, .50), (.55, .50), (.85, .86), (9, .86), (9, .95), (.80, .95), (.50, .59), (-9, .59)], .004), 'letter')], where=OUT)
    s = cut(s, SIDE, doors + [], where=OUT); s = cut(s, SIDE, [(sbox(-9, .40, 9, .43), 'trim')], where=lambda c, n, t: n[0] > .3)
    lx = hw - .20; s = cut(s, FRONT, [(rrect(lx - .15, .60, lx + .13, .74, .02), 'head'), (rrect(-1, .63, lx - .17, .71, .01), 'gap'), (rrect(lx - .1, .42, lx + .1, .46, .01), 'amber')], where=AHEAD)
    tx = hw - .10; tl = [(rrect(tx - .06, .82, tx + .045, by + .02 if not van else 1.04, .01), 'red'), (rrect(tx - .06, .74, tx + .045, .81, .01), 'amber'), (rrect(tx - .06, .67, tx + .045, .73, .01), 'clear')]
    gate = rpoly([(-1, .44), (hw - .19, .44), (hw - .17, 3), (-1, 3)], .01); s = cut(s, FRONT, tl + [(gate, lambda t: t + '@5' if '@' not in t else t), (sbox(-1, .22, 1, .40), 'soft')], where=BEHIND)
    hb = hw - (.012 if van else .03); z0 = zf + (.10 if van else 1.0); base = Outline(curve((z0, hb - .05), (z0 + .5, hb), (zr, hb - .03)), lambda x: z0 + .08 * (x / hb) ** 2, lambda x: zr - .02 - .03 * (x / hb) ** 2, .10, .08); rw = hb - (.09 if van else .10); r0 = z0 + rake; r1 = zr - (.12 if van else .30)
    roof = Outline(lambda z: rw, lambda x: r0 + .07 * (x / rw) ** 2, lambda x: r1 - .03 * (x / rw) ** 2, .07, .07); Rf = lambda x, z: curve((r0 - .05, h - .045), (r0 + .5, h), (r1 - .4, h), (r1 + .05, h - .03))(z) - .03 * (abs(x) / rw) ** 2.4
    t = h - .13; b = by + (.12 if van else .06); ws = [rpoly([(z0 + .20, b), (r0 + .10, t), (m - .04, t), (m - .04, b)], .02), rpoly([(m + .06, b), (m + .06, t), (1.0 if van else r1 - .08, t), (1.0 if van else zr - .28, b)], .02)] + ([rpoly([(1.10, b), (1.10, t), (r1 - .10, t), (zr - .22, b)], .02)] if van else [])
    c, r = cabin(base, roof, lambda x, z: (by - .01) if van else H(x, z) - .035, Rf, ws, rpoly([(-1, b - .04), (hb - .12, b - .04), (rw - .07, t), (-1, t + .015)], .03), rpoly([(-1, b + .02), (hb - .13, b + .02), (rw - .09, t), (-1, t + .01)], .03), [r0 - .05, r0 + .5, .8, r1 + .02], frame='paint' if van else 'trim', seal=.004 if van else .012)
    c = cut(c, SIDE, doors, where=lambda c, n, t: n[0] > .3 and '@' not in t and t == 'paint'); parts = [s, ex, c, r]
    if not van: parts.append(sh.top([0, .4, hw], [zf, -1.3, -.9, 0, zr], hole=base.polygon(.012)))
    parts.append(rbox((hw + .06, by + .14, z0 + .32), (.14, .17 if van else .10, .07), .02, 'trim')); parts += [tyre(z, hw - .08, Rw, .16) for z in ax]; sym = total(*parts)
    k = not van; one = total(plate_((-.0, .33 if van else .53, zr + .004), '湾岸 40' if k else '湾岸 11', '29-15' if k else '73-08', kana='ゆ' if k else 'そ', yellow=k, holder=False, fine=False), pipe(.35, .20, zr, .025, .1, segs=8), rbox((0, h - .06, r1 + .06), (.3, .025, .02), .005, 'high'))
    if k:       # a learner's leaf, and a blanket along the back shelf
        a, y, z = -.40, .60, zr - .004; one = total(one, flat(Polygon([(a, y - .075), (a, y + .025), (a - .055, y + .080), (a - .055, y - .020)]), (0, 0, z), 'kin'), flat(Polygon([(a, y - .075), (a, y + .025), (a + .055, y + .080), (a + .055, y - .020)]), (0, 0, z), 'leaf'))
    else:       # Sheep Express: a sheep on the tailgate, a ladder on the roof
        y, z = .74, zr - .004; blob = unary_union([disc(.30 + dx, y + dy, q, 9) for dx, dy, q in ((0, 0, .075), (-.07, .012, .050), (.07, .010, .050), (-.035, .055, .046), (.035, .055, .046), (-.04, -.045, .042), (.04, -.045, .042))]); face = disc(.215, y + .012, .036, 9)
        one = total(one, flat(face, (0, 0, z + .004), 'soot'), flat(blob, (0, 0, z), 'decal'), flat(glyphs('ひつじ', .15, bold=.006), (-.22, y, z), 'letter'), *[flat(glyphs('ひつじ急便', .19, bold=.008), (d * (hw + .004), .80, -.32), 'letter', (d, 0, 0)) for d in (-1, 1)],
                    *[tube([(x, h + .10, -.55), (x, h + .10, 1.85)], .018, 4, 'steel', False) for x in (.12, .46)], *[tube([(.12, h + .10, q), (.46, h + .10, q)], .013, 4, 'steel', False) for q in np.linspace(-.35, 1.65, 6)], *[rbox((0, h + .05, q), (1.26, .03, .035), .004, 'trim') for q in (-.2, 1.3)])
    return total(sym, one), dict(size=[w, h, L], tail=[tx, .9, zr], head=[lx, .67, zf]), one, sym

def bigbox(L, w, y0, h, zf, zr, r=.12, vs=(0, 1, 2), side=None, zs=(), yb=None, rs=.05, nose=None, tail=None):
    hw = w / 2; plan = Outline(lambda z: hw, lambda x: zf + .0 * x, lambda x: zr + .0 * x, r, .06, .6); z0 = lambda y: 0
    sh = Shell(plan, lambda x, z: h - .02 * (abs(x) / hw) ** 3, lambda y, z: side(y) if side else 0, lambda y, x: nose(y) if nose else 0, lambda y, x: tail(y) if tail else 0, lambda t: y0, lambda t: rs)
    return plan, sh, sh.sides(plan.ts(1, 3, zs, 1, 1), vs), sh.top([0, hw * .6, hw], [zf, (zf + zr) / 2, zr])

def lorry(deko):
    L, w = 9.5, 2.36; zf, zr = -4.72, 4.72; hw = w / 2; ax = (-3.35, 1.95, 3.10); Rw = .47; parts, one = [], []
    # cab
    nose = curve((.55, .06), (.9, .0), (1.4, .0), (2.55, .20)); plan, sh, s, top = bigbox(L, w - .04, .52, 2.62, zf, zf + 1.92, .20, (0, .2, .42, .6, 1, 2), curve((.5, .0), (1.5, .0), (2.6, .06)), [ax[0] - .55, ax[0], -2.95], rs=.12, nose=nose)
    s, e = arch(s, ax[0], Rw, Rw * 1.16, inn=.78, segs=(14, 12, 7)[LEVEL[0]]); parts.append(e)
    s = cut(s, SIDE, [(rpoly([(-4.35, 1.62), (-4.20, 2.36), (-3.30, 2.36), (-3.30, 1.62)], .04), 'glass')], where=OUT); s = cut(s, SIDE, [(rpoly([(-4.45, .80), (-4.30, 2.45), (-3.22, 2.45), (-3.22, 1.0), (-2.9, .9)], .03), lambda t: t if t != 'paint' else 'paint@1')], where=OUT)
    s = cut(s, FRONT, [(rpoly([(-2, 1.52), (.98, 1.55), (.93, 2.33), (-2, 2.36)], .05), 'glass'), (rrect(.62, .82, 1.04, 1.0, .02), 'head'), (rrect(-2, .86, .56, .96, .02), 'gap'), (rrect(-2, 1.12, .80, 1.30, .02), 'soft'), (sbox(-2, .3, 2, .74), 'chrome' if deko else 'soft'), *([(rpoly([(-2, 1.33), (.60, 1.33), (1.3, 1.46), (1.3, 1.52), (.55, 1.42), (-2, 1.42)], .005), 'kin')] if deko else []), (rrect(.86, 1.08, 1.06, 1.16, .02), 'amber')], where=AHEAD)
    parts += [s, top, rbox((hw + .13, 1.95, zf + .30), (.16, .46, .10), .03, 'trim'), tube([(hw - .1, 2.2, zf + .35), (hw + .13, 2.1, zf + .30)], .012, 4, 'trim', False)]
    # chassis
    parts += [rbox((.42, .72, 1.0), (.12, .24, 7.2), .02, 'under'), rbox((0, .80, 1.0), (1.9, .10, 7.0), .02, 'under'), rbox((hw - .12, .62, -.6), (.10, .32, 3.2), .02, 'steel' if deko else 'soft'), rbox((0, .50, zr - .05), (w - .3, .12, .10), .02, 'steel')]
    # body
    b0, b1, h0, h1 = zf + 2.02, zr, .98, 3.30; bh = w / 2 + .02
    p2, sh2, bs, bt = bigbox(L, bh * 2, h0, h1, b0, b1, .03, (0, .035, .5, .965, 1, 2), None, [], rs=.02); bs.tag = ['box' if t == 'paint' else t for t in bs.tag]; bt.tag = ['box'] * len(bt)
    frame_ = 'chrome' if deko else 'steel'
    bs = cut(bs, FRONT, [(sbox(-2, h0 + .08, bh - .07, h1 - .08), 'box@2')], where=BEHIND); bs = cut(bs, FRONT, [(sbox(-2, h0, 2, h1), lambda t: t if t == 'box@2' else frame_)], where=BEHIND); bs = cut(bs, SIDE, [(sbox(-9, h0, 9, h0 + .07), frame_), (sbox(-9, h1 - .07, 9, h1), frame_)], where=OUT)
    parts += [bs, bt, rbox((.028, (h0 + h1) / 2, b1 + .012), (.014, h1 - h0 - .18, .02), .004, 'steel'), rbox((.30, (h0 + h1) / 2, b1 + .025), (.022, h1 - h0 - .14, .03), .008, 'chrome')] + [rbox((bh - .09, y, b1 + .015), (.10, .05, .03), .008, frame_) for y in (1.4, 2.1, 2.8)]
    # tail lamps in a bar, reflectors, flaps
    for i, t in enumerate(('red', 'red', 'amber')): parts.append(rbox((.66 + i * .17, .74, zr + .012), (.15, .13, .05), .02, t))
    parts += [flat(sbox(-.03, -.09, .03, .09), (hw - .03, .74, zr + .02), 'clear'), rbox((hw - .24, .42, ax[2] + .62), (.42, .50, .02), .004, 'trim')]
    parts += [tyre(ax[0], hw - .17, Rw, .28, cap='rim')] + [tyre(z, hw - .25, Rw, .44, cap='rim') for z in ax[1:]]
    if deko:
        # rows of marker lamps: the whole reason for it
        cols = ['lampA', 'lampG', 'lampR', 'lampB']; n = 0
        for y, z0, z1, m in ((h0 - .06, b0 + .2, b1 - .1, 13), (h1 + .035, b0 + .2, b1 - .1, 9)):
            for z in np.linspace(z0, z1, m): parts.append(poly_lamp((bh + .012, y, z), .055, cols[n % 4])); n += 1
        for i, x in enumerate(np.linspace(.12, bh - .08, 6)): parts += [poly_lamp((x, h1 + .05, b1 + .01), .05, cols[i % 4], 'z'), poly_lamp((x, h0 - .055, b1 + .03), .045, cols[(i + 2) % 4], 'z')]
        for i, y in enumerate(np.linspace(h0 + .2, h1 - .2, 9)): parts.append(poly_lamp((bh - .035, y, b1 + .012), .040, cols[i % 4], 'z'))
        parts += [rbox((0, 2.86, zf + .42), (2.1, .34, .16), .05, 'chrome'), rbox((0, 2.86, zf + .345), (1.6, .24, .05), .02, 'lampW'), rbox((0, .60, zf - .05), (2.3, .34, .22), .05, 'chrome')] + [poly_lamp((x, 3.07, zf + .42), .05, 'lampA', '-z') for x in (.2, .55, .9)]
        # the picture on the doors: a red sun, the mountain, a breaking wave
        z = b1 + .006; D = sbox(-bh + .10, h0 + .10, bh - .10, h1 - .10)
        sun = disc(-.28, 2.55, .46, 28); mt = Polygon([(-2, 1.3), (-.95, 1.62), (-.22, 2.38), (-.05, 2.44), (.10, 2.38), (.98, 1.60), (2, 1.3)]); snow = Polygon([(-.50, 2.08), (-.22, 2.38), (-.05, 2.44), (.10, 2.38), (.40, 2.10), (.24, 2.14), (.12, 2.02), (-.02, 2.16), (-.16, 2.00), (-.30, 2.15)])
        wave = Polygon([(-2, .9), (-2, 1.62), (-.95, 1.56), (-.5, 1.42), (-.1, 1.46), (.25, 1.70), (.55, 1.98), (.92, 2.02), (1.14, 1.80), (1.10, 1.60), (.98, 1.76), (.80, 1.76), (.74, 1.55), (.92, 1.34), (2, 1.25), (2, .9)]); foam = Polygon([(.25, 1.70), (.55, 1.98), (.92, 2.02), (1.14, 1.80), (1.10, 1.60), (1.02, 1.78), (.90, 1.90), (.62, 1.86), (.36, 1.62)]); wave2 = Polygon([(-2, .9), (-2, 1.36), (-.8, 1.26), (-.2, 1.10), (.5, 1.28), (2, 1.05), (2, .9)])
        sky_ = D; layers = [(foam, 'decal'), (wave2, 'pic2'), (wave, 'pic1'), (snow, 'decal'), (mt, 'pic3'), (sun, 'crate'), (sky_, 'pic4')]; used = Polygon()
        for q, t in layers: a = q.intersection(D).difference(used); used = used.union(a); one.append(flat(a, (0, 0, z), t))
        one.append(total(flat(glyphs('一番', .34, bold=.014), (-.71, 2.98, z + .004), 'soot'), flat(glyphs('星', .34, bold=.014), (.71, 2.98, z + .004), 'soot')))
        for d in (-1, 1): one.append(flat(glyphs('夜 露 死 苦' if False else '波乗り丸', .72, bold=.02), (d * (bh + .006), 2.15, 1.1), 'crate', (d, 0, 0)))
    else:
        one += [flat(glyphs('ほし', .34, bold=.012), (-.71, 2.66, b1 + .006), 'shop'), flat(glyphs('運輸', .34, bold=.012), (.71, 2.66, b1 + .006), 'shop'), flat(star(0, 0, .24, .11), (-.71, 2.12, b1 + .006), 'shop'), flat(star(0, 0, .24, .11), (.71, 2.12, b1 + .006), 'shop')]
        for d in (-1, 1): one += [flat(glyphs('ほし運輸', .62, bold=.02), (d * (bh + .006), 2.25, .9), 'shop', (d, 0, 0)), flat(star(0, 0, .40, .18), (d * (bh + .006), 2.25, -.95 if d > 0 else -.95), 'shop', (d, 0, 0))]
    one.append(plate_((0, .30, zr + .02), '湾岸 88', '10-07' if deko else '55-20', kana='う', w=.44, h=.22, holder=False, fine=False)); one = total(*one); sym = total(*parts)
    return total(sym, one), dict(size=[w, 3.35, L], tail=[.83, .74, zr], head=[.83, .91, zf]), one, sym
def star(x, y, a, b): return Polygon([(x + (a if i % 2 == 0 else b) * math.sin(math.pi * i / 5), y + (a if i % 2 == 0 else b) * math.cos(math.pi * i / 5)) for i in range(10)])
def poly_lamp(p, r, tag, face='x'):
    s = lathe([(0, r), (r * .8, 0)], 5, tag)
    if face == 'z': s = s.turn('y', -math.pi / 2)
    if face == '-z': s = s.turn('y', math.pi / 2)
    return s.move(p)

def coach():
    L, w = 10.8, 2.46; zf, zr = -5.36, 5.36; hw = w / 2; ax = (-3.0, 2.75); Rw = .48; h = 3.22
    nose = curve((.35, .05), (.7, .0), (1.2, .02), (3.2, .34)); tail = curve((.35, .04), (.7, .0), (1.6, .0), (3.2, .12)); side = curve((.35, .02), (.8, .0), (1.6, .0), (3.2, .10))
    plan, sh, s, top = bigbox(L, w, .34, h, zf, zr, .28, (0, .14, .30, .45, .62, .80, 1, 1.5, 2), side, [ax[0] - .56, ax[0], ax[0] + .56, 0, ax[1] - .56, ax[1], ax[1] + .56], rs=.16, nose=nose, tail=tail); parts = []
    for z in ax: s, e = arch(s, z, Rw, Rw * 1.14, inn=.8, segs=(14, 12, 7)[LEVEL[0]]); parts.append(e)
    ys0, ys1 = 1.62, 2.62; wins = [rrect(-4.30 + i * 1.22, ys0, -4.30 + i * 1.22 + 1.14, ys1, .05) for i in range(8)]
    curt = [rrect(-4.30 + i * 1.22 + .02, ys0 + .02, -4.30 + i * 1.22 + (1.12 if i not in (2, 5) else .52), ys1 - .02, .04) for i in range(1, 8)]
    band_ = rpoly([(-9, .92), (-1.5, .92), (1.0, 1.36), (9, 1.36), (9, 1.50), (.9, 1.50), (-1.6, 1.06), (-9, 1.06)], .01); band2 = rpoly([(-9, .74), (-1.4, .74), (1.1, 1.18), (9, 1.18), (9, 1.28), (1.05, 1.28), (-1.5, .84), (-9, .84)], .01)
    s = cut(s, SIDE, [(c_, 'curtain') for c_ in curt] + [(w_, 'glass') for w_ in wins] + [(unary_union(wins).buffer(.05, join_style='mitre'), 'trim'), (band_, 'paint2'), (band2, 'stripe2')], where=OUT)
    s = cut(s, SIDE, [(line([(z, .40), (z, .90)], .02), 'gap') for z in (-1.9, -.9, .1)], where=OUT)
    s = cut(s, FRONT, [(rpoly([(-2, 1.30), (1.06, 1.32), (.98, 2.52), (-2, 2.56)], .08), 'glass'), (rrect(.60, .66, 1.06, .86, .03), 'head'), (rrect(-2, 2.66, .62, 2.92, .03), 'lampW'), (rrect(.72, .92, 1.06, .99, .02), 'amber'), (sbox(-2, .3, 2, .56), 'soft')], where=AHEAD)
    s = cut(s, FRONT, [(rpoly([(-2, 1.75), (.98, 1.75), (.92, 2.48), (-2, 2.50)], .08), 'glass'), (rrect(-2, 2.60, .52, 2.82, .03), 'lampW'), (rrect(1.0, .98, 1.13, 1.36, .02), 'red'), (rrect(1.0, .84, 1.13, .96, .02), 'amber'), (rrect(1.0, .72, 1.13, .82, .02), 'clear'), (rrect(-2, .72, .84, 1.30, .03), 'soft'), (sbox(-2, .3, 2, .52), 'soft'), (sbox(-2, 1.42, 2, 1.56), 'paint2'), (sbox(-2, 1.36, 2, 1.40), 'stripe2')], where=BEHIND)
    s = cut(s, FRONT, [(sbox(-2, .80 + i * .10, .78, .84 + i * .10), 'gap') for i in range(5)], where=lambda c, n, t: t == 'soft' and c[2] > 5 and c[1] > .6); s = cut(s, FRONT, [(sbox(.06, 1.78, .90, 2.46), 'curtain')], where=lambda c, n, t: t == 'glass' and n[2] > .2)
    parts += [s, top, rbox((.55, h - .03, 1.2), (.5, .16, 1.8), .05, 'paint'), rbox((hw + .14, 2.25, zf + .10), (.16, .42, .14), .04, 'trim'), tube([(hw - .12, 2.75, zf + .4), (hw + .14, 2.6, zf + .1), (hw + .14, 2.4, zf + .1)], .02, 4, 'trim', False), floor(plan, .36, ax, Rw * 1.16, inn=.8)]
    parts += [tyre(ax[0], hw - .16, Rw, .28)] + [tyre(ax[1], hw - .22, Rw, .42)] + [poly_lamp((x, h - .06, zr - .16), .045, 'lampA', 'z') for x in (.5, .95)]
    sym = total(*parts); one = [flat(fit(glyphs('夜行 潮風ゆき', .17, bold=.004), .96), (0, 2.71, zr - .045), 'soot'), plate_((0, .60, zr + .012), '湾岸 22', '42-31', kana='か', w=.44, h=.22, holder=False, fine=False)]
    for d in (-1, 1): one.append(flat(glyphs('ツキヨ観光', .29, bold=.009), (d * (hw + .006), .74, 1.22), 'shop', (d, 0, 0)))
    one = total(*one); return total(sym, one), dict(size=[w, h, L], tail=[1.06, 1.17, zr], head=[.83, .76, zf]), one, sym

def make(kind):
    f = {'sedan': lambda: saloon(), 'taxi': lambda: saloon(4.6, 1.72, 1.50, 2.68, 'taxi'), 'police': lambda: saloon(4.8, 1.76, 1.44, 2.75, 'police'), 'truck': lambda: lorry(False), 'deko': lambda: lorry(True), 'bus': coach,
         'kei': lambda: boxcar(3.38, 1.47, 1.50, (-1.10, 1.14), .275, .955, 1, .72, 'kei'), 'van': lambda: boxcar(4.68, 1.69, 1.98, (-1.42, 1.15), .325, 1.06, 0, .58, 'van')}[kind]
    _, info, one, sym = f(); info = dict(axles=[0, 0], track=[0, 0], tyre=.3, wide=[1, 1], exhaust=[], **info)
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False)))

def build(kind):
    """Up close, and a plain version for further away: no seams, no small parts, the same colours in the same places."""
    LEVEL[0] = 1; near = make(kind); LEVEL[0] = 2; far = make(kind); LEVEL[0] = 0; s, o = far['groups']['body'][0], far['groups']['one'][0]
    for q in (s, o): q.tag = [t.split('@')[0] for t in q.tag]
    s = s.without('under'); near['groups'].update(far=(s, True), farone=(o, False)); return near
