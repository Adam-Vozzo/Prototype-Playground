import { destination, type Branch } from './places.ts';
import { Commissions } from './commissions.ts';
import { Atlas } from './voyage.ts';
import { Town } from './town.ts';

export const companions = {
  inlet: {
    name: 'Tide tern', color: '#7fe4e5',
    effect: 'Dives for loose gold and delivers it for six times its value.',
    status: 'baskets delivered',
  },
  cinder: {
    name: 'Ember drake', color: '#ffac69',
    effect: 'Breathes on the bell every eighth blow, tripling its shower.',
    status: 'showers tripled',
  },
  ice: {
    name: 'Rime moth', color: '#bfbbff',
    effect: 'Repeats every peal for free two seconds later, including the extra drops.',
    status: 'peals echoed',
  },
  city: {
    name: 'Brass owl', color: '#ffda70',
    effect: 'Brings the train right away, signals for you and stretches perfect rushes to nine seconds.',
    status: 'trains signalled',
  },
} as const;

export const branches = Object.keys(companions) as Branch[];
export const TERN_LIFT = .74;
export const TERN_HOME = 1.64;
export const ECHO_TIME = 2;
export const MAX_DIVE = 150;

const amount = (n: unknown, max: number) =>
  typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= max ? n : 0;

type FlightCrew = Branch | 'crew';

export class Journey {
  // The visited passes and best time follow the new crew on each recast.
  seen: Branch[] = [];
  best = 0;
  launches = 0;
  commissions = new Commissions();
  atlas = new Atlas();
  town = new Town();
  flightTimes: Partial<Record<FlightCrew,number>> = {};
  flightRecord = false;
  finished = 0;
  active?: Branch;
  jobs = 0;
  dive = 0;
  cargo = 0;
  pickupX = 0;
  pickupY = 0;
  wait = .94;
  flame = 0;
  echo = 0;
  answering = false;

  visit(choices: number[], newlyChosen=false) {
    for (const peak of [2,4]) {
      if (peak >= choices.length) continue;
      const id = destination(peak,choices[peak]);
      if (id && !this.seen.includes(id)) this.seen.push(id);
      if (id && newlyChosen && choices.length===peak+1)this.town.visit(id);
    }
  }

  finish(age: number) {
    this.finished = age;
    if (!this.best || age < this.best) this.best = age;
  }

  stitch(id: Branch,count=1) {
    return this.launches>0 && this.active===id && this.commissions.add(id,count);
  }

  get pilot(): FlightCrew { return this.active ?? 'crew'; }
  get flightBest() { return this.flightTimes[this.pilot]; }

  launch(time: number) {
    this.launches++;
    this.flightRecord = time>0 && (!this.flightBest || time<this.flightBest);
    if (this.flightRecord) this.flightTimes[this.pilot]=time;
  }

  next(id: Branch) {
    const j = new Journey();
    j.best = this.best;
    j.launches = this.launches;
    j.flightTimes = {...this.flightTimes};
    j.seen = this.seen.slice();
    j.commissions.copy(this.commissions,j.seen);
    j.atlas.restore(this.atlas);
    j.town.restore(this.town,j.seen,j.launches>0,j.atlas.count);
    if (j.seen.includes(id)) j.active = id;
    return j;
  }

  restore(raw: Partial<Journey> | undefined, choices: number[], dawns: number, age: number) {
    if (raw && typeof raw === 'object') {
      if (Array.isArray(raw.seen)) this.seen = branches.filter(id => raw.seen!.includes(id));
      this.best = amount(raw.best,1e10);
      this.launches = Math.floor(amount(raw.launches,1e6));
      if (this.launches && raw.flightTimes && typeof raw.flightTimes==='object') {
        for (const id of ['crew' as const,...branches]) {
          if (id!=='crew' && !this.seen.includes(id)) continue;
          const time=amount(raw.flightTimes[id],1e10);
          if (time) this.flightTimes[id]=time;
        }
      }
      this.flightRecord = raw.flightRecord===true;
      if(this.launches){
        this.commissions.copy(raw.commissions,this.seen);
        this.atlas.restore(raw.atlas);
      }
      if (choices.length === 7) this.finished = amount(raw.finished,age);
      if (dawns && raw.active && this.seen.includes(raw.active)) {
        this.active = raw.active;
        this.jobs = Math.floor(amount(raw.jobs,1e25));
        if (this.active === 'inlet') {
          this.wait = amount(raw.wait,4);
          this.pickupX = amount(raw.pickupX,310);
          this.pickupY = amount(raw.pickupY,162);
          if (this.pickupX >= 159 && this.pickupY >= 110) {
            this.cargo = Math.floor(amount(raw.cargo,MAX_DIVE));
            this.dive = amount(raw.dive,TERN_HOME);
          }
        }
        if (this.active === 'ice') {
          this.echo = amount(raw.echo,ECHO_TIME);
          this.answering = !!raw.answering;
        }
        if (this.active === 'cinder') this.flame = amount(raw.flame,1);
      }
    }
    // Earlier v1 saves contain a route but have no companion record.
    this.visit(choices);
    this.town.restore(raw?.town,this.seen,this.launches>0,this.atlas.count);
    if (choices.length === 7) this.finish(this.finished || age);
  }
}
