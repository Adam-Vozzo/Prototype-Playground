"""The art bible's measured rubric on engine captures, through eblib.rubric() (ENGINE.md 6.2).
Owner: debug and capture (assignment 12).

    python3 tools/ecosystem-world/measure.py DIR [--json OUT]       every final still in DIR
    python3 tools/ecosystem-world/measure.py --ref FILE.png --kind low [--title T]
    python3 tools/ecosystem-world/measure.py --still DIR/NAME.png      one still and its json

A still is NAME.png (320 x 180) with NAME.json beside it, written by capture.mjs: its `meta` is
the engine's CaptureMeta (lineY per column, waterMask, bodyMask, carmineMax) and `kind` the value
table row (low, flood, upper, den). Stills whose json has a `view` other than "final" (lights-off,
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


def measure(rgb, kind, title, meta=None):
    """Run eblib.rubric; returns (ok, printed lines)."""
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
        if vis.any():
            ys = int(np.median(line[vis]))
            lift = np.where(vis, ys - line, 0)
            kw.update(ys=ys, water=water, bodies=bodies, lift=lift)
    buf = io.StringIO()
    with redirect_stdout(buf):
        ok = eblib.rubric(srgb, names, kind, title=title, **kw)
    return bool(ok), buf.getvalue().rstrip('\n').split('\n')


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
