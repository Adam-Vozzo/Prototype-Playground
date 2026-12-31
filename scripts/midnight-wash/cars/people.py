"""
Who's driving. Seen from behind for a quarter of an hour, so what counts is the outline: hair, ears, neck, shoulders.
Everyone sits in the same place (origin = the seat, nose towards -z) and comes in pieces the game moves: head, torso, arms with
the hands on the wheel, the wheel itself, and `long` for hair or a scarf that swings behind.
"""
from kit import *

NECK = (0, .60, .035)       # the head turns about this
WHEEL = (0, .43, -.44)      # the middle of the steering wheel, as drawn; the game shifts it to suit the car
TILT = .38

def rings(ys, hw, zf, zb, tag, segs=16, e=.9, about=(0, 0, 0), y0=None):
    """A solid made of level rings: half width, front and back depth as curves of height."""
    a, b = ys[0], ys[-1]
    def F(u, y):
        c, s = math.cos(u), math.sin(u); k = lambda v: math.copysign(abs(v) ** e, v)
        return (hw(y) * k(c), y, (zb(y) if s > 0 else zf(y)) * k(s))
    return grid(F, np.linspace(0, 2 * math.pi, segs + 1), ys, tag, urange=(-9, 9), flip=False).move(about) if a < b else None

def out(s, c=(0, 0, 0)):
    """Make normals face away from c."""
    m = s.P.mean(1) - np.asarray(c, float); return s.flip() if np.einsum('ij,ij->i', m, s.N.mean(1)).sum() < 0 else s

HW = curve((-.128, .010), (-.120, .032), (-.092, .056), (-.045, .074), (.02, .082), (.07, .074), (.108, .048), (.122, .022), (.128, .001))
ZF = curve((-.128, .062), (-.118, .080), (-.09, .088), (-.04, .090), (.03, .094), (.075, .082), (.108, .052), (.126, .012), (.128, .001))
ZB = curve((-.128, -.052), (-.118, -.038), (-.09, .005), (-.045, .062), (.02, .100), (.07, .090), (.108, .054), (.126, .012), (.128, .001))
HEAD = (0, .735, .030); BIG = 1.10

def skull():
    s = out(rings([-.128, -.118, -.09, -.045, 0, .045, .09, .128], HW, ZF, ZB, 'skin', 14))
    ears = total(*[rbox((d * .084, -.006, .014), (.016, .052, .034), .007, 'skin', rot=[('y', d * .35), ('x', -.15)]) for d in (-1, 1)])
    eyes = total(*[flat(rrect(-.010, -.013, .010, .013, .008), (d * .034, .004, -.0935), 'soot', (d * .30, 0, -1)) for d in (-1, 1)]); nose = rbox((0, -.022, -.094), (.016, .022, .018), .006, 'skin')
    return total(s, ears, eyes, nose)

