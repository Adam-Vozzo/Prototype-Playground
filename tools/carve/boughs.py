"""Render the conifer bough atlas:  python boughs.py <cell 0-3> <outdir>

Each cell is one drooping fir bough seen from above and slightly in front: a woody stem, side
twigs, a few thousand needles and snow lying on top. It is rendered twice, as colour with
coverage and as a normal map, so the game can light the same bough from any direction.
"""
import math
import sys
import bpy
import numpy as np

cell, out = int(sys.argv[1]), sys.argv[2]
rng = np.random.default_rng(40 + cell)
SNOW = [.95, .60, .28, .06][cell]
W, H = 512, 512  # a bough grows along +X from the left edge
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

vs, fs, cs, ns = [], [], [], []


def tri(a, b, c, col):
    i = len(vs)
    vs.extend([a, b, c])
    fs.append((i, i + 1, i + 2))
    cs.extend([col] * 3)


def stem(p0, p1, r0, r1, col, n=6):
    d = p1 - p0
    u = d / np.linalg.norm(d)
    a = np.cross(u, [0, 0, 1.0]); a /= np.linalg.norm(a)
    b = np.cross(u, a)
    ring = lambda p, r: [p + r * (math.cos(t) * a + math.sin(t) * b) for t in np.arange(n) * 2 * math.pi / n]
    A, B = ring(p0, r0), ring(p1, r1)
    for k in range(n):
        q = (k + 1) % n
        tri(A[k], A[q], B[q], col)
        tri(A[k], B[q], B[k], col)


def needles(p0, p1, dens, length, tone):
    d = p1 - p0
    L = np.linalg.norm(d)
    u = d / L
    side = np.cross([0, 0, 1.0], u); side /= np.linalg.norm(side)
    up = np.cross(u, side)
    for t in rng.random(int(dens * L)):
        a = rng.normal(0, .85) + (0 if rng.random() < .5 else math.pi)
        out_ = side * math.cos(a) + up * (abs(math.sin(a)) * .55 - .12)
        q = u * rng.uniform(.55, .95) + out_ * .9
        q /= np.linalg.norm(q)
        l = length * rng.uniform(.7, 1.15) * (1 - .35 * t)
        w = np.cross(q, [0, 0, 1.0]); w /= max(np.linalg.norm(w), 1e-6)
        b = p0 + d * t
        g = tone * rng.uniform(.65, 1.35)
        tri(b - w * .0021, b + w * .0021, b + q * l, tuple(g))


blobs = []
WOOD = (.085, .055, .040)
GREEN = np.array([(.022, .046, .034), (.024, .050, .032), (.030, .056, .032), (.034, .052, .026)][cell])
N = 26
spine = [np.array([.02 + .93 * t, .02 * math.sin(t * 5 + cell), -.05 * t * t]) for t in np.linspace(0, 1, N)]
for i in range(N - 1):
    t = i / N
    stem(spine[i], spine[i + 1], .012 * (1 - t) + .002, .012 * (1 - t) + .0015, WOOD)
    needles(spine[i], spine[i + 1], 1500, .040, GREEN)
for i in range(1, N - 1):
    t = i / N
    for s in (-1, 1):
        if rng.random() < .10:
            continue
        L = (.30 * (1 - t) ** .75 + .06) * min(1, .45 + t * 4) * rng.uniform(.75, 1.15)
        ang = math.radians(rng.uniform(42, 60) * (1 - .25 * t))
        p = spine[i]
        M = 7
        prev = p
        for k in range(M):
            q = (k + 1) / M
            a2 = ang * (1 - .28 * q)
            nxt = prev + np.array([math.cos(a2), s * math.sin(a2), -.10 * q - .02]) * L / M
            stem(prev, nxt, .0042 * (1 - q * .7), .0036 * (1 - q * .7), WOOD, 4)
            needles(prev, nxt, 1700, .034, GREEN * 1.1)
            if k in (2, 4) and L > .12:
                for s2 in (-1, 1):
                    a3 = a2 + s2 * .75
                    e = nxt + np.array([math.cos(a3), s * math.sin(a3), -.05]) * L * .30
                    needles(nxt, e, 1700, .028, GREEN * 1.2)
            if rng.random() < SNOW * .8:
                blobs.append((nxt + [0, 0, .014], rng.uniform(.018, .034) * (1.15 - .5 * q) * (.6 + .5 * SNOW)))
            prev = nxt
    if rng.random() < SNOW:
        blobs.append((spine[i] + [0, 0, .018], rng.uniform(.026, .042) * (1.1 - .5 * t)))

