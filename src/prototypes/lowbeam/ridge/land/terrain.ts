import {apron,ridge,spanIn,spanOut,summit} from '../route.ts';
import {headland} from './estuary.ts';
import {sample} from './height.ts';
import {Skyline,Surface} from './surface.ts';
import {north,west} from './sight.ts';

const east=768,south=2048,patch=128;

// Concentric, nested resolution masks. Each 2:1 transition has a margin
// wider than the adjoining cells, so an edge has at most one extra vertex.
// Evaluate them in the horizontal plane, including under Kite Bridge.
function refinement(){
  const masks:Uint8Array[]=[];
  for(const [size,radius,far] of [[2,8.8,7.1],[4,19,11.3],[8,49,24],[16,118,63],[32,271,271],[64,640,640]]){
    const stride=(east-west)/size;
    const mask=masks[size]=new Uint8Array(stride*(south-north)/size);
    function disk(s:number,radius:number,bits:number){
      const p=ridge.frame(s).p;
      const x=(p.x-west)/size-.5,z=(p.z-north)/size-.5;
      const r=radius/size;
      for(let j=Math.ceil(z-r);j<=z+r;j++){
        const dx=Math.sqrt(Math.max(0,r*r-(j-z)*(j-z)));
        const start=Math.ceil(x-dx),end=Math.floor(x+dx);
        mask.fill(bits,j*stride+start,j*stride+end+1);
      }
    }
    for(let s=-apron;s<=summit+apron;s+=size){
      const gorge=size>=8&&s>=spanIn-32&&s<=spanOut+32;
      disk(s,gorge?radius*1.63:radius,1);
    }
    for(let s=-apron;s<=summit+apron;s+=size){
      const gorge=size>=8&&s>=spanIn-32&&s<=spanOut+32;
      disk(s,gorge?radius*1.63:far,3);
    }
    if(size===2)for(let s=-apron;s<=summit+apron;s+=size){
      if(s<spanIn-8||s>spanOut+8)disk(s,4.77,1);
    }
  }
  // A collar of identical cells sews all combinations of near and distant
  // tiles together. The innermost strip still follows the road at 1 m.
  return (x:number,z:number,n:number,coarse:boolean)=>{
    if(n>64)return true;
    if(n<2)return false;
    const bits=masks[n][(x-west)/n+(z-north)/n*((east-west)/n)];
    if(!coarse||bits!==1)return !!bits;
    const u=x&(patch-1),v=z&(patch-1);
    return u<n||v<n||u>=patch-n*2||v>=patch-n*2;
  };
}

export function* terrain(sky:Skyline,tidal=false){
  const split=refinement();
  const land=new Surface(),vertices=new Map<number,number>();
  const hole:boolean[]=[];
  const foot={s:0,d:0,side:0,height:0};
  function point(x:number,z:number){
    const key=(x-west)+(z-north)*4096;
    const previous=vertices.get(key);
    if(previous!==undefined)return previous;
    const level=sample(x,z,foot);
    // Select the actual coastline before triangulation, normals, tile bounds
    // and the skyline mask. They must all agree on what hides the forest.
    const y=tidal?headland(x,level,z):level;
    const deck=foot.s<spanIn-3||foot.s>spanOut+3;
    const id=land.add(x,y,z,deck?(foot.d-4)/12:1);
    hole.push(deck&&foot.d<4.92&&foot.s>-apron+2&&foot.s<summit+apron-2);
    vertices.set(key,id);
    if(!(x%4||z%4))sky.raise(x,z,y);
    return id;
  }
  const p=land.xyz;
  function triangle(a:number,b:number,c:number){
    if(hole[a]&&hole[b]&&hole[c])return;
    if(p[a*3+1]<-.5&&p[b*3+1]<-.5&&p[c*3+1]<-.5)return;
    land.index.push(a,b,c);
  }
  // Split the two outside edges without changing the diagonal of the cell.
  // Both sides of an edge share the very same index, including across patches.
  function half(a:number,b:number,c:number,u:number,v:number){
    if(u<0){
      if(v<0)triangle(a,b,c);
      else{triangle(a,b,v);triangle(a,v,c);}
    }else if(v<0){triangle(a,u,c);triangle(u,b,c);}
    else{triangle(a,u,v);triangle(u,b,v);triangle(a,v,c);}
  }
  let coarse=false;
  function cell(x:number,z:number,n:number){
    const m=n/2;
    if(split(x,z,n,coarse)){
      cell(x,z,m);cell(x+m,z,m);cell(x,z+m,m);cell(x+m,z+m,m);
      return;
    }
    const a=point(x,z),b=point(x+n,z),c=point(x,z+n),d=point(x+n,z+n);
    const t=split(x,z-n,n,coarse)?point(x+m,z):-1;
    const l=split(x-n,z,n,coarse)?point(x,z+m):-1;
    const r=split(x+n,z,n,coarse)?point(x+n,z+m):-1;
    const s=split(x,z+n,n,coarse)?point(x+m,z+n):-1;
    const ya=p[a*3+1],yb=p[b*3+1],yc=p[c*3+1],yd=p[d*3+1];
    let low=hole[a]||hole[b]||hole[c]||hole[d]?-Infinity:Math.min(ya,yb,yc,yd);
    if(t>=0)low=Math.min(low,p[t*3+1]);
    if(l>=0)low=Math.min(low,p[l*3+1]);
    if(s>=0)low=Math.min(low,p[s*3+1]);
    if(r>=0)low=Math.min(low,p[r*3+1]);
    sky.mask.record(x,z,n,low);
    if(Math.abs(ya-yd)<Math.abs(yb-yc)){
      half(a,c,d,l,s);half(d,b,a,r,t);
    }else{
      half(c,d,b,s,r);half(b,a,c,t,l);
    }
    if(!coarse&&n>4&&x>=-1920&&x<640&&z>=-4224&&z<512){
      for(let j=0;j<n;j+=4){
        const y0=ya+(yc-ya)*j/n,y1=yb+(yd-yb)*j/n;
        for(let i=0;i<n;i+=4)sky.raise(x+i,z+j,y0+(y1-y0)*i/n);
      }
    }
  }
  for(let z=north;z<south;z+=patch)for(let x=west;x<east;x+=patch){
    const first=land.index.length;
    cell(x,z,patch);
    const tile=land.end(first);
    if(tile&&tile.count>768){
      tile.farFirst=land.index.length;
      coarse=true;
      cell(x,z,patch);
      coarse=false;
      tile.farCount=land.index.length-tile.farFirst;
    }
    yield;
  }
  yield* land.compact();
  return land;
}
