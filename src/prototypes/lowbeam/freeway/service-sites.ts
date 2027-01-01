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
export type FuelSite=typeof fuelSites[number];
const byLink=new Map<number,FuelSite>(fuelSites.map(site=>[site.link,site]));
export const fuelSite=(linkId:number)=>byLink.get(linkId);
export function fuelWidth(linkId:number,s:number){
  const site=fuelSite(linkId);
  return site?11.2*smooth((160-Math.abs(s-site.s))/108):0;
}
