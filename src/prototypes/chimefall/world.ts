import { basketLoad, carriageSize, catchRate, items, mothLoad, showerSize, peaks, price, recruits, startLevels, tools, type Item, type Levels } from './catalogue.ts';
import { ASCENT, REGATTA, Yard } from './yard.ts';
import { DIVE_GOAL, ECHO_GOAL } from './commissions.ts';
import { Journey, ECHO_TIME, MAX_DIVE, TERN_HOME, TERN_LIFT } from './companions.ts';
import type { Branch } from './places.ts';
import { clearLedger, type Delivery } from './ledger.ts';
import type { Receipt } from './shift.ts';
import { knobs } from './settings.ts';
import { CAR_Y, LINE_PERIOD, RETURN_END, TIP_X, carX, inStation, loading, tipTime } from './rail.ts';

export const X = 207, Y = 106, FLOOR = 162, BELL = 243, LIP = 101, HEARTH = 128;
export const START = 159, COLUMNS = 76;
export const LODESTONE = 139, MOTH_DOCK = 104;
export const STEP = 1 / 60;
export const PEAL_LEAD=.04,PEAL_SPAN=.235,PEAL_LAYER=.00069,WAVE_DECAY=.7;
export const MAX_FLYING = 960;
export const HEAT_LIMIT = 24_000;
export const towerSpacing=(ringers:number)=> ringers>30 ? 16 : 18;

// At great depth there can be thousands of drops per column. Compress
// buried layers into a shallow talus slope, leaving the working edge intact.
const crestHeight=Array.from({length:COLUMNS},(_,i)=>{
  const edge=Math.min(i,COLUMNS-1-i),u=i/(COLUMNS-1);
  const dome=6+40*Math.sqrt(4*u*(1-u));
  const ridge=2*Math.sin(i*.48)+2.5*Math.sin(i*.22)+1.2*Math.sin(i*2.41);
  return Math.min(48,Math.max(7,Math.round(dome+ridge*Math.min(1,edge/6))));
});

export function random(seed: number) {
  const next = () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  return Object.assign(next,{state:()=>seed,restore:(n:number)=>{seed=n|0;}});
}

export interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  n: number;
  kind: 'rain' | 'sweep' | 'peal' | 'auto' | 'magnet';
  age: number;
  flight: number;
  bounce: boolean;
  hot?: number;
  release?:number;
}

// Peals keep the same arrival deadline as a normal throw. The travelling
// release shortens the flight, so solve the parabola for its desired rise.
// Older saves and other tools still use the original constant acceleration.
export function fall(flight:number,release?:number){
  if(release===undefined)return 520;
  const rise=flight>=1?Math.min(110,54+(flight-1)*218):19+(flight-.4)*61;
  const span=flight-release;
  return 8*rise/(span*span);
}

export interface Carrier {
  x: number;
  lane: number;
  slot: number;
  phase: number;
  speed: number;
  cargo: number;
  rest: number;
  wing: boolean;
  id: number;
}

export type Effect = 'ring' | 'knock' | 'land' | 'bank' | 'sweep' | 'peal' | 'buy' | 'wake' | 'finale' | 'pipe' | 'take' | 'whistle' | 'freight' | 'tip' | 'gate' | 'wheels' | 'approach' | 'tern' | 'drake' | 'echo' | 'owl' | 'yard' | 'section' | 'launch' | 'stitch' | 'gild' | 'hire';
export type Emitter = (event: Effect, x: number, y: number, power: number) => void;

export const slotX = (i: number) => START + 2 * i;
const columnOf = (x: number) => Math.min(COLUMNS - 1, Math.max(0, Math.round((x - START) / 2)));

