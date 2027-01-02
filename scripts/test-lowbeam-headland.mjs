import assert from 'node:assert/strict';
import test from 'node:test';
import {BufferGeometry, DoubleSide, Float32BufferAttribute, Ray} from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {cruiseLinks,toCity,toPass} from '../src/prototypes/lowbeam/freeway/layout/pass.ts';
import {seaLevel} from '../src/prototypes/lowbeam/freeway/view.ts';
import {plots,stride} from '../src/prototypes/lowbeam/ridge/forest/plots.ts';
import {groundForest} from '../src/prototypes/lowbeam/ridge/forest/roots.ts';
import {rocks} from '../src/prototypes/lowbeam/ridge/land/rocks.ts';
import {Skyline} from '../src/prototypes/lowbeam/ridge/land/surface.ts';
import {terrain} from '../src/prototypes/lowbeam/ridge/land/terrain.ts';

function build(job){
  let step;
  do step=job.next();while(!step.done);
  return step.value;
}

// Cast against actual, Float32 triangles. The analytic height function is not
// what the player sees across a change in resolution or at the shore.
function surface(t,sheet,dir){
  const g=new BufferGeometry();
  t.after(()=>g.dispose());
  g.setAttribute('position',new Float32BufferAttribute(sheet.xyz,3));
  g.setIndex([...sheet.index]);
  const bvh=new MeshBVH(g),ray=new Ray();
  ray.direction.set(0,dir,0);
  return (x,z)=>{
    ray.origin.set(x,-dir*1400,z);
    return bvh.raycastFirst(ray,DoubleSide)?.point.y;
  };
}

test('Nami terrain and boulders clear both sides of the Beacon Hill fork and the pass',t=>{
  const sky=new Skyline();
  for(const mesh of [terrain,rocks]){
    const top=surface(t,build(mesh(sky,true)),-1);
    let supported=0;
    for(const id of [15,16,17,69,70,71,108]){
      const road=cruiseLinks[id];
      for(let s=0;s<road.length;s+=id===108?1:3){
        for(const f of [-1,-.5,0,.5,1]){
          const p=road.at(s,f*road.half(s)).applyMatrix4(toPass);
          const h=top(p.x,p.z);
          if(h===undefined)continue;
          assert.ok(h<p.y-.05,mesh.name+' touches road '+id+' at '+[s,f]);
          supported++;
        }
      }
    }
    if(mesh===terrain)assert.ok(supported>1000,'keep the actual slopes alongside Nami');
  }
});

test('coastal trees meet the lower of the two drawn ground surfaces, above the tide',t=>{
  const land=build(terrain(new Skyline(),true)),floor=surface(t,land,1);
  const sea=seaLevel-toCity.elements[13],initial=plots.get();
  const planted=build(groundForest(land,initial,sea));
  let count=0;
  for(const {rows} of planted.trees)for(let i=0;i<rows.length;i+=stride){
    const x=rows[i],y=rows[i+1],z=rows[i+2];
    assert.ok(y>sea&&Math.abs(y-floor(x,z))<.001,'unseated trunk at '+[x,y,z]);
    count++;
  }
  assert.ok(count>33000,'retain the forest on the uphill side');
});
