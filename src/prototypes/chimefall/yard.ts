import type { Delivery } from './ledger.ts';

export const sections = [
  {name:'Hull', total:154_000, tint:'#ffb061', source:'Sootlings and freight', trade:'Riveters'},
  {name:'Canopy', total:171_000, tint:'#78e4ce', source:'Moths, sweeps and magnets', trade:'Weavers'},
  {name:'Boiler', total:130_000, tint:'#ff836e', source:'Peals, pipes and freight', trade:'Stokers'},
] as const;
const cost = [8_000_000,42_000_000,155_000_000];
export const CABLE_TIME = 1.04;
export const LIFT_GAP = .69;
export const LIFT_CAP = 1024;
export const ASCENT = 10;
export const REGATTA = 14;
type Phase = 'closed' | 'building' | 'ready' | 'flying';
type Bundle = [number, number, number];
interface Lift { elapsed: number, work: Bundle }

const empty = (): Bundle => [0,0,0];
const valid = (a: unknown, max: number) =>
  typeof a === 'number' && Number.isFinite(a) && a >= 0 && a <= max ? a : 0;
function bundle(raw: unknown): Bundle {
  if (!Array.isArray(raw)) return empty();
  return sections.map((section,i)=>valid(raw[i],section.total)) as Bundle;
}

export class Yard {
  phase: Phase = 'closed';
  built = empty();
  hires = empty();
  waiting = empty();
  lifts: Lift[] = [];
  tick = 0;
  age = 0;
  started = 0;
  flight = 0;
  get buildTime() { return this.age+this.started; }
  get open() { return this.phase !== 'closed'; }
  get working() { return this.phase === 'building'; }
  get aloft() { return this.phase === 'flying'; }
  get ready() { return this.phase === 'ready'; }
  get progress() { return (this.part(0)+this.part(1)+this.part(2))/3; }
  part(index: number) { return this.built[index]/sections[index].total; }
  rate(index: number) { return 1+.5*this.hires[index]; }
  onLift(index: number) {
    return this.lifts.reduce((sum,lift)=>sum+lift.work[index],0);
  }
  covered(index: number) {
    return this.built[index]+this.onLift(index)>=sections[index].total;
  }
  get slowest() {
    let result=-1, lowest=1;
    for(let i=0;i<3;i++) {
      const fraction=(this.built[i]+this.onLift(i))/sections[i].total;
      if(fraction<lowest) { result=i; lowest=fraction; }
    }
    return result;
  }
  price(index: number) {
    if (!this.working || !Number.isInteger(index) || index<0 || index>=sections.length || this.covered(index)) return Infinity;
    return cost[this.hires[index]] ?? Infinity;
  }

  receive(n: number, how: Delivery) {
    if (!this.working || !n) return;
    const ground = how === 'porter' || how === 'tern' || how === 'rail';
    const sky = how === 'sweep' || how === 'moth';
    const hot = how === 'auto' || how === 'rail';
    this.put(0,n*(ground?4:1));
    this.put(1,n*(sky?4:how==='magnet'?3:1));
    this.put(2,n*(how==='peal'?9:hot?5:1));
  }

  private put(index: number,n: number) {
    const remaining=sections[index].total-this.built[index];
    this.waiting[index] = Math.min(remaining,this.waiting[index]+n*this.rate(index));
  }

  private unload(load: Bundle) {
    let finished=0;
    for(let i=0;i<3;i++) {
      if (this.part(i)===1) continue;
      this.built[i]=Math.min(sections[i].total,this.built[i]+load[i]);
      if (this.part(i)===1) { this.waiting[i] = 0; finished=i+1; }
    }
    if (this.progress>=1) {
      this.phase='ready';
      this.lifts.length=0;
      this.waiting=empty();
      return 4;
    }
    return finished;
  }

  step(dt: number) {
    if (this.aloft) {
      this.flight+=dt;
      return 0;
    }
    if (!this.working) return 0;
    this.age+=dt;
    this.tick+=dt;
    if(this.tick>=LIFT_GAP) {
      this.tick-=LIFT_GAP;
      if(this.waiting.some(n=>n>0)) {
        // A full bridge cannot build an entire ship in one peal. Each crew
        // controls a compartment of this lift and stacks its own cargo.
        const work=empty();
        for(let i=0;i<3;i++){
          work[i]=Math.min(this.waiting[i],LIFT_CAP*this.rate(i));
          this.waiting[i]-=work[i];
        }
        this.lifts.push({elapsed:0,work});
      }
    }
    for (const lift of this.lifts) lift.elapsed+=dt;
    if (this.lifts.length && this.lifts[0].elapsed>=CABLE_TIME) return this.unload(this.lifts.shift()!.work);
    return 0;
  }

  away(seconds: number, loads: ReadonlyMap<Delivery,number> = new Map(), ratio = 1) {
    if (!this.working) return;
    // Spread sampled deliveries across lift departures. A long absence
    // cannot make all its cargo available on the very first cable.
    const batches=[...loads].map(([how,n])=>({how,total:Math.floor(n*ratio),sent:0}));
    const frames=Math.round(seconds*60);
    for(let i=1;i<=frames && this.working;i++) {
      if(this.tick+1/60>=LIFT_GAP || i===frames){
        for(const batch of batches) {
          const due=Math.floor(batch.total*i/frames);
          this.receive(due-batch.sent,batch.how);
          batch.sent=due;
        }
      }
      this.step(1/60);
    }
  }

  load(raw?: Partial<Yard>) {
    if (!raw || !['building','ready','flying'].includes(raw.phase as string)) return;
    this.built=bundle(raw.built);
    this.hires=bundle(raw.hires).map(n=>Math.min(3,Math.floor(n))) as Bundle;
    this.age=valid(raw.age,1e10);
    this.started=valid(raw.started,1e10);
    this.flight=valid(raw.flight,1e10);
    if (this.progress===1) {
      this.phase=raw.phase==='flying'?'flying':'ready';
      return;
    }
    this.phase='building';
    this.tick=valid(raw.tick,LIFT_GAP);
    this.waiting=bundle(raw.waiting);
    if (Array.isArray(raw.lifts)) {
      for(const lift of raw.lifts.slice(0,3)) {
        if(lift) this.lifts.push({elapsed:valid(lift.elapsed,CABLE_TIME),work:bundle(lift.work)});
      }
    }
  }
}
