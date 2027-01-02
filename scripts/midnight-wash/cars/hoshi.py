"""Hoshi (star): what 1967 thought a spaceship would be. A thin flat body drawn with one line from nose to tail, a tail like a boat, a house of glass, and every lamp cut in two by a chrome bumper."""
from kit import *
from body import *
from parts import *
from box import *

AF, AR, R = -1.12, 1.06, .296
STANCE, TAIL = (.96, .440), (.400, 1.20)

def build():
    W = curve((-2.05, .630), (-1.7, .735), (-1.12, .770), (-.2, .776), (.8, .780), (1.4, .766), (1.8, .728), (2.14, .650))
    plan = Outline(W, lambda x: -2.05 + .15 * (abs(x) / .7) ** 2.3, lambda x: 2.12 - .10 * (x / .7) ** 2, .20, .15, .65)
    mid = curve((-2.08, .598), (-1.85, .645), (-1.5, .688), (-1.0, .738), (-.55, .778), (0, .794), (.8, .806), (1.3, .806), (1.7, .788), (2.14, .740))
    def H(x, z):     # almost flat, its edges folded up a finger's width
        x = abs(x); return mid(z) + .016 * bump(x, .64, .16) * smooth(-2.0, -1.5, z) - .030 * smooth(.66, .80, x)
    shoulder = lambda z: H(W(z) - .035, z) - .030; edge = lambda z: .20 + .80 * (shoulder(z) - .20)
    fl = lambda z, y: .022 * smooth(edge(z) - .13, edge(z), y) * (1 - smooth(edge(z), edge(z) + .035, y)) * smooth(-1.95, -1.4, z) + .010 * max(bump(z, AF, .5), bump(z, AR, .5)) * smooth(.15, .35, y)
    side = curve((.15, .085), (.28, .038), (.42, .012), (.54, .010), (.62, .018), (.80, .050))
    nose = curve((.15, .14), (.26, .05), (.38, .010), (.50, .0), (.56, .018), (.66, .070)); tail = curve((.16, .26), (.28, .13), (.42, .04), (.56, .0), (.64, .006), (.76, .030))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.6, .15), (3.2, .22))(t), lambda t: curve((0, .03), (2, .035), (3, .035), (3.6, .024), (5, .020))(t), fl)
    zs = [-1.80, -1.68, -1.57, -1.47, -1.38, -1.30, -1.21, -1.12, -1.03, -.94, -.86, -.77, -.66, -.45, -.1, .25, .5, .62, .71, .80, .88, .97, 1.06, 1.15, 1.24, 1.32, 1.41, 1.52, 1.66, 1.84]
    s = sh.sides(plan.ts(6, 6, zs, 6, 5), [-1, -.1, 0, .12, .25, .38, .50, .62, .72, .80, .86, .93, 1, 1.35, 1.7, 2]); extra = []
    for z, f in ((AF, 1.0), (AR, .86)): s, e = arch(s, z, .290, .330, inn=.43, flat_=f); extra.append(e)     # the back wheels wear their arch like a lowered eyelid
    door = rpoly([(-.44, .215), (.46, .215), (.60, .45), (.60, 1.3), (-.36, 1.3), (-.47, .68)], .05); vent = [rpoly([(-.70 + i * .07, .47), (-.665 + i * .07, .47), (-.645 + i * .07, .60), (-.68 + i * .07, .60)], .008) for i in range(2)]
    s = cut(s, SIDE, [(door, 'paint@1'), *[(v, 'chrome') for v in vent], (disc(1.50, .655, .046, 20), 'paint@6')], where=OUT)
    s = cut(s, SIDE, [(sbox(-5, -1, 5, .215), lambda t: 'trim' if t.startswith('paint') else t), (sbox(-.79, .232, .72, .250), lambda t: 'chrome' if t.startswith('paint') else t)], where=OUT)
    # ── nose: lamps under clear lids, a smile below the bumper, and the bumper through the middle of it all
    ahead = lambda c, n, t: n[2] < -.05 and c[2] < -1.5 and n[1] < .93
    eye = rpoly([(.400, .505), (.600, .515), (.655, .580), (.620, .655), (.430, .650), (.385, .575)], .040); low = rrect(.405, .385, .625, .445, .026); smile = rpoly([(-1, .235), (.34, .235), (.400, .290), (.360, .360), (-1, .365)], .035)
    s = cut(s, FRONT, [(eye, 'eye'), (eye.buffer(.010), 'chrome'), (low, 'low'), (low.buffer(.008), 'chrome'), (smile, 'm'), (smile.buffer(.009), 'chrome')], where=ahead); s = push(s, 'm', (0, 0, .07), 'gap'); s = push(s, 'eye', (0, 0, .018), 'gap'); s = push(s, 'low', (0, 0, .008), 'gap')
    s = cut(s, FRONT, [(disc(.520, .580, .055, 26), 'head'), (disc(.520, .580, .066, 26), 'chrome')], where=lambda c, n, t: t == 'eye'); s = cut(s, FRONT, [(sbox(.520, 0, 1, 1), 'amber')], where=lambda c, n, t: t == 'low'); s = cut(s, FRONT, [(sbox(-1, .262 + i * .030, 1, .270 + i * .030), 'chrome') for i in range(3)], where=lambda c, n, t: t == 'm').retag({'eye': 'clear', 'low': 'fog', 'm': 'gap'})
    # ── tail: an oval each side, sliced across the middle: fire above, amber and white below
    aft = lambda c, n, t: n[2] > .12 and c[2] > 1.7 and t.startswith('paint'); ov = rrect(.300, .500, .625, .705, .075)
    s = cut(s, FRONT, [(ov, 'ov'), (ov.buffer(.011), 'chrome'), (rrect(-1, .440, .195, .590, .02), 'well')], where=aft); s = push(s, 'ov', (0, 0, -.008), 'gap'); s = push(s, 'well', (0, 0, -.018), 'chrome').retag({'well': 'trim'})
    ins = ov.buffer(-.010); s = cut(s, FRONT, [(ins.intersection(sbox(0, .626, 1, 1)), 'red'), (ins.intersection(sbox(0, 0, .395, .574)), 'clear'), (ins.intersection(sbox(.403, 0, 1, .574)), 'red')], where=lambda c, n, t: t == 'ov').retag({'ov': 'gap'})
    parts = [s, *extra, floor(plan, .19, (AF, AR), .34, inn=.43)]
    bar = [(-.03, .0), (.022, .002), (.036, .012), (.036, .030), (.022, .040), (-.03, .042)]
    parts += [sweep(plan, [0, .5, 1, 1.25, 1.5, 1.75, 2, plan.tz(-1.66)], bar, 'chrome', y=.458), sweep(plan, [plan.tz(1.70), 3, 3.25, 3.5, 3.75, 4, 4.5, 5], bar, 'chrome', y=.580)]
    parts += [rbox((.235, .482, -2.065), (.040, .105, .045), .014, 'chrome'), rbox((.255, .598, 2.135), (.040, .105, .045), .014, 'chrome')]
    parts.append(sweep(plan, [0, .5, 1, 1.3, 1.6, 2, plan.tz(-1.54)], [(-.08, .0), (-.016, -.008), (.0, .002), (-.014, .022), (-.07, .04)], 'trim', y=.150))
    # ── bonnet with a scoop like a nostril, and a boot as long as the bonnet
    base = Outline(curve((-.52, .590), (-.1, .644), (.5, .650), (1.02, .590)), lambda x: -.52 + .20 * (x / .62) ** 2, lambda x: 1.02 - .10 * (x / .6) ** 2, .07, .12)
    top = sh.top([0, .14, .28, .40, .50, .58, .64, .70, .78], [-2.08, -1.96, -1.84, -1.66, -1.47, -1.3, -1.12, -.94, -.76, -.58, -.4, -.1, .4, .9, 1.1, 1.3, 1.5, 1.7, 1.9, 2.04, 2.14], hole=base.polygon(.012).union(sbox(-1, -.46, .3, .85)))
    bon = rpoly([(-1, -1.84), (.38, -1.80), (.56, -1.55), (.60, -.60), (.52, -.52), (-1, -.64)], .04); boot = rpoly([(-1, 1.16), (.46, 1.12), (.56, 1.20), (.52, 1.96), (-1, 1.99)], .03)
    top = cut(top, TOP, [(rpoly([(.16, -.74), (.42, -.70), (.42, -.665), (.16, -.705)], .005), 'gap'), (rpoly([(.30, 1.28), (.42, 1.28), (.42, 1.50), (.30, 1.50)], .01), 'vent'), (bon, 'paint@3'), (boot, 'paint@5')], where=UP); top = cut(top, TOP, [(sbox(-1, 1.30 + i * .045, 1, 1.322 + i * .045), 'gap') for i in range(5)], where=lambda c, n, t: t == 'vent').retag({'vent': 'paint@5'}); parts.append(shut(top, (door, 'paint@1')))
    # ── the glass house: pillars like pencils, a back window that wraps round to the sides
    roof = Outline(curve((0, .435), (.35, .462), (.72, .440)), lambda x: -.02 + .10 * (x / .45) ** 2, lambda x: .68 - .05 * (x / .45) ** 2, .06, .09)
    Rf = lambda x, z: curve((-.06, 1.128), (.10, 1.158), (.34, 1.172), (.56, 1.164), (.72, 1.136))(z) - .034 * (abs(x) / .46) ** 2.4
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .012, Rf, lambda t: .030 if 2 < t < 3 else .034, lambda t: .032)
    wd = rpoly([(-.315, .826), (.015, 1.080), (.075, 1.104), (.520, 1.108), (.560, .838)], .020); wq = rpoly([(.595, .840), (.555, 1.106), (.640, 1.096), (.875, .880), (.860, .842)], .020)
    screen = rpoly([(-1, .815), (.560, .822), (.408, 1.104), (-1, 1.126)], .03); rear = rpoly([(-1, .868), (.555, .862), (.418, 1.098), (-1, 1.120)], .035)
    p, g = greenhouse(cab, [-.04, .08, .2, .34, .48, .58, .68], [wd, wq], screen, rear, xs=(0, .12, .24, .34, .41, .47), seals='chrome', seal=.009); parts += p
    X = surface_x(s); m = total(lathe([(-.05, .0), (-.045, .028), (-.01, .046), (.03, .050), (.034, .044)], 16, 'chrome', 'z'), lathe([(.034, .044), (.034, 0)], 16, 'glass', 'z', smooth_=False), tube([(0, -.03, -.01), (0, -.12, .01)], .011, 5, 'chrome'), lathe([(0, .028), (.014, .020), (.018, 0)], 10, 'chrome', 'y').move((0, -.125, .01))).move((.655, .868, -.98)); parts.append(m)
    parts += [handle(.38, .665, X(.38, .665) - .004, 'chrome', .12), seat(.32, .30, y=.13, bucket=True, h=.56), rbox((0, .685, -.24), (1.18, .13, .26), .04, 'cabin'), rbox((0, .50, .80), (1.1, .40, .28), .04, 'cabin'), rbox((0, .735, .86), (1.02, .02, .22), .008, 'cabin'), rbox((0, 1.085, .03), (.15, .038, .018), .012, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .486, 2.108), '湾岸 3', '05-30', kana='ほ'), plate((0, .310, -2.095), '湾岸 3', '05-30', n=(0, 0, -1), kana='ほ', w=.29, h=.145), driver(.32, .30, y=.135, wheel_y=.38), pipe(.34, .235, 2.06, .040),
                wiper((-.30, .790, -.52), (.16, .850, -.40)), wiper((.18, .790, -.50), (.52, .850, -.28)))
    slow, fast = wheel(R, .186, .175, 'moon', lip=.012, spokes='rim', face='rim')
    info = dict(axles=[AF, AR], track=[.690, .686], tyre=R, wide=[1, 1.02], size=[1.60, 1.175, 4.17], tail=[.505, .660, 2.08], head=[.520, .580, -1.94], exhaust=[[.34, .235, 2.08]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))