def mop(yl, puff=.016, tag='hair', segs=28, crown=.150, back=0.0, rows=(0, .15, .3, .45, .6, .8, 1), sheen=None):
    """Hair: a cap over the skull ending at height yl(angle); angle 0 = right ear, 90° = back of the head, 270° = brow."""
    wide = curve((-.4, .078), (-.12, .080), (-.045, .083), (.02, .086)); bk = curve((-.4, .086), (-.10, .080), (-.045, .088), (.02, .104)); fr = curve((-.4, .06), (-.10, .086), (.02, .096)); Y = .02
    def F(u, v):
        # a dome down to the ears, then whatever hangs below them
        y1 = yl(u); top = math.pi / 2 if y1 <= Y else math.acos((y1 - Y) / (crown - Y)); c, s = math.cos(u), math.sin(u); p = (puff(u, v) if callable(puff) else puff * min(1, v * 3))
        if y1 <= Y and v > .6: y = Y + (y1 - Y) * (v - .6) / .4; k = 1.0
        else: a = top * (v / .6 if y1 <= Y else v); y = Y + (crown - Y) * math.cos(a); k = math.sin(a) ** .86
        return ((wide(y) + p) * k * math.copysign(abs(c) ** .92, c), y, (((bk(y) if s > 0 else fr(y)) + p) * k + back * max(0, s) * v) * math.copysign(abs(s) ** .92, s))
    if sheen is None: sheen = .062 if tag == 'hair' and crown > .14 else 0
    us = np.linspace(0, 2 * math.pi, segs + 1); g = out(grid(F, us, rows, tag, urange=(-9, 9)), (0, .02, 0))
    # the light lands in a ragged ring round the crown
    if sheen: g = cut(g, FRONT, [(rpoly([(-.3, sheen + .022), (-.055, sheen + .017), (-.045, sheen + .002), (-.03, sheen + .018), (-.012, sheen - .004), (.004, sheen + .016), (.02, sheen + .001), (.036, sheen + .018), (.052, sheen + .003), (.3, sheen + .020), (.3, sheen + .044), (-.3, sheen + .046)], .0005), 'sheen')], where=lambda c, n, t: c[2] > -.03)
    lip = [(np.array(F(a, 1)), np.array(F(b, 1)), None, None) for a, b in zip(us[:-1], us[1:])]
    k = walls([(p, q, np.zeros(3), np.zeros(3)) for p, q, *_ in lip], lambda p, n: np.array([-p[0] * .28, .012, -p[2] * .28]), tag); return total(g, k)
def line_(front, ear, nape, teeth=0.0, n=9):
    """Where the hair stops all the way round, with ragged ends."""
    f = curve((0, ear), (.9, (ear + nape) / 2 - .01), (math.pi / 2, nape)); g = curve((0, ear), (.35, ear * .4 + front * .6), (.8, front), (math.pi / 2, front + .006))
    def yl(u):
        u = u % (2 * math.pi); a = u if u < math.pi / 2 else math.pi - u if u < math.pi else u - math.pi if u < 1.5 * math.pi else 2 * math.pi - u
        return (f(a) if u < math.pi else g(a)) - teeth * (abs((u * n / math.pi) % 1 - .5) * 2)
    return yl
def lock(path, r, tag='hair', segs=5): return tube(path, r, segs, tag, False)
def band(y, h, puff, tag, tilt=0.0):
    ys = [y - h / 2, y + h / 2]; f = lambda c, k: lambda v: c(v) + k; return out(rings(ys, f(HW, puff), f(ZF, puff), f(ZB, puff + .004), tag, 20)).turn('x', tilt)

def torso(tag='shirt', wide=1.0, collar=None):
    hw = curve((.06, .150), (.28, .172), (.44, .196), (.505, .196), (.545, .160), (.585, .078), (.62, .052)); zf = curve((.06, .09), (.3, .115), (.46, .10), (.54, .06), (.60, .036), (.62, .034)); zb = curve((.06, .08), (.3, .10), (.46, .115), (.53, .095), (.59, .066), (.62, .060))
    s = out(rings([.06, .28, .44, .505, .545, .585, .62], lambda y: hw(y) * (1 + (wide - 1) * smooth(.62, .5, y)), zf, zb, tag, 16), (0, .4, 0)).move((0, 0, .035)); neck = tube([(0, .57, .045), (0, .68, .035)], .047, 8, 'skin', False)
    c = total() if not collar else out(rings([.575, .625], lambda y: .064, lambda y: .040, lambda y: .076 + (y - .575) * .3, collar, 14), (0, .6, .03)).move((0, 0, .032)); return total(s, neck, c)

def arms(tag='shirt', wide=1.0, bare=False):
    hand = 'hand'; parts = []; wy, wz = WHEEL[1], WHEEL[2]
    for d in (-1, 1):
        sh = np.array([d * .185 * wide, .488, .035]); el = np.array([d * .262, .315, -.15]); ha = np.array([d * .172, wy + .058, wz + .035]); m = lerp(el, ha, .62)
        parts += [tube([sh, lerp(sh, el, .5) + [d * .012, 0, 0], el, m], [.066 * wide, .060 * wide, .047, .040], 8, tag), tube([m, ha], [.031, .027], 7, 'skin' if bare else hand, False)]
        parts.append(rbox(ha + [0, .008, -.012], (.05, .072, .07), .02, hand, rot=[('z', -d * .5)]))
    return total(*parts)

