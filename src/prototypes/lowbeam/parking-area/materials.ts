import * as T from 'three';
import { placeSite } from '../freeway/service-sites.ts';
import { skyClub } from './plan.ts';
import { tableShadows } from './contacts.ts';

// Yard keeps a separate quad for each side of each section, including
// around pipes. Join the shading across shallow bends in rolled stock,
// leaving right angles, end caps and the flats of square tube alone.
// Printed faces retain their sheet coordinates. The remaining UVs carry
// distance from a face's centre in millimetres, for worn and rolled edges.
export function finishPlaza(geometry:T.BufferGeometry,span:boolean,link:number){
  const p=geometry.getAttribute('plan').array,ink=geometry.getAttribute('ink').array;
  const uv=geometry.getAttribute('uv').array,idx=geometry.index!.array;
  const n=new Int8Array(ink.length),last=new Int32Array(16384);
  const bank=!span&&skyClub(link)?127:-127;
  const id=placeSite(link)?.id??0;
  // The sign of W identifies the staircase bank. On occupied tabletops
  // its magnitude also selects supper, coffee or a vending can.
  const supper=id>33?-23.8:18.2,drink=id%34===14?3:2;
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),d=new T.Vector3();
  const normal=new T.Vector3(),sum=new T.Vector3();
  for(let j=3;j<n.length;j+=4)n[j]=bank;
  for(let k=0;k+5<idx.length;k+=3){
    const i=idx[k];
    // Bosses, annular caps and fan triangles can share vertices.
    if(idx[k+1]!==i+1||idx[k+2]!==i+2||idx[k+3]!==i||idx[k+4]!==i+2||idx[k+5]!==i+3)continue;
    k+=3;
    const type=ink[i*4+3];
    const sleeve=type<0&&ink[i*4]<.6;
    if(type>=8||type<0&&!sleeve)continue;
    a.fromArray(p,3*i);b.fromArray(p,3*i+3);c.fromArray(p,3*i+6);d.fromArray(p,3*i+9);
    const w=Math.min(32767,Math.round(a.distanceTo(b)*500));
    const h=Math.min(32767,Math.round(b.distanceTo(c)*500));
    if(!w||!h)continue;
    if(type===1&&Math.abs(a.y-.895)<.002&&Math.abs(a.z+35.25)<.51){
      const index=Math.abs(a.x-supper)<1?1:Math.abs(a.x+supper)<1?drink:0;
      if(index)for(let j=i;j<i+4;j++)n[4*j+3]=Math.sign(bank)*32*index;
    }
    const round=type===2||type===6||sleeve;
    if(round)normal.crossVectors(c.sub(a),d.sub(b)).normalize();
    for(let j=i;j<i+4;j++){
      if(!sleeve){
        uv[j*2]=32768+(j===i||j===i+3?-w:w);
        uv[j*2+1]=32768+(j<i+2?-h:h);
      }
      if(!round)continue;
      const x=p[3*j],y=p[3*j+1],z=p[3*j+2],o=4*j;
      const key=(Math.imul(x*4096,73856093)^Math.imul(y*4096,19349663)^Math.imul(z*4096,83492791))&16383;
      const q=last[key]-1;
      last[key]=j+1;
      sum.copy(normal);
      if(q>=0&&ink[q*4+3]===type&&p[3*q]===x&&p[3*q+1]===y&&p[3*q+2]===z){
        sum.fromArray(n,q*4).multiplyScalar(1/127);
        const dot=sum.dot(normal);
        if(dot>.46&&dot<.995){
          sum.add(normal).normalize();
          n[q*4]=Math.round(127*sum.x);n[q*4+1]=Math.round(127*sum.y);n[q*4+2]=Math.round(127*sum.z);
        }else sum.copy(normal);
      }
      n[o]=Math.round(127*sum.x);n[o+1]=Math.round(127*sum.y);n[o+2]=Math.round(127*sum.z);
    }
  }
  geometry.setAttribute('rolled',new T.BufferAttribute(n,4,true));
}

