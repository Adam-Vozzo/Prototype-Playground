# Builds the Soft Cube octopus: a sculpted high-poly model, a rigged low-poly mesh with baked
# colour and normal maps, exported as GLB.
#
#   blender -b --python scripts/blender/octopus.py -- <work dir> [stage ...]
#
# Stages: high (model + detail), low (retopology, UVs, bake), rig (weights + export), preview.
# Each stage saves <work dir>/octopus.blend so later stages can be re-run on their own.
# Copy <work dir>/octopus.glb to src/prototypes/soft-cube/skins/octopus.glb.
#
# Model space: Z up, arms radiate straight out in the XY plane (the runtime bends them),
# one unit = one arm length.
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
WORK = argv[0]
STAGES = argv[1:] or ['high', 'low', 'rig', 'preview']
BLEND = os.path.join(WORK, 'octopus.blend')

ARMS = 8
JOINTS = 10          # per arm, shared with the runtime
ARM_START = 0.13     # where an arm leaves the head
ARM_Z = -0.07
ARM_R0, ARM_R1 = 0.088, 0.007
VOXEL = 0.0042
TEX = 2048
EYES = [Vector((0.135, 0.105, 0.115)), Vector((-0.135, 0.105, 0.115))]
MANTLE_C = Vector((0.0, -0.13, 0.27))

def arm_dir(a):
    t = (a + 0.5) / ARMS * math.tau
    return Vector((math.cos(t), math.sin(t), 0.0))
def arm_base(a):
    return arm_dir(a) * ARM_START + Vector((0, 0, ARM_Z))
def arm_radius(s):
    return ARM_R0 + (ARM_R1 - ARM_R0) * s ** 0.82

def sucker_list():
    """(centre, radius) of every sucker: two staggered rows under each arm, shrinking to the tip."""
    out = []
    for a in range(ARMS):
        d, b = arm_dir(a), arm_base(a)
        side = Vector((-d.y, d.x, 0))
        s, row = 0.035, 0
        while s < 0.93:
            r = arm_radius(s)
            sr = r * 0.36
            off = (0.42 if row % 2 else -0.42) * r
            c = b + d * s + side * off + Vector((0, 0, -r * 0.8))
            out.append((c, sr))
            s += sr * 1.25
            row += 1
    return out

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def activate(obj):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

# ------------------------------------------------------------------ high poly
def add_sphere(bm, c, rx, ry, rz, seg=40, rot=None):
    r = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1.0)
    for v in r['verts']:
        p = Vector((v.co.x * rx, v.co.y * ry, v.co.z * rz))
        if rot: p.rotate(rot)
        v.co = p + c

def add_tube(bm, path, radii, flat=0.82, seg=28):
    rings = []
    for i, (p, r) in enumerate(zip(path, radii)):
        t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        up = Vector((0, 0, 1))
        side = t.cross(up).normalized()
        nrm = side.cross(t)
        ring = []
        for j in range(seg):
            a = j / seg * math.tau
            # A little flatter underneath, where the suckers sit.
            z = math.sin(a)
            ring.append(bm.verts.new(p + side * (math.cos(a) * r) + nrm * (z * r * (flat if z < 0 else 1.0))))
        rings.append(ring)
    for i in range(len(rings) - 1):
        for j in range(seg):
            bm.faces.new((rings[i][j], rings[i][(j + 1) % seg], rings[i + 1][(j + 1) % seg], rings[i + 1][j]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])

def add_torus(bm, c, R, r, seg=16, tube=8, axis=None):
    n = (axis or Vector((0, 0, 1))).normalized()
    e1 = n.orthogonal().normalized(); e2 = n.cross(e1)
    rings = []
    for i in range(seg):
        a = i / seg * math.tau
        o = e1 * math.cos(a) + e2 * math.sin(a)
        ring = []
        for j in range(tube):
            b = j / tube * math.tau
            ring.append(bm.verts.new(c + o * (R + r * math.cos(b)) + n * (r * math.sin(b))))
        rings.append(ring)
    for i in range(seg):
        for j in range(tube):
            bm.faces.new((rings[i][j], rings[(i + 1) % seg][j], rings[(i + 1) % seg][(j + 1) % tube], rings[i][(j + 1) % tube]))

