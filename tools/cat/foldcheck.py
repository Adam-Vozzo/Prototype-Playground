"""python foldcheck.py <out dir> out.png pose [yaw]  – watch the skin while it folds into one pose."""
import sys, numpy as np
import bake
from mesh import neighbours, shot
from preview import sheet
from anatomy import Flesh, IDX
d = np.load(sys.argv[1] + '/fold.npz'); T = []; yaws = [float(a) for a in sys.argv[4:]] or [90, 40]
fl = Flesh()
def watch(name, k, Y, R, X):
    if k % 2: return
    for y in yaws: T.append(shot(Y, d['F'], X[IDX['pelvis']] * .6 + X[IDX['chest']] * .4, y, 6, 82, w=300, h=300))
bake.fold(fl, d['V'], d['F'], d['bi'], d['bw'], d['fixw'], neighbours(d['F'], len(d['V'])), sys.argv[3], watch)
n = len(yaws); sheet([T[i] for r in range(0, len(T) // n, 7) for y in range(n) for i in range(r * n + y, min((r + 7) * n, len(T)), n)], 7, sys.argv[2])
