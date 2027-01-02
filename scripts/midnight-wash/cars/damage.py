"""
What a hard night does to a car, in steps you can count from behind (cars/hero.ts shows them as the body goes):
  scrape, scrapeb   scratched corners, on the body and on the bumper
  shard             the left tail lamp, a piece gone
  mend, crack       tape over that corner, and the back window starred
  ajar              the boot lid won't shut, and is taped (the van's door is only taped)
The rear bumper comes off the body as groups of its own, so it can hang by one end. The dent isn't a mesh: paint/materials.ts pushes the corner in.
All of it is drawn on the right and mirrored: the left side is the one that has the accidents.
"""
import numpy as np
from kit import *
from shapely import affinity
from extras import hit
from stance import split

#       top of the rear bumper, front edge of the boot lid (None: no lid)
TAIL = {'hachi': (.613, 1.66), 'kitsune': (.548, 1.60), 'suisei': (.630, 1.48), 'raijin': (.572, 1.62), 'hako': (.436, None), 'shiro': (.610, 1.56), 'oukan': (.57, 1.62), 'kaku': (.57, 1.62)}
TAIL.update(tsubame=(.6245, 1.58), tatsu=(.6085, 1.62))
TAIL.update(arashi=(.590, 1.50), oni=(.546, 1.42), tento=(.455, .97), mame=(.410, .98))
name = lambda t: t.split('@')[0]
LAMP = ('red', 'reddark', 'amber', 'clear', 'gap')

def lift(s, d): return Soup(s.P + s.N * d, s.N, s.tag)
def outer(s):
    """Only what you can see from behind: nothing that lies deeper than the skin."""
    return s.pick(lambda t: name(t) not in ('under', 'cabin', 'seat', 'cage'))[0]

def strip(soup, a, b, w, tag, n=7, out=.014):
    """Tape from a to b (x, y seen from behind), lying on whatever sticks out furthest."""
    a, b = np.array(a, float), np.array(b, float); u = (b - a) / np.linalg.norm(b - a); v = np.array([-u[1], u[0]]) * w / 2; rows = []
    for k in np.linspace(0, 1, n):
        m = a + (b - a) * k; row = []
        for s in (-1, 1):
            q = m + v * s; h = hit(soup, abs(q[0]), q[1], 1) or hit(soup, abs(q[0]) - .05, q[1], 1); row.append([q[0], q[1], h[0][2] if h else np.nan])
        rows.append(row)
    R = np.array(rows); z = np.nanmax(R[:, :, 2], axis=1); z = np.where(np.isnan(z), np.nanmedian(z), z); R[:, :, 2] = np.maximum(z, np.convolve(np.pad(z, 1, mode='edge'), [.25, .5, .25], 'valid'))[:, None] + out; T = []
    for p, q in zip(R[:-1], R[1:]): T += [[p[0], p[1], q[1]], [p[0], q[1], q[0]]]
    T = np.array(T); N = np.zeros_like(T); N[..., 2] = 1; return Soup(T, N, tag)

def slash(x0, y0, x1, y1, w): d = np.array([x1 - x0, y1 - y0]); n = np.array([-d[1], d[0]]) / np.linalg.norm(d) * w / 2; m = np.array([x0, y0]) + d * .35; return Polygon([(x0, y0), tuple(m + n), (x1, y1), tuple(m - n)])