def eye_axis(e):
    return Vector((math.copysign(0.86, e.x), 0.5, 0.1)).normalized()
MOUTH = Vector((0, 0, -0.148))

def stage_high():
    reset()
    bm = bmesh.new()
    # Head, a web between the arms, and the mantle slung behind.
    add_sphere(bm, Vector((0, 0.01, 0.045)), 0.2, 0.2, 0.17)
    add_sphere(bm, Vector((0, 0, -0.065)), 0.27, 0.27, 0.075)
    from mathutils import Euler
    add_sphere(bm, MANTLE_C, 0.235, 0.25, 0.33, rot=Euler((math.radians(-28), 0, 0)))
    add_sphere(bm, Vector((0, -0.06, 0.13)), 0.19, 0.2, 0.18)
    for e in EYES:
        ax = eye_axis(e)
        # A raised turret, a heavy lid all the way round, and the eyeball sitting proud inside it.
        add_sphere(bm, e - ax * 0.02, 0.068, 0.068, 0.068, seg=24)
        add_torus(bm, e + ax * 0.026, 0.041, 0.019, seg=28, tube=10, axis=ax)
        add_sphere(bm, e + ax * 0.014, 0.041, 0.041, 0.041, seg=28)
        add_sphere(bm, e + Vector((0, -0.012, 0.05)), 0.06, 0.06, 0.028, seg=24)   # brow horn
    # The mouth, in the middle of the arms: a fleshy lip and a parrot's beak.
    add_torus(bm, Vector((0, 0, -0.136)), 0.05, 0.024, seg=28, tube=10)
    add_sphere(bm, MOUTH + Vector((0, 0.009, 0.0)), 0.023, 0.02, 0.04, seg=20)
    add_sphere(bm, MOUTH + Vector((0, -0.011, 0.008)), 0.02, 0.018, 0.032, seg=20)
    for a in range(ARMS):
        d, b = arm_dir(a), arm_base(a)
        n = 60
        path = [b + d * (i / (n - 1)) for i in range(n)]
        add_tube(bm, path, [arm_radius(i / (n - 1)) for i in range(n)])
    for c, sr in sucker_list():
        add_torus(bm, c, sr * 0.72, sr * 0.42)
    me = bpy.data.meshes.new('high')
    bm.to_mesh(me); bm.free()
    obj = bpy.data.objects.new('high', me)
    bpy.context.scene.collection.objects.link(obj)
    activate(obj)
    me.remesh_voxel_size = VOXEL
    me.remesh_voxel_adaptivity = 0
    bpy.ops.object.voxel_remesh()
    print('remeshed verts', len(obj.data.vertices))
    sm = obj.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.5; sm.iterations = 4
    bpy.ops.object.modifier_apply(modifier='smooth')
    # A clean copy for the low-poly mesh, before skin detail goes on.
    base = obj.copy(); base.data = obj.data.copy(); base.name = 'base'
    bpy.context.scene.collection.objects.link(base)

    activate(obj)
    sub = obj.modifiers.new('sub', 'SUBSURF'); sub.levels = 1
    bpy.ops.object.modifier_apply(modifier='sub')
    paint_and_detail(obj)
    bpy.ops.object.shade_smooth()
    bpy.ops.wm.save_as_mainfile(filepath=BLEND)

def vnoise(p, seed=0.0):
    """Value noise on an (n, 3) array."""
    i = np.floor(p); f = p - i
    f = f * f * (3 - 2 * f)
    def h(o):
        q = i + o
        return np.modf(np.sin(q[:, 0] * 127.1 + q[:, 1] * 311.7 + q[:, 2] * 74.7 + seed) * 43758.5453)[0] % 1.0
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[:, 0] if dx else 1 - f[:, 0]) * (f[:, 1] if dy else 1 - f[:, 1]) * (f[:, 2] if dz else 1 - f[:, 2])
                out = out + w * h(np.array([dx, dy, dz]))
    return out
def fbm(p, seed=0.0, octaves=4):
    out, amp, tot = 0, 1.0, 0
    for o in range(octaves):
        out = out + amp * vnoise(p * 2 ** o, seed + o * 17.0); tot += amp; amp *= 0.5
    return out / tot
