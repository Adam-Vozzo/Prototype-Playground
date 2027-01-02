import { clamp } from '../../route.ts';
import type { Point } from '../parking.ts';

// Station offsets in the tea-house frame. The twenty risers sit beyond
// the right shoulder. The cable rail has a single 4 m break at 6016.
export const lookout={
  s:11,lip:5.46,foot:8,steps:20,tread:.322,rise:.162,base:.142,
  landing:24,front:34,half:6.2,width:1.57,
};
const t=lookout;
// At the corner either barrel can look straight down the fairway without
// the rail entering the bottom of the field when the viewer is tilted.
export const telescope={x:33.58,z:-16.76,yaw:.61,pitch:-.288,eye:1.52};
// Keep the player's footing independent of the optical axis. Even at
// maximum tilt the objective looks over the handrail, clear of the hood.
export class HarbourGlass {
  yaw=telescope.yaw;
  pitch=telescope.pitch;
  roll=0;
  fov=22;
  private field=this.fov;
  get eye(){return telescope.eye+.023+.36*Math.sin(this.pitch);}
  get z(){return telescope.z-.36*Math.cos(this.pitch)*Math.cos(this.yaw);}
  get x(){return telescope.x+.36*Math.cos(this.pitch)*Math.sin(this.yaw);}
  get power(){return Math.tan(59*Math.PI/360)/Math.tan(this.fov*Math.PI/360);}
  turn(dx:number,dy:number){
    this.yaw=clamp(this.yaw+dx,.445,.971);
    this.pitch=clamp(this.pitch+dy,-.421,-.157);
  }
  zoom(delta:number){this.field=clamp(this.field*Math.exp(delta),8.04,29);}
  update(dt:number,input:{turn:number;look:number;side:number;forward:number},motion:number){
    const a=this.fov*dt*.029;
    this.turn((input.turn+input.side)*a,input.look*a*.7);
    this.zoom(-input.forward*dt*1.12);
    this.fov+=(this.field-this.fov)*(motion<=.2?1:1-Math.exp(-17*dt));
    if(Math.abs(this.field-this.fov)<.002)this.fov=this.field;
  }
}

export const crown=t.base+t.steps*t.rise;
export const stairEnd=t.foot+t.steps*t.tread;
export function lookoutFloor(x:number){
  return t.base*clamp((x-t.lip)/1.64)+t.rise*clamp((x-t.foot)/t.tread,0,t.steps);
}

// Nearest point on the joined paths. Leave a shoe width inside the rails.
const limits=[
  [-18.7,-6.3,-16,17],[-6.3,4.56,-16,14],
  [4.56,5.88,-t.s-.69,-t.s+.69],
  [5.88,t.landing+.34,-t.s-t.width+.34,-t.s+t.width-.34],
  [t.landing+.34,t.front-.35,-t.s-t.half+.35,-t.s+t.half-.35],
];
export function onSummit(p:Point){
  let x=p.x,z=p.z,best=Infinity;
  for(const [a,b,c,d] of limits){
    const u=clamp(p.x,a,b),v=clamp(p.z,c,d);
    const dist=(u-p.x)**2+(v-p.z)**2;
    if(dist<best){best=dist;x=u;z=v;}
  }
  // The spaces between the pedestal and the two corner rails are too
  // narrow to walk through. Round the accessible quarter of the post.
  const dx=Math.min(0,x-telescope.x),dz=Math.max(0,z-telescope.z),dist=Math.hypot(dx,dz);
  if(dist<.53){
    x=telescope.x+(dist>.001?.53*dx/dist:-.53);
    z=telescope.z+(dist>.001?.53*dz/dist:0);
  }
  p.x=x;p.z=z;
}

export function toCrossing(p:Point,car:Point){
  if(p.x<=4.41)return;
  const x=p.x>t.landing+.6?t.landing-.4:4.14;
  return {x,z:-t.s,name:'Crossing',remaining:x-4.14+Math.hypot(car.x-4.14,car.z+t.s)};
}
