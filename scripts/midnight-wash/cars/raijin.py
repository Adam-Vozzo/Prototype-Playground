"""Raijin (thunder god): a square-shouldered turbo coupé from about 1994. Boxed arches, four round lamps that burn like jet pipes, a wing that means it."""
from kit import *
from body import *
from parts import *

AF, AR, R = -1.31, 1.31, .325

def build():
    W = curve((-2.1, .755), (-1.8, .822), (-1.31, .846), (-.4, .842), (.4, .846), (1.31, .856), (2.0, .838), (2.38, .795))
    plan = Outline(W, lambda x: -2.12 + .075 * (x / .8) ** 2, lambda x: 2.40 - .055 * (x / .8) ** 2, .13, .11, .62)
    mid = curve((-2.13, .712), (-1.9, .768), (-1.31, .842), (-.74, .906), (-.3, .932), (.8, .955), (1.5, .978), (1.75, .985), (2.4, .972))
    def H(x, z):
        x = abs(x); return mid(z) - .028 * (x / .84) ** 3 + .020 * smooth(.40, .30, x) * smooth(-2.0, -1.6, z) * (1 - smooth(-.95, -.8, z)) + .016 * bump(z, AF, .6) * smooth(.5, .7, x)
    side = curve((.15, .055), (.3, .022), (.46, .006), (.60, .0), (.70, .004), (.725, .012), (.95, .040))
    box_ = lambda z, c, w: smooth(c - w, c - w + .22, z) * (1 - smooth(c + w - .22, c + w, z))
    fl = lambda z, y: .036 * max(box_(z, AF, .55), 1.1 * box_(z, AR, .58)) * smooth(.12, .30, y) * (1 - smooth(.685, .735, y))
    nose = curve((.13, .03), (.22, .0), (.45, .0), (.56, .035), (.575, .055), (.72, .075)); tail = curve((.18, .09), (.30, .02), (.42, .0), (.545, .0), (.575, .035), (.60, .045), (.8, .045), (.96, .07))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .15), (3.4, .225))(t), lambda t: curve((0, .03), (2, .03), (3, .03), (3.6, .022), (5, .02))(t), fl)
    zs = [-1.93, -1.87, -1.80, -1.72, -1.64, -1.55, -1.47, -1.39, -1.31, -1.23, -1.15, -1.07, -.98, -.9, -.82, -.76, -.5, -.1, .3, .68, .73, .79, .86, .95, 1.05, 1.14, 1.23, 1.31, 1.39, 1.48, 1.57, 1.68, 1.76, 1.82, 1.89, 2.05]
    s = sh.sides(plan.ts(5, 5, zs, 5, 5), [-1, -.1, 0, .1, .22, .36, .5, .6, .68, .72, .76, .87, 1, 1.4, 1.7, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .315, .362); extra.append(e)
    lips = [ring(z, .315, .30, .378) for z in (AF, AR)]; s = cut(s, SIDE, [(l, 'paint@4') for l in lips], where=OUT)
    door = rpoly([(-.66, .22), (.56, .22), (.66, .36), (.66, 1.3), (-.56, 1.3), (-.67, .85)], .04); s = cut(s, SIDE, [(door, 'paint@1')], where=OUT)
    s = cut(s, SIDE, [(rrect(1.56, .76, 1.68, .88, .02), 'paint@6')], where=OUT); s = cut(s, SIDE, [(sbox(-5, -1, 5, .20), lambda t: 'trim' if t.startswith('paint') else t)])
    s = cut(s, SIDE, [(rrect(-1.99, .63, -1.90, .70, .008), 'amber')], where=OUT)
    # ── nose
    X0 = .775; eye = rpoly([(.435, .602), (.79, .610), (.79, .700), (.43, .700)], .012); slot = rpoly([(-1, .612), (.405, .612), (.40, .695), (-1, .698)], .012); mouth = rpoly([(-1, .215), (.47, .215), (.50, .46), (-1, .46)], .03); duct = rpoly([(.56, .25), (.73, .25), (.73, .33), (.56, .33)], .02)
    s = cut(s, FRONT, [(eye, 'eye'), (slot, 'slot'), (mouth, 'm'), (duct, 'd'), (rrect(.56, .375, .73, .425, .01), 'amber'), (line([(-1, .563), (1, .563)], .008), 'gap')], where=lambda c, n, t: n[2] < -.15 and c[2] < -1.8)
    s = push(s, 'eye', (0, 0, .03), 'gap'); s = push(s, 'slot', (0, 0, .045), 'gap'); s = push(s, 'm', (0, 0, .10), 'gap'); s = push(s, 'd', (0, 0, .06), 'gap')
    s = cut(s, FRONT, [(disc(.685, .653, .034, 20), 'head'), (disc(.545, .653, .034, 20), 'head'), (disc(.685, .653, .042, 20), 'chrome'), (disc(.545, .653, .042, 20), 'chrome')], where=lambda c, n, t: t == 'eye')
    s = cut(s, FRONT, [(sbox(-1, .650, .33, .657), 'soft')], where=lambda c, n, t: t == 'slot'); s = cut(s, FRONT, [(sbox(-1, .30 + i * .03, .42, .310 + i * .03), 'steel') for i in range(5)], where=lambda c, n, t: t == 'm').retag({'eye': 'soft', 'slot': 'gap', 'm': 'gap', 'd': 'gap'})
    # ── tail: four rings of fire
    big, small = (.640, .765, .092), (.418, .757, .078); rec = [disc(*big, 32), disc(*small, 30)]
    s = cut(s, FRONT, [(rec[0], 'r0'), (rec[1], 'r1'), (line([(-1, .588), (1, .588)], .008), 'gap'), (rrect(.60, .465, .74, .50, .008), 'amber'), (rrect(.44, .465, .585, .50, .008), 'clear')], where=BEHIND)
    s = push(s, ('r0', 'r1'), (0, 0, -.030), 'gap')
    def lens(x, y, r): return [(disc(x, y, r * .30, 14), 'red'), (disc(x, y, r * .48, 20), 'reddark'), (disc(x, y, r * .88, 30), 'red')]
    s = cut(s, FRONT, lens(*big) + lens(*small), where=lambda c, n, t: t in ('r0', 'r1')).retag({'r0': 'gap', 'r1': 'gap'})
    s = cut(s, FRONT, [(rpoly([(-1, -1), (.60, -1), (.56, .30), (-1, .30)], .01), 'trim')], where=lambda c, n, t: t.startswith('paint') and n[2] > .2 and c[2] > 1.9)
    parts = [s, *extra, floor(plan, .19, (AF, AR), .37)]
    parts.append(sweep(plan, [0, .5, 1, 1.25, 1.5, 1.75, 2, plan.tz(-1.72)], [(-.08, .0), (.012, -.012), (.030, .0), (.012, .026), (-.05, .05)], 'trim', y=.135))
    parts.append(sweep(plan, [plan.tz(z) for z in np.linspace(-.93, .93, 6)], [(-.05, -.02), (.006, -.02), (.014, .03), (-.03, .085)], 'paint@8', y=.145))
    # ── bonnet, boot
    base = Outline(curve((-.72, .665), (-.3, .712), (.6, .725), (1.1, .700), (1.62, .625)), lambda x: -.74 + .15 * (x / .68) ** 2, lambda x: 1.63 - .06 * (x / .6) ** 2, .05, .07)
    top = sh.top([0, .15, .29, .34, .42, .55, .68, .76, .84], [-2.13, -2.05, -1.9, -1.7, -1.5, -1.31, -1.1, -.95, -.86, -.78, -.6, -.2, .5, 1.1, 1.5, 1.62, 1.75, 2, 2.2, 2.4], hole=base.polygon(.012).union(sbox(-1, -.72, .3, 1.5)))
    bon = rpoly([(-1, -2.05), (.72, -2.02), (.745, -.70), (.60, -.735), (-1, -.80)], .015); boot = rpoly([(-1, 1.68), (.66, 1.65), (.70, 1.75), (.725, 2.6), (-1, 2.6)], .015)
    ven = [rpoly([(.42, -1.52 + i * .11), (.60, -1.49 + i * .11), (.60, -1.445 + i * .11), (.42, -1.475 + i * .11)], .006) for i in range(3)]
    top = cut(top, TOP, [(v, 'gap') for v in ven] + [(bon, 'paint@3'), (boot, 'paint@5')], where=UP); top = shut(top, (door, 'paint@1')); parts.append(top)
    # ── cabin
    roof = Outline(curve((0, .515), (.4, .54), (.85, .525)), lambda x: -.02 + .08 * (x / .5) ** 2, lambda x: .86 - .04 * (x / .5) ** 2, .05, .06)
    Rf = lambda x, z: curve((-.05, 1.292), (.15, 1.322), (.4, 1.334), (.7, 1.322), (.9, 1.294))(z) - .034 * (abs(x) / .53) ** 2.2
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .012, Rf, lambda t: .016 if 2 < t < 3 else .024, lambda t: .034)
    wd = rpoly([(-.50, .962), (-.03, 1.232), (.04, 1.256), (.60, 1.262), (.66, .972)], .015); wq = rpoly([(.745, .978), (.68, 1.260), (.86, 1.240), (1.20, 1.050), (1.24, .985)], .025)
    screen = rpoly([(-1, .950), (.61, .945), (.462, 1.262), (-1, 1.282)], .02); rear = rpoly([(-1, 1.035), (.545, 1.028), (.455, 1.262), (-1, 1.278)], .03)
    p, g = greenhouse(cab, [-.05, .1, .25, .45, .65, .8, .9], [wd, wq], screen, rear); parts += p
    # ── the wing
    foil = [(-.17, .0), (-.10, .030), (.0, .038), (.055, .030), (.055, .018), (-.02, .004), (-.17, -.004)]
    zW = 2.27; bl = Outline(lambda z: .76, lambda x: zW - 9, lambda x: zW + .02 * (x / .7) ** 2, .02, .02)
    parts.append(sweep(bl, [4.02, 4.25, 4.5, 4.75, 5], foil, 'paint@6', y=1.185)); parts.append(rbox((.752, 1.20, zW - .06), (.016, .12, .27), .005, 'paint@7'))
    parts.append(Soup(*(lambda b: (b.P + np.where(b.P[..., 1:2] < 1.06, [0, 0, -.06], [0, 0, 0]), b.N, b.tag))(rbox((.50, 1.075, zW - .045), (.030, .245, .15), .008, 'paint@7'))))
    parts.append(flat(rrect(-.12, -.007, .12, .007, .003), (0, 1.209, zW + .057), 'high'))
    X = surface_x(s); parts += [mirror((.765, .955, -.46), (.17, .11, .1), 'paint@7', arm=.03), handle(.52, .80, X(.52, .80), 'paint@6', .14),
              seat(.37, .36, y=.24, bucket=True, h=.64), rbox((0, .5, 1.05), (1.2, .12, .42), .04, 'seat'), rbox((0, .72, 1.27), (1.2, .42, .12), .05, 'seat', rot=[('x', -.35)]), rbox((0, .78, -.42), (1.35, .2, .36), .05, 'cabin'), rbox((0, .86, 1.44), (1.2, .02, .36), .008, 'cabin'), rbox((0, 1.235, -.02), (.2, .055, .02), .015, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .475, 2.408), '湾岸 33', '32-94', kana='ら'), plate((0, .515, -2.128), '湾岸 33', '32-94', n=(0, 0, -1), kana='ら', w=.30, h=.14), driver(.37, .36, y=.23, wheel_y=.44), pipe(-.50, .225, 2.44, .066, .34, tilt=.06),
                wiper((-.34, .945, -.72), (.22, .985, -.59)), wiper((.24, .94, -.70), (.62, .995, -.50)))
    slow, fast = wheel(R, .226, .235, 'six', lip=.02, spokes='gold', face='gold')
    info = dict(axles=[AF, AR], track=[.755, .762], tyre=R, wide=[1, 1.08], size=[1.79, 1.34, 4.52], tail=[.56, .765, 2.36], head=[.615, .653, -2.02], exhaust=[[-.50, .245, 2.46]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))
