import type {Foundry} from './world.ts';

export const SHIFT_LIMIT=8*3600;
export const RECEIPT_MIN=120;

// Checkpoints use the same units as the buildings, waiting pile and pending
// island letters. A receipt is a record. Nothing on it can change a balance.
export type ShiftView={
  waiting:number;
  ready:number;
  sections:number[];
  streets:number[];
  letters:number[];
};
export type Receipt={
  seconds:number;
  away:number;
  gold:number;
  delivered:number;
  hits:number;
  trains:number;
  slowest:number;
  dawns:number;
  choices:number[];
  before:ShiftView;
  after:ShiftView;
  read:boolean;
};

function view(w:Foundry):ShiftView{
  const t=w.journey.town;
  return {
    waiting:w.waiting,ready:w.waitingPeaks,
    sections:[0,1,2].map(i=>Math.floor(w.yard.part(i)*100)),
    streets:[0,1,2,3].map(i=>t.level(i)),
    letters:t.post.letters.slice(),
  };
}

export function beginShift(w:Foundry,elapsed:number){
  if(elapsed<RECEIPT_MIN)return;
  const first=view(w);
  const slowest=w.yard.working?w.yard.slowest:-1;
  const {strikes,delivered,railTrips}=w;
  return (earned:number)=>{
    const after=view(w),hits=w.strikes-strikes;
    // Preserve the last working shift when the valley has gone quiet.
    if(!earned&&!hits&&first.waiting===after.waiting&&
      !first.sections.some((v,i)=>v!==after.sections[i])&&
      !first.streets.some((v,i)=>v!==after.streets[i])&&
      !first.letters.some((v,i)=>v!==after.letters[i]))return;
    w.receipt={
      seconds:Math.floor(Math.min(SHIFT_LIMIT,elapsed)),away:Math.floor(elapsed),
      gold:earned,delivered:w.delivered-delivered,hits,trains:w.railTrips-railTrips,
      slowest,dawns:w.dawns,choices:w.choices.slice(),before:first,after,read:false,
    };
  };
}

function count(n:unknown,max=1e25):n is number{
  return typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=max;
}
function vector(values:unknown,length:number,limit:number):values is number[]{
  return Array.isArray(values)&&values.length===length&&values.every(n=>count(n,limit));
}
function readView(raw:unknown,n:number):ShiftView|undefined{
  if(typeof raw!=='object'||!raw)return;
  const {waiting,ready,sections,streets,letters}=raw as ShiftView;
  if(!count(waiting,1e27)||!count(ready,7-n)||!vector(sections,3,100)||!vector(streets,4,5)||!vector(letters,3,1e9))return;
  return {waiting,ready,sections,streets,letters};
}

// An absent or damaged receipt cannot invalidate an otherwise sound save.
export function readReceipt(raw:unknown):Receipt|undefined{
  if(typeof raw!=='object'||!raw)return;
  const {seconds,away,gold,delivered,hits,trains,slowest,dawns,choices,read}=raw as Receipt;
  if(!count(seconds,SHIFT_LIMIT)||seconds<RECEIPT_MIN||!count(away,8.64e12)||
    seconds!==Math.min(away,SHIFT_LIMIT)||!count(gold)||!count(delivered)||!count(hits)||!count(trains)||
    !count(dawns,1e6)||!(slowest===-1||count(slowest,2))||typeof read!=='boolean'||
    !Array.isArray(choices)||choices.length>7||!vector(choices,choices.length,1))return;
  const before=readView((raw as Receipt).before,choices.length);
  const after=readView((raw as Receipt).after,choices.length);
  if(!before||!after||before.ready>after.ready||
    before.streets.some((v,i)=>v>after.streets[i])||before.letters.some((v,i)=>v>after.letters[i])||
    before.sections.some((v,i)=>v>after.sections[i]))return;
  return {seconds,away,gold,delivered,hits,trains,slowest,dawns,choices,before,after,read};
}
