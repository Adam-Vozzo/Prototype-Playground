"""Kage (shadow): a short two-seater from about 2003, clenched like a fist. One arch from the foot of the screen to the tail, tall lamps that lean with the hips, chrome handles stood on end, and a low blade across the back."""
from kit import *
from body import *
from parts import *

AF, AR, R = -1.245, 1.215, .338
STANCE, TAIL = (0.66, 0.52), (0.598, 1.60)

def build():
    W = curve((-2.05, .66), (-1.80, .800), (-1.245, .880), (-.45, .850), (.25, .852), (1.215, .925), (1.70, .905), (2.05, .815))
    plan = Outline(W, lambda x: -2.06 + .22 * (abs(x) / .75) ** 2.0, lambda x: 2.06 - .13 * (abs(x) / .8) ** 2.1, .20, .19, .62)
    mid = curve((-2.08, .655), (-1.88, .728), (-1.245, .842), (-.78, .912), (-.3, .935), (.5, .948), (1.215, .965), (1.65, .972), (2.06, .958))
    def H(x, z):     # thick wings with the bonnet sunk between them
        x = abs(x); return mid(z) - .050 * (x / .86) ** 3.6 + .044 * bump(z, AF + .02, .78) * bump(x, .66, .32) + .052 * bump(z, AR + .02, .95) * smooth(.46, .78, x)
    side = curve((.15, .080), (.28, .030), (.46, .004), (.60, .0), (.74, .012), (.86, .036), (.98, .085))
    fl = lambda z, y: .040 * max(bump(z, AF, .56), 1.25 * bump(z, AR, .62)) * smooth(.15, .40, y) - .024 * bump(z, -.10, .70) * bump(y, .42, .26)
    nose = curve((.14, .07), (.24, .012), (.36, .0), (.50, .006), (.64, .046), (.78, .12)); tail = curve((.16, .14), (.30, .035), (.46, .0), (.585, .006), (.612, .030), (.76, .046), (.90, .075), (.98, .095))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .16), (3.4, .245))(t), lambda t: curve((0, .06), (1, .075), (2, .085), (3, .075), (3.6, .050), (5, .040))(t), fl)
    zs = [-1.81, -1.72, -1.62, -1.52, -1.43, -1.34, -1.245, -1.15, -1.06, -.97, -.88, -.7, -.45, -.1, .3, .62, .76, .86, .95, 1.04, 1.13, 1.215, 1.30, 1.39, 1.48, 1.58, 1.68, 1.78]
    s = sh.sides(plan.ts(6, 7, zs, 7, 6), [-1, -.1, 0, .1, .22, .36, .5, .62, .74, .87, 1, 1.25, 1.5, 1.75, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .332, .370, inn=.49); extra.append(e)
    door = rpoly([(-.64, .21), (.40, .21), (.58, .44), (.56, 1.3), (-.54, 1.3), (-.68, .78)], .06); s = cut(s, SIDE, [(door, 'paint@1'), (disc(1.42, .855, .050, 18), 'paint@6')], where=OUT)
    s = cut(s, SIDE, [(rpoly([(-.865, .660), (-.755, .685), (-.755, .720), (-.865, .700)], .006), 'amber')], where=OUT); s = cut(s, SIDE, [(sbox(-5, -1, 5, .215), lambda t: 'trim' if t.startswith('paint') else t)])
    # ── nose: tall lamps stood up along the wings, one square-shouldered mouth and nothing else
    ahead = lambda c, n, t: n[2] < -.06 and c[2] < -1.40
    eye = rpoly([(.505, .540), (.690, .560), (.815, .640), (.845, .790), (.740, .765), (.590, .690), (.515, .620)], .014); mouth = rpoly([(-1, .225), (.43, .225), (.455, .300), (.400, .500), (-1, .515)], .025); duct = rpoly([(.58, .255), (.735, .285), (.730, .375), (.600, .365)], .018)
    s = cut(s, FRONT, [(eye, 'eye'), (mouth, 'm'), (duct, 'd')], where=ahead); s = push(s, 'eye', (0, 0, .022), 'gap'); s = push(s, 'm', (0, 0, .09), 'gap'); s = push(s, 'd', (0, 0, .04), 'gap')
    s = cut(s, FRONT, [(disc(.600, .613, .040, 20), 'head'), (disc(.600, .613, .051, 20), 'gap'), (disc(.720, .672, .037, 20), 'head'), (disc(.720, .672, .047, 20), 'gap'), (rpoly([(.765, .705), (.812, .716), (.830, .770), (.778, .758)], .005), 'amber')], where=lambda c, n, t: t == 'eye')
    s = cut(s, FRONT, [(sbox(-1, .318 + i * .066, .6, .327 + i * .066), 'steel') for i in range(3)], where=lambda c, n, t: t == 'm'); s = cut(s, FRONT, [(disc(.665, .318, .030, 14), 'fog')], where=lambda c, n, t: t == 'd').retag({'eye': 'chrome', 'm': 'gap', 'd': 'gap'})
    # ── tail: a lamp stood on end at each corner, leaning in at the top
    back = lambda c, n, t: n[1] < .85 and c[2] > 1.55 and t.startswith('paint'); y0, y1 = .632, .952
    lamp = rpoly([(.640, y1), (.752, y0), (1.2, y0), (1.2, y1)], .012); well = rpoly([(-1, .405), (.220, .405), (.250, .580), (-1, .580)], .02); lens = lambda c, n, t: t == 'p'
    hatch = rpoly([(-1, .630), (.670, .630), (.580, .880), (.555, 1.2), (-1, 1.2)], .03); edge = lambda y: 1.665 + (.935 - y) * .30
    s = wrap(s, [(lamp, 'p')], [(rpoly([(edge(y0), y0), (9, y0), (9, y1), (edge(y1), y1)], .010), 'p')], back, turn=.55); s = cut(s, FRONT, [(well, 'well')], where=BEHIND); s = cut(s, FRONT, [(hatch, 'paint@5')], where=lambda c, n, t: c[2] > 1.6 and n[2] > .02 and t == 'paint')
    s = wrap(s, [(sbox(-1, .598, 1.2, .6055), 'gap')], [(sbox(1.60, .598, 9, .6055), 'gap')], back, turn=.55); s = tray(s, ['p'], .012, 'gap'); s = push(s, 'well', (0, 0, -.03), 'paint').retag({'well': 'trim'})
    lx = lambda y, d=0: .640 + (y1 - y) * (.112 / (y1 - y0)) + d; row = lambda a, b, i, o: rpoly([(lx(b, i), b), (lx(a, i), a), (o if o > 1 else lx(a, o), a), (o if o > 1 else lx(b, o), b)], .004)
    s = wrap(s, [(row(.752, .940, .012, 1.2), 'red'), (row(.702, .744, .012, 1.2), 'amber'), (row(.644, .694, .012, 1.2), 'clear')], [(rpoly([(edge(.752) + .012, .752), (9, .752), (9, .940), (edge(.940) + .012, .940)], .004), 'red'), (rpoly([(edge(.702) + .012, .702), (9, .702), (9, .744), (edge(.744) + .012, .744)], .004), 'amber')], lens, turn=.55).retag({'p': 'reddark'})
    s = cut(s, FRONT, [(rpoly([(-1, -1), (.66, -1), (.56, .315), (.34, .370), (-1, .370)], .02), 'trim')], where=lambda c, n, t: t.startswith('paint') and n[2] > .2 and c[2] > 1.6)
    parts = [s, *extra, floor(plan, .19, (AF, AR), .385, inn=.49)]
    parts.append(sweep(plan, [0, .4, .8, 1, 1.25, 1.5, 1.75, 2, plan.tz(-1.70)], [(-.08, .0), (.004, -.014), (.022, -.004), (.006, .024), (-.05, .05)], 'trim', y=.145))
    parts.append(sweep(plan, [plan.tz(z) for z in np.linspace(-.82, .80, 7)], [(-.09, -.01), (-.030, -.014), (-.016, .030), (-.07, .085)], 'paint@8', y=.150))
    # ── bonnet, and a hatch that starts where the roof does
    base = Outline(curve((-.78, .64), (-.3, .712), (.4, .722), (1.0, .680), (1.70, .505)), lambda x: -.80 + .25 * (x / .7) ** 2, lambda x: 1.72 - .15 * (x / .5) ** 2, .07, .15)
    top = sh.top([0, .12, .24, .36, .46, .55, .64, .72, .80, .88], [-2.08, -1.96, -1.84, -1.70, -1.55, -1.4, -1.245, -1.10, -.98, -.88, -.78, -.5, 0, .5, .9, 1.1, 1.3, 1.5, 1.65, 1.78, 1.9, 2.06], hole=base.polygon(.012).union(sbox(-1, -.72, .3, 1.55)))
    bon = rpoly([(-1, -1.93), (.44, -1.88), (.58, -1.62), (.66, -1.30), (.70, -.72), (.56, -.66), (-1, -.88)], .03); boot = rpoly([(-1, 1.74), (.47, 1.60), (.56, 1.66), (.54, 2.6), (-1, 2.6)], .03)
    top = cut(top, TOP, [(bon, 'paint@3'), (boot, 'paint@5')], where=UP); parts.append(shut(top, (door, 'paint@1')))
    # ── cabin: the arch
    roof = Outline(curve((-.1, .465), (.25, .510), (.62, .465)), lambda x: -.10 + .12 * (x / .48) ** 2, lambda x: .62 - .07 * (x / .48) ** 2, .07, .12)
    Rf = lambda x, z: curve((-.14, 1.256), (.02, 1.300), (.22, 1.318), (.44, 1.302), (.68, 1.246))(z) - .050 * (abs(x) / .49) ** 2.4
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .016, Rf, lambda t: .026 if t < 2 else .030 if t < 3 else .052, lambda t: .046)
    wd = rpoly([(-.44, .968), (-.09, 1.196), (.00, 1.226), (.36, 1.230), (.50, .985)], .028); wq = rpoly([(.580, .990), (.455, 1.222), (.58, 1.200), (.86, 1.085), (.98, 1.005), (.94, .990)], .024)
    screen = rpoly([(-1, .955), (.595, .958), (.415, 1.228), (-1, 1.258)], .03); rear = rpoly([(-1, 1.030), (.470, 1.018), (.410, 1.214), (-1, 1.256)], .035)
    p, g = greenhouse(cab, [-.10, .02, .14, .28, .42, .54, .65], [wd, wq], screen, rear, xs=(0, .12, .24, .34, .42, .5), nr=6); parts += p
    # ── the blade, a hand above the lid
    zW = 1.965; foil = [(-.135, .0), (-.07, .026), (.0, .036), (.050, .034), (.050, .008), (-.02, -.004), (-.135, -.010)]; bl = Outline(lambda z: .640, lambda x: zW - 9, lambda x: zW - .07 * (x / .64) ** 2, .03, .05)
    parts.append(sweep(bl, [3.98, 4.2, 4.4, 4.6, 4.8, 5], foil, 'paint@6', y=lambda t: 1.068 - .030 * (1 - smooth(3.98, 4.5, t)))); parts.append(rbox((.44, 1.018, zW - .045), (.030, .115, .105), .010, 'paint@6')); parts.append(flat(rrect(-.13, -.007, .13, .007, .003), (0, 1.087, zW + .047), 'high'))
    X = surface_x(s); parts += [mirror((.765, .955, -.42), (.17, .110, .1), 'paint@7', arm=.035), rbox((X(.47, .800) + .004, .800, .47), (.022, .150, .040), .009, 'chrome'),
              seat(.36, .36, y=.215, bucket=True, h=.64), rbox((0, .70, 1.02), (1.2, .10, .60), .04, 'cabin'), rbox((0, .79, -.40), (1.3, .18, .36), .05, 'cabin'), rbox((0, .895, 1.44), (1.0, .02, .36), .008, 'cabin'), rbox((0, 1.206, -.02), (.19, .05, .02), .015, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .492, 2.046), '湾岸 33', '00-35', kana='か'), plate((0, .300, -2.072), '湾岸 33', '00-35', n=(0, 0, -1), kana='か', w=.30, h=.13), driver(.36, .36, y=.195, wheel_y=.44), *[pipe(d * .46, .245, 2.04, .070, .34, tilt=.04) for d in (-1, 1)],
                wiper((-.36, .935, -.74), (.18, 1.005, -.61)), wiper((.20, .930, -.71), (.56, 1.005, -.44)))
    slow, fast = wheel(R, .240, .235, 'five', lip=.030, spokes='rim', face='rim')
    info = dict(axles=[AF, AR], track=[.785, .815], tyre=R, wide=[1, 1.12], size=[1.89, 1.32, 4.13], tail=[.77, .840, 1.98], head=[.655, .640, -1.85], exhaust=[[-.46, .255, 2.06], [.46, .255, 2.06]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))
