"""The art bible's measured rubric on engine captures, through eblib.rubric() (ENGINE.md 6.2).
Owner: debug and capture (assignment 12).

    python3 tools/ecosystem-world/measure.py DIR [--json OUT]       every final still in DIR
    python3 tools/ecosystem-world/measure.py --ref FILE.png --kind low [--title T]
    python3 tools/ecosystem-world/measure.py --still DIR/NAME.png      one still and its json

A still is NAME.png (320 x 180) with NAME.json beside it, written by capture.mjs: its `meta` is
the engine's CaptureMeta (lineY per column, waterMask, bodyMask, carmineMax) and `kind` the value
table row (low, flood, deep, upper, den: eblib.VALUE_TABLE, art bible section 3).

Deep flood (bible section 3's row, ref-7 panel 5): a bottom-row room at full flood, its line in
the room above, is measured on the 'deep' row, not on ref-2's lit tank. capture.mjs writes such a
still as 'flood'; measure() reads a bottom-row ('drowned') still as 'deep' when the line is
above the frame over at least DEEP_SHARE of the columns that have water (only crown pockets keep a line in the frame). An
explicit 'deep' in the json or on --kind is taken as given. Stills whose json has a `view` other than "final" (lights-off,
debug views) are listed but not measured. Pixels are named by exact palette match; any other
colour is "??" and fails "palette only".

The line checks need one row: the median of the columns whose line is inside the frame, with
eblib's `lift` carrying each column's own row. Columns whose line is above the frame (under water
from the top) count as bodies, so they do not read as gaps in the line. A reference frame is
measured without masks (ys None): palette, value table, emitters, carmine, E runs.

Exit code 0 when every measured still passes, 1 otherwise.
"""
import base64
import io
import json
import os
import sys
from contextlib import redirect_stdout

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, 'concept'))
import eblib  # noqa: E402

LINE_NONE, LINE_ABOVE = 32767, -32768
DEEP_SHARE = 0.5           # share of the water columns whose line is above the frame: deep flood
W, H = eblib.W, eblib.H
_PAL = {tuple(int(c * 255 + 0.5) for c in eblib.hexc(v)): k for k, v in eblib.PAL.items()}


def load_rgb(path):
    im = Image.open(path).convert('RGB')
    if im.size != (W, H):
        raise ValueError('%s is %dx%d, not %dx%d' % (path, im.size[0], im.size[1], W, H))
    return np.asarray(im).astype(np.int64)


def names_of(rgb):
    key = (rgb[..., 0] << 16) | (rgb[..., 1] << 8) | rgb[..., 2]
    names = np.full((H, W), '??', dtype='<U2')
    for (r, g, b), n in _PAL.items():
        names[key == ((r << 16) | (g << 8) | b)] = n
    return names


def mask_of(data_url):
    raw = base64.b64decode(data_url.split(',', 1)[1])
    a = np.asarray(Image.open(io.BytesIO(raw)).convert('L'))
    return a > 127


def kind_of(kind, meta):
    """The value row for a still: 'flood' becomes 'deep' when the line has left the frame
    (bible section 3's deep-flood row)."""
    if kind != 'flood' or meta is None or meta.get('biome') != 'drowned':     # the bottom row only
        return kind
    line = np.asarray(meta['lineY'], dtype=np.int64)
    wet = line != LINE_NONE
    if wet.any() and (line[wet] == LINE_ABOVE).mean() >= DEEP_SHARE:
        return 'deep'
    return kind


def measure(rgb, kind, title, meta=None):
    """Run eblib.rubric; returns (ok, printed lines)."""
    kind = kind_of(kind, meta)
    srgb = rgb.astype(np.float64) / 255.0
    names = names_of(rgb)
    kw = {}
    if meta is not None:
        line = np.asarray(meta['lineY'], dtype=np.int64)
        vis = (line >= 0) & (line < H)
        water = mask_of(meta['waterMask'])
        bodies = mask_of(meta['bodyMask'])
        above_cols = line == LINE_ABOVE
        bodies = bodies | (above_cols[None, :] & np.ones((H, 1), bool))
        kw['c2_max'] = int(meta.get('carmineMax', 16))
        if kind == 'deep':
            return measure_deep(rgb, srgb, names, title, line, vis, bodies, kw['c2_max'])
        if vis.any():
            ys = int(np.median(line[vis]))
            lift = np.where(vis, ys - line, 0)
            kw.update(ys=ys, water=water, bodies=bodies, lift=lift)
    buf = io.StringIO()
    with redirect_stdout(buf):
        ok = eblib.rubric(srgb, names, kind, title=title, **kw)
    return bool(ok), buf.getvalue().rstrip('\n').split('\n')


