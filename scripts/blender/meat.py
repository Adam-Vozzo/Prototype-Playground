# Builds the Soft Cube meat: a raw bone-in rib steak (a tomahawk) with a long frenched bone.
# A sculpted high-poly model, an evenly meshed low-poly one with baked maps and skin weights
# for a 6 x 5 lattice of bones, exported as GLB.
#
#   blender -b --python scripts/blender/meat.py -- <work dir> [stage ...]
#
# Stages: high (model + relief), low (remesh, UVs, bake, paint), rig (weights + export), preview.
# Each stage saves <work dir>/meat.blend so later stages can be re-run on their own.
# Copy <work dir>/meat.glb to src/prototypes/soft-cube/skins/meat.glb.
#
# Model space: the slab lies in the XZ plane (Z up), its cut faces look along +-Y. The bone runs
# along +X across the top of the meat and out as a handle. One unit = one room unit.
# The colour is not painted on vertices: a position map is baked to the low-poly UVs and every
# texel is shaded from its position, so marbling and muscle grain are as sharp as the texture.
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
WORK = argv[0]
STAGES = argv[1:] or ['high', 'low', 'rig', 'preview']
BLEND = os.path.join(WORK, 'meat.blend')

# ---- shared with src/prototypes/soft-cube/skins/meatSim.ts ----
NX, NY = 6, 5                 # lattice of bones through the meat
BONE_Z = 0.10                 # the rib's axis; lattice row 0 lies on it
ROW_DROP = 0.44               # row NY-1 is this far below
CX = -0.16                    # middle of every row
HW = [0.25, 0.27, 0.27, 0.24, 0.18]   # half width of each row
# ---- the cut ----
CZ = -0.14
A, B_TOP, B_BOT = 0.30, 0.26, 0.26
T = 0.075                     # half thickness
EDGE = 0.032                  # how far the rim is rounded
BONE_X0, BONE_X1 = -0.45, 0.64
VOXEL = 0.0034
LOW_VOXEL = 0.0105
TEX = 2048

def node_rest(i, j):
    v = j / (NY - 1)
    return Vector((CX + (2 * i / (NX - 1) - 1) * HW[j], 0.0, BONE_Z - ROW_DROP * v))

def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def outline_r(th):
    """The slab's outline as a radius around (CX, CZ): flat under the bone, round below."""
    c, s = np.cos(th), np.sin(th)
    n = np.where(s > 0, 4.5, 2.4)
    b = np.where(s > 0, B_TOP, B_BOT)
    r = (np.abs(c / A) ** n + np.abs(s / b) ** n) ** (-1 / n)
    return r * (1 + 0.045 * np.sin(2 * th + 0.8) + 0.03 * np.sin(3 * th + 2.1) + 0.018 * np.sin(5 * th + 0.5))

def bone_z(x):
    return BONE_Z + 0.02 * (1 - ((x - 0.1) / 0.55) ** 2)
def bone_r(x):
    return 0.030 + 0.007 * sstep(0.52, 0.64, x) + 0.005 * sstep(0.0, -0.4, x) - 0.003 * sstep(0.2, 0.4, x) * sstep(0.6, 0.4, x)
BONE_SY, BONE_SZ = 0.85, 1.15      # a rib is an oval, wider in the plane of the cut

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def activate(obj):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

# ------------------------------------------------------------------ noise
def vnoise(p, seed=0.0):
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
def worley(p2, seed=0.0):
    """Distance to the nearest and second nearest feature point of a 2D cell grid, and the cell's id."""
    i = np.floor(p2); f = p2 - i
    d1 = np.full(len(p2), 9.0); d2 = np.full(len(p2), 9.0); ident = np.zeros(len(p2))
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            cx, cy = i[:, 0] + dx, i[:, 1] + dy
            hx = np.modf(np.sin(cx * 127.1 + cy * 311.7 + seed) * 43758.5453)[0] % 1.0
            hy = np.modf(np.sin(cx * 269.5 + cy * 183.3 + seed) * 43758.5453)[0] % 1.0
            d = np.hypot(dx + hx - f[:, 0], dy + hy - f[:, 1])
            near = d < d1
            d2 = np.where(near, d1, np.minimum(d2, d))
            ident = np.where(near, hx, ident)
            d1 = np.where(near, d, d1)
    return d1, d2, ident