export class Foundry {
  income = clearLedger();
  receipt?:Receipt;
  journey = new Journey();
  yard = new Yard();
  gold = 0;
  total = 0;
  strikes = 0;
  relay = 0;
  pulses: number[] = [];
  delivered = 0;
  peals = 0;
  dawns = 0;
  age = 0;
  charge = 0;
  reserve = 0;
  levels: Levels = startLevels();
  choices: number[] = [];
  pile = new Array<number>(COLUMNS).fill(0);
  drops: Drop[] = [];
  crew: Carrier[] = [];
  waiting = 0;
  hand = 0;
  scoop = 0;
  railTime = 0;
  freight = 0;
  hopper = 0;
  gate = false;
  gateFraction = 0;
  trainBoost = 0;
  railTrips = 0;
  signals = 0;
  perfect = 0;
  rush = 0;
  cargoFlash = 0;
  lastFare = 0;
  ramClock = 0;
  blastClock = 0;
  shower = 0;
  thump = 0;
  heat = 0;
  crownHeat = 0;
  magnetHeat = 0;
  wingHeat = 0;
  private soil = 0;
  stitched = 0;
  gild = 0;
  // Short-lived fitting and arrival poses have no effect on the economy.
  private assembled:Partial<Record<Item,{at:number,first:number}>>={};
  private tippedAt=new Float64Array(tools.porter.limit).fill(-2);
  lastTip=-2;
  sinceTip(id:number){return this.age-this.tippedAt[id];}
  wave = 0;
  flare = 0;
  lastBlow = -2;
  strokePeriod = .4;
  manualBlow = true;
  perSec = 0;
  private recent = 0;
  private sample = 0;
  private speeds: number[] = [];
  readonly rand: ReturnType<typeof random>;
  measure?: Map<Delivery,number>;
  emit: Emitter = () => {};

  constructor(seed = 8921) {
    this.rand = random(seed);
    this.fillCrew();
  }

  checkpoint() {
    return {rng:this.rand.state(), soil:this.soil, credit:this.credit};
  }

  restoreCheckpoint(data?: {rng:number,soil:number,credit:number}) {
    if (!data || typeof data!=='object') return;
    if (Number.isInteger(data.rng)) this.rand.restore(data.rng);
    if (Number.isInteger(data.soil) && data.soil>=0 && data.soil<COLUMNS-1) this.soil=data.soil;
    if (Number.isFinite(data.credit) && data.credit>=0 && data.credit<=8) this.credit=data.credit;
  }

  get goal() { return peaks[this.choices.length]; }
  get ready() { return this.goal != null && this.total >= this.goal.goal; }
  get waitingPeaks() {
    let count=this.choices.length;
    while(count<peaks.length && this.total>=peaks[count].goal)count++;
    return count-this.choices.length;
  }
  get won() { return this.choices.length === peaks.length; }
  get raised() { return this.levels.porter >= 7; }
  get railway() { return this.choices.length >= 2 || this.journey.active === 'city'; }
  get rushDuration() { return this.journey.active === 'city' ? 9 : 6; }
  get carriage() { return this.previewCarriage(); }
  previewCarriage(upgrade?: Item) {
    const basket=this.levels.basket+Number(upgrade==='basket');
    const ram=this.levels.ram+Number(upgrade==='ram');
    return carriageSize(basket,ram,this.choices);
  }
  get railBonus() { return this.choices[4] === 0 ? 2 : 1; }
  get railPay() { return [2,4,7][this.trainBoost] * this.railBonus; }
  get canSignal() { return this.railway && inStation(this.railTime) && this.trainBoost < 2; }
  get value() { return (1 + this.dawns) * 2 ** this.levels.alloy; }
  get load() { return basketLoad(this.levels.basket,this.choices); }
  get sweepCapacity(){return 5+this.levels.basket;}
  get flightLoad() { return mothLoad(this.levels.basket,this.choices); }
  get ramRate() { return this.levels.ram * (this.choices[5] === 1 ? 2 : 1) / knobs['crew.ram']; }
  private get restAfterBlow(){return this.manualBlow?.33:this.strokePeriod-STEP*.5;}
  // At high output several showers can come from one physical stroke.
  // Locate the first automatic blow whose simulation tick clears the
  // recoil limit, including a relay spark already travelling to the bell.
  get nextKnock(){
    const cutoff=Math.max(1,Math.ceil((this.lastBlow+this.restAfterBlow-this.age)/STEP-1e-7));
    let tick=Infinity;
    const rate=this.ramRate*STEP;
    if(rate){
      const skipped=Math.floor(this.ramClock+(cutoff-1)*rate);
      tick=Math.max(cutoff,Math.ceil((skipped+1-this.ramClock)/rate-1e-7));
    }
    for(const pulse of this.pulses){
      const arrival=Math.max(1,Math.ceil((1-pulse)/(STEP*2.4)-1e-7));
      if(arrival>=cutoff&&arrival<tick)tick=arrival;
    }
    return tick*STEP;
  }
  get shot() { return showerSize(this.levels.wheel,this.choices); }
  get catchChance() { return catchRate(this.levels.magnet,this.choices); }
  get pealExtra() { return Math.floor((this.reserve-this.hotDrops)/2); }
  get pealBonus() { return this.shot * (3 + this.choices.length) + this.pealExtra; }
  get hotDrops() { return Math.min(this.reserve,this.waiting); }
  get full() { return this.reserve>=HEAT_LIMIT; }
  get canPeal() { return this.charge>=100 && this.wave<=0 && this.journey.echo<=0; }
  get pealPay() { return this.choices[2] === 1 ? 4 : 2; }
  // Every peal projectile arrives within 1.25 seconds. Quote the floor when
  // a rush is about to expire, since the final amount depends on flight time.
  get pealGold() {
    const sale = this.waiting + this.hotDrops*(this.pealPay-1) + this.pealBonus*this.pealPay;
    return this.journey.town.post.quote('peal',sale * this.value * (this.rush > 1.25 + STEP ? 2 : 1));
  }
  get blastRate() { return this.levels.flue * (this.choices[5] === 0 ? 4 : 1) / 2.8; }
  get runSpeed() { return this.choices[0] === 0 ? 2 : 1; }
  get relayActive() {
    return this.choices[0]===0 && (this.pulses.length>0 || this.waiting>0
      || this.crew.some(c=>!c.wing && c.cargo>0) || this.drops.some(d=>d.kind==='rain'));
  }

