import { COLUMNS, HEAT_LIMIT, STEP, type Foundry } from './world.ts';
import { LINE_PERIOD } from './rail.ts';
import { knobs } from './settings.ts';
import type { Delivery } from './ledger.ts';
import {beginShift,SHIFT_LIMIT} from './shift.ts';

const tickCount=Math.round(LINE_PERIOD/STEP);


function ticks(w: Foundry, count: number) {
  for(let i=0; i<count; i++)w.step();
}

function inventory(w:Foundry,delta:number,shaped=false) {
  if (delta>0 && shaped && w.waiting) {
    // In a quiet valley walkers empty the near side. Grow the slope that's
    // actually there, so the next measurement still sees the long walk.
    let add=delta, stock=w.waiting;
    for(let i=0;i<COLUMNS&&stock;i++){
      const n=w.pile[i],share=Math.round(n*add/stock);
      w.pile[i]+=share;
      add-=share;
      stock-=n;
    }
  } else if (delta>0) {
    // Spill the uncollected share across the deck. The next real steps settle
    // the surface around the working grates and the crews' actual positions.
    const each=Math.floor(delta/COLUMNS),rest=delta%COLUMNS;
    for(let i=0;i<COLUMNS;i++) w.pile[i]+=each+Number(i<rest);
  } else if(delta<0) {
    let remaining=-delta, total=w.waiting;
    for(let i=0; remaining && i<COLUMNS; i++) {
      const n=w.pile[i];
      if(!n)continue;
      const take=Math.min(n,Math.round(n*remaining/total));
      w.pile[i]-=take;
      remaining-=take;
      total-=n;
    }
  }
  w.waiting+=delta;
}

