import { coat, Panels, down, side, end, sides, up, unit, mix, type Finish, type Point, type Rect } from './mesh';
import type { Shape } from './dimensions';
import { crestTile } from './atlas';
import { coachwork } from './coachwork';
import { doorSkins } from './door-skins';

// The pressed waist, sill return and the wheel openings share a real boundary.
// All overlays sample this same section to stay attached through the crease.
export const noseZ=(s: Shape)=>s.front+.104;
export const tailZ=(s: Shape)=>s.rear-.096;
const clamp=(t:number)=>Math.max(0,Math.min(t,1));
const taper=(s:Shape,z:number)=>.082*clamp(1-(z-noseZ(s))/.27)**2+.064*clamp(1-(tailZ(s)-z)/.23)**2;

function shoulder(s:Shape,z:number) {
  return s.waist-(s.waist-s.nose)*clamp((s.screen-z)/(s.screen-noseZ(s)))
    -(s.waist-s.deck)*clamp((z-s.hatch)/(tailZ(s)-s.hatch));
}

export function width(s:Shape,y:number,z:number) {
  const h=shoulder(s,z);
  return s.w-taper(s,z)-.018-.045*clamp(1-(y-s.sill)/.133)
    +.015*clamp((y-s.sill-.13)/.22)-.008*clamp((y-.58)/.15)
    -.009*clamp((y-h+.177)/.049)-.018*clamp((y-h+.069)/.054);
}

type Profile = { points:Point[], normals:Point[] };
function crossSection(s:Shape, sign:number, z:number, floor:number): Profile {
  const h=shoulder(s,z);
  const w=s.w-taper(s,z);
  const axial=.46*clamp(1-(tailZ(s)-z)/.23)-.55*clamp(1-(z-noseZ(s))/.27);
  const points:Point[]=[], normals:Point[]=[];
  for(const [level,n] of [[s.sill,-.49],[s.sill+.126,-.17],[s.sill+.248,-.05],[h-.19,.018],
    [h-.164,.24],[h-.13,.09],[h-.069,.12],[h-.015,.62]]) {
    const y=Math.max(floor,level);
    points.push([sign*width(s,y,z),y,z]);
    normals.push(unit(sign,level<floor?.05:n,axial));
  }
  const grade=z<s.screen?-.11:z>s.hatch?.077:0;
  points.push([sign*(w-.095),h+.012,z],[sign*(w-.244),h+.033,z],[0,h+.047,z]);
  normals.push(unit(sign*.29,1,grade),unit(sign*.10,1,grade),unit(0,1,grade));
  return {points,normals};
}

function arches(m:Panels,s:Shape,sign:number) {
  const {radius:r,sill}=s;
  const rows:[number,number][]=[];
  for(const dz of [0,.087,.225]) rows.push([noseZ(s)+dz,sill],[tailZ(s)-dz,sill]);
  rows.push([s.screen,sill],[s.hatch,sill]);
  const opening = r+.041;
  const flange = opening+.041;
  for(const z of s.axles) {
    if (z>s.rear) continue;
    const boundary:Point[]=[];
    const inner:Point[]=[];
    for(let i=-1;i<=13;i++) {
      const theta=Math.PI*Math.max(0,Math.min(i,12))/12;
      const y = i<0||i>12 ? sill : r+Math.sin(theta)*flange;
      const q = z-Math.cos(theta)*flange;
      const fy = i<0||i>12 ? sill : r+Math.sin(theta)*opening;
      const fz = z-Math.cos(theta)*opening;
      rows.push([q,y]);
      boundary.push([sign*width(s,y,q),y,q]);
      inner.push([sign*(s.w-.001),fy,fz]);
    }
    for(let j=1;j<inner.length;j++) {
      const p=inner[j-1], q=inner[j], a=boundary[j-1], b=boundary[j];
      const u:Point=[sign*(s.w-.285),p[1],p[2]], v:Point=[u[0],q[1],q[2]];
      const center:Point=[u[0],r,z];
      m.patch(a,b,q,p,s.kind===3?coat.cladding:coat.lip,side(sign));
      m.patch(p,q,v,u,coat.tread,[0,r-p[1],z-p[2]]);
      m.patch(u,v,center,center,coat.void,side(sign));
    }
  }
  // The cowl and deck sometimes lie over a wheel. Keep the unbroken arch stations.
  const sorted=rows.filter(([z,y])=>y>sill || s.axles.every(a=>Math.abs(z-a)>=flange-1e-6))
    .sort(([a],[b])=>a-b);
  let prev: Profile|undefined;
  for(const [z,y] of sorted) {
    const {points:p,normals:n}=crossSection(s,sign,z,y);
    if(prev) {
      const {points:a,normals:b}=prev;
      for(let j=1;j<p.length;j++) {
        const finish = s.kind===3 && j<3 ? coat.cladding : j===1?coat.recess:
          s.kind===2 && j<9 ? coat.check : coat.body;
        m.patch(a[j-1],p[j-1],p[j],a[j],finish,j>=8?up:side(sign),undefined,
          [b[j-1],n[j-1],n[j],b[j]]);
      }
      const p0=p[0], a0=a[0];
      if(a0[1]===sill&&p0[1]===sill) m.patch(a0,p0,[0,sill,z],[0,sill,a0[2]],coat.tread,down);
      // Bonnet and boot cut lines follow the same transverse curve as the
      // stamped deck. End each at the base of the corresponding glass.
      const bonnet=s.kind!==5 && a0[2]<s.screen;
      const boot=(s.kind===1||s.kind===2) && z>s.hatch;
      if((bonnet||boot)&&z-a0[2]>.0001) {
        const cut=(row:Point[],t:number):Point=>{
          const pt=mix(row[8],row[9],t);
          pt[1]+=.0027;
          return pt;
        };
        const low=bonnet?.752:.662;
        const hi=low+.042;
        const u=cut(a,low),v=cut(p,low),q=cut(p,hi),r=cut(a,hi);
        m.patch(u,v,q,r,coat.seal,up);
        if(z===tailZ(s)) {
          const dx=sign*.006;
          const y=s.kind===2?.813:.804;
          m.patch(v,q,[q[0],y,z+.002],[q[0]+dx,y,z+.002],coat.seal,end(1));
        }
      }
    }
    prev={points:p,normals:n};
    if(z===noseZ(s)||z===tailZ(s)){
      const direction=end(z===noseZ(s)?-1:1);
      const mid:Point=[0,s.sill,z];
      for(let j=1;j<p.length;j++) m.patch(p[j-1],p[j],mid,mid,coat.body,direction);
    }
  }
}