  fillCrew() {
    for (let i = 0; i < 2; i++) {
      const wing = i === 1;
      const count = wing ? this.levels.moth : this.levels.porter;
      for (let id = this.crew.filter(c => c.wing === wing).length; id < count; id++) {
        const x = !wing && id < 2 ? BELL + (id ? 15 : -18) : wing ? MOTH_DOCK : HEARTH;
        this.crew.push({ id, x, lane: id % 4, slot: -1, phase: this.rand() * 6.28,
          speed: .88 + .24 * this.rand(), cargo: 0, rest: 0, wing });
      }
    }
  }

  buy(item: Item) {
    const cost = price(this.levels, item);
    if (this.gold < cost || (['moth','magnet','wheel','flue'].includes(item) && this.choices.length < 1)) return false;
    this.gold -= cost;
    this.assembled[item]={at:this.age,first:this.levels[item]};
    this.levels[item]+=recruits(item,this.levels[item]);
    this.fillCrew();
    if(item==='alloy') {
      this.gild=1;
      this.emit('gild',BELL,LIP-28,this.levels.alloy);
    } else {
      const [x,y]=this.installation(item);
      this.emit('buy',x,y,items.indexOf(item)+1);
    }
    return true;
  }

  arrival(item:Item,id?:number){
    const last=this.assembled[item];
    if(!last || (id!==undefined&&id<last.first))return 1;
    const lag=id===undefined?0:(id-last.first)*.075;
    return Math.min(1,Math.max(0,(this.age-last.at-lag)/.55));
  }

  private installation(item:Item):[number,number]{
    switch(item){
      case 'ram':{
        const level=this.levels.ram;
        if(level<=2)return [290+(level-1)*13,77];
        return [345+(level-3)%4*10,FLOOR-11-Math.floor((level-3)/4)*towerSpacing(level)];
      }
      case 'basket':{
        const active=this.crew.find(k=>!k.wing&&k.cargo>0);
        return [active?.x??HEARTH-8,active&&this.raised?FLOOR-31:FLOOR-15];
      }
      case 'moth':return [MOTH_DOCK,111];
      case 'wheel':return [88,145];
      case 'magnet':return [LODESTONE,LIP];
      case 'flue':return [307,137];
      default:return [HEARTH,FLOOR-8];
    }
  }

  choose(side: 0 | 1) {
    if (!this.ready) return false;
    this.choices.push(side);
    this.journey.visit(this.choices,true);
    if (this.won) this.journey.finish(this.age);
    this.flare = 1;
    this.charge = 100;
    this.emit(this.won ? 'finale' : 'wake', BELL, LIP, this.choices.length);
    return true;
  }

  recast(partner: Branch) {
    if (!this.won || !this.journey.seen.includes(partner)) return;
    const next = new Foundry();
    next.dawns = this.dawns + 1;
    if(this.receipt)next.receipt={...this.receipt,read:true};
    next.journey = this.journey.next(partner);
    if (next.journey.launches) next.levels.ram = 1;
    return next;
  }

  openYard() {
    if (!this.won || this.yard.open) return false;
    this.yard.phase='building';
    this.yard.started=this.age;
    this.emit('yard',96,0,1);
    return true;
  }

  hire(index: number) {
    if (!this.yard.working || !Number.isInteger(index) || index<0 || index>2) return false;
    const cost=this.yard.price(index);
    if (this.gold<cost) return false;
    this.gold-=cost;
    this.yard.hires[index]++;
    this.emit('hire',100+30*index,-5,index);
    return true;
  }

