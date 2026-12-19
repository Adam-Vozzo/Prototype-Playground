"""Geometry tools for a hand-painted character. Design units 250 = 1 m."""
import bpy, bmesh, math, random
from math import cos,sin,sqrt,tau,pi,radians
from mathutils import Vector as V, Matrix as M
from pathlib import Path
from functools import lru_cache
HERE=Path(__file__).resolve().parent
OUT=HERE.parents[2]/'src/prototypes/characters/Saffron.glb'
O=V((0,0,0))
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
B=M(((1,0,0),(0,0,-1),(0,1,0)))
def unit(p): return V(p).normalized()
def R(x=0,y=0,z=0):
    return M.Rotation(radians(z),3,'Z')@M.Rotation(radians(y),3,'Y')@M.Rotation(radians(x),3,'X')
def Ax(x,y,z):return M((x,y,z)).transposed()
def Yframe(y,z=Z):
    y=unit(y);x=unit(y.cross(z))
    return Ax(x,y,x.cross(y))
def Zframe(z,y=Y):
    z=unit(z);x=unit(y.cross(z))
    return Ax(x,z.cross(x),z)
def pos(x,y,z=0):return V((x,-y,z))
def transform(p):return B@(V(p)-V((512,-1520.1472,0)))/250
def rgb(col):
    return tuple(bytes.fromhex(col)) if type(col)==str else col
def shade(c,k):return tuple(min(255,max(0,v*k)) for v in rgb(c))
def mix(a,b,t):return tuple(v*(1-t)+w*t for v,w in zip(rgb(a),rgb(b)))
def sp(x,p):return (-1 if x<0 else 1)*abs(x)**p
def steps(n):return [i*tau/n for i in range(n)]
def interp(rows,y):
    if y<rows[0][0]:return rows[0][1:]
    for a,b in zip(rows,rows[1:]):
        if y<=b[0]:
            t=(y-a[0])/(b[0]-a[0])
            return tuple((1-t)*u+t*v for u,v in zip(a[1:],b[1:]))
    return rows[-1][1:]
def newCtrl(name,parent=None):
    c=bpy.data.objects.new(name,None)
    c.empty_display_size=.025;c.rotation_mode='QUATERNION'
    c.parent=parent
    bpy.context.collection.objects.link(c)
    return c
def setup():
    global scene,mat
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.frame_start=0;scene.frame_end=143;scene.render.fps=24
    mat=bpy.data.materials.new('Saffron • hand painted')
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    bs=nodes.get('Principled BSDF')
    bs.inputs['Roughness'].default_value=.87
    color=nodes.new('ShaderNodeVertexColor');color.layer_name='Palette'
    color.location=(-390,250)
    mat.node_tree.links.new(color.outputs[0],bs.inputs[0])
targets=[];morphs=[]
def track(o,name):
    a=o.animation_data;action=a.action;action.name=name+' • '+o.name
    slot=a.action_slot;a.action=None
    tr=a.nla_tracks.new();tr.name=name
    s=tr.strips.new(name,1 if name=='TPose' else 0,action)
    s.extrapolation='NOTHING';s.action_slot=slot
    tr.mute=(name=='TPose')
def setRigid(o,p,r):
    o.location=transform(p)
    o.rotation_quaternion=(B@r@B.transposed()).to_quaternion()
def pose(o,p,r,np,nr):
    delta=B@nr@r.transposed()@B.transposed()
    o.location=transform(np)-delta@transform(p)
    o.rotation_quaternion=delta.to_quaternion()
    for i in (0,1):
        o.keyframe_insert('location',frame=i)
        o.keyframe_insert('rotation_quaternion',frame=i)
    track(o,'TPose')
    o.location=O
    o.rotation_quaternion=R().to_quaternion()
    targets.append(o)
def sway(node,pivot,func):
    for k in range(0,145,6):
        r,d=func(k*tau/144)
        rot=B@r@B.transposed()
        node.rotation_quaternion=rot.to_quaternion()
        node.location=transform(pivot+d)-rot@transform(pivot)
        node.keyframe_insert('rotation_quaternion',frame=k)
        node.keyframe_insert('location',frame=k)
    track(node,'Idle')
