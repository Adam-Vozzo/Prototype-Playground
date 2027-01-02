import { spur } from '../spur.ts';
import { shared } from '../layout/returns.ts';
import * as T from 'three';
import { allLinks, links, type Link } from '../layout/index.ts';
import { fuelSite, vergeWidth, placeSite } from '../service-sites.ts';
import { smooth } from '../../route.ts';

// Offsets from the carriageway edge to the centre of the working glass.
// Also used when installing the fixture on the pole or the tunnel runner.
export const overhang = .91, lampHeight = 8.04;
export const tubeOverhang = 1.22, tubeHeight = 5.51, tubePitch = 12.5;
export const divider = 60;
// Roof strips are surveyed in the same local metres as the floor.
export const roofLights={inner:-8.55,outer:-12.55,height:4.56,reach:17.5,pitch:5} as const;
export const sides = [-1, 1] as const;

export type Emitter = { position:T.Vector3; color:T.Color; power:number };
export type Lamp = Emitter & { side:number; s:number; indoor:boolean; reverse:boolean; deck:number; canopy?:boolean };
export type Run = { start:number; end:number; indoor:boolean };
type Plan = { runs:Run[]; lamps:Lamp[]; canopy:Lamp[]; stations:number[]; entry:number; exit:number };
const plans = new WeakMap<Link,Plan>();

// The common deck ends at a painted line. A single lane's *inside* edge
// remains open until the crash cushion. A left hand ramp has a right edge.
function inside(link:Link, start:boolean) {
  const common = allLinks[(start ? link.prev : link.next)[0]];
  const pair = start ? common?.next : common?.prev;
  return pair?.length === 2 ? pair[0] === link.id ? 1 : -1 : 0;
}

// Sample the cover predicate, then solve the portal coordinates once. Never
// quantise the portal, lamp pitch or shading to the middle of a render tile.
function sections(link:Link) {
  const runs:Run[] = [];
  let start = 0, indoor = link.tunnel(0);
  for (let a=0; a<link.length; a+=12) {
    let b = Math.min(link.length, a+12);
    if (link.tunnel(b) === indoor) continue;
    let lo = a;
    for (let i=0; i<24; i++) {
      const m = (lo+b)*.5;
      if (link.tunnel(m) === indoor) lo=m;
      else b=m;
    }
    runs.push({start,end:b,indoor});
    start=b; indoor=!indoor;
  }
  if (start<link.length) runs.push({start,end:link.length,indoor});
  return runs;
}

export function industrial(link:Link) {
  return /Foundry|Terminal|Docks|Freight/.test(link.district);
}

function temperature(link:Link, indoor:boolean, s:number, i:number) {
  const d=link.district;
  if (indoor) {
    if (industrial(link)) return i%9===2 ? 0xffd8ab : 0xffb665;
    if (d==='Cape Zinc') return i%11===6 ? 0xffdfad : 0xdcffe8;
    return i%8===4 ? 0xe5fff6 : 0xbfe9ff;
  }
  if (link.bridge(s)) return 0xc6e8ff;
  if (d==='Glass Mile') return i%7===5 ? 0xffd696 : 0xe4fcff;
  if (industrial(link)) return i%6===3 ? 0xffca80 : 0xff9d44;
  if (d==='High Channel'||d==='Lantern Strait') return 0xb8e6ff;
  if (link.code.startsWith('S')) return 0xffda9c;
  if (link.code==='N4') return 0xdafff3;
  return i%8===6 ? 0xdff2ff : 0xffc37a;
}

