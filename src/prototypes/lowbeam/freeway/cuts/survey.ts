import {Vector3} from 'three';
import {clamp,smooth} from '../../route.ts';
import {backStation,links,opposite} from '../layout/index.ts';
import {carriagewaySpacing} from '../layout/paired.ts';
import {roads} from '../layout/survey.ts';
import {seaLevel} from '../view.ts';

export const centre=carriagewaySpacing*.5;
export const island=50;

type District='quay'|'kiln'|'forest'|'freight'|'park'|'bay'|'marsh';
type Fill={kind:District;span:number;rise:number;native:string;title:string};
const sites:Record<number,Fill>={
  2:{kind:'quay',span:32,rise:3,native:'硝子浜',title:'Glass Mile'},
  4:{kind:'kiln',span:44,rise:17,native:'窯場',title:'Kiln Cut'},
  16:{kind:'forest',span:134,rise:91,native:'亜鉛岬',title:'Cape Zinc'},
  17:{kind:'forest',span:156,rise:104,native:'鯵差崎',title:'Tern Point'},
  23:{kind:'freight',span:56,rise:9,native:'貨物埠頭',title:'Freight Basin'},
  37:{kind:'park',span:39,rise:8,native:'塩市場',title:'Salt Market'},
  50:{kind:'bay',span:61,rise:1,native:'島海底',title:'Island Tunnel'},
  52:{kind:'marsh',span:91,rise:24,native:'塩沼',title:'Salt Marsh'}
};

export const cuts=links.flatMap(link=>{
  const id=link.id,limit=roads[id].tunnel;
  if(!limit)return [];
  const [start,end]=limit;
  const fill=sites[id];
  const reverse=opposite[id];
  const lift=(s:number)=>reverse.at(backStation(link,s)).y-link.at(s).y;
  return {...fill,id,link,reverse,start,end,lift};
});
export type Cut=typeof cuts[number];

// A vertical section in metres. Both directions take their measurement
// from the common central joint, including the return flyover's last lift.
export function position(c:Cut,s:number,x:number,y:number,target=new Vector3()){
  c.link.at(s,centre+x,0,target);
  target.y+=y;
  return target;
}
export function rim(c:Cut,s:number){
  const d=Math.min(s-c.start,c.end-s);
  const scale=c.kind==='bay'?1-smooth((d-24)/137):1;
  return 9.73+1.15*scale+Math.max(0,c.lift(s));
}

// Carve the hills around a two-track rectangular reservation. A cutting
// narrows at the portal and climbs into the hillside behind the headwall.
export const approachLength=(c:Cut)=>c.kind==='bay'?54:c.kind==='forest'?148:c.kind==='marsh'?85:c.id===2?29:46;
export function grade(c:Cut,s:number,x:number,lip=rim(c,s),level=c.link.at(s).y){
  const d=Math.min(s-c.start,c.end-s),a=Math.abs(x);
  if(c.kind==='bay'){
    // The immersed tube closes under the service deck, then crosses the
    // open channel. The deck ends only after the crown is below the tide.
    const run=bulkhead(c,s<(c.start+c.end)*.5?1:-1);
    const outer=islandWidth(d,run);
    const pavement=serviceDeck(d,run)-level;
    const box=a<=shellEdge&&d>=0;
    const ground=d>=-54&&d<=run&&a<=outer&&(d>=0||a>=shellEdge);
    return {height:Math.max(box?lip:-Infinity,ground?pavement+(box?.14:0):seaLevel-level-15),outer,rock:0};
  }
  const phase=s*.019+c.id*3.4;
  const raised=c.kind==='forest';
  const run=approachLength(c);
  const wing=1-smooth(-d/run);
  const flatten=smooth(d/(raised?80:49));
  const rise=.76+.13*Math.sin(phase+x*.031)+.092*Math.sin(.69*phase-x*.044)+.061*Math.cos(.083*s+x*.049);
  const left=x<0?-1:1;
  const width=c.span*(.81+.13*Math.sin(phase*.55+left)+.083*Math.cos(phase*1.75*left));
  const shoulder=raised?17+17*flatten:17;
  const outer=shoulder+Math.max(9,width-15);
  const toe=smooth((a-shoulder)/(outer-shoulder));
  const face=raised?1.4:.19;
  const weather=Math.sin(.238*s+.26*x)+.53*Math.cos(.39*s-.15*x);
  let top=lip+flatten*(c.rise*rise+.25*weather);
  if(a>12.5){
    const cut=smooth((a-12.5)/17);
    top+=cut*face*(5.5*rise+weather);
    top*=(1-.16*toe);
  }
  // The edge of the bank goes under the adjacent quay or mudflat.
  const floor=Math.min(seaLevel-4-level,-3.4);
  const wall=floor+(top-floor)*wing;
  const y=wall+(floor-wall)*toe;
  return {height:y,outer,rock:clamp(1.8*toe+.72*(1-wing))};
}

// Plan dimensions of the two offshore structures, measured into the
// tunnel from each entrance. Both banks terminate at a sealed end wall.
export const shellEdge=12.47;
export const deckLevel=seaLevel+6.35;
const lengths=new WeakMap<Cut,[number,number]>();
export function bulkhead(c:Cut,dir:number){
  let both=lengths.get(c);
  if(!both){
    const length=(mouth:number,side:number)=>{
      let d=0;
      const tmp=new Vector3();
      while(d<(c.end-c.start)*.5&&c.link.at(mouth+d*side,0,0,tmp).y>seaLevel-11.45)d+=4;
      return d;
    };
    both=[length(c.start,1),length(c.end,-1)];
    lengths.set(c,both);
  }
  return both[dir>0?0:1];
}
export function serviceDeck(d:number,run:number){
  return deckLevel-2.7*smooth((d-158)/(run-170));
}
export function islandWidth(d:number,run:number){
  if(d< -45)return 15.2+.37*(d+54);
  if(d<3)return 18.53+(d+45)*.356;
  if(d<29)return 35.618+(d-3)*.38;
  if(d<94)return 45.498;
  if(d<160)return 45.498-(d-94)*.276;
  if(d<run-14)return 27.282-(d-160)*6.282/(run-174);
  return 21-(d-run+14)*.36;
}

// Only remove water where the plane actually intersects the two dry
// approaches. The crossing itself stays continuous from a ship or bridge.
export function tideCrossings(){
  const c=cuts.find(c=>c.id===island)!;
  const spans:[Vector3,Vector3][]=[];
  // Rounded caps land inside the caissons. Break the outside curve
  // every 55 m so the chord cuts less than half a metre off the centreline.
  for(const dir of [1,-1]){
    let s=dir===1?c.start:c.end;
    const mid=(c.start+c.end)/2;
    while(dir*(mid-s)>0&&c.link.at(s).y>seaLevel+1.8)s+=dir;
    let from=s;
    while(dir*(mid-s)>0&&c.link.at(s).y>seaLevel-9.2){
      s+=dir;
      if(Math.abs(s-from)>=55){
        spans.push([position(c,from,0,0),position(c,s,0,0)]);
        from=s;
      }
    }
    if(s!==from)spans.push([position(c,from,0,0),position(c,s,0,0)]);
  }
  return spans;
}