def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def paint_and_detail(obj):
    me = obj.data
    n = len(me.vertices)
    co = np.empty(n * 3); me.vertices.foreach_get('co', co); co = co.reshape(n, 3)
    nor = np.empty(n * 3); me.vertices.foreach_get('normal', nor); nor = nor.reshape(n, 3)
    # ---- where each vertex is on the animal ----
    best = np.full(n, 1e9); arm_s = np.zeros(n)
    for a in range(ARMS):
        d, b = np.array(arm_dir(a)), np.array(arm_base(a))
        s = np.clip((co - b) @ d, 0, 1)
        dist = np.linalg.norm(co - (b + s[:, None] * d), axis=1) / (ARM_R0 + (ARM_R1 - ARM_R0) * s ** 0.82)
        take = dist < best
        best[take] = dist[take]; arm_s[take] = s[take]
    on_arm = sstep(1.9, 1.3, best) * sstep(0.0, 0.06, arm_s)
    sk = sucker_list()
    sc = np.array([c for c, _ in sk]); sr = np.array([r for _, r in sk])
    suck = np.full(n, 9.0)
    for i in range(0, n, 20000):
        d = np.linalg.norm(co[i:i + 20000, None, :] - sc[None], axis=2) / sr[None]
        suck[i:i + 20000] = d.min(axis=1)
    under = sstep(0.15, -0.35, nor[:, 2]) * sstep(0.12, -0.02, co[:, 2])
    # ---- skin: papillae and wrinkles on top, smooth underneath ----
    top = (1 - under) * sstep(1.0, 1.5, suck)
    bumps = fbm(co * 55, 3.0, 3) - 0.5
    warts = sstep(0.62, 0.8, vnoise(co * 26, 9.0)) * sstep(0.45, 0.75, vnoise(co * 9, 4.0))
    wrinkle = np.abs(fbm(co * np.array([14, 14, 30]), 21.0, 3) - 0.5)
    disp = top * (bumps * 0.006 + warts * 0.009 - wrinkle * 0.008)
    eye_d = np.minimum(*[np.linalg.norm(co - np.array(e), axis=1) for e in EYES])
    disp *= sstep(0.06, 0.1, eye_d)
    disp *= sstep(0.05, 0.1, np.linalg.norm(co - np.array(MOUTH), axis=1))
    co2 = co + nor * disp[:, None]
    me.vertices.foreach_set('co', co2.reshape(-1)); me.update()

    # ---- colour ----
    big = fbm(co * 5.5, 1.0, 4); mid = fbm(co * 17, 5.0, 3); fine = fbm(co * 70, 8.0, 2)
    rust = np.array([0.40, 0.065, 0.03]); dark = np.array([0.12, 0.018, 0.02]); gold = np.array([0.66, 0.3, 0.09])
    col = rust[None] * (0.75 + 0.5 * fine[:, None])
    col = col + (dark - col) * sstep(0.48, 0.7, big)[:, None] * 0.8
    col = col + (gold - col) * (sstep(0.6, 0.78, mid) * 0.45)[:, None]
    # Pale ocelli scattered over the skin, and a raised wart is lighter at its top.
    spots = sstep(0.8, 0.88, vnoise(co * 48, 33.0))
    col = col + (np.array([0.93, 0.78, 0.62]) - col) * (spots * 0.45 + warts * 0.3)[:, None]
    # Wrinkles hold shadow and dirt.
    col = col * (1 - 0.3 * sstep(0.12, 0.0, wrinkle) * top)[:, None]
    belly = np.array([0.90, 0.66, 0.60]) * (0.85 + 0.3 * mid[:, None])
    col = col + (belly - col) * under[:, None]
    # Suckers: a pale cup with a darker rim and a deep centre.
    cup = np.array([0.96, 0.86, 0.80]); rim = np.array([0.68, 0.36, 0.34])
    col = col + (cup - col) * sstep(1.25, 0.95, suck)[:, None]
    col = col + (rim - col) * (sstep(1.25, 1.05, suck) * sstep(0.8, 1.0, suck) * 0.6)[:, None]
    col = col * (1 - 0.55 * sstep(0.45, 0.1, suck))[:, None]
    # Eyes: a gold iris with a flat black slit, on the eyeball only (the lid stays skin).
    ball = np.zeros(n)
    for e in EYES:
        ax = np.array(eye_axis(e))
        ev = co - (np.array(e) + ax * 0.014)
        dist = np.linalg.norm(ev, axis=1)
        out = ev / np.maximum(dist, 1e-6)[:, None]
        facing = out @ ax
        on = sstep(0.05, 0.044, dist) * sstep(0.62, 0.72, facing)
        slit = sstep(0.24, 0.15, np.abs(out[:, 2] - 0.03)) * sstep(0.74, 0.8, facing) * on
        col = col + (np.array([0.9, 0.62, 0.16]) * (0.75 + 0.5 * fine[:, None]) - col) * on[:, None]
        col = col * (1 - 0.3 * sstep(0.86, 0.7, facing) * on)[:, None]   # shadow under the lid
        col = col * (1 - 0.98 * slit)[:, None]
        ball = np.maximum(ball, on)
    # Mouth: a darker lip and a black horn beak.
    md = np.linalg.norm(co - np.array(MOUTH), axis=1)
    lip = sstep(0.095, 0.06, md)
    col = col + (np.array([0.5, 0.2, 0.2]) - col) * (lip * 0.7)[:, None]
    beak = sstep(0.043, 0.036, md) * sstep(-0.128, -0.14, co[:, 2])
    col = col + (np.array([0.035, 0.022, 0.018]) - col) * beak[:, None]
    col = np.clip(col, 0, 1)
    rgba = np.concatenate([col, np.ones((n, 1))], axis=1)
    attr = me.color_attributes.new('albedo', 'FLOAT_COLOR', 'POINT')
    attr.data.foreach_set('color', rgba.reshape(-1))
    # Wet, but the suckers and the eyes are wetter.
    rough = 0.42 - 0.2 * sstep(1.3, 0.9, suck) + 0.12 * (fine - 0.5)
    rough = rough * (1 - ball) + 0.06 * ball
    rough = rough * (1 - beak) + 0.2 * beak
    ra = me.color_attributes.new('rough', 'FLOAT_COLOR', 'POINT')
    ra.data.foreach_set('color', np.repeat(np.clip(rough, 0.05, 1)[:, None], 4, axis=1).reshape(-1))

    mat = bpy.data.materials.new('skin_high'); mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(nd for nd in nt.nodes if nd.type == 'BSDF_PRINCIPLED')
    at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'albedo'
    nt.links.new(at.outputs['Color'], bsdf.inputs['Base Color'])
    ar = nt.nodes.new('ShaderNodeAttribute'); ar.attribute_name = 'rough'
    nt.links.new(ar.outputs['Fac'], bsdf.inputs['Roughness'])
    me.materials.append(mat)

