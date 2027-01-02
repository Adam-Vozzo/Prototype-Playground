import { fuelSites, stops, placeSites, allFuelSites } from './service-sites.ts';
import { links, reverseId, backStation, type Link } from './layout/index.ts';

export type Place={
  id:number; link:number; s:number; name:string;
  kind:'garage'|'meet'|'sprint'|'toll'|'vista'|'rest'|'fuel';
};
export type Segment={link:number;from:number;to:number;turn:boolean};
export type Itinerary={path:number[];distance:number;steps?:Segment[]};
export type Fork={link:Link;distance:number;recommended:number};
export interface Navigation {
  links:readonly Link[];
  link:Link;
  s:number;
  places:readonly Place[];
  target:Place|null;
  path:readonly number[];
  steps?:readonly Segment[];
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
const timing: Place[]=[
  {id:1,link:1,s:840,name:'Foundry Mile',kind:'sprint'},
  {id:2,link:2,s:1440,name:'East Gate',kind:'toll'},
  {id:4,link:4,s:920,name:'Kiln Dash',kind:'sprint'},
  {id:7,link:10,s:472,name:'West Gate',kind:'toll'},
  {id:8,link:14,s:1040,name:'Tideway',kind:'sprint'},
  {id:12,link:22,s:1560,name:'Breakwater',kind:'sprint'},
  {id:13,link:26,s:750,name:'Basin Gate',kind:'toll'},
  {id:16,link:30,s:760,name:'Midnight Run',kind:'sprint'},
  {id:17,link:31,s:1030,name:'South Gate',kind:'toll'},
  {id:19,link:35,s:420,name:'Customs Cut',kind:'sprint'},
];
export const places:readonly Place[]=[
  ...timing,...stops,...fuelSites.map((p,i)=>({...p,id:21+i,kind:'fuel' as const})),
].sort((a,b)=>a.id-b.id);
// Each side has its own GPS approach, safety zone, sprint clock and stamps.
// The two directions share the same district and distant landmarks.
export const returnPlaces:readonly Place[]=[
  ...timing.map(p=>({...p,id:p.id+places.length,link:reverseId(p.link),s:backStation(links[p.link],p.s)})),
  ...placeSites.slice(stops.length),
  ...allFuelSites.slice(fuelSites.length).map((p,i)=>({...p,id:places.length+21+i,kind:'fuel' as const})),
].sort((a,b)=>a.id-b.id);
export const allPlaces:readonly Place[]=[...places,...returnPlaces];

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
