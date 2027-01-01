import {clamp} from '../../route.ts';
import {ReliefMask} from './sight.ts';

export type Patch={
  x0:number;y0:number;z0:number;x1:number;y1:number;z1:number;
  first:number;count:number;reach:number;
  farFirst?:number;farCount?:number;
};
export type Sheet={
  xyz:Float32Array;normal:Int16Array;detail:Uint8Array;
  index:Uint32Array;patches:Patch[];
};

// Four metres per sample is enough to put an entire ravine in shadow.
// Derive this field from the surface we are already building. The visibility
// at each vertex is baked, but the direction and intensity change at dawn.
const stride=640,rows=1184;
export class Skyline {
  mask=new ReliefMask();
  elevation=new Float32Array(stride*rows).fill(-100);
  private shade=new Map<number,number>();
  // Contact darkening for the foot of the larger blocks. Terrain vertices
  // are on integer coordinates, so a sparse stamp suffices for the cut.
  shelter(x:number,z:number,r:number){
    for(let i=Math.ceil(x-r);i<=x+r;i++)for(let j=Math.ceil(z-r);j<=z+r;j++){
      const q=((x-i)*(x-i)+(z-j)*(z-j))/(r*r);
      if(q>=1)continue;
      const key=i+4096*j;
      this.shade.set(key,Math.min(this.shade.get(key)??1,.49+.51*q));
    }
  }
  contact(x:number,z:number){return this.shade.get(x+4096*z)??1;}
  raise(x:number,z:number,y:number){
    const i=Math.round((x+1920)*.25),j=Math.round((z+4224)*.25);
    if(i<0||i>=stride||j<0||j>=rows)return;
    const k=j*stride+i;
    if(y>this.elevation[k])this.elevation[k]=y;
  }
  // Largest gradient towards the rising sun. A narrow range around the
  // horizon gets most of the eight available bits.
  horizon(x:number,y:number,z:number){
    const i=(x+1920)*.25,j=(z+4224)*.25;
    if(i<0||j<0||j>=rows||i>=stride)return 0;
    let slope=-.12;
    for(let d=2;d<=192;d=d*1.48+.5){
      const a=Math.round(i+d),b=Math.round(j-.106*d);
      if(a>=stride||b<0)break;
      const h=this.elevation[a+b*stride]-y-1.25;
      slope=Math.max(slope,h/(4*d));
      if(slope>=.38)break;
    }
    return Math.round(510*(Math.min(.38,slope)+.12));
  }
  access(x:number,y:number,z:number){
    const i=Math.round((x+1920)*.25),j=Math.round((z+4224)*.25);
    if(i<12||i>=stride-12||j<12||j>=rows-12)return 1;
    const map=this.elevation,k=i+j*stride;
    let closed=0;
    for(let a=0;a<4;a++){
      const dir=a===0?1:a===1?-1:a===2?stride:-stride;
      const up=Math.max(0,(map[k+dir*2]-y)*.125,(map[k+dir*12]-y)/48);
      closed+=up/Math.sqrt(up*up+1);
    }
    return Math.max(.4,1-closed*.24);
  }
}

// Patches have separate visibility bounds and a common vertex pool. Only
// their selected index ranges need to change when a car crosses the pass.
export class Surface {
  xyz:number[]=[];
  index:number[]=[];
  patches:Patch[]=[];
  edge:number[]=[];
  stone:number[]=[];
  add(x:number,y:number,z:number,edge:number,stone=0){
    const n=this.xyz.length/3;
    this.xyz.push(x,y,z);this.edge.push(edge);this.stone.push(stone);
    return n;
  }
  end(first:number,reach=Infinity){
    if(first===this.index.length)return;
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
    for(let i=first;i<this.index.length;i++){
      const k=this.index[i]*3,x=this.xyz[k],y=this.xyz[k+1],z=this.xyz[k+2];
      x0=Math.min(x0,x);x1=Math.max(x1,x);
      y0=Math.min(y0,y);y1=Math.max(y1,y);
      z0=Math.min(z0,z);z1=Math.max(z1,z);
    }
    const bounds:Patch={x0,y0,z0,x1,y1,z1,first,count:this.index.length-first,reach};
    this.patches.push(bounds);
    return bounds;
  }
  // The road and sea masks discard whole cells after sampling. Remove
  // those orphaned points before lighting or retaining CPU and GPU copies.
  *compact(){
    const map=new Uint32Array(this.edge.length);
    for(let i=0;i<this.index.length;i++)map[this.index[i]]=1;
    yield;
    let n=0;
    for(let i=0;i<map.length;i++)if(map[i]){
      map[i]=n;
      this.xyz[3*n]=this.xyz[3*i];this.xyz[3*n+1]=this.xyz[3*i+1];this.xyz[3*n+2]=this.xyz[3*i+2];
      this.edge[n]=this.edge[i];this.stone[n]=this.stone[i];
      n++;
    }
    this.xyz.length=3*n;this.edge.length=this.stone.length=n;
    yield;
    for(let i=0;i<this.index.length;i++)this.index[i]=map[this.index[i]];
  }
  *finish(sky:Skyline):Generator<void,Sheet>{
    const xyz=new Float32Array(this.xyz),index=new Uint32Array(this.index);
    const normals=new Float32Array(xyz.length);
    const n=xyz.length/3,detail=new Uint8Array(n*4),normal=new Int16Array(n*3);
    yield;
    let triangles=0;
    for(const patch of this.patches)for(let i=patch.first;i<patch.first+patch.count;i+=3){
      const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
      const u=xyz[b]-xyz[a],v=xyz[b+1]-xyz[a+1],w=xyz[b+2]-xyz[a+2];
      const l=xyz[c]-xyz[a],m=xyz[c+1]-xyz[a+1],o=xyz[c+2]-xyz[a+2];
      const nx=v*o-w*m,ny=w*l-u*o,nz=u*m-v*l;
      // Weight by square root of area. A big face at a resolution change
      // should not pull every normal on the fine side onto its plane.
      const scale=1/Math.sqrt(Math.sqrt(nx*nx+ny*ny+nz*nz)+1e-10);
      for(let j=i;j<i+3;j++){
        const k=index[j]*3;
        normals[k]+=nx*scale;normals[k+1]+=ny*scale;normals[k+2]+=nz*scale;
      }
      if(!(++triangles%16384))yield;
    }
    for(let i=0;i<n;i++){
      const k=i*3,a=normals[k],b=normals[k+1],c=normals[k+2];
      const w=32767/Math.sqrt(a*a+b*b+c*c+1e-18);
      normal[k]=Math.round(a*w);normal[k+1]=Math.round(b*w);normal[k+2]=Math.round(c*w);
      const x=xyz[k],y=xyz[k+1],z=xyz[k+2];
      detail[4*i]=Math.round(255*clamp(this.edge[i]));
      const ao=this.stone[i]?1:sky.contact(x,z);
      detail[4*i+1]=Math.round(255*Math.max(.4,sky.access(x,y,z)*ao));
      detail[4*i+2]=sky.horizon(x,y,z);
      detail[4*i+3]=Math.round(255*this.stone[i]);
      if(!(i%16384))yield;
    }
    return {xyz,index,normal,detail,patches:this.patches};
  }
}
