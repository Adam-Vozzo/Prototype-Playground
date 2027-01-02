import test from 'node:test';
import assert from 'node:assert/strict';
import {Group, PerspectiveCamera, Skeleton, SkinnedMesh, Vector3} from 'three';
import {tailor} from '../src/prototypes/lowbeam/regulars/assemble.ts';
import {motion} from '../src/prototypes/lowbeam/regulars/motion.ts';

function mako(t){
 const {geometry,distance,rig,cut}=tailor(0);
 const mesh=new SkinnedMesh(geometry),root=new Group(),bones=rig.bones;
 mesh.add(bones[0]);mesh.bind(new Skeleton(bones));
 mesh.scale.setScalar(cut.scale*.001);root.add(mesh);
 distance.install(mesh,cut.scale);
 t.after(()=>{geometry.dispose();mesh.skeleton.dispose();mesh.material.dispose();});
 return {geometry,mesh,root,bones,rig};
}

test('Mako keeps a valid shared skin and switches back to the close mesh after a distant camera', t=>{
 const {geometry:g,mesh,bones}=mako(t);
 const p=g.attributes.position,weights=g.attributes.skinWeight,links=g.attributes.skinIndex;
 assert.ok(p.count<65536);
 for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
 for(let i=0;i<p.count;i++){
  let sum=0;
  for(let k=0;k<4;k++){
   sum+=weights.getComponent(i,k);
   assert.ok(links.getComponent(i,k)<bones.length);
  }
  assert.ok(Math.abs(sum-1)<1e-6);
 }
 const a=new Vector3(),b=new Vector3(),c=new Vector3(),tri=g.index.array;
 const near=g.drawRange.count;
 assert.ok(near>0&&near%3===0);
 for(let i=0;i<near;i+=3){
  a.fromBufferAttribute(p,tri[i]);b.fromBufferAttribute(p,tri[i+1]);c.fromBufferAttribute(p,tri[i+2]);
  assert.ok(b.sub(a).cross(c.sub(a)).lengthSq()>1e-12,'collapsed face '+(i/3));
 }
 const camera=new PerspectiveCamera(59,1,.01,100);
 camera.position.set(0,1.57,24);camera.updateMatrixWorld(true);
 mesh.onBeforeRender(null,null,camera);
 assert.ok(g.drawRange.count>0&&g.drawRange.count<near*.5);
 assert.ok(g.drawRange.start+g.drawRange.count===tri.length);
 mesh.onAfterRender();
 assert.equal(g.drawRange.start,0);
 assert.equal(g.drawRange.count,near);
});

test('A greeting can turn into a wager and a win without pulling her boots off the deck', t=>{
 const {root,mesh,rig,bones}=mako(t);
 const update=motion(root,mesh,rig);
 root.position.set(149,6.4,-223);root.rotation.y=1.17;
 const foot=rig.legs.map(l=>bones[l.foot]),anchors=foot.map(()=>new Vector3());
 const wrist=bones[rig.arms[0].wrist],track=new Vector3(),p=new Vector3(),eye=new Vector3();
 const changes=new Map([[2,1],[29,2],[52,3],[188,1],[299,2],[412,3]]);
 let raised=false,offered=false;
 for(let i=0;i<525;i++){
  eye.set(1.6*Math.sin(i*.02),1.55,1.7*Math.cos(i*.02));root.localToWorld(eye);
  update(1/60,i/60,eye,1,changes.get(i)??0);
  root.updateMatrixWorld(true);mesh.skeleton.update();
  assert.ok(mesh.skeleton.boneMatrices.every(Number.isFinite));
  for(const [j,b] of foot.entries()){
   b.getWorldPosition(p);
   if(i===0)anchors[j].copy(p);
   assert.ok(p.distanceTo(anchors[j])<.0001);
  }
  root.worldToLocal(wrist.getWorldPosition(p));
  if(i)assert.ok(p.distanceTo(track)<.065,'wrist jumped on frame '+i);
  if(i>188&&i<299&&p.y>1.37)raised=true;
  if(i>299&&i<412&&p.z>.36)offered=true;
  track.copy(p);
 }
 assert.ok(raised&&offered);
});
