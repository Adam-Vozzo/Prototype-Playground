import { links, backStation, reverseId } from './layout/index.ts';
import { spur,teaHouse,turningBay } from './spur.ts';
import { smooth } from '../route.ts';

// Site order is also save order. Both the asphalt and the physics use
// the same additional width, measured to the left of the main road.
export const fuelSites=[
  {link:37,s:930,name:'Market Slip'},
  {link:5,s:820,name:'West Terminal'},
  {link:8,s:1990,name:'Salt Market'},
  {link:11,s:700,name:'Quay Return'},
  {link:12,s:620,name:'Longwater'},
  {link:16,s:4140,name:'Cape Zinc'},
  {link:21,s:3730,name:'Lantern Strait'},
  {link:25,s:860,name:'High Channel'},
  {link:27,s:650,name:'Ferry Road'},
  {link:31,s:1370,name:'South Pier'},
  {link:35,s:4680,name:'Customs Cut'},
  {link:42,s:1670,name:'Ferry Rise'},
  {link:50,s:3020,name:'East Island'},
] as const;
export type FuelSite={link:number;s:number;name:string};
export const allFuelSites:readonly FuelSite[]=[...fuelSites,...fuelSites.map(({link,s,name})=>({
  link:reverseId(link),s:backStation(links[link],s),name
}))];
const byLink=new Map<number,FuelSite>(allFuelSites.map(site=>[site.link,site]));
export const fuelSite=(linkId:number)=>byLink.get(linkId);
export function fuelWidth(linkId:number,s:number){
  const site=fuelSite(linkId);
  return site?11.2*smooth((160-Math.abs(s-site.s))/108):0;
}

// Numbers stay aligned with the stamps in existing players' logbooks.
// The three bridge lookouts sit just clear of the cable anchorages.
export type Roadside=FuelSite & {id:number; kind:'garage'|'meet'|'rest'|'vista'};
export const stops:readonly Roadside[]=[
  {id:0,link:0,s:120,name:'Bay 06',kind:'garage'},
  {id:3,link:3,s:420,name:'Furnace Works',kind:'rest'},
  {id:5,link:6,s:1560,name:'Signal Ridge',kind:'vista'},
  {id:6,link:8,s:1250,name:'Salt Market',kind:'rest'},
  {id:9,link:15,s:425,name:'Beacon Hill',kind:'vista'},
  {id:10,link:17,s:1650,name:'Tern Point',kind:'rest'},
  {id:11,link:21,s:2075,name:'Lantern Strait',kind:'vista'},
  {id:14,link:27,s:1090,name:'Ferry Landing',kind:'rest'},
  {id:15,link:29,s:1130,name:'Overlook 07',kind:'meet'},
  {id:18,link:32,s:3500,name:'Tidal Flats',kind:'vista'},
  {id:20,link:16,s:2260,name:'Zinc Quay',kind:'rest'},
];
export const placeSites:readonly Roadside[]=[...stops,...stops.map(p=>({
  ...p,id:p.id+34,link:reverseId(p.link),s:p.kind==='garage'?120:backStation(links[p.link],p.s)
}))];
const roadside=new Map(placeSites.map(p=>[p.link,p]));
roadside.set(spur.road,teaHouse);
export const placeSite=(linkId:number)=>roadside.get(linkId);

// On a 20.8 m deck the 11.2 m extension fits an entrance, an aisle,
// both shutter guides and a kerb. Keep the standard traffic lanes clear.
export function bayWidth(linkId:number,s:number){
  if(linkId===spur.road)return turningBay(s);
  const site=placeSite(linkId);
  if(!site)return 0;
  const along=s-site.s;
  if(linkId===spur.from)return 36*smooth(Math.min((along+116)/68,(138-along)/68));
  return (site.kind==='rest'?36:11.2)*smooth(Math.min((along+116)/68,(116-along)/67));
}
export function vergeWidth(linkId:number,s:number){
  return fuelWidth(linkId,s)+bayWidth(linkId,s);
}
