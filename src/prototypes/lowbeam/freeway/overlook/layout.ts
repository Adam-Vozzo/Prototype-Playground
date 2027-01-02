import { links } from '../layout/index.ts';
import { workshop } from '../visit.ts';

// The station Kit uses X along the link and +Z towards passing traffic.
// Z here is the signed road offset. The deck narrows at neither portal.
export const {front,back,end,head}=workshop;
export const mid=(front+back)*.5;
export const top=5.18;
export const piers=[-20,-10,-5,5,10,20];
export const rows=[back+.25,front-.25];
export const turquoise=0x12606e,blue=0x123948,orange=0xf49332;
export const ivory=0xe4e1cd,cast=0x9d9d97,iron=0x474e53,alloy=0xbfc7c6;
export const warm=0xffb67d,cool=0xc8e8ff;
export const asphalt=9,signal=10;

// Lamp heads, not post bases. Their coordinates also light the roof skin.
export const floods=[[-13.2,10.67,-11.72,warm],[1.75,10.94,-8.21,cool],[12.1,10.45,-11.78,warm]];
export type Stall={driver:number;along:number;x:number;yaw:number};
// The five regulars share the two sides. Leave the middle open by the
// studio. Turn the notchback and the targa across their approaches so
// their full side profiles rise above the shallow lip of the deck.
export const outward:Stall[]=[
  {driver:0,along:-18.58,x:-9.46,yaw:.125},
  {driver:1,along:-8.8,x:-8.85,yaw:-1.88},
  {driver:2,along:16.97,x:-8.23,yaw:1.38},
];
export const inbound:Stall[]=[
  {...outward[0],driver:3,yaw:outward[0].yaw-Math.PI},
  {...outward[2],driver:4,yaw:outward[2].yaw-Math.PI},
];

export const stairs={
  start:5.425,foot:7.63,steps:15,tread:.262,pause:1.26,
  finish:18.75,inner:-15.29,outer:-17.51
};
export const halfway=stairs.foot+stairs.steps*stairs.tread;
export const upperFlight=halfway+stairs.pause;
export const landing=upperFlight+stairs.steps*stairs.tread;
export const riser=top/(stairs.steps*2);
export const aisle=(stairs.outer+stairs.inner)/2;
export const bottomDoor=(stairs.start+stairs.foot)/2;
export const roofDoor=(landing+stairs.finish)/2;

export const regulars=[
  {along:-16.25,x:-10.26,yaw:1.83},
  {along:-8.3,x:-11.42,yaw:2.11},
  {along:13.78,x:-9.06,yaw:-1.91},
  {along:-16.19,x:-10.23,yaw:1.95},
  {along:13.78,x:-9.74,yaw:-1.93}
];
export const guests=(link:number)=>link<links.length?outward:inbound;
