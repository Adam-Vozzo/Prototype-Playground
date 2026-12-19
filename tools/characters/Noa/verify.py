"""Inspect control loops, packed artwork, gesture, boot contact and idle seam."""
from pathlib import Path
import bpy, bmesh
from mathutils.bvhtree import BVHTree
import struct, json, sys
from mathutils import Vector
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
import neutral
bpy.ops.wm.open_mainfile(filepath=str(here/'Noa.blend'))
scene=bpy.context.scene
scene.frame_set(0)
assert all(i.packed_file for i in bpy.data.images if i.source=='FILE' and i.filepath)
blob=(here.parents[2]/'src/prototypes/characters/Noa.glb').read_bytes()
n=struct.unpack_from('<I', blob,12)[0]
glb=json.loads(blob[20:20+n])
assert {a['name'] for a in glb['animations']}=={'Idle','TPose'}
neutral.audit()
for mesh in glb['meshes']:
    for part in mesh['primitives']:
        attributes=part['attributes']
        assert 'COLOR_0' in attributes and 'COLOR_1' not in attributes, mesh['name']
        if mesh['name'].startswith(('Porcelain','Wish')):
            assert 'TEXCOORD_0' in attributes, mesh['name']
assert len(glb['images'])==2
def surface(o,tpose=False):
    bm=bmesh.new()
    bm.from_mesh(o.data)
    if tpose:
        for v,p in zip(bm.verts,o.data.shape_keys.key_blocks['T-pose'].data):
            v.co=p.co
    bm.transform(o.matrix_world)
    bm.faces.ensure_lookup_table()
    return bm, BVHTree.FromBMesh(bm)
trouble=0
count=0
soles=[]
rest={o:o.matrix_world.copy() for o in scene.objects}
for o in scene.objects:
    if o.type!='MESH': continue
    for tpose in (True,False):
        bm,tree=surface(o,tpose)
        hits=[(a,b) for a,b in tree.overlap(tree) if a<b and set(bm.faces[a].verts).isdisjoint(bm.faces[b].verts)]
        if hits:
            trouble+=1
            print(o.name,'neutral' if tpose else 'posed',len(hits),'crossings',hits[:5])
        if tpose: bm.free()
    loose=sum(not v.link_faces for v in bm.verts)
    edges=sum(not e.is_manifold or not e.is_contiguous for e in bm.edges)
    flat=sum(f.calc_area()<1e-10 for f in bm.faces)
    if loose or edges or flat:
        print(o.name,loose,'loose',edges,'bad edges',flat,'flat')
        trouble+=1
    count+=len(bm.faces)
    assert len(o['guides'])==6*len(o.data.edges)
    if o.name.startswith('Foam'):
        soles.append(o)
        assert abs(min(v.co.z for v in bm.verts))<1e-5
        assert len([v for v in bm.verts if abs(v.co.z)<1e-5])>6
    bm.free()
assert len(soles)==2
print(count,'polygons',trouble,'flagged objects')

def points(o,tpose=False):
    v=o.data.shape_keys.key_blocks['T-pose'].data if tpose else o.data.vertices
    return [o.matrix_world@p.co for p in v]

# The thumb changes opposition with the gesture. All nine free loops
# stay centered on one short line from the saddle to the rounded end.
for side in ('raised','lowered'):
    hand=scene.objects['Glove • '+side]
    for neutral_pose in (False,True):
        v=points(hand,neutral_pose)
        shaft=v[hand['thumbStart']:]
        assert len(shaft)==9*16
        axis=[sum(shaft[i:i+16],Vector())/16 for i in range(0,len(shaft),16)]
        line=axis[-1]-axis[0]
        assert abs(line.length*115-27)<.001
        assert max((p-axis[0]).cross(line.normalized()).length*115 for p in axis)<.001
        assert all((b-a).dot(line)>0 for a,b in zip(axis,axis[1:]))
        radii=[max((v-p).length for v in shaft[i*16:(i+1)*16]) for i,p in enumerate(axis)]
        assert all(b<a for a,b in zip(radii,radii[1:]))
        assert .2<radii[-1]/radii[0]<.3

