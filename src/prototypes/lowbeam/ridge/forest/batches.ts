import * as T from 'three';
import {geometry,type Shape} from './shape.ts';
import {plots,stride} from './plots.ts';

type Material=(kind:Shape)=>T.ShaderMaterial;
function instanceBuffer(kind:Shape,capacity:number){
  const g=geometry(kind);
  const buffer=new T.InstancedInterleavedBuffer(new Float32Array(capacity*stride),stride);
  buffer.setUsage(T.DynamicDrawUsage);
  g.setAttribute('root',new T.InterleavedBufferAttribute(buffer,4,0));
  g.setAttribute('shape',new T.InterleavedBufferAttribute(buffer,4,4));
  g.setAttribute('info',new T.InterleavedBufferAttribute(buffer,4,8));
  g.instanceCount=0;
  return {g,buffer};
}

function pool(kind:Shape,group:T.Group,material:Material,capacity:number){
  let {g,buffer}=instanceBuffer(kind,capacity);
  const object=new T.Mesh(g,material(kind));
  object.name='Nami · '+kind;
  object.frustumCulled=false;object.matrixAutoUpdate=false;
  // Draw against the mountains' opaque depth and ahead of the sky.
  object.renderOrder=kind==='trunk'?742:kind==='distant'?746:744;
  group.add(object);
  let n=0;
  function grow(){
    const next=instanceBuffer(kind,buffer.count*2);
    next.buffer.array.set(buffer.array);
    g.dispose();g=next.g;buffer=next.buffer;
    object.geometry=g;
  }
  function add(rows:Float32Array,i:number){
    if(n===buffer.array.length)grow();
    const dest=buffer.array;
    for(let k=0;k<stride;k++)dest[n++]=rows[i+k];
  }
  function all(rows:Float32Array){
    if(n+rows.length>buffer.array.length)grow();
    buffer.array.set(rows,n);n+=rows.length;
  }
  function upload(rearCount=0){
    object.visible=n>0;g.instanceCount=n/stride;
    g.userData.mainCount=g.instanceCount;
    g.userData.rearCount=rearCount;
    if(n){
      buffer.clearUpdateRanges();buffer.addUpdateRange(0,n);
      buffer.needsUpdate=true;
    }
    n=0;
  }
  return {add,all,upload};
}

export function batches(group:T.Group,material:Material,field=plots.get()){
  const {trees,grass}=field;
  const distant=pool('distant',group,material,16384);
  const trunks=pool('trunk',group,material,512),cedar=pool('cedar',group,material,512);
  const maple=pool('maple',group,material,256),verge=pool('verge',group,material,2048);
  const layers=[trees,grass];
  const farLimit=1490;
  const depth=Array.from({length:Math.ceil((farLimit+23)/64)},()=>[] as Float32Array[]);
  const last=new T.Vector3(Infinity,0,0),rotation=new T.Quaternion();
  const frustum=new T.Frustum(),projection=new T.Matrix4(),matrix=new T.Matrix4();
  const box=new T.Box3(),sphere=new T.Sphere();
  let prior=0,rear=false;
  // Reuse the selection across nearby poses. The boxes extend past each
  // rendered crown by more than the translation and angular tolerances.
  // The glass has a 244 m far plane and can look behind the driver.
  function update(p:T.Vector3,range:number,edge:number,camera:T.PerspectiveCamera){
    const glass=camera.near<.08&&range>35;
    const old=projection.elements,next=camera.projectionMatrix.elements;
    // The chase lens breathes with speed. A tiny FOV change remains
    // inside the same padded frustum just like a small head movement.
    if(last.distanceToSquared(p)<16&&prior===range&&glass===rear&&Math.abs(rotation.dot(camera.quaternion))>.99986&&
      Math.abs(old[0]-next[0])<.006&&Math.abs(old[5]-next[5])<.006&&old[8]===next[8]&&old[9]===next[9]&&
      old[10]===next[10]&&old[14]===next[14])return;
    last.copy(p);prior=range;rotation.copy(camera.quaternion);
    projection.copy(camera.projectionMatrix);
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(projection,camera.matrixWorldInverse));
    rear=glass;
    for(const layer of layers){
      const plants=layer===grass;
      const radius=(plants?edge*2.2:range)+5,far=plants?radius:farLimit;
      for(const plot of layer){
        const distance2=(plot.x-p.x)**2+(plot.z-p.z)**2;
        if(distance2>(far+23)**2)continue;
        const d=Math.sqrt(distance2);
        const main=frustum.intersectsBox(box.copy(plot.box).expandByScalar(4.5+.055*d));
        if(!main&&(!rear||plants||d>377))continue;
        const records=plot.rows;
        if(!plants)depth[Math.floor(d/64)].push(records);
        if(!main||d>radius+23)continue;
        for(let i=0;i<records.length;i+=stride){
          const x=records[i],y=records[i+1],z=records[i+2],h=records[i+3];
          const r2=(x-p.x)**2+(z-p.z)**2;
          if(r2>radius*radius)continue;
          const pad=4.4+.055*Math.sqrt(r2)+records[i+4];
          if(plants){
            const tile=records[i+5];
            const limit=edge*(tile<8?2.2:tile<14?1.42:1)*(.81+.19*records[i+8])+5;
            if(r2>limit*limit)continue;
            sphere.center.set(x,y+h*.5,z);
            sphere.radius=pad+h*.66;
            if(frustum.intersectsSphere(sphere))verge.add(records,i);
          }else{
            const w=pad+Math.abs(records[i+6])+Math.abs(records[i+7]);
            box.min.set(x-w,y-6,z-w);box.max.set(x+w,y+h+4,z+w);
            if(!frustum.intersectsBox(box))continue;
            trunks.add(records,i);
            box.min.y=y+records[i+5]-4;
            if(frustum.intersectsBox(box))(records[i+9]>0?maple:cedar).add(records,i);
          }
        }
      }
    }
    // Coarse front-to-back order keeps the downhill run from shading
    // whole hillsides of leaves behind the nearest trees.
    // The first six bands also cover the glass, including its corners.
    // Both cameras read the same GPU buffer, with different instance counts.
    let rearCount=0;
    for(let i=0;i<depth.length;i++){
      const band=depth[i];
      for(const rows of band){
        distant.all(rows);
        if(rear&&i<6)rearCount+=rows.length/stride;
      }
      band.length=0;
    }
    distant.upload(rearCount);trunks.upload();cedar.upload();maple.upload();verge.upload();
  }
  function dispose(){
    for(const object of group.children)(object as T.Mesh).geometry.dispose();
    group.clear();
  }
  return {update,dispose};
}

