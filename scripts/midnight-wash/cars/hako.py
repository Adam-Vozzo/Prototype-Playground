"""Hako (box): a noodle shop's tiny delivery van, about 1979. Round eyes, a two-tone face, a roof rack, and a paper lantern on the back that never goes out."""
from kit import *
from body import *
from parts import *

AF, AR, R = -.93, .97, .272

def build():
    W = curve((-1.58, .615), (-1.3, .672), (-.9, .690), (0, .695), (1.2, .692), (1.66, .660))
    plan = Outline(W, lambda x: -1.585 + .075 * (x / .62) ** 2, lambda x: 1.665 - .035 * (x / .65) ** 2, .17, .10, .6)
    mid = lin((-1.6, .960), (1.7, .960)); H = lambda x, z: mid(z) + 0 * x
    side = curve((.18, .035), (.35, .008), (.55, 0), (.78, .0), (.80, .010), (.96, .016))
    fl = lambda z, y: .014 * max(bump(z, AF, .42), bump(z, AR, .42)) * smooth(.18, .4, y) * (1 - smooth(.5, .62, y))
    nose = curve((.18, .035), (.36, .0), (.60, .0), (.8, .02), (.96, .055)); tail = curve((.18, .03), (.4, .0), (.8, .0), (.96, .008))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: .205, lambda t: .004, fl)
    zs = [-1.36, -1.28, -1.2, -1.11, -1.02, -.93, -.84, -.75, -.66, -.58, -.3, 0, .3, .6, .70, .79, .88, .97, 1.06, 1.15, 1.24, 1.33, 1.5]
    s = sh.sides(plan.ts(5, 6, zs, 5, 4), [-1, 0, .1, .22, .36, .5, .64, .76, .79, .9, 1, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .268, .305, inn=.42); extra.append(e)
    seam = .795     # the pale half starts at the moulding
    doorF = rpoly([(-1.20, .30), (-.44, .30), (-.42, 2), (-1.12, 2), (-1.30, .9)], .02); doorS = rpoly([(-.36, .27), (.62, .27), (.62, 2), (-.36, 2)], .02)
    s = cut(s, SIDE, [(ring(z, .268, .30, .318), 'paint2@4') for z in (AF, AR)], where=OUT)
    s = cut(s, SIDE, [(doorF, 'paint@1'), (doorS, 'paint@2')], where=OUT)
    pale = lambda t: t.replace('paint', 'paint2') if t.startswith('paint') and not t.startswith('paint2') else t
    # the seam dips to a point between the lamps, the way 1970s vans wore it
    dip = lambda x: seam - .22 * (1 - smooth(.0, .46, x)); vee = Polygon([(-.01, dip(0)), *[(x, dip(x)) for x in np.linspace(0, .5, 12)], (2, seam), (2, 3), (-.01, 3)]); vl = Polygon([(-.01, dip(0) - .018), *[(x, dip(x) - .018) for x in np.linspace(0, .5, 12)], (2, seam - .018), (2, seam), *[(x, dip(x)) for x in np.linspace(.5, 0, 12)], (-.01, dip(0))])
    s = cut(s, SIDE, [(sbox(-9, seam, 9, 3), pale), (sbox(-9, seam - .018, 9, seam), 'chrome')], where=lambda c, n, t: n[2] > -.35 or c[2] > -1.30)
    s = cut(s, FRONT, [(vee, pale), (vl, 'chrome')], where=lambda c, n, t: n[2] <= -.35 and c[2] <= -1.30)
    # ── face
    lx, ly, lr = .455, .640, .088
    s = cut(s, FRONT, [(disc(lx, ly, lr, 28), 'eye'), (rrect(.355, .455, .555, .505, .02), 'amber'), (rrect(-1, .455, .30, .505, .012), 'slot')], where=AHEAD); s = push(s, 'slot', (0, 0, .03), 'gap').retag({'slot': 'gap', 'eye': 'chrome'})
    # ── back
    s = cut(s, FRONT, [(rpoly([(-1, .40), (.595, .40), (.60, 2), (-1, 2)], .02), lambda t: ('paint2@5' if 'paint2' in t else 'paint@5') if t.startswith('paint') else t)], where=lambda c, n, t: n[2] > .6)
    parts = [s, *extra, floor(plan, .21, (AF, AR), .31, inn=.42)]
    zf = plan.ZF(lx) + nose(ly)
    parts.append(sh.top([0, .35, .72], [-1.62, -.8, 0, .8, 1.7], 'paint2', hole=Outline(lambda z: W(z) - .034, lambda x: -1.505 + .08 * (x / .62) ** 2, lambda x: 1.640 - .035 * (x / .65) ** 2, .16, .10).polygon(.008)))     # the ledge the upper half stands on
    parts += [lathe([(-.02, lr * 1.0), (.018, lr * 1.0), (.024, lr * .93), (.012, lr * .86)], 26, 'chrome', 'z', smooth_=False).flip().scale((1, 1, -1)).move((lx, ly, zf - .004)), lathe([(-.045, 0), (-.036, .045), (-.012, .078)], 20, 'head', 'z').move((lx, ly, zf - .004))]
    # upright tail lamps, three stacked pills
    zt = plan.ZR(.60) + .004
    parts.append(flat(rrect(-.043, -.150, .043, .150, .04), (.612, .640, zt), 'chrome', (.18, 0, 1)))
    for y, h, t in ((.700, .150, 'red'), (.594, .050, 'amber'), (.532, .046, 'clear')): parts.append(flat(rrect(-.034, -h / 2, .034, h / 2, .024 if h < .1 else .033), (.6125, y, zt + .005), t, (.18, 0, 1)))
    blade = [(-.03, .0), (.035, .0), (.055, .02), (.055, .085), (.035, .105), (-.03, .105)]
    parts += [sweep(plan, [0, .4, .8, 1, 1.3, 1.6, 2, plan.tz(-1.30)], blade, 'bumper', y=.295), sweep(plan, [plan.tz(1.38), 3, 3.3, 3.6, 4, 4.5, 5], blade, 'bumper', y=.285)]
    # ── upper body: nearly as big as the lower, windscreen raked a little
    base = Outline(lambda z: W(z) - .034, lambda x: -1.505 + .08 * (x / .62) ** 2, lambda x: 1.640 - .035 * (x / .65) ** 2, .16, .10)
    roof = Outline(curve((-1.05, .555), (-.6, .590), (.8, .595), (1.6, .580)), lambda x: -1.12 + .10 * (x / .55) ** 2, lambda x: 1.585 - .03 * (x / .55) ** 2, .13, .09)
    Rf = lambda x, z: curve((-1.15, 1.745), (-.85, 1.80), (-.2, 1.828), (.8, 1.830), (1.6, 1.79))(z) - .045 * (abs(x) / .58) ** 2.4
    cab = Cabin(base, roof, lambda x, z: .952, Rf, lambda t: .012, lambda t: .07)
    w1 = rpoly([(-1.19, 1.055), (-.955, 1.555), (-.50, 1.575), (-.50, 1.055)], .03); w2 = rrect(-.29, 1.055, .55, 1.575, .035); w3 = rrect(.70, 1.055, 1.42, 1.575, .035)
    screen = rpoly([(-1, 1.02), (.545, 1.03), (.475, 1.60), (-1, 1.615)], .05); rear = rpoly([(-1, 1.10), (.50, 1.10), (.455, 1.56), (-1, 1.565)], .045)
    seams = [(rpoly([(-1.26, .9), (-1.01, 1.63), (-.98, 1.655), (-.42, 1.655), (-.42, .9)], .01), 'paint@1'), (sbox(-.36, .9, .62, 1.655), 'paint@2')]
    p, g = greenhouse(cab, [-.9, -.6, -.2, .3, .8, 1.3, 1.5], [w1, w2, w3], screen, rear, xs=(0, .15, .3, .42, .52, .6), extra=[(SIDE, seams, FLA), (FRONT, [(rpoly([(-1, .5), (.59, .5), (.53, 1.68), (-1, 1.68)], .02), 'paint@5')], lambda c, n, t: n[2] > .6)], vs=(0, .12, .3, .5, .7, .88, 1, 1.33, 1.66, 2)); 
    for q in p: q.tag = [pale(t) for t in q.tag]
    parts += p
    # shop lettering lives on the flank and the tailgate; curtain over the back window's lower half
    parts.append(rbox((0, 1.12, 1.56), (.98, .10, .02), .006, 'curtain'))
    # ── rack with crates, a ladder of slats
    rk = []
    for x in (.50,): rk += [tube([(x, 1.875, -.55), (x, 1.875, 1.35)], .013, 5, 'chrome')] + [tube([(x, 1.78, z), (x, 1.875, z)], .010, 4, 'chrome', False) for z in (-.5, .1, .7, 1.3)]
    rk += [tube([(0, 1.875, z), (.50, 1.875, z)], .010, 4, 'chrome', False) for z in (-.55, -.2, .15, .5, .85, 1.2)]
    parts += rk
    X = surface_x(s); parts += [handle(-.52, .735, X(-.52, .735), 'chrome', .11), handle(-.26, .735, X(-.26, .735), 'chrome', .11),
              total(tube([(.66, 1.00, -1.22), (.76, 1.16, -1.30)], .009, 4, 'chrome', False), rbox((.775, 1.20, -1.30), (.12, .17, .05), .022, 'trim'), flat(rrect(-.05, -.075, .05, .075, .02), (.775, 1.20, -1.273), 'chrome')),
              seat(.31, -.42, y=.46, h=.56), rbox((0, .80, .2), (1.2, .4, .10), .03, 'seat'), rbox((0, .90, -1.18), (1.15, .18, .26), .06, 'cabin'), rbox((0, .62, .9), (1.2, .5, 1.1), .03, 'cabin')]
    sym = total(*parts)
    def chochin(x, y, z, r=.085, h=.20, tag='lampR', char='麺'):
        """Paper lantern: ribbed, black caps, one character."""
        prof = [(-h / 2 - .012, r * .5), (-h / 2, r * .5), (-h / 2, r * .62)] + [(-h / 2 + h * i / 8, r * (.66 + .34 * math.sin(math.pi * i / 8)) + (.004 if i % 2 else 0)) for i in range(1, 8)] + [(h / 2, r * .62), (h / 2, r * .5), (h / 2 + .012, r * .5)]
        t = ['trim', 'trim'] + [tag] * 8 + ['trim', 'trim']; b = lathe(prof, 14, t, 'y').move((x, y, z))
        return total(b, flat(glyphs(char, .10, bold=.002), (x, y, z + r + .006), 'soot'), tube([(x, y + h / 2, z), (x, y + h / 2 + .06, z)], .004, 4, 'trim', False))
    zr = 1.665
    one = total(plate((-.0, .335, zr + .062), '湾岸 40', '80-80', kana='そ', yellow=True), plate((0, .348, -1.645), '湾岸 40', '80-80', n=(0, 0, -1), kana='そ', yellow=True), driver(.31, -.40, y=.44, wheel_y=.42, wheel_z=-.40, hair='bun'),
pipe(-.40, .20, 1.72, .024, .2), rbox((-.24, 1.00, .8), (.48, .36, .5), .02, 'wood'), rbox((.33, .93, .95), (.36, .28, .4), .02, 'crate'),
                wiper((-.30, 1.03, -1.50), (.10, 1.10, -1.475)), wiper((.10, 1.03, -1.505), (.46, 1.10, -1.44)), tube([(-.62, .97, -1.30), (-.70, 1.75, -1.18)], .004, 4, 'chrome', False))
    def swirl(x, y, r):
        """A slice of naruto: a frilled white round with a pink curl."""
        rim_ = Polygon([(x + r * (1 + .07 * math.cos(9 * a)) * math.cos(a), y + r * (1 + .07 * math.cos(9 * a)) * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 36, endpoint=False)]); c = LineString([(x + r * (.08 + .60 * t) * math.cos(9.5 * t - .6), y + r * (.08 + .60 * t) * math.sin(9.5 * t - .6)) for t in np.linspace(0, 1, 26)]).buffer(r * .085); return rim_, c
    def mark(x, y, r, at, n):
        a, c = swirl(x, y, r); return total(flat(a.difference(c), at, 'decal', n), flat(c, at, 'pink', n))
    # what's painted on it, said in one shape for when the writing is too small to read: a bowl with its steam, a fish
    steam = [LineString([(x + .035 * math.sin(t * 5.2), .06 + t * .30) for t in np.linspace(0, 1, 7)]).buffer(.026) for x in (-.13, .05)]
    ramen = unary_union([Polygon([(-.27, 0), (.27, 0), (.22, -.14), (.12, -.23), (-.12, -.23), (-.22, -.14)]), sbox(-.10, -.29, .10, -.22), *steam])
    bream = unary_union([affinity.scale(disc(-.04, 0, 1, 18), .24, .135, origin=(-.04, 0)), Polygon([(.12, 0), (.34, .16), (.28, 0), (.34, -.16)])]).difference(disc(-.17, .035, .026, 8))
    def shop(tail_, flank_, load, far, far_):
        """Whose van it is: lettering, a lantern, and what's on the roof."""
        return total(tube([(-.50, 1.76, zr - .05), (-.50, 1.76, zr + .07)], .008, 4, 'chrome', False), swap(flat(fit(glyphs(tail_, .175, bold=.007), .46), (-.255 if len(tail_) > 2 else -.10, .690, zr + .003), 'letter'), flat(affinity.scale(far, .62, .62, origin=(0, 0)), (-.255 if len(tail_) > 2 else -.10, far_, zr + .003), 'letter'), 10.5),
                     *[swap(flat(fit(glyphs(flank_, .235, bold=.004), .96), (d * (X(.98, .62) + .004), .655, .13), 'letter', (d, 0, 0)), flat(affinity.scale(far, .95, .95, origin=(0, 0)), (d * (X(.98, .62) + .004), .655, .13), 'letter', (d, 0, 0)), 12) for d in (-1, 1)], *load)
    def bowl(r=.35, h=.24):
        """The sign on the roof: a fibreglass bowl of noodles, tipped back so the car behind can see what's in it."""
        o = lathe([(-.045, .15), (0, .15), (.012, .17), (.06, .245), (.13, .305), (.20, r - .012), (h, r), (h + .006, r - .012), (h - .02, r - .03), (h - .035, 0)], 28, ['crate', 'crate', 'crate', 'crate', 'crate', 'decal', 'crate', 'crate', 'soup'], 'y'); y = h - .030; parts = [o]
        for i in range(12): a = i * math.pi / 6; k = lambda q: np.array([(r + .002) * math.cos(q), 0, (r + .002) * math.sin(q)]); parts.append(flat(sbox(-.045, -.012, .045, .012).difference(sbox(-.030, -.004, .030, .02)), k(a) + [0, h - .02, 0], 'crate', (math.cos(a), -.10, math.sin(a))))
        for i in range(7): z = -.17 + i * .045; w_ = math.sqrt(max(0, (r - .06) ** 2 - z * z)) * .9; parts.append(tube([(-w_ + w_ * 2 * t, y + .012 + .010 * math.sin(t * 14 + i * 2), z + .014 * math.sin(t * 11 + i)) for t in np.linspace(0, 1, 9)], .013, 4, 'noodle', False))
        for x, z, t in ((-.17, .16, .2), (.02, .22, -.1)):      # two halves of egg
            parts += [lathe([(0, .078), (.030, .074), (.052, .045), (.058, 0)], 14, 'decal', 'y').scale((1.2, 1, .95)).flip().scale((1, -1, 1)).move((x, y + .058, z)) if False else lathe([(0, .078), (.040, .074), (.048, .060), (.048, 0)], 16, 'decal', 'y').scale((1.2, 1, .95)).move((x, y, z)), lathe([(.046, .040), (.058, .030), (.062, 0)], 12, 'kin', 'y').move((x, y, z))]
        for x, z, q in ((.19, .10, .3),):                                  # naruto, leaning on the rim
            a, c = swirl(0, 0, .095); parts.append(total(lathe([(-.016, .094), (.016, .094)], 18, 'decal', 'z'), flat(a.difference(c), (0, 0, .018), 'decal'), flat(c, (0, 0, .018), 'pink')).turn('x', -.75).move((x, y + .055, z)))
        parts += [rbox((-.10 + .11 * i, y + .10, -.25 + .012 * i), (.17, .30, .008), .003, 'nori', rot=[('x', -.18), ('z', -.12 + .2 * i)]) for i in range(2)]
        parts += [rbox((x, y + .028, z), (.030, .018, .030), .004, 'leaf', rot=[('y', x * 9)]) for x, z in ((-.02, .02), (.05, .08), (-.07, .07), (.10, -.02), (.0, .12), (-.11, -.02))]
        parts += [tube([(.02 + d, y + .05, -.05), (.34 + d * 1.6, y + .24, -.13)], [.007, .011], 5, 'crate') for d in (0, .045)]
        return total(*parts)
    def tai():
        """The sign on the roof: a sea bream, tail up, as on a feast day."""
        S = 11; xs = np.linspace(-.40, .27, S); hh = [.03, .12, .175, .20, .205, .19, .16, .12, .085, .055, .042]; body_ = total()
        up_ = lambda x: .10 * max(0, (x + .02) / .3) ** 2; at_ = lambda a, i: float(np.interp(i, range(S), a)); P = lambda u, i: (at_(xs, i), up_(at_(xs, i)) + at_(hh, i) * math.sin(u) * (1 if math.sin(u) > 0 else .86), .34 * at_(hh, i) * math.cos(u))
        q = grid(lambda i, u: P(u, i), list(range(S)), np.linspace(0, 2 * math.pi, 15), 'crate', vrange=(-9, 9)); m = q.P.mean(1); c = np.stack([m[:, 0], np.array([up_(x) for x in m[:, 0]]), m[:, 2] * 0], 1); q = q.flip() if np.einsum('ij,ij->i', m - c, q.N.mean(1)).sum() < 0 else q
        q.tag = ['pink' if p[:, 1].mean() < up_(p[:, 0].mean()) - .07 else t for p, t in zip(q.P, q.tag)]
        both = lambda sh, t, z=0.0: total(flat(sh, (0, 0, .006 + z), t), flat(affinity.scale(sh, -1, 1, origin=(0, 0)), (0, 0, -.006 - z), t, (0, 0, -1)))
        tail_f = Polygon([(.24, .11), (.30, .20), (.42, .36), (.45, .30), (.40, .17), (.50, .06), (.47, .00), (.33, .04), (.25, .05)]); fin = Polygon([(-.24, .15), (-.20, .26), (-.12, .235), (-.09, .285), (.0, .25), (.03, .28), (.10, .22), (.20, .16), (.16, .10), (-.05, .15)]); bel = Polygon([(-.06, -.15), (.02, -.25), (.09, -.21), (.10, -.10)])
        side_ = [flat(disc(-.265, .045, .036, 14), (0, 0, d * .062), 'decal', (0, 0, d)) if d > 0 else flat(disc(.265, .045, .036, 14), (0, 0, d * .062), 'decal', (0, 0, d)) for d in (-1, 1)] + [flat(disc(-.268, .045, .019, 10), (0, 0, .065), 'soot'), flat(disc(.268, .045, .019, 10), (0, 0, -.065), 'soot', (0, 0, -1))]
        gill = [flat(LineString([(-.155, .13), (-.115, .04), (-.15, -.07)]).buffer(.008), (0, 0, .072), 'soot')] + [flat(LineString([(x, y - .028), (x + .022, y), (x, y + .028)]).buffer(.0055), (0, 0, .076), 'kin') for x, y in ((-.05, .06), (.03, .06), (-.01, .0), (.07, .01), (.11, .07), (-.06, -.05), (.03, -.06))]
        return total(q, both(tail_f, 'crate'), both(fin, 'crate'), both(bel, 'crate'), *side_, *gill, tube([(-.10, -.16, 0), (-.10, -.34, 0)], .014, 5, 'chrome', False), tube([(.12, -.10, 0), (.12, -.34, 0)], .014, 5, 'chrome', False)).scale(1.12)
    cradle = [rbox((d * .20, 1.90, .60), (.05, .05, .56), .008, 'wood') for d in (-1, 1)]
    # on the tailgate, where other vans hang a spare wheel: on the roof it would hide the road ahead
    soba = shop('はこ屋', '中華そば', [bowl().scale((.66, .5, .66)).turn('x', math.pi / 2 - .22).move((.315, .675, zr - .02)), rbox((-.02, 1.915, .15), (.74, .07, .60), .012, 'wood'), rbox((.0, 1.915, .85), (.62, .07, .42), .012, 'crate'), *[mark(0, 0, .105, (d * (X(1.33, .90) + .012), .880, 1.33), (d, .12, 0)) for d in (-1, 1)]], ramen, .690)
    fish = shop('磯部', '鮮魚直送', [tai().turn('y', -.10).move((.0, 2.14, .86)), *[rbox((-.02, 1.955, z), (.86, .13, .40), .02, 'decal') for z in (-.15, .28)], *[rbox((-.02, 2.030, z), (.88, .03, .42), .01, 'pic1') for z in (-.15, .28)], flat(disc(.30, .69, .085, 22), (0, 0, zr + .003), 'crate')], bream, .690)
    # the night nurse's: no shop, just the moon she works under
    moon = lambda x, y, r: disc(x, y, r, 30).difference(disc(x + r * .42, y + r * .22, r * .84, 26)); st = lambda x, y, r: Polygon([(x + r * (1 if i % 2 == 0 else .42) * math.sin(math.pi * i / 5), y + r * (1 if i % 2 == 0 else .42) * math.cos(math.pi * i / 5)) for i in range(10)])
    night = unary_union([moon(0, 0, .15), st(.17, .09, .038), st(.27, -.02, .026), st(.13, -.10, .022)])
    moon_ = total(flat(night, (-.12, .690, zr + .003), 'letter'), *[flat(affinity.scale(night, 1.25, 1.25, origin=(0, 0)), (d * (X(.98, .62) + .004), .600, .10), 'letter', (d, 0, 0)) for d in (-1, 1)], tube([(-.50, 1.76, zr - .05), (-.50, 1.76, zr + .07)], .008, 4, 'chrome', False), rbox((0, 1.955, .40), (.52, .11, 1.5), .04, 'decal'), *[rbox((0, 1.955, z), (.535, .125, .06), .02, 'crate') for z in (-.1, .4, .9)])
    lamps = {k: chochin(-.50, 1.60, zr + .07, tag=t, char=c) for k, t, c in (('soba', 'lampR', '麺'), ('fish', 'lampB', '魚'), ('moon', 'lampW', '夜'))}
    slow, fast = wheel(R, .162, .145, 'steel', lip=.012, spokes='paint2w', face='chrome')
    info = dict(axles=[AF, AR], track=[.605, .605], tyre=R, wide=[1, 1], size=[1.40, 1.83, 3.28], tail=[.612, .70, 1.67], head=[lx, ly, zf - .05], exhaust=[[-.40, .20, 1.74]], lantern=[-.50, 1.76, zr + .07])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), soba=(soba, False), fish=(fish, False), moon=(moon_, False), **{k + '.lamp': (v, False) for k, v in lamps.items()}, glass=(g, True), wheel=(slow, False), fast=(fast, False)))
