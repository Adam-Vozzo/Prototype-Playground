"""Check posed and neutral Lyra from the saved Blender scene."""
from pathlib import Path
import sys,json
from mathutils import Matrix,Quaternion
from bpy_extras.object_utils import world_to_camera_view
import bpy,bmesh
from mathutils.bvhtree import BVHTree
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
from set_pose import set_pose
import body
from atelier import V,SCALE,OUT
bpy.ops.wm.open_mainfile(filepath=str(here/'Lyra.blend'))
scene=bpy.context.scene
objs=[o for o in scene.objects if o.type=='MESH']
for s in (1,-1):
    for chain in [body.leg,body.joints]:
        posed=chain(s,False);neutral=chain(s,True)
        L=body.lengths(posed)
        assert max(abs(a-b) for a,b in zip(L,body.lengths(neutral)))<.001
        print(chain.__name__,s,'3D',[round(a,2) for a in L],'projected',[round((b-a).xy.length,2) for a,b in zip(posed,posed[1:])])

# Validate both the editable pair and the exported glTF instances. Sharing
# mesh data alone would still allow an accidental transform on one side.
mirror=Matrix.Diagonal((-1.,1.,1.,1.))
pairs=[(o,scene.objects[o.name.replace('Left · ','Right · ')])
       for o in objs if o.name.startswith('Left · ')]
assert pairs and len(pairs)==sum(o.name.startswith('Right · ') for o in objs)
def read_transform(node):
    x,y,z,w=node.get('rotation',(0,0,0,1))
    return Matrix.LocRotScale(V(node.get('translation',(0,0,0))),Quaternion((w,x,y,z)),V(node.get('scale',(1,1,1))))
with OUT.open('rb') as stream:
    stream.seek(12)
    size=int.from_bytes(stream.read(4),'little')
    assert stream.read(4)==b'JSON'
    nodes=json.loads(stream.read(size))['nodes']
lookup={n['name']:i for i,n in enumerate(nodes) if 'name' in n}
parents={child:i for i,n in enumerate(nodes) for child in n.get('children',[])}
for left,right in pairs:
    assert left.data==right.data
    a,b=lookup[left.name],lookup[right.name]
    assert parents[a]==parents[b] and nodes[a]['mesh']==nodes[b]['mesh'],left.name
    assert read_transform(nodes[b])==mirror@read_transform(nodes[a]),left.name
print('Linked Blender and GLB pairs',len(pairs))

def check_wings(deps,profile):
    worst=0
    for left,right in pairs:
        a=left.evaluated_get(deps)
        b=right.evaluated_get(deps)
        assert len(a.data.vertices)==len(b.data.vertices)
        ma=mirror@a.matrix_world
        mb=b.matrix_world
        worst=max(worst,max(((ma@va.co)-(mb@vb.co)).length for va,vb in zip(a.data.vertices,b.data.vertices)))
    assert worst<1e-5,worst
    print('Maximum mirrored vertex error',worst)
    if profile:
        for side,target in [('Left',(466,1334)),('Right',(575,1106))]:
            obj=scene.objects[side+' · Obsidian scythe'].evaluated_get(deps)
            tip=obj.matrix_world@obj.data.vertices[0].co
            uv=world_to_camera_view(scene,scene.camera,tip)
            xy=V((1080*uv.x,1346*(1-uv.y)))
            print(side,'projected lower tip',tuple(round(c,2) for c in xy))
            assert (xy-V(target)).length<8,(side,xy)
        # Neither the sole nor a wing tip may be cut by the matched frame.
        for obj in objs:
            if not obj.name.startswith(('Platform','Outsole','Last •')):continue
            eo=obj.evaluated_get(deps)
            lowest=min(world_to_camera_view(scene,scene.camera,eo.matrix_world@v.co).y for v in eo.data.vertices)
            assert lowest>0,(obj.name,lowest)

def bounds(points):
    return tuple(round((max(v[i] for v in points)-min(v[i] for v in points))*SCALE,2) for i in range(3))

def audit(neutral,frame):
    set_pose(neutral)
    scene.frame_set(frame)
    print('T-pose' if neutral else 'Matched','frame',frame)
    deps=bpy.context.evaluated_depsgraph_get()
    check_wings(deps,not neutral and frame==0)
    trees={};soles=[];hands=[]
    failed=[]
    for o in objs:
        if o.data.shape_keys:
            assert o.data.shape_keys.key_blocks[1].value==float(neutral),o.name
        eo=o.evaluated_get(deps)
        b=bmesh.new()
        b.from_mesh(eo.data)
        b.transform(eo.matrix_world)
        b.faces.ensure_lookup_table()
        tree=BVHTree.FromBMesh(b)
        n=o.name
        if n.startswith(('Hands','Hand •','Foundation','Gaiter • flare','Mercury','Platform','Outsole','Last •','Bob •','Portrait •','Woven','Black opal • counter')):
            trees[n]=tree
        crossings=[(i,j) for i,j in tree.overlap(tree) if i<j and set(b.faces[i].verts).isdisjoint(b.faces[j].verts)]
        bad=sum(not e.is_manifold or not e.is_contiguous for e in b.edges)
        flat=sum(f.calc_area()<1e-12 for f in b.faces)
        if crossings or bad or flat:
            failed.append(n)
            if '--positions' in sys.argv:
                centers=[b.faces[i].calc_center_median()*SCALE for i,j in crossings]
                if centers:print('Bounds',n,tuple((round(min(v[i] for v in centers),2),round(max(v[i] for v in centers),2)) for i in range(3)))
            print(n,'self,edge,flat',len(crossings),bad,flat,[(i,j) for i,j in crossings[:2]])
        if n.startswith(('Platform','Outsole')):
            soles.append(round(1340-min(v.co.z*SCALE for v in b.verts),3))
        if neutral and n.startswith(('Foundation','Mercury • fitted shell','Portrait • jaw','Bob •','Last •','Hands •')):
            print(n,'width,depth,height',bounds([v.co for v in b.verts]))
        if n.startswith('Hands •'):
            hands.extend(v.co.x*SCALE for v in b.verts)
        b.free()
    for name,tree in trees.items():
        if name.startswith('Gaiter • flare'):
            for p in trees:
                if p.startswith(('Last •','Gaiter • flare')) and name!=p:
                    if tree.overlap(trees[p]):failed.append((name,p))
    print('Hand span',round(max(hands)-min(hands),3),'sole y',soles)
    print('Inspected',len(objs),'meshes. Issues:',failed)
    return failed
scene.frame_set(0)
base={o:o.matrix_world.copy() for o in objs}
for frame in range(121):
    scene.frame_set(frame)
    for o,matrix in base.items():
        if frame==120 or o.name.startswith(('Platform','Outsole')):
            assert matrix==o.matrix_world,(frame,o.name)
errors=audit(False,0)+audit(True,1)
if '--quick' not in sys.argv:errors+=audit(False,60)
set_pose(False)
assert all(m==o.matrix_world for o,m in base.items())
assert not errors,errors
print('Geometry, contact and pose return passed')