  launch() {
    if (!this.yard.ready) return false;
    this.yard.phase='flying';
    this.journey.launch(this.yard.buildTime);
    this.emit('launch',147,-13,this.journey.commissions.complete ? 2 : 1);
    return true;
  }

  get canReplay() {
    return this.yard.aloft && this.yard.flight>=(this.journey.commissions.complete?REGATTA:ASCENT);
  }

  replayFlight() {
    if(!this.canReplay)return false;
    // Only the departure animation restarts. No lift, voyage or record can
    // be credited twice, and all workshop production continues as usual.
    this.yard.flight=0;
    this.emit('launch',147,-13,this.journey.commissions.complete ? 2 : 1);
    return true;
  }

  height(i: number, lifted=0) {
    const v = this.pile[i]+lifted;
    const h=v <= 10 ? v * 2 : 20 + Math.round(28 * (1 - Math.exp(-(v-10) / 34)));
    return Math.min(crestHeight[i],h);
  }

  private stitch(id: Branch) {
    if (!this.journey.stitch(id)) return;
    this.stitched=1;
    this.emit('stitch',91,50,this.journey.commissions.earned(id)?2:1);
  }

  private settle() {
    if (this.waiting < 6) return;
    // Relax a few widely separated edges per tick. Digging into one side
    // causes the exposed gold above it to spill back into the excavation.
    for (let i=0;i<10;i++) {
      const a = this.soil;
      this.soil = (a + 17) % (COLUMNS - 1);
      const diff = this.pile[a] - this.pile[a+1];
      if (Math.abs(diff) <= 2) continue;
      const movement = Math.sign(diff) * Math.ceil((Math.abs(diff) - 2) * .23);
      this.pile[a] -= movement;
      this.pile[a+1] += movement;
    }
  }

  toggleGate() {
    if (!this.railway) return false;
    this.gate = !this.gate;
    this.emit('gate', BELL, FLOOR + 3, this.gate ? 1 : 0);
    return true;
  }

  private land(i: number, n: number) {
    // A fork in the deck diverts fresh pieces before a carrier can pick them up.
    if (this.gate && this.railway && this.hopper + this.freight < this.carriage) {
      this.gateFraction += n / Math.round(knobs['train.every']);
      const share = Math.floor(this.gateFraction);
      this.gateFraction -= share;
      const accepted = Math.min(share, this.carriage - this.freight - this.hopper);
      if (accepted > 0) {
        this.hopper += accepted;
        n -= accepted;
        this.emit('land', slotX(i), FLOOR + 1, accepted);
        if (!n) return;
      }
    }
    // Gravity lets a drop roll toward the lower of its neighbours.
    for (let j = 0; j < 9; j++) {
      const left = this.pile[i - 1] ?? Infinity, right = this.pile[i + 1] ?? Infinity;
      if (this.pile[i] <= Math.min(left, right) + 1) break;
      i += left < right || (left === right && this.rand() < .5) ? -1 : 1;
    }
    this.pile[i] += n;
    this.waiting += n;
    this.emit('land', slotX(i), FLOOR - this.height(i), n);
  }

  private credit = 0;
  private warm(amount: number) {
    // A busy endgame should not bury the player under constant peal prompts.
    this.credit = Math.min(8, this.credit + amount);
  }