def lerp(a, b, t):
    return a + (np.asarray(b) - a) * (t[:, None] if np.ndim(t) == 1 else t)
def v3(*c):
    return np.array(c, dtype=float)[None, :]

# ------------------------------------------------------------------ what is where
def fields(P):
    """Everything the relief and the paint need to know about a point on the surface."""
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    zero = np.zeros_like(x)
    q = np.stack([x, z, zero], 1)
    warp = np.stack([fbm(q * 7, 3.0, 3) - 0.5, fbm(q * 7, 11.0, 3) - 0.5, zero], 1)
    qw = q + warp * 0.04
    th = np.arctan2(z - CZ, x - CX)
    d_edge = outline_r(th) - np.hypot(x - CX, z - CZ)
    xc = np.clip(x, BONE_X0, BONE_X1)
    br = bone_r(xc)
    rad = np.sqrt((x - xc) ** 2 + (y / BONE_SY) ** 2 + ((z - bone_z(xc)) / BONE_SZ) ** 2)
    bone = sstep(0.0065, 0.003, rad - br)
    face = sstep(0.012, 0.034, d_edge) * (1 - bone)
    # Fat: a thick cap round the lower left, a band under the bone, the seam round the eye.
    cap_side = (0.5 + 0.5 * np.cos(th - 3.9)) ** 1.5
    fw = 0.012 + 0.05 * cap_side + 0.03 * (fbm(q * 8, 5.0, 3) - 0.5) + 0.012 * (fbm(q * 34, 6.0, 3) - 0.5)
    fw = np.maximum(fw, 0.004)
    rim_fat = sstep(fw + 0.003, fw - 0.002, d_edge + 0.006 * (fbm(q * 90, 8.0, 2) - 0.5))
    depth_b = bone_z(x) - z + 0.03 * (fbm(q * np.array([9, 16, 1]), 7.0, 3) - 0.5)
    top_fat = sstep(0.082, 0.062, depth_b)
    ex, ez = qw[:, 0] - (CX + 0.035), qw[:, 1] - (CZ - 0.035)
    ca, sa = math.cos(0.22), math.sin(0.22)
    ex, ez = ex * ca + ez * sa, -ex * sa + ez * ca
    e = np.sqrt((ex / 0.2) ** 2 + (ez / 0.15) ** 2)
    arc = sstep(-0.55, 0.15, np.cos(np.arctan2(ez, ex) - 2.75))
    seam_w = 0.012 + 0.11 * sstep(0.3, 0.8, fbm(q * 7, 13.0, 3))
    seam = sstep(seam_w, seam_w * 0.5, np.abs(e - 1 + 0.05 * (fbm(q * 40, 14.0, 2) - 0.5))) * arc
    # Where the seam widens into a knot of fat.
    kern = np.hypot((qw[:, 0] - (CX - 0.105)) * 1.6, qw[:, 1] - (CZ + 0.07))
    seam = np.maximum(seam, sstep(0.04, 0.018, kern + 0.045 * (fbm(q * 16, 15.0, 3) - 0.5)))
    # A second small muscle up by the bone, parted from the eye by its own thin seam.
    e2 = np.sqrt(((qw[:, 0] - (CX + 0.13)) / 0.11) ** 2 + ((qw[:, 1] - (CZ + 0.135)) / 0.05) ** 2)
    seam = np.maximum(seam, sstep(0.16, 0.06, np.abs(e2 - 1)) * sstep(0.2, -0.2, (qw[:, 1] - (CZ + 0.135)) / 0.05))
    cap = sstep(1.0, 1.06, e) * arc
    return dict(q=q, qw=qw, th=th, d_edge=d_edge, xc=xc, br=br, rad=rad, bone=bone, face=face, fw=fw,
                rim_fat=rim_fat, top_fat=top_fat, seam=seam, cap=cap, cap_side=cap_side, e=e)

