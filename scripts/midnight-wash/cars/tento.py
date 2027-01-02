"""Tento (the sun's road, and a ladybird): a kei coupé from 1992 with the engine behind the seats. Smaller than anything, a bubble of glass on top, round eyes, round lamps, hardly any tail."""
from kit import *
from body import *
from parts import *
from box import *

AF, AR, R = -1.03, 1.03, .268
STANCE, TAIL = (0.84, 0.435), (0.455, 0.97)

def build():
    W = curve((-1.60, .56), (-1.35, .655), (-1.03, .690), (-.3, .682), (.3, .686), (1.03, .704), (1.4, .690), (1.66, .630))
    plan = Outline(W, lambda x: -1.60 + .13 * (x / .6) ** 2, lambda x: 1.64 - .07 * (x / .6) ** 2, .22, .18, .6)
    mid = curve((-1.62, .478), (-1.42, .560), (-1.03, .672), (-.72, .742), (-.3, .758), (.3, .768), (.9, .796), (1.3, .812), (1.66, .792))
    def H(x, z):
        x = abs(x); return mid(z) - .050 * (x / .69) ** 4 + .044 * bump(z, AF, .60) * bump(x, .54, .30) + .034 * bump(z, AR, .70) * smooth(.34, .62, x)
    side = curve((.13, .070), (.24, .030), (.38, .004), (.50, .0), (.60, .010), (.74, .050), (.84, .085))
    fl = lambda z, y: .026 * max(bump(z, AF, .48), bump(z, AR, .50)) * smooth(.14, .34, y) * (1 - smooth(.50, .66, y)) - .018 * bump(z, .02, .55) * bump(y, .40, .20)
    nose = curve((.13, .09), (.21, .02), (.30, .0), (.38, .008), (.46, .050), (.56, .12)); tail = curve((.14, .15), (.28, .05), (.42, .005), (.52, .0), (.68, .010), (.80, .045))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .135), (3.4, .20))(t), lambda t: curve((0, .06), (1, .07), (2, .085), (3, .07), (3.6, .035), (5, .03))(t), fl)
    zs = [-1.34, -1.27, -1.19, -1.11, -1.03, -.95, -.87, -.79, -.71, -.5, -.25, 0, .25, .45, .55, .65, .73, .80, .88, .95, 1.03, 1.11, 1.18, 1.26, 1.33, 1.41]
    s = sh.sides(plan.ts(5, 6, zs, 6, 5), [-1, -.1, 0, .12, .25, .38, .5, .62, .75, .88, 1, 1.25, 1.5, 1.75, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .262, .302, inn=.40); extra.append(e)
    door = rpoly([(-.56, .20), (.36, .20), (.46, .36), (.44, 1.2), (-.48, 1.2), (-.62, .62)], .07); duct = rpoly([(.505, .470), (.625, .430), (.660, .610), (.540, .640)], .025)
    s = cut(s, SIDE, [(duct, 'duct'), (door, 'paint@1')], where=OUT); s = push(s, 'duct', (-.045, 0, 0), 'gap').retag({'duct': 'gap'})
    s = cut(s, SIDE, [(sbox(-5, -1, 5, .232), lambda t: 'soft' if t.startswith('paint') else t)])
    s = cut(s, SIDE, [(disc(-1.40, .455, .022, 12), 'amber')], where=OUT)
    # ── nose: a small smile, and nothing to frown with
    smile = rpoly([(-1, .215), (.27, .222), (.335, .285), (.31, .318), (-1, .300)], .02); s = cut(s, FRONT, [(smile, 'm'), (rrect(.41, .262, .54, .300, .016), 'amber')], where=lambda c, n, t: n[2] < -.2 and c[2] < -1.2); s = push(s, 'm', (0, 0, .06), 'gap').retag({'m': 'gap'})
    # ── tail: one round lamp each side, like the spots on a wing case
    hx, hy, hr = .480, .612, .102; aft = lambda c, n, t: n[2] > .2 and c[2] > 1.35
    well = rpoly([(-1, .525), (.205, .525), (.215, .700), (-1, .700)], .02); vent = rpoly([(-1, .300), (.50, .300), (.53, .395), (-1, .395)], .02)
    s = cut(s, FRONT, [(disc(hx, hy, hr, 30), 'lamp'), (disc(hx, hy, hr + .012, 30), 'chrome'), (well, 'well'), (vent, 'vent')], where=aft); s = push(s, 'lamp', (0, 0, -.016), 'chrome'); s = push(s, 'well', (0, 0, -.022), 'paint'); s = push(s, 'vent', (0, 0, -.03), 'gap')
    s = cut(s, FRONT, [(disc(hx, hy, .030, 16), 'clear'), (disc(hx, hy, .042, 20), 'reddark'), (disc(hx, hy, .094, 30), 'red')], where=lambda c, n, t: t == 'lamp').retag({'lamp': 'reddark', 'well': 'trim', 'vent': 'gap'})
    s = cut(s, FRONT, [(sbox(-1, .325 + i * .032, 1, .333 + i * .032), 'soft') for i in range(2)], where=lambda c, n, t: t == 'gap' and c[2] > 1.5 and .28 < c[1] < .41)
    parts = [s, *extra, floor(plan, .165, (AF, AR), .31, inn=.40)]
    parts.append(sweep(plan, [0, .5, 1, 1.3, 1.6, 2, plan.tz(-1.32)], [(-.07, .0), (.006, -.010), (.016, .0), (.004, .018), (-.05, .04)], 'soft', y=.130))
    # ── eyes
    ex, ey, ez = .440, .572, -1.475; eye = total(lathe([(.44, .020), (.26, .080), (.09, .104), (.0, .108)], 20, 'paint@3', 'z'), lathe([(.0, .108), (-.010, .103), (-.002, .090)], 22, 'chrome', 'z', smooth_=False), lathe([(-.026, 0), (-.021, .045), (-.002, .090)], 18, 'head', 'z')); parts.append(eye.turn('x', .22).turn('y', -.10).move((ex, ey, ez)))
    # ── bonnet, engine lid
    base = Outline(curve((-.8, .500), (-.4, .585), (.2, .610), (.6, .590), (1.05, .50)), lambda x: -.80 + .30 * (x / .6) ** 2, lambda x: 1.00 - .16 * (x / .5) ** 2, .07, .12)
    top = sh.top([0, .12, .24, .34, .42, .50, .58, .65, .72], [-1.62, -1.5, -1.38, -1.26, -1.14, -1.03, -.92, -.8, -.68, -.5, -.2, .3, .6, .8, .92, 1.02, 1.12, 1.25, 1.4, 1.5, 1.7], hole=base.polygon(.012).union(sbox(-1, -.78, .2, .8)))
    parts.append(liner(base.polygon(.0), lambda x, z: H(x, z) - .01)); bon = rpoly([(-1, -1.44), (.28, -1.42), (.30, -1.00), (.44, -.62), (.30, -.72), (-1, -.84)], .03); lid = rpoly([(-1, 1.055), (.38, 1.00), (.47, 1.07), (.48, 1.9), (-1, 1.9)], .03)
    top = cut(top, TOP, [(rrect(.245, 1.135 + i * .078, .385, 1.172 + i * .078, .012), 'gap') for i in range(4)] + [(rpoly([(.14, -1.02), (.24, -.98), (.24, -.94), (.14, -.98)], .006), 'gap'), (bon, 'paint@3'), (lid, 'paint@5')], where=UP); parts.append(shut(top, (door, 'paint@1')))
    # ── the bubble: black pillars, glass over your head, a spine of body colour between
    roof = Outline(curve((-.25, .405), (.05, .445), (.45, .41)), lambda x: -.28 + .10 * (x / .4) ** 2, lambda x: .46 - .08 * (x / .4) ** 2, .07, .10)
    Rf = lambda x, z: curve((-.30, 1.082), (-.12, 1.132), (.07, 1.150), (.27, 1.138), (.48, 1.082))(z) - .052 * (abs(x) / .44) ** 2.3
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .02, Rf, lambda t: .045 if 2 < t < 3 else .040, lambda t: .045)
    wd = rpoly([(-.56, .782), (-.235, 1.022), (-.15, 1.066), (.265, 1.072), (.345, .790)], .03); wq = rpoly([(.395, .794), (.318, 1.070), (.46, 1.046), (.795, .858), (.80, .810)], .025)
    screen = rpoly([(-1, .760), (.535, .780), (.388, 1.066), (-1, 1.096)], .03); rear = rpoly([(-1, .846), (.478, .836), (.376, 1.058), (-1, 1.092)], .03)
    sky = rpoly([(.075, -.205), (.360, -.170), (.382, .310), (.075, .350)], .035)
    p, g = greenhouse(cab, [-.28, -.18, -.05, .08, .2, .32, .48], [wd, wq], screen, rear, xs=(0, .07, .15, .24, .32, .40, .47), extra=[(SIDE, [(sbox(-9, -9, 9, 9), 'trim')], lambda c, n, t: c[1] > .2)], roof_cuts=[(TOP, [(sky, 'glass'), (sbox(.063, -9, 9, 9), 'trim')])]); parts += p
    parts.append(scoop(H, .195, 1.085, 1.52, .070, 'paint@6', n=6))
    # ── a flick of a tail
    parts.append(sweep(plan, [3.4, 3.7, 4, 4.5, 5], [(-.11, -.008), (-.05, .012), (.002, .032), (.008, .024), (-.012, -.018)], 'paint@6', y=.784))
    parts.append(flat(rrect(-.10, -.006, .10, .006, .002), (0, .803, 1.650), 'high'))
    X = surface_x(s); parts += [mirror((.590, .800, -.44), (.145, .088, .085), 'trim', arm=.03), handle(.27, .640, X(.27, .640), 'trim', .09),
              seat(.27, .14, y=.09, bucket=True, h=.56), rbox((0, .64, -.46), (1.02, .14, .28), .05, 'cabin'), rbox((0, .72, .60), (1.02, .04, .44), .02, 'cabin'), rbox((0, 1.040, -.20), (.16, .042, .02), .013, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .612, 1.634), '湾岸 50', '11-10', kana='て', yellow=True, w=.31, h=.155), plate((0, .400, -1.612), '湾岸 50', '11-10', n=(0, .25, -1), kana='て', yellow=True, w=.26, h=.13), driver(.27, .14, y=.065, wheel_y=.40), pipe(0, .225, 1.67, .052, .28),
                wiper((-.30, .745, -.72), (.18, .800, -.66)))
    slow, fast = wheel(R, .176, .165, 'twin', lip=.014, spokes='paint2w', face='paint2w')
    info = dict(axles=[AF, AR], track=[.604, .612], tyre=R, wide=[1, 1.08], size=[1.43, 1.150, 3.24], tail=[hx, hy, 1.60], head=[ex, ey, -1.44], exhaust=[[0, .225, 1.69]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))
