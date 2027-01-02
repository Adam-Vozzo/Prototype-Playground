"""Tsubame (swallow): a slim drift coupé from about 1999. Lamps like a narrowed eye, a belt line that climbs to a short tail, tail lamps swept like wings, and only the smallest lip to hold it down."""
from kit import *
from body import *
from parts import *

AF, AR, R = -1.255, 1.250, .312
STANCE, TAIL = (0.64, 0.485), (0.6245, 1.58)

def build():
    W = curve((-2.1, .66), (-1.8, .775), (-1.255, .836), (-.4, .812), (.4, .818), (1.25, .850), (1.8, .828), (2.2, .745))
    plan = Outline(W, lambda x: -2.13 + .21 * (abs(x) / .75) ** 1.9, lambda x: 2.20 - .10 * (x / .75) ** 2, .17, .14, .6)
    mid = curve((-2.14, .585), (-1.9, .648), (-1.255, .768), (-.74, .860), (-.3, .892), (.5, .915), (1.25, .948), (1.7, .966), (2.2, .972))
    def H(x, z):     # two creases run up the bonnet from the nose, the wings stand a little over the wheels
        x = abs(x); return mid(z) - .034 * (x / .8) ** 3 + .020 * smooth(.50, .38, x) * smooth(-2.05, -1.5, z) * (1 - smooth(-.95, -.78, z)) + .030 * bump(z, AF - .05, .62) * smooth(.42, .70, x) + .010 * bump(z, AR, .7) * smooth(.5, .75, x)
    side = curve((.14, .070), (.28, .028), (.44, .004), (.56, .0), (.66, .008), (.74, .016), (.95, .066))
    # one sharp line along the flank, climbing to the tail, over a hollow
    edge = lambda z: .19 + .70 * (H(W(z) - .045, z) - .038 - .19)     # along a row of the mesh, or the shade breaks up into steps
    fl = lambda z, y: .026 * max(bump(z, AF, .52), 1.15 * bump(z, AR, .56)) * smooth(.15, .38, y) + .012 * smooth(edge(z) - .11, edge(z), y) * (1 - smooth(edge(z), edge(z) + .035, y)) * smooth(-1.05, -.7, z)
    nose = curve((.13, .05), (.20, .005), (.34, .0), (.46, .012), (.56, .050), (.72, .13)); tail = curve((.16, .13), (.30, .035), (.44, .0), (.56, .010), (.62, .034), (.80, .050), (.90, .030), (.98, .035))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .15), (3.4, .23))(t), lambda t: curve((0, .045), (1, .05), (2, .045), (3, .040), (3.6, .024), (5, .018))(t), fl)
    zs = [-1.86, -1.76, -1.66, -1.57, -1.48, -1.40, -1.33, -1.255, -1.18, -1.10, -1.02, -.93, -.8, -.6, -.3, .1, .5, .74, .86, .95, 1.03, 1.11, 1.18, 1.25, 1.33, 1.41, 1.50, 1.60, 1.72, 1.86]
    s = sh.sides(plan.ts(6, 6, zs, 6, 5), [-1, -.1, 0, .1, .22, .36, .48, .56, .63, .70, .745, .82, .9, 1, 1.35, 1.7, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .306, .345); extra.append(e)
    door = rpoly([(-.62, .20), (.46, .20), (.58, .36), (.60, 1.3), (-.52, 1.3), (-.64, .82)], .045); s = cut(s, SIDE, [(door, 'paint@1')], where=OUT)
    s = cut(s, SIDE, [(rrect(1.44, .79, 1.56, .90, .02), 'paint@6')], where=OUT); s = cut(s, SIDE, [(sbox(-5, -1, 5, .195), lambda t: 'trim' if t.startswith('paint') else t)])
    s = cut(s, SIDE, [(rpoly([(-.93, .50), (-.84, .515), (-.84, .545), (-.93, .53)], .004), 'amber')], where=OUT)
    # ── nose: narrowed eyes that run back into the wings, a thin slot between, a wide mouth under it
    ahead = lambda c, n, t: n[2] < -.10 and c[2] < -1.45
    eye = rpoly([(.385, .520), (.60, .530), (.80, .585), (.845, .745), (.70, .672), (.50, .610), (.375, .575)], .006); slot = rpoly([(-1, .505), (.33, .505), (.325, .560), (-1, .570)], .01); mouth = rpoly([(-1, .185), (.44, .185), (.52, .40), (-1, .425)], .035); duct = rpoly([(.60, .215), (.74, .235), (.735, .36), (.645, .36)], .02)
    s = cut(s, FRONT, [(eye, 'eye'), (slot, 'slot'), (mouth, 'm'), (duct, 'd')], where=ahead); s = push(s, 'eye', (0, 0, .022), 'gap'); s = push(s, 'slot', (0, 0, .05), 'gap'); s = push(s, 'm', (0, 0, .10), 'gap'); s = push(s, 'd', (0, 0, .05), 'gap')
    s = cut(s, FRONT, [(disc(.475, .562, .030, 18), 'head'), (disc(.580, .578, .034, 20), 'head'), (disc(.475, .562, .038, 18), 'gap'), (disc(.580, .578, .043, 20), 'gap'), (rpoly([(.735, .588), (.788, .598), (.826, .712), (.760, .670)], .005), 'amber')], where=lambda c, n, t: t == 'eye')
    s = cut(s, FRONT, [(sbox(-1, .298, .6, .306), 'steel')], where=lambda c, n, t: t == 'm'); s = cut(s, FRONT, [(disc(.68, .295, .030, 14), 'fog')], where=lambda c, n, t: t == 'd').retag({'eye': 'chrome', 'slot': 'gap', 'm': 'gap', 'd': 'gap'})
    # ── tail: a pair of wings, wide at the tips and drawn to a point towards the middle
    wing = rpoly([(.235, .800), (.50, .728), (.78, .690), (.95, .690), (.95, .864), (.74, .864), (.50, .848)], .010); well = rpoly([(-1, .385), (.215, .385), (.255, .60), (-1, .60)], .015)
    back = lambda c, n, t: n[1] < .8 and c[2] > 1.7 and t.startswith('paint'); lens = lambda c, n, t: t == 'w'; yw = (.690, .864); lid = rpoly([(-1, .645), (.17, .645), (.205, .795), (.48, .872), (.60, .985), (-1, .985)], .02)
    s = wrap(s, [(wing, 'w')], [(rpoly([(1.90, yw[1]), (1.945, yw[0]), (9, yw[0]), (9, yw[1])], .004), 'w')], back); s = cut(s, FRONT, [(well, 'well')], where=BEHIND); s = cut(s, FRONT, [(lid, 'paint@5')], where=lambda c, n, t: c[2] > 1.8 and n[2] > .02 and t == 'paint'); s = wrap(s, [(sbox(-1, .6245, 1, .6315), 'gap')], [(sbox(1.60, .6245, 9, .6315), 'gap')], back); s = tray(s, ['w'], .014, 'gap'); s = push(s, 'well', (0, 0, -.03), 'paint').retag({'well': 'trim'})
    upper = rpoly([(.285, .806), (.50, .768), (.80, .748), (.95, .748), (.95, .852), (.735, .852), (.50, .836)], .006); y0, y1 = .702, .736
    s = wrap(s, [(upper, 'red'), (rpoly([(.505, .742), (.645, .715), (.648, .738), (.52, .756)], .004), 'clear'), (rpoly([(.662, .712), (.80, y0), (.95, y0), (.95, y1), (.662, y1)], .003), 'amber')], [(rpoly([(1.915, .852), (1.945, .748), (9, .748), (9, .852)], .004), 'red'), (rpoly([(1.952, y1), (1.960, y0), (9, y0), (9, y1)], .002), 'amber')], lens).retag({'w': 'reddark'})
    s = cut(s, FRONT, [(rpoly([(-1, -1), (.60, -1), (.54, .30), (.30, .335), (-1, .335)], .015), 'trim')], where=lambda c, n, t: t.startswith('paint') and n[2] > .2 and c[2] > 1.75)
    parts = [s, *extra, floor(plan, .18, (AF, AR), .35)]
    parts.append(sweep(plan, [0, .4, .8, 1, 1.25, 1.5, 1.75, 2, plan.tz(-1.67)], [(-.08, .0), (.010, -.014), (.030, -.004), (.008, .022), (-.05, .05)], 'paint@9', y=.130))
    parts.append(sweep(plan, [plan.tz(z) for z in np.linspace(-.86, .86, 6)], [(-.06, -.015), (.000, -.018), (.010, .025), (-.03, .080)], 'paint@8', y=.140))
    # ── bonnet, boot
    base = Outline(curve((-.72, .60), (-.3, .675), (.5, .690), (1.0, .655), (1.55, .545)), lambda x: -.76 + .24 * (x / .68) ** 2, lambda x: 1.56 - .10 * (x / .55) ** 2, .07, .10)
    top = sh.top([0, .15, .28, .40, .46, .55, .64, .72, .78, .84], [-2.14, -2.04, -1.9, -1.72, -1.55, -1.4, -1.255, -1.1, -.95, -.84, -.74, -.5, 0, .5, 1, 1.4, 1.55, 1.7, 1.9, 2.05, 2.2], hole=base.polygon(.012).union(sbox(-1, -.72, .3, 1.42)))
    bon = rpoly([(-1, -2.02), (.33, -1.99), (.44, -1.84), (.70, -1.62), (.685, -.66), (.56, -.66), (-1, -.84)], .02); boot = rpoly([(-1, 1.60), (.55, 1.555), (.635, 1.66), (.66, 2.5), (-1, 2.5)], .02)
    top = cut(top, TOP, [(rpoly([(.14, -.98), (.40, -.93), (.38, -.89), (.14, -.94)], .006), 'gap'), (bon, 'paint@3'), (boot, 'paint@5')], where=UP); parts.append(shut(top, (door, 'paint@1')))
    # ── cabin: a small fast glasshouse, the quarter window kicked up at the back
    roof = Outline(curve((0, .47), (.35, .498), (.8, .470)), lambda x: .00 + .10 * (x / .48) ** 2, lambda x: .78 - .05 * (x / .48) ** 2, .06, .08)
    Rf = lambda x, z: curve((-.05, 1.212), (.12, 1.246), (.36, 1.262), (.62, 1.250), (.84, 1.212))(z) - .038 * (abs(x) / .49) ** 2.3
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .014, Rf, .024, .040)
    wd = rpoly([(-.46, .922), (-.01, 1.158), (.07, 1.184), (.525, 1.188), (.605, .950)], .018); wq = rpoly([(.685, .958), (.615, 1.184), (.78, 1.160), (1.06, 1.036), (1.10, .995), (1.02, .972)], .022)
    screen = rpoly([(-1, .905), (.57, .905), (.418, 1.186), (-1, 1.210)], .025); rear = rpoly([(-1, 1.012), (.475, 1.004), (.408, 1.176), (-1, 1.204)], .03)
    p, g = greenhouse(cab, [-.05, .08, .22, .4, .58, .7, .82], [wd, wq], screen, rear, xs=(0, .15, .3, .4, .5, .6)); parts += p
    # ── the lip: two fingers high, ends turned down onto the wings
    lip = [(-.115, -.006), (-.05, .018), (.014, .030), (.026, .022), (-.02, .004), (-.115, -.016)]
    bl = Outline(lambda z: .655, lambda x: -7, lambda x: 2.165 - .11 * (x / .655) ** 2, .03, .05)
    parts.append(sweep(bl, [3.9, 4, 4.2, 4.4, 4.6, 4.8, 5], lip, 'paint@6', y=lambda t: .962 + .034 * smooth(3.9, 4.25, t))); parts.append(rbox((.42, .975, 2.06), (.035, .05, .08), .008, 'paint@6'))
    parts.append(flat(rrect(-.11, -.006, .11, .006, .003), (0, 1.008, 2.192), 'high'))
    X = surface_x(s); parts += [mirror((.740, .900, -.42), (.17, .100, .1), 'paint@7', arm=.035), handle(.44, .775, X(.44, .775), 'paint@7', .13),
              seat(.35, .36, y=.20, bucket=True, h=.63), rbox((0, .46, 1.0), (1.1, .12, .40), .04, 'seat'), rbox((0, .67, 1.2), (1.1, .40, .11), .05, 'seat', rot=[('x', -.35)]), rbox((0, .74, -.40), (1.25, .18, .36), .05, 'cabin'), rbox((0, .84, 1.36), (1.05, .02, .30), .008, 'cabin'), rbox((0, 1.160, .02), (.19, .05, .02), .015, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .495, 2.176), '湾岸 33', '15-02', kana='つ'), plate((0, .455, -2.150), '湾岸 33', '15-02', n=(0, 0, -1), kana='つ', w=.31, h=.155), driver(.35, .36, y=.18, wheel_y=.43), pipe(.47, .225, 2.20, .062, .34, tilt=.07),
                wiper((-.36, .900, -.72), (.18, .962, -.60)), wiper((.20, .895, -.70), (.56, .965, -.46)))
    slow, fast = wheel(R, .216, .225, 'twin', lip=.030, spokes='rim2', face='rim')
    info = dict(axles=[AF, AR], track=[.735, .748], tyre=R, wide=[1, 1.10], size=[1.74, 1.265, 4.33], tail=[.70, .79, 2.12], head=[.53, .572, -1.98], exhaust=[[.47, .245, 2.22]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))
