"""Two rivals' four-doors. oukan (crown): a long, low, black-tie saloon with lace on the seats. kaku (square): a boxy 1981 saloon with a chin spoiler and hips."""
from kit import *
from body import *
from parts import *

def build(kind):
    vip = kind == 'oukan'
    if vip: L, w, wb, R, h, y0 = 4.92, 1.80, 2.78, .325, 1.375, 0
    else: L, w, wb, R, h, y0 = 4.42, 1.66, 2.55, .295, 1.375, 0
    AF, AR = -wb / 2, wb / 2; zf, zr = -L / 2 + (.03 if vip else -.03), L / 2 + (.03 if vip else -.03); hw = w / 2 - .02
    W = curve((zf, hw - .055), (zf + .35, hw - .012), (AF, hw), (AR, hw), (zr - .35, hw - .01), (zr, hw - .05))
    plan = Outline(W, lambda x: zf + (.05 if vip else .02) * (x / .8) ** 2, lambda x: zr - (.05 if vip else .025) * (x / .8) ** 2, .11 if vip else .06, .10 if vip else .06, .62)
    if vip: mid = curve((zf, .745), (zf + .3, .80), (AF, .86), (-.82, .915), (-.3, .94), (1, .965), (1.7, .985), (zr, .965))
    else: mid = curve((zf, .775), (zf + .3, .80), (AF, .845), (-.75, .895), (-.3, .910), (1, .925), (1.6, .935), (zr, .930))
    H = lambda x, z: mid(z) - (.028 if vip else .014) * (abs(x) / hw) ** 3 + (.014 * smooth(.34, .26, abs(x)) * smooth(zf + .1, zf + .4, z) * (1 - smooth(-1.0, -.85, z)))
    side = curve((.15, .055), (.32, .018), (.52, .0), (.655, .0), (.675, .010), (.95, .036)) if vip else curve((.15, .04), (.4, .006), (.60, .0), (.70, .0), (.72, .014), (.93, .026))
    box_ = lambda z, c, q: smooth(c - q - .06, c - q + .14, z) * (1 - smooth(c + q - .14, c + q + .06, z))
    fl = lambda z, y: (.016 * max(bump(z, AF, .55), bump(z, AR, .55)) if vip else .03 * max(.6 * box_(z, AF, .48), box_(z, AR, .50))) * smooth(.15, .35, y) * (1 - smooth(.62, .70, y))
    nose = curve((.15, .05), (.3, .0), (.50, .0), (.515, .03), (.75, .045)) if vip else curve((.15, .05), (.45, .03), (.62, .0), (.78, .025)); tail = curve((.17, .08), (.32, .0), (.53, .0), (.545, .03), (.96, .06)) if vip else curve((.17, .08), (.4, .02), (.7, .0), (.93, .012))
    sh = Shell(plan, H, lambda y, z: side(y), lambda y, x: nose(y), lambda y, x: tail(y), lambda t: curve((2.7, .15), (3.4, .22))(t), lambda t: .03 if vip else .02, fl)
    wz = lambda c: [c + k for k in (-.57, -.46, -.36, -.26, -.17, -.08, 0, .08, .17, .26, .36, .46, .57)]
    s = sh.sides(plan.ts(4, 5, [zf + .15, *wz(AF), -.5, 0, .4, *[z for z in wz(AR) if z < zr - .25], zr - .2], 5, 5), [-1, -.1, 0, .12, .28, .45, .6, .68, .72, .86, 1, 1.35, 1.7, 2]); extra = []
    ay = R - .01; ar = R + .035
    for z in (AF, AR): s, e = arch(s, z, ay, ar); extra.append(e)
    s = cut(s, SIDE, [(ring(z, ay, ar - .01, ar + .014), 'chrome' if vip else 'paint@4') for z in (AF, AR)], where=OUT)
    b1 = .32 if vip else .24; d1 = rpoly([(-.70, .24), (b1, .24), (b1, 1.3), (-.60, 1.3), (-.70, .85)], .03); d2 = rpoly([(b1 + .02, .24), (AR - .42, .24), (AR - .22, .68), (AR - .20, 1.3), (b1 + .02, 1.3)], .03)
    s = cut(s, SIDE, [(d1, 'paint@1'), (d2, 'paint@2')], where=OUT)
    if vip: s = cut(s, SIDE, [(sbox(-9, .395, 9, .42), 'chrome'), (sbox(-9, -1, 9, .20), 'trim')], where=lambda c, n, t: t.startswith('paint') and n[0] > .3)
    else: s = cut(s, SIDE, [(sbox(-9, .47, 9, .505), 'trim'), (sbox(-9, -1, 9, .22), 'trim')], where=lambda c, n, t: t.startswith('paint') and n[0] > .3)
    # ── nose and tail
    tr = .012; F = lambda c, n, t: n[2] < -.15 and c[2] < zf + .4
    if vip:
        grille = rpoly([(-1, .56), (.30, .56), (.33, .735), (-1, .74)], .015); eye = rpoly([(.36, .60), (.80, .61), (.80, .705), (.37, .715)], .015)
        s = cut(s, FRONT, [(eye, 'eye'), (grille, 'gr'), (rrect(.47, .42, .76, .46, .01), 'amber'), (rrect(-1, .22, .44, .34, .02), 'm')], where=F); s = push(s, 'eye', (0, 0, .015), 'gap'); s = push(s, 'gr', (0, 0, -.018), 'chrome'); s = push(s, 'm', (0, 0, .05), 'gap')
        s = cut(s, FRONT, [(rrect(.39, .618, .575, .695, .01), 'head'), (rrect(.59, .622, .78, .692, .01), 'head')], where=lambda c, n, t: t == 'eye'); s = cut(s, FRONT, [(sbox(i * .042 + .012, .575, i * .042 + .034, .72), 'gap') for i in range(7)], where=lambda c, n, t: t == 'gr').retag({'eye': 'chrome', 'gr': 'chrome', 'm': 'gap'})
    else:
        slot = rrect(-1, .60, .765, .745, .012); s = cut(s, FRONT, [(slot, 'slot'), (rrect(.52, .42, .72, .47, .01), 'amber')], where=F); s = push(s, 'slot', (0, 0, .035), 'gap'); E = [disc(.66, .672, .058, 22), disc(.52, .672, .058, 22)]
        s = cut(s, FRONT, [(e_, 'head') for e_ in E] + [(e_.buffer(.010), 'chrome') for e_ in E] + [(sbox(-1, .632 + i * .038, .43, .640 + i * .038), 'chrome') for i in range(3)], where=lambda c, n, t: t == 'slot').retag({'slot': 'gap'})
    B = lambda c, n, t: n[2] > .15 and c[2] > zr - .4
    if vip:     # one long lamp from side to side, ribbed, in a chrome frame
        fr = rrect(-1, .665, .80, .835, .015); s = cut(s, FRONT, [(fr, 'fr')], where=B); s = push(s, 'fr', (0, 0, -.012), 'chrome')
        cells = [(rrect(-1, .730, .775, .755, .004), 'red'), (rrect(-1, .770, .775, .815, .004), 'red'), (rrect(.52, .685, .64, .715, .004), 'amber'), (rrect(.655, .685, .775, .715, .004), 'red'), (rrect(.39, .685, .505, .715, .004), 'clear'), (rrect(-1, .685, .375, .715, .004), 'reddim')]
    else:       # two square lamps each side with a black bar between
        fr = rrect(-1, .625, .775, .815, .012); s = cut(s, FRONT, [(fr, 'fr')], where=B); s = push(s, 'fr', (0, 0, .015), 'gap'); cells = []
        for x0 in (.585, .385): cells += [(rrect(x0, .645, x0 + .17, .795, .02).difference(rrect(x0 + .04, .685, x0 + .13, .755, .012)), 'red'), (rrect(x0 + .052, .697, x0 + .118, .743, .008), 'amber' if x0 > .5 else 'clear')]
    s = cut(s, FRONT, cells, where=lambda c, n, t: t == 'fr').retag({'fr': 'reddark' if vip else 'gap'})
    if not vip: s = cut(s, FRONT, [(line([(-1, .845), (1, .845)], .008), 'gap')], where=B)
    parts = [s, *extra, floor(plan, .19, (AF, AR), ar)]; fr_ = [0, .5, 1, 1.25, 1.5, 1.75, 2, plan.tz(AF - ar - .04)]; rr = [plan.tz(AR + ar + .04), 3, 3.25, 3.5, 3.75, 4, 4.5, 5]
    if not vip:
        blade = [(-.01, .0), (.04, .0), (.055, .015), (.055, .10), (.04, .115), (-.01, .115)]; parts += [sweep(plan, fr_, blade, 'trim', y=.395), sweep(plan, rr, blade, 'trim', y=.40), sweep(plan, fr_, [(.053, .045), (.060, .047), (.060, .062), (.053, .064)], 'chrome', y=.395), sweep(plan, rr, [(.053, .045), (.060, .047), (.060, .062), (.053, .064)], 'chrome', y=.40)]
        parts.append(sweep(plan, fr_, [(-.08, .0), (.022, -.012), (.036, .0), (.014, .06), (-.015, .20)], 'trim', y=.175))
        parts += [rbox((.33, .335, zf - .04), (.17, .09, .05), .02, 'fog')]
        parts.append(sweep(plan, [3.0, 3.3, 3.6, 4, 4.5, 5], [(-.13, -.012), (-.05, .016), (.012, .050), (.018, .040), (-.012, -.03)], 'trim', y=.925))
    else:
        parts.append(sweep(plan, fr_, [(-.08, .0), (.010, -.012), (.022, .0), (.008, .024), (-.05, .05)], 'paint@9', y=.135)); parts.append(sweep(plan, fr_, [(-.01, .0), (.008, .0), (.008, .018), (-.01, .018)], 'chrome', y=.385)); parts.append(sweep(plan, rr, [(-.01, .0), (.008, .0), (.008, .018), (-.01, .018)], 'chrome', y=.385))
        parts.append(sweep(plan, [plan.tz(z) for z in np.linspace(AF + ar + .03, AR - ar - .03, 6)], [(-.05, -.02), (.004, -.02), (.012, .03), (-.02, .07)], 'paint@9', y=.145))
    # ── bonnet, boot, cabin
    hb = hw - .13; zc = -.82 if vip else -.78; zb = 1.86 if vip else 1.68; r0, r1 = (-.05, 1.17) if vip else (-.14, 1.04); rw = hb - (.17 if vip else .12); up = h - 1.375
    base = Outline(curve((zc, hb - .045), (zc + .6, hb), (.9, hb - .005), (zb, hb - .09)), lambda x: zc + .13 * (x / .68) ** 2, lambda x: zb - .06 * (x / .6) ** 2, .05, .07)
    top = sh.top([0, .24, .32, .5, .66, .76, hw], [zf, zf + .15, zf + .5, -1.2, -.95, -.8, -.6, 0, .8, 1.3, 1.55, 1.7, 2, zr], hole=base.polygon(.012).union(sbox(-1, zc + .04, .3, zb - .15)))
    bon = rpoly([(-1, zf + .06), (hw - .09, zf + .09), (hw - .075, zc + .05), (hb - .1, zc + .01), (-1, zc - .06)], .015); boot = rpoly([(-1, zb + .05), (hb - .08, zb + .02), (hw - .12, zb + .12), (hw - .10, 3), (-1, 3)], .015)
    parts.append(shut(cut(top, TOP, [(bon, 'paint@3'), (boot, 'paint@5')], where=UP), (d1, 'paint@1'), (d2, 'paint@2')))
    roof = Outline(curve((r0, rw - .02), (.4, rw), (r1, rw - .015)), lambda x: r0 + .07 * (x / .5) ** 2, lambda x: r1 - .04 * (x / .5) ** 2, .05, .07)
    Rf = lambda x, z: curve((r0 - .05, 1.325 + up), (r0 + .2, 1.355 + up), (.45, 1.372 + up), (r1 - .15, 1.358 + up), (r1 + .05, 1.325 + up))(z) - .034 * (abs(x) / rw) ** 2.2
    cab = Cabin(base, roof, lambda x, z: H(x, z) - .012, Rf, lambda t: .016 if 2 < t < 3 else .024, lambda t: .034); t = 1.300 + up; b = mid(.2) + .035; A = lambda y: lerp(zc + .13, r0 + .07, (y - b) / (t - b)) + .085; C = lambda y: lerp(zb - .1, r1 - .04, (y - b) / (t - b)) - (.20 if vip else .16)
    w1 = rpoly([(A(b), b), (A(t - .03), t - .025), (A(t) + .04, t), (b1 - .035, t), (b1 - .025, b)], .012); w2 = rpoly([(b1 + .045, b), (b1 + .035, t), (.92 if vip else .80, t), (1.02 if vip else .88, b + .02), (1.0 if vip else .86, b)], .012); w3 = rpoly([(1.06 if vip else .92, b), (.96 if vip else .84, t), (C(t) - .02, t - .005), (C(b + .05), b + .06), (C(b), b)], .02)
    screen = rpoly([(-1, b - .01), (hb - .075, b - .015), (rw - .065, t + .005), (-1, t + .022)], .02); rear = rpoly([(-1, b + .065), (hb - .16, b + .06), (rw - .075, t - .002), (-1, t + .016)], .03)
    p, g = greenhouse(cab, [r0 - .05, r0 + .1, .2, .45, .7, r1 - .06, r1 + .06], [w1, w2, w3], screen, rear, extra=[(SIDE, [(d1, 'paint@1'), (d2.intersection(sbox(-9, 0, 1.04 if vip else .90, 9)), 'paint@2')], FLA)], seals='chrome' if vip else 'trim', seal=.010 if vip else .013); parts += p
    X = surface_x(s)
    parts += [mirror((hw - .035, b - .02, A(b) + .02), (.17, .11, .1) if vip else (.15, .10, .08), 'paint@7' if vip else 'trim', arm=.03), handle(b1 - .10, .78, X(b1 - .10, .78), 'chrome' if vip else 'trim', .14), handle(AR - .52, .80, X(AR - .52, .80), 'chrome' if vip else 'trim', .14),
              seat(.37, .22, y=.24, bucket=False, h=.62, tag='lace' if vip else 'seat'), rbox((0, .48, 1.0), (1.25, .14, .48), .05, 'lace' if vip else 'seat'), rbox((0, .74, 1.27), (1.25, .46, .13), .06, 'lace' if vip else 'seat', rot=[('x', -.3)]), rbox((0, .80, zc + .30), (1.35, .2, .34), .05, 'cabin'), rbox((0, b - .02, 1.42 if vip else 1.28), (1.15, .02, .34), .008, 'cabin'), rbox((0, t - .025, r0 + .02), (.2, .055, .02), .015, 'cabin')]
    sym = total(*parts); num, kana = ('20-02', 'わ') if vip else ('42-42', 'さ'); py = .47 if vip else .455
    one = total(plate((0, py if vip else .30, zr + .006), '湾岸 33' if vip else '湾岸 55', num, kana=kana), plate((0, .45, zf - (.006 if vip else .066)), '湾岸 33' if vip else '湾岸 55', num, n=(0, 0, -1), kana=kana, w=.30, h=.14), driver(.37, .22, y=.23, wheel_y=.43, hair='bun' if vip else 'cap'),
                pipe(-.50, .21, zr + .03, .036), *([pipe(.50, .21, zr + .03, .036)] if vip else []), wiper((-.34, b - .035, zc - .02), (.22, b + .02, zc + .12)), wiper((.24, b - .038, zc + .0), (.60, b + .02, zc + .20)))
    slow, fast = wheel(R, .215 if vip else .182, .22 if vip else .19, 'mesh' if vip else 'twin', lip=.05 if vip else .025, spokes='rim')
    info = dict(axles=[AF, AR], track=[hw - .105, hw - .10], tyre=R, wide=[1, 1.05], size=[w, h, L], tail=[.66, .775 if vip else .72, zr], head=[.60, .66, zf], exhaust=[[-.50, .21, zr + .05]] + ([[.50, .21, zr + .05]] if vip else []))
    rests = dict(rests=(rbox((.33, 1.06, 1.34), (.22, .14, .06), .025, 'lace', rot=[('x', -.2)]), True)) if vip else {}     # the back seat's headrests: off, when a cat lives there (cars/hero.ts)
    return dict(info=info, groups=dict(body=(sym, True), one=(one, False), glass=(g, True), wheel=(slow, False), fast=(fast, False), **rests))
