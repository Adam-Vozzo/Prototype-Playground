"""
The patrol car: a long, low pursuit saloon from the end of the eighties, and proud of it. White over gloss black with a bright line between, a winged
lamp bar standing clear of the roof, red lamps in the grille and behind the back window, a crescent moon for a crest, and two of them inside in caps.
Built like the rest of the traffic (traffic.py): one mesh with its wheels, people painted on the glass, and a plain version for far off.
Everything tagged `beacon` or `high` is lit by the siren: the shader (part 10, MANY) turns a beam inside each half of the bar about BEAM, and winks the others in turn.
Rebuild only this car:  python3 scripts/midnight-wash/cars/build.py police
"""
from kit import *
from body import *
from traffic import cabin, paint_on, oval, spout, FLA, FRO, BAC
from parts import plate as plate_, fit, handle, wiper

NUM = '88'
BEAM = (.39, .31)     # x, z of the turning lamp in the right half of the bar. The same numbers are in cars/traffic.ts and paint/materials.ts

def cap(x, y, front):
    """A peaked cap: a wide crown, a pale band, and from in front its badge and the shine on the peak."""
    crown = Polygon([(x - .088, y + .128), (x + .088, y + .128), (x + .122, y + .172), (x + .106, y + .208), (x + .045, y + .226), (x - .045, y + .226), (x - .106, y + .208), (x - .122, y + .172)])
    band = [(rpoly([(x - .088, y + .122), (x + .088, y + .122), (x + .090, y + .146), (x - .090, y + .146)], .004), 'lace')]
    return ([(oval(x, y + .168, .020, .022, 6), 'kin'), (Polygon([(x - .082, y + .128), (x + .082, y + .128), (x + .058, y + .100), (x - .058, y + .100)]), 'soot')] if front else []) + band + [(crown, 'hat')]
def officer(x, y, drives):
    """From in front. y = chin. Pale shirt, dark tie, looking straight at you."""
    wheel_ = [(oval(x + d * .13, y - .075, .034, .030, 8), 'hand') for d in (-1, 1)] + [(disc(x, y - .20, .175, 12).difference(disc(x, y - .20, .148, 12)), 'cabin')] if drives else []
    brow = [(sbox(x + d * .034 - .019, y + .070, x + d * .034 + .019, y + .080), 'hair') for d in (-1, 1)]
    return [*wheel_, *cap(x, y, True), *brow, (oval(x, y + .075, .073, .092), 'skin'), (Polygon([(x - .018, y - .03), (x + .018, y - .03), (x + .024, y - .3), (x - .024, y - .3)]), 'hat'), (rpoly([(x - .21, y - .4), (x + .21, y - .4), (x + .19, y - .08), (x + .06, y - .01), (x - .06, y - .01), (x - .19, y - .08)], .03), 'shirt')]
def nape(x, y):
    """From behind: the seat hides the rest."""
    seat_ = rpoly([(x - .15, y - .4), (x + .15, y - .4), (x + .15, y - .10), (x + .10, y + .015), (x - .10, y + .015), (x - .15, y - .10)], .02)
    return [(seat_, 'seat2'), *cap(x, y, False), (oval(x, y + .085, .076, .095), 'hair'), (rpoly([(x - .22, y - .4), (x + .22, y - .4), (x + .20, y - .07), (x + .08, y), (x - .08, y), (x - .20, y - .07)], .03), 'shirt')]

def word(text, size, w, bold=.003, tol=.022):
    """Painted lettering, a little crisper than the rest of the traffic's: this is the writing you see most of."""
    k = LEVEL[0]; LEVEL[0] = 0; g = glyphs(text, size, bold=bold); LEVEL[0] = k; return fit(g, w).simplify(size * tol)
def eights(h):
    """The car's number, as a stencil cuts it."""
    w = h * .60; one_ = rrect(-w / 2, -h / 2, w / 2, h / 2, w * .30).difference(rrect(-w * .20, h * .09, w * .20, h * .34, w * .12)).difference(rrect(-w * .20, -h * .34, w * .20, -h * .07, w * .12)); return unary_union([affinity.translate(one_, d * w * .58, 0) for d in (-1, 1)])

