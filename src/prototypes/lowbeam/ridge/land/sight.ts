import type * as T from 'three';

const size=16,stride=256,rows=480;
export const west=-3200,north=-5376;

// A conservative lower bound on the solid surface in every 16 m square.
// Both resolutions contribute. The sea and the road cutouts never occlude.
export class ReliefMask {
  private minima=new Float32Array(stride*rows).fill(Infinity);
  record(x:number,z:number,n:number,y:number){
    const i=Math.floor((x-west)/size),j=Math.floor((z-north)/size);
    const h=y<0?-Infinity:y;
    for(let b=0;b<n;b+=size)for(let a=0;a<n;a+=size){
      const key=i+a/size+(j+b/size)*stride;
      this.minima[key]=Math.min(h,this.minima[key]);
    }
  }
  // Project the entire bounding box onto cross sections between it and
  // the eye. Reject it only if every part of a single section is above
  // the steepest possible sightline to the box, with a two metre margin.
  hidden(eye:T.Vector3,box:T.Box3){
    const lo=box.min,hi=box.max;
    const dx=lo.x+hi.x-2*eye.x,dz=lo.z+hi.z-2*eye.z;
    const eastward=Math.abs(dx)>Math.abs(dz);
    const sign=(eastward?dx:dz)<0?-1:1;
    const origin=eastward?eye.x:eye.z;
    const a=sign*((eastward?lo.x:lo.z)-origin),b=sign*((eastward?hi.x:hi.z)-origin);
    const near=Math.min(a,b),far=Math.max(a,b);
    if(near<150)return false;
    const offset=eastward?eye.z:eye.x;
    const l=(eastward?lo.z:lo.x)-offset,r=(eastward?hi.z:hi.x)-offset;
    const left=l/(l<0?near:far),right=r/(r<0?far:near);
    const top=(hi.y-eye.y)/(hi.y>eye.y?near:far);
    const base=origin-(eastward?west:north),side=offset-(eastward?north:west);
    const step=eastward?stride:1;
    for(let t=38;t<near-2;t+=size){
      const j=Math.floor((base+t*sign)/size);
      const start=Math.floor((side+left*t)/size),end=Math.floor((side+right*t)/size);
      if(j<0||j>=(eastward?stride:rows)||start<0||end>=(eastward?rows:stride))continue;
      const h=eye.y+2+t*top;
      let k=(eastward?j:j*stride)+start*step;
      for(let i=start;i<=end;i++,k+=step){
        const low=this.minima[k];
        if(low<=h||low===Infinity)break;
        if(i===end)return true;
      }
    }
    return false;
  }
}
