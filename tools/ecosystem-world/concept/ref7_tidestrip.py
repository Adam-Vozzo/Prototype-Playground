"""ref-7-tide-strip: r02 Low Beds at five tide heights, low to full flood (RULINGS R3).

The same room as ref6_beds.py, painted by the same render() at five lines, so the one wet
rule (eblib.wet_water) can be seen moving from ref-1's sheet to ref-2's tank as the column
grows. Each panel is 320 x 180; they stand side by side with 4 px ink gutters.

  panel  line   column  tau   the moment
  1      y 155  15 px   0     low slack: the beds bare, the wet band half dried (10 px). = ref-6
  2      y 138  32 px   0.45  ebb, the beds just bared: A, C and D still under, bed B awash;
                              the strings trail flat under the surface; the band 16 px. The
                              tank is half in: its light at W3, and the layers' steps have come
                              up from the bed to about half the column (eblib.tank_steps), as
                              level edges, never as a stipple
  3      y 113  57 px   1     ebb: a tank to the ledge; the player waits on the ledge
  4      y 68   102 px  1     ebb: the ledge under; the player swims for the shaft
  5      flood  beyond  1     full flood: the room is water to the soffit, the shaft to the
                              brim; only the crown pocket keeps air and a line. No band
                              (a line that has stopped rising leaves none). The line is r01's,
                              165 px over the soffit: its skin and S(x) are gone, and the
                              tank's own light counts from the lid (R15), so the far bays keep
                              their bands under a dark lid. Judged on the value table's
                              'deep' row

Every light stops at the line (RULINGS R15): render() cuts every pool at the line and gives each
colony the share of its emitters still in air as a gain (eblib.dry_pool), so the pools dim and go
out as the water climbs. Under the line there is no pool and no wash: the middle values of panels
3 to 5 are the tank's own bands in the far bays between the dark piers and behind the disc, which
is drawn in K1 V1 V2. Panels 3 and 4 are judged on the 'flood6' row (a drowned room whose far
halls are in K, flooded, with its line in the frame); ref-2 keeps the 'flood' row.

Read right to left it is the ebb: the wet band exists only above a falling line. The
bead-strings lie along the beds in air, trail under a shallow surface and stand up off
the beds in deep water. Studs clamp shut where the water reaches them; floats ride the
line; nothing else moves.

Run: python3 ref7_tidestrip.py [--crops DIR]
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import eblib                                            # noqa: E402
from eblib import *          # noqa: E402,F401,F403
import ref6_beds as room     # noqa: E402

NAME = 'ref-7-tide-strip'
GUTTER = 4

PANELS = [
    dict(ys=room.YS_LOW, falling=True, band_h=10, player_at=(56, 144, 'stand'), kind='low'),
    dict(ys=138, falling=True, band_h=16, player_at=(54, 140, 'swim'), kind='low'),
    dict(ys=113, falling=True, band_h=16, player_at=(42, 79, 'stand'), kind='flood6'),
    dict(ys=68, falling=True, band_h=16, player_at=(48, 70, 'swim'), kind='flood6'),
    dict(ys=room.YS_FLOOD, falling=False, band_h=0, player_at=(196, 37, 'swim'), kind='deep'),
]


def strip():
    panels = []
    for i, p in enumerate(PANELS):
        r = room.render(p['ys'], falling=p['falling'], band_h=p['band_h'], player_at=p['player_at'])
        print('panel %d: line y %d, column %d px, tau %.2f' % (
            i + 1, p['ys'], room.BED - (p['ys'] if p['ys'] > room.YS_FLOOD else room.YS_WORLD), float(np.max(r['tau']))))
        if p['ys'] > room.YS_FLOOD:
            rubric(r['out'], r['names'], p['kind'], ys=p['ys'], water=r['under'], bodies=r['bodies'],
                   title='panel %d' % (i + 1))
        else:                                           # full flood: one line, in the crown pocket only
            rubric(r['out'], r['names'], p['kind'], ys=None, title='panel %d (frame)' % (i + 1))
            n, L = r['names'], lstar(r['out'])
            xs = np.nonzero(room.pocket_cols)[0]
            on = np.isin(n[p['ys'], xs], ('W5', 'T1', 'T2')) | r['bodies'][p['ys'], xs]
            free = ~r['bodies'][p['ys'], xs] & ~r['bodies'][p['ys'] + 1, xs]
            dl = (L[p['ys'], xs] - L[p['ys'] + 1, xs])[free]
            t_off = np.char.startswith(n, 'T') & (YI != p['ys'])
            print('   %s pocket line: %d of %d columns, min %.0f L* over beneath, T elsewhere %d px' % (
                'PASS' if on.all() and dl.min() >= 30 and not t_off.any() else 'FAIL', on.sum(), len(xs), dl.min(),
                t_off.sum()))
        panels.append(r['out'])
    sw = W * len(panels) + GUTTER * (len(panels) - 1)
    img = np.zeros((H, sw, 3)) + hexc(PAL['K0'])
    for i, o in enumerate(panels):
        x0 = i * (W + GUTTER)
        img[:, x0:x0 + W] = o
    return img, panels


if __name__ == '__main__':
    img, panels = strip()
    # eblib.save writes NAME.png and NAME@4x.png; it checks the frame size, so it is told the
    # strip's size for this one call
    W0, H0 = eblib.W, eblib.H
    eblib.W, eblib.H = img.shape[1], img.shape[0]
    try:
        eblib.save(img, NAME)
    finally:
        eblib.W, eblib.H = W0, H0
    if '--crops' in sys.argv:
        d = sys.argv[sys.argv.index('--crops') + 1]
        os.makedirs(d, exist_ok=True)
        for i, o in enumerate(panels):
            crop(o, os.path.join(d, 'r7-panel%d.png' % (i + 1)), 0, 0, W, H, 4)
