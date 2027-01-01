import { fuelSites } from './service-sites.ts';
import type {Link} from './layout/index.ts';

export type Place={
  id:number; link:number; s:number; name:string;
  kind:'garage'|'meet'|'sprint'|'toll'|'vista'|'rest'|'fuel';
};
export type Itinerary={path:number[];distance:number};
export type Fork={link:Link;distance:number;recommended:number};
export interface Navigation {
  links:readonly Link[];
  link:Link;
  s:number;
  places:readonly Place[];
  target:Place|null;
  path:readonly number[];
  remaining:number;
  visited:readonly boolean[];
  stamps:readonly boolean[];
  times:readonly number[];
  preview(destination:Place):Itinerary;
  nextFork():Fork|null;
}

// Save IDs are stable even as new roads open. A place is a milepost on a
// directed carriageway. Finding it means getting into the correct lane, even
// if a different road passes right over it on the map.
export const places:readonly Place[]=[
  {id:0,link:0,s:62,name:'Bay 06',kind:'garage'},
  {id:1,link:1,s:840,name:'Foundry Mile',kind:'sprint'},
  {id:2,link:2,s:1440,name:'East Gate',kind:'toll'},
  {id:3,link:3,s:515,name:'Furnace Works',kind:'rest'},
  {id:4,link:4,s:920,name:'Kiln Dash',kind:'sprint'},
  {id:5,link:6,s:1080,name:'Signal Ridge',kind:'vista'},
  {id:6,link:8,s:1250,name:'Salt Market',kind:'rest'},
  {id:7,link:10,s:472,name:'West Gate',kind:'toll'},
  {id:8,link:14,s:1040,name:'Tideway',kind:'sprint'},
  {id:9,link:15,s:288,name:'Beacon Hill',kind:'vista'},
  {id:10,link:17,s:1650,name:'Tern Point',kind:'rest'},
  {id:11,link:21,s:1060,name:'Lantern Strait',kind:'vista'},
  {id:12,link:22,s:1560,name:'Breakwater',kind:'sprint'},
  {id:13,link:26,s:750,name:'Basin Gate',kind:'toll'},
  {id:14,link:27,s:1090,name:'Ferry Landing',kind:'rest'},
  {id:15,link:29,s:1130,name:'Overlook 07',kind:'meet'},
  {id:16,link:30,s:760,name:'Midnight Run',kind:'sprint'},
  {id:17,link:31,s:1030,name:'South Gate',kind:'toll'},
  {id:18,link:32,s:2910,name:'Tidal Flats',kind:'vista'},
  {id:19,link:35,s:420,name:'Customs Cut',kind:'sprint'},
  {id:20,link:16,s:2260,name:'Zinc Quay',kind:'rest'},
  ...fuelSites.map((p,i)=>({...p,id:21+i,kind:'fuel' as const})),
];

// Dijkstra over directed road entries. Start at the end of the current
// segment, not its beginning. A target just behind us needs a real return
// journey and legitimately includes the current link twice.
export function itinerary(links:readonly Link[],from:Link,s:number,to:Place):Itinerary{
  if(to.link===from.id&&to.s>=s)return {path:[from.id],distance:to.s-s};
  const count=links.length;
  const best=new Float64Array(count).fill(Infinity);
  const back=new Int16Array(count).fill(-1);
  const seen=new Uint8Array(count);
  for(const next of from.next)best[next]=from.length-s;
  for(let n=0;n<count;n++){
    let at=-1;
    for(let i=0;i<count;i++){
      if(!seen[i]&&Number.isFinite(best[i])&&(at<0||best[i]<best[at]))at=i;
    }
    if(at===-1)break;
    if(at===to.link){
      const path:number[]=[];
      for(let i=at;i>=0;i=back[i])path.push(i);
      path.push(from.id);
      return {path:path.reverse(),distance:best[at]+to.s};
    }
    seen[at]=1;
    const cost=best[at]+links[at].length;
    for(const next of links[at].next){
      if(cost>=best[next])continue;
      back[next]=at;
      best[next]=cost;
    }
  }
  return {path:[],distance:Infinity};
}