# Paint shared by every corner of a vertex, independent of material seams.
skin_vertices={}
class Mesh:
    def __init__(self):
        self.v=[];self.f=[];self.c=[];self.s=[];self.sharp=set();self.m=R();self.t=O
        self.paint={};self.skin=set()
    def side(self,s):
        """Reflect one authored set of loops, preserving the pair's cross-sections."""
        if s<0:
            for v in self.v:v.x=-v.x
            self.f=[list(reversed(f)) for f in self.f]
        return self
    def sub(self,p,m=R()):
        g=Mesh();g.v,g.f,g.c,g.s=self.v,self.f,self.c,self.s
        g.sharp=self.sharp
        g.paint=self.paint;g.skin=self.skin
        g.m=self.m@m;g.t=self.t+self.m@V(p)
        return g
    def vertex(self,p):
        i=len(self.v);self.v.append(self.t+self.m@V(p));return i
    def gradient(self,first,colour,skin=False):
        for i in range(first,len(self.v)):
            self.paint[i]=rgb(colour(self.v[i]))
            if skin:self.skin.add(i)
    def face(self,inds,c,smooth=False):
        self.f.append(inds);self.c.append(rgb(c));self.s.append(smooth)
    def crease(self,a,b):
        self.sharp.add(tuple(sorted((a,b))))
    def band(self,a,b,c,smooth=True,loop=True,corners=()):
        n=len(a)
        for j in range(n if loop else n-1):
            k=(j+1)%n
            self.face([a[j],a[k],b[k],b[j]],c(j) if callable(c) else c,smooth)
        for j in corners:self.crease(a[j],b[j])
    def grid(self,rows,c,caps=True,loop=True,smooth=False,closed=False,creases=(),corners=()):
        ids=[[self.vertex(v) for v in row] for row in rows]
        if closed:ids.append(ids[0])
        n=len(ids[0])
        color=c if callable(c) else (lambda i,j:c)
        for i,(a,b) in enumerate(zip(ids,ids[1:])):
            self.band(a,b,lambda j:color(i,j),smooth,loop,corners)
        for i in creases:
            row=ids[i]
            for j in range(n if loop else n-1):self.crease(row[j],row[(j+1)%n])
        if caps and not closed:
            self.face(ids[0][::-1],color(0,0))
            self.face(ids[-1],color(len(ids)-2,0))
        return ids
    def loft(self,rows,c,n=16,p=1,smooth=False,closed=False,creases=()):
        # y, radii, center z and x, exponent
        rings=[]
        for y,w,h,*more in rows:
            z,x,k=(more+[0,0,p])[:3]
            if len(more)<3:k=p
            rings.append([V((x+w*sp(sin(a),k),y,z+h*sp(cos(a),k))) for a in steps(n)])
        self.grid(rings,c,smooth=smooth,closed=closed,creases=creases)
    def ball(self,p,size,c,n=14,m=9,smooth=True):
        x,y,z=size
        self.sub(p).loft([(sin(a)*y,cos(a)*x,cos(a)*z) for a in [-1.55+i*3.1/m for i in range(m+1)]],c,n,smooth=smooth)
    def disk(self,p,r,h,c,n=16):
        self.sub(p,R(90)).loft([(-h/2,r*.88,r*.88),(-h*.21,r,r),(h*.2,r,r),(h/2,r*.9,r*.9)],c,n,smooth=True,creases=(1,2))
    def box(self,p,size,c,b=2,n=16):
        x,y,z=[s/2 for s in size];b=min(b,x*.7,y*.7,z*.7)
        self.sub(p).loft([(-y,x-b,z-b),(-y+b,x,z),(y-b,x,z),(y,x-b,z-b)],c,n,.24)
    def tube(self,pts,r,c,n=10,smooth=True,closed=False,normal=None):
        pts=[V(p) for p in pts];rings=[]
        prev=None
        for i,p in enumerate(pts):
            v=unit(pts[(i+1)%len(pts)]-pts[i-1]) if closed else unit(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)])
            if normal is not None:
                u=unit(v.cross(normal))
            elif prev is None:
                u=unit(v.cross(Z if abs(v.z)<.94 else X))
            else:u=unit(prev-v*v.dot(prev))
            prev=u;w=v.cross(u)
            a=r[i] if type(r)==list else r
            rx,ry=a if type(a)==tuple else (a,a)
            rings.append([p+u*(rx*cos(t))+w*(ry*sin(t)) for t in steps(n)])
        self.grid(rings,c,smooth=smooth,closed=closed)
    def ring(self,p,sz,r,c,n=20,m=8):
        x,y=sz;self.tube([V(p)+X*(cos(a)*x)+Y*(sin(a)*y) for a in steps(n)],r,c,m,True,True,Z)
    def burst(self,p,w,h,c,d=3):
        outline=[]
        for i in range(16):
            t=i*pi/8;s=[1,.46,.34,.46][i%4]
            outline.append(X*(w*s*sin(t))+Y*(h*s*cos(t)))
        a=self.sub(p)
        a.grid([[v*.93 for v in outline],[v+Z*d*.42 for v in outline],[v*.24+Z*d for v in outline]],c)
    def object(self,name,parent,p,r,np,nr,neutral=None):
        m=bpy.data.meshes.new(name);m.from_pydata([transform(p+r@v) for v in self.v],[],self.f)
        for j,sm in enumerate(self.s):m.polygons[j].use_smooth=sm
        m.materials.append(mat)
        col=m.color_attributes.new(name='Palette',type='BYTE_COLOR',domain='CORNER')
        m.color_attributes.active_color=col
        if self.skin:skin_vertices[m.name]=self.skin
        for a,c in zip(m.polygons,self.c):
            for i in a.loop_indices:
                tint=self.paint.get(m.loops[i].vertex_index,c)
                col.data[i].color_srgb=tuple(min(1,v/255) for v in tint)+(1,)
        bm=bmesh.new();bm.from_mesh(m)
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
        if self.sharp:
            for edge in bm.edges:
                if tuple(sorted(v.index for v in edge.verts)) in self.sharp:edge.smooth=False
        bm.to_mesh(m);bm.free()
        m.update()
        obj=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(obj)
        obj.parent=parent;obj.rotation_mode='QUATERNION'
        pose(obj,p,r,np,nr)
        if neutral:
            assert len(self.v)==len(neutral.v)
            obj.shape_key_add(name='Skating')
            key=obj.shape_key_add(name='Level')
            for d,v in zip(key.data,neutral.v):d.co=transform(p+r@v)
            key.value=1
            for i in (0,1):key.keyframe_insert('value',frame=i)
            key.value=0;track(m.shape_keys,'TPose');targets.append(m.shape_keys)
        return obj
