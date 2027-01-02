import { allLinks, backStation, reverseId, type Link } from './layout/index.ts';
import { returns, centreLine } from './layout/returns.ts';
import type { Itinerary, Place, Segment } from './navigation.ts';

type Entry={link:number; s:number; exit:Edge[]};
type Edge={index:number; to:number; turn:boolean};

// A road can be joined at its usual start or partway along it by crossing
// the painted centre. Only an opening at equal elevation creates a node.
const nodes:Entry[]=allLinks.map(l=>({link:l.id,s:0,exit:[]}));
const joins=allLinks.map(road=>returns[road.id].map(({start,end})=>{
  const to=(start+end)/2;
  const index=nodes.push({link:reverseId(road.id),s:backStation(road,to),exit:[]})-1;
  return {index,to,turn:true};
}));
function exits(id:number,s:number){
  const road=allLinks[id];
  return [...road.next.map(index=>({index,to:road.length,turn:false})),...joins[id].filter(e=>e.to>s+4)];
}
for(const node of nodes)node.exit=exits(node.link,node.s);
const arc=Math.PI*centreLine;

// One shortest-path tree per origin, shared between the directory, route
// preview and tow lookup. Count the slowdown for a turn when choosing
// between routes, but only report metres the car will actually drive.
export function directions(road:Link,s:number){
  const source=nodes.length;
  const entries=[...nodes,{link:road.id,s,exit:exits(road.id,s)}];
  const score=new Float64Array(entries.length).fill(Infinity);
  const metres=new Float64Array(entries.length);
  const parent=new Int16Array(entries.length).fill(-1),closed=new Uint8Array(entries.length);
  const via:Edge[]=[];
  score[source]=0;
  for(let i=0;i<entries.length;i++){
    let best=Infinity,id=-1;
    for(let j=0;j<entries.length;j++)if(!closed[j]&&score[j]<best){best=score[j];id=j;}
    if(id<0)break;
    closed[id]=1;
    const here=entries[id];
    for(const exit of here.exit){
      const index=exit.index;
      const step=exit.to-here.s+(exit.turn?arc:0);
      const cost=best+step+(exit.turn?185:0);
      if(score[index]<=cost)continue;
      score[index]=cost;
      metres[index]=metres[id]+step;
      parent[index]=id;
      via[index]=exit;
    }
  }
  function preview(goal:Place,alternate?:Place):Itinerary{
    let best=Infinity,index=-1,target=goal;
    for(let j=0;j<entries.length;j++){
      const q=entries[j],p=q.link===goal.link?goal:alternate;
      if(!p||q.link!==p.link||p.s<q.s)continue;
      const cost=score[j]+p.s-q.s;
      if(cost<best){index=j;best=cost;target=p;}
    }
    if(index<0)return {path:[],distance:Infinity};
    const distance=metres[index]+target.s-entries[index].s;
    const steps:Segment[]=[];
    let to=target.s,turn=false;
    while(index>=0){
      const {link,s}=entries[index];
      steps.push({link,from:s,to,turn});
      if(index===source)break;
      ({to,turn}=via[index]);
      index=parent[index];
    }
    steps.reverse();
    return {distance,path:steps.map(q=>q.link),steps};
  }
  return {road,s,preview};
}
