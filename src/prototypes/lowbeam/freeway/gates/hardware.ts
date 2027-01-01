import * as T from 'three';
import { Form } from '../surface/stock.ts';
import { name, open, passage, timing, type Plate } from './art.ts';

export const alloy=0x9eabb4,edge=0xd2d6cf,bar=0x64737d,shadow=0x303946,dark=0x151f29;
export const mint=0x65ffbc,amber=0xffb94d;
export type Point=[x:number,y:number,z:number];

// Extend the road's folded stock with closed printed housings, optical
// barrels and cut lengths that can run in the longitudinal plane. +Z faces
// the approaching driver. The entire assembly is rigid on the graded deck.
export class Frame extends Form {
  private print=new Map<number,Plate>();
  face(a:Point,b:Point,c:Point,d:Point,plate:Plate,cloth=false) {
    this.print.set(this.xyz.length/3,plate);
    const enamel=plate===passage||plate===timing;
    this.quad(a,b,c,d,0xffffff,enamel?-5:cloth?-4:plate===name?-3:plate===open?-2:-1);
  }

  // The face closes the housing itself. A second, coplanar front panel
  // would compete with it at the cockpit camera's short near plane.
  case(x:number,y:number,z:number,w:number,h:number,d:number,plate:Plate) {
    const l=x-w/2,r=x+w/2,t=y+h/2,b=y-h/2,f=z+d/2,k=z-d/2;
    this.face([l,b,f],[r,b,f],[r,t,f],[l,t,f],plate);
    this.quad([l,b,k],[r,b,k],[r,t,k],[l,t,k],bar,1);
    this.quad([l,t,k],[r,t,k],[r,t,f],[l,t,f],alloy,1);
    this.quad([l,b,k],[r,b,k],[r,b,f],[l,b,f],shadow,1);
    for (const a of [l,r]) this.quad([a,b,k],[a,t,k],[a,t,f],[a,b,f],bar,1);
  }

  // Square-section stock running along arbitrary arms and sight lines.
  arm(a:Point,b:Point,size:number,color:number) {
    const m=this.xyz.length;
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],d=Math.hypot(x,y,z);
    this.block(0,0,0,size,size,d,color);
    const dir=new T.Vector3(x,y,z).normalize();
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),dir);
    const p=new T.Vector3();
    for (let j=m;j<this.xyz.length;j+=3) {
      p.fromArray(this.xyz,j).applyQuaternion(q);
      this.xyz[j]=p.x+a[0]+x*.5;
      this.xyz[j+1]=p.y+a[1]+y*.5;
      this.xyz[j+2]=p.z+a[2]+z*.5;
    }
  }

  // Pitch a complete bolted assembly, including its glass and rain hood.
  pitch(y:number,z:number,radians:number,make:()=>void) {
    const m=this.xyz.length,cs=Math.cos(radians),sn=Math.sin(radians);
    make();
    for (let j=m;j<this.xyz.length;j+=3) {
      const h=this.xyz[j+1]-y,d=this.xyz[j+2]-z;
      this.xyz[j+1]=y+h*cs-d*sn;
      this.xyz[j+2]=z+d*cs+h*sn;
    }
  }

  eye(x:number,y:number,z:number,r:number,color:number,gain:number) {
    const polar=(i:number,radius:number,depth:number):Point=>
      [x+radius*Math.cos(i*Math.PI/6),y+radius*Math.sin(i*Math.PI/6),z+depth];
    // Leave the lower half of the hood open. It shades the lens from
    // overhead lamps but leaves a sight line under the barrel.
    for (let i=0;i<12;i++) {
      const a=polar(i,r,0),b=polar(i+1,r,0);
      this.quad(a,b,polar(i+1,r,-r*.64),polar(i,r,-r*.64),shadow,1);
      this.quad(a,b,polar(i+1,r*.82,.009),polar(i,r*.82,.009),bar,1);
      if (i<6) this.quad(a,b,polar(i+1,r,r*.87),polar(i,r,r*.87),dark,1);
    }
    const lens=gain===1;
    const aperture=lens?r*.47:r*.82,lip=lens?.019:.009;
    if (lens) for (let i=0;i<12;i++) {
      this.quad(polar(i,r*.82,.009),polar(i+1,r*.82,.009),
        polar(i+1,aperture,lip),polar(i,aperture,lip),i===4?0x74a3c0:color,1);
    }
    for (let i=0;i<12;i+=2) this.quad(polar(i,aperture,lip),polar(i+1,aperture,lip),
      polar(i+2,aperture,lip),[x,y,z+r*.18],lens?0x102332:color,gain);
  }

  buffers(coarse:number) {
    const uv=new Float32Array(this.xyz.length/3*2);
    for (const [i,[x,y,w,h]] of this.print) {
      uv.set([x,y+h,x+w,y+h,x+w,y,x,y],2*i);
    }
    const position=new T.Float32BufferAttribute(this.xyz,3);
    const ink=new T.Float32BufferAttribute(this.inks,4);
    const bounds=new T.Box3().setFromBufferAttribute(position).getBoundingSphere(new T.Sphere());
    const art=new T.BufferAttribute(uv,2);
    const index=new T.Uint16BufferAttribute(this.indices,1);
    // Each instance owns just its draw range. All copies of this frame
    // share the same immutable GPU buffers.
    return {coarse,geometry(){
      const g=new T.BufferGeometry();
      g.setAttribute('position',position);
      g.setAttribute('ink',ink);
      g.setAttribute('uv',art);
      g.setIndex(index);
      g.boundingSphere=bounds.clone();
      return g;
    }};
  }
}
