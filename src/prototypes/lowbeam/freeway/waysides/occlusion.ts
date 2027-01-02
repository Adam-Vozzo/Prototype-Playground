import * as T from 'three';
import type { Yard } from './joinery.ts';

// The two roads share this local bake. R sees the ceiling strip from
// above and slightly in front, G looks inward from the open window.
// BA store the work surface below the light and its reflected colour.
// One texel is about 14 mm across. Keep idle scenery out of the bake.
const width=512,height=320;
export function blockers(f:Yard,ceiling:number){
  const data=new Uint8Array(width*height*4);
  const xyz=f.xyz,ink=f.inks,ix=f.indices;
  const sx=width/7.5,sy=height/4.6;
  const proj=new Float32Array(xyz.length);
  for(let pass=0;pass<3;pass++){
    for(let i=0;i<xyz.length;i+=3){
      const x=xyz[i],y=xyz[i+1],z=xyz[i+2];
      proj[i]=(pass===0?x-.155*(y-1):x)*sx+width*.5-.5;
      proj[i+1]=(pass===0?z-.39*(y-1):pass===1?y-1-.172*z:z)*sy+height*.5-.5;
      proj[i+2]=pass===1?(z+1.8)*70:y*105;
    }
    for(let i=0;i<ix.length;i+=3){
      const a=3*ix[i],b=3*ix[i+1],c=3*ix[i+2];
      if(Math.min(xyz[a+1],xyz[b+1],xyz[c+1])>=ceiling||
         Math.max(xyz[a+1],xyz[b+1],xyz[c+1])<.008)continue;
      const u=proj[a],v=proj[a+1],w=proj[a+2];
      const x1=proj[b],y1=proj[b+1],x2=proj[c],y2=proj[c+1];
      const dx=x1-u,dy=y1-v,ex=x2-u,ey=y2-v;
      const det=dx*ey-ex*dy;
      if(Math.abs(det)<.04)continue;
      const left=Math.max(0,Math.ceil(Math.min(u,x1,x2)));
      const right=Math.min(width-1,Math.floor(Math.max(u,x1,x2)));
      const bottom=Math.max(0,Math.ceil(Math.min(v,y1,y2)));
      const top=Math.min(height-1,Math.floor(Math.max(v,y1,y2)));
      if(right<left||top<bottom)continue;
      const i0=ix[i]*4,kind=ink[i0+3];
      if(kind>=8&&kind<=12)continue;
      const colour=pass===2?(kind<0?146:
        (Math.round(7*ink[i0])<<5)|(Math.round(7*ink[i0+1])<<2)|Math.round(3*ink[i0+2])):0;
      const ds=ey/det,dt=-dy/det,dz=proj[b+2]-w,ez=proj[c+2]-w;
      for(let y=bottom;y<=top;y++){
        let s=((left-u)*ey-(y-v)*ex)/det,t=((y-v)*dx-(left-u)*dy)/det;
        let p=(y*width+left)*4+pass;
        for(let x=left;x<=right;x++,p+=4,s+=ds,t+=dt){
          if(s<0||t<0||s+t>1)continue;
          const depth=w+s*dz+t*ez;
          if(depth<=data[p])continue;
          data[p]=Math.min(255,depth);
          if(pass===2)data[p+1]=colour;
        }
      }
    }
  }
  const map=new T.DataTexture(data,width,height);
  map.name='Wayside / lamp, opening and bounce';
  map.needsUpdate=true;
  return map;
}
