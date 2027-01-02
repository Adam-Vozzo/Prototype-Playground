"""Bits that fit any of the close-up cars: a tall wing, crew banners across the back glass, dice on the mirror, rally lamps, a snorkel. Each is its own group, added when wanted."""
from kit import *
from boxed import particular
from parts import fit
from shapely import affinity

# each crew's name as one shape, for when it's too small to read: a crescent, a stop bar, two halves of a disc, a leaf
MARKS = {'shift': disc(0, 0, .5, 20).difference(disc(.24, .12, .42, 18)), 'service': unary_union([sbox(-.62, -.17, .62, .17)]), 'mirror': disc(0, 0, .5, 20).difference(sbox(-.11, -1, .11, 1)), 'watch': affinity.rotate(disc(-.32, 0, .62, 24).intersection(disc(.32, 0, .62, 24)), -35)}
CREWS = {'shift': '夜勤組', 'service': '回送', 'mirror': '鏡', 'watch': '霧見番'}

def hit(soup, x, y, facing):
    """Where a line along z through (x, y) meets the outermost panel facing that way: (point, normal)."""
    best = None
    for P, N in zip(soup.P, soup.N):
        n = N.mean(0)
        if n[2] * facing < .05: continue
        q = P[:, :2]; d = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])
        if abs(d) < 1e-10: continue
        u = ((x - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (y - q[0, 1])) / d; v = ((q[1, 0] - q[0, 0]) * (y - q[0, 1]) - (x - q[0, 0]) * (q[1, 1] - q[0, 1])) / d
        if u < -1e-6 or v < -1e-6 or u + v > 1 + 1e-6: continue
        p = P[0] * (1 - u - v) + P[1] * u + P[2] * v
        if best is None or p[2] * facing > best[0][2] * facing: best = (p, n / np.linalg.norm(n))
    return best

def hit_side(soup, y, z):
    """How far out the surface is at (y, z), or None."""
    P = soup.P; q = P[:, :, [1, 2]]; best = None
    for k in np.nonzero((q[:, :, 0].min(1) <= y) & (q[:, :, 0].max(1) >= y) & (q[:, :, 1].min(1) <= z) & (q[:, :, 1].max(1) >= z))[0]:
        a, b, c = q[k]; d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-10: continue
        u = ((y - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (z - a[1])) / d; v = ((b[0] - a[0]) * (z - a[1]) - (y - a[0]) * (b[1] - a[1])) / d
        if u >= 0 and v >= 0 and u + v <= 1: x = P[k, 0, 0] * (1 - u - v) + P[k, 1, 0] * u + P[k, 2, 0] * v; best = x if best is None else max(best, x)
    return best

def deck(soup, x, z):
    """Height of the bodywork above (x, z)."""
    best = 0
    for P in soup.P:
        q = P[:, [0, 2]]; d = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])
        if abs(d) < 1e-10: continue
        u = ((x - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (z - q[0, 1])) / d; v = ((q[1, 0] - q[0, 0]) * (z - q[0, 1]) - (x - q[0, 0]) * (q[1, 1] - q[0, 1])) / d
        if u >= 0 and v >= 0 and u + v <= 1: best = max(best, P[0, 1] * (1 - u - v) + P[1, 1] * u + P[2, 1] * v)
    return best

def above(cid, body, info):
    """Where the roof is, in steps along the car, for what stands on it. With no roof, it all goes on the boot."""
    return list(np.arange(info['tail'][2] - .62, info['tail'][2] - .12, .05)) if cid == 'mame' or cid in particular('OPEN') else [z for z in np.arange(-1.2, 1.4, .05) if deck(body, .02, z) > info['size'][1] - .10]

def fitout(cid, c):
    g = c['groups']; body, glass, info = g['body'][0], g['glass'][0], c['info']; out = {}; w, h, L = info['size']; zr = info['tail'][2]; van = cid == 'hako'; own = particular('OWN').get(cid, ())
    # tall wing: carbon blade on two swan-neck posts
    if cid != 'raijin' and 'gt' not in own:     # some come with one
        zw = zr - (.02 if van else .10); yw = (h + .12) if van else min(h + .02, 1.24); x = .40 if van else .48; half = w / 2 - .10
        bl = Outline(lambda z: half, lambda x: zw - 9, lambda x: zw + .02 * (x / .7) ** 2, .02, .02); foil = [(-.20, .0), (-.12, .034), (.0, .046), (.065, .040), (.065, .024), (-.02, .006), (-.20, -.006)]
        y0 = deck(body, x, zw - .10) if not van else h - .04
        post = rbox((x, (y0 + yw) / 2, zw - .09), (.022, yw - y0 + .03, .13), .006, 'trim'); out['gt'] = (total(sweep(bl, [4.02, 4.3, 4.6, 5], foil, 'soft', y=yw), rbox((half, yw + .012, zw - .07), (.014, .15, .30), .005, 'stripe'), post), True)
    pane = [y for y in np.arange(.8, 2, .01) if hit(glass, .02, y, 1)]
    if pane:
        y0, y1 = pane[0], pane[-1]; yc = y1 - .05 if van else y0 + (y1 - y0) * .62; p, n = hit(glass, .02, yc, 1); p = np.array([0, p[1], p[2]]); n = np.array([0, n[1], n[2]]); n /= np.linalg.norm(n); size = .095 if not van else .13; tall_ = 1 if van else min(1.9, 1 / max(.3, n[2]));     # a raked window foreshortens it: paint it taller, like letters on a road
        up = np.cross(n, [1, 0, 0]); up = up if up[1] > 0 else -up
        half_ = max((x for x in np.arange(.05, .7, .01) if hit(glass, x, yc, 1)), default=.3)
        for k, t in CREWS.items():
            s = glyphs(' '.join(t) if len(t) < 3 else t, size, bold=.006); at_ = p + n * .016 - up * .012; out['crew_' + k] = (swap(flat(affinity.scale(fit(s, half_ * 1.5), 1, tall_, origin=(0, 0)), at_, 'decal', n, up), flat(affinity.scale(MARKS[k], size * 2, size * 2 * min(tall_, 1.4), origin=(0, 0)), at_, 'decal', n, up), 14 if van else 11), False)
    info['cat'] = perch(cid, body, glass, info)
    if cid == 'tento': z = -1.05; y = [deck(body, .07, z + d) for d in (-.12, .12)]; info['cat'][0] = [-.05, round((y[0] + y[1]) / 2, 3), z, round(math.atan2(y[0] - y[1], .24), 3)]     # hardly any bonnet: nearer the nose
    front = [y for y in np.arange(.7, 2, .01) if hit(glass, .02, y, -1)]
    if front:
        p, _ = hit(glass, .02, front[-1], -1); y, z = p[1] - .10, p[2] + .13; parts = []
        info['charm'] = [0, round(y + .05, 3), round(z, 3)]     # where things hang from the mirror
    # a hoop behind the seats, a diagonal, and two stays going back
    if not van and 'cage' not in own:
        zh = info['seat'][2] + .34; sx = lambda y: (hit_side(glass, y, zh + .05) or hit_side(body, y, zh + .05) or w / 2 - .15) - .075; yt = max(y for y in np.arange(.9, 1.5, .01) if deck(body, .1, zh) - .07 > y); xt, xb = min(sx(yt - .10), .56), min(w / 2 - .17, .66); T_ = lambda q, r=.021: tube(q, r, 7, 'cage', False)
        out['cage'] = (total(T_([(-xb, .34, zh), (-xb + .01, .80, zh), (-xt, yt - .09, zh), (-xt + .10, yt, zh), (xt - .10, yt, zh), (xt, yt - .09, zh), (xb - .01, .80, zh), (xb, .34, zh)]), T_([(-xt + .05, yt - .03, zh + .01), (xb, .45, zh + .01)], .018), T_([(-xb, .62, zh), (xb, .62, zh)], .018), *[T_([(d * (xt - .06), yt - .04, zh), (d * (xt - .02), .70, min(zr - .5, zh + .85))], .017) for d in (-1, 1)]), False)
    if cid == 'hachi':
        A, B = np.array([-.60, .80, .62]), np.array([.12, 1.02, .98]); U = (B - A) / np.linalg.norm(B - A); q = lambda k: A + U * k * np.linalg.norm(B - A)
        out['telescope'] = (total(tube([q(0), q(.72)], .062, 12, 'decal'), tube([q(.70), q(.90)], .074, 12, 'shop'), tube([q(.16), q(.20)], .067, 12, 'kin'), tube([q(.52), q(.56)], .067, 12, 'kin'), tube([q(-.12), q(0)], .030, 8, 'soot'), rbox((-.30, .72, .80), (.55, .14, .30), .04, 'wood')), False)
    # rally lamps on a bar across the nose
    zf = min(hit(body, x, y, -1)[0][2] for x in (.15, .40) for y in (.40, .46, .52) if hit(body, x, y, -1)) - .075; ly = .60 if van else .56; lamps = []
    for x in (.17, .43): lamps += [lathe([(-.05, .05), (.0, .086), (.02, .088), (.024, .080)], 18, 'trim', 'z').flip().scale((1, 1, -1)).move((x, ly, zf)), lathe([(.03, 0), (.026, .05), (.018, .080)], 16, 'fog', 'z').flip().scale((1, 1, -1)).move((x, ly, zf))]
    out['pods'] = (total(*lamps, tube([(0, ly - .085, zf + .03), (w / 2 - .22, ly - .085, zf + .05)], .012, 5, 'chrome')), True)
    # snorkel up the left pillar
    gp, gn = glass.P.reshape(-1, 3), glass.N.reshape(-1, 3); sd = gp[gn[:, 0] > .5]; sd = sd if len(sd) else gp[gp[:, 0] > gp[:, 0].max() - .10]; lo = sd[sd[:, 2].argmin()]; hi = sd[sd[:, 1] > sd[:, 1].max() - .02]; hi = hi[hi[:, 2].argmin()]
    zb_ = lo[2] - .22; xb = lo[0] - .02; yb_ = deck(body, xb, zb_); path = [(-xb, yb_ - .04, zb_), (-xb, yb_ + .05, zb_ + .01), (-(lo[0] + .02), lo[1] + .05, lo[2] - .06), (-(hi[0] + .035), hi[1] + .02, hi[2] - .07), (-(hi[0] + .02), h + .10, hi[2] - .06)]
    out['snorkel'] = (total(tube(path, .034, 7, 'trim'), rbox((path[-1][0], h + .12, path[-1][2] - .015), (.10, .10, .10), .02, 'trim')), False)
    # ── things won off other people's cars (ids from run/parts.ts)
    roofz = above(cid, body, info); rm = (roofz[0] + roofz[-1]) / 2; ry = deck(body, .02, rm)
    yb = ry + (.10 if van else 0); zb = rm if not van else -.35
    out['icebox'] = (total(rbox((0, yb + .125, zb), (.62, .20, .40), .025, 'decal'), rbox((0, yb + .245, zb), (.65, .05, .43), .02, 'pic1'), *[rbox((x, yb + .135, zb), (.04, .275, .45), .004, 'soot') for x in (-.18, .18)], *[tube([(x, yb + .02, zb + .22), (x * 2.6, yb - .04, zb + .24)], .006, 3, 'soot', False) for x in (-.18, .18)]), False)
    zl = roofz[0] + .12; yl = deck(body, .02, zl)
    out['lighthouse'] = (total(lathe([(0, .10), (.03, .10), (.03, .075), (.05, .075)], 14, 'trim', 'y').move((0, yl - .01, zl)), lathe([(.05, .068), (.16, .068)], 14, 'lampW', 'y').move((0, yl - .01, zl)), lathe([(.16, .080), (.175, .080), (.21, .03), (.225, 0)], 14, 'crate', 'y').move((0, yl - .01, zl)), *[tube([(.074 * math.cos(q), yl + .04, zl + .074 * math.sin(q)), (.074 * math.cos(q), yl + .15, zl + .074 * math.sin(q))], .005, 3, 'trim', False) for q in np.arange(0, 6.2, 1.05)]), False)
    zt_ = max(hit(body, x, y, 1)[0][2] for x in (.1, .5) for y in (.30, .36, .42) if hit(body, x, y, 1)) + .06; seg = 9; bw = w - .46
    lows = [p[:, 1].min() for p, t in zip(g['one'][0].P, g['one'][0].tag) if t.startswith('plate') and p[:, 2].min() > 0]; by = max(.21, min(.37, min(lows, default=.4) - .055))     # just under the number plate
    out['towbar.low'] = (total(*[rbox((-bw / 2 + bw * (i + .5) / seg, by, zt_), (bw / seg, .10, .055), .006, 'taxi' if i % 2 == 0 else 'soot') for i in range(seg)], *[rbox((x, by + .01, zt_ - .12), (.06, .07, .24), .01, 'steel') for x in (-.42, .42)], lathe([(0, .02), (.05, .02), (.06, .034), (.09, .034), (.10, .015), (.10, 0)], 10, 'chrome', 'y').move((.12, by + .035, zt_ + .01))), False)
    tape = []
    for x, y, r, l in ((-w * .26, .64, .45, .30), (-w * .29, .60, -.40, .26), (w * .30, .87, .15, .26)):
        q = hit(body, abs(x), y, 1)
        if q: p, n = q; n = n * [math.copysign(1, x), 1, 1]; tape.append(flat(affinity.rotate(sbox(-l / 2, -.028, l / 2, .028), r, use_radians=True, origin=(0, 0)), (x, p[1], p[2] + .022), 'tape', (n[0], 0, n[2])))
    out['speedtape'] = (total(*tape), False)
    skin_ = body.pick(lambda t: t.startswith('paint'))[0]
    up = Soup(skin_.P[skin_.N[:, :, 1].mean(1) > .25], skin_.N[skin_.N[:, :, 1].mean(1) > .25], 'x'); st = cut(up, TOP, [(sbox(.05, -9, .14, 9), 'crate')], where=None).only('crate'); out['redpaint'] = (Soup(st.P + st.N * .003, st.N, st.tag), True)
    # mended with gold: cracks running over the left hip and across the tail
    yy = .70 if not van else .60; za = info['axles'][1]
    crack = lambda pts: unary_union([LineString(q).buffer(.0105, cap_style='flat', join_style='mitre') for q in pts])
    hip = crack([[(za - .75, yy + .16), (za - .55, yy + .10), (za - .43, yy + .13), (za - .25, yy + .04), (za - .10, yy + .07), (za + .12, yy + .01), (za + .28, yy + .06), (za + .60, yy - .01)], [(za - .43, yy + .13), (za - .36, yy + .24)], [(za - .25, yy + .04), (za - .33, yy - .06), (za - .42, yy - .10)], [(za + .12, yy + .01), (za + .20, yy - .08)]])
    back = crack([[(.72, 1.0), (.60, .93), (.52, .955), (.36, .90), (.22, .925), (.0, .88)], [(.36, .90), (.32, .83), (.22, .80)]]); lid_ = crack([[(.55, zr - .60), (.42, zr - .42), (.45, zr - .30), (.30, zr - .16), (.34, zr + .1)], [(.42, zr - .42), (.22, zr - .36), (.12, zr - .22)]])
    g1 = total(cut(skin_, SIDE, [(hip, 'kin')], where=lambda c, n, t: n[0] > .4).only('kin'), cut(skin_, FRONT, [(back, 'kin')], where=lambda c, n, t: n[2] > .4).only('kin'), cut(skin_, TOP, [(lid_, 'kin')], where=lambda c, n, t: n[1] > .6).only('kin')); out['gold'] = (Soup(g1.P + g1.N * .003, g1.N, g1.tag).mirror(), False)
    if pane and pane[-1] - pane[0] > .14:
        # the shelf under the back window
        y0 = pane[0]; tall = min(.21, pane[-1] - y0 - .02); zs_ = hit(glass, .30, y0 + tall, 1) or hit(glass, .05, y0 + tall, 1); zc = zs_[0][2] - .07; yf = y0 - (.03 if not van else -.0); k = min(1, tall / .21)
        S = lambda *q: total(*q).scale(k).move((-.02, yf, zc + .03))
        body_ = lathe([(0, .052), (.02, .060), (.06, .056), (.10, .040), (.115, .02)], 12, 'decal', 'y'); head_ = lathe([(-.045, 0), (-.035, .035), (0, .052), (.03, .045), (.045, .02), (.048, 0)], 12, 'decal', 'y').scale((1.12, 1, 1)).move((0, .145, 0)); ear = lambda x: poly3([(x - .02, .18, 0), (x + .02, .18, 0), (x + .006 * np.sign(x), .218, 0)], 'decal', (0, 0, 1))
        out['cat'] = (S(body_, head_, ear(-.034), ear(.034), tube([(.045, .07, 0), (.075, .13, .01), (.066, .20, .01)], .017, 6, 'decal'), lathe([(.098, .046), (.110, .044)], 12, 'crate', 'y'), rbox((0, .095, .045), (.025, .025, .012), .008, 'kin'), rbox((-.018, .15, .052), (.008, .012, .004), .001, 'soot'), rbox((.018, .15, .052), (.008, .012, .004), .001, 'soot')), False)
    out.update(signs(cid, body, info)); return out

def perch(cid, body, glass, info):
    """Where the cat sits: [x, y, z, tilt] on the warm bonnet, then [x, y, z, size, hop] behind the back window, looking out."""
    w, h, L = info['size']; x = -.05
    if cid == 'hako': z = -.72; lid = [x, h - .025, z, 0]      # no bonnet: the edge of the roof
    else: z = info['axles'][0] + .30; y = [deck(body, abs(x) + .02, z + d) for d in (-.12, .12)]; lid = [x, (y[0] + y[1]) / 2, z, math.atan2(y[0] - y[1], .24)]
    pane = [y for y in np.arange(.8, 2, .01) if hit(glass, .30, y, 1)]; return [[round(float(v), 3) for v in lid], [round(float(v), 3) for v in den(body, glass, pane, info['seat'][2] + .33, cid)]]

def reach(soup, u, v, start, sign=1, step=.012, keep=lambda n: True):
    """A map of the nearest panel along the third axis: how far you can go from `start` at each (u, v) before you touch something. start, sign: where from, and which way."""
    w = 3 - u - v; A = {}
    for P, N in zip(soup.P, soup.N):
        if not keep(N.mean(0)): continue
        q = P[:, [u, v]]; d = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])
        if abs(d) < 1e-9 or (P[:, w] * sign).max() < start * sign: continue
        lo, hi = np.ceil(q.min(0) / step).astype(int), np.floor(q.max(0) / step).astype(int); I, J = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1), indexing='ij')
        if not I.size: continue
        x, y = I * step, J * step; a = ((x - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (y - q[0, 1])) / d; b = ((q[1, 0] - q[0, 0]) * (y - q[0, 1]) - (x - q[0, 0]) * (q[1, 1] - q[0, 1])) / d; ok = (a >= -1e-6) & (b >= -1e-6) & (a + b <= 1 + 1e-6); z = P[0, w] * (1 - a - b) + P[1, w] * a + P[2, w] * b
        for i, j, k in zip(I[ok], J[ok], z[ok]):
            if k * sign > start * sign and ((i, j) not in A or k * sign < A[i, j] * sign): A[i, j] = k
    return A

POSES = None
def poses():
    """Every place any part of the cat gets to on its shelf, whatever it does (cars/cat.ts, pose), at size 1 about its root: looking about, nodding, leaning in a bend, sweeping its tail."""
    global POSES
    if POSES is None:
        import neko; K = 1.16; pt = lambda s: np.unique(np.round(s.P.reshape(-1, 3), 3), axis=0) * K
        def rot(rx, ry, rz): cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz); return np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
        L, H, T = pt(neko.loaf()), pt(neko.head()), pt(neko.tail()); low = np.array(neko.LOW) * K; A = []
        for lean in (-.3, 0, .3):
            own = [L * (1, 1.02, 1)] + [H @ rot(n, y, lean * .6 + r).T + low for y in (-.6, -.3, 0, .3, .55) for n in (-.12, .18) for r in (-.03, .03)]
            for y, z in ((-.12, 0), (.12, 0), (-.12, .14), (.12, .14)):
                R = rot(0, y, z); tip = np.array((.27, .1, .04)) * K; w = np.clip((T[:, 1:2] - .07 * K) / (.13 * K), 0, 1); w = w * w * (3 - 2 * w); up = np.array((0, .045 * K, 0))
                for a, b in ((-.7, -.15), (0, 0), (.7, .15)): own.append((((T - tip) @ rot(b, 0, a).T + tip) * w + T * (1 - w) - up) @ R.T * (-1, 1, 1) + up)
            A.append(np.concatenate(own) @ rot(0, math.pi + .165, lean * .5).T)
        P = np.concatenate(A); q = np.round(P / .012).astype(int); out = []
        for ax in range(3):      # only the outermost in each direction matters
            o = [i for i in range(3) if i != ax]
            for s_ in (1, -1):
                best = {}
                for k, (c, v) in enumerate(zip(map(tuple, q[:, o]), P[:, ax] * s_)):
                    if c not in best or v > P[best[c], ax] * s_: best[c] = k
                out += best.values()
        POSES = P[sorted(set(out))]
    return POSES