me = bpy.data.meshes.new('n')
me.from_pydata([tuple(v) for v in vs], [], fs)
a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
a.data.foreach_set('color', np.c_[np.array(cs), np.ones(len(cs))].astype('f').ravel())
ob = bpy.data.objects.new('n', me)
sc.collection.objects.link(ob)


def material(kind, col=None):
    """Emission of plain albedo, or of the world normal packed to 0..1."""
    m = bpy.data.materials.new(kind)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    o, e = t.nodes.new('ShaderNodeOutputMaterial'), t.nodes.new('ShaderNodeEmission')
    t.links.new(e.outputs[0], o.inputs[0])
    if kind == 'normal':
        g = t.nodes.new('ShaderNodeNewGeometry')
        v = t.nodes.new('ShaderNodeVectorMath'); v.operation = 'MULTIPLY_ADD'
        v.inputs[1].default_value = v.inputs[2].default_value = (.5, .5, .5)
        t.links.new(g.outputs['Normal'], v.inputs[0]); t.links.new(v.outputs[0], e.inputs[0])
    else:
        ao = t.nodes.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .09; ao.samples = 8
        if col is None:
            c = t.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'c'
            t.links.new(c.outputs[0], ao.inputs[0])
        else:
            ao.inputs[0].default_value = (*col, 1)
        t.links.new(ao.outputs[0], e.inputs[0])
    return m


if blobs:
    mb = bpy.data.metaballs.new('s')
    mb.resolution = mb.render_resolution = .009
    mb.threshold = .35
    so = bpy.data.objects.new('s', mb)
    sc.collection.objects.link(so)
    for p, r in blobs:
        e = mb.elements.new(type='ELLIPSOID')
        e.co, e.radius = tuple(p), r * 1.9
        e.size_x, e.size_y, e.size_z = 1.0, 1.0, .62
    dg = bpy.context.evaluated_depsgraph_get()
    sm = bpy.data.meshes.new_from_object(so.evaluated_get(dg))
    bpy.data.objects.remove(so)
    n = len(sm.vertices)
    co = np.empty(n * 3); sm.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    co += .0035 * np.sin(co[:, [1, 2, 0]] * 210 + co[:, [2, 0, 1]] * 130)
    sm.vertices.foreach_set('co', co.ravel()); sm.shade_smooth()
    snow = bpy.data.objects.new('snow', sm)
    sc.collection.objects.link(snow)
else:
    snow = None

cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 1.0
co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
co.location = (.5, 0, 3)
sc.render.engine = 'CYCLES'
sc.cycles.samples = 48
sc.cycles.use_denoising = False
sc.cycles.filter_width = 1.2
sc.render.film_transparent = True
sc.render.resolution_x, sc.render.resolution_y = W, H
sc.render.threads_mode, sc.render.threads = 'FIXED', 2
sc.view_settings.view_transform = 'Raw'
sc.render.image_settings.file_format = 'OPEN_EXR'
sc.render.image_settings.color_depth = '16'
for kind in ('albedo', 'normal'):
    ob.data.materials.clear(); ob.data.materials.append(material(kind))
    if snow:
        snow.data.materials.clear(); snow.data.materials.append(material(kind, (.86, .89, .94)))
    sc.render.filepath = f'{out}/bough{cell}_{kind}.exr'
    bpy.ops.render.render(write_still=True)
print('ok', cell, len(fs), len(blobs), flush=True)
