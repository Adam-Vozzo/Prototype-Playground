"""Kirin (a beast made of other beasts): a hatchback from about 1992 that wears a coupé's face. Flat square lamps in front where the lids should be, a great pane of glass behind, a hoop over the tail and a smoked panel from side to side."""
from kit import *
from body import *
from parts import *

AF, AR, R = -1.235, 1.235, .308
STANCE, TAIL = (0.66, 0.485), (0.598, 1.72)

def build():
    W = curve((-2.15, .70), (-1.85, .785), (-1.235, .828), (-.4, .815), (.4, .818), (1.235, .840), (1.80, .815), (2.18, .750))
    plan = Outline(W, lambda x: -2.17 + .11 * (abs(x) / .75) ** 2.0, lambda x: 2.18 - .10 * (abs(x) / .75) ** 2.0, .14, .15, .6)
    mid = curve((-2.18, .640), (-1.95, .690), (-1.235, .782), (-.76, .850), (-.3, .874), (.5, .890), (1.235, .910), (1.75, .918), (2.2, .905))
    def H(x, z):     # low, flat and long
        x = abs(x); return mid(z) - .034 * (x / .8) ** 3.4 + .018 * bump(z, AF, .70) * smooth(.45, .70, x) + .014 * bump(z, AR, .75) * smooth(.48, .74, x) + .012 * smooth(.34, .44, x) * smooth(-2.0, -1.6, z) * (1 - smooth(-.95, -.78, z))
    side = curve((.15, .070), (.28, .028), (.44, .006), (.56, .0), (.66, .004), (.685, .012), (.90, .060))
    fl = lambda z, y: .020 * max(bump(z, AF, .50), 1.1 * bump(z, AR, .54)) * smooth(.15, .38, y)
    nose = curve((.13, .05), (.22, .008), (.34, .0), (.48, .006), (.525, .028), (.60, .040), (.70, .075)); tail = curve((.16, .13), (.30, .035), (.44, .0), (.580, .004), (.612, .034), (.66, .0398), (.74, .0494), (.82, .059), (.92, .071))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .155), (3.4, .235))(t), lambda t: curve((0, .03), (1, .035), (2, .045), (3, .045), (3.6, .030), (5, .024))(t), fl)
    zs = [-1.88, -1.78, -1.67, -1.57, -1.48, -1.40, -1.32, -1.235, -1.15, -1.07, -.99, -.9, -.78, -.6, -.3, .1, .5, .74, .86, .95, 1.03, 1.10, 1.17, 1.235, 1.31, 1.39, 1.48, 1.58, 1.70, 1.85]
    s = sh.sides(plan.ts(6, 6, zs, 6, 5), [-1, -.1, 0, .1, .22, .36, .48, .58, .66, .73, .80, .9, 1, 1.35, 1.7, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .302, .341, inn=.45); extra.append(e)
    door = rpoly([(-.62, .205), (.50, .205), (.66, .40), (.64, 1.3), (-.50, 1.3), (-.66, .78)], .05); s = cut(s, SIDE, [(door, 'paint@1'), (rrect(1.50, .74, 1.62, .85, .02), 'paint@6')], where=OUT)
    s = cut(s, SIDE, [(rrect(-.94, .595, -.84, .628, .008), 'amber')], where=OUT); s = cut(s, SIDE, [(line([(-5, .668), (5, .668)], .008), 'gap')], where=lambda c, n, t: n[0] > .5 and t.startswith('paint') and abs(c[2]) < 1.9); s = cut(s, SIDE, [(sbox(-5, -1, 5, .205), lambda t: 'trim' if t.startswith('paint') else t)])
    # ── nose, off the other car: flat lamps with a turn lamp at the corner, a grille no deeper than a letterbox
    ahead = lambda c, n, t: n[2] < -.10 and c[2] < -1.75
    eye = rpoly([(.300, .552), (1.2, .552), (1.2, .664), (.320, .668)], .006); slot = rpoly([(-1, .558), (.275, .558), (.292, .655), (-1, .655)], .006); mouth = rpoly([(-1, .210), (.34, .210), (.37, .415), (-1, .415)], .02); fog = rrect(.455, .275, .625, .375, .015)
    s = cut(s, FRONT, [(eye, 'eye'), (slot, 'slot'), (mouth, 'm'), (fog, 'f'), (line([(-1, .508), (1, .508)], .008), 'gap')], where=ahead); s = push(s, 'eye', (0, 0, .018), 'gap'); s = push(s, 'slot', (0, 0, .030), 'gap'); s = push(s, 'm', (0, 0, .09), 'gap'); s = push(s, 'f', (0, 0, .025), 'gap')
    s = cut(s, FRONT, [(rrect(.318, .566, .445, .654, .006), 'head'), (rrect(.462, .566, .588, .654, .006), 'head'), (rrect(.300, .556, .600, .664, .006), 'gap'), (sbox(.604, 0, 2, 2), 'amber')], where=lambda c, n, t: t == 'eye')
    s = cut(s, FRONT, [(sbox(-1, .600, .6, .609), 'steel')], where=lambda c, n, t: t == 'slot'); s = cut(s, FRONT, [(sbox(-1, .305, .6, .314), 'steel')], where=lambda c, n, t: t == 'm'); s = cut(s, FRONT, [(rrect(.475, .292, .605, .358, .01), 'fog')], where=lambda c, n, t: t == 'f').retag({'eye': 'gap', 'slot': 'gap', 'm': 'gap', 'f': 'gap'})
    # ── tail: one smoked panel, three square cells burning at each end of it
    back = lambda c, n, t: n[1] < .8 and c[2] > 1.7 and t.startswith('paint'); y0, y1 = .650, .826; lens = lambda c, n, t: t == 'p'
    well = rpoly([(-1, .405), (.215, .405), (.235, .575), (-1, .575)], .012)
    s = wrap(s, [(rrect(-1, y0, 1.2, y1, .006), 'p')], [(rrect(1.915, y0, 9, y1, .004), 'p')], back); s = cut(s, FRONT, [(well, 'well')], where=BEHIND); s = cut(s, FRONT, [(sbox(-1, .846, 1.2, .852), 'gap')], where=back)
    s = wrap(s, [(sbox(-1, .598, 1.2, .6055), 'gap')], [(sbox(1.62, .598, 9, .6055), 'gap')], back); s = tray(s, ['p'], .012, 'gap'); s = push(s, 'well', (0, 0, -.026), 'paint').retag({'well': 'trim'})
    a, b = y0 + .014, y1 - .014; c_ = (a + b) / 2
    s = wrap(s, [(rrect(.315, a, .452, b, .008), 'red'), (rrect(.466, a, .603, b, .008), 'red'), (rrect(.617, c_ + .006, 1.2, b, .004), 'red'), (rrect(.617, a, 1.2, c_ - .006, .004), 'amber'), (rrect(.205, a, .300, b, .008), 'clear')], [(rrect(1.930, c_ + .006, 9, b, .004), 'red'), (rrect(1.930, a, 9, c_ - .006, .004), 'amber')], lens).retag({'p': 'reddark'})
    s = cut(s, FRONT, [(rpoly([(-1, -1), (.62, -1), (.56, .305), (.30, .335), (-1, .335)], .015), 'trim')], where=lambda c, n, t: t.startswith('paint') and n[2] > .2 and c[2] > 1.75)
    parts = [s, *extra, floor(plan, .185, (AF, AR), .35, inn=.45)]
    parts.append(sweep(plan, [0, .5, 1, 1.25, 1.5, 1.75, 2, plan.tz(-1.69)], [(-.08, .0), (.014, -.014), (.032, -.004), (.008, .026), (-.05, .05)], 'trim', y=.128))
    parts.append(sweep(plan, [plan.tz(z) for z in np.linspace(-.86, .86, 6)], [(-.06, -.015), (.002, -.018), (.010, .025), (-.03, .080)], 'paint@8', y=.142))
    # ── bonnet; no boot, all glass
    base = Outline(curve((-.74, .615), (-.3, .680), (.5, .692), (1.1, .665), (1.90, .560)), lambda x: -.79 + .17 * (x / .68) ** 2, lambda x: 1.97 - .07 * (x / .55) ** 2, .06, .09)
    top = sh.top([0, .15, .28, .36, .46, .55, .64, .72, .80], [-2.18, -2.08, -1.94, -1.75, -1.55, -1.4, -1.235, -1.08, -.95, -.85, -.76, -.5, 0, .5, 1, 1.4, 1.7, 1.85, 1.95, 2.05, 2.2], hole=base.polygon(.012).union(sbox(-1, -.74, .3, 1.8)))
    bon = rpoly([(-1, -2.08), (.64, -2.02), (.69, -.70), (.56, -.72), (-1, -.84)], .015); boot = rpoly([(-1, 1.93), (.50, 1.86), (.585, 1.90), (.60, 2.6), (-1, 2.6)], .015)
    top = cut(top, TOP, [(bon, 'paint@3'), (boot, 'paint@5')], where=UP); parts.append(shut(top, (door, 'paint@1')))
    # ── cabin: a short flat roof and a long fall of glass
    roof = Outline(curve((0, .470), (.3, .492), (.6, .478)), lambda x: -.06 + .09 * (x / .48) ** 2, lambda x: .60 - .03 * (x / .48) ** 2, .05, .07)
    Rf = lambda x, z: curve((-.10, 1.196), (.06, 1.236), (.28, 1.252), (.48, 1.244), (.66, 1.212))(z) - .036 * (abs(x) / .49) ** 2.3
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .014, Rf, lambda t: .022 if t < 3 else .030, .036)
    wd = rpoly([(-.50, .902), (-.09, 1.144), (.00, 1.176), (.43, 1.180), (.60, .922)], .018); wq = rpoly([(.680, .926), (.530, 1.176), (.66, 1.150), (1.14, .975), (1.18, .938)], .020)
    screen = rpoly([(-1, .882), (.585, .882), (.425, 1.176), (-1, 1.200)], .022); rear = rpoly([(-1, .945), (.535, .940), (.432, 1.168), (-1, 1.196)], .025)
    smoke = rpoly([(-1, .80), (.578, .80), (.578, .915), (.462, 1.186), (-1, 1.214)], .010)     # black out to the edges, so all of the back is one pane
    p, g = greenhouse(cab, [-.08, .04, .16, .30, .44, .54, .64], [wd, wq], screen, rear, xs=(0, .15, .3, .4, .5, .6), nr=6, extra=[(FRONT, [(smoke, 'trim')], BAC)]); parts += p
    # ── a hoop over the tail on three feet
    zW = 2.085; foil = [(-.110, .0), (-.055, .022), (.0, .032), (.046, .030), (.046, -.002), (-.02, -.006), (-.110, -.008)]; bl = Outline(lambda z: .700, lambda x: zW - 9, lambda x: zW - .05 * (x / .7) ** 2, .03, .05); yw = 1.072
    parts.append(sweep(bl, [3.96, 4.15, 4.4, 4.7, 5], foil, 'paint@6', y=lambda t: yw - .012 * (1 - smooth(3.96, 4.5, t)))); parts += [rbox((.668, .985, zW - .085), (.042, .175, .120), .012, 'paint@6'), rbox((.0, .985, zW - .035), (.060, .165, .070), .012, 'paint@6')]; parts.append(flat(rrect(-.14, -.008, .14, .008, .003), (0, yw + .014, zW + .0475), 'high'))
    X = surface_x(s); parts += [mirror((.735, .862, -.44), (.17, .100, .1), 'paint@7', arm=.035), handle(.52, .755, X(.52, .755), 'trim', .13),
              seat(.35, .34, y=.19, bucket=True, h=.62), rbox((0, .45, .98), (1.1, .12, .40), .04, 'seat'), rbox((0, .64, 1.16), (1.1, .36, .11), .05, 'seat', rot=[('x', -.4)]), rbox((0, .71, -.40), (1.25, .18, .36), .05, 'cabin'), rbox((0, .80, 1.62), (1.0, .02, .50), .008, 'cabin'), rbox((0, 1.152, -.02), (.19, .05, .02), .015, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .490, 2.166), '湾岸 57', '18-13', kana='き'), plate((0, .452, -2.190), '湾岸 57', '18-13', n=(0, 0, -1), kana='き', w=.30, h=.13), driver(.35, .34, y=.17, wheel_y=.43), pipe(.45, .225, 2.19, .060, .34, tilt=.05),
                wiper((-.36, .872, -.75), (.18, .930, -.63)), wiper((.20, .868, -.73), (.56, .935, -.53)))
    slow, fast = wheel(R, .205, .215, 'mesh', lip=.036, spokes='rim', face='rim')
    info = dict(axles=[AF, AR], track=[.735, .742], tyre=R, wide=[1, 1.10], size=[1.72, 1.255, 4.38], tail=[.56, .735, 2.10], head=[.452, .610, -2.10], exhaust=[[.45, .245, 2.21]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False)))