def shade(P):
    """Linear albedo, roughness and the flesh mask (1 muscle, 0.5 fat, 0 bone) for points on the surface."""
    F = fields(P)
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    q, qw, face, bone = F['q'], F['qw'], F['face'], F['bone']
    n = len(P)
    # ---- muscle on the cut face: fibre bundles cut across, marbled ----
    ga, gs = math.cos(0.5), math.sin(0.5)
    g = np.stack([(qw[:, 0] * ga + qw[:, 1] * gs) * 0.55, -qw[:, 0] * gs + qw[:, 1] * ga, np.zeros(n)], 1)
    r1 = 1 - np.abs(2 * fbm(g * 24, 21.0, 3) - 1)
    r2 = 1 - np.abs(2 * fbm(g * 60, 31.0, 3) - 1)
    dens = sstep(0.3, 0.68, fbm(q * 5, 41.0, 3))
    broken = sstep(0.36, 0.56, fbm(g * 44, 51.0, 2))
    r3 = 1 - np.abs(2 * fbm(g * 130, 33.0, 2) - 1)
    marb = np.maximum.reduce([sstep(0.93 - 0.05 * dens, 0.985, r1), 0.9 * sstep(0.94 - 0.04 * dens, 0.99, r2),
                              0.7 * sstep(0.95, 0.995, r3) * sstep(0.5, 0.7, fbm(g * 20, 35.0, 2))])
    marb = marb * (0.3 + 0.7 * dens) * broken * (1 - 0.6 * F['cap'])
    d1, d2, cell = worley(g[:, :2] * 210, 3.0)
    border = sstep(0.11, 0.0, d2 - d1)
    big = fbm(q * 4.5, 61.0, 3)
    red = lerp(v3(0.2, 0.007, 0.013), v3(0.4, 0.02, 0.028), sstep(0.2, 0.8, big))
    red = red * (0.86 + 0.28 * cell)[:, None] * (1 - 0.25 * border)[:, None]
    red = lerp(red, red * v3(0.74, 0.62, 0.8), F['cap'] * 0.7)          # the cap muscle is darker
    pool = sstep(0.5, 0.8, fbm(q * 11, 71.0, 3))                        # juice lying on the cut
    red = red * (1 - 0.3 * pool)[:, None]
    oxid = sstep(0.07, 0.0, F['d_edge'] - F['fw']) * 0.45               # browning toward the edge
    red = lerp(red, v3(0.2, 0.045, 0.03), oxid)
    f1 = fbm(P * 30, 81.0, 3)
    cream = v3(0.8, 0.62, 0.38) * (0.82 + 0.3 * f1)[:, None]
    cream = lerp(cream, v3(0.72, 0.3, 0.26), sstep(0.5, 0.8, fbm(P * 9, 85.0, 3)) * 0.4)   # blood in the fat
    fat_face = np.maximum.reduce([F['rim_fat'], F['top_fat'], F['seam'], marb])
    # A thin red line of meat between the ribs, inside the fat under the bone.
    strip = F['top_fat'] * sstep(0.5, 0.62, fbm(q * np.array([10, 34, 1]), 87.0, 3)) * sstep(0.02, 0.04, bone_z(x) - z)
    fat_face = fat_face * (1 - 0.85 * strip)
    face_col = lerp(red, cream, fat_face)
    face_rough = 0.2 + 0.1 * cell - 0.12 * pool
    face_rough = face_rough + (0.4 - face_rough) * fat_face
    # ---- the outside: fat cap with a yellow rind where it is thick, silverskin where it is thin ----
    thick = sstep(0.022, 0.05, F['fw'])
    rind = lerp(cream, v3(0.74, 0.5, 0.2) * (0.8 + 0.4 * f1)[:, None], thick * sstep(0.3, 0.7, fbm(P * 6, 91.0, 3)) * 0.75)
    st = fbm(np.stack([F['th'] * 9, y * 70, z * 4], 1), 93.0, 3)
    silver = lerp(v3(0.36, 0.035, 0.05), v3(0.7, 0.58, 0.58), sstep(0.38, 0.66, st))
    rim_col = lerp(silver, rind, np.maximum(thick, sstep(0.6, 0.75, fbm(P * 11, 95.0, 2))))
    rim_fatness = np.maximum(thick, sstep(0.38, 0.66, st))
    runs = sstep(0.42, 0.78, fbm(P * np.array([8, 8, 4]), 97.0, 4)) * 0.62                # blood caught in it
    rim_col = lerp(rim_col, v3(0.3, 0.02, 0.03), runs)
    collar = sstep(0.07, 0.12, x)                                       # the lump of fat where the bone leaves
    rim_col = lerp(rim_col, lerp(cream, v3(0.6, 0.16, 0.14), sstep(0.45, 0.7, st) * 0.7), collar)
    rim_fatness = np.maximum(rim_fatness, collar * 0.8)
    runs = runs * (1 - collar)
    rim_rough = 0.24 + 0.3 * thick + 0.14 * (f1 - 0.5) - 0.1 * runs
    col = lerp(rim_col, face_col, face)
    rough = rim_rough + (face_rough - rim_rough) * face
    flesh = face * (1 - fat_face) + (1 - face) * np.maximum(runs, (1 - rim_fatness) * 0.8)
    # ---- bone: scraped ivory, scraps of dried tissue near the meat, marrow at the sawn ends ----
    grain = fbm(np.stack([x * 7, y * 85, z * 85], 1), 101.0, 3)
    ivory = lerp(v3(0.62, 0.55, 0.43), v3(0.9, 0.87, 0.78), sstep(0.25, 0.75, grain))
    scraps = sstep(0.42, 0.17, x) * sstep(0.43, 0.63, fbm(np.stack([x * 14, y * 46, z * 46], 1), 111.0, 3))
    scraps = np.maximum(scraps, sstep(0.7, 0.85, fbm(P * 21, 113.0, 2)) * 0.4)
    ivory = lerp(ivory, v3(0.4, 0.085, 0.07), scraps * 0.8)
    ivory = lerp(ivory, v3(0.62, 0.3, 0.24), sstep(0.3, 0.1, x) * 0.35)
    end = np.maximum(sstep(BONE_X1 - 0.006, BONE_X1 - 0.002, x), sstep(BONE_X0 + 0.006, BONE_X0 + 0.002, x))
    rn = F['rad'] / F['br']
    w1, w2, _ = worley(np.stack([y, z], 1) * 260, 9.0)
    pores = sstep(0.35, 0.15, w1)
    marrow = lerp(v3(0.3, 0.035, 0.035), v3(0.1, 0.008, 0.012), pores)
    spongy = lerp(v3(0.78, 0.5, 0.44), v3(0.4, 0.07, 0.06), pores)
    sawn = lerp(v3(0.88, 0.83, 0.72), spongy, sstep(0.8, 0.66, rn))
    sawn = lerp(sawn, marrow, sstep(0.56, 0.44, rn + 0.1 * (fbm(P * 60, 115.0, 2) - 0.5)))
    bone_col = lerp(ivory, sawn, end)
    bone_rough = 0.5 + 0.2 * (grain - 0.5) - 0.2 * end * sstep(0.56, 0.44, rn)
    col = lerp(col, bone_col, bone)
    rough = rough + (bone_rough - rough) * bone
    mask = (0.5 + 0.5 * flesh) * (1 - bone) + bone * end * sstep(0.56, 0.44, rn)
    return np.clip(col, 0, 1), np.clip(rough, 0.05, 1), np.clip(mask, 0, 1)