def finish():
    scene.frame_set(0)
    cam=bpy.data.cameras.new('Pose camera');cam.type='ORTHO';cam.ortho_scale=6.144
    camera=bpy.data.objects.new('Pose camera',cam);bpy.context.collection.objects.link(camera)
    camera.location=(0,-16,3.0085888);camera.rotation_euler=(pi/2,0,0)
    scene.camera=camera
    scene.render.resolution_x=1024;scene.render.resolution_y=1536
    scene.render.resolution_percentage=100
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.region_3d.view_perspective='CAMERA';view.shading.color_type='VERTEX'
            view.overlay.show_overlays=False
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'Saffron.blend'),compress=True)
    for t in targets:
        for tr in t.animation_data.nla_tracks:tr.mute=False
    scene.frame_set(0)
    bpy.ops.export_scene.gltf(filepath=str(OUT),export_format='GLB',export_animations=True,export_animation_mode='NLA_TRACKS',
      export_morph=True,export_morph_normal=True,export_force_sampling=True,export_optimize_animation_keep_anim_object=True,
      export_optimize_animation_size=False,export_frame_range=False,export_anim_slide_to_zero=True)
orange='ff8314';amber='e96908';tan='b9663f';cream='ffdda9';shoe='f7d3a1'
brown='392f2f';coal='302728';ink='231a1c';trim='53413d';gold='ffb937';silk='fff0c7'


def finish_paint():
    """Short-range contact shadows and amber secondary light, baked in linear RGB."""
    from mathutils.bvhtree import BVHTree
    meshes=[o.data for o in bpy.context.scene.objects if o.type=='MESH']
    vertices=[];faces=[]
    for m in meshes:
        first=len(vertices);vertices.extend(v.co.copy() for v in m.vertices)
        faces.extend([int(i)+first for i in face.vertices] for face in m.polygons)
    tree=BVHTree.FromPolygons(vertices,faces)
    rays=[V((cos(t)*sqrt(1-k*k),sin(t)*sqrt(1-k*k),k))
          for i in range(23) for k,t in [(sqrt(.02+i/24),i*2.399963)]]
    rim=unit((-1,.07,.23))
    for m in meshes:
        colors=m.color_attributes['Palette'].data
        skin=skin_vertices.get(m.name,())
        ao=[]
        for v in m.vertices:
            n=v.normal
            q=n.to_track_quat('Z','Y').to_matrix()
            p=v.co+n*.001
            occlusion=0
            for ray in rays:
                hit=tree.ray_cast(p,q@ray,.25)
                if hit[3]!=None:occlusion+=sqrt(1-hit[3]/.25)
            ao.append(1-.79*occlusion/len(rays))
        normals=[v.vector.copy() for v in m.corner_normals]
        for poly in m.polygons:
            cap=.12 if 'puff' in m.name else .15 if 'Portrait' in m.name else .20
            for lid in poly.loop_indices:
                i=m.loops[lid].vertex_index
                n=normals[lid]
                gain=(.74+.28*min(1,.7+n.z*.78-.17*n.y))*max(.26,ao[i])
                warm=max(0,n.dot(rim))**16*ao[i]*cap
                a,b,c,_=colors[lid].color
                # Differentiate skin from graphic ink by region. A threshold
                # on the red channel turns subtle blush into visible bands.
                damp=.32 if i in skin else .05 if 'Portrait' in m.name and (b>.26 or a>.55) else .54
                gain=1-damp*(1-gain)
                if 'Portrait' in m.name and i not in skin and a>.50:gain=min(1.18,1.08*gain)
                if 'puff' in m.name:warm*=.24
                colors[lid].color=(min(1,a*gain+.96*warm),min(1,b*gain+.41*warm),min(1,c*gain+.094*warm),1)
