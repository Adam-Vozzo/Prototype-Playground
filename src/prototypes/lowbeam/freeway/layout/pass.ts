import { Matrix4,Vector3 } from 'three';
import { clamp,smooth,type Frame } from '../../route.ts';
import { ridge,apron,sectors } from '../../ridge/route.ts';
import { spur as g } from '../spur.ts';
import { allLinks,type Link } from './index.ts';

const road=allLinks[g.from];
const threshold=road.frame(g.station);
const f=threshold.r.clone().negate(),u=new Vector3(0,1,0);
const r=f.clone().cross(u),yaw=Math.atan2(-f.x,-f.z);
const gate=road.at(g.station,g.edge);
const start=g.lead-apron; // End of the short viaduct, start of Nami's own approach.
const rise=.009;
const run=Math.sqrt(1-rise**2);
const origin=gate.clone().addScaledVector(f,start+apron*run);
origin.y+=rise*(start/2+apron)-49;
export const toCity=new Matrix4().makeBasis(r,u,threshold.r).setPosition(origin);
export const toPass=toCity.clone().invert();

export const localPass=(s:number)=>s-g.lead;
export function passDistrict(s:number){
  const at=localPass(s);
  if(at<0)return 'Tern Point';
  for(let i=sectors.length-1;i>=0;i--)if(at>=sectors[i][0])return sectors[i][1];
  return 'Nami Pass';
}
// The cut through the kerb shares all three dimensions with the car park,
// including crossfall from the highway's grade. Ease it out over 45 m.
function entrance(s:number,x:number,h:number,p:Vector3){
  const bank=1-smooth(s/45);
  if(bank>0){
    road.at(g.station+x,g.edge,h,p);
    p.lerp(gate.clone().addScaledVector(r,x).addScaledVector(u,h),1-bank);
  }else p.copy(gate).addScaledVector(r,x).addScaledVector(u,h);
  p.addScaledVector(f,s);
  if(s>0){
    p.y+=rise*(s*s/(2*start));
    p.addScaledVector(f,-h*rise*(s/start));
  }
  return p;
}
function point(s:number,x=0,h=0,p=new Vector3()){
  if(s<start)return entrance(s,x,h,p);
  return ridge.at(localPass(s),x,h,p).applyMatrix4(toCity);
}
function tangent(s:number,p=new Vector3()){
  if(s<start){p.copy(f);p.y=rise*clamp(s/start);return p.normalize();}
  return ridge.tangent(localPass(s),p).transformDirection(toCity);
}
function frame(s:number):Frame{
  const p=point(s);
  if(s<start){
    const forward=tangent(s),right=point(s,1).sub(p).normalize();
    return {p,f:forward,r:right,u:right.clone().cross(forward).normalize(),yaw,curve:0,slope:Math.asin(forward.y)};
  }
  const at=localPass(s),k=Math.floor(at),sub=at-k;
  const forward=tangent(s),right=new Vector3(-forward.z,0,forward.x).normalize();
  const a=ridge.frame(k),b=ridge.frame(k+1);
  return {p,f:forward,r:right,u:right.clone().cross(forward),yaw:yaw+a.yaw+(b.yaw-a.yaw)*sub,
    curve:a.curve+(b.curve-a.curve)*sub,slope:Math.asin(forward.y)};
}
export const pass:Link={
  id:g.road,name:'Nami Pass',code:'N6',district:'Nami Pass',length:g.cap,
  // The connector is a T-junction, not a split between adjacent lanes.
  // Route selection and continuity are solved at the mouth in Journey.
  prev:[g.road],next:[g.road],
  frame,at:point,tangent,half:s=>4.8+(g.half-4.8)*(1-smooth((s-3)/24)),
  tunnel:()=>false,enclosure:()=>0,bridge:s=>s<start||ridge.bridge(localPass(s)),
};
export const cruiseLinks=[...allLinks,pass];
