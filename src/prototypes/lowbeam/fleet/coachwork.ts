import { coat, down, side, sides, unit, up, type Finish, type Panels, type Point } from './mesh';
import type { Shape } from './dimensions';
import { clamp, ease, lerp } from './press';

// Close to the parked row the eye travels all the way from the headlight to
// the quarter glass. Carry one section through both corners, so the lip of
// the bonnet, the wheel openings and the doors all catch the same long light.
const shoulder:[number,number][]=[
  [0,.074],[.028,.041],[.071,.024],[.102,.022],[.127,.027],
  [.21,.031],[.33,.022],[.52,.014],[.679,.012],[.751,.014],
  [.78,.018],[.795,.015],[.81,.012],[.858,.012],[.92,.018],
  [.964,.032],[.987,.049],[1,.070],
];

export function belt(s:Shape,z:number) {
  const f=clamp((s.screen-z)/(s.screen-s.front-.068));
  const r=clamp((z-s.hatch)/(s.rear-.065-s.hatch));
  const rise=clamp((z-s.screen)/(s.hatch-s.screen));
  return s.waist+lerp(-.021,.014,rise)
    -(s.waist-.021-s.nose+.025)*(.47*f+.53*f*f)
    -(s.waist+.014-s.deck+.027)*r*r;
}

function inset(t:number) {
  for(let i=1;i<shoulder.length;i++) {
    const [b,y]=shoulder[i];
    if(t<=b){
      const [a,x]=shoulder[i-1];
      return lerp(x,y,clamp((t-a)/(b-a)));
    }
  }
  return .07;
}

export function skinX(s:Shape,y:number,z:number) {
  const t=(y-s.sill)/(belt(s,z)-s.sill);
  const dz=Math.min(Math.abs(z-s.axles[0]),Math.abs(z-s.axles[1]));
  const flare=(1-ease((dz-.07)/.64))*ease(t/.32)*(1-ease((t-.63)/.35));
  return s.w-inset(t)+.011*flare;
}

export function flankAt(s:Shape,k:number,z:number,y:number,depth=0):Point {
  return [k*(skinX(s,y,z)+depth),y,z];
}

export const corner=.232;
export const cheek=(s:Shape)=>s.w-corner;
export const span=(s:Shape)=>cheek(s)+corner*Math.PI/2;
const endZ=(s:Shape,e:number)=>e<0?s.front+.076:s.rear-.069;
export const joinZ=(s:Shape,e:number)=>endZ(s,e)-e*(corner+.041);

// q measures the run round one half of the valance, from centre to flank.
// The shallow bow across the front face becomes the corner radius. A lens
// can straddle the change of direction without a separate triangular cap.
export function edge(s:Shape,e:number,q:number) {
  const a=cheek(s);
  const t=clamp(q/a);
  const bend=clamp((q-a)/(span(s)-a))*Math.PI/2;
  const u=Math.sin(bend),v=Math.cos(bend);
  const x=a*t+corner*u;
  const z=endZ(s,e)-e*(.041*t*t+corner*(1-v)+.025*u*v*v);
  const yaw=bend+.115*(1-u)*t;
  return {x,z,nx:Math.sin(yaw),nz:e*Math.cos(yaw)};
}

const topX=(s:Shape)=>s.w-.070;
export const foldQ=(s:Shape)=>.754*topX(s)+.008;
export function deckY(s:Shape,x:number,z:number) {
  const t=Math.abs(x)/topX(s);
  const nose=clamp((s.screen+.057-z)/.34);
  const channel=clamp(1-Math.abs(t-.762)/.126);
  return belt(s,z)+(.049+.008*nose)*(1-t*t)-.011*nose*channel;
}

export function edgeHeight(s:Shape,e:number,q:number) {
  const {x,z,nx,nz}=edge(s,e,Math.abs(q));
  return deckY(s,x-.070*nx,z-.070*nz);
}

// Invert the camber when fitting trim. Sampling the uncambered flank at
// the same world Y lets the steel poke through the top of a tailgate badge.
export function faceAt(s:Shape,e:number,q:number,y:number,d=0):Point {
  const {x,z,nx,nz}=edge(s,e,Math.abs(q));
  const top=deckY(s,x-.070*nx,z-.070*nz);
  const level=(y-s.sill)/(top-s.sill);
  const lift=d+skinX(s,lerp(s.sill,belt(s,z),level),z)-s.w;
  return [Math.sign(q)*(x+nx*lift),y,z+nz*lift];
}

