import * as T from 'three';
import type {Sheet} from './surface.ts';
import type {ReliefMask} from './sight.ts';

export function drawSheet(scene:T.Scene,data:Sheet,mask:ReliefMask,material:T.ShaderMaterial,name:string){
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(data.xyz,3));
  geometry.setAttribute('normal',new T.BufferAttribute(data.normal,3,true));
  geometry.setAttribute('detail',new T.BufferAttribute(data.detail,4,true));
  const patches=data.patches.map(p=>({
    box:new T.Box3(new T.Vector3(p.x0,p.y0,p.z0),new T.Vector3(p.x1,p.y1,p.z1)),
    near:data.index.subarray(p.first,p.first+p.count),
    far:p.farFirst!==undefined?data.index.subarray(p.farFirst,p.farFirst+p.farCount!):undefined,
    reach:p.reach,last:undefined as Uint32Array|undefined,
  }));
  const capacity=patches.reduce((n,p)=>n+Math.max(p.near.length,p.far?.length??0),0);
  const array=new Uint32Array(capacity);
  const selected=new T.BufferAttribute(array,1).setUsage(T.DynamicDrawUsage);
  geometry.setIndex(selected);geometry.setDrawRange(0,0);
  const mesh=new T.Mesh(geometry,material);
  mesh.name=name;mesh.frustumCulled=false;
  mesh.matrixAutoUpdate=false;mesh.renderOrder=730;
  scene.add(mesh);

  // Keep the 244 m rear glass pass inside the selected set. Patch data and
  // index views are permanent. Upload only on a visibility or LOD change.
  function select(eye:T.Vector3,frustum:T.Frustum,quality:number){
    const rear=quality===0?48:265,near=quality===0?116:quality>1?438:276;
    // The 244 m rear frustum spans ±.9 and ±.3 in tangent space.
    // Its corners are 336.3 m from the eye, slightly beyond the full-detail ring.
    const glass=quality===0?0:338;
    let changed=false,count=0;
    for(let i=0;i<patches.length;i++){
      const a=patches[i],d=a.box.distanceToPoint(eye);
      let list:Uint32Array|undefined;
      if(d<=a.reach&&(d<=rear||(d<=glass||frustum.intersectsBox(a.box))&&!mask.hidden(eye,a.box))){
        list=d>near&&a.far?a.far:a.near;
      }
      if(list!==a.last){changed=true;a.last=list;}
      if(list){
        if(changed)array.set(list,count);
        count+=list.length;
      }
    }
    if(changed){
      geometry.setDrawRange(0,count);
      selected.clearUpdateRanges();
      if(count){selected.addUpdateRange(0,count);selected.needsUpdate=true;}
    }
  }
  return {select,dispose(){mesh.removeFromParent();geometry.dispose();}};
}
