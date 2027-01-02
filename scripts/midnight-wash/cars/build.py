"""
Build every car into src/prototypes/midnight-wash/cars/cars.bin:  python3 scripts/midnight-wash/cars/build.py [id…]
Needs numpy, shapely ≥ 2.1 and fontTools (pip install shapely fonttools). Named ids are rebuilt, the rest come from the cache.
"""
import hashlib, importlib, importlib.util, os, pickle, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.setrecursionlimit(5000)
from pack import group, pack, report
from slim import slim
from kit import seal, Soup
import numpy as np
from extras import fitout
from damage import wreck
from trinkets import trinkets
from stance import tuck
import parts
HERO = ['hachi', 'kitsune', 'suisei', 'raijin', 'hako', 'shiro', 'tsubame', 'tatsu']
FAR = dict(dist=.03, bend=50, edge=.018, passes=12)
FOUR = ['oukan', 'kaku']; BOX = [c for c in ('arashi', 'oni', 'tento', 'mame') if importlib.util.find_spec(c)]; HERO += BOX; YOURS = HERO + FOUR     # all of them can be yours, so all of them take every part
here = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(here, '../../../src/prototypes/midnight-wash/cars/cars.bin'); CACHE = os.environ.get('CARS_CACHE', '/tmp/midnight-wash-cars'); CACHE += '/' + hashlib.md5(open(os.path.join(here, 'slots.py'), 'rb').read()).hexdigest()[:8]; os.makedirs(CACHE, exist_ok=True)     # slot numbers are baked in

def one(cid):
    t = time.time(); c = importlib.import_module(cid if cid in HERO else 'saloons' if cid in FOUR else 'people' if cid == 'people' else 'traffic').build(*([] if cid in HERO else [cid]))
    if cid in HERO + FOUR: c['info']['seat'] = [round(v, 3) for v in parts.SEAT]; c = tuck(cid, c); c['groups']['body'] = (seal(c['groups']['body'][0]), True); c['groups'].update(fitout(cid, c)); c = wreck(cid, trinkets(cid, c) if cid in YOURS else c)
    fine = dict() if cid in HERO + FOUR + ['people'] else dict(dist=.026, bend=42, edge=.014, passes=16) if cid in ('truck', 'deko', 'bus') else dict(dist=.006, bend=14, edge=.004, passes=12) if cid == 'police' else dict(dist=.010, bend=18, edge=.008, passes=12)     # the patrol car is looked at harder than the rest
    if 'bumper' in c['groups']:     # thinned as one with the body, so the seam between them keeps the same corners on both sides
        b, m = c['groups']['body'][0], c['groups']['bumper'][0]; s = slim(seal(Soup(np.concatenate([b.P, m.P]), np.concatenate([b.N, m.N]), [*b.tag, *(t + '|b' for t in m.tag)])), **fine); mine = np.array([t.endswith('|b') for t in s.tag])
        for k, f in (('body', ~mine), ('bumper', mine)): c['groups'][k] = (Soup(s.P[f], s.N[f], [t.removesuffix('|b') for t, q in zip(s.tag, f) if q]), True)
    c = {'info': c['info'], 'groups': {k: group(slim(s, **(FAR if k == 'far' else dict(dist=.006, bend=18, edge=.004, passes=12) if k in ('farone', 'one') and cid not in HERO + FOUR + ['people'] else {} if k == 'one' else fine)), sym) for k, (s, sym) in c['groups'].items()}}; pickle.dump(c, open(f'{CACHE}/{cid}.pkl', 'wb')); report(cid, c); print(f'   {time.time() - t:.1f}s'); return cid

if __name__ == '__main__':
    try: from traffic import KINDS
    except ImportError: KINDS = []
    ids = [*HERO, *FOUR, 'people', *KINDS]; want = sys.argv[1:] or ids; todo = [i for i in ids if i in want or not os.path.exists(f'{CACHE}/{i}.pkl')]
    if len(todo) > 1:
        from multiprocessing import Pool
        with Pool(int(os.environ.get('CARS_JOBS', 3))) as p: p.map(one, todo)
    else: [one(i) for i in todo]
    n = pack({i: pickle.load(open(f'{CACHE}/{i}.pkl', 'rb')) for i in ids}, OUT); print(f'{n / 1024:.0f} KB')