// Fit trim, seams and stripes to the side of a door. Horizontal curvature is sampled
// where the lower corners roll under, so the seam disappears into the sill.
export function flank(m:Panels,s:Shape,sign:number, z0:number,z1:number,y0:number,y1:number,
                      f:Finish,lift=.005,rect?:Rect) {
  const pt=(y:number,z:number):Point=>[sign*(width(s,y,z)+lift),y,z];
  const a=sign===1?z1:z0, b=sign===1?z0:z1;
  m.patch(pt(y1,a),pt(y1,b),pt(y0,b),pt(y0,a),f,side(sign),rect);
}

function seam(m:Panels,s:Shape,sign:number,z:number,bottom:number,drift:number) {
  let y=bottom, start=z+drift;
  for(const next of [s.sill+.126,s.sill+.248,.6,s.waist-.19,s.waist-.164,s.waist-.13,s.waist-.069,s.waist-.015]) {
    if(next<=y) continue;
    const finish=z+drift*clamp((.72-next)/(.72-bottom));
    const a=sign*(width(s,y,start)+.007), b=sign*(width(s,next,finish)+.007);
    m.patch([a,y,start],[a,y,start+.009],[b,next,finish+.009],[b,next,finish],coat.seal,side(sign));
    y=next; start=finish;
  }
}

function doors(m:Panels,s:Shape,sign:number) {
  const van=s.kind===4, truck=s.kind===5;
  const [front,rear]=s.axles;
  const cut=s.radius+.086;
  const z0=front+cut+.014, z1=truck?tailZ(s)-.16:rear-cut-.03;
  const belt=s.waist-.137;
  const pillar=[.476,.104,.108,.106,-.60,-2.11][s.kind];
  if (truck) {
    seam(m,s,sign,-3.408,.67,.01);
    seam(m,s,sign,pillar,.48,0);
  } else {
    seam(m,s,sign,van?-1.978:-.887,van?.83:s.sill+.052,van?.01:.025);
    seam(m,s,sign,pillar,s.sill+.045,van?.006:.035);
    if(s.kind!==0) seam(m,s,sign,van?.982:1.113,s.sill+.049,van?-.015:-.292);
    const y=s.sill+.052;
    flank(m,s,sign,z0,s.kind===0 ? pillar+.03:z1,y,y+.011,coat.seal);
    const cy=s.sill+.271;
    for(const [a,b] of [[noseZ(s)+.20,front-cut],[z0,z1],[rear+cut,tailZ(s)-.185]]) {
      if(b<=a) continue;
      flank(m,s,sign,a,b,cy-.038,cy+.022,s.kind===3?coat.plastic:coat.recess,.012);
      flank(m,s,sign,a,b,cy+.022,cy+.033,s.kind===2?coat.bright:coat.lip,.012);
    }
    if(s.kind===2) flank(m,s,sign,-.507,-.312,.508,.706,coat.vinyl,.008,crestTile);
    if(van) {
      flank(m,s,sign,-.56,2.10,.914,1.023,coat.gold,.010);
      flank(m,s,sign,-.56,2.10,.876,.911,coat.blue,.011);
      flank(m,s,sign,1.01,2.075,.95,.988,coat.seal,.014);
    }
    if(sign===-1 && !van && s.kind!==2) {
      const fy=s.waist-.160;
      flank(m,s,sign,1.586,1.745,fy-.072,fy+.048,coat.seal,.012);
      flank(m,s,sign,1.596,1.735,fy-.062,fy+.038,coat.body,.016);
    }
  }
  const pulls = truck ? [-2.222] : s.kind===0?[pillar-.15]:van?[-.77,-.45]:[pillar-.145,.977];
  for(const z of pulls) {
    const y = truck ? 1.245 : van ? 1.037 : belt+.045;
    const x = width(s,y,z);
    m.box(sign*(x+.007),y,z,.024,truck?.162:.052,truck?.062:.162,coat.seal);
    m.box(sign*(x+.022),y+.008,z,.024,truck?.105:.021,truck?.035:.132,s.kind===2?coat.bright:coat.lip);
  }
}

export function body(m:Panels,s:Shape) {
  if(m.near) {
    coachwork(m,s);
    doorSkins(m,s);
    return;
  }
  for(const sign of sides) {
    arches(m,s,sign);
    doors(m,s,sign);
  }
  // Recessed, continuous floor pan between the wells.
  const a=noseZ(s), b=tailZ(s);
  m.box(0,s.sill+.063,(a+b)/2,2*(s.w-.272),.155,b-a-.048,coat.tread);
  if (s.kind<5) {
    const x=s.kind===4?.59:-.564;
    m.tube([x,s.sill+.002,b-.34],[x,s.sill-.014,b+.058],.048,coat.iron,10,coat.void);
    m.tube([x,s.sill-.014,b+.059],[x,s.sill-.014,b+.066],.04,coat.tread,10,coat.void);
  }
}
