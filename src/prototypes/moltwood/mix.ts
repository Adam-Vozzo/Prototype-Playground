import type { Cue } from './game.ts';
import { clamp, sq } from './world.ts';
import type { Point } from './world.ts';

export function layer(cue:Cue) {
  switch(cue) {
    case 'warning': case 'ready': case 'boss': case 'whisper': case 'flare': return 'signals';
    case 'rescue': case 'fountain': case 'smack': case 'hurt': case 'counter': case 'shield': case 'brace': case 'bonk': case 'clack': case 'fizz': case 'catch': case 'tear': return 'contacts';
    default: return 'details';
  }
}
const load:Partial<Record<Cue,number>>={
  burst:1.18,decoy:.82,dash:.95,spit:.67,swish:.62,smack:.58,counter:.9,roll:.65,
  rescue:.46,answer:.42,sawcut:.64,fountain:.83,flood:.33,ebb:.29,pearl:.53,salvo:.48,spray:.5,clack:.6,fizz:.75,ignite:1.1,dig:.72,spring:.62,catch:.48,tear:.65,sting:.32,poof:.68,shield:.4,heal:.3,bite:.18,snap:.65,swim:.1,
};

export function interval(cue:Cue) {
  if(cue==='step'||cue==='swim')return .12;
  if(cue==='smack')return .084;
  if(cue==='warning'||cue==='ready')return .152;
  return cue==='burst'?.13:.05;
}
export function clusterGain(cue:Cue,elapsed:number,value:number) {
  if(cue==='smack')return clamp(elapsed/.32,.64,1);
  if(cue==='spit')return clamp(elapsed/.34,.42,1);
  if(cue==='burst')return (value<32?.72:1)*clamp(elapsed/.47,.63,1);
  return 1;
}

/** Leave space for the warning and the point of contact. Repeated bursts,
 * projectiles, decoys and landings share one short memory of how busy the
 * scene is. No master gain changes or pauses in the underlying score. */
export class BattleBalance {
  private pressure=0;
  private time=0;
  private hold=-1;
  private last=1;
  private advance(now:number) {
    this.pressure*=Math.exp(-Math.max(0,now-this.time)/.47);
    this.time=now;
  }
  hear(cue:Cue,now:number,volume:number) {
    this.advance(now);
    this.pressure+=volume*(load[cue]??0);
    if(layer(cue)==='signals')this.hold=Math.max(this.hold,now+(cue==='boss'?.31:.146));
  }
  level(now:number) {
    this.advance(now);
    const bed=1-.5*clamp((this.pressure-1.78)/3.7);
    return now<this.hold?Math.min(.49,bed):bed;
  }
  apply(now:number,gain:AudioParam) {
    const level=this.level(now);
    if(level===this.last || level<1 && Math.abs(level-this.last)<.03)return;
    gain.setTargetAtTime(level,now,level<this.last?.009:.098);
    this.last=level;
  }
}

/** Keep simultaneous warnings from different places audible. Two attacks
 * at the same spot share a call. Two flanks get separate panned accents. */
export class WarningQueue {
  private recent:(Point & {time:number})[]=[];
  admit(now:number,p:Point) {
    while(this.recent.length && now-this.recent[0].time>=interval('warning'))this.recent.shift();
    if(this.recent.length>=3 || this.recent.some(e=>sq(e,p)<27**2))return -1;
    this.recent.push({x:p.x,y:p.y,time:now});
    return this.recent.length-1;
  }
}