function deckNormal(s:Shape,x:number,z:number) {
  const d=.012;
  return unit(deckY(s,x-d,z)-deckY(s,x+d,z),2*d,deckY(s,x,z-d)-deckY(s,x,z+d));
}

type Section={ points:Point[], normals:Point[] };
function section(s:Shape,k:number,z:number,floor:number,e=0,q=0):Section {
  const points:Point[]=[],normals:Point[]=[];
  const {nx,nz}=e?edge(s,e,q):{nx:1,nz:0};
  const h=e?edgeHeight(s,e,q):belt(s,z);
  for(let i=0;i<shoulder.length;i++) {
    const y=Math.max(floor,lerp(s.sill,h,shoulder[i][0]));
    const level=e?lerp(s.sill,belt(s,z),shoulder[i][0]):y;
    const a=skinX(s,level-.013,z), b=skinX(s,level+.013,z);
    const grade=(skinX(s,y,z-.02)-skinX(s,y,z+.02))/.04;
    const p=e?faceAt(s,e,k*q,y):flankAt(s,k,z,y);
    const dy=i===shoulder.length-1?3.75:(a-b)/.026;
    points.push(p);
    normals.push(unit(k*nx,dy,nz+grade*nx));
  }
  return {points,normals};
}

function join(m:Panels,s:Shape,a:Section,b:Section,out:Point,flank:boolean) {
  for(let i=1;i<shoulder.length;i++) {
    const finish=s.kind===3&&i<=7?coat.cladding:i<3?coat.recess:
      s.kind===2&&flank?coat.check:coat.body;
    const p=a.points, q=b.points, n=a.normals, r=b.normals;
    m.patch(p[i-1],q[i-1],q[i],p[i],finish,out,undefined,[n[i-1],r[i-1],r[i],n[i]]);
  }
}

// A lipped opening with a second, darker return. Its outer edge is a shared
// boundary of the flank. The arch is open right down to the sill.
function opening(m:Panels,s:Shape,k:number,z:number,rows:[number,number][]) {
  const r=s.radius, estate=s.kind===3;
  const lip: [number,number,Finish][]=[
    [.082,0,estate?coat.cladding:coat.body],[.060,.006,estate?coat.plastic:coat.lip],
    [.042,.010,estate?coat.plastic:coat.recess],[.035,.004,coat.tread],
    [.035,-.044,coat.tread],[.035,-.293,coat.void],
  ];
  const count=24;
  // Below axle height each side of the opening is vertical. Follow every
  // change in the sill return there, including the reverse curve under the door.
  const leg=(sign:number)=>{
    const h=belt(s,z+sign*(r+lip[0][0]));
    return shoulder.map(([t])=>lerp(s.sill,h,t)).filter(y=>y<r-.00001);
  };
  const front=leg(-1),back=leg(1);
  let last:Point[]=[],previous:Point[]=[];
  for(let j=-front.length;j<=count+back.length;j++){
    const a=Math.PI*clamp(j/count),cs=-Math.cos(a),sn=Math.sin(a);
    const row:Point[]=[],normals:Point[]=[];
    const roll=[.025,.285,.049,-.725,-1,-1];
    for(let i=0;i<lip.length;i++) {
      const [dr,dx]=lip[i];
      const y=j<0?front[j+front.length]:j>count?back[count+back.length-j]:r+sn*(r+dr);
      const q=z+cs*(r+dr);
      row.push(flankAt(s,k,q,y,dx));
      const rise=(skinX(s,y-.012,q)-skinX(s,y+.012,q))/.024;
      const grade=(skinX(s,y,q-.02)-skinX(s,y,q+.02))/.04;
      normals.push(i>=4?unit(0,-sn,-cs):unit(k,rise+roll[i]*sn,grade+roll[i]*cs));
    }
    if((j>=0&&j<=count)||row[0][1]===s.sill)rows.push([row[0][2],row[0][1]]);
    if(last.length) {
      for(let i=1;i<row.length;i++) {
        const out:Point=i<4?side(k):[0,-sn,-cs];
        m.patch(last[i-1],row[i-1],row[i],last[i],lip[i-1][2],out,undefined,
          [previous[i-1],normals[i-1],normals[i],previous[i]]);
      }
      const mid:Point=[k*(s.w-.315),r,z];
      m.patch(last[5],row[5],mid,mid,coat.void,side(k));
    }
    last=row; previous=normals;
  }
  // The splash flap is clamped to the trailing edge, outside the swept tyre.
  if(s.kind===3||s.kind===4) {
    const a=z+r+.044;
    m.box(k*(s.w-.121),s.sill+.069,a,.201,.241,.018,coat.tread);
    m.box(k*(s.w-.121),s.sill-.034,a+.011,.184,.014,.008,coat.plastic);
  }
}

