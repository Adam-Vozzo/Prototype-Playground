"""Bakuon (roar): a family saloon from 1980 that fell in with a gang. A shark's nose over a shovel of a chin, arches bolted on, a wing on stilts, and six bamboo-cut pipes rising behind it like antlers."""
from kit import *
from body import *
from parts import *
from box import *

AF, AR, R = -1.30, 1.27, .298
STANCE, TAIL, OWN = (0.74, 0.46), (0.545, 1.50), ('gt',)

def build():
    W = curve((-2.08, .770), (-1.7, .790), (-1.30, .798), (0, .802), (1.27, .800), (1.9, .790), (2.24, .770))
    plan = Outline(W, lambda x: -2.08 + .05 * (x / .76) ** 2, lambda x: 2.22 - .035 * (x / .76) ** 2, .06, .06, .7)
    mid = curve((-2.10, .775), (-1.8, .806), (-1.28, .836), (-.62, .866), (0, .876), (.9, .886), (1.5, .902), (2.24, .896))
    def H(x, z):
        x = abs(x); return mid(z) - .020 * (x / .78) ** 3 + .018 * smooth(.30, .22, x) * (1 - smooth(-.95, -.75, z))
    side = curve((.13, .060), (.30, .024), (.46, .008), (.60, .002), (.70, .0), (.715, .009), (.90, .034))
    nose = curve((.13, .16), (.26, .15), (.40, .135), (.55, .095), (.70, .030), (.78, .0)); tail = curve((.15, .10), (.34, .03), (.50, .012), (.66, .0), (.80, .010), (.92, .030))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .135), (3.4, .22))(t), lambda t: .018)
    zs = [-1.78, -1.70, -1.62, -1.54, -1.46, -1.38, -1.30, -1.22, -1.14, -1.06, -.98, -.89, -.6, -.2, .2, .55, .78, .87, .95, 1.03, 1.11, 1.19, 1.27, 1.35, 1.43, 1.51, 1.59, 1.68, 1.80]
    s = sh.sides(plan.ts(4, 4, zs, 4, 4), [-1, -.1, 0, .12, .25, .40, .55, .68, .77, .80, .83, .9, 1, 1.35, 1.7, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .292, .336, tag='trim'); extra.append(e)
    X = surface_x(s); fend = [ring(z, .292, .336, .412, .0, math.pi) for z in (AF, AR)]
    s = cut(s, SIDE, [(f, 'fend') for f in fend], where=OUT); s = push(s, 'fend', (.066, 0, 0), 'paint@4').retag({'fend': 'paint@4'}); extra += [rivets(z, .292, .392, lambda a, b: X(a, b) + .066, 9) for z in (AF, AR)]
    d1 = rpoly([(-.56, .205), (.26, .205), (.28, 1.2), (-.48, 1.2), (-.57, .8)], .03); d2 = rpoly([(.275, .205), (.86, .205), (.80, .40), (.92, .62), (.95, 1.2), (.295, 1.2)], .03)
    s = cut(s, SIDE, [(d1, 'paint@1'), (d2, 'paint@2')], where=OUT); s = cut(s, SIDE, [(sbox(-5, -1, 5, .20), lambda t: 'trim' if t.startswith('paint') else t), (rrect(-1.98, .50, -1.84, .545, .006), 'amber')])
    # ── nose: leaning out over the road, square lamps set back in the shade of it
    face = rpoly([(-1, .545), (.735, .545), (.738, .700), (-1, .712)], .010); ahead = lambda c, n, t: n[2] < -.3 and c[2] < -1.85; low_ = rrect(-1, .285, .46, .435, .02)
    s = cut(s, FRONT, [(face, 'face'), (low_, 'low')], where=ahead); s = push(s, 'face', (0, 0, .050), 'chrome'); s = push(s, 'low', (0, 0, .05), 'gap')
    lamps = [rrect(x, .562, x + .125, .690, .010) for x in (.460, .600)]
    s = cut(s, FRONT, [(q.buffer(-.012), 'head') for q in lamps] + [(q, 'chrome') for q in lamps] + [(sbox(-1, .566 + i * .032, .44, .574 + i * .032), 'soft') for i in range(5)], where=lambda c, n, t: t == 'face').retag({'face': 'gap', 'low': 'gap'})
    # ── tail: one band across it, wide at the ends and thin in the middle
    aft = lambda c, n, t: n[2] > .3 and n[1] < .8 and c[2] > 1.9; band = rpoly([(-1, .668), (.16, .668), (.50, .596), (.735, .590), (.735, .768), (-1, .768)], .008)
    s = cut(s, FRONT, [(band, 'band'), (band.buffer(.010), 'chrome')], where=aft); s = push(s, 'band', (0, 0, -.014), 'gap')
    k = lambda x: float(np.interp(x, [.16, .50, .735], [.668, .596, .590])) + .010; cell = lambda a, b: rpoly([(a + .006, k(a)), (b - .006, k(b)), (b - .006, .758), (a + .006, .758)], .003)
    s = cut(s, FRONT, [(cell(.17, .30), 'red'), (cell(.30, .43), 'red'), (cell(.43, .56), 'red'), (cell(.635, .727), 'red'), (cell(.56, .635), 'amber'), (sbox(-1, .712, .165, .722), 'soft')], where=lambda c, n, t: t == 'band').retag({'band': 'reddark'})
    parts = [s, *extra, floor(plan, .175, (AF, AR), .345)]
    # ── bumpers, and under the front one the shovel: a tray as long as your arm, its ends turned up
    blade = [(-.01, .0), (.030, .0), (.044, .012), (.044, .060), (.030, .072), (-.01, .072)]
    parts += [sweep(plan, [0, .5, 1, 1.25, 1.5, 1.75, 2, plan.tz(-1.74)], blade, 'chrome', y=.450), sweep(plan, [plan.tz(1.73), 3, 3.25, 3.5, 3.75, 4, 4.5, 5], blade, 'chrome', y=.470)]
    lipz = lambda x: -2.52 + .26 * (x / .84) ** 2; xs_ = np.linspace(0, .84, 7); T = []
    for a, b in zip(xs_[:-1], xs_[1:]):
        f0, f1, r0, r1 = [(a, .118, lipz(a)), (b, .118, lipz(b)), (b, .245, -1.93), (a, .245, -1.93)]; u = np.array([0, .030, .008])
        T += [poly3([np.array(p) + u for p in (f0, f1, r0, r1)], 'paint@7', (0, 1, -.2)), poly3([f0, f1, r0, r1], 'under', (0, -1, 0)), poly3([f0, f1, np.array(f1) + u, np.array(f0) + u], 'chrome', (0, 0, -1))]
    ear_ = [(-2.28, .118), (-1.70, .150), (-1.70, .290), (-1.95, .290), (-2.20, .225)]; parts += [*T, flat(Polygon([(-z, y) for z, y in ear_]), (.842, 0, 0), 'paint@7', (1, 0, 0)), flat(Polygon(ear_), (.836, 0, 0), 'paint@7', (-1, 0, 0)), rbox((.80, .205, -1.80), (.07, .14, .22), .01, 'paint@7')]
    # ── bonnet and boot
    base = Outline(curve((-.62, .640), (-.2, .672), (.6, .680), (1.1, .660), (1.48, .625)), lambda x: -.60 + .08 * (x / .62) ** 2, lambda x: 1.46 - .05 * (x / .6) ** 2, .05, .06)
    top = sh.top([0, .18, .24, .30, .42, .56, .68, .74, .80], [-2.10, -1.95, -1.75, -1.5, -1.28, -1.1, -.92, -.82, -.68, -.4, .1, .7, 1.1, 1.35, 1.5, 1.7, 1.95, 2.24], hole=base.polygon(.012).union(sbox(-1, -.58, .3, 1.3)))
    bon = rpoly([(-1, -3), (.700, -3), (.705, -.62), (.58, -.645), (-1, -.680)], .008); boot = rpoly([(-1, 1.515), (.655, 1.500), (.69, 1.56), (.69, 3), (-1, 3)], .010)
    top = cut(top, TOP, [(rpoly([(.12, -.79), (.52, -.765), (.52, -.720), (.12, -.745)], .006), 'gap'), (bon, 'paint@3'), (boot, 'paint@5')], where=UP); parts.append(shut(top, (d1, 'paint@1'), (d2, 'paint@2')))
    # ── cabin: upright, four doors
    roof = Outline(curve((-.1, .515), (.3, .538), (.95, .520)), lambda x: -.105 + .05 * (x / .5) ** 2, lambda x: 1.02 - .03 * (x / .5) ** 2, .05, .05)
    Rf = lambda x, z: curve((-.14, 1.222), (.05, 1.252), (.40, 1.264), (.8, 1.256), (1.04, 1.226))(z) - .022 * (abs(x) / .52) ** 2.4
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .012, Rf, lambda t: .012, lambda t: .026)
    w1 = rpoly([(-.44, .902), (-.125, 1.160), (-.06, 1.190), (.245, 1.198), (.250, .906)], .010); w2 = rpoly([(.305, .906), (.300, 1.198), (.80, 1.194), (.905, .910)], .010); w3 = rpoly([(.945, .912), (.850, 1.188), (.94, 1.172), (1.115, .920)], .010)
    screen = rpoly([(-1, .896), (.585, .894), (.475, 1.192), (-1, 1.206)], .016); rear = rpoly([(-1, .945), (.555, .940), (.465, 1.184), (-1, 1.198)], .020)
    p, g = greenhouse(cab, [-.12, .02, .25, .30, .55, .82, .93, 1.03], [w1, w2, w3], screen, rear, extra=[(SIDE, [(sbox(.27, .87, .2875, 1.206), 'gap')], FLA)], seals='chrome', seal=.009); parts += p
    # ── the wing: a plank over the roof line, on two stilts
    yw, zw, half = 1.330, 2.14, .80; bl = Outline(lambda z: half, lambda x: zw - 9, lambda x: zw + .03 * (x / .7) ** 2, .02, .02); foil = [(-.27, -.010), (-.16, .030), (.0, .052), (.030, .046), (.030, .030), (-.02, .006), (-.27, -.018)]
    parts += [sweep(bl, [4.02, 4.35, 4.7, 5], foil, 'paint@6', y=yw), rbox((half + .008, yw + .015, zw - .11), (.022, .17, .37), .006, 'paint@6', rot=[('x', .14)]), rbox((.44, (yw + .90) / 2, zw - .11), (.024, yw - .88, .13), .006, 'paint@6'), rbox((.44, .915, zw - .11), (.10, .03, .18), .008, 'trim')]
    m = total(rbox((0, .080, 0), (.120, .080, .070), .026, 'chrome', taper=(.92, .9)), flat(rrect(-.050, -.032, .050, .032, .014), (0, .081, .0365), 'glass', (0, 0, 1)), tube([(0, 0, -.02), (0, .050, 0)], .011, 5, 'chrome')).move((.690, .815, -1.22))
    parts += [m, handle(.12, .700, X(.12, .700), 'chrome', .13), handle(.74, .700, X(.74, .700), 'chrome', .13), seat(.34, .10, y=.20, bucket=True, h=.62), rbox((0, .46, .86), (1.2, .12, .44), .04, 'seat'), rbox((0, .64, 1.10), (1.2, .42, .12), .05, 'seat', rot=[('x', -.24)]), rbox((0, .755, -.34), (1.28, .18, .34), .05, 'cabin'), rbox((0, .835, 1.28), (1.1, .02, .26), .008, 'cabin'), rbox((0, 1.165, -.07), (.19, .05, .02), .015, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .368, 2.212), '湾岸 57', '49-89', kana='ば'), plate((0, .365, -1.975), '湾岸 57', '49-89', n=(0, -.1, -1), kana='ば', w=.28, h=.13), driver(.34, .10, y=.185, wheel_y=.44), wiper((-.32, .882, -.62), (.16, .930, -.545)), wiper((.20, .880, -.61), (.56, .930, -.50)))
    slow, fast = wheel(R, .186, .225, 'mesh', lip=.070, spokes='rim', face='rim')
    info = dict(axles=[AF, AR], track=[.742, .748], tyre=R, wide=[1, 1.10], size=[1.74, 1.265, 4.44], tail=[.46, .700, 2.21], head=[.600, .625, -2.02], exhaust=[[.30, .225, 2.24]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))