  strike(manual = true, fresh = false) {
    if (manual && this.canSignal && (fresh || this.hand === 0 && !this.trainBoost)) this.signalTrain(fresh);
    if (manual && this.hand > 0) return false;
    if (manual) this.hand = knobs['bell.interval'];
    const twin = this.choices[0] === 1 && this.strikes % 3 === 2;
    this.strikes++;
    const blaze = this.journey.active === 'cinder' && this.strikes % 8 === 0;
    const n = this.shot * (twin ? 2 : 1) * (blaze ? 3 : 1);
    if (blaze) {
      this.journey.flame = 1;
      this.journey.jobs++;
      this.emit('drake',BELL-24,LIP-4,n);
      if(manual)this.stitch('cinder');
    }
    // At high output several ringers drive one full stroke. The bell keeps
    // shedding each independent shower between visible blows.
    if (manual || this.age - this.lastBlow >= this.restAfterBlow) {
      this.thump = 1;
      this.manualBlow = manual;
      this.lastBlow = this.age;
      this.strokePeriod = manual || !this.ramRate ? .4 : Math.max(1, Math.ceil(this.ramRate * .37)) / this.ramRate;
      this.emit(manual ? 'ring' : 'knock', BELL + 22, LIP - 12, twin ? 1.5 : manual ? 1 : .65);
    }
    this.shower = Math.max(this.shower, twin ? 1 : manual ? .7 : .38);
    this.warm(manual ? 2 : .8);
    const batch = Math.max(1, Math.ceil(n / (this.drops.length > 500 ? 16 : 64)));
    let caught = 0;
    for (let i = 0; i < n; i += batch) {
      const x = BELL + (this.rand() - .5) * 50;
      const count = Math.min(n - i, batch);
      if (this.drops.length >= MAX_FLYING) {
        this.land(columnOf(x), count);
        continue;
      }
      if (this.catchChance && this.rand() < this.catchChance) {
        caught += count;
        continue;
      }
      this.drops.push({ x, y: LIP + 1, vx: (this.rand() - .55) * knobs['bell.spread'],
        vy: -this.rand() * 62, n: count, kind: 'rain', age: 0, flight: 0, bounce: false });
    }
    if (caught) {
      // At speed the magnet pulls coins in short, tightly grouped flights.
      // Every drop is accounted for, even when several share a trajectory.
      const streams = Math.min(caught,Math.max(2,Math.round(92 / Math.max(1,this.ramRate))));
      for (let i=0;i<streams;i++) {
        this.throwHome(BELL - 9 + this.rand() * 18, LIP, Math.floor((caught+i) / streams), 'magnet');
      }
    }
    return true;
  }

  private throwHome(x: number, y: number, n: number, kind: Exclude<Drop['kind'],'rain'>, high = false, hot = n) {
    const magnet = kind === 'magnet';
    const endX = magnet ? LODESTONE : HEARTH;
    const endY = magnet ? LIP : FLOOR - 8;
    const t = high ? 1.01 + .24 * this.rand() : magnet ? .65 + .1 * this.rand() : .38 + .35 * this.rand() + (x - HEARTH) / 750;
    if (this.drops.length >= MAX_FLYING) {
      this.bank(n, kind, hot);
      return;
    }
    // Loose grains at the top lift a little before the packed layers below.
    const release=kind==='peal'?(high?0:PEAL_LEAD+PEAL_SPAN*(x-START)/(2*(COLUMNS-1))-(FLOOR-y)*PEAL_LAYER):undefined;
    const span=t-(release??0);
    this.drops.push({ x, y, vx: (endX - x) / span,
      vy: (endY - y) / span - .5*fall(t,release)*span, n, kind, age: 0, flight: t, bounce: false,
      hot:hot===n?undefined:hot,release });
  }

  private take(i: number, cap: number) {
    let count = 0;
    for (let j = 0; count < cap && j < 13; j++) {
      const k = i + (j % 2 ? -1 : 1) * Math.ceil(j / 2);
      if (!this.pile[k]) continue;
      const n = Math.min(cap - count, this.pile[k]);
      this.pile[k] -= n;
      this.waiting -= n;
      count += n;
    }
    return count;
  }

  private target(x: number, wing: boolean) {
    let best = -1, score = -Infinity;
    const start = Math.floor(this.rand() * COLUMNS);
    for (let j = 0; j < COLUMNS; j++) {
      const i = (start + j) % COLUMNS;
      if (!this.pile[i]) continue;
      const s = this.height(i) * (wing ? 3 : .6) - Math.abs(slotX(i) - x) * (wing ? .05 : .6)
        + this.rand() * (wing ? 5 : 30);
      if (s > score) { score = s; best = i; }
    }
    return best;
  }

  // The crews fan out across the bridge. The player's blade always starts
  // at the closest occupied point and then clears neighbours on both sides.
  private closest(x:number){
    let found=-1,distance=Infinity;
    for(let i=0;i<COLUMNS;i++)if(this.pile[i]){
      const d=Math.abs(slotX(i)-x);
      if(d<distance){found=i;distance=d;}
    }
    return found;
  }

  sweep(x: number, automatic = false) {
    if (!this.waiting || !automatic && this.scoop > 0) return false;
    const index = automatic ? this.target(x,true) : this.closest(x);
    if (index < 0) return false;
    if (!automatic) this.scoop = knobs['bell.sweep'];
    const h = this.height(index), n = this.take(index, automatic ? 10 + 4 * this.levels.flue : this.sweepCapacity);
    const count = Math.min(n, automatic ? 10 : 6);
    for (let i = 0; i < count; i++) {
      const amount = Math.floor((n + i) / count);
      this.throwHome(slotX(index) + this.rand() * 10 - 5, FLOOR - h, amount, automatic ? 'auto' : 'sweep');
    }
    this.emit(automatic ? 'pipe' : 'sweep', slotX(index), FLOOR - h, n);
    return true;
  }