const size=256,area=size*size;
const byte=(v:number)=>Math.max(0,Math.min(255,Math.round(255*v)));

// In a small patch of exposed aggregate the chips have flat tops, a
// different colour from the cement, and a rim. Derive the slope from
// the same height field. No light or view information goes in this layer.
function aggregate(texels:Uint8Array){
  let seed=585103;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const height=new Float32Array(area),tint=new Float32Array(area);
  const at=(x:number,y:number)=>(x&255)+((y&255)<<8);
  for(let i=0;i<area;i++){
    height[i]=.25*(random()-.5);
    tint[i]=.5+.36*(random()-.5);
  }
  for(let i=0;i<3100;i++){
    const x=Math.floor(random()*size),y=Math.floor(random()*size),pit=i>2200;
    const radius=pit?.52+random()*1.25:1.1+random()**2*4.4;
    const a=random()*Math.PI,cs=Math.cos(a)/radius,sn=Math.sin(a)/radius;
    const width=1+random()*1.4,reach=Math.ceil(radius);
    const albedo=pit?.09:.13+.79*random(),level=pit?-.61:random()*.34-.085;
    for(let v=-reach;v<=reach;v++)for(let u=-reach;u<=reach;u++){
      const r=(cs*u+sn*v)**2+((cs*v-sn*u)*width)**2;
      if(r>=1)continue;
      const j=at(x+u,y+v),coverage=Math.min(1,(1-r)*2.8);
      height[j]+=coverage*level;
      tint[j]+=coverage*(albedo-tint[j])*.89;
    }
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=at(x,y);
    texels[4*i]=byte(.5+height[at(x-1,y)]-height[at(x+1,y)]);
    texels[4*i+1]=byte(.5+height[at(x,y-1)]-height[at(x,y+1)]);
    texels[4*i+2]=byte(tint[i]);
    texels[4*i+3]=byte(.5+height[i]);
  }
}

// One diffuse bounce from a horizontal Lambertian receiver. Normalise all
// distances by the fitting height, so a table, a landing and an entire
// forecourt can share the integral. Rays sample the lower hemisphere in
// equal solid angles. Each hit sees a cosine-weighted inverse-square lamp.
// Store the response for four orientations: down, inward, outward, across.
function returnLight(texels:Uint8Array){
  const rings=10,sectors=12,count=rings*sectors;
  const rayX=new Float32Array(count),rayY=new Float32Array(count),rayZ=new Float32Array(count);
  for(let i=0;i<count;i++){
    const y=(Math.floor(i/sectors)+.5)/rings,a=Math.PI*((i%sectors)+.5)/sectors;
    rayX[i]=Math.sqrt(1-y*y)*Math.cos(a);
    rayY[i]=y;
    rayZ[i]=Math.sqrt(1-y*y)*Math.sin(a);
  }
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const radius=4*x/31,height=3*y/31;
    let down=0,inward=0,outward=0,side=0;
    for(let j=0;j<count;j++){
      const t=height/rayY[j];
      const xHit=radius-t*rayX[j],zHit=t*rayZ[j];
      const d2=1+xHit*xHit+zHit*zHit;
      const light=(2/count)/(d2*Math.sqrt(d2));
      down+=light*rayY[j];
      inward+=light*Math.max(0,rayX[j]);
      outward+=light*Math.max(0,-rayX[j]);
      side+=light*.5*rayZ[j];
    }
    const i=4*(area+y*size+x);
    texels[i]=byte(Math.sqrt(down));texels[i+1]=byte(Math.sqrt(inward));
    texels[i+2]=byte(Math.sqrt(outward));texels[i+3]=byte(Math.sqrt(side));
  }
}

export function plazaSurface(){
  const texels=new Uint8Array(area*8);
  aggregate(texels);
  returnLight(texels);
  tableShadows(texels);
  const map=new T.DataArrayTexture(texels,size,size,2);
  map.name='Parking area / aggregate and diffuse return';
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  return map;
}
