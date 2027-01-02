import { clamp, smooth } from '../route.ts';
import { placeSite,type Roadside } from '../freeway/service-sites.ts';
import { avoid,type Fixture,type Point } from '../freeway/parking.ts';
import { reverseId } from '../freeway/layout/index.ts';
import { parkedCars, patio, plaza as a, refuges, supports, skyClub } from './plan.ts';

// Single coordinate system across both carriageways. Each flight turns
// into the bridge at the top, so there is no camera cut or change in input.
export const reflect=(p:Point)=>({x:a.median*2-p.x,z:-p.z});
const stairRadius=a.width-.36;
const wall=.297;
const inFlight=(p:Point)=>Math.abs(p.x-a.stairs)<=stairRadius+.02&&p.z<a.base&&p.z>a.landing-.24;
const forecourt=(site:Roadside)=>[...parkedCars(site),...refuges,...supports(site),...patio(site)];
export class Promenade {
  upper=new WeakSet<Point>();
  peer?:Roadside;
  other:Fixture[]=[];
  constructor(site:Roadside,fixtures:Fixture[]){
    fixtures.push(...forecourt(site));
    if(skyClub(site.link)){
      this.peer=placeSite(reverseId(site.link))!;
      this.other=forecourt(this.peer);
    }
  }
  floor(p:Point){
    if(this.upper.has(p))return a.top;
    const q=p.x>a.median?reflect(p):p;
    if(this.peer&&inFlight(q))return .16+(a.top-.16)*clamp((a.base-q.z)/(a.base-a.landing));
    return .16*smooth((a.kerb+.23-q.x)/.49);
  }
  resolve(p:Point,fixtures:Fixture[]){
    const far=p.x>a.median,q=far?reflect(p):{x:p.x,z:p.z};
    if(this.upper.has(p)){
      q.x=clamp(q.x,a.stairs-a.width+wall,a.median);
      // The only break in the balustrade is the mouth of the staircase.
      if(q.z>a.landing&&Math.abs(q.x-a.stairs)<stairRadius)this.upper.delete(p);
      else q.z=clamp(q.z,-a.bridgeWidth+wall,a.landing);
    }else{
      for(let k=0;k<6;k++){
        const x=q.x,z=q.z;
        q.x=clamp(x,a.edge+.85,-5.66);
        q.z=clamp(z,-a.deckEnd+.39,a.deckEnd-.39);
        for(const b of far?this.other:fixtures)avoid(q,b,.261);
        if((q.x-x)**2+(q.z-z)**2<1e-12)break;
        if(k===5)return false;
      }
      if(this.peer&&inFlight(q)&&q.z<=a.landing)this.upper.add(p);
    }
    Object.assign(p,far?reflect(q):q);
    return true;
  }
  route(p:Point){
    if(!this.peer)return;
    if(this.upper.has(p))return {x:a.stairs,z:a.landing+.7,name:'Car park'};
    if(p.x<=a.median)return;
    const q=reflect(p);
    return {...reflect({x:a.stairs,z:inFlight(q)?1.33:a.base+.76}),name:'Footbridge'};
  }
}
