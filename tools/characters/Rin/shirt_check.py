"""Run through build.py -- --check. Check both sleeves at neutral and full breath."""
import bpy, bmesh
from mathutils.bvhtree import BVHTree

scene=bpy.context.scene
for frame in (0,60):
    scene.frame_set(frame)
    graph=bpy.context.evaluated_depsgraph_get()
    def mesh_of(n):
        obj=bpy.data.objects[n]
        b=bmesh.new()
        b.from_mesh(obj.evaluated_get(graph).data)
        b.transform(obj.matrix_world)
        b.faces.ensure_lookup_table()
        return b
    garment=mesh_of('Cutoff tee')
    tree=BVHTree.FromBMesh(garment)
    crossings=[(i,j) for i,j in tree.overlap(tree)
        if i<j and set(garment.faces[i].verts).isdisjoint(garment.faces[j].verts)]
    assert not crossings,('Fabric self-intersection',frame,len(crossings))
    for name in ('Bracing arm','Bracing arm.001','Torso'):
        skin=mesh_of(name)
        hits=tree.overlap(BVHTree.FromBMesh(skin))
        assert not hits,('Jersey',name,frame,len(hits))
        skin.free()
    garment.free()
    print(f"No shoulder, upper arm or torso clipping at frame {frame}.")
