import assert from 'node:assert/strict';
import test from 'node:test';
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {bulkhead,cuts,grade,island,islandWidth,position,rim,serviceDeck,shellEdge}
 from '../src/prototypes/lowbeam/freeway/cuts/survey.ts';
import {immersed,lamps} from '../src/prototypes/lowbeam/freeway/cuts/landfall.ts';
import {portal} from '../src/prototypes/lowbeam/freeway/cuts/portal.ts';
import {seaLevel} from '../src/prototypes/lowbeam/freeway/view.ts';
import {Yard} from '../src/prototypes/lowbeam/freeway/waysides/joinery.ts';

const c=cuts.find(c=>c.id===island);
const banks=[[1,c.start],[-1,c.end]];

test('E9 approaches meet the sea wall, with continuous cover until the tube is under the tide',t=>{
 const hull=immersed(c,{lamp(){},beacon(){}});
 const mesh=new Mesh(hull,new MeshBasicMaterial({side:DoubleSide}));
 t.after(()=>{mesh.geometry.dispose();mesh.material.dispose();});
 const ray=new Raycaster();
 ray.ray.direction.set(0,-1,0);
 assert.ok(c.end-c.start-bulkhead(c,1)-bulkhead(c,-1)>240,'open water between the two terminal decks');
 for(const [dir,start] of banks){
  const run=bulkhead(c,dir);
  const level=d=>c.link.at(start+dir*d).y;
  assert.ok(level(0)>seaLevel+2&&level(0)<seaLevel+4);
  assert.ok(level(run)+rim(c,start+dir*run)<seaLevel-1.5,'crown exposed at the end of the deck');
  assert.ok(serviceDeck(run,run)>seaLevel+3);
  for(let d=-53.8;d<run;d+=4.31){
   const width=islandWidth(d,run),s=start+dir*d;
   for(const x of [-width+.2,-13,-9,-3,0,4,10,13,width-.2]){
    position(c,s,x*dir,47,ray.ray.origin);
    const hit=ray.intersectObject(mesh,false)[0];
    const above=d>0||Math.abs(x)>shellEdge;
    assert.equal(!!hit,above,'road / service deck boundary at '+[s,x]);
    if(hit){
     const h=hit.point.y-level(d);
     assert.ok(Math.abs(grade(c,s,x).height-h)<.073,'physical surface differs from survey at '+[s,x]);
     if(Math.abs(x)<shellEdge)assert.ok(h>9.65);
    }
   }
  }
 }
});

test('E9 fittings share a dry footprint and keep a cheaper far tier with the same beacon locations',()=>{
 const lights=[],beacons=[];
 const shell=immersed(c,{lamp:(...l)=>lights.push(l),beacon:(...b)=>beacons.push(b)});
 shell.dispose();
 assert.equal(beacons.length,4);
 let lamp=0;
 for(const [dir,start] of banks){
  const run=bulkhead(c,dir);
  for(const side of [-1,1])for(const d of lamps(run)){
   const [point,,,,reflection,,bearing]=lights[lamp++];
   const p=position(c,start+dir*d,dir*side*(islandWidth(d,run)-.58),0);
   assert.equal(reflection,true);
   assert.ok(Math.hypot(p.x-point[0],p.z-point[2])<.001);
   assert.ok(Math.abs(point[1]-serviceDeck(d,run)-2.16)<.001);
   const outward=new Vector3(Math.cos(bearing),0,Math.sin(bearing));
   assert.ok(outward.dot(c.link.frame(start+dir*d).r)*side*dir>.9,'reflection faces into the sea wall');
  }
  const f=new Yard();
  portal(f,c,dir);
  const far=f.indices.length,n=f.xyz.length;
  f.fine=true;portal(f,c,dir);
  assert.ok(far<(f.indices.length-far)*.45);
  assert.ok(f.xyz.length/3<65535,'keep both tiers in one 16-bit index buffer');
  const towers=beacons.slice(dir===1?0:2,dir===1?2:4);
  for(const [a,b] of [[0,n],[n,f.xyz.length]]){
   const distance=[Infinity,Infinity];
   for(let i=a;i<b;i+=3){
    const x=f.xyz[i],y=f.xyz[i+1],d=-f.xyz[i+2];
    assert.ok(Number.isFinite(x+y+d));
    if(Math.abs(x)>shellEdge)assert.ok(Math.abs(x)<islandWidth(d,run)+1.28,'fitting hangs off the quay');
    if(Math.abs(x)>.99&&Math.abs(x)<10.1)assert.ok(y>=4.62||y<=-.45,'obstruction in E9 traffic');
    if(y<26)continue;
    const p=position(c,start+dir*d,x*dir,y);
    for(const [j,[u,h,v]] of towers.entries())distance[j]=Math.min(distance[j],Math.hypot(p.x-u,p.y-h,p.z-v));
   }
   assert.ok(distance.every(d=>d<.35),'navigation signal has no supporting lens');
  }
 }
 assert.equal(lamp,lights.length);
});