# ------------------------------------------------------------------ low poly + bake
def stage_low():
    bpy.ops.wm.open_mainfile(filepath=BLEND)
    high, base = bpy.data.objects['high'], bpy.data.objects['base']
    for o in list(bpy.data.objects):
        if o.name == 'low' or o.type == 'ARMATURE': bpy.data.objects.remove(o)
        else: o.hide_set(False)
    low = base.copy(); low.data = base.data.copy(); low.name = 'low'
    bpy.context.scene.collection.objects.link(low)
    activate(low)
    tris = sum(len(p.vertices) - 2 for p in low.data.polygons)
    dec = low.modifiers.new('dec', 'DECIMATE'); dec.ratio = 26000 / tris
    bpy.ops.object.modifier_apply(modifier='dec')
    tri = low.modifiers.new('tri', 'TRIANGULATE')
    bpy.ops.object.modifier_apply(modifier='tri')
    print('low tris', len(low.data.polygons))
    bpy.ops.object.shade_smooth()
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004)
    bpy.ops.object.mode_set(mode='OBJECT')

    mat = bpy.data.materials.new('octopus'); mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(nd for nd in nt.nodes if nd.type == 'BSDF_PRINCIPLED')
    images = {}
    for name, cs in (('albedo', 'sRGB'), ('normal', 'Non-Color'), ('orm', 'Non-Color'), ('ao', 'Non-Color')):
        img = bpy.data.images.new('octo_' + name, TEX, TEX, alpha=False, float_buffer=False)
        img.colorspace_settings.name = cs
        images[name] = img
    tex = nt.nodes.new('ShaderNodeTexImage')
    low.data.materials.clear(); low.data.materials.append(mat)

    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 4
    sc.render.bake.use_selected_to_active = True
    sc.render.bake.cage_extrusion = 0.02
    sc.render.bake.max_ray_distance = 0.045
    sc.render.bake.margin = 8
    bpy.ops.object.select_all(action='DESELECT')
    high.select_set(True); low.select_set(True)
    bpy.context.view_layer.objects.active = low

    def bake(kind, image, **kw):
        tex.image = image
        nt.nodes.active = tex
        bpy.ops.object.bake(type=kind, **kw)
        print('baked', kind)
    # Colour and roughness travel as emission, so no lighting gets into them.
    hm = high.data.materials[0].node_tree
    hb = next(nd for nd in hm.nodes if nd.type == 'BSDF_PRINCIPLED')
    out = next(nd for nd in hm.nodes if nd.type == 'OUTPUT_MATERIAL')
    em = hm.nodes.new('ShaderNodeEmission')
    attrs = {nd.attribute_name: nd for nd in hm.nodes if nd.type == 'ATTRIBUTE'}
    hm.links.new(em.outputs[0], out.inputs['Surface'])
    hm.links.new(attrs['albedo'].outputs['Color'], em.inputs['Color'])
    bake('EMIT', images['albedo'])
    hm.links.new(attrs['rough'].outputs['Color'], em.inputs['Color'])
    bake('EMIT', images['orm'])
    hm.links.new(hb.outputs[0], out.inputs['Surface'])
    bake('NORMAL', images['normal'])
    sc.cycles.samples = 48
    bake('AO', images['ao'])

    # Pack occlusion (R), roughness (G), metal 0 (B), and let a little occlusion into the colour.
    def px(img): 
        a = np.empty(TEX * TEX * 4, dtype=np.float32); img.pixels.foreach_get(a); return a.reshape(-1, 4)
    ao, ro, al = px(images['ao']), px(images['orm']), px(images['albedo'])
    orm = np.ones_like(ao); orm[:, 0] = ao[:, 0]; orm[:, 1] = ro[:, 0]; orm[:, 2] = 0
    images['orm'].pixels.foreach_set(orm.reshape(-1))
    al[:, :3] *= (0.78 + 0.22 * ao[:, :1])
    images['albedo'].pixels.foreach_set(al.reshape(-1))
    for name in ('albedo', 'normal', 'orm'):
        img = images[name]
        img.filepath_raw = os.path.join(WORK, f'octo_{name}.png'); img.file_format = 'PNG'; img.save()

    # The exported material.
    nt.nodes.remove(tex)
    def node(img):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; return t
    nt.links.new(node(images['albedo']).outputs['Color'], bsdf.inputs['Base Color'])
    nm = nt.nodes.new('ShaderNodeNormalMap')
    nt.links.new(node(images['normal']).outputs['Color'], nm.inputs['Color'])
    nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    sep = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(node(images['orm']).outputs['Color'], sep.inputs['Color'])
    nt.links.new(sep.outputs['Green'], bsdf.inputs['Roughness'])
    bsdf.inputs['Metallic'].default_value = 0
    bpy.ops.wm.save_as_mainfile(filepath=BLEND)

