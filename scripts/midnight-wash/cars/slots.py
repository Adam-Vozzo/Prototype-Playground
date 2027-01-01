"""What each tag is made of: part id for celMaterial (see paint/materials.ts), linear colour, glow. The game can recolour a slot per car."""
SLOTS = {
    # name        part  colour (linear rgb)      glow
    'paint':     (0,  (1, 1, 1),               0),
    'paint2':    (0,  (1, 1, 1),               0),     # lower half of a two-tone; the game gives it its own colour
    'trim':      (3,  (.035, .04, .06),        0),     # black plastic, rubber seals
    'soft':      (3,  (.075, .085, .115),      0),     # grey plastic
    'gap':       (3,  (.008, .009, .02),       0),     # holes and shadows
    'under':     (17, (.012, .014, .028),      0),
    'chrome':    (2,  (.75, .78, .85),         0),
    'glass':     (1,  (.05, .07, .1),          0),
    'red':       (4,  (.75, .05, .04),         0),     # tail lamp, always on at night, brighter when braking
    'reddim':    (11, (.32, .02, .025),        0),     # red reflector, never lit
    'reddark':   (3,  (.12, .008, .014),       0),     # smoked red between lit cells
    'high':      (10, (.6, .04, .04),          0),     # high-mounted brake lamp
    'amberL':    (6,  (.8, .3, .04),           0),
    'amberR':    (7,  (.8, .3, .04),           0),
    'amber':     (6,  (.8, .3, .04),           0),     # becomes amberL / amberR when mirrored
    'clear':     (11, (.62, .66, .72),         0),
    'head':      (5,  (.95, .93, .85),         0),
    'fog':       (5,  (.95, .7, .2),           0),
    'tyre':      (3,  (.052, .056, .080),      0),
    'tyreside':  (3,  (.05, .055, .075),       0),
    'rim':       (8,  (.8, .82, .86),          0),
    'rim2':      (8,  (.16, .17, .2),          0),
    'gold':      (8,  (.62, .40, .16),         0),     # bronze forged wheels
    'paint2w':   (8,  (.80, .78, .70),         0),     # painted steel wheel
    'rimdark':   (3,  (.02, .022, .035),       0),
    'disc':      (8,  (.32, .33, .37),         0),
    'caliper':   (9,  (.6, .06, .04),          0),
    'seat':      (3,  (.05, .06, .1),          0),
    'seat2':     (3,  (.10, .12, .19),         0),     # cloth panel
    'cage':      (9,  (.62, .60, .56),         0),
    'noodle':    (16, (.90, .82, .62),         0),
    'soup':      (16, (.78, .46, .20),         0),     # no ink between it and the noodles
    'pink':      (9,  (.88, .30, .42),         0),
    'nori':      (9,  (.03, .07, .05),         0),
    'leaf':      (9,  (.25, .52, .16),         0),
    'lace':      (9,  (.55, .55, .56),         0),     # white lace seat covers
    'cabin':     (3,  (.02, .024, .042),       0),
    'dash':      (12, (.18, .5, .42),          .1),
    'skin':      (9,  (.72, .46, .34),         0),
    'hair':      (16, (.03, .025, .035),       0),
    'sheen':     (16, (.12, .11, .16),         0),     # where the light catches it
    'shirt':     (9,  (.5, .5, .55),           0),
    'collar':    (9,  (.7, .68, .6),           0),
    'hat':       (9,  (.1, .1, .12),           0),
    'accent':    (9,  (.7, .12, .08),          0),     # ribbons, scarves, headphones
    'hand':      (9,  (.72, .46, .34),         0),     # skin, or gloves
    'plate':     (15, (.85, .86, .82),         0),
    'ink':       (13, (.02, .14, .08),         0),     # print on the plate
    'inkF':      (14, (.02, .12, .07),         0),     # fat figures, for further off
    'inkT':      (15, (.02, .12, .07),         0),     # the same at every distance, for traffic
    'inkKT':     (15, (.02, .02, .03),         0),
    'plateK':    (15, (.85, .62, .08),         0),     # kei cars wear yellow plates
    'inkK':      (13, (.02, .02, .03),         0),
    'inkKF':     (14, (.02, .02, .03),         0),
    'stripe':    (9,  (.75, .07, .06),         0),
    'stripe2':   (9,  (.9, .88, .8),           0),
    'decal':     (9,  (.9, .9, .85),           0),
    'pipe':      (2,  (.55, .56, .6),          0),
    'soot':      (3,  (.006, .006, .01),       0),
    'bumper':    (3,  (.42, .42, .42),         0),     # painted steel bumper
    'crate':     (9,  (.62, .10, .05),         0),
    'letter':    (9,  (.60, .05, .04),         0),     # shop lettering
    'shop':      (9,  (.08, .16, .34),         0),     # painted lettering on lorries and coaches
    'pic1':      (9,  (.07, .22, .46),         0),     # the picture on the decorated lorry's doors
    'pic2':      (9,  (.03, .09, .26),         0),
    'pic3':      (9,  (.16, .20, .42),         0),
    'pic4':      (9,  (.90, .62, .34),         0),
    'tape':      (9,  (.78, .72, .56),         0),     # masking tape
    'kin':       (9,  (1, .70, .20),           .28),   # gold leaf
    'taxi':      (9,  (.90, .58, .06),         0),
    'wood':      (9,  (.3, .17, .08),          0),
    'beacon':    (10, (.55, .05, .05),         0),     # police roof bar: lit with the siren
    'lampW':     (12, (1, .92, .75),           .5),
    'lampR':     (12, (1, .12, .06),           .5),
    'lampG':     (12, (.15, .9, .5),           .45),
    'lampB':     (12, (.25, .45, 1),           .45),
    'lampA':     (12, (1, .5, .08),            .5),
    'lampP':     (12, (.62, .22, 1),           .5),
    'lampC':     (12, (.45, .95, .85),         .5),
    'curtain':   (9,  (.3, .08, .12),          0),
    'steel':     (8,  (.5, .52, .56),          0),
    'box':       (0,  (1, 1, 1),               0),     # lorry box, tinted with its paint
    'cabbage':   (9,  (.40, .58, .24),         0),
    'cabbage2':  (9,  (.22, .42, .16),         0),     # the outer leaves
    'shiba':     (9,  (.68, .36, .13),         0),     # a dog in the back
    'shibaw':    (9,  (.86, .78, .62),         0),
    'neko':      (16, (.86, .40, .10),         0),     # the cat (neko.py): ginger, black, white, its eyes
    'nekok':     (16, (.045, .040, .050),      0),
    'nekow':     (16, (.90, .87, .78),         0),
    'nekoi':     (16, (.74, .82, .22),         .05),
    'reading':   (12, (1, .66, .30),           .10),   # one small light left on
    'noren':     (9,  (.05, .12, .34),         0),     # shop-curtain blue
    'brass':     (2,  (.80, .56, .22),         0),
    'belly':     (9,  (.10, .11, .15),         0),     # the side of a lorry under its box
    'window':    (1,  (.05, .07, .1),          0),     # real see-through glass: drawn in its own pass
}
NAMES = list(SLOTS)
