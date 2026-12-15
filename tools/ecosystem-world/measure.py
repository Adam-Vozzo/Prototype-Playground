"""The art bible's measured rubric on engine captures, through eblib.rubric() (ENGINE.md 6.2).
Owner: debug and capture (assignment 12).

    python3 tools/ecosystem-world/measure.py DIR [--json OUT]       every final still in DIR
    python3 tools/ecosystem-world/measure.py --ref FILE.png --kind low [--title T] [--c2 48]
    python3 tools/ecosystem-world/measure.py --still DIR/NAME.png      one still and its json
    python3 tools/ecosystem-world/measure.py --refcheck [--out FILE]   measure.py against eblib on every reference

A still is NAME.png (320 x 180) with NAME.json beside it, written by capture.mjs: its `meta` is
the engine's CaptureMeta (lineY per column, waterMask, bodyMask, carmineMax) and `kind` the value
table row (low, flood, flood6, deep, upper, den: eblib.VALUE_TABLE, art bible section 3).

Round 3: the table was derived again from the references repainted under R15 (no pool and no wash
under the line). 'flood' is ref-2's row (r12 and the tidal rooms at high tide); 'flood6' is new, a
drowned room whose room file names `light ref-6` (r02, r22, r32: far halls in K), flooded with its
line in the frame (ref-7 panels 3 and 4): capture.mjs writes such a still as 'flood' and measure()
reads it as 'flood6'.

Deep flood (bible section 3's row, ref-7 panel 5): a bottom-row room at full flood, its line in
the room above, is measured on the 'deep' row, not on ref-2's lit tank. capture.mjs writes such a
still as 'flood'; measure() reads a bottom-row ('drowned') still as 'deep' when the line is
above the frame over at least DEEP_SHARE of the columns that have water (only crown pockets keep a line in the frame)
and no lit band shows (R15: a tank lit from its lid is ref-2's picture and stays on the flood row). A
tidal still on the flood row whose line has not yet risen into the frame is measured as 'low' (R15).
A 'den' still whose meta has a denMask has its value and emitter checks measured on the den region
only (R12, R15); the other checks are the frame's. An
explicit 'deep' or 'flood6' in the json or on --kind is taken as given. Stills whose json has a `view` other than "final" (lights-off,
debug views) are listed but not measured. Pixels are named by exact palette match; any other
colour is "??" and fails "palette only".

The line checks need one row: the median of the columns whose line is inside the frame, with
eblib's `lift` carrying each column's own row. Columns whose line is above the frame (under water
from the top) count as bodies, so they do not read as gaps in the line. A reference frame is
measured without masks (ys None): palette, value table, emitters, carmine, E runs. --c2 gives its
carmine budget (48 where the painter has a Shutter on screen: ref-2 and ref-4), as eblib's c2_max.

--refcheck (round 2, AD8): runs every reference painter (concept/ref*.py) in a temporary copy whose
REFS points at a temporary folder (the repo's refs/ are never written), checks the painted frame is
pixel-identical to the one in refs/, parses the painter's own eblib.rubric() lines, measures the
same frame through this file's path (no masks: the frame checks), and reports, per reference and
per check that both ran, whether the verdict and the number agree. ref-7's strip is cut into its
five panels. Exit 0 when every shared check agrees.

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
LIT_BAND = 0.01            # share of the frame in W4/W5 that makes a lit tank (R15: ref-2's row, not deep)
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


def kind_of(kind, meta, names=None, tide=None):
    """The value row for a still (RULINGS R15, "a still is measured on the row of the reference it
    shows"; R12 "measuring dens"):
    - a still of a den room (r00) is measured as an upper-works room; the den row applies to the
      den region only (den_region, for a still of kind 'den' such as the ref-4 compare);
    - a tidal still put on the flood row whose line has not yet risen (the sea's level is under
      every pool line in the frame) is a low-tide picture: 'low';
    - a bottom-row ('drowned') still with its line above the frame over DEEP_SHARE of the water
      columns is 'deep' (ref-7's last panel) only when no lit band shows either: a room whose
      tank is lit from its lid (W4/W5 under the lid, LIT_BAND of the frame or more) shows ref-2's
      picture: 'tank', measured on the flood row with the crown pockets' line as on the deep row;
    - any other flooded still of a `light ref-6` room (r02, r22, r32: far halls in K), its line in
      the frame, is 'flood6' (ref-7 panels 3 and 4); r12 (`light ref-2`) stays on 'flood'."""
    # R15, corrected: the den row is ref-4's whole-frame row (a small lit chamber in a mass of
    # section masonry). A den room (r00) is that picture and is measured on it, whole frame.
    if kind != 'flood' or meta is None:
        return kind
    line = np.asarray(meta['lineY'], dtype=np.int64)
    if meta.get('biome') == 'tidal' and tide is not None and 'level' in tide:
        oy = int(str(meta.get('room', 'r00'))[2]) * H
        lv = float(tide['level']) - oy
        vis = (line >= 0) & (line < H)
        risen = lv < 0 or bool(vis.any() and (np.abs(line[vis] - lv) <= 1.5).any())
        return kind if risen else 'low'
    if meta.get('biome') != 'drowned':     # the bottom row only
        return kind
    wet = line != LINE_NONE
    if wet.any() and (line[wet] == LINE_ABOVE).mean() >= DEEP_SHARE:
        lit = 0.0 if names is None else float(np.isin(names, ('W4', 'W5')).mean())
        # R15, refined: a drowned room is measured on the row of the reference its room file names.
        # `light ref-6` (far halls in K: r02, r22, r32) is the deep row however its tank is lit;
        # `light ref-2` (r12: far water in stone light) is ref-2's row.
        ref = room_light(str(meta.get('room', '')))
        if ref == 'ref-6':
            return 'deep'
        return 'deep' if lit < LIT_BAND else 'tank'
    # Round 3 (the value table derived again under R15): a `light ref-6` room flooded with its line
    # in the frame has dark air over its line and far halls in K, so it is ref-7's panels 3 and 4,
    # the 'flood6' row; `light ref-2` (r12) stays on ref-2's 'flood' row
    if room_light(str(meta.get('room', ''))) == 'ref-6':
        return 'flood6'
    return kind


VALUE_CHECKS = ('value: below L*12', 'value: L*18-50', 'value: above L*50', 'value: above L*70', 'emitters')


def den_region(srgb, names, lines, region):
    """R12 / R15: the den row is measured on the den region only. The value and emitter lines of
    eblib.rubric are measured again over the region's pixels; every other check stays the frame's."""
    L = eblib.lstar(srgb)[region]
    n = max(1, int(region.sum()))
    (d0, d1), (m0, m1), hi = eblib.VALUE_TABLE['den']
    dark, mid, high = (L < 12).mean() * 100, ((L >= 18) & (L <= 50)).mean() * 100, (L > 50).mean() * 100
    v70 = (L > 70).mean() * 100
    fam = np.vectorize(lambda x: x[:1])(names[region])
    emit = np.isin(fam, ('E', 'O', 'T')).mean() * 100
    redo = {
        'value: below L*12': (d0 <= dark <= d1, '%.1f%% (want %d-%d)' % (dark, d0, d1)),
        'value: L*18-50': (m0 <= mid <= m1, '%.1f%% (want %d-%d)' % (mid, m0, m1)),
        'value: above L*50': (high <= hi, '%.2f%% (max %.0f)' % (high, hi)),
        'value: above L*70': (v70 < 1.2, '%.2f%% (under 1.2)' % v70),
        'emitters': (emit <= 1.5, '%.2f%% (max 1.5)' % emit),
    }
    out, ok = [], True
    for ln in lines:
        name = ln[8:36].strip() if ln[:7].strip() in ('PASS', 'FAIL') else None
        if name in redo:
            good, detail = redo[name]
            ln = '   %-4s %-28s %s [den region, %d px]' % ('PASS' if good else 'FAIL', name, detail, n)
        if ln[:7].strip() == 'FAIL':
            ok = False
        out.append(ln)
    out[-1] = '   %s' % ('ALL MEASURED CHECKS PASS' if ok else 'SOME CHECKS FAIL')
    return ok, out


def measure(rgb, kind, title, meta=None, c2_max=None, tide=None):
    """Run eblib.rubric; returns (ok, printed lines)."""
    srgb = rgb.astype(np.float64) / 255.0
    names = names_of(rgb)
    kind = kind_of(kind, meta, names, tide)
    kw = {} if c2_max is None else {'c2_max': int(c2_max)}
    if meta is not None:
        line = np.asarray(meta['lineY'], dtype=np.int64)
        vis = (line >= 0) & (line < H)
        water = mask_of(meta['waterMask'])
        bodies = mask_of(meta['bodyMask'])
        above_cols = line == LINE_ABOVE
        bodies = bodies | (above_cols[None, :] & np.ones((H, 1), bool))
        kw['c2_max'] = int(meta.get('carmineMax', 16))
        if kind in ('deep', 'tank'):
            # 'tank': the line overhead but the tank lit from its lid (R15): ref-2's value row, and
            # the crown pockets' line measured as on the deep row (no single line crosses the frame)
            return measure_deep(rgb, srgb, names, title, line, vis, bodies, kw['c2_max'], 'deep' if kind == 'deep' else 'flood')
        if vis.any():
            ys = int(np.median(line[vis]))
            lift = np.where(vis, ys - line, 0)
            kw.update(ys=ys, water=water, bodies=bodies, lift=lift)
    buf = io.StringIO()
    with redirect_stdout(buf):
        ok = eblib.rubric(srgb, names, kind, title=title, **kw)
    lines = buf.getvalue().rstrip('\n').split('\n')
    if kind == 'den' and meta is not None and meta.get('denMask') and meta.get('biome') != 'den' and os.environ.get('EB_DEN_REGION') == '1':
        region = mask_of(meta['denMask'])
        if region.any():
            ok, lines = den_region(srgb, names, lines, region)
    return bool(ok), lines


def room_light(room):
    """The reference a room file names for its light (`light ref-2`, `light ref-6`), or None."""
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'prototypes', 'ebblight', 'world', 'rooms', room + '.room')
    try:
        with open(path) as f:
            for ln in f:
                ln = ln.strip()
                if ln.startswith('light '):
                    return ln.split()[1]
    except OSError:
        pass
    return None


def measure_deep(rgb, srgb, names, title, line, vis, bodies, c2_max, row='deep'):
    """Deep flood as ref7_tidestrip.py measures its panel 5: the frame checks on the 'deep' row
    without masks (the water above the pocket lines is under a line overhead, not over one), then
    the crown pockets' line: every pocket column W5/T1/T2 or a body on its row, at least 30 L* over
    the row beneath where nothing stands in it, and no T off the line."""
    buf = io.StringIO()
    with redirect_stdout(buf):
        ok = eblib.rubric(srgb, names, row, title=title + ('' if row == 'deep' else ', the tank lit from its lid'), c2_max=c2_max)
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


REF_PAINTERS = ['ref1_gallery', 'ref2_cistern', 'ref3_pumphall', 'ref4_den', 'ref6_beds', 'ref7_tidestrip']
STRIP_GAP = 4


def _blocks(text):
    """eblib.rubric printouts: [(title, kind, {check: (ok, detail)})]."""
    out, cur = [], None
    for ln in text.split('\n'):
        if ln.startswith('rubric: '):
            head = ln[len('rubric: '):]
            title, kind = head.rsplit(' (', 1)
            cur = (title, kind.rstrip(')'), {})
            out.append(cur)
        elif cur is not None and ln[:7].strip() in ('PASS', 'FAIL') and len(ln) > 8:
            name, detail = ln[8:36].strip(), ln[37:].strip()
            cur[2][name] = (ln[3:7] == 'PASS', detail)
    return out


def refcheck(out_path=None):
    import shutil
    import subprocess
    import tempfile
    lines, all_ok = [], True
    refs = os.path.normpath(os.path.join(HERE, '..', '..', 'docs', 'ecosystem-world', 'refs'))
    with tempfile.TemporaryDirectory() as tmp:
        conc = os.path.join(tmp, 'concept')
        shutil.copytree(os.path.join(HERE, 'concept'), conc, ignore=shutil.ignore_patterns('__pycache__'))
        outdir = os.path.join(tmp, 'out')
        os.makedirs(outdir)
        lib = os.path.join(conc, 'eblib.py')
        with open(lib) as fh:
            src = fh.read()
        i = src.index('REFS = ')
        j = src.index('\n', src.index("'refs'", i))
        with open(lib, 'w') as fh:
            fh.write(src[:i] + 'REFS = %r' % outdir + src[j:])
        for painter in REF_PAINTERS:
            r = subprocess.run([sys.executable, painter + '.py'], cwd=conc, capture_output=True, text=True)
            if r.returncode != 0:
                lines.append('%s: the painter failed (exit %d): %s' % (painter, r.returncode, r.stderr.strip()[-200:]))
                all_ok = False
                continue
            blocks = _blocks(r.stdout)
            pngs = sorted(f for f in os.listdir(outdir) if f.endswith('.png') and '@' not in f)
            name = [f for f in pngs if f.startswith('ref-%s-' % painter[3])]
            if not name:
                lines.append('%s: no frame written' % painter)
                all_ok = False
                continue
            png = os.path.join(outdir, name[0])
            img = np.asarray(Image.open(png).convert('RGB')).astype(np.int64)
            same = None
            mine = os.path.join(refs, name[0])
            if os.path.exists(mine):
                ref_img = np.asarray(Image.open(mine).convert('RGB')).astype(np.int64)
                same = ref_img.shape == img.shape and not (ref_img != img).any()
            lines.append('%s -> %s: painted frame %s refs/%s' % (painter, name[0], 'identical to' if same else 'DIFFERS from', name[0]))
            all_ok &= bool(same)
            if img.shape[1] == W:
                panels = [img]
            else:
                panels = [img[:, k * (W + STRIP_GAP):k * (W + STRIP_GAP) + W] for k in range((img.shape[1] + STRIP_GAP) // (W + STRIP_GAP))]
            if len(panels) != len(blocks):
                lines.append('   %d panels but %d rubric printouts' % (len(panels), len(blocks)))
                all_ok = False
            for k, (title, kind, theirs) in enumerate(blocks[:len(panels)]):
                kind = kind.split(') (')[-1]
                c2 = theirs.get('carmine budget', (True, ''))[1]
                c2 = int(c2.split('(max ')[1].rstrip(')')) if '(max ' in c2 else None
                ok, mine_lines = measure(panels[k], kind, title, c2_max=c2)
                ours = _blocks('\n'.join(mine_lines))[0][2]
                shared = [c for c in ours if c in theirs]
                diff = [c for c in shared if ours[c] != theirs[c]]
                only = [c for c in theirs if c not in ours]
                all_ok &= not diff
                lines.append('   %-26s %-6s %d shared checks, %s; eblib only (need the painter\'s masks): %s'
                             % (title, kind, len(shared), 'all agree' if not diff else 'DISAGREE on ' + ', '.join(
                                 '%s (eblib %s %s, measure %s %s)' % (c, 'PASS' if theirs[c][0] else 'FAIL', theirs[c][1],
                                                                      'PASS' if ours[c][0] else 'FAIL', ours[c][1]) for c in diff),
                                ', '.join(only) or 'none'))
    lines.append('refcheck: %s' % ('measure.py agrees with eblib on every reference' if all_ok else 'DISAGREEMENT'))
    text = '\n'.join(lines)
    print(text)
    if out_path:
        with open(out_path, 'w') as fh:
            fh.write(text + '\n')
    return all_ok


def main(argv):
    if '--refcheck' in argv:
        return 0 if refcheck(argv[argv.index('--out') + 1] if '--out' in argv else None) else 1
    if '--ref' in argv:
        path = argv[argv.index('--ref') + 1]
        kind = argv[argv.index('--kind') + 1] if '--kind' in argv else 'low'
        title = argv[argv.index('--title') + 1] if '--title' in argv else os.path.basename(path)
        c2 = int(argv[argv.index('--c2') + 1]) if '--c2' in argv else None
        ok, lines = measure(load_rgb(path), kind, title, c2_max=c2)
        print('\n'.join(lines))
        return 0 if ok else 1
    if '--still' in argv:
        path = argv[argv.index('--still') + 1]
        with open(path[:-4] + '.json') as fh:
            info = json.load(fh)
        ok, lines = measure(load_rgb(path), info.get('kind', 'low'), os.path.basename(path)[:-4], info['meta'], tide=info.get('tide'))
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
        ok, lines = measure(load_rgb(png), info.get('kind', 'low'), base, info['meta'], tide=info.get('tide'))
        print('\n'.join(lines))
        all_ok &= ok
        results.append({'still': base, 'kind': lines[0].rsplit(' (', 1)[-1].rstrip(')') if lines else info.get('kind'), 'ok': ok,
                        'checks': [ln.strip() for ln in lines[1:-1]]})
    if out_json:
        with open(out_json, 'w') as fh:
            json.dump({'ok': all_ok, 'stills': results}, fh, indent=1)
    print('measure: %d stills, %d pass, %d fail' % (len(results), sum(r['ok'] for r in results),
                                                     sum(not r['ok'] for r in results)))
    return 0 if all_ok else 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
