/**
 * Run from the repository root after build.py. Inspect exported vertices including
 * the neutral morphs. Optionally pass another Saffron.glb path for regression testing.
 */
import {readFileSync} from "node:fs";
import * as T from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import assert from "node:assert/strict";

const file=readFileSync(process.argv[2]??"src/prototypes/characters/Saffron.glb");
const {scene,animations}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),"");
const mixer=new T.AnimationMixer(scene);
const idle=animations.find(a=>a.name==="Idle");
const pose=animations.find(a=>a.name==="TPose");
const meshes=[];
scene.traverse(o=>{if(o.isMesh)meshes.push(o)});
// Recover connected surfaces across glTF attribute splits, retaining the
// original vertex indices so that their normals and paint can be compared.
function topology({attributes:{position},index}){
  const keys=new Map(),edges=new Map(),copies=[];
  const vertices=Array.from({length:position.count},(_,i)=>{
    const key=new T.Vector3().fromBufferAttribute(position,i).toArray().join(',');
    if(!keys.has(key)){keys.set(key,keys.size);copies.push([])}
    const id=keys.get(key);
    copies[id].push(i);
    return id;
  });
  const graph=Array.from({length:keys.size},()=>new Set());
  for(let i=0;i<index.count;i+=3)for(let j=0;j<3;j++){
    const a=vertices[index.getX(i+j)],b=vertices[index.getX(i+(j+1)%3)];
    graph[a].add(b);graph[b].add(a);
    const key=[Math.min(a,b),Math.max(a,b)].join(',');
    edges.set(key,(edges.get(key)??0)+1);
  }
  const seen=new Set(),parts=[];
  for(let i=0;i<graph.length;i++){
    if(seen.has(i))continue;
    const part=new Set([i]);
    for(const j of part){
      seen.add(j);
      for(const k of graph[j])part.add(k);
    }
    parts.push([...part].map(k=>copies[k]));
  }
  return {parts,edges,count:keys.size};
}
// A single garment with a waist and two leg holes has Euler characteristic -1.
const shorts=meshes.find(m=>m.name==='Cycling_shorts').geometry;
const {parts,edges,count}=topology(shorts);
assert.equal(parts.length,1,'Disconnected shorts');
assert.ok([...edges.values()].every(n=>n===1||n===2),'Non-manifold shorts edge');
assert.equal(count-edges.size+shorts.index.count/3,-1,'Unexpected garment openings');
console.log('One connected pair of cycling shorts, waist and two leg openings.');
function sample(t) {
  mixer.setTime(t);
  scene.updateMatrixWorld(true);
  const points={};
  for(const o of meshes) {
    const vs=Array.from({length:o.geometry.attributes.position.count},
        (_,j)=>o.getVertexPosition(j,new T.Vector3()).applyMatrix4(o.matrixWorld).multiplyScalar(250));
    points[o.name]=vs;
  }
  return points;
}
function distance(a,b){
  return a.reduce((d,v,i)=>Math.max(d,v.distanceTo(b[i])),0)
}
mixer.clipAction(idle).play();
const standing=sample(0);
const boots=Object.keys(standing).filter(k=>k.endsWith("quad"));
assert.equal(boots.length,2);
for(let i=1;i<=24;i++) {
  const t=sample(i*idle.duration/24);
  for(const k of boots)assert.ok(distance(standing[k],t[k])<.001);
}
for(const track of idle.tracks) {
  const v=track.values,n=track.getValueSize();
  for(let i=0;i<n;i++)assert.ok(Math.abs(v[i]-v[v.length-n+i])<1e-5);
}
console.log("Idle seam matches. Both skates fixed through",idle.duration,"seconds.");
mixer.stopAllAction();
mixer.clipAction(pose).play();
const neutral=sample(0);
// In neutral the chin and crown caps are level. The face is the lowest
// full-head volume. On each puff only the lobes have appreciable depth,
// height and width. This excludes clips, stars and the hanging zigzag.
const portraits=meshes.filter(o=>o.name==='Portrait'||o.name.endsWith('_puff'));
assert.equal(portraits.length,3,'Expected a portrait and two puffs');
const failures=[];
for(const {name,geometry} of portraits){
  const {normal,color}=geometry.attributes,points=neutral[name];
  assert.ok(normal&&color,name+' requires vertex normals and colours');
  const face=name==='Portrait';
  const span=new T.Box3().setFromPoints(points).getSize(new T.Vector3());
  const threshold=Math.max(...span.toArray())*(face ? .50 : .15);
  const surfaces=topology(geometry).parts.map(groups=>{
    const box=new T.Box3().setFromPoints(groups.map(([i])=>points[i]));
    return {groups,box};
  }).filter(({box})=>Math.min(...box.getSize(new T.Vector3()).toArray())>threshold)
    .sort((a,b)=>a.box.min.y-b.box.min.y);
  assert.ok(surfaces.length,name+' has no sizeable surface to inspect');
  let checked=0,splitNormals=0,splitColours=0;
  for(const {groups,box} of face ? surfaces.slice(0,1) : surfaces){
    for(const ids of groups){
      const y=points[ids[0]].y;
      if(face&&Math.min(y-box.min.y,box.max.y-y)<.002)continue;
      checked++;
      if(ids.length===1)continue;
      const split=(attribute,tolerance)=>{
        const base=new T.Vector3().fromBufferAttribute(attribute,ids[0]);
        return ids.some(i=>base.distanceTo(new T.Vector3().fromBufferAttribute(attribute,i))>tolerance);
      };
      if(split(normal,1e-4))splitNormals++;
      if(split(color,1e-6))splitColours++;
    }
  }
  assert.ok(checked>0,name+' contained only caps');
  console.log(name,checked,'smooth positions,',splitNormals,'normal splits,',splitColours,'colour splits');
  if(splitNormals||splitColours)failures.push(name);
}
assert.ok(!failures.length,'Split normals or paint on smooth portrait surfaces: '+failures.join(', '));
for(const name of Object.keys(neutral).filter(n=>n.startsWith('Left')||n==='Cycling_shorts')) {
  const l=neutral[name],r=neutral[name.replace('Left','Right')];
  const dim=q=>new T.Box3().setFromPoints(q).getSize(new T.Vector3());
  const extent=dim(l).sub(dim(r));
  const origin=v=>new T.Box3().setFromPoints(v).getCenter(new T.Vector3());
  const left=origin(l),right=origin(r);right.x*=-1;

  // Match both sides after reflection. A vertex on a colour seam can be
  // duplicated in the GLB, so compare positions independent of draw order.
  function compare(l,r) {
    const bins=new Map();
    const key=(x,y,z)=>[x,y,z].join(",");
    for (const v of r) {
      const id=key(Math.round(-v.x),Math.round(v.y),Math.round(v.z));
      if(!bins.has(id))bins.set(id,[]);
      bins.get(id).push(v.clone().multiply(new T.Vector3(-1,1,1)));
    }
    let max=0;
    for(const p of l) {
      const [x,y,z]=p.toArray().map(Math.round);
      let d=Infinity;
      const check=arr=>{if(arr)for(const q of arr)d=Math.min(d,p.distanceTo(q))};
      check(bins.get(key(x,y,z)));
      if(d>.001) {
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)
          check(bins.get(key(x+i,y+j,z+k)));
      }
      max=Math.max(max,d);
    }
    return max;
  }
  const delta=Math.max(compare(l,r),compare(r,l));
  assert.ok(delta<.002,name+" diverges by "+delta);
  console.log(name, "extent",dim(l).toArray().map(x=>x.toFixed(2)),
    "max component difference",Math.max(...extent.toArray().map(Math.abs)).toFixed(3),
    "centre delta",left.distanceTo(right).toFixed(3),"max vertex delta",delta.toFixed(6));
}
mixer.stopAllAction();
mixer.clipAction(idle).reset().play();
const restored=sample(0);
for(const name in standing)assert.ok(distance(standing[name],restored[name])<.001);
console.log("Skating pose restored.");
