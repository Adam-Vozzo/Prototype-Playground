import * as T from 'three';
import { Form } from '../surface/stock.ts';
import type { Print } from './print.ts';

export const cream=0xf7ecd0, white=0xf2f3e6, gold=0xffb21b, green=0x037263, deep=0x064039;
export const charcoal=0x243034, rubber=0x141c1e, zinc=0x929d99, grey=0x576263, cement=0x92928a;
export const painted=0, enamel=1, metal=2, tyre=3, stone=4, shutter=5, roof=6, glass=7, glow=8;
export const both=[-1,1] as const;
export const fuelLamp=11, repairLamp=12, spareLamp=13, trim=14, flashing=15;
type XYZ=[number,number,number];

// X follows traffic. +Z faces the waiting driver, 12 m in from the road axis.
export class Kit extends Form {
  private plates=new Map<number,Print>();

  // Rotate a complete subassembly round its mounting point.
  set(x:number,y:number,z:number,yaw:number,build:()=>void) {
    const start=this.xyz.length,cs=Math.cos(yaw),sn=Math.sin(yaw);
    build();
    for (let j=start;j<this.xyz.length;j+=3) {
      const a=this.xyz[j],b=this.xyz[j+2];
      this.xyz[j]=x+a*cs+b*sn;this.xyz[j+1]+=y;this.xyz[j+2]=z-a*sn+b*cs;
    }
  }

  // The print closes the cartridge. There is no second face behind the ink.
  panel(x:number,y:number,z:number,w:number,h:number,d:number,print:Print,
    light=0,frame=deep,site:boolean|'depot'=false) {
    const a=x-w/2,b=x+w/2,c=y-h/2,e=y+h/2,k=z-d;
    this.plates.set(this.xyz.length/3,print);
    this.quad([a,c,z],[b,c,z],[b,e,z],[a,e,z],0xffffff,site==='depot'?-5:site?-3:light?-2:-1,light||1);
    if (!d) return;
    this.quad([a,c,k],[b,c,k],[b,e,k],[a,e,k],frame,enamel);
    for (const q of [a,b]) this.quad([q,c,z],[q,e,z],[q,e,k],[q,c,k],frame,enamel);
    for (const q of [c,e]) this.quad([a,q,z],[b,q,z],[b,q,k],[a,q,k],frame,enamel);
  }

  // Roll a label round twelve sides with its seam at the back. The
  // printed sleeve uses the colour channels for smooth radial normals.
  wrap(x:number,y:number,z:number,r:number,h:number,[u,v,w,t]:Print,top=r) {
    const point=(i:number,a:number,b:number):XYZ=>
      [x+a*Math.sin(i*Math.PI/6),y+b,z+a*Math.cos(i*Math.PI/6)];
    for (let j=-6;j<6;j++) {
      this.plates.set(this.xyz.length/3,[u+(j+6)*w/12,v,w/12,t]);
      const start=this.inks.length;
      this.quad(point(j,r,0),point(j+1,r,0),point(j+1,top,h),point(j,top,h),0xffffff,-4);
      for (let k=0;k<4;k++) {
        const a=(j+(k===1||k===2?1:0))*Math.PI/6;
        this.inks[start+k*4]=Math.sin(a);
        this.inks[start+k*4+1]=(r-top)/h;
        this.inks[start+k*4+2]=Math.cos(a);
      }
    }
  }

  // Clipped corners carry the illuminated stripe round each end.
  slab(x:number,y:number,z:number,w:number,h:number,d:number,clip:number,color:number,type=enamel,facePrint?:Print) {
    const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,u=clip;
    const ring=[[a+u,c],[b-u,c],[b,c+u],[b,e-u],[b-u,e],[a+u,e],[a,e-u],[a,c+u]];
    const face=(height:number)=>ring.map(([x,z]):XYZ=>[x,height,z]);
    const top=face(y+h/2),base=face(y-h/2);
    for (let i=0;i<8;i++) {
      const j=(i+1)%8;
      if (i===4&&facePrint) {
        // The clipping ring traverses the front from right to left.
        const [x,y,w,h]=facePrint;
        this.plates.set(this.xyz.length/3,[x+w,y,-w,h]);
        this.quad(base[i],base[j],top[j],top[i],color,painted);
      } else this.quad(base[i],base[j],top[j],top[i],color,type);
    }
    for (const r of [top,base]) for (let i=1;i<7;i+=2) this.quad(r[0],r[i],r[i+1],r[i+2],color,type);
  }

  // Sweep round stock along a smoothed line, transporting the ring normal
  // around the bend so a hanging hose has no seam at its lowest point.
  pipe(points:XYZ[],r:number,color:number,type=metal,steps=1,n=8) {
    // End caps pair their fan triangles into quads. Round an odd request
    // up so the last quad still has a fourth vertex.
    n+=n%2;
    const line=points.map(([x,y,z])=>new T.Vector3(x,y,z));
    const path=steps===1?line:new T.CatmullRomCurve3(line).getPoints(steps);
    const axis=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3();
    let last:XYZ[]=[];
    for (let i=0;i<path.length;i++) {
      const p=path[i];
      axis.subVectors(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)]).normalize();
      if (!i) side.set(Math.abs(axis.x)<.8?1:0,Math.abs(axis.x)<.8?0:1,0);
      side.addScaledVector(axis,-axis.dot(side)).normalize();
      up.crossVectors(axis,side);
      const ring:XYZ[]=[];
      for (let j=0;j<n;j++) {
        const a=j*Math.PI*2/n,c=r*Math.cos(a),s=r*Math.sin(a);
        ring.push([p.x+side.x*c+up.x*s,p.y+side.y*c+up.y*s,p.z+side.z*c+up.z*s]);
      }
      if (i) for (let j=0;j<n;j++) {
        const k=(j+1)%n;
        this.quad(last[j],last[k],ring[k],ring[j],color,type);
      }
      if (!i||i===path.length-1) for (let j=1;j<n-1;j+=2) {
        this.quad(ring[0],ring[j],ring[j+1],ring[j+2],color,type);
      }
      last=ring;
    }
  }

  buffers(far:number) {
    const uv=new Uint16Array(this.xyz.length/3*2);
    for (const [i,[x,y,w,h]] of this.plates) uv.set([x,y+h,x+w,y+h,x+w,y,x,y],2*i);
    const p=new T.Float32BufferAttribute(this.xyz,3);
    const ink=new T.Float32BufferAttribute(this.inks,4);
    const print=new T.BufferAttribute(uv,2);
    const index=this.xyz.length/3<65536?new T.Uint16BufferAttribute(this.indices,1):
      new T.Uint32BufferAttribute(this.indices,1);
    const box=new T.Box3().setFromBufferAttribute(p);
    const bound=box.getBoundingSphere(new T.Sphere());
    return {far,make(){
      const g=new T.BufferGeometry();
      g.setAttribute('position',p);g.setAttribute('ink',ink);g.setAttribute('uv',print);g.setIndex(index);
      g.boundingSphere=bound.clone();
      return g;
    }};
  }
}