# ------------------------------------------------------------------ high poly
def add_slab(bm):
    seg, rings = 200, 28
    th = np.arange(seg) / seg * math.tau
    r = outline_r(th)
    loops = []
    for k in range(rings + 1):
        yy = T * (-1 + 2 * k / rings)
        e = min(1.0, max(0.0, (abs(yy) - (T - EDGE)) / EDGE))
        inset = EDGE * (1 - math.sqrt(1 - e * e))
        loops.append([bm.verts.new((CX + (r[j] - inset) * math.cos(th[j]), yy, CZ + (r[j] - inset) * math.sin(th[j]))) for j in range(seg)])
    for k in range(rings):
        for j in range(seg):
            bm.faces.new((loops[k][j], loops[k][(j + 1) % seg], loops[k + 1][(j + 1) % seg], loops[k + 1][j]))
    bm.faces.new(loops[0][::-1])
    bm.faces.new(loops[-1])

def add_bone(bm):
    seg, n = 28, 90
    rings = []
    for i in range(n):
        x = BONE_X0 + (BONE_X1 - BONE_X0) * i / (n - 1)
        r, zc = float(bone_r(np.array([x]))[0]), bone_z(x)
        rings.append([bm.verts.new((x, math.cos(a) * r * BONE_SY, zc + math.sin(a) * r * BONE_SZ))
                      for a in (j / seg * math.tau for j in range(seg))])
    for i in range(n - 1):
        for j in range(seg):
            bm.faces.new((rings[i][j], rings[i + 1][j], rings[i + 1][(j + 1) % seg], rings[i][(j + 1) % seg]))
    bm.faces.new(rings[0])
    bm.faces.new(rings[-1][::-1])