  peal() {
    if (!this.canPeal) return false;
    this.charge = 0;
    this.credit = 0;
    if (this.journey.active === 'ice') this.journey.echo = ECHO_TIME;
    this.releasePeal(false);
    return true;
  }

  private releasePeal(echo: boolean) {
    this.wave = 1;
    this.peals++;
    this.journey.answering = echo;
    if(echo && this.waiting>=ECHO_GOAL)this.stitch('ice');
    this.emit(echo ? 'echo' : 'peal', BELL, LIP, this.waiting);
    let remaining=this.hotDrops;
    const bonus = this.pealBonus;
    this.reserve=0;
    for (let i = 0; i < COLUMNS; i++) {
      const v = this.pile[i], h = this.height(i);
      if (!v) continue;
      const count = Math.min(v, 4);
      for (let j = 0; j < count; j++) {
        const n=Math.floor((v+j)/count), hot=Math.min(remaining,n);
        remaining-=hot;
        this.throwHome(slotX(i), FLOOR - h * this.rand(), n, 'peal',false,hot);
      }
      this.pile[i] = 0;
    }
    this.waiting = 0;
    // Each pair of unspent embers casts an extra drop on a clear bridge.
    const count = Math.min(bonus,18 + this.choices.length * 11);
    for (let j = 0; j < count; j++) {
      this.throwHome(BELL + 62 * (this.rand() - .5), LIP, Math.floor((bonus + j) / count), 'peal', true);
    }
  }

  private signalTrain(fresh: boolean) {
    if (!this.trainBoost) this.signals++;
    if (fresh) {
      this.perfect++;
      this.rush = this.rushDuration;
    }
    this.trainBoost = fresh ? 2 : 1;
    this.emit('whistle',carX(this.railTime),CAR_Y - 8,this.trainBoost);
  }

  private rail(dt: number) {
    const prev = this.railTime;
    this.railTime += dt;
    if (this.railTime >= LINE_PERIOD) {
      this.railTime -= LINE_PERIOD;
      this.trainBoost = 0;
      return;
    }
    const x = carX(this.railTime);
    for (const marker of [.96,5.45]) {
      if (prev < marker && this.railTime >= marker) this.emit('wheels',x,CAR_Y-7,marker);
    }
    if (this.journey.active === 'city' && this.canSignal && !this.trainBoost) {
      this.signalTrain(false);
      this.journey.jobs++;
      this.emit('owl',x,CAR_Y-12,1);
    }
    if (loading(this.railTime)) {
      const cue = BELL + knobs['train.distance'] + 25;
      if (carX(prev) > cue && x <= cue) this.emit('approach',x,CAR_Y-9,this.railTrips);
    }
    if (loading(this.railTime) && x <= BELL + 47 && x >= BELL - 47 && this.hopper) {
      const flow = Math.min(this.hopper, Math.ceil(this.carriage / 40));
      this.hopper -= flow;
      this.freight += flow;
      this.cargoFlash = .17;
    }
    if (loading(this.railTime) && x > 152 && this.waiting && this.freight + this.hopper < this.carriage) {
      const slot = columnOf(x);
      // Grates let a cart take only the part of the heap directly above it.
      const scoop = this.take(slot, Math.min(this.carriage - this.freight - this.hopper, 1 + this.trainBoost * 3));
      if (scoop) {
        this.freight += scoop;
        this.cargoFlash = .17;
      }
    }
    if(this.freight&&this.railTime>8){
      for(let i=0;i<tipTime.length;i++){
        const cue=tipTime[i]-.092;
        if(prev<cue&&this.railTime>=cue){
          const fill=Math.min(1,this.freight*2/this.carriage-i);
          if(fill>0)this.emit('tip',TIP_X-5,CAR_Y-6,fill);
        }
      }
    }
    if (prev < RETURN_END && this.railTime >= RETURN_END) {
      this.railTrips++;
      const before = this.gold;
      if (this.freight) this.bank(this.freight, 'rail');
      if(this.trainBoost===2 && this.freight*2>=this.carriage)this.stitch('city');
      this.lastFare = this.gold - before;
      if (this.lastFare) this.emit('freight', HEARTH - 12, CAR_Y - 7, this.lastFare);
      this.freight = 0;
    }
  }

