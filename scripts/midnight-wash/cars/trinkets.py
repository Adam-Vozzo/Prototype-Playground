"""
Parts you can tell apart from behind, at the size of a phone: one big plain shape each. Ids are from run/parts.ts; a name ending in .low hangs on the rear bumper, so it goes with it.
Nothing here sits on the left rear corner (that's where the damage shows: damage.py) or in the left of the back window (that's where the cat sits).
"""
from kit import *
from shapely import affinity
from damage import TAIL, name
from boxed import particular
from extras import above, deck, hit, hit_side

def shelf(body, zl, w):
    """Height of the boot lid at (x, z), whatever wing stands over it. Lower than .5 is down a shut line."""
    y0 = min((y for y in (deck(body, .25, zl + d) for d in (.0, .04, .08)) if y > .5), default=.9); flat_ = body; k = flat_.P[:, :, 1].max(1) < y0 + .035; low = Soup(flat_.P[k], flat_.N[k], [t for t, f in zip(flat_.tag, k) if f]); return lambda x, z: deck(low, x, z) or y0

def sticker(body, shape_tags, x, y, out=.010):
    """Flat shapes on the tail at (x, y), turned to face whoever's behind."""
    z = max((hit(body, abs(x) + dx, y + dy, 1) or [[0, 0, -9]])[0][2] for dx in (-.06, 0, .06) for dy in (-.04, 0, .04)); return total(*[flat(s, (x, y, z + out + .003 * i), t) for i, (s, t) in enumerate(shape_tags)])

