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
