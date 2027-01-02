import { clamp, smooth } from '../route.ts';
import { placeSite,type Roadside } from '../freeway/service-sites.ts';
import { avoid,place,type Fixture,type Point } from '../freeway/parking.ts';
import { reverseId } from '../freeway/layout/index.ts';
import { parkedCars, patio, plaza as a, refuges, supports, skyClub } from './plan.ts';

// Single coordinate system across both carriageways. Each flight turns
// into the bridge at the top, so there is no camera cut or change in input.
export const reflect=(p:Point)=>({x:a.median*2-p.x,z:-p.z});
const stairRadius=a.width-.36;
const wall=.297;
const inFlight=(p:Point)=>Math.abs(p.x-a.stairs)<=stairRadius+.02&&p.z<a.base&&p.z>a.landing-.24;
const forecourt=(site:Roadside)=>[...parkedCars(site),...refuges,...supports(site),...patio(site)];
type Waypoint=Point&{name?:string;remaining?:number};

// A car may be parked on either side of a row, with its door facing a
// neighbour. Route the compass around the same corners that stop a walker.
// The parked bodies don't move during a visit, so solve the paths only once.
function paths(fixtures:Fixture[],goal:Point){
  const boxes=fixtures.map(b=>({...b,c:Math.cos(b.yaw),s:Math.sin(b.yaw)}));
  const clear=(p:Point,q:Point)=>{
    const dx=(q.x-p.x)*.5,dz=(q.z-p.z)*.5;
    for(const b of boxes){
      const x=p.x+dx-b.x,z=p.z+dz-b.z;
      const u=dx*b.c-dz*b.s,v=dz*b.c+dx*b.s;
      const w=b.wide+.26,h=b.long+.26;
      // Separating axes of the segment and the oriented footprint.
      if(Math.abs(x*b.c-z*b.s)>w+Math.abs(u)||Math.abs(z*b.c+x*b.s)>h+Math.abs(v))continue;
      if(Math.abs(x*dz-z*dx)<=w*Math.abs(v)+h*Math.abs(u))return false;
    }
    return true;
  };
  const nodes=[{x:goal.x,z:goal.z,remaining:0}];
  for(const b of boxes)for(const side of [-1,1])for(const end of [-1,1]){
    const q=place({x:(b.wide+.52)*side,z:(b.long+.52)*end},b);
    if(q.x<a.edge+.85||q.x> -5.66||Math.abs(q.z)>a.deckEnd-.39||!clear(q,q))continue;
    nodes.push({...q,remaining:Infinity});
  }
  const open=new Set(nodes);
  while(open.size){
    let closest:typeof nodes[number]|undefined;
    for(const n of open)if(n.remaining<(closest?.remaining??Infinity))closest=n;
    if(!closest)break;
    open.delete(closest);
    for(const n of open){
      const cost=closest.remaining+Math.hypot(n.x-closest.x,n.z-closest.z);
      if(cost<n.remaining&&clear(closest,n))n.remaining=cost;
    }
  }
  return (p:Point)=>{
    if(clear(p,goal))return;
    let best=Infinity,next;
    for(const n of nodes){
      const distance=Math.hypot(p.x-n.x,p.z-n.z),cost=distance+n.remaining;
      if(cost<best&&distance>.09&&clear(p,n)){next=n;best=cost;}
    }
    return next;
  };
}

export class Promenade {
  upper=new WeakSet<Point>();
  private stairs=new WeakSet<Point>();
  peer?:Roadside;
  other:Fixture[]=[];
  private readonly fixtures:Fixture[];
  private path?:ReturnType<typeof paths>;
  constructor(site:Roadside,fixtures:Fixture[]){
    fixtures.push(...forecourt(site));
    this.fixtures=fixtures;
    if(skyClub(site.link)){
      this.peer=placeSite(reverseId(site.link))!;
      this.other=forecourt(this.peer);
    }
  }
  floor(p:Point){
    if(this.upper.has(p))return a.top;
    const q=p.x>a.median?reflect(p):p;
    if(this.stairs.has(p))return .16+(a.top-.16)*clamp((a.base-q.z)/(a.base-a.landing));
    return .16*smooth((a.kerb+.23-q.x)/.49);
  }
  resolve(p:Point,fixtures:Fixture[]){
    const far=p.x>a.median,q=far?reflect(p):{x:p.x,z:p.z};
    if(this.upper.has(p)){
      q.x=clamp(q.x,a.stairs-a.width+wall,a.median);
      // The only break in the balustrade is the mouth of the staircase.
      if(q.z>a.landing&&Math.abs(q.x-a.stairs)<stairRadius){
        this.upper.delete(p);
        this.stairs.add(p);
      }
      else q.z=clamp(q.z,-a.bridgeWidth+wall,a.landing);
    }else if(this.stairs.has(p)){
      q.x=clamp(q.x,a.stairs-stairRadius,a.stairs+stairRadius);
      if(q.z>=a.base)this.stairs.delete(p);
      if(q.z<=a.landing){this.stairs.delete(p);this.upper.add(p);}
    }else{
      for(let k=0;k<6;k++){
        const x=q.x,z=q.z;
        q.x=clamp(x,a.edge+.85,-5.66);
        q.z=clamp(z,-a.deckEnd+.39,a.deckEnd-.39);
        for(const b of far?this.other:fixtures)avoid(q,b,.261);
        if((q.x-x)**2+(q.z-z)**2<1e-12)break;
        if(k===5)return false;
      }
      if(this.peer&&inFlight(q)&&q.z>a.base-.32)this.stairs.add(p);
    }
    Object.assign(p,far?reflect(q):q);
    return true;
  }
  route(p:Point,goal:Point):Waypoint|undefined{
    const entry=a.base+.96;
    // Follow the length of each staircase. A bearing straight at the car
    // would point through the balustrade as soon as we leave the gallery.
    if(this.upper.has(p)){
      const aligned=Math.abs(p.x-a.stairs)<.68;
      return {x:a.stairs,z:aligned?entry:0,name:'Car park'};
    }
    if(p.x<=a.median){
      if(this.stairs.has(p))return {x:a.stairs,z:entry,name:'Car park'};
      if(Math.hypot(goal.x-p.x,goal.z-p.z)<1)return;
      this.path??=paths(this.fixtures,goal);
      return this.path(p);
    }
    const q=reflect(p);
    const side=Math.sign(q.x-a.stairs);
    const aligned=Math.abs(q.x-a.stairs)<.68;
    const beside=q.z<entry-.44&&Math.abs(q.x-a.stairs)>stairRadius;
    const x=beside?a.stairs+side*(a.width+.96):a.stairs;
    if(!this.stairs.has(p)&&q.z>a.underStart&&q.z<a.underEnd&&Math.abs(q.x-a.stairs)<a.width+.83){
      return {...reflect({x:a.stairs+(side||1)*(a.width+.96),z:(a.underStart+a.underEnd)/2}),name:'Footbridge'};
    }
    const z=this.stairs.has(p)||aligned?0:entry;
    return {...reflect({x,z}),name:'Footbridge'};
  }
}