function skinnedSide(m:Panels,s:Shape,k:number) {
  const rows:[number,number][]=[];
  for(const z of s.axles)if(z<s.rear)opening(m,s,k,z,rows);
  const front=joinZ(s,-1),back=joinZ(s,1);
  for(const z of [front,front+.084,back-.084,back,-.78,-.48,-.19,.174,.48,.78,s.screen,s.hatch]){
    if(z>=front&&z<=back&&s.axles.every(a=>Math.abs(z-a)>s.radius+.082))
      rows.push([z,s.sill]);
  }
  // Keep entering and leaving jambs in winding order at equal Z.
  rows.sort((a,b)=>a[0]-b[0]);
  let prev:Section|undefined;
  for(const [z,floor] of rows) {
    const row=section(s,k,z,floor);
    if(prev&&prev.points[0][2]!==z){
      join(m,s,prev,row,side(k),true);
      const a=prev.points[0],b=row.points[0];
      if(a[1]===s.sill&&b[1]===s.sill)
        m.patch(a,b,[0,s.sill,b[2]],[0,s.sill,a[2]],coat.tread,down);
    }
    prev=row;
  }
  return rows.filter(([z],j)=>!j||z!==rows[j-1][0]).map(([z])=>z);
}

function ends(m:Panels,s:Shape,k:number,e:number) {
  const arc=cheek(s);
  const cut=foldQ(s);
  const stations=[0,.26*arc,.53*arc,.75*arc,.865*arc,cut,cut+.007];
  for(let i=1;i<=7;i++)stations.push(lerp(arc,span(s),i/7));
  const rim:Point[]=[];
  let prev:Section|undefined;
  for(const q of stations) {
    const {z,nx,nz}=edge(s,e,q);
    const row=section(s,k,z,s.sill,e,q);
    if(prev){
      join(m,s,prev,row,unit(k*nx,0,nz),false);
      const a=prev.points[0],b=row.points[0];
      const mid:Point=[0,s.sill,joinZ(s,e)];
      m.patch(a,b,mid,mid,coat.tread,down);
    }
    rim.push(row.points[row.points.length-1]);
    prev=row;
  }
  return rim;
}

// The two short ends have non-planar rolled edges. Ease their samples into the
// cross-car stations of the bonnet and boot, away from the end of the lamp.
function roofOfBody(m:Panels,s:Shape,k:number,stations:number[],a:Point[],b:Point[]) {
  const ts=[0,.235,.47,.626,.703,.754,.762,.787,.831,.884,.933,.965,.986,1];
  const across=(z:number):Point[]=>ts.map(t=>{
    const x=k*t*topX(s);
    return [x,deckY(s,x,z),z];
  });
  let prev:Point[]=a;
  const row=(next:Point[])=>{
    const n=(p:Point)=>deckNormal(s,p[0],p[2]);
    for(let j=1;j<next.length;j++){
      const l=prev[j-1],r=prev[j],u=next[j],v=next[j-1];
      const cut=j===6&&s.kind!==5&&(r[2]<=s.screen||((s.kind===1||s.kind===2)&&r[2]>=s.hatch));
      m.patch(l,r,u,v,cut?coat.seal:coat.body,up,undefined,[n(l),n(r),n(u),n(v)]);
    }
    prev=next;
  };
  const under=(z:number)=>z>s.screen+.10&&z<s.hatch-.10;
  let hidden=false;
  for(const z of stations){
    if(under(z)&&hidden)continue;
    row(across(z));
    hidden=under(z);
  }
  row(b);
}

export function coachwork(m:Panels,s:Shape) {
  for(const k of sides){
    const stations=skinnedSide(m,s,k);
    const nose=ends(m,s,k,-1),tail=ends(m,s,k,1);
    roofOfBody(m,s,k,stations,nose,tail);
  }
  const length=s.rear-s.front;
  m.box(0,s.sill+.035,(s.front+s.rear)/2,2*(s.w-.275),.114,length-.29,coat.tread);
  if(s.kind===5)return;
  const x=s.kind===4?.59:-.555, y=s.sill-.014, z=s.rear-.026;
  m.tube([x,y+.032,z-.54],[x,y+.012,z-.164],.078,coat.gunmetal,12,coat.iron);
  m.tube([x,y+.015,z-.19],[x,y,z],.043,coat.satin,18,coat.iron);
  m.tube([x,y,z],[x,y,z+.004],.036,coat.tread,18,coat.void);
}