def add_sphere(bm, c, rx, ry, rz, seg=32):
    r = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1.0)
    for v in r['verts']:
        v.co = Vector((v.co.x * rx, v.co.y * ry, v.co.z * rz)) + c

def stage_high():
    reset()
    bm = bmesh.new()
    add_slab(bm)
    add_bone(bm)
    # A collar of fat and meat where the bone was scraped clean, and a lump or two on the rim.
    add_sphere(bm, Vector((0.12, 0.0, BONE_Z - 0.012)), 0.075, 0.05, 0.05)
    add_sphere(bm, Vector((0.185, 0.006, BONE_Z + 0.008)), 0.045, 0.037, 0.043)
    add_sphere(bm, Vector((0.225, -0.004, BONE_Z + 0.006)), 0.034, 0.03, 0.036)
    add_sphere(bm, Vector((-0.42, 0.0, -0.2)), 0.05, 0.06, 0.1)
    add_sphere(bm, Vector((-0.3, 0.0, -0.37)), 0.08, 0.058, 0.05)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('high')
    bm.to_mesh(me); bm.free()
    obj = bpy.data.objects.new('high', me)
    bpy.context.scene.collection.objects.link(obj)
    activate(obj)
    me.remesh_voxel_size = VOXEL
    me.remesh_voxel_adaptivity = 0
    bpy.ops.object.voxel_remesh()
    print('remeshed verts', len(obj.data.vertices))
    sm = obj.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.5; sm.iterations = 5
    bpy.ops.object.modifier_apply(modifier='smooth')
    base = obj.copy(); base.data = obj.data.copy(); base.name = 'base'
    bpy.context.scene.collection.objects.link(base)

    activate(obj)
    sub = obj.modifiers.new('sub', 'SUBSURF'); sub.levels = 1
    bpy.ops.object.modifier_apply(modifier='sub')
    relief(obj)
    bpy.ops.object.shade_smooth()
    bpy.ops.wm.save_as_mainfile(filepath=BLEND)

