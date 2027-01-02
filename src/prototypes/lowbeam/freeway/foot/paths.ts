import {place,type Point,type Fixture} from '../parking.ts';

export type Bounds=readonly [left:number,right:number,extent:number];

// A car may be parked on either side of a row, with its door facing a
// neighbour. Route the compass around the same corners that stop a walker.
// The parked bodies don't move during a visit, so solve the paths only once.
export function paths(fixtures:Fixture[],goal:Point,[left,right,extent]:Bounds){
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
    if(q.x<left||q.x>right||Math.abs(q.z)>extent||!clear(q,q))continue;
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
