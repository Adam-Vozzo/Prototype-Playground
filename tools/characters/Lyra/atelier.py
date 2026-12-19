"""Lyra · common construction space is the original orthographic sheet in pixels."""
import math
import bpy, bmesh
from mathutils import Vector as V, Matrix
from math import tau, cos, sin, pi
from pathlib import Path
from functools import lru_cache

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OUT = ROOT / 'src/prototypes/characters/Lyra.glb'
SCALE = 200
# +x toward nose, +y down the page, +d toward camera. glTF faces +Z.
BASE = V((735,1340,0))
BASIS = Matrix(((0,0,-1),(-1,0,0),(0,-1,0)))
def world(p): return (BASIS @ (V(p)-BASE)) / SCALE
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.context.scene.view_settings.view_transform='Standard'
    bpy.context.scene.render.fps=30
    bpy.context.scene.frame_start=0
    bpy.context.scene.frame_end=120

@lru_cache(None)
def rgb(color):
    h=color.strip().lstrip('#')
    if len(h)==3:h=''.join(x*2 for x in h)
    return tuple(((i/255+.055)/1.055)**2.4 if i>10 else i/3294.6 for i in bytes.fromhex(h))+(1.,)
def material(key):
    name = 'Print · '+key
    m=bpy.data.materials.get(name)
    if m:return m
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    m.diffuse_color=bs.inputs['Base Color'].default_value=rgb('ffffff' if key=='Pigment' else key)
    if key=='Pigment':
        c=m.node_tree.nodes.new('ShaderNodeVertexColor')
        c.layer_name='COLOR_0'
        c.location=(-550,200)
        m.node_tree.links.new(c.outputs['Color'],bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value=.47
    m.use_backface_culling=True
    return m

# Matrices operate in paper space. Store both poses before subdivision.
transform=None
def mesh(name, verts, faces, color, smooth=True, sub=0, solid=0, neutral=None):
    verts=list(verts)
    if transform:
        verts,neutral=transform(verts,neutral)
    m=bpy.data.meshes.new(name)
    m.from_pydata([world(v) for v in verts],[],list(faces))
    b=bmesh.new()
    b.from_mesh(m)
    bmesh.ops.recalc_face_normals(b,faces=list(b.faces))
    b.to_mesh(m)
    b.free()
    if isinstance(color,str):m.materials.append(material(color))
    else:
        assert len(color)==len(verts),(name,len(color),len(verts))
        attr=m.color_attributes.new(name='COLOR_0',type='FLOAT_COLOR',domain='POINT')
        attr.data.foreach_set('color',[x for c in color for x in rgb(c)])
        m.materials.append(material('Pigment'))
    if smooth:m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    obj=bpy.data.objects.new(name,m)
    bpy.context.collection.objects.link(obj)
    if neutral is not None:
        assert len(verts)==len(neutral)
        obj.shape_key_add(name='Profile')
        dest=obj.shape_key_add(name='T-pose')
        dest.data.foreach_set('co',[x for v in neutral for x in world(v)])
    if solid:
        mod=obj.modifiers.new('Lining','SOLIDIFY')
        mod.thickness=solid/SCALE;mod.offset=0
    if sub:
        mod=obj.modifiers.new('Surface','SUBSURF')
        mod.levels=mod.render_levels=sub
    return obj

def connect(n,k,closed=False,caps=True):
    f=[]
    for i in range(n if closed else n-1):
        a=i*k;b=(i+1)%n*k
        for j in range(k):
            l=(j+1)%k
            f.append((a+j,a+l,b+l,b+j))
    if caps and not closed:
        f+=[tuple(reversed(range(k))),tuple(range((n-1)*k,n*k))]
    return f

def loft(name, rows, color, sub=0, sides=32):
    pts=[(x+a*cos(j*tau/sides),y,d+b*sin(j*tau/sides)) for x,y,d,a,b in rows for j in range(sides)]
    return mesh(name,pts,connect(len(rows),sides),color,sub=sub)

def tube(name,path,radius,color,sides=10,sub=0,cyclic=False):
    path=list(map(V,path))
    if cyclic and (path[0]-path[-1]).length<.00001:path.pop()
    n=len(path)
    rad=[radius]*n if isinstance(radius,(int,float)) else radius
    pts=[];old=None
    for i,point in enumerate(path):
        f=path[(i+1)%n if cyclic else min(i+1,n-1)]-point
        b=point-path[i-1 if cyclic else max(0,i-1)]
        w=(f.normalized()+b.normalized()).normalized()
        if old is None:
            r=w.cross(V((0,0,1)) if abs(w.z)<.96 else V((1,0,0))).normalized()
        else:r=old.rotation_difference(w)@r
        old=w
        q=w.cross(r)
        pts.extend(point+max(.001,rad[i])*(r*cos(tau*j/sides)+q*sin(tau*j/sides)) for j in range(sides))
    return mesh(name,pts,connect(n,sides,cyclic),color,sub=sub)

def ellipsoid(name,center,radii,color,segments=32,rings=20):
    x,y,d=center
    a,b,c=radii
    return loft(name,[(x,y-b*cos(i*pi/rings),d,a*sin(i*pi/rings),c*sin(i*pi/rings))
                      for i in [.02,*range(1,rings),rings-.02]],color,sides=segments)