# ------------------------------------------------------------------ rig + export
def stage_rig():
    bpy.ops.wm.open_mainfile(filepath=BLEND)
    low = bpy.data.objects['low']
    for o in list(bpy.data.objects):
        if o.type == 'ARMATURE': bpy.data.objects.remove(o)
    low.vertex_groups.clear(); low.modifiers.clear()
    arm_data = bpy.data.armatures.new('rig')
    rig = bpy.data.objects.new('rig', arm_data)
    bpy.context.scene.collection.objects.link(rig)
    activate(rig)
    bpy.ops.object.mode_set(mode='EDIT')
    def bone(name, head, d):
        b = arm_data.edit_bones.new(name); b.head = head; b.tail = head + d * 0.04
    bone('head', Vector((0, 0, 0)), Vector((0, 0, 1)))
    bone('mantle', MANTLE_C, Vector((0, 0, 1)))
    for a in range(ARMS):
        for j in range(JOINTS):
            bone(f'arm{a}_{j}', arm_base(a) + arm_dir(a) * (j / (JOINTS - 1)), arm_dir(a))
    bpy.ops.object.mode_set(mode='OBJECT')

    me = low.data
    n = len(me.vertices)
    co = np.empty(n * 3); me.vertices.foreach_get('co', co); co = co.reshape(n, 3)
    best = np.full(n, 1e9); which = np.zeros(n, dtype=int); arm_s = np.zeros(n)
    for a in range(ARMS):
        d, b = np.array(arm_dir(a)), np.array(arm_base(a))
        s = np.clip((co - b) @ d, 0, 1)
        dist = np.linalg.norm(co - (b + s[:, None] * d), axis=1)
        take = dist < best
        best[take] = dist[take]; which[take] = a; arm_s[take] = s[take]
    groups = {b.name: low.vertex_groups.new(name=b.name) for b in arm_data.bones}
    for i in range(n):
        s = arm_s[i]
        # Arms take over from the head a short way out from the web.
        w_arm = float(sstep(0.0, 0.14, np.array([s]))[0]) if co[i, 2] < 0.06 else 0.0
        # Only flesh that is actually on the arm: the mantle hangs over the rear arms.
        w_arm *= float(sstep(1.9, 1.35, np.array([best[i] / arm_radius(s)]))[0])
        w_arm *= float(sstep(0.075, 0.02, np.array([co[i, 2]]))[0])
        w_body = 1 - w_arm
        if w_body > 1e-4:
            m = float(sstep(0.1, 0.3, np.array([co[i, 2] - co[i, 1] * 0.4]))[0])
            if m < 1: groups['head'].add([i], w_body * (1 - m), 'REPLACE')
            if m > 0: groups['mantle'].add([i], w_body * m, 'REPLACE')
        if w_arm > 1e-4:
            f = s * (JOINTS - 1); j = min(int(f), JOINTS - 2); t = f - j
            groups[f'arm{which[i]}_{j}'].add([i], w_arm * (1 - t), 'REPLACE')
            if t > 1e-4: groups[f'arm{which[i]}_{j + 1}'].add([i], w_arm * t, 'REPLACE')
    low.parent = rig
    md = low.modifiers.new('rig', 'ARMATURE'); md.object = rig
    for o in ('high', 'base'):
        if o in bpy.data.objects: bpy.data.objects[o].hide_set(True)
    bpy.ops.object.select_all(action='DESELECT')
    low.select_set(True); rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=os.path.join(WORK, 'octopus.glb'), export_format='GLB', use_selection=True,
        export_image_format='WEBP', export_image_quality=82, export_yup=True, export_animations=False,
        export_skins=True, export_all_influences=False, export_tangents=False, export_apply=False)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND)
    print('exported', os.path.getsize(os.path.join(WORK, 'octopus.glb')))

