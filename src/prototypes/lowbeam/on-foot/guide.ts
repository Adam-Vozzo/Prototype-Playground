import type {Car} from '../chassis.ts';
import type {Floor,Walker} from './path.ts';
import {calls} from './calls.ts';
import {counter} from './stations.ts';

type Point={x:number;z:number};
const dist=(p:Point,q:Point)=>Math.hypot(q.x-p.x,q.z-p.z);
const targets=[counter,...calls];
// Centres of clear aisles, the apron and the approach to each handoff.
// Distances and lines of sight come from the current car and workshop.
const anchors:Point[]=[
 [.27,7.52],[-2.78,8.04],[3.73,13.58],[-22.6,-27.92],
 [-6.88,-9.67],[-7.97,-11.51],[-15,-20.23],
 [-5.31,-7.91],[-6.54,-.84],[-6.02,4.17],[-2.8,3.3],
 [-2.25,-3.76],[2.32,-3.7],[2.49,3.38],[5.98,-.5],[5.66,-7.48],
 [3.16,7.53],[4.15,10.86],[6.27,11.17],[6.5,15.14],[7,18.67],
 [3.22,17.4],[4,12.26],[-1.32,7.29],[7.63,7.49],
].map(([x,z])=>({x,z}));

function paths(floor:Floor,car:Car){
 const distances=anchors.map((p,i)=>anchors.map((q,j)=>i===j?0:dist(p,q)<15&&floor.clear(p,q,car)?dist(p,q):Infinity));
 for(let k=0;k<anchors.length;k++)for(const a of distances)for(let j=0;j<a.length;j++){
   a[j]=Math.min(a[j],a[k]+distances[k][j]);
 }
 return distances;
}

export class Guide {
 private car=-1;
 private floor?:Floor;
 private connections:number[][]=[];
 private last={x:Infinity,z:Infinity};
 private index=-1;
 private goal:Point=counter;
 private remaining=0;
 private total=0;
 private find(p:Walker,held:number,floor:Floor,car:Car){
   const end=held+1;
   if(floor!==this.floor||car!==this.car){
     this.floor=floor;this.car=car;this.connections=paths(floor,car);
     this.last.x=Infinity;
   }
   const destination=targets[end],close=dist(p,destination);
   if(end===this.index&&dist(p,this.last)<.154&&dist(p,this.goal)>.34)return;
   this.last.x=p.x;this.last.z=p.z;this.index=end;
   if(close<(held===1?3.18:held<0?3.1:2.72)&&
      (held===1?p.z>=11.17:held===2?p.z< -10:p.z<9.86)){
     this.remaining=0;this.goal=destination;return;
   }
   // The arrow follows the last unobstructed point on the shortest path.
   // Prefer an extra hand's width of clearance around corners. A visitor
   // who has walked up against a wall can still get a route back out.
   const trail=this.connections[end];
   let best=Infinity;
   this.goal=anchors[end];this.remaining=dist(this.goal,destination);
   for(const margin of [.153,.035,0]){
     for(let i=0;i<anchors.length;i++){
       const q=anchors[i],span=dist(p,q),cost=span+trail[i];
       if(cost>=best||span<.16&&i!==end||!floor.clear(p,q,car,margin))continue;
       this.goal=q;best=cost;this.remaining=trail[i]+dist(anchors[end],destination);
     }
     if(best<Infinity)break;
   }
 }
 direction(p:Walker,held:number,floor:Floor,car:Car){
   this.find(p,held,floor,car);
   this.total=dist(p,this.goal)+this.remaining;
   return {bearing:Math.atan2(this.goal.x-p.x,p.z-this.goal.z)-p.yaw,distance:Math.ceil(this.total)};
 }
}
