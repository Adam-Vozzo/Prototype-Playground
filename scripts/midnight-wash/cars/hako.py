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
              seat(.31, -.42, y=.52, h=.56), rbox((0, .80, .2), (1.2, .4, .10), .03, 'seat'), rbox((0, .90, -1.18), (1.15, .18, .26), .06, 'cabin'), rbox((0, .62, .9), (1.2, .5, 1.1), .03, 'cabin')]
    sym = total(*parts)
    def chochin(x, y, z, r=.085, h=.20, tag='lampR', char='麺'):
        """Paper lantern: ribbed, black caps, one character."""
        prof = [(-h / 2 - .012, r * .5), (-h / 2, r * .5), (-h / 2, r * .62)] + [(-h / 2 + h * i / 8, r * (.66 + .34 * math.sin(math.pi * i / 8)) + (.004 if i % 2 else 0)) for i in range(1, 8)] + [(h / 2, r * .62), (h / 2, r * .5), (h / 2 + .012, r * .5)]
        t = ['trim', 'trim'] + [tag] * 8 + ['trim', 'trim']; b = lathe(prof, 14, t, 'y').move((x, y, z))
        return total(b, flat(glyphs(char, .10, bold=.002), (x, y, z + r + .006), 'soot'), tube([(x, y + h / 2, z), (x, y + h / 2 + .06, z)], .004, 4, 'trim', False))
    zr = 1.665
    one = total(plate((-.0, .335, zr + .062), '湾岸 40', '80-80', kana='そ', yellow=True), plate((0, .348, -1.645), '湾岸 40', '80-80', n=(0, 0, -1), kana='そ', yellow=True), driver(.31, -.40, y=.52, wheel_y=.36, wheel_z=-.40, hair='bun'),
pipe(-.40, .20, 1.72, .024, .2), rbox((-.2, 1.045, .8), (.5, .36, .5), .02, 'wood'), rbox((.33, 1.01, .95), (.36, .28, .4), .02, 'crate'),
                wiper((-.30, 1.03, -1.50), (.10, 1.10, -1.475)), wiper((.10, 1.03, -1.505), (.46, 1.10, -1.44)), tube([(-.62, .97, -1.30), (-.70, 1.75, -1.18)], .004, 4, 'chrome', False))
    def shop(tail_, flank_, char, glow, load):
        """Whose van it is: lettering, a lantern, and what's on the roof."""
        return total(chochin(-.50, 1.58, zr + .06, tag=glow, char=char), tube([(-.50, 1.74, zr - .05), (-.50, 1.74, zr + .07)], .007, 4, 'chrome', False), flat(glyphs(tail_, .165, bold=.008), (0, .685, zr + .003), 'letter'),
                     *[flat(fit(glyphs(flank_, .215, bold=.011), .90), (d * (X(.98, .62) + .004), .655, .13), 'letter', (d, 0, 0)) for d in (-1, 1)], *load)
    soba = shop('はこ屋', '中華そば', '麺', 'lampR', [rbox((-.18, 1.985, .40), (.46, .20, .62), .012, 'wood'), rbox((-.18, 2.09, .40), (.42, .02, .58), .006, 'soot'), rbox((.24, 1.965, .15), (.32, .16, .44), .012, 'crate'), rbox((.22, 1.955, .70), (.34, .14, .40), .012, 'wood')])
    fish = shop('磯部', '鮮魚直送', '魚', 'lampB', [rbox((-.02, 1.975, z), (.86, .17, .40), .02, 'decal') for z in (-.15, .28, .71)] + [rbox((-.02, 2.065, z), (.88, .03, .42), .01, 'pic1') for z in (-.15, .28, .71)])
    slow, fast = wheel(R, .162, .145, 'steel', lip=.012, spokes='paint2w', face='chrome')
    info = dict(axles=[AF, AR], track=[.605, .605], tyre=R, wide=[1, 1], size=[1.40, 1.83, 3.28], tail=[.612, .70, 1.67], head=[lx, ly, zf - .05], exhaust=[[-.40, .20, 1.74]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), soba=(soba, False), fish=(fish, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))