def helm():
    """The steering wheel: a thin rim, three spokes and a boss."""
    ring = lathe([(-.012, .176), (0, .189), (.012, .176), (0, .163), (-.012, .176)], 22, 'trim', 'z'); sp = [rbox((.085 * math.cos(a), .085 * math.sin(a), .01), (.15, .026, .010), .003, 'chrome', rot=[('z', a)]) for a in (0, math.pi, -math.pi / 2)]
    return total(ring, *sp, lathe([(-.03, .040), (.018, .038), (.024, .02), (.024, 0)], 12, 'trim', 'z'))

def cap_(tag, brim, tall=.150, flat_=False, band_=None, back=False):
    if flat_:       # a uniform cap: a wide flat crown over a stiff band and a shiny peak
        s = lathe([(.045, .098), (.085, .101), (.112, .130), (.132, .126), (.143, .08), (.145, 0)], 20, [band_ or tag, tag, tag, tag, tag], 'y').scale((.98, 1, 1.06)).move((0, 0, .006)).turn('x', .06); return total(s, rbox((0, .050, -.125), (.14, .010, .07), .004, brim, rot=[('x', .35)]))
    s = mop(line_(.052, .040, .012), .013, tag, 20, tall); z = 1 if back else -1; return total(s, rbox((0, .052 if not back else .02, z * .142), (.140, .012, .095), .005, brim, rot=[('x', -.18 * z)]))

