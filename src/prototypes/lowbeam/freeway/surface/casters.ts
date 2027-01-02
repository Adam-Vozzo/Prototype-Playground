import * as T from 'three';
import { models } from '../../chassis.ts';
import { shapes, type Shape } from '../../fleet/dimensions.ts';
import type { FleetCar } from '../../fleet/index.ts';

// Only silhouettes matter to the small lamps. A tyre still needs to reach
// the paving and a truck needs its box, but neither needs its trim, optics
// or tessellated rims in four additional views.
function shell(s:Shape){
  const {w,front,rear,screen,hatch,brow,crown,height,sill,radius,axles}=s;
  const vertices:number[]=[],indices:number[]=[];
  const outline=(x:number,z0:number,z1:number,lo:number,hi:number,r:number)=>{
    const end=vertices.length/3;
    vertices.push(-x+r,lo,z0, x-r,lo,z0, x,lo,z0+r, x,hi,z1-r,
      x-r,hi,z1, -x+r,hi,z1,-x,hi,z1-r,-x,lo,z0+r);
    return end;
  };
  const strip=(base:number,n:number)=>{
    for(let j=0;j<n;j++){
      const a=base+j,b=base+(j+1)%n;
      indices.push(a,b,b+n,a,b+n,a+n);
    }
  };
  const cap=(base:number,n:number)=>{
    for(let j=1;j<n-1;j++)indices.push(base,base+j,base+j+1);
  };
  strip(outline(w-.044,front+.08,rear-.08,sill,sill,.165),8);
  strip(outline(w,front,rear,s.nose,s.deck,.13),8);
  strip(outline(w-.052,screen,hatch,s.waist,s.waist,.08),8);
  cap(outline(w-s.inset,brow,crown,height,height,.12),8);
  function box(a:number,b:number,y:number,top:number,start:number,end:number){
    const base=vertices.length/3;
    for(const h of [y,top])vertices.push(a,h,start,b,h,start,b,h,end,a,h,end);
    strip(base,4);cap(base+4,4);
  }
  // Contact patch and shoulder, separated enough to let light reach the axle gap.
  for(const z of axles)for(const side of [-1,1]){
    const a=w*side,b=a-.221*side;
    box(a,b,0,radius*1.65,z-radius*.73,z+radius*.73);
  }
  if(s.kind===5)box(-1.135,1.135,.86,3.48,-1.755,3.7);
  return {vertices,indices};
}

const cars=models.map(({half,nose},id)=>shell({
  ...shapes[id===2?0:1],w:half,front:-nose,rear:nose,
  sill:.125,nose:.725,deck:.81,waist:.859,screen:id===1?-1.29:-.99,
  brow:id===1?-.59:-.33,crown:id===2?.98:.67,hatch:nose-.45,
  height:[1.34,1.205,1.414][id]
}));
const fleet=shapes.map(shell);
const capacity=96;
const templates=[...cars,...fleet];

export function castTraffic(material:T.Material){
  const geometry=new T.BufferGeometry();
  const data=new Float32Array(capacity*Math.max(...templates.map(v=>v.vertices.length)));
  const faces=new Uint16Array(capacity*Math.max(...templates.map(v=>v.indices.length)));
  const points=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage);
  const elements=new T.BufferAttribute(faces,1).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',points);
  geometry.setIndex(elements);
  const mesh=new T.Mesh(geometry,material);
  mesh.frustumCulled=false;
  mesh.matrixAutoUpdate=false;
  mesh.name='Vehicles / light silhouettes';
  const previous:typeof templates=[];
  let cursor=0,position=0,index=0,changed=false,rebuild=false;
  function append(hull:typeof templates[number],matrix:T.Matrix4){
    if(cursor>=capacity)return;
    const e=matrix.elements,base=position/3;
    if(previous[cursor]!==hull)rebuild=changed=true;
    previous[cursor++]=hull;
    if(rebuild)for(const i of hull.indices)faces[index++]=base+i;
    else index+=hull.indices.length;
    const v=hull.vertices;
    for(let j=0;j<v.length;j+=3){
      const x=v[j],y=v[j+1],z=v[j+2];
      for(let k=0;k<3;k++){
        const p=Math.fround(e[k]*x+e[k+4]*y+e[k+8]*z+e[k+12]);
        if(data[position]!==p)changed=true;
        data[position++]=p;
      }
    }
  }
  function update(scene:T.Scene,anchor:T.Vector3,active:T.Group,car:number,vehicles:readonly FleetCar[]){
    cursor=position=index=0;changed=rebuild=false;
    active.updateWorldMatrix(true,false);
    append(cars[car],active.matrixWorld);
    for(const obj of scene.children){
      if(obj!==active&&obj.visible&&obj.userData.ownedCar){
        obj.updateWorldMatrix(false,false);
        append(cars[obj.userData.modelId],obj.matrixWorld);
      }
    }
    for(const item of vehicles){
      const e=item.matrix.elements;
      if(Math.abs(e[13]-anchor.y)>6||(e[12]-anchor.x)**2+(e[14]-anchor.z)**2>45**2)continue;
      append(fleet[item.kind],item.matrix);
    }
    if(cursor!==previous.length)changed=true;
    previous.length=cursor;
    if(rebuild){
      elements.clearUpdateRanges();elements.addUpdateRange(0,index);
      elements.needsUpdate=true;
    }
    if(changed){
      points.clearUpdateRanges();points.addUpdateRange(0,position);
      points.needsUpdate=true;
      geometry.setDrawRange(0,index);
    }
    return changed;
  }
  return {mesh,update,dispose(){geometry.dispose();}};
}
