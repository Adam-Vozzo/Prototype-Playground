import type { Fixture } from '../freeway/parking.ts';
import type { Roadside } from '../freeway/service-sites.ts';

// All distances are in metres on the same driving surface as the highway.
// X increases towards traffic. Z decreases with the road's chainage.
export const plaza={
  edge:-40.8,kerb:-30.45,booth:-38.04,aisle:-25.95,
  row:-18.64,step:3.2,first:8,count:8,stall:5.74,
  deckEnd:39,stairs:-32.19,width:1.34,base:15.35,landing:2.16,top:7.55,
  bridgeWidth:2.52,median:5.7,underStart:2.79,underEnd:5.99,
} as const;

export const skyClub=(link:number)=>link===17||link===71;
export const parkingOffset=(slot:number)=>Math.sign(slot)*(plaza.first+(Math.abs(slot)-1)*plaza.step);
export type Parked=Fixture&{paint:number;kind:number;slot:number};
const colours=[0xbb3428,0x29416e,0xedebe0,0x315359,0x3f4048,0x776355,0x937c2a,0x171e29,0x6d2029,0x939da7];
const occupied=new Map<number,Parked[]>();

export function parkedCars(site:Roadside){
  let row=occupied.get(site.id);
  if(row)return row;
  row=[];
  // The bays directly across the zebra are always free on at least one
  // side. The night delivery and the taxis collect towards the outer ends.
  for(const side of [-1,1]){
    for(let i=1;i<=plaza.count;i++){
      const seed=site.id*31+i*11+(side>0?7:21);
      const load=(seed*47+Math.floor(i/2)*19+site.link)%13;
      if(i===1||i===5||load<4&&i!==7)continue;
      const kind=i===8&&side<0?4:load===11?2:(seed*17+load)%4;
      const face=load===4||load===8||i===6;
      row.push({
        x:plaza.row+.13*((seed*7)%4-1.5),
        z:parkingOffset(side*i)+.06*(load%4-1.5),
        wide:kind===4?1:.936,long:kind===4?2.44:2.24,
        yaw:(face?1:-1)*Math.PI/2+(seed%5-2)*.012,paint:colours[(seed+load*3)%colours.length],
        kind,slot:side*i,
      });
    }
  }
  occupied.set(site.id,row);
  return row;
}

// A centre aisle stop remains possible for a short visit. A proper cross
// stall also counts, including a car backed into it from the café aisle.
export function parkedInRow(x:number,z:number,yaw:number){
  const i=Math.round((Math.abs(z)-plaza.first)/plaza.step);
  return i>=0&&i<plaza.count&&Math.abs(x-plaza.row)<1.03&&
    Math.abs(Math.abs(z)-parkingOffset(i+1))<1.06&&Math.abs(Math.sin(yaw))>.77;
}

export const counters:Record<number,[string,string,string]>={
  3:['Ember Ramen','Black garlic ramen','Hot broth, half an egg and a seat facing the furnace lights.'],
  6:['Salt Market','A bag of mikans','The last boxes from the night ferry. Leave one for the morning shift.'],
  10:['Tern 24','Hot canned coffee','Take the stairs for a view of both carriageways. The road north climbs to Nami Pass.'],
  14:['Ferry Landing','Check sailings','The last foot ferry has gone. The first freight sailing leaves at 04:30.'],
  20:['Zinc Tackle','Check the tide board','Low tide at 03:40. The channel markers blink past the breakwater.'],
};

// The two light islands cap the parked row each side of the crossing.
export const refuges:Fixture[]=[-1,1].flatMap(side=>[6.03,33.61].map(z=>({
  x:plaza.row,z:side*z,wide:2.33,long:z<10?.29:.65,yaw:0,
})));

export function supports(site:Roadside):Fixture[]{
  return skyClub(site.link)?[-1,1].map(k=>({
    x:plaza.row,z:k*2.03,wide:.49,long:.49,yaw:0,
  })):[];
}

export function patio(site:Roadside){
  const out:Fixture[]=[];
  const add=(x:number,z:number,wide:number,long:number)=>out.push({x,z,wide,long,yaw:0});
  add(plaza.booth,0,1.59,9.88);
  for(const side of [-1,1]){
    // Seats, bin and planting at either end of the food court.
    add(-38.96,side*24,1.02,10.86);
    for(const k of [18.2,23.8,29.4])add(-35.25,k*side,1.06,1.07);
    for(const k of [15,21,27,33])add(-32.34,k*side,.157,.157);
    for(const k of [14.4,29.7])add(-31.26,k*side,.19,.19);
    add(-34.06,side*36.2,3.62,.69);
  }
  if(skyClub(site.link)){
    // On both banks the step-free crossing goes *under* the upper
    // treads. Only the foot of the flight admits people to the stairs.
    const x=plaza.stairs;
    out.splice(0,out.length,...out.filter(o=>!((o.x===-32.34||o.x===-31.26)&&o.z>0&&o.z<17)));
    const {underStart,underEnd,base,width}=plaza;
    add(x,(underStart-2.43)/2,width+.078,(underStart+2.43)/2);
    add(x,underEnd+.062,width+.078,.062);
    for(const k of [-1,1])add(x+width*k,(base+underEnd)/2,.078,(base-underEnd)/2);
  }
  return out;
}