# ------------------------------------------------------------------ preview renders
def stage_preview():
    bpy.ops.wm.open_mainfile(filepath=BLEND)
    sc = bpy.context.scene
    show = 'low' if 'low' in bpy.data.objects and bpy.data.objects['low'].data.materials else 'high'
    for o in bpy.data.objects:
        if o.type == 'MESH': o.hide_render = o.name != show
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 48
    sc.render.resolution_x = sc.render.resolution_y = 900
    world = bpy.data.worlds.new('w'); world.use_nodes = True; sc.world = world
    world.node_tree.nodes['Background'].inputs[0].default_value = (0.8, 0.8, 0.8, 1)
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3
    sun.rotation_euler = (math.radians(40), 0, math.radians(30)); sc.collection.objects.link(sun)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    for name, loc in (('top', (1.5, -1.7, 1.6)), ('under', (0.9, -1.2, -1.5)), ('face', (0.25, 0.75, 0.3))):
        cam.location = loc
        d = Vector((0, 0, 0.05)) - Vector(loc)
        cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        cam.data.lens = 50 if name != 'face' else 60
        sc.render.filepath = os.path.join(WORK, f'preview_{show}_{name}.png')
        bpy.ops.render.render(write_still=True)

for s in STAGES:
    print('==== stage', s)
    {'high': stage_high, 'low': stage_low, 'rig': stage_rig, 'preview': stage_preview}[s]()