W = dict
def person(k):
    """Pieces of one person: head (about HEAD), torso, arms, long."""
    H = [skull()]; L = []; col = 'collar'; tk = {}; ak = {}
    if k == 'you':          # a mess of dark hair, a warm jacket with a pale fleece collar
        H.append(mop(line_(.040, .012, -.056, .026, 8), lambda u, v: .016 * min(1, v * 3) + .012 * v * max(0, math.sin(u)), segs=32))
        for a, y, l, up in ((.12, .060, .058, .012), (.42, .095, .050, .034), (.85, .118, .040, .040), (2.35, .115, .045, .042), (2.80, .080, .058, .022), (3.05, .040, .046, -.006), (.02, .025, .040, -.012)):
            p = np.array([.080 * math.cos(a), y, .100 * math.sin(a)]); q = np.array([math.cos(a), 0, math.sin(a)]); H.append(lock([p, p + q * l * .6 + [0, up * .3, 0], p + q * l + [0, up - .012, 0]], [.024, .015, .002]))
        ak = tk = W(wide=1.04)
    elif k == 'aoi':        # night nurse: a bun with a pencil through it, white collar
        H += [mop(line_(.055, -.02, -.055), .012), lathe([(-.052, 0), (-.04, .036), (0, .054), (.04, .036), (.052, 0)], 12, 'hair', 'y').move((0, .075, .118)), tube([(-.085, .10, .118), (.09, .060, .118)], .0055, 5, 'accent')]
    elif k == 'ogawa': H += [mop(line_(.05, .0, -.055), .008, crown=.12), cap_('hat', 'trim', flat_=True, band_='accent')]; tk = ak = W(wide=1.03)
    elif k in ('rin', 'ran'):       # twins: the same long straight hair, tied on opposite sides
        d = 1 if k == 'rin' else -1; H += [mop(line_(.030, -.05, -.10), .014)]
        L += [lock([(d * .055, .03, .085), (d * .105, .055, .125), (d * .125, -.06, .150), (d * .115, -.22, .150), (d * .095, -.38, .135)], [.018, .036, .044, .036, .004], segs=8), rbox((d * .085, .055, .105), (.045, .045, .045), .012, 'accent')]
        if k == 'ran': H += [lock([(a * .03, .13, .03), (a * .05, .175, .05), (a * .075, .19, .075)], [.02, .012, .002]) for a in (-1, .4)]
    elif k == 'amamiya':    # pale hood up, because it might
        H += [mop(line_(.030, -.115, -.15), lambda u, v: .030 * min(1, v * 3) + .016 * v, 'shirt', 24, .175), mop(line_(.022, -.02, -.02, .02, 7), .016)]
    elif k == 'morita':     # wide straw hat, white hair under it
        H += [mop(line_(.04, -.01, -.07), .008), lathe([(.052, .205), (.058, .206), (.082, .115), (.150, .078), (.160, .05), (.161, 0)], 22, ['hat', 'hat', 'hat', 'hat', 'hat'], 'y').scale((1, 1, 1.05)).turn('x', -.05), lathe([(.083, .117), (.102, .108)], 20, 'accent', 'y').scale((1, 1, 1.05)).turn('x', -.05)]; tk = W(wide=.94); ak = W(wide=.94)
    elif k == 'koto':       # a sharp bob and a black dress shirt
        H.append(mop(line_(.022, -.088, -.082), lambda u, v: .016 * min(1, v * 3) + .016 * v * v, segs=30)); tk = ak = W(wide=.93)
    elif k == 'baku':       # big round hair and bigger headphones
        H.append(mop(line_(.035, -.045, -.085), lambda u, v: .052 * min(1, v * 6), segs=24, crown=.200)); H += [tube([(d * .140 * math.sin(a), .212 * math.cos(a) * 1.0 + .0, .012) for a in np.linspace(-1.5, 1.5, 11) for d in (1,)], .011, 6, 'accent')] + [lathe([(-.018, 0), (-.018, .050), (.016, .054), (.024, .036), (.024, 0)], 14, ['trim', 'trim', 'accent', 'accent'], 'x').scale((d, 1, 1)).move((d * .142, .0, .012)) if d > 0 else lathe([(-.018, 0), (-.018, .050), (.016, .054), (.024, .036), (.024, 0)], 14, ['trim', 'trim', 'accent', 'accent'], 'x').mirror().move((-.142, .0, .012)) for d in (-1, 1)]
    elif k == 'tetsu':      # towel round his head, shoulders like a wardrobe
        H += [mop(line_(.045, .02, -.04), .008), band(.058, .044, .020, 'accent', -.12)] + [rbox((.022 * d, .000, .118), (.022, .075, .010), .004, 'accent', rot=[('z', .35 * d), ('x', -.2)]) for d in (-1, 1)]; tk = ak = W(wide=1.20)
    elif k == 'nami':       # headscarf knotted at the back, ponytail out from under it
        H += [mop(line_(.050, .030, -.02), .015, 'accent', 24), mop(line_(.03, -.02, -.07), .008), rbox((0, -.02, .125), (.05, .03, .03), .01, 'accent')]; L.append(lock([(0, -.02, .12), (0, -.05, .165), (0, -.16, .165), (0, -.27, .14)], [.022, .034, .028, .003], segs=7)); ak = W(bare=True)
    elif k == 'hoshino':    # thinning hair that stands up at the sides, a tweed collar
        H += [mop(line_(.085, -.01, -.075, .02, 8), lambda u, v: .010 + .026 * v * abs(math.cos(u)), crown=.134)] + [lock([(d * .085, .03, .04), (d * .125, .06, .055), (d * .145, .095, .05)], [.026, .016, .002]) for d in (-1, 1)]
    elif k == 'kuroda':     # chauffeur's cap over a silver knot, white gloves
        H += [mop(line_(.05, -.015, -.06), .010, crown=.12), cap_('hat', 'trim', flat_=True, band_='trim'), lathe([(-.034, 0), (-.026, .030), (0, .044), (.026, .030), (.034, 0)], 12, 'hair', 'y').move((0, -.030, .118))]; ak = {}
    elif k == 'yagi':       # a flat cap pushed down, big ears, a gatekeeper's muffler
        H += [mop(line_(.05, .0, -.07), .007, crown=.12), lathe([(.040, .098), (.060, .116), (.108, .112), (.136, .07), (.142, 0)], 18, 'hat', 'y').scale((1, 1, 1.14)).move((0, .004, -.012)).turn('x', .10), rbox((0, .048, -.125), (.13, .014, .07), .005, 'hat', rot=[('x', .2)])] + [rbox((d * .096, -.004, .016), (.018, .070, .046), .008, 'skin', rot=[('y', d * .5)]) for d in (-1, 1)]
        L.append(total(lathe([(-.03, .072), (-.012, .092), (.022, .090), (.036, .066)], 14, 'accent', 'y').scale((1, 1, .95)).move((0, -.142, .0)), lock([(.05, -.14, .085), (.06, -.22, .125), (.065, -.33, .12)], [.03, .036, .030], 'accent', 6)))
    elif k == 'shirakawa':  # long white hair, a white coat with the collar up
        H.append(mop(line_(.030, -.045, -.10), .014)); L.append(lock([(0, .0, .080), (0, -.08, .112), (0, -.20, .135), (0, -.34, .135), (0, -.46, .12)], [.060, .074, .070, .052, .006], segs=9)); tk = W(wide=1.0)
    head = total(*H).scale(BIG).move(HEAD); long_ = total(*L).scale(BIG).move(HEAD) if L else Soup()
    return dict(head=(head, False), torso=(torso(collar=col, **tk), False), arms=(arms(**ak), False), **({'long': (long_, False)} if len(long_) else {}))