export function plan(link:Link):Plan {
  const previous = plans.get(link);
  if (previous) return previous;
  const reverse=link.id>=links.length;
  const runs=sections(link), lamps:Lamp[]=[], stations:number[]=[];
  const entry=inside(link,true), exit=inside(link,false);
  const site=fuelSite(link.id),stop=placeSite(link.id),canopy:Lamp[]=[];
  // These housings are part of the forecourt model. Only their emitters
  // belong here. Keep lampStations reserved for mast and tube locations.
  if (site) {
    const ivory=new T.Color(0xfff1d2), mint=new T.Color(0xb3ffe5);
    for (let offset=-12;offset<=12;offset+=4) {
      const s=site.s+offset,deck=link.at(s).y;
      canopy.push({s,reverse,side:-1,indoor:false,canopy:true,deck,position:link.at(s,-9.1,4.48),color:ivory,power:26});
      canopy.push({s,reverse,side:-1,indoor:false,canopy:true,deck,position:link.at(s,-11.75,4.48),color:mint,power:18});
    }
  }
  if(stop?.kind==='rest'){
    for(const side of [-1,1])for(const [ds,x,h,tint,power] of [
      [7.1,-38,3.61,0xffcb87,38],[14.4,-28.82,6.55,0xffdbab,82],
      [29.7,-28.82,6.55,0xa0e2ff,89],[22.4,-32.73,3.17,0xffd68f,40],
      [7.1,-12.65,7.26,0xc3e6ff,68],[33.61,-12.65,7.26,0xffcb73,90],
    ]){
      const s=stop.s+ds*side,deck=link.at(s).y;
      canopy.push({s,reverse,side:-1,indoor:false,canopy:true,deck,position:link.at(s,x,h),color:new T.Color(tint),power});
    }
  }
  if (stop && (stop.kind==='garage'||stop.kind==='meet')) {
    const garage=stop.kind==='garage';
    const inner=new T.Color(garage?0xfff0d6:0xc8e8ff);
    const outer=new T.Color(garage?0xd3f7ff:0xffb67d);
    const {height,reach,pitch}=roofLights;
    for (let d=-reach;d<=reach;d+=pitch) {
      const s=stop.s+d,deck=link.at(s).y;
      const key={s,deck,reverse,side:-1,indoor:false,canopy:true};
      canopy.push({...key,position:link.at(s,roofLights.inner,height),color:inner,power:garage?24:22});
      canopy.push({...key,position:link.at(s,roofLights.outer,height),color:outer,power:garage?19:24});
    }
  }
  for (const {start,end,indoor} of runs) {
    const pitch=indoor ? tubePitch : industrial(link) ? 28 : link.code.startsWith('S') ? 34 : 30;
    const n=Math.max(1,Math.round((end-start)/pitch));
    for (let i=0;i<n;i++) {
      const s=start+(i+.5)*(end-start)/n;
      stations.push(s);
      // The two ramps share one outer pair until the median can carry poles.
      let post=(i+link.id)%2===0 ? -1 : 1;
      if (entry && s<divider+1) post=-entry;
      if (exit && link.length-s<divider+1) post=-exit;
      if ((site && Math.abs(s-site.s)<=52) || (stop && Math.abs(s-stop.s)<=(link.id===spur.from?72:54))) post=1;
      if (shared(link.id,s,-2)) post=-1;
      const color=new T.Color(temperature(link,indoor,s,i));
      for (const side of sides) {
        if (!indoor && post!==side) continue;
        const edge=link.half(s)+(side<0?vergeWidth(link.id,s):0);
        const x=side*(edge-(indoor?tubeOverhang:overhang));
        const position=link.at(s,x,indoor?tubeHeight:lampHeight);
        const age=(i+17*link.id+(side>0?7:0))%19;
        const power=(indoor ? 56 : 123)*(age===4 ? .64 : age===9 ? .85 : 1);
        lamps.push({s,side,reverse,indoor,color,power,position,deck:link.at(s).y});
      }
    }
  }
  const made={runs,lamps,canopy,stations,entry,exit};
  plans.set(link,made);
  return made;
}

/** Local metres in increasing order, one station per pair in a covered section. */
export function lampStations(link:Link):readonly number[] { return plan(link).stations; }

// Query in the world, including across links. An underpass must neither
// light the upper deck nor supply borrowed point lights to the car above it.
const cell = (x:number,z:number) => Math.floor(x/48)+Math.floor(z/48)*4096;
const none:Lamp[]=[];
export function lightField() {
  const buckets=new Map<number,{near:Lamp[];far:Lamp[]}>();
  function register(lamp:Lamp) {
    const {x,z}=lamp.position;
    for (let i=-2;i<=2;i++) for (let j=-2;j<=2;j++) {
      const key=cell(x+48*i,z+48*j);
      let lists=buckets.get(key);
      if (!lists) { lists={near:[],far:[]};buckets.set(key,lists); }
      lists.far.push(lamp);
      if (Math.abs(i)<2 && Math.abs(j)<2) lists.near.push(lamp);
    }
  }
  for (const link of allLinks) {
    const {lamps,canopy}=plan(link);
    for (const lamp of lamps) register(lamp);
    for (const lamp of canopy) register(lamp);
  }
  const local=(p:T.Vector3)=>buckets.get(cell(p.x,p.z))?.near??none;
  const reach=(p:T.Vector3)=>buckets.get(cell(p.x,p.z))?.far??none;
  function sample(at:T.Vector3, p:T.Vector3, out:T.Color, link?:Link, enclosed=false) {
    out.setRGB(0,0,0);
    const reverse=link!==undefined && link.id>=links.length;
    for (const lamp of local(p)) {
      // The median casts a short shadow. An adjacent bore has no
      // line of sight to these tiles even where the decks run level.
      const beyond=link!==undefined && lamp.reverse!==reverse;
      if (beyond && (lamp.indoor || enclosed || lamp.canopy)) continue;
      const dx=lamp.position.x-p.x, dy=lamp.position.y-p.y, dz=lamp.position.z-p.z;
      const r=dx*dx+dz*dz;
      if (r>35*35||dy<-.75||Math.abs(lamp.deck-at.y)>3.6) continue;
      // Broaden a long fluorescent fitting near the ceiling. The fixed
      // offset keeps the sides of its casing out of the point singularity.
      const d2=r+dy*dy;
      const footprint=lamp.canopy?smooth((132-r)/91):smooth((1225-r)/600);
      // The broad canopy diffusers overlap every four metres.
      const w=lamp.power*(lamp.canopy ? .374 : lamp.indoor ? .42 : .49)*Math.max(1.6,dy)
        /(Math.sqrt(d2+5)*(d2+(lamp.indoor?11:7)))*footprint*(beyond?.26:1);
      out.r+=lamp.color.r*w;out.g+=lamp.color.g*w;out.b+=lamp.color.b*w;
    }
    return out;
  }
  return {sample,local,reach};
}
export type Field=ReturnType<typeof lightField>;
