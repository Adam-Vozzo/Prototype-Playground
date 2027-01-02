"""Hayate (gale): a tiny two-box hatch from about 1992, for going round and round a city loop. A low bonnet, a long flat roof, and a tail cut off with a knife; bumpers of bare grey steel, because paint is weight."""
from kit import *
from body import *
from parts import *

AF, AR, R = -1.215, 1.245, .292
STANCE, TAIL, OWN = (0.74, 0.455), (0.585, None), ('gt',)     # its tall wing stands on the roof, not in the back window

def build():
    W = curve((-1.94, .69), (-1.70, .775), (-1.215, .815), (-.4, .806), (.5, .808), (1.245, .818), (1.65, .800), (1.95, .760))
    plan = Outline(W, lambda x: -1.96 + .12 * (abs(x) / .75) ** 2.0, lambda x: 1.95 - .055 * (abs(x) / .75) ** 2.2, .17, .12, .6)
    mid = curve((-1.97, .640), (-1.78, .700), (-1.215, .792), (-.80, .862), (-.3, .886), (.5, .902), (1.245, .922), (1.7, .930), (1.95, .930))
    def H(x, z):
        x = abs(x); return mid(z) - .036 * (x / .8) ** 3.2 + .022 * bump(z, AF, .66) * smooth(.42, .68, x) + .010 * bump(x, .30, .16) * smooth(-1.8, -1.5, z) * (1 - smooth(-.95, -.80, z))
    side = curve((.15, .070), (.28, .030), (.44, .006), (.56, .0), (.66, .006), (.78, .018), (.92, .050))
    fl = lambda z, y: .020 * max(bump(z, AF, .48), bump(z, AR, .50)) * smooth(.15, .36, y) - .010 * bump(z, 0, .9) * bump(y, .46, .20)
    nose = curve((.13, .055), (.24, .008), (.34, .0), (.50, .004), (.535, .026), (.60, .034), (.70, .080)); tail = curve((.16, .11), (.30, .024), (.40, .0), (.565, .004), (.595, .042), (.66, .046), (.80, .056), (.93, .066))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .165), (3.4, .24))(t), lambda t: curve((0, .035), (1, .045), (2, .050), (3, .050), (3.6, .034), (5, .024))(t), fl)
    zs = [-1.73, -1.64, -1.56, -1.48, -1.40, -1.32, -1.215, -1.11, -1.03, -.95, -.87, -.75, -.5, -.1, .4, .72, .85, .95, 1.03, 1.10, 1.17, 1.245, 1.32, 1.40, 1.48, 1.56, 1.65, 1.76]
    s = sh.sides(plan.ts(6, 6, zs, 6, 5), [-1, -.1, 0, .1, .22, .36, .48, .58, .66, .74, .84, .92, 1, 1.35, 1.7, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .286, .324, inn=.45); extra.append(e)
    door = rpoly([(-.64, .215), (.56, .215), (.70, .40), (.68, 1.4), (-.54, 1.4), (-.68, .78)], .05); s = cut(s, SIDE, [(door, 'paint@1'), (rrect(1.47, .74, 1.59, .85, .02), 'paint@6')], where=OUT)
    s = cut(s, SIDE, [(rrect(-.88, .600, -.79, .632, .010), 'amber')], where=OUT); s = cut(s, SIDE, [(rpoly([(-.62, .410), (1.0, .410), (1.0, .455), (-.62, .455)], .010), 'trim')], where=lambda c, n, t: n[0] > .5 and t.startswith('paint')); s = cut(s, SIDE, [(sbox(-5, -1, 5, .215), lambda t: 'trim' if t.startswith('paint') else t)])
    # ── nose: lamps like a smile with no grille between, over a bare bumper
    ahead = lambda c, n, t: n[2] < -.08 and c[2] < -1.55; grey = lambda t: 'bumper' if t.startswith('paint') else t
    s = cut(s, SIDE, [(rpoly([(-9, .215), (-1.545, .215), (-1.545, .532), (-9, .532)], .004), grey), (rpoly([(1.580, .215), (9, .215), (9, .5835), (1.580, .5835)], .004), grey)], where=lambda c, n, t: n[0] > -.2)
    eye = rpoly([(.315, .566), (.55, .550), (1.2, .562), (1.2, .668), (.60, .668), (.335, .652)], .010); slot = rpoly([(-1, .580), (.275, .580), (.290, .622), (-1, .622)], .010); mouth = rpoly([(-1, .240), (.38, .240), (.42, .400), (-1, .400)], .03); fog = rrect(.515, .305, .655, .395, .030)
    s = cut(s, FRONT, [(eye, 'eye'), (slot, 'slot'), (mouth, 'm'), (fog, 'f')], where=ahead); s = push(s, 'eye', (0, 0, .018), 'gap'); s = push(s, 'slot', (0, 0, .030), 'gap'); s = push(s, 'm', (0, 0, .08), 'gap'); s = push(s, 'f', (0, 0, .020), 'gap')
    s = cut(s, FRONT, [(rpoly([(.340, .576), (.55, .562), (.630, .565), (.630, .656), (.60, .656), (.350, .643)], .012), 'head'), (rpoly([(.325, .566), (.55, .552), (.645, .556), (.645, .668), (.335, .655)], .008), 'gap'), (sbox(.645, 0, 2, 2), 'amber')], where=lambda c, n, t: t == 'eye')
    s = cut(s, FRONT, [(sbox(-1, .314, .6, .324), 'steel')], where=lambda c, n, t: t == 'm'); s = cut(s, FRONT, [(disc(.585, .350, .034, 18), 'fog')], where=lambda c, n, t: t == 'f').retag({'eye': 'gap', 'slot': 'gap', 'm': 'gap', 'f': 'gap'})
    # ── tail: straight up and down, a block of lamp at each corner, the plate between them
    back = lambda c, n, t: n[1] < .8 and c[2] > 1.55 and t.startswith('paint'); y0, y1 = .655, .880; lens = lambda c, n, t: t == 'p'; ze = 1.775
    lamp = rrect(.425, y0, 1.2, y1, .012); well = rpoly([(-1, .655), (.225, .655), (.225, .835), (-1, .835)], .012)
    s = wrap(s, [(lamp, 'p')], [(rrect(ze, y0, 9, y1, .008), 'p')], back); s = cut(s, FRONT, [(well, 'well')], where=lambda c, n, t: n[2] > .2 and c[2] > 1.7 and t.startswith('paint')); s = tray(s, ['p'], .012, 'gap'); s = push(s, 'well', (0, 0, -.018), 'paint').retag({'well': 'trim'})
    s = cut(s, FRONT, [(line([(.400, .586), (.400, 1.2)], .008), 'gap')], where=lambda c, n, t: n[2] > .1 and c[2] > 1.7 and t.startswith('paint')); s = wrap(s, [(sbox(-1, .5835, 1.2, .591), 'gap')], [(sbox(1.56, .5835, 9, .591), 'gap')], lambda c, n, t: c[2] > 1.5 and n[1] < .9 and t in ('paint', 'bumper'))
    k, q = .738, .012
    s = wrap(s, [(rrect(.437, k + q / 2, .590, y1 - q, .006), 'red'), (rrect(.602, k + q / 2, 1.2, y1 - q, .006), 'red'), (rrect(.437, y0 + q, .590, k - q / 2, .006), 'clear'), (rrect(.602, y0 + q, 1.2, k - q / 2, .006), 'amber')], [(rrect(ze + .012, k + q / 2, 9, y1 - q, .004), 'red'), (rrect(ze + .012, y0 + q, 9, k - q / 2, .004), 'amber')], lens).retag({'p': 'reddark'})
    s = cut(s, FRONT, [(rpoly([(-1, -1), (.62, -1), (.57, .405), (-1, .405)], .015), 'trim')], where=lambda c, n, t: t in ('paint', 'bumper') and n[2] > .2 and c[2] > 1.6)
    parts = [s, *extra, floor(plan, .19, (AF, AR), .335, inn=.45)]
    parts.append(sweep(plan, [0, .5, 1, 1.25, 1.5, 1.75, 2, plan.tz(-1.58)], [(-.07, .0), (.008, -.012), (.024, -.002), (.006, .022), (-.05, .045)], 'trim', y=.140))
    # ── bonnet
    base = Outline(curve((-.78, .635), (-.3, .700), (.6, .712), (1.3, .700), (1.84, .655)), lambda x: -.835 + .17 * (x / .68) ** 2, lambda x: 1.855 - .05 * (x / .6) ** 2, .06, .07)
    top = sh.top([0, .15, .28, .36, .46, .55, .64, .72, .80], [-1.97, -1.9, -1.78, -1.62, -1.45, -1.33, -1.215, -1.08, -.97, -.88, -.80, -.5, 0, .5, 1, 1.4, 1.7, 1.82, 1.95], hole=base.polygon(.012).union(sbox(-1, -.78, .3, 1.75)))
    bon = rpoly([(-1, -1.885), (.58, -1.84), (.690, -1.62), (.690, -.74), (.58, -.77), (-1, -.885)], .015); top = cut(top, TOP, [(bon, 'paint@3')], where=UP); parts.append(shut(top, (door, 'paint@1')))
    # ── cabin: most of the car. Thin pillars, flat roof, glass to the very back
    roof = Outline(curve((0, .515), (.5, .545), (1.5, .525)), lambda x: -.10 + .09 * (x / .5) ** 2, lambda x: 1.57 - .05 * (x / .5) ** 2, .05, .06)
    Rf = lambda x, z: curve((-.14, 1.290), (.05, 1.330), (.40, 1.350), (.95, 1.344), (1.60, 1.305))(z) - .032 * (abs(x) / .54) ** 2.3
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .012, Rf, lambda t: .018, lambda t: .034)
    wd = rpoly([(-.54, .922), (-.12, 1.242), (-.04, 1.270), (.60, 1.280), (.64, .930)], .018); wq = rpoly([(.725, .934), (.690, 1.280), (1.36, 1.262), (1.60, 1.030), (1.62, .950)], .030)
    screen = rpoly([(-1, .900), (.600, .898), (.470, 1.270), (-1, 1.292)], .022); rear = rpoly([(-1, .985), (.580, .980), (.475, 1.246), (-1, 1.262)], .030)
    p, g = greenhouse(cab, [-.12, .05, .3, .6, .9, 1.2, 1.45, 1.6], [wd, wq], screen, rear, xs=(0, .15, .3, .42, .5, .6)); parts += p
    # ── the lip: the roof goes on a hand further than it has to
    bl = Outline(lambda z: .505, lambda x: -7, lambda x: 1.690 - .045 * (x / .5) ** 2, .03, .05); lip = [(-.150, .0), (-.06, .022), (.0, .022), (.006, .004), (-.03, -.006), (-.150, -.020)]
    parts.append(sweep(bl, [3.97, 4.15, 4.4, 4.7, 5], lip, 'paint@6', y=lambda t: 1.318 - .016 * (1 - smooth(3.97, 4.5, t)))); parts.append(flat(rrect(-.12, -.007, .12, .007, .003), (0, 1.328, 1.6975), 'high'))
    X = surface_x(s); parts += [mirror((.735, .895, -.47), (.165, .105, .09), 'trim', arm=.03), handle(.55, .785, X(.55, .785), 'trim', .13),
              seat(.35, .30, y=.24, bucket=True, h=.64), rbox((0, .50, 1.00), (1.15, .12, .42), .04, 'seat'), rbox((0, .70, 1.22), (1.15, .38, .11), .05, 'seat', rot=[('x', -.2)]), rbox((0, .74, -.46), (1.25, .18, .36), .05, 'cabin'), rbox((0, .83, 1.60), (1.05, .02, .34), .008, 'cabin'), rbox((0, 1.240, -.05), (.19, .05, .02), .015, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .745, 1.905), '湾岸 50', '92-66', kana='は', w=.32, h=.158), plate((0, .455, -1.985), '湾岸 50', '92-66', n=(0, 0, -1), kana='は', w=.30, h=.13), driver(.35, .30, y=.23, wheel_y=.44), pipe(.42, .225, 1.95, .052, .30, tilt=.06),
                wiper((-.36, .885, -.80), (.18, .945, -.67)), wiper((.20, .882, -.77), (.56, .950, -.57)), *[poly3([(x - .028, a[0], a[1]), (x + .028, a[0], a[1]), (x + .028 + .006, b[0], b[1]), (x - .028 + .006, b[0], b[1])], 'stripe', (0, 0, -1)) for x in (-.47,) for a, b in (((.285, -1.925), (.225, -1.985)), ((.225, -1.985), (.120, -1.990)))])
    slow, fast = wheel(R, .195, .195, 'twin', lip=.022, spokes='rim', face='rim')
    # what stands on the boot of other cars has to stand on the roof of this one
    wing = Outline(lambda z: .700, lambda x: -7, lambda x: 1.60 + .02 * (x / .7) ** 2, .02, .02); foil = [(-.20, .0), (-.12, .034), (.0, .046), (.065, .040), (.065, .024), (-.02, .006), (-.20, -.006)]
    gt = total(sweep(wing, [4.02, 4.3, 4.6, 5], foil, 'soft', y=1.500), rbox((.700, 1.512, 1.53), (.014, .15, .30), .005, 'stripe'), rbox((.40, 1.415, 1.47), (.022, .21, .13), .006, 'trim'))
    zp, yp = 1.38, 1.315; tip = (0, 1.90, zp - .10); star = Polygon([(math.cos(a) * .085 * (1 if i % 2 == 0 else .2), math.sin(a) * .085 * (1 if i % 2 == 0 else .2)) for i, a in enumerate(np.arange(8) * math.pi / 4)])
    pole = total(tube([(0, yp - .01, zp), (0, tip[1] - .12, zp - .01), tip], .016, 6, 'chrome'), rbox((0, tip[1] + .02, tip[2] - .06), (.05, .03, .20), .008, 'soot'), lathe([(0, .07), (.05, .05), (.06, .02)], 12, 'taxi', 'y').move((0, yp, zp)), flat(star, (.03, tip[1] + .065, tip[2] + .05), 'lampA'), flat(Polygon([(0, 0), (.30, -.085), (0, -.17)]), (.012, tip[1] - .16, zp), 'crate'))
    info = dict(axles=[AF, AR], track=[.728, .730], tyre=R, wide=[1, 1.08], size=[1.68, 1.35, 3.93], tail=[.60, .805, 1.86], head=[.50, .610, -1.87], exhaust=[[.42, .235, 1.97]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False), gt=(gt, True), dodgem=(pole, False)))