PEOPLE = ['you', 'aoi', 'ogawa', 'rin', 'ran', 'amamiya', 'morita', 'koto', 'baku', 'tetsu', 'nami', 'hoshino', 'kuroda', 'yagi', 'shirakawa']

def build(cid):
    g = {f'{k}.{n}': s for k in PEOPLE for n, s in person(k).items()}; g['helm'] = (helm().turn('x', TILT).move(WHEEL), False)
    g['scarf'] = (total(lathe([(-.03, .074), (-.012, .094), (.022, .092), (.036, .068)], 14, 'accent', 'y').move((0, -.142, .0)), lock([(.05, -.14, .085), (.07, -.20, .14), (.075, -.33, .15), (.08, -.44, .13)], [.03, .038, .040, .030], 'accent', 6), lock([(.02, -.14, .09), (.0, -.21, .135), (-.02, -.30, .13)], [.028, .034, .026], 'accent', 6)).scale(BIG).move(HEAD), False)
    # what swings from the mirror, hung from the origin
    cord = lambda y: tube([(0, 0, 0), (0, y, 0)], .003, 3, 'decal', False)
    bag = rpoly([(-.030, 0), (.030, 0), (.030, -.066), (.020, -.080), (-.020, -.080), (-.030, -.066)], .006)
    g['charm'] = (total(cord(-.07), rbox((0, -.115, 0), (.062, .080, .018), .008, 'crate'), rbox((0, -.068, 0), (.042, .018, .016), .006, 'kin'), *[flat(rrect(-.014, -.022, .014, .022, .003), (0, -.118, d * .0105), 'decal', (0, 0, d)) for d in (-1, 1)], *[tube([(x, -.155, 0), (x, -.20, 0)], [.006, .010], 4, 'kin') for x in (-.008, .008)]), False)
    d_ = []
    for x, y, r in ((-.045, -.12, .5), (.04, -.165, -.4)):
        b = rbox((0, 0, 0), (.078, .078, .078), .014, 'stripe'); dots = [flat(disc(a, c, .010, 6), (0, 0, z * .0405), 'decal', (0, 0, z)) for z in (-1, 1) for a, c in ((-.017, -.017), (.017, .017), (0, 0))]
        d_ += [total(b, *dots).turn('y', r).turn('x', .3).move((x, y, 0)), tube([(x, y + .04, 0), (0, 0, 0)], .003, 3, 'decal', False)]
    g['dice'] = (total(*d_), False); return dict(info={}, groups=g)
