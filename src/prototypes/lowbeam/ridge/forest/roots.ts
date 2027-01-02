import type {Sheet} from '../land/surface.ts';
import {pack,append,stride,type Plots,type Batch} from './plots.ts';

// A tree planted on the analytic slope can miss both of the triangles
// actually used to draw it. Find the lower supporting triangle across the
// two detail levels, once at load time. Keep attached sprays at their original height
// above that root. No searches or height textures during play.
export function* groundForest(land:Sheet,field:Plots,water:number){
  const {index,xyz}=land;
  const {trees,grass}=field;
  const keys=new Map<number,number>();
  const size=8;
  const key=(x:number,z:number)=>Math.floor(x/size)+Math.floor(z/size)*2048;
  const count=trees.concat(grass).reduce((n,p)=>n+p.rows.length/stride,0);
  const x=new Float32Array(count),z=new Float32Array(count);
  const next=new Int32Array(count),low=new Float32Array(count).fill(Infinity);
  let n=0;
  for(const plots of [trees,grass])for(const {rows} of plots){
    for(let i=0;i<rows.length;i+=stride){
      x[n]=rows[i];z[n]=rows[i+2];
      const k=key(x[n],z[n]);
      next[n]=keys.get(k)??-1;
      keys.set(k,n++);
    }
  }
  yield;

  for(let i=0;i<index.length;i+=3){
    if(!(i%12288))yield;
    const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
    const ax=xyz[a],az=xyz[a+2],bx=xyz[b],bz=xyz[b+2],cx=xyz[c],cz=xyz[c+2];
    const dx=bx-ax,dz=bz-az,ex=cx-ax,ez=cz-az;
    const det=dx*ez-dz*ex;
    if(!det)continue;
    const right=Math.floor(Math.max(ax,bx,cx)/size),end=Math.floor(Math.max(az,bz,cz)/size);
    const left=Math.floor(Math.min(ax,bx,cx)/size),start=Math.floor(Math.min(az,bz,cz)/size);
    for(let j=start;j<=end;j++)for(let k=left;k<=right;k++){
      for(let t=keys.get(k+j*2048)??-1;t>=0;t=next[t]){
        const px=x[t]-ax,pz=z[t]-az;
        const u=(px*ez-pz*ex)/det,v=(pz*dx-px*dz)/det;
        if(u<0||v<0||u+v>1)continue;
        const y=xyz[a+1]*(1-u-v)+u*xyz[b+1]+v*xyz[c+1];
        if(y<low[t])low[t]=y;
      }
    }
  }

  n=0;
  const canopy=new Map<number,Batch>(),verge=new Map<number,Batch>();
  for(const plots of [trees,grass])for(const {rows} of plots){
    for(let i=0;i<rows.length;i+=stride,n++){
      if(!(n%2048))yield;
      const y=low[n],wood=plots===trees;
      // A hanging spray is stored at its attachment, on the parent stem.
      const twig=!wood&&rows[i+5]===9;
      if(!Number.isFinite(y)||y<water+(wood||twig?2:.25))continue;
      const out=append(wood?canopy:verge,x[n],z[n]);
      out.push(x[n],y+(twig?rows[i+10]:0),z[n]);
      for(let j=3;j<stride;j++)out.push(rows[i+j]);
    }
  }
  return {trees:pack(canopy),grass:pack(verge)};
}
