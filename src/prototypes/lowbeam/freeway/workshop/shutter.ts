import * as T from 'three';
import { type Kit, both, metal, tyre, charcoal, rubber, grey, zinc } from '../stations/stock.ts';
import { workshop } from '../visit.ts';
import type { Link } from '../layout/index.ts';
import { slat } from './print.ts';

export const middle=(workshop.front+workshop.back)/2;
export const axle=workshop.head+.61, spindle=.493;
const core=.347, pitch=.125, count=39, bottom=.16, straight=.061;
const width=8.124, turn=.036/(Math.PI*2);
const length=bottom+count*pitch;

type Joint={start:number;end:number;side:number;height:number;span:number};

// Each cross-section starts and ends on the pin shared with the next slat.
// The folded lip and back return remain on opposite sides of that line.
export function curtains(f:Kit) {
  const joints:Joint[]=[];
  for(const side of both)f.set(side*workshop.end,0,0,side*Math.PI/2,()=>{
    const add=(height:number,span:number,make:()=>void)=>{
      const start=f.xyz.length;
      make();
      joints.push({start,end:f.xyz.length,side,height,span});
    };
    f.set(0,0,-straight,0,()=>{
      add(0,bottom,()=>{
        f.block(0,.024,0,8.068,.048,.122,rubber,tyre);
        f.block(0,.095,0,8.068,.101,.101,grey,metal);
        f.block(0,.146,0,width,.028,.07,zinc,metal);
        for(const a of both)f.block(0,.087,.054*a,8.068,.054,.008,0xef9a23);
      });
      for(let i=0;i<count;i++)add(bottom+i*pitch,pitch,()=>{
        const y=bottom+i*pitch,w=width/2;
        const [u,v,W,H]=slat(i);
        // Wrap continuous ink all the way to the pin. A bare bright lip
        // on a dark stripe would flash each time it crossed a pixel.
        const front=(a:number,b:number,lo:number,hi:number)=>{
          const start=f.xyz.length;
          f.panel(0,y+(a+b)*.5*pitch/H,0,width,(b-a)*pitch/H,0,[u,v+H-b,W,b-a]);
          f.xyz[start+2]=f.xyz[start+5]=lo;
          f.xyz[start+8]=f.xyz[start+11]=hi;
        };
        const fold=(v:number,d:number,V:number,D:number,color:number)=>
          f.quad([-w,y+v,d],[w,y+v,d],[w,y+V,D],[-w,y+V,D],color,metal);
        front(0,1,0,.013);
        front(1,H-1,.013,.013);
        front(H-1,H,.013,0);
        fold(pitch,0,.107,-.011,grey);
        fold(.107,-.011,.014,-.011,0x697576);
        fold(.014,-.011,0,0,0x788586);
      });
    });
    add(axle,0,()=>{
      f.pipe([[-4.084,axle,-spindle],[4.084,axle,-spindle]],core-.014,charcoal,metal,1,28);
      for(const x of [-3.93,-1.93,0,1.93,3.93])
        f.pipe([[x-.054,axle,-spindle],[x+.054,axle,-spindle]],core-.01,grey,metal,1,24);
      f.block(0,axle,-spindle+core-.011,8.1,.069,.014,zinc,metal);
    });
  });
  return joints;
}

// The winding radius grows by one layer every revolution. The final pin
// stays at the core, while the tangent moves inside the flared guide.
// On both of these straight Quay Line decks the transverse axis is fixed.
// Sample the road at each pin so both lips meet the local grade exactly.
export function rig(joints:Joint[],rest:Float32Array,position:T.BufferAttribute,link:Link,s:number) {
  const frame=link.frame(s),origin=link.at(s,middle),p=new T.Vector3();
  const out=position.array;
  const bearings=both.map(side=>{
    const at=s+side*(workshop.end-spindle);
    link.at(at,middle,axle,p).sub(origin);
    return {x:p.dot(frame.f),y:p.dot(frame.u),pitch:frame.slope-link.frame(at).slope};
  });
  let last=-1,lift=0,outer=0;
  function hinge(height:number,side:number) {
    const y=height+lift,t=Math.max(0,y-axle);
    const r=Math.sqrt(outer*outer-2*turn*t);
    const a=2*t/(outer+r);
    const bell=T.MathUtils.smoothstep(y,workshop.head+bottom,axle);
    const depth=straight+(spindle-straight-r*Math.cos(a))*bell;
    link.at(s+side*(workshop.end-depth),middle,y-t+r*Math.sin(a),p).sub(origin);
  }
  return (open:number)=>{
    if(open===last)return;
    last=open;
    lift=open*workshop.head;
    const travel=length+lift-axle;
    outer=Math.sqrt(core*core+2*turn*travel);
    const spin=2*travel/(outer+core);
    for(const {start,end,height,span,side} of joints){
      let x:number,y:number,dx:number,dy:number;
      if(span){
        // From the seal up, the last pin is also this slat's first pin.
        if(height===0)hinge(0,side);
        x=p.dot(frame.f);y=p.dot(frame.u);
        hinge(height+span,side);
        dx=(p.dot(frame.f)-x)/span;dy=(p.dot(frame.u)-y)/span;
      }else{
        const bearing=bearings[side<0?0:1];
        x=bearing.x;y=bearing.y;
        const angle=bearing.pitch-side*spin;
        dx=Math.sin(angle);dy=Math.cos(angle);
      }
      const axis=side*(workshop.end-(span?straight:spindle));
      for(let i=start;i<end;i+=3){
        const a=rest[i]-axis,b=rest[i+1]-height;
        out[i]=x+dy*a+dx*b;
        out[i+1]=y-dx*a+dy*b;
      }
    }
    position.clearUpdateRanges();
    position.addUpdateRange(0,joints[joints.length-1].end);
    position.needsUpdate=true;
  };
}
