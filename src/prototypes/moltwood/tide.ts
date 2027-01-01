import { CELL, COLS, HEIGHT, HOME, ROWS, WIDTH, cell, clamp, random, sq, wet } from './world.ts';
import type { Sawfish } from './sawfish.ts';
import type { Habitat, Land, Point } from './world.ts';

export const coastNames=['Saffron strand','Whistle sound','Redroot keys','Glasswort marsh'] as const;
export const TIDE_PERIOD=34;
export const SHELL_RADIUS=24;
export const TIDE_HEIGHT=27;
export type Flow='low'|'rising'|'high'|'ebb';
export interface Clam extends Point {
  region:Habitat;
  opened:boolean;
  glow:number;
  submerged:boolean;
}
export interface Tide {
  low:Int8Array;
  high:Int8Array;
  rows:Uint16Array;
  offset:Int16Array;
  stage:Flow;
  next:number;
  direction:number;
  edge:number;
  clams:Clam[];
  pearls:number;
  charge:number;
  saw:Sawfish|null;
  visited:boolean;
  turns:number;
}
export type Opening='feet'|'thimble'|'bill';

/** Look for a bare shelf where the shell can be approached on foot at
 * low water. Prefer the matching region and a short trip from a roost. */
function beds(land:Land):Clam[] {
  const sites:Clam[]=[];
  const rng=random(land.seed^0x4c414d);
  for(const roost of land.sites) {
    let best=-Infinity,spot:Point|undefined;
    for(let y=80;y<HEIGHT-80;y+=12)for(let x=80;x<WIDTH-80;x+=12){
      const i=cell(x,y),depth=land.terrain[i];
      if(depth<7||depth>TIDE_HEIGHT-7)continue;
      const p={x,y};
      if(sq(p,HOME)<155**2 || sites.some(s=>sq(p,s)<228**2) ||
        land.sites.some(s=>sq(p,s)<104**2))continue;
      const local=land.zones[i]===roost.region;
      const reach=Math.sqrt(sq(p,roost));
      const base=(local?240:0)+rng()*67-Math.abs(reach-169)*.64-Math.abs(depth-12);
      if(base<=best)continue;
      let score=base;
      for(const prop of land.props) {
        if(prop.y>y+77)break;
        if(prop.y<y-53||Math.abs(prop.x-x)>55)continue;
        const tall=prop.type==='tree'||prop.type==='fungus';
        const d=(x-prop.x)**2+(y-prop.y+(tall?22:0))**2;
        if(d<(tall?49:26)**2)score-=tall?110:37;
      }
      if(score>best) {best=score;spot=p;}
    }
    if(spot)sites.push({...spot,region:roost.region,opened:false,glow:0,submerged:false});
  }
  return sites;
}

export function newTide(land:Land):Tide {
  const low=land.terrain.slice(),high=low.map(n=>Math.max(-126,n-TIDE_HEIGHT));
  const rows=new Uint16Array(ROWS),offset=new Int16Array(ROWS);
  for(let y=0;y<ROWS;y++) {
    offset[y]=Math.round(44*Math.sin(y*.054+land.seed%11)+16*Math.sin(y*.167)-9*Math.cos(y*.415));
  }
  return {low,high,rows,offset,stage:'low',next:6,direction:0,edge:-85,clams:beds(land),pearls:0,charge:0,saw:null,visited:false,turns:0};
}

/** Each row has one moving boundary shared by the floor, the map and
 * swimming physics. Only the few cells that changed this tick are copied. */
export function advanceTide(t:Tide,land:Land,time:number,dt:number) {
  const a=time%TIDE_PERIOD, old=t.stage;
  const stage:Flow=a<6||a>=32?'low':a<16?'rising':a<22?'high':'ebb';
  t.direction=stage==='rising'?1:stage==='ebb'?-1:0;
  t.stage=stage;
  t.next=a<6?6-a:a<16?16-a:a<22?22-a:a<32?32-a:40-a;
  for(const q of t.clams)q.glow=Math.max(0,q.glow-dt);
  if(stage==='high'&&old!==stage)t.charge=t.pearls;
  if(stage===old&&!t.direction)return false;
  const portion=stage==='low'?0:stage==='high'?1:stage==='rising'?(a-6)*.1:(32-a)*.1;
  t.edge=Math.round(-85+(WIDTH+170)*portion);
  for(let y=0;y<ROWS;y++){
    const end=clamp(Math.round((t.edge+t.offset[y])/CELL),0,COLS),start=t.rows[y];
    if(start===end)continue;
    const row=y*COLS,water=end>start?t.high:t.low;
    for(let i=row+Math.min(start,end),last=row+Math.max(start,end);i<last;i++)land.terrain[i]=water[i];
    t.rows[y]=end;
  }
  for(const q of t.clams)q.submerged=wet(land,q.x,q.y);
  if(stage!==old&&t.direction)t.visited=false;
  return stage!==old;
}

export function takePearl(t:Tide,p:Point,how:Opening) {
  for(const clam of t.clams) {
    if(clam.opened||sq(clam,p)>SHELL_RADIUS**2)continue;
    if(how==='feet'&&clam.submerged || how==='bill'&&!clam.submerged)continue;
    clam.opened=true;
    clam.glow=1;
    t.pearls++;
    t.charge++;
    return clam;
  }
  return null;
}

export function nextBed(t:Tide,p:Point) {
  let nearest:Clam|null=null,best=Infinity;
  for(const clam of t.clams) {
    if(clam.opened)continue;
    const distance=sq(p,clam)+(clam.submerged?110**2:0);
    if(distance<best){best=distance;nearest=clam;}
  }
  return nearest;
}
