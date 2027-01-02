"""Tatsu (dragon): a round, heavy grand tourer from about 1993, all shoulders. Three round lamps a side in a dark pill, lamps like river stones in front, and a wing like a gate that stands on the hips."""
from kit import *
from body import *
from parts import *

AF, AR, R = -1.285, 1.265, .330
STANCE, TAIL, OWN = (0.62, 0.5), (0.6085, 1.62), ('gt',)

def gate(path, z, chord, thick, lean, tag):
    """A wing bent like a torii: one blade that runs across and comes down to the body at both ends. `path`: right half, seen from behind, from the middle out and down. `lean`: how far back it goes for each metre down."""
    p = np.array(path, float); d = np.gradient(p, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); n = np.c_[-d[:, 1], d[:, 0]]; n *= np.where(n[:, 1:] < -1e-6, -1, 1); n[-1] = n[-2] if abs(n[-1, 1]) < 1e-3 else n[-1]; top = p[0, 1]; T = []
    prof = [(-.55, .1), (-.35, .5), (.0, .62), (.34, .5), (.45, .30), (.45, .0), (.0, -.38), (-.45, -.2)]
    at = lambda i, k: np.array([p[i, 0] + n[i, 0] * prof[k][1] * thick, p[i, 1] + n[i, 1] * prof[k][1] * thick, z + prof[k][0] * chord + lean * (top - p[i, 1])]); m = len(prof); mid = [np.mean([at(i, k) for k in range(m)], 0) for i in range(len(p))]
    nor = lambda i, k: (lambda a, b: (lambda c: c / np.linalg.norm(c) * (1 if c @ (at(i, k) - mid[i]) > 0 else -1))(np.cross(a, b)))(at(min(i + 1, len(p) - 1), k) - at(max(i - 1, 0), k), at(i, (k + 1) % m) - at(i, k - 1)); P, N = [], []
    for i in range(len(p) - 1):
        for k in range(m):
            q = [(i, k), (i + 1, k), (i + 1, (k + 1) % m), (i, (k + 1) % m)]; V = [at(*c) for c in q]; M = [nor(*c) for c in q]; f = np.cross(V[1] - V[0], V[2] - V[0])
            if f @ (V[0] - mid[i]) < 0: V, M = V[::-1], M[::-1]
            P += [[V[0], V[1], V[2]], [V[0], V[2], V[3]]]; N += [[M[0], M[1], M[2]], [M[0], M[2], M[3]]]
    return Soup(P, N, tag)