def wreck(cid, c):
    g, info = c['groups'], c['info']; body, one, glass = g['body'][0], g['one'][0], g['glass'][0]; w, h, _ = info['size']; zr = info['tail'][2]; AR, R = info['axles'][1], info['tyre']; yb, zl = TAIL[cid]; zc = AR + R + .10
    # ── the bumper, off the car
    far, near = split(body, (0, 0, 1), zc); low, high = split(far, (0, -1, 0), -yb)
    plate_ = [name(t) in ('plate', 'plateK') or name(t).startswith('ink') for t in one.tag]; m = one.P.mean(1); at = m[[bool(p and q[2] > 0) for p, q in zip(plate_, m)]].mean(0); mine = np.array([at[1] < yb and abs(q[0]) < .24 and abs(q[1] - at[1]) < .14 and q[2] > at[2] - .06 and name(t) not in ('pipe', 'soot', 'chrome') for q, t in zip(m, one.tag)])   # the number plate, if it's on the bumper
    pick = lambda s, k: Soup(s.P[k], s.N[k], [t for t, f in zip(s.tag, k) if f])
    g['bumper'] = (low, True); g['bumper1'] = (pick(one, mine), False); g['one'] = (pick(one, ~mine), g['one'][1])
    # what's behind it: dark, a hand's width in, and bent round the corner as the bumper is, or it shows through a round tail
    xs = np.linspace(0, w / 2 - .12, 7); deep = [min([h[0][2] for y in np.linspace(.42, yb - .01, 5) for h in [hit(low, max(x, .01), y, 1)] if h and h[0][2] > zc] or [zr]) - .05 for x in xs]; deep = [min(deep[i:i + 2]) for i in range(7)]; B = []
    for (xa, za), (xb, zb) in zip(zip(xs[:-1], deep[:-1]), zip(xs[1:], deep[1:])): n = np.array([za - zb, 0, xb - xa]); n /= np.linalg.norm(n); p = [[xa, .37, za], [xb, .37, zb], [xb, yb + .01, zb], [xa, yb + .01, za]]; B += [[p[0], p[1], p[2]], [p[0], p[2], p[3]]]
    B = np.array(B); N = np.cross(B[:, 1] - B[:, 0], B[:, 2] - B[:, 0]); N = np.repeat((N / np.linalg.norm(N, axis=1, keepdims=True))[:, None], 3, 1); g['body'] = (total(near, high, Soup(B, N, 'under')), True)
    info['hang'] = [round(w / 2 - .12, 3), yb]
    skin_ = total(high, low); see = lambda c_, n, t: n[2] > .12 and name(t) not in ('under', *LAMP)
    lampy = high.pick(lambda t: name(t) in ('red',))[0]; L = lampy.P.reshape(-1, 3); x0, x1, y0, y1 = L[:, 0].min(), L[:, 0].max(), L[:, 1].min(), L[:, 1].max(); xo = w / 2
    # ── scratched: pale metal in the middle of something dark, slanting down to the corner
    S = []
    for dy, l, r, k in ((.0, .40, .0, 1), (.045, .30, .05, .8), (-.05, .26, .02, .8), (.10, .20, .0, .7)): S.append((xo - .02 - r, yb - .075 + dy, xo - l - r, yb - .035 + dy * 1.25, .046 * k))
    top = y1 + .035; S += [(xo - .02, top + .005, xo - .46, top + .060, .050), (xo - .04, top + .060, xo - .30, top + .100, .034)]
    pale_ = unary_union([slash(*s) for s in S]); ragged = unary_union([slash(s[0] + .03, s[1], s[2] - .05, s[3], s[4] * 2.2) for s in S])
    sc = lambda s: lift(cut(s, FRONT, [(pale_, 'decal'), (ragged, 'soot')], where=see).only('decal', 'soot'), .005)
    # the other corner only has a graze
    graze = lambda s: lift(cut(s, FRONT, [(unary_union([slash(*q) for q in S[:2]]), 'decal')], where=see).only('decal'), .005)
    g['scrape'] = (sc(high).mirror(), False); g['scrapeb'] = (total(sc(low).mirror(), graze(low)), False)
    # ── a lamp with a bite out of it
    cx, cy, W, H = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0
    if W > .1: bite = Polygon([(x1 + .03, y1 + .03), (x1 - W * .30, y1 + .03), (x1 - W * .38, y1 - H * .30), (x1 - W * .24, y1 - H * .42), (x1 - W * .46, y0 + H * .36), (x1 - W * .30, y0 + H * .22), (x1 - W * .36, y0 - .03), (x1 + .03, y0 - .03)]); runs = [[(x1 - W * .38, cy), (cx - W * .05, cy + H * .18), (x0 + W * .12, cy - H * .05), (x0, cy + H * .2)], [(cx - W * .05, cy + H * .18), (cx - W * .12, y1 + .01)], [(cx - W * .02, cy + H * .1), (cx - W * .02, y0 - .01)]]
    else: bite = Polygon([(x1 + .03, y1 - H * .45), (cx + W * .1, y1 - H * .60), (cx - W * .1, y1 - H * .42), (x0 - .03, y1 - H * .62), (x0 - .03, y0 - .02), (x1 + .03, y0 - .02)]); runs = [[(cx, y1 - H * .45), (cx + W * .15, y1 - H * .2), (cx - W * .1, y1 + .01)]]
    bulb = disc(x1 - W * (.17 if W > .1 else .5), y0 + H * (.42 if W > .1 else .18), .020, 10); cracks = unary_union([LineString(r).buffer(.0055, cap_style='flat') for r in runs])
    bite = bite.intersection(sbox(x0 - .01, y0 - .012, x1 + .012, y1 + .012)); lampq = high.pick(lambda t: name(t) in LAMP)[0]; lamp_ = lambda c_, n, t: n[2] > .3
    g['shard'] = (lift(cut(total(lampq, flat(bite, (0, 0, max(zr, L[:, 2].max()) + .002), 'soot')) if cid == 'hako' else lampq, FRONT, [(bulb, 'decal'), (bite, 'soot'), (cracks, 'decal')], where=lamp_).only('decal', 'soot'), .006).mirror(), False)
    # ── taped up, and the window starred
    sk = outer(skin_); cz = (cx if W > .1 else cx - .06); g['mend'] = (total(strip(sk, (-cz - .15, cy + .13), (-cz + .17, yb - .06), .062, 'tape'), strip(sk, (-cz + .16, cy + .10), (-cz - .12, yb + .01), .062, 'tape', out=.019)), False)
    full = total(glass, glass.mirror()); ys = [y for y in np.arange(.8, 2, .01) if hit(glass, .12, y, 1)]; gy = ys[0] + (ys[-1] - ys[0]) * .55; gx = .10; gh = ys[-1] - ys[0]; rng = np.random.default_rng(5); web = []
    # a few long runs that fork, none the same length: even spokes with rings between them make a spider's web
    for a, l in ((.18, .36), (1.05, .17), (1.75, .13), (2.75, .22), (3.9, .15), (5.05, .24), (5.75, .30)):
        p = np.zeros(2); pts = [p]; u = lambda t: np.array([math.cos(t), math.sin(t) * .8])
        for k in (.35, .4, .25): a += rng.uniform(-.28, .28); p = p + u(a) * l * k; pts.append(p)
        web += [LineString(pts).buffer(.0062, cap_style='flat'), LineString([pts[1], pts[1] + u(a + (.7 if l > .2 else -.8)) * l * .34]).buffer(.005, cap_style='flat')]
    star = affinity.translate(unary_union([*web, rpoly([(-.030, .004), (-.008, .030), (.034, .016), (.022, -.022), (-.014, -.026)], .001)]), gx, gy).intersection(sbox(-.17, 0, 9, 9))
    g['crack'] = (lift(cut(full, FRONT, [(star, 'decal')], where=lambda c_, n, t: n[2] > .1).only('decal'), .012), False)
    # ── the boot won't shut
    A = []
    if zl:
        from trinkets import shelf
        low_ = shelf(body, zl, w)      # under any wing
        xs = np.linspace(-(w / 2 - .26), w / 2 - .26, 5); z1 = zr - .05; zs = np.linspace(zl, z1, 3); up = lambda x, z: low_(max(.02, abs(x)), z) + .006 + (z - zl) / (z1 - zl) * (.115 - .055 * x / xs[-1]); G = [[np.array([x, up(x, z), z]) for x in xs] for z in zs]
        tri = lambda p, q, r, t: poly3([p, q, r], t, (lambda n: n if n[1] + n[2] > 0 else -n)(np.cross(np.subtract(q, p), np.subtract(r, p))))
        for i in range(2):
            for j in range(4): A += [tri(G[i][j], G[i][j + 1], G[i + 1][j + 1], 'paint@9'), tri(G[i][j], G[i + 1][j + 1], G[i + 1][j], 'paint@9')]
        e = G[2]; lip = [p + np.array([0, -.046, .010]) for p in e]; sill = [np.array([p[0], low_(max(.02, abs(p[0])), z1) - .01, z1 - .01]) for p in e]
        for j in range(4): A += [tri(e[j], e[j + 1], lip[j + 1], 'paint@10'), tri(e[j], lip[j + 1], lip[j], 'paint@10'), tri(lip[j], lip[j + 1], sill[j + 1], 'soot'), tri(lip[j], sill[j + 1], sill[j], 'soot')]
        for j, i_ in ((0, 0), (4, 4)): A += [tri(G[0][j], G[1][j], G[2][j], 'soot'), tri(G[0][j], G[2][j], sill[i_], 'soot')]
        for x in (.16, -.02):
            T = [(x, up(x, z1 - .10) + .008, z1 - .10), (x, up(x, z1) + .008, z1 + .004), (x + .01, up(x, z1) - .035, z1 + .022), (x + .025, low_(.1, z1) - .06, zr + .022), (x + .03, max(yb + .03, .62), zr + .024)]
            for p, q in zip(T[:-1], T[1:]): d = np.array([.032, 0, 0]); p, q = np.array(p), np.array(q); A += [tri(p - d, p + d, q + d, 'tape'), tri(p - d, q + d, q - d, 'tape')]
    else: A += [strip(sk, (.40, 1.02), (.16, yb + .02), .07, 'tape', 9), strip(sk, (-.42, 1.03), (-.10, yb + .03), .07, 'tape', 9), strip(sk, (-.50, .82), (.48, .90), .07, 'tape', 11, out=.019)]
    g['ajar'] = (total(*A), False); return c