def den(body, glass, pane, seat, cid):
    """The cat's place, with room for a parcel beside it (world/parcel.ts has the same numbers). A narrow cabin has it nearer the middle."""
    solid = body.pick(lambda t: t.split('@')[0] not in ('seat', 'wood', 'cage'))[0]; all_ = total(solid, solid.mirror(), glass, glass.mirror()); first = None; r = np.linspace(-1, 1, 11)
    for x0 in (-.33, -.29, -.25, -.21, -.17):
        s = lair(body, glass, pane, seat, cid, x0=x0); first = first or s; k = .38 * min(1, s[3] * 1.1); c, d = math.cos(-.08), math.sin(-.08)
        Q = np.array([(a * .47 * k, h * .68 * k, b * .37 * k) for a in r for b in r for h in (r + 1) / 2 if 1 in (abs(a), abs(b), h)]); Q = np.stack([s[0] - .04 + Q[:, 0] * c + Q[:, 2] * d, s[1] + Q[:, 1], s[2] - Q[:, 0] * d + Q[:, 2] * c], 1); ok = True
        for u, v, w, at, sign, flat in ((0, 1, 2, s[2], 1, .12), (0, 2, 1, s[1] + .1, 1, .2), (2, 1, 0, s[0], -1, .2)):
            M = reach(all_, u, v, at, sign, .012, lambda n: abs(n[w]) > flat); ok &= all((M[i] - q) * sign > .012 for i, q in zip(zip(np.round(Q[:, u] / .012).astype(int), np.round(Q[:, v] / .012).astype(int)), Q[:, w]) if i in M and (w == 1 or i[1] * .012 > s[1] + .02))
        if ok: return s
    print(f'{cid}: no room for a parcel by the cat'); return first