def crest(r):
    """Nobody's real badge: a crescent moon over two waves, in a ring."""
    ring_ = disc(0, 0, r, 20).difference(disc(0, 0, r * .84, 20)); moon = disc(.0, r * .16, r * .50, 16).difference(disc(r * .24, r * .30, r * .44, 14)).buffer(0)
    wave = lambda y: Polygon([(-.62 * r, y), (-.30 * r, y + .13 * r), (0, y), (.30 * r, y + .13 * r), (.62 * r, y), (.58 * r, y - .11 * r), (.30 * r, y + .0 * r), (0, y - .13 * r), (-.30 * r, y), (-.58 * r, y - .11 * r)])
    return unary_union([ring_, moon, wave(-.44 * r)])

def loft(xs, sec, tag, closed=True):
    """Right-hand arm of the lamp bar: a section [(z, y)] at every x, flat-shaded across it and smooth along it."""
    rings = [[np.array([x, y, z]) for z, y in sec(x)] for x in xs]; P, N = [], []
    for a, b in zip(rings[:-1], rings[1:]):
        for i in range(len(a) - 1):
            n = np.cross(b[i] - a[i], a[i + 1] - a[i]); n = n / max(1e-9, np.linalg.norm(n)); mid = (a[i] + a[i + 1]) / 2 - sum(a) / len(a); n = n if n @ mid > 0 else -n
            P += [[a[i], b[i], b[i + 1]], [a[i], b[i + 1], a[i + 1]]]; N += [[n] * 3] * 2
    s = Soup(P, N, tag); return s + poly3(rings[-1], tag, (1, 0, 0)) if closed else s

def bar(top, far):
    """The winged bar: two red arms swept back from a speaker in the middle, on a tray that stands clear of the roof on two feet. `top` = height of the roof there."""
    y0 = top + .070; zc = lambda x: .20 + .30 * (x / .66) ** 1.35; d = lin((.10, .128), (.45, .118), (.62, .088), (.665, .060)); h = lin((.10, .165), (.66, .130)) if far else lin((.10, .128), (.45, .120), (.62, .088), (.665, .050))
    dome = lambda x: [(zc(x) + a * d(x), y0 + b * h(x)) for a, b in (((-1, 0), (-.80, .74), (-.34, 1), (.42, 1), (.86, .70), (1, 0)) if not far else ((-1, 0), (-.6, 1), (.6, 1), (1, 0)))]
    tray_ = lambda x: [(zc(x) + a * (d(x) + .014), y0 + b) for a, b in ((-1, -.030), (-1, .004), (1, .004), (1, -.030), (-1, -.030))]
    xs = [.10, .66] if far else [.10, .24, .39, .52, .62, .665]; out = [loft(xs, dome, 'beacon'), loft(xs, tray_, 'soft')]
    if not far:
        out += [loft([x, x + .012], lambda q: [(zc(q) + a * (d(q) + .003), y0 + b * (h(q) + .004)) for a, b in ((-1, 0), (-.80, .74), (-.34, 1), (.42, 1), (.86, .70), (1, 0))], 'trim') for x in (.245,)]      # the joint in the lens
        out += [rbox((.40, top + .024, .33), (.05, .075, .15), .008, 'trim')]
    mid_ = [rbox((0, y0 + .050, .215), (.215, .150, .300), .018, 'trim'), rbox((0, y0 + .126, .215), (.17, .012, .22), .004, 'soft')]
    if not far: mid_ += [flat(sbox(-.085, -.040 + i * .026, .085, -.028 + i * .026), (0, y0 + .055, .215 + s * .1505), 'chrome', (0, 0, s)) for i in range(4) for s in (-1, 1)]
    return total(*out), total(*mid_)

def steelie(z, x, R, w):
    """A wide pressed-steel wheel with a small cap, turning: bright lip, the ring its holes blur into, the dish, the cap."""
    h = w / 2; r = R * .63
    if LEVEL[0] == 2: return lathe([(-h * .4, R), (h, R), (h, r), (h * .74, R * .48), (h * .74, 0)], 18, ['tyre', 'tyreside', 'rim', 'rimdark'], smooth_=False).move((x, R, z))
    face = lathe([(-h * .8, R), (h * .80, R), (h, R * .90), (h, r + .012), (h * .90, r), (h * .70, r * .93), (h * .58, r * .84), (h * .62, r * .58), (h * .80, r * .40), (h * .80, 0)], 20, ['tyre', 'tyre', 'tyreside', 'tyreside', 'rim', 'rim', 'rimdark', 'rim', 'rim'], smooth_=False)
    return total(face, lathe([(h * .80, r * .31), (h * .98, r * .27), (h * 1.04, r * .14), (h * 1.05, 0)], 9, ['chrome', 'chrome', 'chrome'], smooth_=False)).move((x, R, z))

