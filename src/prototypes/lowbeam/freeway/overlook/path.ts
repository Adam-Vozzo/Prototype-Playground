import { inPerson } from '../../regulars/presence.ts';
import { clamp } from '../../route.ts';
import { paths,type Bounds } from '../foot/paths.ts';
import { avoid,type Point,type Fixture } from '../parking.ts';
import { aisle,bottomDoor,floods,guests,halfway,landing,regulars,riser,roofDoor,stairs as a,top,upperFlight } from './layout.ts';

const lobby=[-14.37,-7.04,19.94] as const;
const roof=[-14.47,-6.84,19.66] as const;
const stairWell=a.inner-.332;
const doorWall=.37;
const house=(along:number,x:number,wide:number,long:number,yaw=0)=>({x,z:-along,wide,long,yaw});
const fixtures=(link:number)=>{
  const all=[
    house(-.17,-12.989,1.395,2.21),house(3.72,-12.21,.36,1.16),
    house(-19.22,-13.706,.99,.41),house(19.22,-13.706,.99,.41),
    ...floods.map(([s,,x])=>house(s,x+(x< -10.675?-.94:.94),.304,.304)),
  ];
  for(const {along,x,yaw,driver} of guests(link)){
    all.push(house(along,x,driver===4?1.03:.962,2.274,yaw+Math.PI/2));
    if(!inPerson(driver))continue;
    const q=regulars[driver];
    all.push(house(q.along,q.x,.284,.356,q.yaw+Math.PI/2));
  }
  return all;
};

export function stairLevel(d:number){
  const first=clamp(d-a.foot,0,halfway-a.foot);
  const next=clamp(d-upperFlight,0,landing-upperFlight);
  return clamp((first+next)*riser/a.tread,0,top);
}

export class OverlookWalk{
  readonly roof:Fixture[];
  readonly stalls:ReturnType<typeof guests>;
  private readonly above=new WeakSet<Point>();
  private upstairs?:ReturnType<typeof paths>;
  private downstairs?:ReturnType<typeof paths>;
  talk=-1;
  gesture=0;
  readonly link:number;
  private readonly cars:Fixture[];
  constructor(link:number,cars:Fixture[]){
    this.link=link;this.cars=cars;
    this.roof=fixtures(link);
    this.stalls=guests(link);
  }
  onRoof(p:Point){return this.above.has(p);}
  floor(p:Point){return p.x<=stairWell?stairLevel(-p.z):this.onRoof(p)?top:0;}
  resolve(p:Point){
    const d=-p.z;
    const inside=p.x<=stairWell;
    if(inside){
      if(d<=a.foot)this.above.delete(p);
      else if(d>=landing)this.above.add(p);
    }
    const up=this.onRoof(p);
    const [left,right,end]:Bounds=up?roof:lobby;
    const [lo,hi]=up?[landing+doorWall,a.finish-doorWall]:[a.start+doorWall,a.foot-doorWall];
    const low=a.start+doorWall,high=a.finish-doorWall;
    // A landing, the flight and a deck meet in an L, avoiding a
    // discontinuous snap between floors at the outside of a corner.
    if(p.x<left){
      let best=Infinity,x=p.x,z=p.z;
      for(const [u,v,near,far] of [
        [left,right,-end,end],[a.outer+.33,left,lo,hi],[a.outer+.33,stairWell,low,high]
      ]){
        const sx=clamp(p.x,u,v),sz=-clamp(d,near,far);
        const dist=(p.x-sx)**2+(p.z-sz)**2;
        if(dist<best){best=dist;x=sx;z=sz;}
      }
      p.x=x;p.z=z;
      if(x<left)return true;
    }
    const boxes=up?this.roof:this.cars;
    for(let k=0;k<5;k++){
      const x=p.x,z=p.z;
      p.x=clamp(x,left,right);p.z=clamp(z,-end,end);
      for(const fixture of boxes)avoid(p,fixture,.261);
      if(Math.hypot(p.x-x,p.z-z)<1e-6)return true;
    }
    return false;
  }
  route(p:Point,goal:Point):(Point&{name?:string;remaining:number})|undefined{
    const exit={x:lobby[0]+.6,z:-bottomDoor};
    const door={x:roof[0]+.5,z:-roofDoor};
    const home=Math.hypot(exit.x-goal.x,exit.z-goal.z);
    if(p.x<=stairWell){
      if(-p.z>bottomDoor+.25)return {x:aisle,z:-bottomDoor,name:'Downstairs',remaining:exit.x-aisle+home};
      return {...exit,name:'Car park',remaining:home};
    }
    if(!this.onRoof(p)){
      if(p.x<lobby[0])return {...exit,name:'Car park',remaining:home};
      this.downstairs??=paths(this.cars,goal,lobby);
      return this.downstairs(p);
    }
    const tail=roofDoor-bottomDoor+exit.x-aisle+home;
    if(p.x<door.x+.34&&Math.abs(p.z+roofDoor)<.55)
      return {x:aisle,z:-roofDoor,name:'Downstairs',remaining:tail};
    this.upstairs??=paths(this.roof,door,roof);
    const step=this.upstairs(p);
    return {x:step?.x??door.x,z:step?.z??door.z,name:'Stairs',remaining:(step?.remaining??0)+door.x-aisle+tail};
  }
}