def mirror(a,b,n=None):
    left,right=points(a,True),points(b,True)
    assert len(left)==len(right)
    for i,p in enumerate(left):
        # Reflected vane sections wind opposite ways around the shaft.
        q=right[i-i%n+(-i)%n if n else i]
        assert (p-Vector((-q.x,q.y,q.z))).length*115<.001, (a.name,i,p,q)
    if n:
        # Vanes only rotate and translate. Flexible gloves may bend.
        for ob,flat in [(a,left),(b,right)]:
            src=ob.data.vertices
            for edge in ob.data.edges:
                i,j=edge.vertices
                assert abs((src[i].co-src[j].co).length-(flat[i]-flat[j]).length)*115<.001,ob.name

mirror(scene.objects['Glove • raised'],scene.objects['Glove • lowered'])
assert not any(o.name.startswith('Scapular arch') for o in scene.objects)
fans=[o for o in scene.objects if o.type=='MESH' and o.parent.name.startswith('Flight')]
assert len(fans)==16
for k in range(1,9):
    mirror(scene.objects[f'Flight R feather {k}'],scene.objects[f'Flight L feather {k}'],8)
print('Straight thumb axes, mirrored neutral gloves and eight matched vanes per side')

def clearance(tpose=False):
    # A floating wing needs air between all of its faces and the character,
    # including the rear hair, wrist rolls and the extended neutral arms.
    parts=([o for o in scene.objects if o.type=='MESH' and o not in fans],fans)
    trees=[]
    for group in parts:
        verts,faces=[],[]
        for ob in group:
            start=len(verts)
            verts.extend(points(ob,tpose))
            faces.extend(tuple(start+i for i in p.vertices) for p in ob.data.polygons)
        trees.append(BVHTree.FromPolygons(verts,faces))
    assert not trees[0].overlap(trees[1]),scene.frame_current
    return min(trees[0].find_nearest(v)[3] for v in verts)*115
gaps=[clearance(True)]
face=next(o for o in scene.objects if o.name.startswith('Porcelain'))
glove=scene.objects['Glove • raised']
def position(o,indices):
    return sum((o.matrix_world@o.data.vertices[i].co for i in indices),Vector())/len(indices)
distances,cosines=[],[]
forward=Vector((0,-1,0))
def depth(p):
    return p.dot(forward)*115
def check_wrist(side):
    arm=scene.objects['Bare arm • '+side]
    cuff=scene.objects['Cuff • '+side]
    hand=scene.objects['Glove • '+side]
    elbow=position(arm,range(6*16,7*16))
    wrist=position(arm,range(len(arm.data.vertices)-16,len(arm.data.vertices)))
    band=position(cuff,range(len(cuff.data.vertices)))
    heel=position(hand,range(40))
    # The roll surrounds the wrist with the palm seated in its opening.
    assert (wrist-band).length < .31*(wrist-elbow).length, (side,frame)
    assert (wrist-heel).length*115<11, (side,frame)
    return elbow,wrist
for frame in range(scene.frame_end+2):
    scene.frame_set(frame)
    assert all(sole.matrix_world==rest[sole] for sole in soles)
    elbow,wrist=check_wrist('raised')
    check_wrist('lowered')
    base=position(glove,glove['indexBase'])
    tip=position(glove,glove['indexTip'])
    cosines.append((tip-base).normalized().dot(forward))
    assert depth(elbow)<depth(wrist)<depth(base)<depth(tip),frame
    assert depth(tip)-depth(base)>43 and cosines[-1]>.85, frame
    distances.append(depth(tip)-max(depth(face.matrix_world@v.co) for v in face.data.vertices))
    if frame%10==0:
        gaps.append(clearance())
        for o in (face,scene.objects['Wish • sleeveless shift'],scene.objects['Kilting • pearl plaid']):
            bm,tree=surface(o)
            for part in ('Glove • raised','Cuff • raised','Glove • lowered','Cuff • lowered'):
                other,index=surface(scene.objects[part])
                assert not tree.overlap(index), (frame,part,o.name)
                other.free()
            bm.free()
print('Forward index dot product',min(cosines),max(cosines))
print('Fingertip depth ahead of nearest face vertex',min(distances),max(distances))
print('Nearest floating vane vertex to character, sampled',min(gaps))
assert min(gaps)>5
assert min(distances)>60
for o,m in rest.items():
    assert max(abs(x) for r in (o.matrix_world-m) for x in r)<1e-5
print('Stationary feet and loop seam checked')
assert trouble==0