  private bank(n: number, how: Delivery, hot = n) {
    const bonus = how === 'rail' ? this.railPay
      : how === 'tern' ? 6
      : how === 'peal' ? 1
      : how === 'porter' ? (this.choices[4] === 0 ? 4 : 1) : (this.choices[4] === 1 ? 2 : 1);
    const refined = how === 'magnet' && this.choices[3] === 0 ? 4
      : how === 'auto' && this.choices[5] === 0 ? 12 : 1;
    const extra = how === 'peal' ? hot*(this.pealPay-1) : how === 'moth' && this.choices[1] === 0 ? Math.floor(n / 2) : 0;
    const haste = this.rush > 0 && how !== 'rail' ? 2 : 1;
    const gain = this.journey.town.post.pay(how,this.value * (n + extra) * bonus * refined * haste);
    this.gold += gain;
    this.total += gain;
    this.income[how] += gain;
    if (this.measure) this.measure.set(how,(this.measure.get(how)??0)+n);
    if (this.yard.working) this.yard.receive(n,how);
    if (this.journey.launches)this.journey.town.receive(n,how);
    this.delivered += n;
    this.recent += gain;
    if (how !== 'peal') {
      this.reserve=Math.min(HEAT_LIMIT,this.reserve+n);
      this.warm(Math.min(n, 9) * .25);
    }
    if (how === 'magnet') {
      this.magnetHeat = 1;
      this.emit('bank',LODESTONE,LIP,gain);
    } else if (how === 'moth') {
      this.wingHeat = 1;
      this.emit('bank',MOTH_DOCK,111,gain);
    } else {
      this.heat = 1;
      const upper = how === 'porter' && this.raised;
      if (upper) this.crownHeat = 1;
      this.emit('bank',HEARTH - 5,upper ? FLOOR - 27 : FLOOR - 8,gain);
    }
    if (how === 'porter' && this.choices[0] === 0) {
      this.relay++;
      if (this.relay >= 4) {
        this.relay = 0;
        this.pulses.push(0);
      }
    }
  }

  private companion(dt: number) {
    const j = this.journey;
    if (j.flame > 0) j.flame = Math.max(0,j.flame-dt*2.9);
    if (j.echo > 0) {
      j.echo = Math.max(0,j.echo-dt);
      if (j.echo < 1e-8) {
        j.echo = 0;
        j.jobs++;
        this.releasePeal(true);
      }
    }
    if (j.active !== 'inlet' || !this.strikes) return;
    if (j.cargo) {
      const prev = j.dive;
      j.dive += dt;
      if (prev < TERN_LIFT && j.dive >= TERN_LIFT) this.emit('tern',j.pickupX,j.pickupY,j.cargo);
      if (j.dive >= TERN_HOME) {
        j.jobs++;
        this.bank(j.cargo,'tern');
        if(j.cargo>=DIVE_GOAL)this.stitch('inlet');
        j.cargo = j.dive = 0;
        j.wait = 2.45;
      }
    } else if (j.wait > 0) {
      j.wait = Math.max(0,j.wait-dt);
    } else if (this.waiting) {
      // Set a basket aside at the top of the heap. It stays visible on the
      // bridge until the tern reaches it and still has to fly back to pay.
      const i = this.target(BELL,true);
      if (i < 0) return;
      j.pickupX = slotX(i);
      j.cargo = this.take(i,Math.min(MAX_DIVE,6+2*this.load));
      j.pickupY = FLOOR - this.height(i);
    }
  }

  private courier(c: Carrier, dt: number) {
    if (c.rest > 0) { c.rest -= dt; return; }
    if (!c.cargo && (c.slot < 0 || !this.pile[c.slot])) {
      if (!this.waiting) {
        c.slot = -1;
        c.rest = .03 + this.rand() * .08;
        return;
      }
      c.slot = this.target(c.x, c.wing);
    }
    const destination = c.cargo ? (c.wing ? MOTH_DOCK : HEARTH) : slotX(c.slot);
    const speed = c.speed * (c.wing ? knobs['crew.flight'] : knobs['crew.foot'] * this.runSpeed) * (c.cargo ? knobs['crew.load'] : 1);
    const delta = Math.sign(destination - c.x) * Math.min(Math.abs(destination - c.x), dt * speed);
    c.x += delta;
    c.phase += Math.abs(delta) * .42;
    if (Math.abs(c.x - destination) > .01) return;
    c.rest = knobs['crew.rest'];
    if (c.cargo) {
      if(!c.wing)this.lastTip=this.tippedAt[c.id]=this.age;
      this.bank(c.cargo, c.wing ? 'moth' : 'porter');
      c.cargo = 0;
      c.slot = -1;
    } else {
      c.cargo = this.take(c.slot, c.wing ? this.flightLoad : this.load);
      if (c.cargo) {
        const lift=c.wing?this.height(c.slot,c.cargo):6;
        this.emit('take', c.x, FLOOR-lift, c.cargo);
      }
    }
  }