def relief(obj):
    me = obj.data
    n = len(me.vertices)
    co = np.empty(n * 3); me.vertices.foreach_get('co', co); co = co.reshape(n, 3)
    nor = np.empty(n * 3); me.vertices.foreach_get('normal', nor); nor = nor.reshape(n, 3)
    F = fields(co)
    q, face, bone = F['q'], F['face'], F['bone']
    x, y, z = co[:, 0], co[:, 1], co[:, 2]
    fat = np.maximum.reduce([F['rim_fat'], F['top_fat'], F['seam']])
    # The cut: muscle sags a little between seams of firmer fat, and the knife left it uneven.
    cut = 0.0036 * (fbm(q * 8, 201.0, 3) - 0.5) + 0.0022 * fat - 0.0016 * F['seam'] * (1 - fat) \
        + 0.0012 * (fbm(q * np.array([30, 6, 1]), 203.0, 2) - 0.5) + 0.0016 * (fbm(q * 42, 204.0, 2) - 0.5)
    # The outside: lumps of fat, strands of silverskin pulled round the rim.
    thick = sstep(0.018, 0.04, F['fw'])
    st = fbm(np.stack([F['th'] * 9, y * 70, z * 4], 1), 93.0, 3)
    rim = (0.006 + 0.012 * thick) * (fbm(co * 15, 205.0, 3) - 0.5) + 0.005 * (fbm(co * 48, 207.0, 2) - 0.5) + 0.004 * (1 - thick) * (st - 0.5)
    grain = fbm(np.stack([x * 7, y * 85, z * 85], 1), 101.0, 3)
    end = np.maximum(sstep(BONE_X1 - 0.006, BONE_X1 - 0.002, x), sstep(BONE_X0 + 0.006, BONE_X0 + 0.002, x))
    rn = F['rad'] / F['br']
    bn = 0.0026 * (grain - 0.5) + 0.002 * (fbm(co * 26, 209.0, 2) - 0.5) - 0.004 * end * sstep(0.6, 0.4, rn)
    notb = 1 - bone
    disp = notb * (face * cut + (1 - face) * rim) + bone * bn
    me.vertices.foreach_set('co', (co + nor * disp[:, None]).reshape(-1)); me.update()

    mat = bpy.data.materials.new('meat_high'); mat.use_nodes = True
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
    # A re-run finds whatever an earlier stage hid: only the base stays out of the bake
    # (it lies on the high-poly surface and would shade it in the AO pass).
    high.hide_render = low.hide_render = False
    base.hide_render = True
    activate(low)
    # An even mesh, not a decimated one: the slab has to bend anywhere without showing facets.
    low.data.remesh_voxel_size = LOW_VOXEL
    bpy.ops.object.voxel_remesh()
    sm = low.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.5; sm.iterations = 2
    bpy.ops.object.modifier_apply(modifier='smooth')
    tri = low.modifiers.new('tri', 'TRIANGULATE')
    bpy.ops.object.modifier_apply(modifier='tri')
    print('low tris', len(low.data.polygons))
    bpy.ops.object.shade_smooth()
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004)
    bpy.ops.object.mode_set(mode='OBJECT')

    for m in list(bpy.data.materials):
        if m.name.startswith('meat') and m.name != 'meat_high': bpy.data.materials.remove(m)
    for im in list(bpy.data.images):
        if im.name.startswith('meat_'): bpy.data.images.remove(im)
    mat = bpy.data.materials.new('meat'); mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(nd for nd in nt.nodes if nd.type == 'BSDF_PRINCIPLED')
    images = {}
    for name, cs in (('albedo', 'sRGB'), ('normal', 'Non-Color'), ('orm', 'Non-Color'), ('ao', 'Non-Color')):
        img = bpy.data.images.new('meat_' + name, TEX, TEX, alpha=False, float_buffer=False)
        img.colorspace_settings.name = cs
        images[name] = img
    pos_img = bpy.data.images.new('meat_pos', TEX, TEX, alpha=False, float_buffer=True)
    pos_img.colorspace_settings.name = 'Non-Color'
    tex = nt.nodes.new('ShaderNodeTexImage')
    low.data.materials.clear(); low.data.materials.append(mat)

    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 4
    sc.render.bake.use_selected_to_active = True
    sc.render.bake.cage_extrusion = 0.014
    sc.render.bake.max_ray_distance = 0.03
    sc.render.bake.margin = 8
    bpy.ops.object.select_all(action='DESELECT')
    high.select_set(True); low.select_set(True)
    bpy.context.view_layer.objects.active = low

    def bake(kind, image, **kw):
        tex.image = image
        nt.nodes.active = tex
        bpy.ops.object.bake(type=kind, **kw)
        print('baked', kind)
    # Where on the model each texel is, as emission so no lighting gets into it.
    hm = high.data.materials[0].node_tree
    hb = next(nd for nd in hm.nodes if nd.type == 'BSDF_PRINCIPLED')
    out = next(nd for nd in hm.nodes if nd.type == 'OUTPUT_MATERIAL')
    for nd in list(hm.nodes):
        if nd not in (hb, out): hm.nodes.remove(nd)
    em = hm.nodes.new('ShaderNodeEmission')
    geo = hm.nodes.new('ShaderNodeNewGeometry')
    pack = hm.nodes.new('ShaderNodeVectorMath'); pack.operation = 'MULTIPLY_ADD'
    pack.inputs[1].default_value = (0.5, 0.5, 0.5); pack.inputs[2].default_value = (0.5, 0.5, 0.5)
    hm.links.new(geo.outputs['Position'], pack.inputs[0])
    hm.links.new(pack.outputs[0], em.inputs['Color'])
    hm.links.new(em.outputs[0], out.inputs['Surface'])
    sc.cycles.samples = 1
    bake('EMIT', pos_img)
    hm.links.new(hb.outputs[0], out.inputs['Surface'])
    sc.cycles.samples = 4
    bake('NORMAL', images['normal'])
    sc.cycles.samples = 48
    # The low-poly shell must not shade the model it is wrapped around.
    for k in ('visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_shadow'): setattr(low, k, False)
    bake('AO', images['ao'])
    for k in ('visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_shadow'): setattr(low, k, True)

    def px(img):
        a = np.empty(TEX * TEX * 4, dtype=np.float32); img.pixels.foreach_get(a); return a.reshape(-1, 4)
    pos, ao = px(pos_img), px(images['ao'])
    valid = pos[:, :3].sum(axis=1) > 1e-4
    P = (pos[valid, :3].astype(np.float64) - 0.5) * 2
    print('painting texels', len(P))
    col = np.zeros((len(P), 3)); rough = np.zeros(len(P)); mask = np.zeros(len(P))
    for i in range(0, len(P), 400000):
        col[i:i + 400000], rough[i:i + 400000], mask[i:i + 400000] = shade(P[i:i + 400000])
    # Creases hold blood: occlusion darkens the colour and pulls it red.
    a = ao[valid, 0].astype(np.float64)
    deep = sstep(0.75, 0.3, a)[:, None]
    col = col * (0.72 + 0.28 * a[:, None])
    col = col + (col * np.array([[0.7, 0.25, 0.25]]) - col) * deep
    srgb = np.where(col <= 0.0031308, col * 12.92, 1.055 * np.power(np.maximum(col, 1e-9), 1 / 2.4) - 0.055)
    al = np.zeros((TEX * TEX, 4), dtype=np.float32); al[:, :3] = (0.45, 0.06, 0.07); al[:, 3] = 1
    al[valid, :3] = srgb
    images['albedo'].pixels.foreach_set(al.reshape(-1))
    # Occlusion (R), roughness (G), flesh mask (B: 1 muscle, 0.5 fat, 0 bone).
    orm = np.ones((TEX * TEX, 4), dtype=np.float32); orm[:, 1] = 0.4; orm[:, 2] = 0.5
    orm[valid, 0] = a; orm[valid, 1] = rough; orm[valid, 2] = mask
    images['orm'].pixels.foreach_set(orm.reshape(-1))
    for name in ('albedo', 'normal', 'orm'):
        img = images[name]
        img.filepath_raw = os.path.join(WORK, f'meat_{name}.png'); img.file_format = 'PNG'; img.save()
    bpy.data.images.remove(pos_img)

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
        else: o.hide_set(False)
    low.vertex_groups.clear(); low.modifiers.clear()
    arm_data = bpy.data.armatures.new('rig')
    rig = bpy.data.objects.new('rig', arm_data)
    bpy.context.scene.collection.objects.link(rig)
    activate(rig)
    bpy.ops.object.mode_set(mode='EDIT')
    def bone(name, head):
        b = arm_data.edit_bones.new(name); b.head = head; b.tail = head + Vector((0, 0, 0.04))
    bone('bone', Vector((0, 0, 0)))
    for j in range(NY):
        for i in range(NX):
            bone(f'n{i}_{j}', node_rest(i, j))
    bpy.ops.object.mode_set(mode='OBJECT')

    me = low.data
    n = len(me.vertices)
    co = np.empty(n * 3); me.vertices.foreach_get('co', co); co = co.reshape(n, 3)
    groups = {b.name: low.vertex_groups.new(name=b.name) for b in arm_data.bones}
    # The handle is rigid; the meat is carried by the four lattice bones around each vertex.
    rigid = sstep(0.1, 0.19, co[:, 0])
    fv = np.clip((BONE_Z - co[:, 2]) / ROW_DROP, 0, 1) * (NY - 1)
    j0 = np.minimum(fv.astype(int), NY - 2); tv = fv - j0
    hw = np.interp(fv, np.arange(NY), HW)
    fu = np.clip((co[:, 0] - (CX - hw)) / (2 * hw), 0, 1) * (NX - 1)
    i0 = np.minimum(fu.astype(int), NX - 2); tu = fu - i0
    for k in range(n):
        w = [(f'n{i0[k]}_{j0[k]}', (1 - tu[k]) * (1 - tv[k])), (f'n{i0[k] + 1}_{j0[k]}', tu[k] * (1 - tv[k])),
             (f'n{i0[k]}_{j0[k] + 1}', (1 - tu[k]) * tv[k]), (f'n{i0[k] + 1}_{j0[k] + 1}', tu[k] * tv[k])]
        w = [(nm, x * (1 - rigid[k])) for nm, x in w] + [('bone', rigid[k])]
        w = sorted((p for p in w if p[1] > 1e-4), key=lambda p: -p[1])[:4]
        tot = sum(x for _, x in w)
        for nm, x in w: groups[nm].add([k], x / tot, 'REPLACE')
    low.parent = rig
    md = low.modifiers.new('rig', 'ARMATURE'); md.object = rig
    for o in ('high', 'base'):
        if o in bpy.data.objects: bpy.data.objects[o].hide_set(True)
    bpy.ops.object.select_all(action='DESELECT')
    low.select_set(True); rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=os.path.join(WORK, 'meat.glb'), export_format='GLB', use_selection=True,
        export_image_format='WEBP', export_image_quality=84, export_yup=True, export_animations=False,
        export_skins=True, export_all_influences=False, export_tangents=False, export_apply=False)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND)
    print('exported', os.path.getsize(os.path.join(WORK, 'meat.glb')))

