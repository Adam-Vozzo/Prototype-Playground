import {inPerson} from '../regulars/presence.ts';

// P7 sits on the reclaimed strip inside the east turn. +X looks south,
// -Z looks across lane 3 to the wheel. All dimensions here are metres.
export const site={x:1894,y:14.23,z:102,turn:-Math.PI/2,s:4074};
export const halfX=32,halfZ=16;
export type Marker={x:number;z:number;yaw:number};
export type XY={x:number;z:number};
export type Bay=Marker&{width:number;depth:number};
export const marker=(x:number,z:number,yaw=0):Marker=>({x,z,yaw});
export function local(m:Marker,x:number,z:number){
 const c=Math.cos(m.yaw),s=Math.sin(m.yaw);
 return {x:m.x+x*c+z*s,z:m.z-x*s+z*c};
}
export function world(x:number,y:number,z:number){
 return {x:site.x-z,y:site.y+y,z:site.z+x};
}
const box=(m:Marker,width:number,depth:number):Bay=>({...m,width,depth});
export const player=marker(-1,9.75,.097);
export const guest=marker(3.0,1.36,-.347);
export const van=marker(-14.6,4.2,2.202);
export const kiosk=marker(-23.8,-10.31,.483);
export const callbox=marker(9.4,13.03,Math.PI);
// Reserve an approach beside each nose, clear of the next car. Only a
// driver standing here should block walkers and cast a contact shadow.
export const hosts=[
 {car:marker(-4.28,.64,3.531),person:marker(-2.08,2.03,.294)},
 {car:marker(-14.36,-9.09,3.614),person:marker(-12.22,-7.37,.67)},
 {car:marker(9.45,-9.78,2.81),person:marker(7.54,-7.42,-.479)},
 {car:marker(17.1,7.09,.562),person:marker(14.95,5.97,-1.802)},
 {car:marker(24.33,-7.04,2.231),person:marker(22.47,-4.69,-1.106)},
];
export const friends=[
 marker(-8.2,.08,3.508),marker(-18.04,-7.45,3.612),marker(-10.83,-10.54,3.602),
 marker(12.91,-8.46,2.815),marker(16.31,-7.25,2.852),
 marker(20.59,4.88,.531),marker(24.04,2.88,.55),
 marker(-26.67,3.68,1.668),marker(-26.41,7.48,1.656),marker(-25.86,11.36,1.688),
 marker(28.19,9.46,-1.284),marker(27.1,12.76,-1.33),
 marker(-6.51,12.56,-.139),marker(-10.27,12.18,-.111),
];
export const friendKinds=[0,3,0,1,2,0,3,4,4,4,1,3,0,0] as const;
export const lamps=[
 [-5.62,7.54,-2.78,0], [7.41,7.68,-2.35,1],
 [-12.04,6.3,-13.72,1],[14.91,7.2,-13.25,0],
 [19.51,7.7,10.6,1],[28.54,6.6,-8.62,0],
 [-19.26,7.1,5.31,0],[-3.83,7.46,14.68,0],
 [-29.11,6.6,-1.64,1],[9.34,7.5,14.84,0],
] as const;
export const poles=lamps.map(([x,,z])=>({x,z}));
export const features=[
 box(kiosk,8,3.2),box(van,2.02,4.66),box(callbox,1.23,.97),
 box(guest,1.9,4.64),...hosts.map(h=>box(h.car,1.99,4.82)),
 ...friends.map(h=>box(h,1.98,4.8)),
];
// A pair of fixed stops belongs to the bay, even if a smaller car parks
// short. Their outer corners stay inside the existing walker clearance.
export const wheelStops=features.slice(3).flatMap((bay,i)=>[-.75,.75].map(x=>{
 const rear=i<4;
 const at=local(bay,x,rear?2.4:-2.4);
 return marker(at.x,at.z,bay.yaw+(rear?0:Math.PI));
}));
// Inlets on the low side of each eight-metre fall, just inside the curb.
export const inlets=[-24.25,-8.25,7.75,23.75].flatMap(x=>[-15.34,15.34].map(z=>({x,z})));
// Nearest point on a rounded rectangle. Repeating the projection also
// handles glancing contact where a wheel meets the adjacent kerb.
export function brush(p:XY,w:Bay,slack:number){
 const s=Math.sin(w.yaw),c=Math.cos(w.yaw),dx=p.x-w.x,dz=p.z-w.z;
 const u=dx*c-dz*s,v=dx*s+dz*c;
 const x=Math.max(0,Math.abs(u)-w.width*.5+.17)*Math.sign(u);
 const z=Math.max(0,Math.abs(v)-w.depth*.5+.17)*Math.sign(v);
 const length=Math.hypot(x,z),r=slack+.17;
 if(length>=r)return true;
 if(length<1e-5)return false;
 const k=r/length-1;
 p.x+=(x*c+z*s)*k;p.z+=(z*c-x*s)*k;
 return true;
}
export const onDeck=hosts.filter((_,i)=>inPerson(i));
export const crowd=onDeck.map(({person})=>({...person,r:.327})).concat(poles.map(({x,z})=>({x,z,yaw:0,r:.26})));
export class Terrace {
 resolve(p:XY){
   const slack=.273;
   for(let i=0;i<3;i++){
     const beforeX=p.x,beforeZ=p.z;
     p.x=Math.max(-halfX+.705,Math.min(halfX-.705,p.x));
     p.z=Math.max(-halfZ+.69,Math.min(halfZ-.69,p.z));
     for(const w of features)if(Math.abs(p.x-w.x)<5.1&&Math.abs(p.z-w.z)<5.1&&!brush(p,w,slack))return false;
     for(const {x,z,r} of crowd){
       const dx=p.x-x,dz=p.z-z;
       if(Math.abs(dx)>1||Math.abs(dz)>1)continue;
       const d=Math.hypot(dx,dz);
       if(d<.001)return false;
       if(d<r+slack){p.x=x+dx*(r+slack)/d;p.z=z+dz*(r+slack)/d;}
     }
     if((p.x-beforeX)**2+(p.z-beforeZ)**2<1e-10)return true;
   }
   return false;
 }
}
// The bend goes behind the wheel (92, -240), between the back of the rim
// and the hotel row. A shorter return cuts across the lower gondolas.
export const bridgeSpans=28;
export const bridgePath=[
 [-68,2.3,-137],[-51,6.14,-91],[-45,8.85,-51],[-42,10.51,-18],[-37,11,8],[-18,11.1,26],
 [8,11.5,34],[33,11.99,30],[50,12.1,13],[57.8,11.38,-17],[61.5,9.67,-50],
 [72.2,7.26,-86],[96,4.12,-130],[134,.38,-176],[158,-3.88,-217],
 [151,-7.1,-253],[129,-9.4,-274],[99,-10.39,-284],[45,-10.86,-286],
 [-15,-10.31,-284],[-57,-9.1,-275],[-84,-6.5,-249],[-92,-2.5,-201],
] as const;