def measure_deep(rgb, srgb, names, title, line, vis, bodies, c2_max):
    """Deep flood as ref7_tidestrip.py measures its panel 5: the frame checks on the 'deep' row
    without masks (the water above the pocket lines is under a line overhead, not over one), then
    the crown pockets' line: every pocket column W5/T1/T2 or a body on its row, at least 30 L* over
    the row beneath where nothing stands in it, and no T off the line."""
    buf = io.StringIO()
    with redirect_stdout(buf):
        ok = eblib.rubric(srgb, names, 'deep', title=title, c2_max=c2_max)
    lines = buf.getvalue().rstrip('\n').split('\n')
    xs = np.nonzero(vis)[0]
    if len(xs):
        L = eblib.lstar(srgb)
        row = line[xs]
        on = np.isin(names[row, xs], ('W5', 'T1', 'T2')) | bodies[row, xs]
        below = np.minimum(row + 1, H - 1)
        free = ~bodies[row, xs] & ~bodies[below, xs]
        dl = (L[row, xs] - L[below, xs])[free]
        yi = np.arange(H)[:, None]
        t_off = np.char.startswith(names, 'T') & ~((yi == line[None, :]) & vis[None, :])
        pocket_ok = bool(on.all() and (dl.size == 0 or dl.min() >= 30) and not t_off.any())
        lines.insert(-1, '   %s pocket line                   %d of %d columns, min %.0f L* over beneath, T elsewhere %d px'
                     % ('PASS' if pocket_ok else 'FAIL', on.sum(), len(xs), dl.min() if dl.size else 0, t_off.sum()))
        if not pocket_ok and ok:
            ok = False
            lines[-1] = '   SOME CHECKS FAIL'
    return bool(ok), lines


def main(argv):
    if '--ref' in argv:
        path = argv[argv.index('--ref') + 1]
        kind = argv[argv.index('--kind') + 1] if '--kind' in argv else 'low'
        title = argv[argv.index('--title') + 1] if '--title' in argv else os.path.basename(path)
        ok, lines = measure(load_rgb(path), kind, title)
        print('\n'.join(lines))
        return 0 if ok else 1
    if '--still' in argv:
        path = argv[argv.index('--still') + 1]
        with open(path[:-4] + '.json') as fh:
            info = json.load(fh)
        ok, lines = measure(load_rgb(path), info.get('kind', 'low'), os.path.basename(path)[:-4], info['meta'])
        print('\n'.join(lines))
        return 0 if ok else 1
    args = [a for a in argv if not a.startswith('--')]
    out_json = argv[argv.index('--json') + 1] if '--json' in argv else None
    if out_json in args:
        args.remove(out_json)
    if not args:
        print(__doc__)
        return 2
    d = args[0]
    results, all_ok = [], True
    for f in sorted(os.listdir(d)):
        if not f.endswith('.json') or f in ('summary.json', 'rubric.json', 'bench.json'):
            continue
        base = f[:-5]
        png = os.path.join(d, base + '.png')
        if not os.path.exists(png):
            continue
        with open(os.path.join(d, f)) as fh:
            info = json.load(fh)
        if 'meta' not in info:
            continue
        if info.get('view', 'final') != 'final':
            print('rubric: %s (%s view: not measured)' % (base, info.get('view')))
            continue
        ok, lines = measure(load_rgb(png), info.get('kind', 'low'), base, info['meta'])
        print('\n'.join(lines))
        all_ok &= ok
        results.append({'still': base, 'kind': info.get('kind'), 'ok': ok,
                        'checks': [ln.strip() for ln in lines[1:-1]]})
    if out_json:
        with open(out_json, 'w') as fh:
            json.dump({'ok': all_ok, 'stills': results}, fh, indent=1)
    print('measure: %d stills, %d pass, %d fail' % (len(results), sum(r['ok'] for r in results),
                                                     sum(not r['ok'] for r in results)))
    return 0 if all_ok else 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