# ------------------------------------------------------------------ preview renders
def stage_preview():
    bpy.ops.wm.open_mainfile(filepath=BLEND)
    sc = bpy.context.scene
    show = 'low' if 'low' in bpy.data.objects else 'high'
    for o in bpy.data.objects:
        o.hide_set(False)
        if o.type == 'MESH': o.hide_render = o.name != show
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 40
    sc.render.resolution_x = sc.render.resolution_y = 1000
    sc.view_settings.view_transform = 'Standard'
    world = bpy.data.worlds.new('w'); world.use_nodes = True; sc.world = world
    world.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.55, 0.55, 1)
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3
    sun.rotation_euler = (math.radians(55), 0, math.radians(25)); sc.collection.objects.link(sun)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    views = (('face', (0.1, -2.1, -0.05), (0.09, 0, -0.13), 70), ('threeq', (1.3, -1.5, 0.9), (0.05, 0, -0.12), 60),
             ('rim', (-1.2, -0.9, -1.1), (-0.15, 0, -0.15), 70), ('end', (1.25, -0.6, 0.35), (0.45, 0, 0.08), 110),
             ('close', (-0.25, -0.7, -0.1), (-0.2, 0, -0.1), 60))
    for name, loc, at, lens in views:
        cam.location = loc
        d = Vector(at) - Vector(loc)
        cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        cam.data.lens = lens
        sc.render.filepath = os.path.join(WORK, f'preview_{show}_{name}.png')
        bpy.ops.render.render(write_still=True)

for s in STAGES:
    print('==== stage', s)
    {'high': stage_high, 'low': stage_low, 'rig': stage_rig, 'preview': stage_preview}[s]()