def trinkets(cid, c):
    g, info = c['groups'], c['info']; body, glass = g['body'][0], g['glass'][0]; w, h, _ = info['size']; zr = info['tail'][2]; yb, zl = TAIL[cid]; van = cid == 'hako'; out = {}
    lid = shelf(body, zl or zr - .1, w); back = lambda x, y: (hit(body, x, y, 1) or [[0, 0, zr]])[0][2]
    roofz = above(cid, body, info); ze = roofz[-1]
    ex = info['exhaust'][0]
    # a loudhailer where the silencer was
    out['megaphone'] = lathe([(-.34, .035), (-.16, .050), (.02, .088), (.13, .150), (.145, .158), (.150, .150), (.10, .118), (-.02, .060), (-.02, 0)], 20, ['chrome', 'chrome', 'crate', 'decal', 'decal', 'crate', 'soot', 'soot'], 'z').move((ex[0], ex[1] + .02, ex[2] + .02))
    # two long pipes that go up instead of out
    X = w / 2 - .30; out['screamer'] = total(*[t for d, top in ((0, h + .16), (.095, h - .04)) for p in [[(X + d, .36, zr - .10), (X + .03 + d, .37, zr + .08), (X + .08 + d, .50, zr + .13), (X + .15 + d, top, zr + .26)]] for t in (tube(p, [.030, .030, .032, .042], 9, 'rim'), lathe([(0, .044), (.02, .044), (.02, .034), (-.03, 0)], 9, ['crate', 'crate', 'soot'], 'y').move((p[-1][0], p[-1][1] - .01, p[-1][2])))])
    # an umbrella hooked over the edge of the boot
    x = .03 if van else .235; yt = (1.02 if van else lid(x, zr - .06)) + .01; z = max(back(x, y) for y in (yt - .1, yt - .25, yb + .03, yb - .05)) + .050
    out['umbrella'] = total(tube([(x, yt - .09, z), (x, yt - .40, z + .010), (x, yt - .58, z + .012)], [.024, .064, .014], 9, 'taxi'), tube([(x, yt - .58, z + .012), (x, yt - .64, z + .012)], .007, 5, 'decal'), lathe([(0, .050), (.025, .050)], 9, 'decal', 'y').move((x, yt - .23, z + .004)), tube([(x, yt - .09, z), (x, yt + .01, z), (x + .002, yt + .045, z - .03), (x + .002, yt + .030, z - .075), (x, yt + .0, z - .085)], .013, 6, 'wood'))
    # rice-straw rope round the number plate, with folded paper on it
    P = [p.mean(0) for p, t in zip(g['one'][0].P, g['one'][0].tag) if name(t) in ('plate', 'plateK') and p[:, 2].min() > 0]; px, py, pz = np.mean(P, 0); ry = py + .105; z = pz + .035; rope = [(px - .30, ry + .035, z - .01), (px - .17, ry + .004, z), (px, ry - .004, z), (px + .17, ry + .004, z), (px + .30, ry + .035, z - .01)]
    zig = lambda s: Polygon([(-.030 * s, 0), (.022 * s, 0), (.022 * s, -.055), (.050 * s, -.055), (.018 * s, -.125), (.046 * s, -.125), (.0, -.215), (.006 * s, -.145), (-.024 * s, -.145), (.0, -.075), (-.030 * s, -.075)]).buffer(0)
    out['plate.low' if py < yb else 'plate'] = total(tube(rope, [.014, .027, .032, .027, .014], 8, 'tape'), *[lathe([(-.010, .034), (.010, .034)], 8, 'wood', 'x').move((px + d * .085, ry - .002, z)) for d in (-1, 0, 1)], *[flat(zig(d), (px + d * .225, ry + .014, z + .022), 'decal') for d in (-1, 1)])
    # three metres of red scarf out of the driver's window
    sy = (info['seat'][1] + .74); sx = (hit_side(glass, sy, info['seat'][2] + .1) or w / 2 - .12); z0 = info['seat'][2] + .10; f = lambda t, k: np.array([sx - .03 + .27 * t ** .8 + .05 * math.sin(7 * t + k), sy + .02 + .20 * t + .055 * math.sin(9 * t + k), z0 + (zr + .25 - z0) * t])
    def ribbon(k, wide, end):
        T = np.linspace(0, end, 13); R = []
        for a, b in zip(T[:-1], T[1:]):
            p, q = f(a, k), f(b, k); u = lambda t: np.array([.35, 1, 0]) * wide * (.55 + .45 * min(1, t * 3)) * (1 + .12 * math.sin(12 * t)); tag = 'stripe'
            n = np.array([.9, .1, .45]); R.append(poly3([p - u(a), p + u(a), q + u(b), q - u(b)], tag, n))
        return total(*R)
    fringe = lambda k, wide, end: total(*[poly3([f(end, k) + np.array([.35, 1, 0]) * wide * s, f(end, k) + np.array([.35, 1, 0]) * wide * (s + .22), f(end + .035, k) + np.array([.35, 1, 0]) * wide * (s + .11)], 'decal', (.9, .1, .45)) for s in np.arange(-1, .9, .34)])
    out['scarf'] = total(ribbon(0, .075, 1), fringe(0, .075, 1), ribbon(1.5, .060, .74), fringe(1.5, .060, .74)); info['scarf'] = [round(float(v), 3) for v in (sx, sy, z0, zr + .2)]
    # so shiny it twinkles
    st = lambda r: Polygon([(math.cos(a) * r * (1 if i % 2 == 0 else .20), math.sin(a) * r * (1 if i % 2 == 0 else .20)) for i, a in enumerate(np.arange(8) * math.pi / 4)]); skin_ = total(*[body.pick(lambda t: name(t) in ('paint', 'paint2'))[0]])
    gx = .12; gleam = unary_union([rpoly([(gx + d, yb - .2), (gx + d + t, yb - .2), (gx + d + t + .22, yb + .55), (gx + d + .22, yb + .55)], .001) for d, t in ((0, .075), (.11, .028))]); tops = unary_union([rpoly([(gx + d, -.9), (gx + d + t, -.9), (gx + d + t + .25, zr + .1), (gx + d + .25, zr + .1)], .001) for d, t in ((-.1, .075), (.01, .028))])
    shine = total(cut(skin_, FRONT, [(gleam, 'nekow')], where=lambda c_, n, t: n[2] > .45).only('nekow'), cut(skin_, TOP, [(tops, 'nekow')], where=lambda c_, n, t: n[1] > .8 and c_[1] > yb + .2).only('nekow')); zh = ze - .02; yh = h - .03 if cid != 'mame' and cid not in particular('OPEN') else deck(body, .34, zh)
    out['lacquer'] = total(Soup(shine.P + shine.N * .003, shine.N, shine.tag), flat(st(.17), (w / 2 - .12, (1.05 if van else lid(.3, zr - .1)) + .06, zr + .02), 'decal'), flat(st(.10), (-.34, yh + .03, zh), 'decal'))
    # a cassette, as a sticker the size of a paperback
    cs = rrect(-.135, -.082, .135, .082, .012); lab = rrect(-.112, -.030, .112, .062, .006); reel = unary_union([disc(d * .052, .008, .021, 12) for d in (-1, 1)]); tx = w / 2 - .33; out['tape.low'] = sticker(body, [(cs, 'soot'), (lab, 'taxi'), (sbox(-.112, .036, .112, .050), 'crate'), (rrect(-.085, -.018, .085, .034, .01), 'soot'), (reel, 'decal'), (rpoly([(-.07, -.082), (.07, -.082), (.055, -.045), (-.055, -.045)], .002), 'steel')], tx, yb - .10)
    # a tuning fork for an aerial
    fx, fz = (.42 if van else .36), ze - .10; fy = deck(body, fx, fz) - .01; r = .024; out['fork'] = total(tube([(fx, fy, fz), (fx, fy + .20, fz)], .017, 7, 'chrome'), tube([(fx - .075, fy + .62, fz), (fx - .075, fy + .30, fz), (fx - .055, fy + .235, fz), (fx, fy + .205, fz), (fx + .055, fy + .235, fz), (fx + .075, fy + .30, fz), (fx + .075, fy + .62, fz)], r, 7, 'chrome'), lathe([(0, .045), (.025, .040), (.035, .018)], 10, 'crate', 'y').move((fx, fy, fz)))
    # a tail that goes on after the car stops
    hw = w / 2 - .13; y0 = (h - .035) if van else lid(.3, zr - .09) + .004; z0_ = (ze - .02) if van else zr - .10; z1 = z0_ + .50; n_ = 6; top = lambda x, t: np.array([x * (1 - .24 * t), y0 + .025 + .075 * t * t - .03 * (x / hw) ** 2, z0_ + (z1 - z0_) * t - .07 * (x / hw) ** 2 * t]); xs = np.linspace(-hw, hw, n_ + 1); LT = []
    for a, b in zip(xs[:-1], xs[1:]):
        for s, t in ((0, .5), (.5, 1)): LT += [poly3([top(a, s), top(b, s), top(b, t), top(a, t)], 'paint@12', (0, 1, .45))]
        d = np.array([0, -.045, -.01]); LT += [poly3([top(a, 1), top(b, 1), top(b, 1) + d, top(a, 1) + d], 'stripe', (0, .1, 1)), poly3([top(a, 1) + d, top(b, 1) + d, top(b, 0) + d, top(a, 0) + d], 'soot', (0, -1, 0))]
    for x in (-hw, hw):
        for s, t in ((0, .5), (.5, 1)): LT.append(poly3([top(x, s), top(x, t), top(x, t) + d, top(x, s) + d], 'paint@12', (np.sign(x), .2, 0)))
        LT.append(poly3([top(x, .25), top(x, 1.06), top(x, 1.0) + [0, .17, .04], top(x, .72) + [0, .13, 0]], 'paint@13', (np.sign(x), .1, .2)))
    out['longtail'] = total(*LT)
    # the pole off a dodgem, and its rubber ring
    px_, pz_ = (-.05, ze - .05) if van else (.0, zr - .16); py_ = deck(body, .05, pz_) if van else lid(.05, pz_); tp = (px_, max(h + .42, py_ + 1.0) if not van else h + .55, pz_ - .10)
    out['dodgem'] = total(tube([(px_, py_ - .02, pz_), (px_, tp[1] - .12, pz_ - .01), tp], .016, 6, 'chrome'), rbox((tp[0], tp[1] + .02, tp[2] - .06), (.05, .03, .20), .008, 'soot'), lathe([(0, .07), (.05, .05), (.06, .02)], 12, 'taxi', 'y').move((px_, py_ - .01, pz_)), flat(st(.085), (tp[0] + .03, tp[1] + .065, tp[2] + .05), 'lampA'), flat(Polygon([(0, 0), (.30, -.085), (0, -.17)]), (px_ + .012, tp[1] - .16, pz_), 'crate'))
    yl = max(.24, min(yb - .085, py - .135)); far = lambda x: max(back(x, y) for y in np.arange(yl, yb + .04, .03)); rz = [far(x) for x in (.1, w * .28, w / 2 - .16)]; ring_ = [(-(w / 2 + .03), yl, zr - .42), (-(w / 2 + .01), yl, zr - .12), (-(w / 2 - .14), yl, rz[2] + .05), (-w * .28, yl, rz[1] + .065), (0, yl, rz[0] + .07), (w * .28, yl, rz[1] + .065), (w / 2 - .14, yl, rz[2] + .05), (w / 2 + .01, yl, zr - .12), (w / 2 + .03, yl, zr - .42)]
    out['dodgem.low'] = total(tube(ring_, .058, 8, 'crate'), *[lathe([(0, .030), (.012, .022), (.014, 0)], 9, 'decal', 'z').move((x, yl + .004, far(abs(x)) + .118)) for x in (-.56, -.36, .36, .56)])
    # a paper screen where the metal was: on the bumper, if the plate's above it
    lid_ = py > yb + .05; a, b = (-.40, .02) if van else (-.27, .27); y_, yy = (yb - .205, yb - .025) if lid_ else (yb + .035, yb + (.34 if van else .215)); zs = max(back(x, y) for x in (.02, .15, .27) for y in ((y_ + .03, yy - .03) if lid_ else (yb + .07, yb + .15))) + .010; bars = unary_union([sbox(a + (b - a) * i / 5 - .006, y_, a + (b - a) * i / 5 + .006, yy) for i in range(1, 5)] + [sbox(a, y_ + (yy - y_) * .5 - .006, b, y_ + (yy - y_) * .5 + .006)] + [sbox(a - .012, y_ - .012, b + .012, yy + .012).difference(sbox(a + .008, y_ + .008, b - .008, yy - .008))])
    out['paper.low' if lid_ else 'paper'] = total(flat(sbox(a, y_, b, yy), (0, 0, zs), 'decal'), flat(bars, (0, 0, zs + .006), 'wood'), flat(Polygon([(b - .135, y_ + .03), (b - .06, y_ + .05), (b - .09, y_ + .075), (b - .075, y_ + .105), (b - .15, y_ + .085)]), (0, 0, zs + .004), 'soot'))
    # where the dice hang: in the back window, so you can see them
    ys = [y for y in np.arange(.8, 2, .01) if hit(glass, .15, y, 1)]; yt = ys[-1]; info['dice'] = [.07, round(yt + .01, 3), round(float(hit(glass, .15, ys[len(ys) // 2], 1)[0][2]) - .10, 3)]
    for k, s in out.items():
        g.setdefault(k, (s, False))     # a module may bring its own
    return c