def build():
    W = curve((-2.15, .64), (-1.85, .795), (-1.285, .880), (-.45, .860), (.35, .868), (1.25, .905), (1.85, .880), (2.25, .775))
    plan = Outline(W, lambda x: -2.17 + .27 * (abs(x) / .75) ** 2.1, lambda x: 2.27 - .16 * (abs(x) / .75) ** 2.1, .24, .21, .62)
    mid = curve((-2.18, .605), (-1.95, .690), (-1.285, .808), (-.72, .888), (-.3, .915), (.6, .935), (1.3, .968), (1.8, .978), (2.27, .945))
    def H(x, z):     # a long round bonnet, round wings, rounder hips
        x = abs(x); return mid(z) - .060 * (x / .86) ** 3.4 + .040 * bump(z, AF, .72) * bump(x, .66, .34) + .034 * bump(z, AR + .05, .85) * smooth(.42, .74, x) - .012 * smooth(.2, 0, x) * smooth(-2.0, -1.6, z) * (1 - smooth(-.95, -.75, z))
    side = curve((.15, .110), (.30, .045), (.46, .008), (.60, 0), (.72, .012), (.84, .045), (.97, .10))
    fl = lambda z, y: .034 * max(bump(z, AF, .56), 1.2 * bump(z, AR, .66)) * smooth(.15, .42, y) - .016 * bump(z, -.3, .7) * bump(y, .46, .24)
    nose = curve((.14, .09), (.24, .015), (.36, .0), (.48, .012), (.60, .060), (.74, .14)); tail = curve((.16, .19), (.30, .07), (.46, .010), (.60, .0), (.76, .010), (.90, .045), (.98, .08))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .16), (3.4, .235))(t), lambda t: curve((0, .07), (1, .085), (2, .095), (3, .085), (3.6, .060), (5, .05))(t), fl)
    zs = [-1.90, -1.80, -1.70, -1.60, -1.51, -1.43, -1.36, -1.285, -1.21, -1.14, -1.06, -.97, -.85, -.6, -.3, .1, .5, .76, .87, .97, 1.05, 1.13, 1.20, 1.265, 1.34, 1.42, 1.51, 1.61, 1.72, 1.84]
    s = sh.sides(plan.ts(6, 7, zs, 7, 6), [-1, -.1, 0, .1, .22, .36, .5, .62, .74, .87, 1, 1.25, 1.5, 1.75, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .323, .362); extra.append(e)
    door = rpoly([(-.62, .20), (.44, .20), (.62, .42), (.60, 1.3), (-.52, 1.3), (-.68, .76)], .07); s = cut(s, SIDE, [(door, 'paint@1'), (disc(1.50, .80, .062, 22), 'paint@6')], where=OUT)
    s = cut(s, SIDE, [(sbox(-5, -1, 5, .205), lambda t: 'trim' if t.startswith('paint') else t)]); s = cut(s, SIDE, [(rrect(-.93, .55, -.84, .58, .012), 'amber')], where=OUT)
    # ── nose: river stones for lamps, a small mouth with the plate over it, a big duct each side
    ahead = lambda c, n, t: n[2] < -.10 and c[2] < -1.5
    eye = rpoly([(.40, .530), (.60, .500), (.775, .545), (.835, .655), (.77, .705), (.56, .655), (.42, .595)], .035); mouth = rpoly([(-1, .195), (.40, .195), (.45, .30), (.38, .40), (-1, .415)], .045); duct = rpoly([(.53, .215), (.735, .245), (.745, .37), (.60, .40), (.525, .34)], .035)
    s = cut(s, FRONT, [(eye, 'eye'), (mouth, 'm'), (duct, 'd'), (rpoly([(-1, .505), (.20, .505), (.17, .535), (-1, .535)], .008), 'gap')], where=ahead); s = push(s, 'eye', (0, 0, .020), 'gap'); s = push(s, 'm', (0, 0, .10), 'gap'); s = push(s, 'd', (0, 0, .06), 'gap')
    s = cut(s, FRONT, [(disc(.505, .572, .036, 20), 'head'), (disc(.635, .590, .046, 22), 'head'), (disc(.505, .572, .046, 20), 'gap'), (disc(.635, .590, .057, 22), 'gap'), (disc(.755, .628, .030, 16), 'amber')], where=lambda c, n, t: t == 'eye')
    s = cut(s, FRONT, [(sbox(-1, .262, .6, .270), 'steel'), (sbox(-1, .330, .6, .338), 'steel')], where=lambda c, n, t: t == 'm').retag({'eye': 'chrome', 'm': 'gap', 'd': 'gap'})
    # ── tail: three rounds a side, each a little smaller, in one dark pill that follows the corner
    L3 = [(.662, .745, .080), (.490, .748, .073), (.337, .751, .063)]; pill = rpoly([(.255, .682), (.60, .655), (.745, .660), (.95, .665), (.95, .83), (.745, .832), (.60, .832), (.255, .824)], .03); well = rpoly([(-1, .400), (.215, .400), (.240, .595), (-1, .595)], .03)
    back = lambda c, n, t: n[1] < .8 and c[2] > 1.7 and t.startswith('paint'); s = wrap(s, [(pill, 'p')], [(rpoly([(2.005, .66), (9, .66), (9, .832), (2.005, .832)], .012), 'p')], back)
    s = cut(s, FRONT, [(well, 'well')], where=BEHIND); s = cut(s, FRONT, [(rpoly([(-1, .628), (.20, .628), (.215, .845), (.66, .858), (.70, 1.1), (-1, 1.1)], .03), 'paint@5')], where=lambda c, n, t: c[2] > 1.8 and n[2] > .02 and t == 'paint'); s = wrap(s, [(sbox(-1, .6085, 1, .6160), 'gap')], [(sbox(1.64, .6085, 9, .6160), 'gap')], back); s = tray(s, ['p'], .014, 'gap'); s = push(s, 'well', (0, 0, -.03), 'paint').retag({'well': 'trim'})
    ringed = lambda x, y, r: [(disc(x, y, r * .42, 16), 'red'), (disc(x, y, r * .56, 20), 'reddark'), (disc(x, y, r * .94, 28), 'red')]
    s = cut(s, FRONT, [*ringed(*L3[0]), *ringed(*L3[1]), (disc(L3[2][0], L3[2][1], L3[2][2] * .46, 16), 'clear'), (disc(L3[2][0], L3[2][1], L3[2][2] * .60, 18), 'reddark'), (disc(*L3[2][:2], L3[2][2] * .94, 26), 'red')], where=lambda c, n, t: t == 'p'); s = cut(s, SIDE, [(rrect(2.035, .70, 2.10, .79, .01), 'amber')], where=lambda c, n, t: t == 'p' and n[2] < .6).retag({'p': 'gap'})
    s = cut(s, FRONT, [(rpoly([(-1, -1), (.62, -1), (.55, .30), (.30, .345), (-1, .345)], .03), 'trim')], where=lambda c, n, t: t.startswith('paint') and n[2] > .2 and c[2] > 1.75)
    parts = [s, *extra, floor(plan, .19, (AF, AR), .37)]
    parts.append(sweep(plan, [0, .4, .8, 1, 1.25, 1.5, 1.75, 2, plan.tz(-1.72)], [(-.08, .0), (.004, -.014), (.022, -.004), (.006, .024), (-.05, .05)], 'trim', y=.140))
    parts.append(sweep(plan, [plan.tz(z) for z in np.linspace(-.88, .86, 7)], [(-.09, -.01), (-.040, -.014), (-.030, .035), (-.08, .085)], 'paint@8', y=.145))
    # ── bonnet, hatch
    base = Outline(curve((-.70, .64), (-.3, .705), (.4, .715), (1.0, .665), (1.72, .50)), lambda x: -.74 + .27 * (x / .7) ** 2, lambda x: 1.74 - .17 * (x / .5) ** 2, .08, .15)
    top = sh.top([0, .12, .24, .36, .46, .55, .64, .72, .80, .88], [-2.18, -2.06, -1.92, -1.76, -1.6, -1.44, -1.285, -1.12, -.98, -.86, -.74, -.5, 0, .5, 1, 1.3, 1.5, 1.65, 1.8, 1.95, 2.1, 2.27], hole=base.polygon(.012).union(sbox(-1, -.70, .3, 1.55)))
    bon = rpoly([(-1, -2.02), (.36, -1.98), (.60, -1.74), (.69, -1.45), (.70, -.64), (.56, -.60), (-1, -.82)], .03); boot = rpoly([(-1, 1.76), (.46, 1.62), (.62, 1.50), (.70, 1.60), (.66, 2.6), (-1, 2.6)], .03)
    top = cut(top, TOP, [(rpoly([(.20, -1.34), (.44, -1.28), (.44, -1.20), (.20, -1.24)], .012), 'gap'), (bon, 'paint@3'), (boot, 'paint@5')], where=UP); parts.append(shut(top, (door, 'paint@1')))
    # ── cabin: a dome, and glass that runs nearly to the tail
    roof = Outline(curve((-.1, .455), (.25, .495), (.65, .460)), lambda x: -.03 + .13 * (x / .48) ** 2, lambda x: .64 - .08 * (x / .48) ** 2, .07, .12)
    Rf = lambda x, z: curve((-.08, 1.208), (.08, 1.246), (.30, 1.266), (.50, 1.254), (.70, 1.208))(z) - .052 * (abs(x) / .49) ** 2.4
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .016, Rf, lambda t: .030, lambda t: .050)
    wd = rpoly([(-.40, .945), (.00, 1.140), (.08, 1.172), (.42, 1.178), (.53, .965)], .03); wq = rpoly([(.615, .972), (.515, 1.170), (.66, 1.142), (.98, 1.030), (1.04, .990), (.98, .975)], .03)
    screen = rpoly([(-1, .925), (.585, .935), (.405, 1.172), (-1, 1.204)], .03); rear = rpoly([(-1, 1.000), (.490, .988), (.420, 1.158), (-1, 1.200)], .035)
    p, g = greenhouse(cab, [-.05, .08, .2, .34, .48, .58, .68], [wd, wq], screen, rear, xs=(0, .12, .24, .34, .42, .5)); parts += p
    # ── the gate
    yt = 1.345; path = [(0, yt), (.15, yt), (.30, yt - .002), (.43, yt - .010), (.53, yt - .034), (.60, yt - .078), (.645, yt - .140), (.668, yt - .215), (.682, yt - .31), (.690, yt - .40)]
    parts.append(gate(path, 2.02, .22, .040, -.10, 'paint@6')); parts.append(flat(rrect(-.12, -.007, .12, .007, .003), (0, yt + .004, 2.122), 'high'))
    X = surface_x(s); parts += [mirror((.770, .915, -.38), (.17, .105, .1), 'paint@7', arm=.035), handle(.44, .745, X(.44, .745), 'paint@7', .13),
              seat(.36, .38, y=.20, bucket=True, h=.64), rbox((0, .46, 1.0), (1.15, .12, .40), .04, 'seat'), rbox((0, .68, 1.2), (1.15, .38, .11), .05, 'seat', rot=[('x', -.35)]), rbox((0, .76, -.36), (1.3, .18, .36), .05, 'cabin'), rbox((0, .86, 1.44), (1.0, .02, .40), .008, 'cabin'), rbox((0, 1.158, .05), (.19, .05, .02), .015, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .500, 2.235), '湾岸 33', '30-05', kana='た'), plate((0, .458, -2.190), '湾岸 33', '30-05', n=(0, 0, -1), kana='た', w=.31, h=.155), driver(.36, .38, y=.18, wheel_y=.43), pipe(-.50, .235, 2.20, .075, .36, tilt=.05),
                wiper((-.36, .915, -.70), (.18, .985, -.57)), wiper((.20, .910, -.67), (.56, .985, -.40)))
    slow, fast = wheel(R, .228, .240, 'five', lip=.026, spokes='rim', face='rim')
    info = dict(axles=[AF, AR], track=[.775, .790], tyre=R, wide=[1, 1.10], size=[1.85, 1.27, 4.44], tail=[.662, .745, 2.20], head=[.57, .582, -2.00], exhaust=[[-.50, .255, 2.22]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))
