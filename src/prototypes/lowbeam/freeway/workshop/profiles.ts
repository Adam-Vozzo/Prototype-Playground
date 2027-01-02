import * as T from 'three';
import { Kit } from '../stations/stock.ts';

// The forecourt kit shares the curved stock, folded panels and print UVs.
// A second attribute for the hand-scale finishes keeps the four distances
// to a cut edge (mm) or, on turned parts, a smooth radial normal. Compute
// these after all the mounting rotations, before draping over either grade.
export class Shop extends Kit {
  private turns:{start:number;n:number;pipe:boolean}[]=[];
  private grids:{start:number;cols:number;rows:number}[]=[];

  // Emit one quad per cell, winding from the lower left along the row.
  // Separate faces can keep independent colours and cuts of the atlas.
  grid(cols:number,rows:number,quad:(i:number,j:number)=>void){
    this.grids.push({start:this.xyz.length/3,cols,rows});
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)quad(i,j);
  }

  override pipe(...args:Parameters<Kit['pipe']>) {
    const start=this.xyz.length/3;
    super.pipe(...args);
    const n=args[5]??8,caps=4*(n/2-1);
    const limit=this.xyz.length/3-caps;
    for(let i=start+caps;i<limit;i+=n*4)this.turns.push({start:i,n,pipe:true});
  }

  override ring(...args:Parameters<Kit['ring']>) {
    if(args[5]>0&&args[2]!==args[4])this.turns.push({start:this.xyz.length/3,n:args[9]??12,pipe:false});
    super.ring(...args);
  }

  override wrap(...args:Parameters<Kit['wrap']>) {
    this.turns.push({start:this.xyz.length/3,n:12,pipe:true});
    super.wrap(...args);
  }

  profiles(){
    const xyz=this.xyz,ix=this.indices;
    const data=new Int16Array(xyz.length/3*4);
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
    for(let i=0;i<ix.length;i+=3){
      const j=ix[i];
      if(ix[i+1]!==j+1||ix[i+2]!==j+2||ix[i+3]!==j||ix[i+4]!==j+2||ix[i+5]!==j+3)continue;
      i+=3;
      a.fromArray(xyz,3*j);
      b.fromArray(xyz,3*j+3).sub(a);c.fromArray(xyz,3*j+9).sub(a);
      // Don't round the interior of a curved panel or the painted shutter.
      const w=b.length(),h=c.length();
      if(Math.abs(b.dot(c))>w*h*.001||Math.min(w,h)<.006)continue;
      a.fromArray(xyz,3*j+6).sub(b).sub(c);
      if(a.distanceToSquared(b.fromArray(xyz,3*j))>1e-9)continue;
      const u=Math.min(32767,Math.round(w*2000)),v=Math.min(32767,Math.round(h*2000));
      data.set([0,u,0,v, u,0,0,v, u,0,v,0, 0,u,v,0],4*j);
    }
    const put=(index:number)=>{
      data[index*4]=a.x*32767;data[index*4+1]=a.y*32767;
      data[index*4+2]=a.z*32767;data[index*4+3]=-32767;
    };
    for(const {start,n,pipe} of this.turns){
      const step=pipe?4:1;
      for(let i=0;i<n;i++){
        const j=start+i*step,prev=start+((i+n-1)%n)*step,next=start+((i+1)%n)*step;
        b.fromArray(xyz,next*3).sub(c.fromArray(xyz,prev*3));
        c.fromArray(xyz,(j+(pipe?3:n))*3).sub(a.fromArray(xyz,j*3));
        a.crossVectors(b,c).normalize();
        put(j);
        if(pipe){put(prev+1);put(prev+2);put(j+3);}
        else put(j+n);
      }
    }
    // Neighbouring folds share a tangent, even across a print boundary.
    for(const {start,cols,rows} of this.grids){
      const cell=(i:number,j:number)=>start+4*(i+cols*j);
      const index=(i:number,j:number)=>{
        const x=Math.max(0,Math.min(cols,i)),y=Math.max(0,Math.min(rows,j));
        if(y===rows)return x===cols?cell(x-1,y-1)+2:cell(x,y-1)+3;
        return x===cols?cell(x-1,y)+1:cell(x,y);
      };
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        b.fromArray(xyz,index(i+1,j)*3).sub(a.fromArray(xyz,index(i-1,j)*3));
        c.fromArray(xyz,index(i,j+1)*3).sub(a.fromArray(xyz,index(i,j-1)*3));
        a.crossVectors(b,c).normalize();
        if(i<cols&&j<rows)put(cell(i,j));
        if(i>0&&j<rows)put(cell(i-1,j)+1);
        if(i>0&&j>0)put(cell(i-1,j-1)+2);
        if(i<cols&&j>0)put(cell(i,j-1)+3);
      }
    }
    return new T.BufferAttribute(data,4,true);
  }
}