def dress(c):
    """The pipes: up from under each corner, outside the lamps, tallest nearest the car. Last of all, so nothing shortens or straightens them. And the ring off a commuter train, on its strap."""
    g, info = c['groups'], c['info']; zr = info['tail'][2]; P = []; tips = []
    for i, (x0, x1, y1) in enumerate(((.800, .900, 1.86), (.868, 1.010, 1.62), (.936, 1.120, 1.38))):
        path = [(.60, .300, zr - .22 - i * .05), (x0 - .06, .285, zr - .02 - i * .03), (x0, .370, zr + .065), (lerp(x0, x1, .35), .72, zr + .085), (x1, y1, zr + .20)]; P.append(tube(path, [.029, .030, .031, .032, .035], 8, 'rim', False))
        a, b = np.array(path[-2]), np.array(path[-1]); u = (b - a) / np.linalg.norm(b - a); n = np.array([0, .45, .9]); e1 = np.cross(u, [0, 0, 1]); e1 /= np.linalg.norm(e1); e2 = np.cross(e1, u); ang = np.linspace(0, 2 * math.pi, 11); k = lambda q, r, d=0: b + (e1 * math.cos(q) + e2 * math.sin(q)) * r - u * (.085 * (1 + math.sin(q)) / 2 * -1 + d)
        for q, r in zip(ang[:-1], ang[1:]): P += [poly3([b + (e1 * math.cos(q) + e2 * math.sin(q)) * .035, b + (e1 * math.cos(r) + e2 * math.sin(r)) * .035, k(r, .037), k(q, .037)], 'rim', e1 * math.cos(q) + e2 * math.sin(q))]
        P.append(poly3([k(q, .033) for q in ang[:-1]], 'soot', (0, .45, .9))); tips.append([x1, round(y1 + .03, 3), round(float(b[2]) + .05, 3)])
    horns = total(*P); ring_ = [(-.50 + .052 * math.cos(q), .265 + .052 * math.sin(q), zr + .030) for q in np.linspace(0, 2 * math.pi, 15)]
    g['one'] = (total(g['one'][0], horns, horns.mirror(), tube(ring_, .010, 5, 'decal', False), tube([(-.50, .315, zr + .030), (-.50, .42, zr + .02)], .008, 4, 'crate', False)), False)
    info['exhaust'] = [[d * tips[0][0], *tips[0][1:]] for d in (-1, 1)]
    return c
