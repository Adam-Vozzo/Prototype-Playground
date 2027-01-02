import { Color, BufferAttribute, Vector3 } from 'three';
import type { Print } from '../stations/print.ts';
import { type Yard, type Point, steel, nickel, paint, black, rubber } from './joinery.ts';
import { sleeve } from './wrappers.ts';

// The ordinary Yard is also used by the parking area and the pass. Keep
// these finishes and the indexed, smooth sections local to the stalls.
export const glaze=13, peel=14, broth=15, leaf=16, rind=17, tile=18, cloth=19;
export const paperInk=20,clockHand=21,pegboard=22,worktop=23,post=24,lens=25,bunting=26;
const tint=new Color();
const profileRanges=new WeakMap<Yard,number[]>();

// Yard blocks share their eight corners, so only blend the normals on
// the turned courses. Work in the assembled frame after any nested pitches.
export function profileNormals(f:Yard){
  const ranges=profileRanges.get(f)??[],indices=f.indices;
  const normals=new Float32Array(f.xyz.length),packed=new Int8Array(f.xyz.length);
  const a=new Vector3(),b=new Vector3(),c=new Vector3();
  for(let j=0;j<ranges.length;j+=2){
    for(let i=ranges[j];i<ranges[j+1];i+=3){
      a.fromArray(f.xyz,indices[i]*3);
      b.fromArray(f.xyz,indices[i+1]*3).sub(a);
      c.fromArray(f.xyz,indices[i+2]*3).sub(a);
      b.cross(c);
      for(let t=i;t<i+3;t++){
        const k=indices[t]*3;
        normals[k]+=b.x;normals[k+1]+=b.y;normals[k+2]+=b.z;
      }
    }
  }
  for(let j=0;j<normals.length;j+=3){
    const scale=127/Math.sqrt(normals[j]**2+normals[j+1]**2+normals[j+2]**2+1e-28);
    for(let k=j;k<j+3;k++)packed[k]=Math.round(normals[k]*scale);
  }
  return new BufferAttribute(packed,3,true);
}
type Profile=[height:number,radius:number][];

// Share the vertices of each curved course. A hard rim, foot or joint gets
// a separate course. On the axis the last fan ends in one vertex.
export function spun(f:Yard,x:number,y:number,z:number,profile:Profile,c:number,finish=steel,n=12,depth=1){
  tint.setHex(c);
  const start=f.indices.length;
  let last=-1,previous=0;
  for(const [h,r] of profile){
    const first=f.xyz.length/3;
    for(let i=0;i<(r?n:1);i++){
      const a=i*2*Math.PI/n;
      f.xyz.push(x+r*Math.sin(a),y+h,z+depth*r*Math.cos(a));
      f.inks.push(tint.r,tint.g,tint.b,finish);
      f.anchors.push(1);
    }
    if(last>=0)for(let i=0;i<n;i++){
      const next=(i+1)%n;
      if(previous)f.indices.push(last+i,last+next,r?first+next:first);
      if(r)f.indices.push(previous?last+i:last,first+next,first+i);
    }
    previous=r;last=first;
  }
  let ranges=profileRanges.get(f);
  if(!ranges){ranges=[];profileRanges.set(f,ranges);}
  ranges.push(start,f.indices.length);
}

// Fold a sheet through a shallow bevel. The broad face sits at z and the
// mounting flange at z-depth. The eight sided outline catches the key
// on the rolled lip even when the door faces the camera square on.
export function pressed(f:Yard,x:number,y:number,z:number,w:number,h:number,depth:number,c:number,finish=paint,b=.008){
  const edge=Math.min(b,depth*.76,w*.13,h*.13);
  const loop=(q:number,r:number)=>{
    const u=w/2-r,v=h/2-r,t=edge*1.3-r*.45;
    return [[-u+t,-v],[u-t,-v],[u,-v+t],[u,v-t],[u-t,v],[-u+t,v],[-u,v-t],[-u,-v+t]]
      .map(([i,j]):Point=>[x+i,y+j,q]);
  };
  const back=loop(z-depth,0),mid=loop(z-edge,0),front=loop(z,edge);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    f.quad(back[i],back[j],mid[j],mid[i],c,finish);
    f.quad(mid[i],mid[j],front[j],front[i],c,finish);
  }
  for(let i=1;i<7;i+=2)f.quad(front[0],front[i],front[i+1],front[i+2],c,finish);
}

export function drink(f:Yard,x:number,y:number,z:number,i:number){
  const pet=i===3||i===4||i===5;
  const h=pet?.129:i===0||i===7?.094:.119;
  const color=pet?[0x67bab9,0xfaac30,0x66853c][i-3]:nickel;
  f.wrap(x,y+.006,z,.033,h,sleeve(i));
  spun(f,x,y,z,[[0,.029],[.006,.033]],color,steel,10);
  if(pet){
    spun(f,x,y+h,z,[[.006,.033],[.016,.031],[.032,.014],[.04,.014]],color,glaze,10);
    spun(f,x,y+h,z,[[.038,.015],[.05,.015],[.05,0]],i===5?0x438745:0xe6e8cf,paint,8);
  }else{
    spun(f,x,y+h,z,[[.006,.033],[.013,.029],[.016,.031],[.017,.028],[.015,0]],color,steel,10);
  }
}

// Each strip keeps the parent print coordinates. A weighted hem and two
// ripples give even the still frame a readable side profile. This uses
// Kit's printing path so the UVs remain shared between both banks.
export function curtain(f:Yard,x:number,top:number,z:number,w:number,h:number,[u,v,a,b]:Print,phase=0){
  const count=12;
  const wave=(t:number)=>.017*Math.sin(3*t*Math.PI+phase)+.012*Math.sin(7*t*Math.PI+phase);
  for(let i=0;i<count;i++){
    const t=i/count,next=(i+1)/count;
    const k=f.xyz.length;
    f.panel(x+w*((t+next)*.5-.5),top-.5*h,z,w/count,h,0,[u+t*a,v,a/count,b]);
    for(let j=0;j<4;j++){
      const at=j===1||j===2?next:t;
      const drop=j<2?1:.27;
      f.xyz[k+3*j+2]+=drop*wave(at);
      if(j<2)f.xyz[k+3*j+1]+=.009*Math.sin(2*Math.PI*at+phase);
      f.inks[f.inks.length-13+4*j]=cloth;
    }
  }
}

export function vent(f:Yard,x:number,y:number,z:number,w:number,h:number,n:number,color:number){
  f.block(x,y,z,w,h,.01,black,rubber);
  for(let j=0;j<n;j++){
    f.pitch(x,y+h*(.5-(j+.36)/n),z+.009,-.46,()=>{
      f.block(0,0,0,w-.012,h*.44/n,.017,color,steel);
    });
  }
}
