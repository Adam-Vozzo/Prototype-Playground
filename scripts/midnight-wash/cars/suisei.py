"""Suisei (comet): a low, wet-pebble wedge from about 1991. Bubble canopy, pop-ups, and tail lamps like two comets meeting in the middle."""
from kit import *
from body import *
from parts import *

AF, AR, R = -1.215, 1.215, .305

def build():
    W = curve((-2.05, .60), (-1.75, .76), (-1.25, .855), (-.45, .838), (.25, .846), (1.15, .880), (1.7, .855), (2.12, .745))
    plan = Outline(W, lambda x: -2.09 + .24 * (abs(x) / .7) ** 2.2, lambda x: 2.14 - .12 * (x / .75) ** 2, .20, .17, .6)
    mid = curve((-2.1, .535), (-1.85, .595), (-1.25, .682), (-.75, .752), (-.45, .782), (.3, .808), (1.1, .850), (1.7, .880), (2.14, .895))
    def H(x, z):
        x = abs(x); return mid(z) - .06 * (x / .85) ** 4 + .088 * bump(z, -1.22, .80) * bump(x, .655, .36) + .066 * bump(z, 1.12, .95) * smooth(.40, .74, x)
    side = curve((.14, .105), (.28, .045), (.44, .008), (.56, 0), (.70, .016), (.86, .075))
    # a hollow drawn into the door behind the front wheel
    def fl(z, y): return .022 * max(bump(z, AF, .55), bump(z, AR, .62)) * smooth(.2, .42, y) - .030 * bump(z, -.42, .62) * bump(y, .43, .26)
    nose = curve((.14, .12), (.24, .03), (.36, .0), (.46, .012), (.56, .07), (.66, .13)); tail = curve((.15, .20), (.32, .07), (.5, .012), (.64, .0), (.84, .035), (.95, .05))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .145), (3.4, .24))(t), lambda t: curve((0, .07), (1, .08), (2, .10), (2.5, .10), (3, .09), (3.6, .03), (5, .02))(t), fl)
    zs = [-1.78, -1.66, -1.55, -1.46, -1.38, -1.3, -1.21, -1.12, -1.04, -.94, -.8, -.6, -.4, -.2, .1, .45, .72, .86, .96, 1.05, 1.13, 1.21, 1.3, 1.38, 1.47, 1.58, 1.72, 1.84]
    s = sh.sides(plan.ts(6, 7, zs, 7, 5), [-1, -.1, 0, .1, .22, .36, .5, .62, .74, .87, 1, 1.25, 1.5, 1.75, 2]); extra = []
    for z in (AF, AR): s, e = arch(s, z, .300, .338); extra.append(e)
    door = rpoly([(-.52, .19), (.44, .19), (.60, .42), (.58, 1.2), (-.42, 1.2), (-.60, .7)], .07); s = cut(s, SIDE, [(rpoly([(-.74, .36), (-.66, .33), (-.60, .50), (-.63, .60), (-.70, .60)], .01), 'gap'), (door, 'paint@1')], where=OUT)
    s = cut(s, SIDE, [(rrect(1.44, .67, 1.55, .78, .02), 'paint@6')], where=OUT); s = cut(s, SIDE, [(sbox(-5, -1, 5, .215), lambda t: 'trim' if t.startswith('paint') else t)])
    s = cut(s, SIDE, [(rrect(-1.80, .43, -1.68, .465, .012), 'amber')], where=OUT)
    # ── nose: a wide mouth, two ducts, slim turn lamps
    mouth = rpoly([(-1, .195), (.33, .195), (.40, .350), (-1, .365)], .035); duct = rpoly([(.47, .20), (.64, .22), (.64, .32), (.47, .335)], .03)
    s = cut(s, FRONT, [(mouth, 'm'), (duct, 'm'), (rpoly([(.45, .425), (.62, .432), (.64, .468), (.45, .462)], .012), 'amber')], where=lambda c, n, t: n[2] < -.15 and c[2] < -1.6)
    s = push(s, 'm', (0, 0, .08), 'gap').retag({'m': 'gap'})
    # ── tail: a black band right across with a comet each side
    band = rpoly([(-1, .675), (.60, .660), (.715, .690), (.715, .80), (.62, .818), (-1, .818)], .03)
    plate_ = rpoly([(-1, .425), (.21, .425), (.24, .60), (-1, .60)], .015)
    s = cut(s, FRONT, [(band, 'band'), (plate_, 'well')], where=BEHIND); s = push(s, 'band', (0, 0, -.014), 'gap'); s = push(s, 'well', (0, 0, -.035), 'paint').retag({'well': 'trim'})
    hx, hy, hr = .622, .740, .060
    comet = Polygon([(-1, .752), (.12, .752), (.36, .768), (hx, hy + hr), (hx, hy - hr), (.40, .712), (.12, .738), (-1, .738)]).union(disc(hx, hy, hr, 30))
    ring_ = disc(hx, hy, hr * .70, 24).difference(disc(hx, hy, hr * .52, 20))
    s = cut(s, FRONT, [(ring_, 'gap'), (comet, 'red'), (rpoly([(.30, .680), (.50, .676), (.53, .694), (.33, .700)], .004), 'amber'), (rpoly([(.12, .684), (.285, .681), (.31, .700), (.12, .716)], .004), 'clear')], where=lambda c, n, t: t == 'band').retag({'band': 'reddark'})
    s = cut(s, FRONT, [(sbox(-1, -1, .52, .315), 'trim')], where=lambda c, n, t: t.startswith('paint') and n[2] > .2 and c[2] > 1.7)
    parts = [s, *extra, floor(plan, .19, (AF, AR), .345)]
    parts.append(sweep(plan, [0, .4, .8, 1, 1.3, 1.6, 2, plan.tz(-1.62)], [(-.08, .0), (.004, -.014), (.018, -.004), (.004, .022), (-.05, .05)], 'trim', y=.145))
    parts.append(sweep(plan, [plan.tz(z) for z in np.linspace(-.85, .85, 7)], [(-.07, -.01), (-.035, -.014), (-.03, .05), (-.075, .085)], 'trim', y=.14))
    # ── bonnet, deck
    base = Outline(curve((-.4, .60), (0, .665), (.6, .672), (1.1, .61), (1.5, .48)), lambda x: -.62 + .30 * (x / .66) ** 2, lambda x: 1.52 - .16 * (x / .5) ** 2, .08, .16)
    top = sh.top([0, .15, .3, .4, .48, .56, .64, .72, .8, .88], [-2.1, -2, -1.88, -1.72, -1.55, -1.4, -1.22, -1.05, -.9, -.7, -.5, -.2, .3, .7, .95, 1.15, 1.35, 1.55, 1.75, 1.95, 2.16], hole=base.polygon(.012).union(sbox(-1, -.6, .25, 1.35)))
    lid = rpoly([(.415, -1.79), (.655, -1.755), (.655, -1.47), (.415, -1.47)], .02); bon = rpoly([(-1, -1.80), (.38, -1.78), (.40, -1.44), (.655, -1.40), (.62, -.32), (-1, -.60)], .02)
    vent = rpoly([(.22, -1.22), (.40, -1.16), (.40, -1.08), (.22, -1.12)], .01)
    top = cut(top, TOP, [(lid, 'hole'), (vent, 'gap'), (bon, 'paint@3'), (rpoly([(-1, 1.50), (.44, 1.40), (.62, 1.62), (.64, 2.3), (-1, 2.3)], .03), 'paint@5')], where=UP); top = push(top, 'hole', (0, -.09, 0), 'gap').retag({'hole': 'gap'}); top = shut(top, (door, 'paint@1')); parts.append(top)
    # ── canopy: everything behind the door is dark glass and black frame, so the roof floats
    roof = Outline(curve((0, .42), (.3, .455), (.65, .42)), lambda x: -.03 + .13 * (x / .45) ** 2, lambda x: .66 - .08 * (x / .45) ** 2, .07, .12)
    Rf = lambda x, z: curve((-.05, 1.158), (.12, 1.196), (.32, 1.212), (.5, 1.200), (.7, 1.160))(z) - .050 * (abs(x) / .46) ** 2.4 + .006 * bump(abs(x), .22, .22)
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .02, Rf, lambda t: .035 if 2 < t < 3 else .04, lambda t: .045)
    wd = rpoly([(-.30, .845), (.08, 1.085), (.16, 1.118), (.42, 1.122), (.52, .858)], .03); wq = rpoly([(.60, .870), (.505, 1.110), (.62, 1.082), (.86, .965), (.88, .885)], .035)
    screen = rpoly([(-1, .805), (.54, .835), (.375, 1.120), (-1, 1.150)], .03); hatch = rpoly([(-1, .955), (.40, .945), (.375, 1.090), (-1, 1.138)], .03)
    black = rpoly([(.46, .7), (.42, 1.16), (.48, 1.30), (2, 1.3), (2, .7)], .002)
    p, g = greenhouse(cab, [-.05, .08, .2, .34, .48, .58, .7], [wd, wq], screen, hatch, xs=(0, .12, .24, .34, .42, .5), extra=[(SIDE, [(black, 'trim')], lambda c, n, t: True)], vs=(0, .12, .26, .4, .55, .7, .85, 1, 1.33, 1.66, 2)); parts += p
    # ── wing on two feet, bent to the deck
    blade = [(-.13, .0), (-.06, .018), (.02, .024), (.03, .016), (-.04, .0), (-.13, -.006)]
    rise = lambda t: .955 + .055 * smooth(3.2, 4.3, t); parts.append(sweep(plan, [3.35, 3.55, 3.75, 4, 4.3, 4.65, 5], blade, 'paint@6', y=rise)); parts.append(rbox((.46, .94, 1.99), (.035, .13, .13), .012, 'paint@6'))
    parts.append(flat(rrect(-.13, -.009, .13, .009, .004), (0, 1.018, 2.172), 'high'))
    X = surface_x(s); parts += [mirror((.745, .815, -.31), (.17, .095, .1), 'paint@7', arm=.03), handle(.42, .715, X(.42, .715), 'trim', .11),
              seat(.34, .44, y=.16, bucket=True, h=.62), rbox((0, .68, -.22), (1.2, .15, .34), .05, 'cabin'), rbox((0, .78, 1.12), (.95, .02, .6), .008, 'cabin'), rbox((0, 1.115, .04), (.19, .05, .02), .015, 'cabin')]
    sym = total(*parts)
    one = total(plate((0, .513, 2.098), '湾岸 33', '13-03', kana='す'), plate((0, .275, -2.10), '湾岸 33', '13-03', n=(0, 0, -1), kana='す', w=.30, h=.14), driver(.34, .44, y=.13, wheel_y=.40), pipe(.46, .235, 2.10, .058, .3),
                wiper((-.38, .800, -.50), (.12, .885, -.40)), wiper((.14, .795, -.55), (.52, .895, -.20)))
    lids = popup(H, lid, (.415, .655), (-1.80, -1.47), raise_=.36)
    slow, fast = wheel(R, .205, .215, 'five', lip=.022, spokes='rim', face='rim')
    info = dict(axles=[AF, AR], track=[.745, .755], tyre=R, wide=[1, 1.14], pop=[round(H(.535, -1.47), 3), -1.47, .36], size=[1.76, 1.22, 4.28], tail=[hx, hy, 2.09], head=[.535, .72, -1.72], exhaust=[[.46, .235, 2.12]])
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), lids=(lids, True), wheel=(slow, False), fast=(fast, False)))
