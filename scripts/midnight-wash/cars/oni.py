"""Oni (demon): a two-door hardtop from 1970, drawn with a ruler. An upright grille with four round lamps under a frown, bolted arches, a boot you could eat off."""
from kit import *
from body import *
from parts import *
from box import *

AF, AR, R = -1.28, 1.27, .305
STANCE, TAIL = (0.72, 0.48), (0.546, 1.42)

def build():
    W = curve((-2.06, .772), (-1.7, .790), (-1.28, .796), (0, .800), (1.27, .800), (1.9, .788), (2.22, .768))
    plan = Outline(W, lambda x: -2.06 + .045 * (x / .76) ** 2, lambda x: 2.20 - .035 * (x / .76) ** 2, .07, .07, .7)
    mid = curve((-2.08, .812), (-1.8, .838), (-1.28, .864), (-.62, .888), (0, .898), (.9, .908), (1.5, .925), (2.22, .915))
    def H(x, z):
        x = abs(x); return mid(z) - .024 * (x / .78) ** 3 + .014 * smooth(.26, .20, x) * (1 - smooth(-.95, -.75, z))
    # slab sides: a crease under the windows, and a second one that starts in the door and steps out over the back wheel
    side = curve((.15, .070), (.30, .030), (.46, .010), (.62, .002), (.755, .0), (.775, .006), (.90, .030))
    fl = lambda z, y: .034 * smooth(.35, 1.0, z) * (1 - smooth(.672, .712, y)) * smooth(.2, .4, y)
    nose = curve((.15, .10), (.34, .035), (.44, .020), (.60, .012), (.80, .0)); tail = curve((.15, .12), (.34, .03), (.50, .01), (.66, .0), (.80, .010), (.92, .030))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .17), (3.4, .25))(t), lambda t: .020, fl)
    zs = [-1.8, -1.71, -1.62, -1.54, -1.45, -1.37, -1.28, -1.19, -1.11, -1.02, -.94, -.85, -.6, -.3, 0, .25, .5, .75, .86, .94, 1.02, 1.10, 1.19, 1.27, 1.35, 1.44, 1.52, 1.61, 1.70, 1.82]
    s = sh.sides(plan.ts(4, 4, zs, 4, 4), [-1, -.1, 0, .12, .25, .40, .55, .66, .745, .775, .805, .845, .875, 1, 1.35, 1.7, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .297, .340, tag='trim'); extra.append(e)
    X = surface_x(s); fend = [ring(z, .297, .340, .402, .02, math.pi - .02) for z in (AF, AR)]
    s = cut(s, SIDE, [(f, 'fend') for f in fend], where=OUT); s = push(s, 'fend', (.044, 0, 0), 'paint@4').retag({'fend': 'paint@4'})
    extra += [rivets(z, .297, .384, lambda a, b: X(a, b) + .044, 8) for z in (AF, AR)]
    door = rpoly([(-.52, .22), (.52, .22), (.60, .34), (.62, 1.2), (-.45, 1.2), (-.53, .8)], .03); s = cut(s, SIDE, [(door, 'paint@1')], where=OUT)
    s = cut(s, SIDE, [(sbox(-5, -1, 5, .225), lambda t: 'trim' if t.startswith('paint') else t)])
    k = curve((.62, .560), (.80, .655), (.98, .700), (1.3, .704), (2.3, .690)); wave = Polygon([(z, k(z)) for z in np.linspace(.62, 2.3, 26)] + [(2.3, -1), (.62, -1)])
    s = cut(s, SIDE, [(wave, lambda t: 'paint@9' if t == 'paint' else t)], where=lambda c, n, t: n[0] > .35 and c[2] > .6)     # the wave breaks over the back wheel
    s = cut(s, SIDE, [(rrect(-1.90, .560, -1.78, .600, .006), 'amber'), (rrect(1.90, .600, 2.0, .640, .006), 'reddim')], where=OUT)
    # ── nose: one tall dark opening, frowning, with two lamps at each end of it
    face = rpoly([(-1, .498), (.735, .498), (.738, .770), (.34, .742), (-1, .700)], .016); slot = rrect(.16, .285, .40, .345, .012); mid_ = rrect(-1, .275, .11, .355, .012)
    s = cut(s, FRONT, [(face, 'face'), (slot, 'slot'), (mid_, 'slot')], where=lambda c, n, t: n[2] < -.3 and c[2] < -1.9); s = push(s, 'face', (0, 0, .065), 'chrome'); s = push(s, 'slot', (0, 0, .04), 'gap')
    s = cut(s, FRONT, [(sbox(-1, .535 + i * .036, .262, .541 + i * .036), 'soft') for i in range(5)] + [(sbox(-1, .613, .262, .625), 'chrome')], where=lambda c, n, t: t == 'face').retag({'face': 'gap', 'slot': 'gap'})
    ns = (0, 0, -1); parts = [s, *extra, floor(plan, .20, (AF, AR), .345)]
    for x in (.630, .435):
        parts += [lathe([(.05, .096), (-.012, .096), (-.022, .088), (-.014, .078)], 22, 'chrome', 'z').move((x, .618, -2.000 + .045 * (x / .76) ** 2)), lathe([(-.034, 0), (-.028, .040), (-.010, .080)], 18, 'head', 'z').move((x, .618, -2.000 + .045 * (x / .76) ** 2))]
    # ── tail: two long lamps in chrome frames, each burning in two lines
    bar = rrect(.325, .640, .735, .768, .010); aft = lambda c, n, t: n[2] > .3 and n[1] < .8 and c[2] > 1.9
    s2 = cut(parts[0], FRONT, [(bar, 'bar'), (bar.buffer(.011), 'chrome'), (rrect(-1, .640, .300, .768, .008), 'panel')], where=aft); s2 = push(s2, 'bar', (0, 0, -.014), 'gap'); s2 = push(s2, 'panel', (0, 0, -.010), 'trim')
    cells = [(rrect(.335, .712, .655, .758, .005), 'red'), (rrect(.335, .650, .655, .696, .005), 'red'), (rrect(.667, .650, .725, .758, .005), 'amber')]
    s2 = cut(s2, FRONT, cells, where=lambda c, n, t: t == 'bar'); s2 = cut(s2, FRONT, [(sbox(-1, .662 + i * .030, .30, .668 + i * .030), 'soft') for i in range(4)], where=lambda c, n, t: t == 'panel'); parts[0] = s2.retag({'bar': 'reddark', 'panel': 'trim'})
    # ── bumpers: chrome, with black rubbers
    blade = [(-.01, .0), (.034, .0), (.050, .014), (.050, .066), (.034, .080), (-.01, .080)]; fr = [0, .5, 1, 1.25, 1.5, 1.75, 2, plan.tz(-1.72)]; rr = [plan.tz(1.74), 3, 3.25, 3.5, 3.75, 4, 4.5, 5]
    parts += [sweep(plan, fr, blade, 'chrome', y=.405), sweep(plan, rr, blade, 'chrome', y=.462)]
    parts += [rbox((.36, .450, -2.108), (.045, .11, .035), .012, 'trim'), rbox((.40, .505, 2.240), (.045, .11, .035), .012, 'trim')]
    parts.append(sweep(plan, [0, .5, 1, 1.3, 1.6, 2, plan.tz(-1.70)], [(-.06, .0), (.006, -.012), (.022, .0), (.006, .03), (-.03, .09)], 'trim', y=.150))
    # ── bonnet and boot, flat as trays
    base = Outline(curve((-.62, .640), (-.2, .668), (.6, .676), (1.0, .660), (1.36, .615)), lambda x: -.60 + .09 * (x / .62) ** 2, lambda x: 1.34 - .05 * (x / .6) ** 2, .05, .07)
    top = sh.top([0, .17, .20, .24, .27, .40, .55, .68, .74, .80], [-2.08, -1.95, -1.75, -1.5, -1.28, -1.1, -.92, -.82, -.68, -.4, .1, .7, 1.1, 1.3, 1.45, 1.7, 1.95, 2.24], hole=base.polygon(.012).union(sbox(-1, -.58, .3, 1.2)))
    bon = rpoly([(-1, -3), (.700, -3), (.705, -.62), (.58, -.645), (-1, -.690)], .008); boot = rpoly([(-1, 1.435), (.655, 1.415), (.69, 1.48), (.69, 3), (-1, 3)], .010)
    top = cut(top, TOP, [(rpoly([(.34, -.80), (.52, -.79), (.52, -.745), (.34, -.755)], .006), 'gap'), (bon, 'paint@3'), (boot, 'paint@5')], where=UP); parts.append(shut(top, (door, 'paint@1')))
    # ── cabin: thin pillars in front, no post behind the door, a broad one at the back
    roof = Outline(curve((-.1, .510), (.3, .532), (.8, .512)), lambda x: -.10 + .05 * (x / .5) ** 2, lambda x: .76 - .03 * (x / .5) ** 2, .05, .06)
    Rf = lambda x, z: curve((-.14, 1.282), (.05, 1.312), (.32, 1.322), (.6, 1.312), (.8, 1.284))(z) - .026 * (abs(x) / .52) ** 2.4
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .012, Rf, lambda t: .014 if 2 < t < 3 else .018, lambda t: .030)
    wd = rpoly([(-.44, .928), (-.115, 1.215), (-.05, 1.244), (.455, 1.252), (.475, .932)], .012); wq = rpoly([(.505, .932), (.485, 1.252), (.66, 1.238), (.845, .990), (.855, .936)], .016)
    screen = rpoly([(-1, .918), (.590, .916), (.470, 1.246), (-1, 1.262)], .02); rear = rpoly([(-1, .985), (.540, .980), (.450, 1.240), (-1, 1.256)], .03)
    p, g = greenhouse(cab, [-.12, .02, .2, .4, .48, .62, .76], [wd, wq], screen, rear, seals='chrome', seal=.009); parts += p
    # ── a black lip along the boot, in three pieces
    parts.append(sweep(plan, [3.3, 3.6, 4, 4.5, 5], [(-.13, -.006), (-.06, .014), (.004, .046), (.010, .036), (-.010, -.020)], 'trim', y=.908))
    m = total(rbox((0, .085, 0), (.135, .080, .070), .026, 'trim', taper=(.92, .9)), flat(rrect(-.058, -.032, .058, .032, .014), (0, .086, .0365), 'glass', (0, 0, 1)), tube([(0, 0, -.02), (0, .055, 0)], .012, 5, 'trim')).move((.665, .852, -1.16)); parts.append(m)
    parts += [handle(.42, .715, X(.42, .715), 'chrome', .15), seat(.34, .36, y=.24, bucket=True, h=.60), rbox((0, .48, .92), (1.2, .12, .40), .04, 'seat'), rbox((0, .68, 1.10), (1.2, .40, .12), .05, 'seat', rot=[('x', -.28)]), rbox((0, .775, -.34), (1.28, .18, .34), .05, 'cabin'), rbox((0, .84, 1.20), (1.1, .02, .26), .008, 'cabin'), rbox((0, 1.222, -.07), (.19, .05, .02), .015, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .388, 2.212), '湾岸 33', '19-70', kana='お'), plate((0, .325, -2.085), '湾岸 33', '19-70', n=(0, 0, -1), kana='お', w=.30, h=.14), driver(.34, .36, y=.22, wheel_y=.44), pipe(.40, .225, 2.24, .046), pipe(.51, .225, 2.24, .046),
                wiper((-.32, .905, -.62), (.16, .955, -.545)), wiper((.20, .902, -.61), (.56, .955, -.50)))
    slow, fast = wheel(R, .188, .215, 'eight', lip=.060, spokes='rim2', face='rim')
    info = dict(axles=[AF, AR], track=[.722, .728], tyre=R, wide=[1, 1.10], size=[1.69, 1.325, 4.26], tail=[.50, .704, 2.19], head=[.630, .618, -2.03], exhaust=[[.40, .225, 2.26], [.51, .225, 2.26]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))