// Take a live sample after the return of the current train, any gold rush,
// the player's last peal and its possible echo. The sample uses the actual
// routing, fare bonuses, delivery multipliers, crew speed and gift synergies.
function project(w: Foundry, periods: number, samplePeriods: number, sparse=false) {
  const post=w.journey.town.post;
  const lit=post.active;
  const lampPay=post.paid[lit]||0;
  const fraction=()=>Object.values(post.change).reduce((a,b)=>a+b,0);
  const carry=lit<0?0:fraction();
  const before = {gold:w.gold,delivered:w.delivered,ram:w.ramClock,strikes:w.strikes,
    jobs:w.journey.jobs,waiting:w.waiting,dives:w.journey.commissions.progress.inlet};
  const loads = new Map<Delivery,number>();
  w.measure=loads;
  try { ticks(w,tickCount*samplePeriods); } finally { w.measure=undefined; }

  const sampleHits=w.strikes-before.strikes;
  const normalHits=Math.floor(before.ram+w.ramRate*samplePeriods*LINE_PERIOD);
  const sampleMoved=w.delivered-before.delivered;
  const extraBlows=w.choices[0]===0 && (w.ramRate || w.relayActive) ? Math.max(0,sampleHits-normalHits) : 0;
  if (!w.ramRate && extraBlows) {
    // A deep opening stockpile can feed several sparks without sustaining
    // the relay. Follow that regime only to its exhaustion, then re-sample
    // the actual loaded baskets, rain and sparks that remain on the bridge.
    const loss=before.waiting-w.waiting;
    if(loss>Math.max(w.shot*5,sampleMoved*.08)){
      periods=Math.min(periods,Math.floor(samplePeriods*w.waiting/loss));
      if(!periods)return 0;
    }
  }
  const seconds = periods*LINE_PERIOD;
  const ratio = periods/samplePeriods;
  const cycles=w.ramClock+w.ramRate*seconds;
  const hits=Math.floor(cycles)+Math.round(extraBlows*ratio);
  w.ramClock=cycles-Math.floor(cycles);
  const count=(period:number)=>Math.floor((w.strikes+hits)/period)-Math.floor(w.strikes/period);
  const twin=w.choices[0]===1;
  const drake=w.journey.active==='cinder';
  const flames=drake ? count(8) : 0;
  const overlaps=twin && drake ? count(24) : 0;
  const made=(hits+(twin?count(3):0)+2*(flames+overlaps))*w.shot;
  let moved=Math.min(made+w.waiting,Math.round(sampleMoved*ratio));

  // If the deck clears regularly, an extra half-flight at a sample boundary
  // is timing noise. Avoid multiplying that discrepancy by thousands of trips.
  if(sampleMoved && made>0 && Math.max(before.waiting,w.waiting)<=w.shot*5
    && Math.abs(made-moved)<made*.06) moved=made;
  const paidRatio=sampleMoved ? moved/sampleMoved : 0;
  const earned=lit<0?0:post.paid[lit]-lampPay;
  // Do not amplify a fraction left by the last individual parcel in the
  // sampled period. Count the extra gold separately from the regular pay.
  const premium=lit<0?0:Math.floor((earned+(fraction()-carry)/4)*paidRatio);
  const pay=Math.floor((w.gold-before.gold-earned)*paidRatio)+premium;
  if(lit!==-1)post.paid[lit]+=premium;
  inventory(w,made-moved,sparse);
  w.gold+=pay;
  w.total+=pay;
  w.income.away+=pay;
  w.strikes+=hits;
  w.delivered+=moved;
  w.reserve=Math.min(HEAT_LIMIT,w.reserve+moved);
  w.age+=seconds;
  const credit=Math.min(seconds*knobs['bell.fuel'],hits*.8+moved*.1);
  w.charge=Math.min(100,w.charge+credit*(w.choices[2]===0?2:1));

  // Advancing only whole train periods preserves the real saved car position,
  // loaded hopper, queued deliveries, signal and cutover to the final trip.
  if(w.railway) w.railTrips+=periods;
  if(w.journey.active==='city') {
    w.signals+=periods;
    w.journey.jobs+=periods;
  } else if(drake)w.journey.jobs+=flames;
  else if(w.journey.active==='inlet') {
    w.journey.jobs+=Math.floor((w.journey.jobs-before.jobs)*paidRatio);
    const heavy=w.journey.commissions.progress.inlet-before.dives;
    if(heavy)w.journey.stitch('inlet',Math.floor(heavy*paidRatio));
  }
  if(w.yard.working) {
    w.yard.away(seconds,loads,paidRatio);
  } else if (w.yard.aloft) w.yard.flight+=seconds;
  if(w.journey.launches)w.journey.town.away(seconds,loads,paidRatio,w.journey.active);
  return periods;
}

export function sleepShift(w: Foundry, elapsed: number) {
  if(!Number.isFinite(elapsed) || elapsed<2 || (!w.strikes&&!w.levels.ram))return 0;
  const frames=Math.floor(Math.min(SHIFT_LIMIT,elapsed)/STEP);
  const report=beginShift(w,elapsed);
  // An unpowered Hotfoot crew can keep its own bell going, or go quiet
  // after a last burst. Give it several trips to settle before measuring.
  const relay=!w.ramRate && w.relayActive;
  const warmPeriods=w.yard.working?9:relay?6:2;
  const sparse=w.ramRate>0&&!w.choices.length&&w.levels.ram<=2&&w.crew.length<=5&&!w.levels.wheel;
  const samplePeriods=relay?8:sparse?(w.journey.active==='inlet'?7:4):2;
  let periods=Math.floor(frames/tickCount)-warmPeriods-1;
  const before=w.gold, old=w.emit;
  w.emit=()=>{};
  try {
    if(periods<=samplePeriods) ticks(w,frames);
    else {
      ticks(w,warmPeriods*tickCount);
      // A starting ringer can keep two carriers busy for hours. Their
      // route shortens as the pile grows. Sample it at successive depths.
      const stride=sparse?Math.max(1,Math.ceil(periods/8)):periods;
      while(periods>samplePeriods) {
        periods-=samplePeriods;
        periods-=project(w,Math.min(stride,periods),samplePeriods,sparse);
      }
      ticks(w,tickCount*(periods+1)+frames%tickCount);
    }
  } finally { w.emit=old; }
  const earned=w.gold-before;
  report?.(earned);
  return earned;
}