def car():
    far = LEVEL[0] == 2; L, w, h, wb, Rw = 4.80, 1.76, 1.375, 2.74, .318; zf, zr = -L / 2 + .06, L / 2 + .06; hw = w / 2 - .005; AF, AR = -wb / 2 + .01, wb / 2 - .01
    # ── the body: long flat bonnet, a crease at the break, hips
    W = curve((zf, hw - .075), (zf + .45, hw - .018), (AF, hw), (AR, hw), (zr - .45, hw - .014), (zr, hw - .06)); plan = Outline(W, lambda x: zf + .075 * (x / .8) ** 2, lambda x: zr - .055 * (x / .8) ** 2, .09, .09, .62)
    mid = curve((zf, .715), (zf + .30, .760), (AF, .815), (-.80, .868), (-.3, .895), (.9, .925), (1.6, .945), (zr, .930)); H = lambda x, z: mid(z) - .022 * (abs(x) / hw) ** 3 + (.012 * smooth(.40, .30, abs(x)) * smooth(zf + .1, zf + .5, z) * (1 - smooth(-1.05, -.88, z)))
    box_ = lambda z, c, q: smooth(c - q, c - q + .14, z) * (1 - smooth(c + q - .14, c + q, z)); fl = lambda z, y: .020 * max(box_(z, AF, .52), box_(z, AR, .54)) * smooth(.15, .35, y) * (1 - smooth(.58, .665, y))
    BREAK = lin((zf, .655), (AF, .668), (AR, .700), (zr, .706)); edge = [(z, BREAK(z)) for z in (zf - 1, AF, 0, AR, zr + 1)]
    side = curve((.16, .060), (.36, .014), (.58, .0), (.672, .0), (.690, .013), (.93, .040)); nose = curve((.15, .06), (.35, .0), (.52, .0), (.56, .022), (.72, .050)); tail = curve((.17, .07), (.35, .0), (.55, .0), (.58, .012), (.95, .045))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: .185, lambda t: .026, None if far else fl)
    zs = [-1.75, AF, -.9, 0, .9, AR, 1.8] if far else [zf + .2, AF - .42, AF - .2, AF, AF + .2, AF + .42, -.5, 0, .45, AR - .42, AR - .2, AR, AR + .2, AR + .42, zr - .2]
    s = sh.sides(plan.ts(2, 2, zs, 2, 2) if far else plan.ts(3, 4, zs, 4, 3), [0, .4, .70, 1, 2] if far else [0, .2, .45, .66, .72, .80, 1, 1.5, 2]); parts = []
    for z in (AF, AR): s, e = arch(s, z, Rw - .008, Rw + .034, inn=W(0) - .33, segs=(20, 22, 7)[LEVEL[0]], lip=.018); parts.append(e)
    d1, d2 = rpoly([(-.66, .23), (.30, .23), (.30, 1.3), (-.56, 1.3), (-.66, .86)], .03), rpoly([(.32, .23), (AR - .44, .23), (AR - .23, .66), (AR - .21, 1.3), (.32, 1.3)], .03)
    low = Polygon([*edge, (zr + 1, -1), (zf - 1, -1)])
    line_ = Polygon([(z, y - .006) for z, y in edge] + [(z, y + .009) for z, y in edge[::-1]])
    s = cut(s, SIDE, [(low, 'paint2')], where=lambda c, n, t: t == 'paint')
    if not far:
        s = cut(s, SIDE, [(ring(z, Rw - .008, Rw + .02, Rw + .052), 'paint2@4') for z in (AF, AR)], where=lambda c, n, t: n[0] > .35 and t == 'paint2'); s = cut(s, SIDE, [(line_, 'chrome')], where=lambda c, n, t: n[0] > .3 or n[2] > .5 and abs(c[0]) > .8)
    s = cut(s, SIDE, [(d1, lambda t: t + '@1' if '@' not in t else t), (d2, lambda t: t + '@2' if '@' not in t else t)], where=lambda c, n, t: n[0] > .35 and t.startswith('paint'))
    s = cut(s, SIDE, [(sbox(-9, .405, 9, .440), 'trim'), (sbox(-9, -1, 9, .235), 'trim')], where=lambda c, n, t: t.startswith('paint') and n[0] > .3)
    if not far: s = cut(s, SIDE, [(rrect(zf - .05, .575, zf + .30, .645, .008), 'amber'), (rrect(zr - .27, .60, zr + .1, .70, .008), 'red')], where=lambda c, n, t: n[0] > .55)
    # ── the nose: four square lamps sunk in one dark slot, and the two red ones in the grille
    F = lambda c, n, t: n[2] < -.15 and c[2] < zf + .4; slot = rrect(-1, .556, .745, .690, .012); s = cut(s, FRONT, [(slot, 'slot')], where=F)
    if not far: s = push(s, 'slot', (0, 0, .030), 'gap')
    eyes = [rrect(.572, .574, .728, .674, .010), rrect(.398, .574, .554, .674, .010)]; spy = disc(.250, .624, .046, 12)
    s = cut(s, FRONT, [(e_, 'head') for e_ in eyes] + ([(spy, 'high')] if far else [(e_.buffer(.008), 'chrome') for e_ in eyes] + [(spy, 'high'), (spy.buffer(.010), 'chrome'), (oval(0, .624, .036, .040, 10), 'kin')] + [(sbox(-1, .580 + i * .026, .374, .589 + i * .026), 'chrome') for i in range(4)]), where=lambda c, n, t: t == 'slot').retag({'slot': 'gap'})
    s = cut(s, FRONT, [(rrect(-1, .235, .40, .330, .02), 'gap'), (rrect(.50, .250, .70, .325, .015), 'clear'), *([] if far else [(rrect(.475, .232, .725, .343, .02), 'gap')])], where=F)
    # ── the tail: one dark panel across it, lamps at its ends, what it is written in the middle
    B = lambda c, n, t: n[2] > .15 and c[2] > zr - .4; fr = rrect(-1, .612, .750, .800, .012); s = cut(s, FRONT, [(fr, 'fr')], where=B)
    if not far: s = push(s, 'fr', (0, 0, -.016), 'gap')
    cells = [(rrect(.545, .630, .735, .782, .008), 'red'), (rrect(.400, .710, .530, .782, .008), 'amber'), (rrect(.400, .630, .530, .697, .008), 'clear')]
    if not far: cells = [(sbox(.545, .700, .735, .709), 'gap')] + cells
    s = cut(s, FRONT, cells, where=lambda c, n, t: t == 'fr').retag({'fr': 'gap'}); s = cut(s, FRONT, [] if far else [(line([(-1, .842), (1, .842)], .008), 'gap')], where=lambda c, n, t: B(c, n, t) and t.startswith('paint'))
    parts += [s, rbox((0, .25, (zf + zr) / 2), (hw * 2 - .66, .10, L - .3), .001, 'under')]
    # ── bumpers, a chin, sills, a lip on the boot
    fr_ = [0, 1, 1.5, 2, plan.tz(AF - Rw - .05)] if far else [0, .5, 1, 1.25, 1.5, 1.75, 2, plan.tz(AF - Rw - .05)]; rr = [plan.tz(AR + Rw + .05), 3, 3.5, 4, 5] if far else [plan.tz(AR + Rw + .05), 3, 3.25, 3.5, 3.75, 4, 4.5, 5]
    blade = [(-.04, .0), (.040, .0), (.052, .130), (-.04, .145)] if far else [(-.04, -.070), (.036, .0), (.052, .022), (.052, .112), (.036, .134), (-.04, .146)]
    parts += [sweep(plan, fr_, blade, 'paint2', y=.370, smooth_=False), sweep(plan, rr, blade, 'paint2', y=.345, smooth_=False), sweep(plan, fr_, [(-.07, .0), (.004, -.010), (.014, .004), (-.014, .060)], 'trim', y=.160)]
    if not far:
        rub = [(.050, .046), (.064, .052), (.064, .084), (.050, .090)]; parts += [sweep(plan, fr_, rub, 'soft', y=.370), sweep(plan, rr, rub, 'soft', y=.345)]
        parts += [rbox((.34, .452, zf - .052), (.060, .205, .075), .016, 'trim'), rbox((hw - .15, .245, AR + Rw + .16), (.20, .20, .012), .003, 'trim'), sweep(plan, [plan.tz(z) for z in (AF + Rw + .05, 0, AR - Rw - .05)], [(-.03, -.03), (.002, -.03), (.014, .02), (-.01, .055)], 'paint2@9', y=.195)]      # guards on the bumper, flaps, sills
    parts.append(sweep(plan, [3.5, 4, 5] if far else [3.5, 3.75, 4, 4.5, 5], [(-.20, -.012), (-.09, .012), (-.012, .034), (-.006, .020), (-.036, -.030)], 'paint@7', y=lambda t: .912 + .020 * smooth(3.5, 4.2, t)))
    # ── cabin
    hb = hw - .115; zc, zb, r0, r1 = -.80, 1.66, -.08, 1.02; rw = hb - .135; up = h - 1.375
    base = Outline(curve((zc, hb - .05), (zc + .6, hb), (.95, hb - .005), (zb, hb - .09)), lambda x: zc + .13 * (x / .7) ** 2, lambda x: zb - .06 * (x / .6) ** 2, .05, .07)
    roof = Outline(curve((r0, rw - .02), (.4, rw), (r1, rw - .015)), lambda x: r0 + .07 * (x / .5) ** 2, lambda x: r1 - .04 * (x / .5) ** 2, .05, .07)
    R_ = curve((r0 - .05, 1.325 + up), (r0 + .2, 1.357 + up), (.45, 1.375 + up), (r1 - .15, 1.358 + up), (r1 + .05, 1.325 + up)); Rf = lambda x, z: R_(z) - .030 * (abs(x) / rw) ** 2.2
    t = 1.300 + up; b = mid(.2) + .030; A = lambda y: lerp(zc + .13, r0 + .07, (y - b) / (t - b)) + .085; C = lambda y: lerp(zb - .1, r1 - .04, (y - b) / (t - b)) - .15
    wins = [rpoly([(A(b), b), (A(t - .03), t - .025), (A(t) + .04, t), (.275, t), (.285, b)], .012), rpoly([(.345, b), (.335, t), (C(t) - .02, t - .004), (C(b + .05), b + .06), (C(b), b)], .02)]
    front = rpoly([(-1, b - .012), (hb - .085, b - .016), (rw - .060, t + .004), (-1, t + .020)], .02); rear = rpoly([(-1, b + .055), (hb - .155, b + .050), (rw - .070, t - .002), (-1, t + .014)], .03); y = t - .255
    head_ = lambda z: [(Polygon([(z - .145, y + .118), (z - .06, y + .128), (z + .095, y + .128), (z + .105, y + .205), (z - .02, y + .225), (z - .10, y + .180)]), 'hat'), (oval(z, y + .085, .080, .095), 'skin'), (rpoly([(z - .13, .8), (z + .17, .8), (z + .15, y - .06), (z + .03, y)], .03), 'shirt'), (rpoly([(z + .06, .8), (z + .28, .8), (z + .26, y + .02), (z + .14, y + .02)], .03), 'seat2')]
    lit = [(rrect(.30, b - .1, .52, b + .118, .012), 'high')]; shelf = lit + [(sbox(-1, .8, 1, b + .075), 'seat2')]      # two more red lamps on the shelf behind the back seat
    c, r = cabin(base, roof, lambda x, z: H(x, z) - .012, Rf, wins, front, rear, [r0 + .1, .3, .7, r1 - .06], xs=(0, .25, .45, .7), rs=.036, bulge=.018, vs=(0, 1, 2) if far else (0, .3, .7, 1, 1.5, 2), inside=head_(.10), shelf=shelf, dash=[(sbox(-1, .8, 1, b + .035), 'cabin')], frame='trim', seal=.013)
    top = sh.top([0, .5, hw], [zf, AF, -.7, .8, zr], hole=base.polygon(.012).union(sbox(-1, zc + .1, .3, zb - .15))) if far else sh.top([0, .30, .40, .6, hw], [zf, zf + .3, zf + .5, -1.3, -1.05, -.88, -.5, 0, .8, 1.5, 1.8, zr], hole=base.polygon(.012).union(sbox(-1, zc + .1, .3, zb - .15)))
    parts += [c, r, cut(top, TOP, [(rpoly([(-1, zf + .05), (hw - .085, zf + .09), (hw - .075, zc + .05), (-1, zc - .05)], .015), 'paint@3'), (rpoly([(-1, zb + .05), (hb - .08, zb + .02), (hw - .11, zb + .12), (hw - .10, 3), (-1, 3)], .015), 'paint@5')], where=UP)]
    parts += [rbox((hw + .010, b + .060, A(b) + .03), (.22, .100, .09), .022, 'paint2@8', taper=(.94, .9)), rbox((hw - .09, b + .020, A(b) + .04), (.17, .030, .05), .004, 'trim'), steelie(AF, hw - .088, Rw, .215), steelie(AR, hw - .084, Rw, .215)]
    if not far: parts += [flat(rrect(-.075, -.04, .075, .04, .01), (hw + .030, b + .060, A(b) + .0765), 'chrome'), handle(.17, .735, hw - .014, 'trim', .13), handle(AR - .55, .742, hw - .014, 'trim', .13)]
    arm_, mid_ = bar(Rf(0, .3), far); parts.append(arm_); sym = total(*parts); one = [mid_]
    # ── what there is only one of: plates, lettering, people, aerials
    one += [plate_((0, .535, zr + .006), '湾岸 88', '01-' + NUM, kana='も', holder=False, fine=False, w=.32, h=.142), flat(word('警察', .145, .46, .006, .06), (0, .706, zr - .004), 'decal') if far else flat(word('警察', .145, .46), (0, .706, zr - .004), 'decal')]
    z_ = .735; one.append(flat(eights(.36), (0, Rf(0, z_) + .012, z_), 'soot', (0, 1, .03), (0, 0, -1)))     # on the roof, to be read from above and behind
    one += [spout(-.47, .215, zr - .01, .032), spout(-.58, .215, zr - .01, .032)]
    marks = lambda d: total(*[flat(sbox(-.075, -.065, .075, .065), (d * (hw + .006), .548, -.17 + (i - 1.5) * .21), 'collar', (d, 0, 0)) for i in range(4)])     # the same four characters from where nobody could read them
    if not far:
        one += [*[paint_on(q, FRONT, nape(x, y), 1) for q, x in ((c, .33), (c.mirror(), -.33))], *[paint_on(q, FRONT, officer(x, y, x > 0), -1) for q, x in ((c, .33), (c.mirror(), -.33))]]
        for d in (-1, 1): one.append(swap(flat(eights(.105), (d * (hw - .020), .815, 1.86), 'soot', (d, .12, 0)), Soup(), 8))     # and on the white behind the back wheel
        for d in (-1, 1): one += [swap(flat(word('湾岸警察', .175, .84), (d * (hw + .006), .548, -.17), 'decal', (d, 0, 0)), marks(d), 18), flat(crest(.088), (d * (hw + .006), .548, -.795), 'kin', (d, 0, 0))]
        one += [wiper((-.36, b - .028, zc - .035), (.20, b + .025, zc + .105)), wiper((.20, b - .030, zc - .02), (.58, b + .020, zc + .185))]
        za = zb + .22; ya = H(0, za); one += [tube([(-.50, H(.5, za), za), (-.50, ya + .62, za + .16)], [.006, .003], 3, 'trim', False), rbox((-.50, ya - .01, za), (.04, .035, .05), .004, 'trim'), rbox((0, ya + .045, za + .05), (.014, .11, .014), .002, 'trim'), rbox((0, ya + .10, za + .05), (.24, .012, .014), .002, 'trim'), rbox((.36, Rf(.36, .9) + .03, .9), (.05, .06, .10), .01, 'trim')]      # a whip, the T-shaped one every patrol car carries on its boot, a fin on the roof
    else: one += [marks(-1), marks(1)]; one.append(rbox((0, H(0, zb + .25) + .06, zb + .25), (.22, .03, .03), .002, 'trim'))
    return dict(size=[w, h, L], tail=[.62, .77, zr], head=[.6, .64, zf]), total(*one), sym
