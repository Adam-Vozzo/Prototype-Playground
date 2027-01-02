import type { Motorist } from '../../drive.ts';
import type { Link } from '../layout/index.ts';
import { advance, applyContact, decide, motorist, type Driver, type TrafficCar } from './drivers.ts';
import { distance, project, startGap, type DriverPosition } from './geometry.ts';
import { entrances, pace, survey } from './survey.ts';

export type { TrafficCar };

// There is one population for every view. Keep the sources behind the fog,
// with a separate guard band for a player doing 96 m/s between surveys.
const drawRadius=810, sourceMin=980, sourceMax=1190, retireRadius=1280;
const capacity=192;

// On a blocked slip, meter only the approaches that can feed the queue.
// Two short links can fit between an entrance and the parked player.
function upstream(links:readonly Link[],link:Link,s:number,queue:Driver) {
  if (link===queue.link) return s<queue.s;
  for (const id of queue.link.prev) {
    if (id===link.id || links[id].prev.includes(link.id)) return true;
  }
  return false;
}

export class Flow {
  private readonly links:readonly Link[];
  private readonly map:ReturnType<typeof survey>;
  private seed:number;
  private serial=0;
  private refresh=0;
  private cars:Driver[]=[];
  nearby:TrafficCar[]=[];

  constructor(links:readonly Link[],seed:number) {
    this.links=links;
    this.map=survey(links);
    this.seed=seed;
  }

  copy():Flow {
    const copy=new Flow(this.links,this.seed);
    copy.serial=this.serial;
    copy.refresh=this.refresh;
    copy.cars=this.cars.map(car=>({...car}));
    copy.nearby=copy.cars.filter(car=>car.visible);
    return copy;
  }

  sample(car:TrafficCar,player:DriverPosition) {
    return project(car,player);
  }

  // The caller owns global distance. Save both original proxy coordinates
  // before resolving bumps and passes, then give back just their change.
  commit(car:TrafficCar,proxy:Motorist,initialS:number,initialX:number) {
    applyContact(car as Driver,this.links,proxy,proxy.s-initialS,proxy.x-initialX);
  }

  private random() {
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
    return this.seed/4294967296;
  }

  private add(link:Link,s:number,first=0) {
    const car=motorist(this.serial++,link,s,()=>this.random(),first);
    car.speed=Math.min(car.speed,pace(this.map,link,s));
    this.cars.push(car);
  }

  // Run only for a new start or a deliberate fast-travel cut. A branch
  // transition is continuous and needs no population reset.
  spawn(player:DriverPosition) {
    this.cars.length=0;
    const {link,s,x}=player;
    // A courier shows the other lane before the first fork. Leave the
    // driver's own line clear until they can see both sets of arrows.
    if (link.id<this.links.length && link.length-s>360 && link.half(s+150)===4.8) this.add(link,s+150,x<0 ? 1 : -1);
    this.populate(player,true);
  }

  private populate(player:DriverPosition,start=false) {
    const courier=start ? this.cars[0] : undefined;
    const here=player.link.at(player.s,player.x);
    const p=here.clone();
    let n=0;
    for (const car of this.cars) {
      car.link.at(car.s,car.x,0,p);
      if (here.distanceToSquared(p)<retireRadius**2) this.cars[n++]=car;
    }
    this.cars.length=n;
    const queue=player.speed<5 ? this.cars.filter(c=>c.speed<2) : [];

    // Static entrance stations exist on every carriageway, including those
    // overhead and across the water. New traffic only enters the outer band.
    const points=entrances(this.map,here.x,here.z,start ? 0 : sourceMin,sourceMax);
    for (const point of points) {
      if (this.cars.length>=capacity) break;
      const link=point.link;
      const s=Math.max(0,Math.min(link.length-.01,point.s+(this.random()-.5)*54));
      if (queue.length>=3 && queue.some(car=>upstream(this.links,link,s,car))) continue;
      const station={link,s};
      if (start && startGap(player,station)<138) continue;
      // Keep a second slow vehicle out of the launch lane beside the
      // courier. A catch here would coincide with the first lane choice.
      if (link===courier?.link && s>player.s && s<courier.s+150) continue;
      // A shorter gap in an occasional pair breaks up the run of singles.
      const room=start ? 82 : (this.serial%7===4 ? 78 : 104)+this.random()*30;
      if (this.cars.some(car=>Math.abs(distance(car,station))<room)) continue;
      this.add(link,s);
    }
    this.nearby.length=0;
    for (const car of this.cars) {
      car.link.at(car.s,car.x,0,p);
      car.visible=here.distanceToSquared(p)<drawRadius**2;
      if (car.visible) this.nearby.push(car);
    }
    this.refresh=.25;
  }

  update(dt:number,player:DriverPosition) {
    if (!this.serial) this.spawn(player);
    if (dt<=0) return;
    this.refresh-=dt;
    if (this.refresh<1e-8) this.populate(player);
    for (const car of this.cars) {
      if (car.plan<=0) decide(car,this.cars,player,pace(this.map,car.link,car.s));
    }
    for (const car of this.cars) advance(car,dt,this.links);
  }
}
