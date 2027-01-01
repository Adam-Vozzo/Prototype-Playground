import * as T from 'three';
import {crown,type Vertex} from './crown.ts';

// A common template space for all trees. The skirt is y=0. The height of
// the clear trunk below it and the crown above it vary independently.
export type Shape='distant'|'trunk'|'cedar'|'maple'|'verge';

export function geometry(kind:Shape){
  const p:number[]=[],tc:number[]=[],part:number[]=[],index:number[]=[];
  const vertex:Vertex=(x,y,z,u,v,tile,value,pivot=y,arm=0)=>{
    p.push(x,y,z);tc.push(u,v);part.push(tile,value,pivot,arm);
  };
  const quad=()=>{
    const i=p.length/3;
    index.push(i,i+1,i+2,i+2,i+1,i+3);
  };
  if(kind==='distant'){
    // A separate thin strip for the bare stem keeps it at least as opaque
    // as the tree's crown when they sample very different mip levels.
    for(const k of [0,1]){
      quad();
      for(const v of [0,1])for(const u of [0,1]){
        vertex(2*u-1,k?v:v*1.38-1.26,0,u,v,k,1);
      }
    }
  }else if(kind==='trunk'){
    const rings=[[-1.27,1.64],[-.992,1.49],[-.906,1.06],[-.53,.92],[-.11,.76],[.082,.63],[.282,.48],[.51,.31],[.85,.031]];
    const sides=7;
    for(let j=0;j<rings.length;j++){
      const [y,width]=rings[j];
      for(let i=0;i<=sides;i++){
        const a=i*Math.PI*2/sides;
        const edge=width*(1+(.024+Math.min(.16,Math.max(0,-y-.81)*.79))*Math.sin(3*a));
        if(j&&i){
          const n=p.length/3;
          index.push(n-sides-2,n-sides-1,n-1,n-1,n-sides-1,n);
        }
        vertex(Math.cos(a)*edge,y,Math.sin(a)*edge,i/sides,y,0,1);
      }
    }
    // Broken lower limbs interrupt the silhouette of a pruned stem.
    // A three-sided taper catches a narrow highlight on the upper face.
    for(let i=0;i<11;i++){
      const level=-.69+.059*i,angle=i*2.39996;
      const c=Math.cos(angle),s=Math.sin(angle);
      const end=1.64+1.38*(.5+.5*Math.sin(angle*3.8));
      const origin=p.length/3;
      for(let j=0;j<3;j++){
        const q=j*2.0944,r=.228*Math.cos(q);
        vertex(.69*c-r*s,level+.008*Math.sin(q),.69*s+r*c,j*.068,level,1,.79,level,i);
      }
      vertex(end*c,level+.029*Math.sin(i*7.812),end*s,.13,level,1,.71,level,i);
      index.push(origin,origin+1,origin+3,origin+1,origin+2,origin+3,origin+2,origin,origin+3);
    }
  }else if(kind==='verge'){
    // The stems of both fans meet at the centre. Their tips bend together
    // under the broad gust, with a small delay on the leeward fan.
    for(let i=0;i<2;i++){
      const a=i*1.423;
      for(let j=0;j<2;j++){
        quad();
        for(const v of [j*.5,(j+1)*.5])for(const u of [0,1]){
          const width=2*u-1;
          vertex(width*Math.cos(a),v,width*Math.sin(a),i?1-u:u,v,i,1-i*.12);
        }
      }
    }
  }else crown(kind==='maple',vertex,quad);
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(tc,2));
  g.setAttribute('part',new T.Float32BufferAttribute(part,4));
  g.setIndex(index);
  return g;
}

