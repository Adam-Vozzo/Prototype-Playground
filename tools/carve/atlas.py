"""Pack the rendered boughs into the game's two WebP atlases:  python atlas.py <exr dir> <out dir>"""
import sys
import bpy
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt

src, out = sys.argv[1:3]


def load(p):
    im = bpy.data.images.load(p)
    w, h = im.size
    a = np.empty(w * h * 4, 'f')
    im.pixels.foreach_get(a)
    return a.reshape(h, w, 4)[::-1]


cells = [(load(f'{src}/bough{i}_albedo.exr'), load(f'{src}/bough{i}_normal.exr')) for i in range(4)]
A, N = [np.vstack([np.hstack([cells[0][k], cells[1][k]]), np.hstack([cells[2][k], cells[3][k]])]) for k in (0, 1)]


def bleed(im):
    """Un-premultiply, then push edge colours outwards so mipmaps don't pick up black halos."""
    a = im[..., 3:]
    c = im[..., :3] / np.maximum(a, 1e-3)
    idx = distance_transform_edt(im[..., 3] < .4, return_distances=False, return_indices=True)
    return c[tuple(idx)]


srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - .055)
rgb = srgb(bleed(A))
Image.fromarray((np.dstack([rgb, np.clip(A[..., 3], 0, 1)]) * 255 + .5).astype('u1'), 'RGBA').save(f'{out}/boughs.webp', quality=82, alpha_quality=80, method=6, exact=True)
Image.fromarray((np.clip(bleed(N), 0, 1) * 255 + .5).astype('u1'), 'RGB').save(f'{out}/boughs-normal.webp', quality=80, method=6)
print('coverage', [(c[0][..., 3] > .5).mean().round(3) for c in cells])