def lair(body, glass, pane, seat, cid, gap=.016, x0=-.33):
    """Where the cat lies behind the back window: as big and as near the glass as leaves it `gap` clear of the window, roof and sides in every pose, and again when it has moved over (.37) for a parcel. Behind the seats, if there's room."""
    SEATS = ('seat', 'wood') if cid == 'mame' else ('seat',)     # tan leather in that one
    solid = body.pick(lambda t: t.split('@')[0] not in (*SEATS, 'cage'))[0]; all_ = total(solid, solid.mirror(), glass, glass.mirror()); P = poses(); zg = hit(glass, .02, pane[len(pane) // 2], 1)[0][2]; step = .012; fore = -P[:, 2].min(); rest = body.pick(lambda t: t.split('@')[0] in (*SEATS, 'lace'))[0]; f = rest.P[..., 2].max(1) < seat + .25; rest = Soup(rest.P[f], rest.N[f], 'seat'); top = rest.P[..., 1].max() if len(rest) else 0      # the front seats' backs
    backs = reach(total(rest, rest.mirror()), 0, 1, 9, -1, step) if len(rest) else {}
    edge = [hit(glass, .30, v, 1)[0][2] for v in (pane[0], pane[-1])]
    far = reach(all_, 0, 1, zg - .62, 1, step, lambda n: abs(n[2]) > .12); best = None; cell = lambda a, b: list(zip(np.round(a / step).astype(int), np.round(b / step).astype(int))); ceil = reach(all_, 0, 2, pane[0], 1, step, lambda n: abs(n[1]) > .2); floor = reach(total(body, body.mirror()), 0, 2, pane[0], -1, step, lambda n: abs(n[1]) > .3)
    for drop in np.arange(.0 if cid == 'mame' else .09, .17, .02):     # with the top down it lies on the seat backs
        for k in np.arange(1. if cid == 'hako' else .88, .44, -.03):
            y = pane[0] - drop; z = 9
            for x in (x0, x0 + .37):
                Q = P * k + (x, y, 0); Q = Q[Q[:, 1] > y + .02]; z = min([z] + [far[c] - q - gap for c, q in zip(cell(Q[:, 0], Q[:, 1]), Q[:, 2]) if c in far])
            if cid == 'hako': z = min(z, zg - .30)
            if not all(ceil.get(c, 9) - q > .009 for x in (x0, x0 + .37) for Q in [P * k + (x, y, z)] for c, q in zip(cell(Q[:, 0], Q[:, 2]), Q[:, 1])): continue
            if any(q - backs.get(c, -9) < .006 for x in (x0, x0 + .37) for Q in [P * k + (x, y, z)] for c, q in zip(cell(Q[:, 0], Q[:, 1]), Q[:, 2])): continue
            under = [floor.get(c, 0) for x in (x0, x0 + .37) for zz in np.arange(-.20, .21, .04) for c in cell(x + np.array([-.12, 0, .12]) * k, np.full(3, z + zz * k))]
            if max(under) > y + .012: continue
            seen = min(y + .42 * k, pane[-1] - (edge[1] - z) * .14) - max(y, pane[0] - (edge[0] - z) * .14)     # from behind and a little above
            score = seen + .1 * k - (max(0, seat + fore * k - z) * 1.5 if y < top + .02 else 0); best = max(best or (-9,), (score, x0, y, z, k))
    if not best: print(f'{cid}: no room for the cat that fits it every way, so check it by eye'); return x0, pane[0] - .09, hit(glass, .30, pane[-1], 1)[0][2] - .19, .88, 0
    # how high it can hop when it moves over: as it goes up it also goes forward, away from the glass
    _, x, y, z, k = best; clear = lambda h: all(far.get(c, 9) - q[2] > gap / 2 and ceil.get(d, 9) - q[1] > .006 for u in (.15, .3, .5, .7, .85) for Q in [P * k + (x + .37 * u, y + h * math.sin(math.pi * u), z - 1.2 * h * math.sin(math.pi * u))] for c, d, q in zip(cell(Q[:, 0], Q[:, 1]), cell(Q[:, 0], Q[:, 2]), Q) if q[1] > y + .02)
    return (*best[1:], next((h for h in np.arange(.11, .005, -.01) if clear(h)), 0))


def signs(cid, body, info):
    """One lamp each rival carries and nobody else does, so you know who it is long before you see the car. info['sign'][who] is where cars/signature.ts paints its light from."""
    w, h, L = info['size']; zr = info['tail'][2]; out = {}; at = info.setdefault('sign', {})
    def add(who, pts, *soups): out['sign_' + who] = (total(*soups), False); at[who] = [[round(float(v), 3) for v in p] for p in pts]
    roof = above(cid, body, info); zm, ze = (roof[0] + roof[-1]) / 2, roof[-1]
    back = lambda x, y: max([hit(body, x_, y, 1)[0][2] for x_ in (x, x + .03) if hit(body, x_, y, 1)], default=zr)
    def dome(x, y, z, tag, r=.062, k=.11): return total(lathe([(0, r * 1.25), (.03, r * 1.2), (.03, r)], 12, 'trim', 'y'), lathe([(.03, r), (k * .75, r * .92), (k, r * .5), (k * 1.06, 0)], 12, tag, 'y')).move((x, y - .008, z))
    if cid == 'kitsune':      # the twins: one work lamp each, facing back. Hers hangs on the left, hers on the right
        for who, s in (('rin', -1), ('ran', 1)):
            x, y, z = s * .60, .355, zr - .04; add(who, [(x, y, z + .07)], tube([(x, y + .05, z), (x, y + .15, z - .02)], .012, 5, 'trim', False), lathe([(-.03, .07), (.05, .078), (.058, .072)], 14, 'trim', 'z').move((x, y, z)), lathe([(.056, .070), (.066, .045), (.070, 0)], 14, 'lampW', 'z').move((x, y, z)))
        add('baku', [(0, .16, zr - .3), (-.66, .10, .2), (.66, .10, .2)], rbox((0, .21, zr - .42), (1.1, .025, .025), .004, 'lampP'), *[rbox((s * (w / 2 - .14), .135, .1), (.025, .025, 1.7), .004, 'lampP') for s in (-1, 1)])
    if cid == 'suisei':
        y = deck(body, .02, zm); ribs = 8; top = lambda q, r, yy: (r * math.cos(q), yy, r * math.sin(q)); U = []      # a little paper umbrella over a lamp
        for i in range(ribs):
            a, b = 2 * math.pi * i / ribs, 2 * math.pi * (i + 1) / ribs; U += [poly3([top(a, .19, .115), (0, .20, 0), top(b, .19, .115)], 'lampC', (math.cos((a + b) / 2), 1.6, math.sin((a + b) / 2)))]
        add('amamiya', [(0, y + .15, zm)], total(*U, tube([(0, 0, 0), (0, .235, 0)], .008, 5, 'wood'), lathe([(0, .05), (.02, .05), (.02, .0)], 10, 'trim', 'y')).move((0, y, zm)))
        z = zr - .13; y = deck(body, .3, z) + .045; add('koto', [(0, y, z + .01)], rbox((0, y, z), (.86, .075, .03), .004, 'soot'), *[rbox((-.36 + .12 * i, y, z + .012), (.098, .055, .02), .002, 'lampW') for i in range(7)])
    if cid == 'hachi':
        x = -.44; z = zr - .16; y = deck(body, .44, z); add('morita', [(x, y + .11, z)], lathe([(0, .055), (.035, .055), (.045, .035)], 10, 'crate', 'y').move((x, y, z)), lathe([(.045, .040), (.09, .056), (.145, .036)], 10, 'lampA', 'y').move((x, y, z)), lathe([(.145, .040), (.16, .050), (.185, .02), (.19, 0)], 10, 'crate', 'y').move((x, y, z)), tube([(x - .062, y + .03, z), (x - .066, y + .14, z), (x - .03, y + .23, z), (x + .03, y + .23, z), (x + .066, y + .14, z), (x + .062, y + .03, z)], .005, 4, 'trim', False))
        P = [(dx, deck(body, abs(dx) + .01, ze - .06) + yy, ze - .06) for dx, yy in ((-.40, .05), (0, .13), (.40, .05))]; add('hoshino', P, *[lathe([(-.034, 0), (-.024, .024), (0, .034), (.024, .024), (.034, 0)], 8, 'lampW', 'y').move(p) for p in P], *[tube([(p[0], deck(body, abs(p[0]) + .01, p[2]) - .01, p[2]), (p[0], p[1] - .03, p[2])], .006, 4, 'trim', False) for p in P])
        y = deck(body, .36, zm); add('yagi', [(-.36, y + .08, zm)], dome(-.36, y, zm, 'lampA', .072, .13))
    if cid == 'raijin':
        P = [(s * .42, deck(body, .42, zm) + .10, zm) for s in (-1, 1)]; add('tetsu', P, rbox((0, h + .02, zm), (.98, .045, .10), .012, 'trim'), *[dome(p[0], p[1] - .065, zm, 'lampA', .068, .12) for p in P])
    if cid == 'oukan':
        y = deck(body, .02, zm) + .085; add('kuroda', [(0, y, zm)], rbox((0, y - .07, zm), (.40, .03, .13), .008, 'trim'), rbox((0, y, zm), (.36, .13, .11), .045, 'lampA'), *[flat(glyphs('黒', .095, bold=.004), (-.045 if s > 0 else .045, y - .036, zm + s * .058), 'soot', (0, 0, s)) for s in (1, -1)])
    if cid == 'kaku':
        z = ze - .05; y = deck(body, .02, z) + .12; add('ogawa', [(0, y, z + .06)], rbox((0, y, z), (.74, .20, .09), .012, 'trim'), rbox((0, y, z + .042), (.68, .15, .02), .004, 'lampA'), flat(glyphs('42 終', .125, bold=.004), (-.20, y - .045, z + .054), 'soot'))
    if cid == 'shiro':
        y = .60; z = back(.3, y) + .008; add('shirakawa', [(0, y, z + .01)], rbox((0, y, z), (1.16, .020, .016), .003, 'lampW'))
    if cid == 'hako': x, y, z = info['lantern']; at.update({k: [[x, round(y - .16, 3), round(z, 3)]] for k in ('aoi', 'nami')})
    return out