  private advanceDrops(dt: number) {
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      let moving=dt;
      if(d.release!==undefined){
        if(d.age<=d.release)continue;
        moving=Math.min(dt,d.age-d.release);
      }
      const gravity=fall(d.flight,d.release);
      d.x += d.vx * moving;
      d.y += (d.vy + gravity*.5 * moving) * moving;
      d.vy += gravity * moving;
      if (d.kind === 'rain') {
        if (d.x < START || d.x > slotX(COLUMNS - 1)) {
          d.x = Math.min(slotX(COLUMNS - 1), Math.max(START, d.x));
          d.vx *= -.57;
        }
        const iCol = columnOf(d.x), ground = FLOOR - this.height(iCol) - 1;
        if (d.y < ground || d.vy < 0) continue;
        if (!d.bounce && d.vy > 130) {
          d.bounce = true;
          d.y = ground;
          d.vy *= -knobs['bell.bounce'];
          d.vx *= .4;
          continue;
        }
        this.land(iCol, d.n);
      } else {
        if (d.age < d.flight) continue;
        this.bank(d.n, d.kind,d.hot);
      }
      this.drops[i] = this.drops[this.drops.length - 1];
      this.drops.pop();
    }
  }

  step(dt = STEP) {
    this.age += dt;
    this.stitched = Math.max(0,this.stitched-dt*.71);
    this.gild = Math.max(0,this.gild-dt*1.15);
    const fuel = Math.min(this.credit, dt * knobs['bell.fuel']);
    this.credit -= fuel;
    this.charge = Math.min(100, this.charge + fuel * (this.choices[2] === 0 ? 2 : 1));
    this.hand = this.hand > dt + 1e-8 ? this.hand - dt : 0;
    this.scoop = this.scoop > dt + 1e-8 ? this.scoop - dt : 0;
    this.thump = Math.max(0, this.thump - dt * 8.3);
    this.shower = Math.max(0, this.shower - dt * 1.7);
    this.heat = Math.max(0, this.heat - dt * 3);
    this.crownHeat = Math.max(0,this.crownHeat-dt*8);
    this.wingHeat = Math.max(0,this.wingHeat-dt*6);
    this.magnetHeat = Math.max(0,this.magnetHeat-dt*9);
    this.cargoFlash = Math.max(0, this.cargoFlash - dt);
    this.rush = Math.max(0, this.rush - dt);
    this.wave = Math.max(0, this.wave - dt * WAVE_DECAY);
    this.flare = Math.max(0, this.flare - dt * .3);
    if (this.levels.ram) {
      this.ramClock += dt * this.ramRate;
      while (this.ramClock >= 1) { this.ramClock--; this.strike(false); }
    }
    if (this.levels.flue) {
      this.blastClock = Math.min(1, this.blastClock + dt * this.blastRate);
      if (this.blastClock >= 1 && this.sweep(BELL, true)) this.blastClock = 0;
    }
    // A relay spark has to reach the shell before it can release another shower.
    for (let i=this.pulses.length-1; i>=0; i--) {
      this.pulses[i] += dt * 2.4;
      if (this.pulses[i] < 1) continue;
      this.pulses.splice(i,1);
      this.strike(false);
    }
    this.advanceDrops(dt);
    this.settle();
    if (this.journey.active) this.companion(dt);
    if (this.railway) this.rail(dt);
    for (const c of this.crew) this.courier(c, dt);
    if(this.journey.launches)this.journey.town.step(dt,this.journey.active);
    if (this.yard.open) {
      const built = this.yard.step(dt);
      if (built) this.emit('section',128,-12,built);
    }
    this.sample += dt;
    if (this.sample >= .5) {
      this.speeds.push(this.recent);
      this.recent = 0;
      if (this.speeds.length > 12) this.speeds.shift();
      this.perSec = this.speeds.reduce((a,b) => a + b, 0) * 2 / this.speeds.length;
      this.sample -= .5;
    }
  }
}
