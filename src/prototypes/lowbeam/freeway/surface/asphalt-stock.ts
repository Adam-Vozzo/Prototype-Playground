import * as T from 'three';
import { randomStream } from '../../route.ts';
import { fittingMasks,siteMasks } from './asphalt-masks.ts';

// 0.64 m square at 2.5 mm/texel. Scatter fractured faces in the binder
// once, rather than searching neighbouring cells per pixel on the road.
// All writes and differences wrap, including stones straddling a corner.
export function asphaltStock(){
  const n=256,mask=n-1,rand=randomStream(7039);
  const height=new Float32Array(n*n);
  const map=new Uint8ClampedArray(n*n*4*8);
  for(let i=0;i<height.length;i++){
    height[i]=.08+.21*rand();
    map[4*i+2]=30+67*rand();
  }
  for(let i=0;i<7250;i++){
    const x=n*rand(),y=n*rand(),a=rand()*Math.PI;
    const c=Math.cos(a),s=Math.sin(a);
    const r=1.34+2.39*rand(),w=r*(.44+.48*rand()),extent=Math.ceil(r+.5);
    const face=.43+.39*rand(),tilt=(rand()-.5)*.27;
    const cut=1.18+.46*rand(),tone=57+151*rand();
    for(let j=-extent;j<=extent;j++)for(let k=-extent;k<=extent;k++){
      const dx=k+(x|0)-x,dy=j+(y|0)-y;
      const u=(c*dx+s*dy)/r,v=(c*dy-s*dx)/w;
      const edge=Math.max(Math.abs(u),Math.abs(v),Math.abs(u+v)+1-cut,Math.abs(u-v)-.45);
      if(edge>1.)continue;
      const top=face+tilt*u-.74*Math.max(0,edge-.57);
      const p=(((y|0)+j)&mask)*n+(((x|0)+k)&mask);
      if(top>height[p]){
        height[p]=top;
        map[4*p+2]=tone+41*(rand()-.5);
      }
    }
  }
  // RG slope, B stone value, A relief. Linear mipmaps average opposing
  // slopes to neutral as the individual facets fall below a pixel.
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const p=y*n+x;
    map[4*p]=127.5+186*(height[y*n+((x-1)&mask)]-height[y*n+((x+1)&mask)]);
    map[4*p+1]=127.5+186*(height[((y-1)&mask)*n+x]-height[((y+1)&mask)*n+x]);
    map[4*p+3]=255*height[p];
  }
  const data=new Uint8Array(map.buffer);
  siteMasks(data,n);
  fittingMasks(data,n);
  const tile=new T.DataArrayTexture(data,n,n,8);
  tile.wrapS=tile.wrapT=T.RepeatWrapping;
  tile.generateMipmaps=true;
  tile.magFilter=T.LinearFilter;
  tile.minFilter=T.LinearMipmapLinearFilter;
  tile.anisotropy=4;
  tile.needsUpdate=true;
  return tile;
}
