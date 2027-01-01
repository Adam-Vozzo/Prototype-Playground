import * as T from 'three';

// The port is a closed ribbon. Location, AI, lights and every repeatable prop
// share the same metre markers, even where the rail on the outside is longer.
export const path = [
  [0, 1, 0], [0, 1, -180], [52, 3, -330], [210, 7, -500],
  [240, 6, -680], [182, 3, -870], [218, 2, -1040], [372, 4, -1125],
  [615, 10, -1120], [870, 16, -1116], [1170, 18, -1116], [1430, 14, -1116],
  [1610, 7, -1070], [1700, 2, -920], [1638, -1, -735], [1490, -5, -572],
  [1475, -5, -400], [1560, -4, -226], [1770, 2, -115], [1930, 7, 87],
  [1888, 6, 280], [1702, 3, 332], [1495, 2, 285], [1280, 0, 330],
  [1168, -3, 506], [1090, -2, 680], [912, 3, 739], [640, 5, 634],
  [490, 8, 480], [281, 9, 481], [94, 4, 440], [-20, 2, 313], [-16, 1, 165],
] as const;

export const mod = (n: number, d: number) => ((n % d) + d) % d;
export const clamp = (x:number, lo=0, hi=1) => Math.min(hi,Math.max(lo,x));
export const damp = (a:number,b:number,hz:number,dt:number) => b+(a-b)*Math.exp(-hz*dt);
export const smooth = (x:number) => { const a=clamp(x); return a*a*(3-2*a); };
export const randomStream = (seed:number) => () => {
  seed = (Math.imul(1664525,seed)+1013904223)|0;
  return (seed>>>0)/4294967296;
};
export const HALF = 6.55;
export const LANE = 3.65;
export const span = 144;
export const STEP = 2;
export type Frame = {
  p:T.Vector3; f:T.Vector3; r:T.Vector3; u:T.Vector3;
  curve:number; slope:number; yaw:number;
};
export class Route {
  readonly length:number;
  readonly frames:Frame[]=[];
  readonly blocks:number;
  constructor(){
    const line=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x,y,z)),true,'centripetal');
    line.arcLengthDivisions=8192;
    this.blocks=Math.round(line.getLength()/span);
    this.length=span*this.blocks;
    const n=this.length/STEP;
    const knots=Array.from({length:n},(_,i)=>line.getPointAt(i/n));
    const tangents=knots.map((_,i)=>knots[(i+2)%n].clone().sub(knots[mod(i-2,n)]).normalize());
    this.frames=knots.map((p,i)=>{
      const f=tangents[i],a=tangents[mod(i-5,n)],b=tangents[(i+5)%n];
      const curve=(a.x*b.z-a.z*b.x)/(10*STEP);
      const r=new T.Vector3(-f.z,0,f.x).normalize();
      const u=r.clone().cross(f).normalize();
      return {p,f,r,u,curve,slope:Math.asin(f.y),yaw:Math.atan2(-f.x,-f.z)};
    });
  }
  frame(s:number) {return this.frames[mod(Math.round(s/STEP),this.frames.length)];}
  at(s:number,x=0,h=0,target=new T.Vector3()){
    const n=mod(s,this.length)/STEP, a=this.frames[Math.floor(n)],b=this.frames[(Math.floor(n)+1)%this.frames.length];
    const t=n%1;
    target.lerpVectors(a.p,b.p,t);
    if(x)target.addScaledVector(a.r,x*(1-t)).addScaledVector(b.r,x*t);
    if(h)target.addScaledVector(a.u,h*(1-t)).addScaledVector(b.u,h*t);
    return target;
  }
  tangent(s:number,target=new T.Vector3()){
    const n=mod(s,this.length)/STEP;
    return target.lerpVectors(this.frames[Math.floor(n)].f,this.frames[(Math.floor(n)+1)%this.frames.length].f,n%1).normalize();
  }
  distance(a:number,b:number){return mod(a-b+this.length/2,this.length)-this.length/2;}
  block(s:number){return Math.floor(mod(s,this.length)/span);}
  tunnel(s:number) {
    const i=this.block(s);
    return (i>=20 && i<25) || (i>=34 && i<36);
  }
  enclosure(s:number) {
    const d=mod(s,this.length);
    return Math.max(0, ...[[20,25],[34,36]].map(([a,b])=>smooth((Math.min(d-a*span,b*span-d)+5)/20)));
  }
  bridge(s:number){const i=this.block(s);return i>=10 && i<15;}
  district(s:number){
    const i=this.block(s);
    return i<5?'North Quay':i<10?'Foundry Row':i<15?'Lantern Bridge':i<20?'West Terminal':
      i<25?'Narrows Tunnel':i<29?'Junction 6':i<34?'Freight Basin':i<36?'Cutting':i<41?'Salt Market':'Customs Loop';
  }
}
export const route=new Route();
