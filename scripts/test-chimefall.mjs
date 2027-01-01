import test from 'node:test';
import assert from 'node:assert/strict';
import { Foundry, STEP, BELL, COLUMNS, FLOOR, MAX_FLYING, PEAL_LAYER } from '../src/prototypes/chimefall/world.ts';
import { giftEffect, price, items, tools, peaks } from '../src/prototypes/chimefall/catalogue.ts';
import { exportSave, importSave, sleepShift } from '../src/prototypes/chimefall/save.ts';
import { SaveStore } from '../src/prototypes/chimefall/storage.ts';
import {Town,crateSize,milestones,stockLimit,towerCost,tripTime} from '../src/prototypes/chimefall/town.ts';

const prefs = () => ({effects:73,music:54,mute:false,reduced:false,toggle:false});
const tick = (w,s) => { for (let i=0; i<Math.round(s/STEP); i++) w.step(); };
const moving = w => w.drops.reduce((s,d)=>s+d.n,0) + w.crew.reduce((s,c)=>s+c.cargo,0) + w.freight + w.hopper + w.journey.cargo;
const mass = w => w.delivered + w.waiting + moving(w);
const burst = w => {const n=w.pealBonus;return w.charge>=100&&w.peal()?n:0;};
function invariant(w) {
  assert.equal(w.waiting,w.pile.reduce((a,b)=>a+b,0));
  assert(w.pile.every(n=>Number.isInteger(n)&&n>=0));
  assert(w.drops.length<=MAX_FLYING);
  assert(w.crew.length===w.levels.porter+w.levels.moth);
  assert(w.drops.every(d=>Number.isFinite(d.x)&&d.n>0));
  assert(w.charge>=0&&w.charge<=100);
  assert(w.hopper>=0&&w.freight>=0&&w.hopper+w.freight<=w.carriage);
  assert(w.total>=w.gold&&w.gold>=0);
}

test('no free cash before physical delivery and no dropped units after a single blow',()=>{
  const w=new Foundry(); tick(w,2);
  assert.equal(w.total,0);
  assert(w.strike()); assert(!w.strike());
  assert.equal(w.drops.length,6); assert.equal(w.gold,0);
  tick(w,.3); assert.equal(w.gold,0); assert.equal(mass(w),6);
  tick(w,14); assert.equal(w.delivered,6); assert.equal(w.gold,6);
  assert.equal(mass(w),6); invariant(w);
});

test('every produced drop survives flight, pile movement, hand sweeps and peals',()=>{
  const w=new Foundry(44); let expected=0;
  for(let i=0;i<3600;i++){
    if(i%100<80) {if(w.strike())expected+=w.shot}
    else w.sweep(BELL);
    expected+=burst(w);
    w.step();
    if(i%37===0){invariant(w);assert.equal(mass(w),expected)}
  }
  tick(w,1);
  assert.equal(mass(w),expected);
});

test('prices escalate, wallets never overdraw, the second shop needs a gift',()=>{
  const w=new Foundry(); assert(!w.buy('porter')); assert(!w.choose(0));
  w.total=w.gold=1e13;
  assert(!w.buy('moth')); assert(w.choose(1));
  for(const item of items){
    while(w.levels[item]<tools[item].limit){
      const old=w.gold, cost=price(w.levels,item);
      assert(w.buy(item)); assert.equal(w.gold,old-cost);
      assert(price(w.levels,item)>cost);
    }
    assert(!w.buy(item));
  }
  invariant(w);
});

test('human input and automatic production continue at a stable cadence',()=>{
  for(const hz of [30,60,120,144]){
    const w=new Foundry(); w.levels.ram=2;
    let accumulator=0;
    for(let i=0;i<hz*30;i++){
      accumulator+=1/hz;
      while(accumulator>=STEP){w.strike();w.step();accumulator-=STEP}
    }
    assert.equal(w.strikes,75+35);
    assert.equal(mass(w),w.strikes*w.shot);
  }
});

test('the train physically scoops drops and the right timing changes payment',()=>{
  const testFare=(boost)=>{
    const w=new Foundry(); w.choices=[1,1];
    w.pile.fill(40);w.waiting=COLUMNS*40;
    const generated=w.waiting;
    let paid=0;
    w.emit=(e,_x,_y,v)=>{if(e==='freight')paid=v;};
    let extra=0;
    while(w.age<11){
      if(boost && w.canSignal && !w.trainBoost){if(w.strike(true,boost===2))extra=w.shot}
      w.step();
    }
    assert.equal(mass(w),generated+extra); invariant(w);
    assert.equal(w.railTrips,1);assert.equal(w.freight,0);
    assert.equal(w.signals,boost?1:0);
    assert(paid>0);
    return paid;
  };
  assert.equal(testFare(1),testFare(0)*2);
  assert.equal(testFare(2),testFare(0)*3.5);
});

test('the freight hopper holds only new landings and empties into passing wagons',()=>{
  const begin=new Foundry(); assert(!begin.toggleGate());
  begin.choices=[1,0];assert(begin.toggleGate());
  begin.strike();tick(begin,1.1);
  assert.equal(begin.hopper,2);
  assert.equal(mass(begin),6);
  assert(begin.toggleGate());assert(!begin.gate);
  begin.strike();tick(begin,1.1);assert.equal(begin.hopper,2);
  const save=importSave(exportSave(begin,prefs()),prefs()).world;
  assert(!save.gate);assert.equal(save.hopper,2);
  tick(save,9);
  assert.equal(save.railTrips,1);assert.equal(save.hopper,0);
  assert(save.lastFare>=4);assert.equal(mass(save),12);invariant(save);
});

test('the hopper never overfills or loses drops under changing rail priorities',()=>{
  const w=new Foundry(37);
  w.choices=[0,0,0,1,1];
  w.levels.ram=25;w.levels.wheel=7;w.levels.flue=5;
  w.levels.magnet=5;
  let generated=0;
  for(let frame=0;frame<4200;frame++) {
    if(frame%217===0)w.toggleGate();
    generated+=burst(w);
    const before=w.strikes;
    if(frame%8===0)w.strike(true,w.canSignal);
    w.step();
    generated+=(w.strikes-before)*w.shot;
    if(frame%30===0){assert.equal(mass(w),generated);invariant(w)}
  }
  assert(w.perfect>=4);
  assert.equal(mass(w),generated);
});

test('a relay pulse travels from furnace to shell and can survive a reload',()=>{
  const w=new Foundry();w.choices=[0];
  w.relay=3;w.crew[0].cargo=3;w.crew[0].x=128;
  w.step();
  assert.equal(w.strikes,0);assert.equal(w.relay,0);assert.equal(w.pulses.length,1);
  assert.equal(w.income.porter,3);tick(w,.2);
  const {world}=importSave(exportSave(w,prefs()),prefs());
  assert.equal(world.pulses.length,1);assert.equal(world.strikes,0);
  tick(world,.26);
  assert.equal(world.strikes,1);
  assert.equal(mass(world),9);
});

test('the ledger reconciles every delivery, away pay and a previous version save',()=>{
  const w=new Foundry();w.choices=[1,0,1,0,1,0];
  w.levels.ram=11;w.levels.moth=3;w.levels.flue=1;
  w.levels.magnet=3;w.levels.wheel=3;
  w.fillCrew();w.toggleGate();
  for (let i=0;i<2400;i++){
    if(i%20===0)w.strike(true,true);
    if(w.charge>=100)w.peal();
    w.step();
  }
  sleepShift(w,120);
  const total=Object.values(w.income).reduce((a,b)=>a+b,0);
  assert.equal(total,w.total);assert(w.income.away>0);
  const raw=exportSave(w,prefs());
  assert.deepEqual(importSave(raw,prefs()).world.income,w.income);
  const old=JSON.parse(raw);delete old.income;
  assert.equal(importSave(JSON.stringify(old),prefs()).world.income.earlier,w.total);
});

test('in-flight saves preserve resources and settings, corrupt data is rejected',()=>{
  const w=new Foundry(); w.choices=[1,1]; w.levels.ram=6;
  tick(w,7.4);w.strike(true,true);
  const before=mass(w),saved=exportSave(w,prefs(),10);
  const values=prefs();values.music=0;
  const {world,time}=importSave(saved,values);
  assert.equal(world.gold,w.gold);assert.equal(mass(world),before);assert.equal(world.freight,w.freight);
  assert.equal(world.trainBoost,w.trainBoost);assert.equal(time,10);assert.equal(values.music,54);
  invariant(world);
  for(const patch of [{total:-1},{choices:[7]},{pile:[]},{crew:[]},{levels:{ram:9999}},{drops:[{x:'f'}]}])
    assert.throws(()=>importSave(JSON.stringify({...JSON.parse(saved),...patch}),prefs()));
  assert.throws(()=>importSave('{',prefs()));
});

test('idle simulation is capped and pays nothing before the bell rings',()=>{
  const w=new Foundry();
  assert.equal(sleepShift(w,12*3600),0);
  w.strike(); const settled=sleepShift(w,900);
  assert.equal(settled,6);
  assert.equal(sleepShift(w,900),0);
  const a=new Foundry(), b=new Foundry();
  for(const g of [a,b]) {g.strike();g.levels.ram=1;}
  const x=sleepShift(a,8*3600), y=sleepShift(b,24*3600);
  assert(x>0);assert.equal(x,y);invariant(a);invariant(b);
});

test('maxed moving scene stays bounded for a full minute',()=>{
  const w=new Foundry();
  for(const key of items)w.levels[key]=tools[key].limit;
  w.fillCrew();w.choices=[1,1,0,1,1,1];
  let expected=0,last=0;
  for(let i=0;i<3600;i++){
    expected+=burst(w);
    w.strike();
    w.step();
    if(w.strikes!==last){
      expected += w.shot*(w.strikes-last+Math.floor(w.strikes/3)-Math.floor(last/3));
      last=w.strikes;
    }
    if(i%60===0){assert.equal(mass(w),expected);invariant(w)}
  }
  assert.equal(mass(w),expected);
});

test('the valley can be completed from a fresh start with either gift path',()=>{
  for(const side of [0,1]) {
    const w=new Foundry();
    for(let i=0;i<60*1600&&!w.won;i++){
      if(!w.levels.ram||i%240<80)w.strike();
      if(w.ready)w.choose(side);
      if(w.charge>=100)w.peal();
      if(i%45===0){
        const cheapest=items.filter((_,j)=>j<4||w.choices.length)
          .sort((a,b)=>price(w.levels,a)-price(w.levels,b))[0];
        w.buy(cheapest);
      }
      w.step();
    }
    assert(w.won);assert.equal(w.choices.length,peaks.length);invariant(w);
  }
});

test('peal quote covers an empty span, full bridge and a rush ending in flight',()=>{
  for (const rush of [0, .8, 1.251, 1.4, 6]) for (const heap of [0, 313]) {
    const w = new Foundry(62);
    w.choices = [1,1,1];
    w.charge = 100;
    w.levels.alloy = 3;
    w.rush = rush;
    w.pile[41] = w.waiting = heap;
    const estimate = w.pealGold;
    assert(w.peal());
    assert.equal(w.gold,0);
    tick(w,1.36);
    assert(w.gold >= estimate);
    if (!rush || rush > 1.3) assert.equal(w.gold,estimate);
    assert.equal(mass(w),heap+w.pealBonus);
    invariant(w);
  }
});

function withCompanion(id) {
  const w = new Foundry();
  w.age = 371;
  assert.equal(w.recast(id), undefined);
  w.total = peaks.at(-1).goal;
  const path = [0,1,id === 'cinder' ? 1 : 0,1,id === 'city' ? 1 : 0,1,0];
  for(const side of path) assert(w.choose(side));
  const next = w.recast(id);
  assert(next);
  assert.equal(next.journey.best,w.age);
  assert.equal(next.journey.active,id);
  assert.equal(next.journey.seen.length,2);
  assert.equal(next.value,2);
  return next;
}

test('visited passes survive recasts and early v1 daylight saves gain the right visitors',()=>{
  const w = withCompanion('cinder');
  w.age = 434;
  w.total = peaks.at(-1).goal;
  for(const side of [1,1,0,0,1,0,0]) assert(w.choose(side));
  assert.equal(w.journey.best,371);
  assert.equal(w.journey.finished,434);
  assert.equal(w.journey.seen.length,4);
  const younger = w.recast('city');
  assert.equal(younger.value,3);
  const saving = JSON.parse(exportSave(w,prefs()));
  delete saving.journey;
  const previous = importSave(JSON.stringify(saving),prefs()).world;
  assert.deepEqual(previous.journey.seen,['inlet','city']);
  assert(previous.recast('inlet'));
  assert.equal(previous.recast('ice'),undefined);
  assert.equal(previous.journey.finished,434);
});

test('tern cargo stays reserved across a reload and only earns at the hatch',()=>{
  const w = withCompanion('inlet');
  w.strikes = 1;
  w.journey.wait = 0;
  w.pile[43] = w.waiting = 60;
  w.step();
  assert.equal(w.journey.cargo,12);
  assert.equal(mass(w),60);
  tick(w,.86);
  assert.equal(w.income.tern,0);
  const copy = importSave(exportSave(w,prefs()),prefs()).world;
  assert.equal(copy.journey.cargo,12);
  tick(copy,.86);
  assert.equal(copy.journey.jobs,1);
  assert.equal(copy.income.tern,12*6*2);
  assert.equal(mass(copy),60);
  invariant(copy);
});

test('a drake and a twin hit multiply on the same strike',()=>{
  const w = withCompanion('cinder');
  w.choices = [1];
  let expected = 0;
  for(let i = 1; i <= 24; i++) {
    w.strike(false);
    expected += w.shot * (i % 3 ? 1 : 2) * (i % 8 ? 1 : 3);
    w.step();
    assert.equal(mass(w),expected);
  }
  assert.equal(w.journey.jobs,3);
  assert.equal(w.strikes,24);
});

test('the moth answers once across a reload without draining a newly filled gauge',()=>{
  const w = withCompanion('ice');
  w.charge = 100;
  assert(w.peal());
  tick(w,1.8);
  const copy = importSave(exportSave(w,prefs()),prefs()).world;
  copy.charge = 100;
  assert(!copy.peal());
  tick(copy,3.6);
  assert.equal(copy.charge,100);
  assert.equal(copy.peals,2);
  assert.equal(copy.journey.jobs,1);
  assert.equal(copy.delivered,2*copy.pealBonus);
  assert.equal(copy.gold,copy.delivered*2*copy.pealPay);
});

test('the owl brings a working railway before Moonrise and leaves room for player timing',()=>{
  const w = withCompanion('city');
  assert(w.railway);
  w.toggleGate();
  tick(w,6.8);
  assert(w.canSignal);
  assert.equal(w.railPay,4);
  assert.equal(w.journey.jobs,1);
  w.strike(true,true);
  assert.equal(w.railPay,7);
  assert.equal(w.rush,9);
  assert.equal(w.perfect,1);
  const copy = importSave(exportSave(w,prefs()),prefs()).world;
  assert.equal(copy.rush,9);
  assert(copy.gate);
  assert(copy.railway);
  tick(copy,14);
  assert.equal(copy.rush,0);
  assert.equal(copy.journey.jobs,2);
});

test('yard work arrives by lift, survives saving on the cable and cannot skip a transfer',()=>{
  const w = new Foundry();
  assert(!w.openYard());assert(!w.launch());assert(!w.hire(0));
  w.gold=w.total=260e6;
  for(let i=0;i<7;i++)w.choose(1);
  assert(w.openYard()); assert(!w.openYard());
  w.yard.receive(5000,'moth');
  tick(w,.81);
  assert.deepEqual(w.yard.built,[0,0,0]);
  assert.equal(w.yard.lifts.length,1);
  const copy=importSave(exportSave(w,prefs()),prefs()).world;
  assert.deepEqual(copy.yard.lifts,w.yard.lifts);
  tick(copy,.95);
  assert.deepEqual(copy.yard.built,[1024,1024,1024]);
  assert.equal(copy.yard.hires[0],0);
  const before=copy.gold;
  assert(copy.hire(0));
  assert.equal(before-copy.gold,8e6);
  assert(!copy.hire(3));
  assert.equal(copy.yard.rate(0),1.5);
  assert(!copy.launch());
  invariant(copy);
});

test('a single smelted fortune is capacity limited. Launch is unique and rewards future crews',()=>{
  const w=new Foundry();
  w.gold=w.total=3e8;
  for(let i=0;i<7;i++)w.choose(0);
  w.openYard();
  w.yard.receive(1e9,'peal');
  tick(w,8);
  const work=w.yard.progress;
  w.yard.away(.2);
  assert(w.yard.progress-work<.02);
  assert(!w.launch());
  tick(w,125);
  assert(w.yard.ready);
  assert(!w.hire(2));
  assert(w.launch());assert(!w.launch());
  const copy=importSave(exportSave(w,prefs()),prefs()).world;
  assert(copy.yard.aloft);
  const next=copy.recast('inlet');
  assert.equal(next.journey.launches,1);
  assert.equal(next.levels.ram,1);
  assert(!next.yard.open);
  sleepShift(next,22);
  assert(next.gold>0);
});

test('the yard accepts ordinary deliveries and long away shifts finish building without launching',()=>{
  const w=new Foundry();
  w.gold=w.total=2e8;
  for(let i=0;i<7;i++)w.choose(1);
  w.openYard();
  w.strike();tick(w,5);
  assert(w.yard.progress>0);
  assert(w.hire(0));
  for(let i=0;i<15;i++)assert(w.buy('ram'));
  sleepShift(w,3600);
  assert(w.yard.working,'Two small baskets must not fill the yard in an hour');
  for(let i=0;i<6;i++)assert(w.buy('porter'));
  for(let i=0;i<3;i++)assert(w.buy('basket'));
  sleepShift(w,3600*5);
  assert(w.yard.ready);
  assert(!w.yard.aloft);
  assert.equal(w.journey.launches,0);
  invariant(w);
});

function simulatedStores(t,local,session) {
  const before=globalThis.window;
  const container=(raw,full)=>({
    getItem:()=>raw,
    setItem:(_key,data)=>{if(full)throw Error('Quota exceeded');raw=data;},
  });
  globalThis.window={localStorage:container(local,true),sessionStorage:container(session,false)};
  t.after(()=>{if(before===undefined)delete globalThis.window;else globalThis.window=before;});
}

test('a quota-limited readable device save loses to the more recent tab checkpoint',t=>{
  const w=new Foundry();
  const old=exportSave(w,{...prefs(),music:95,toggle:true},1100);
  simulatedStores(t,old,old);
  w.strike();tick(w,5);w.strike();
  const store=new SaveStore();
  store.write(w,{...prefs(),effects:25,mute:true});
  assert.equal(store.state,'tab');
  const reader=new SaveStore(),settings=prefs();
  const checkpoint=reader.read(settings);
  assert.equal(reader.slot,'sessionStorage');
  assert.equal(reader.state,'tab');
  assert.deepEqual(settings,{...prefs(),effects:25,mute:true});
  assert.equal(checkpoint.world.total,w.total);
  assert.equal(checkpoint.world.hand,w.hand);
  assert(!checkpoint.world.strike(),'A reload must not allow an instant extra strike');
});

test('a newer reset beats older earnings and does not inherit stale settings',t=>{
  const older=new Foundry();
  older.strike();tick(older,10);
  const reset=JSON.parse(exportSave(new Foundry(),{...prefs(),mute:true},3200));
  delete reset.settings.music;
  simulatedStores(t,exportSave(older,{...prefs(),music:0},3100),JSON.stringify(reset));
  const settings=prefs();
  const store=new SaveStore();
  const saved=store.read(settings);
  assert.equal(saved.world.age,0);
  assert.equal(saved.world.total,0);
  assert.equal(saved.time,3200);
  assert.equal(settings.music,54);
  assert.equal(settings.mute,true);
  assert.equal(store.slot,'sessionStorage');
});

test('a damaged newer save cannot displace a valid copy in either direction',t=>{
  const w=new Foundry();
  w.strike();
  const ok=exportSave(w,prefs(),1200);
  const bad=JSON.stringify({...JSON.parse(ok),now:4400,settings:{mute:true},pile:[-1]});
  simulatedStores(t,bad,ok);
  const settings=prefs(),reader=new SaveStore();
  assert.equal(reader.read(settings).time,1200);
  assert.equal(reader.slot,'sessionStorage');
  assert.equal(reader.state,'tab');
  [window.localStorage,window.sessionStorage]=[window.sessionStorage,window.localStorage];
  assert.equal(reader.read(settings).time,1200);
  assert.equal(reader.state,'local');
  assert.equal(reader.slot,'localStorage');
  assert.equal(settings.mute,false);
});

test('active gifts are reflected in basket, flywheel and train previews',()=>{
  const w=new Foundry();
  w.choices=[1,1,1,1];
  w.levels.basket=8;
  w.levels.wheel=6;
  w.gold=w.total=500e6;
  assert.equal(tools.basket.benefit(8,w.choices),'Carry 60 drops per trip');
  assert.equal(tools.wheel.benefit(6,w.choices),'+4 drops per strike');
  const next=w.previewCarriage('basket');
  assert(w.buy('basket'));
  assert.equal(w.load,60);
  assert.equal(w.carriage,next);
  const previous=w.shot;
  assert(w.buy('wheel'));
  assert.equal(w.shot-previous,4);
  const afterRam=w.previewCarriage('ram');
  assert(w.buy('ram'));
  assert.equal(w.carriage,afterRam);
});

test('an ember pays a premium on one hot drop and pairs cast a real surplus on an empty bridge',()=>{
  for (const [waiting,reserve] of [[180,4],[10,10],[0,139],[3,37]]) {
    const w=new Foundry();
    w.strikes=10;w.choices=[1,1,1];w.charge=100;
    w.reserve=w.delivered=reserve;
    w.waiting=w.pile[17]=waiting;
    const extra=w.shot*6+Math.floor(Math.max(0,reserve-waiting)/2);
    assert.equal(w.pealBonus,extra);
    const expected=waiting+3*Math.min(waiting,reserve)+4*extra;
    assert.equal(w.pealGold,expected);
    assert(w.peal());
    assert.equal(w.waiting,0);
    assert.equal(w.reserve,0);
    const copy=importSave(exportSave(w,prefs()),prefs()).world;
    tick(copy,1.3);
    assert.equal(copy.income.peal,expected);
    assert.equal(copy.reserve,0,'Peals do not fund themselves');
    assert.equal(copy.delivered,waiting+reserve+extra);
    invariant(copy);
  }
});

test('an ordinary haul never reduces total income in a peal at fixed value',()=>{
  for(const gift of [0,1]) {
    const w=new Foundry();w.choices=[1,1,gift];
    let last=0;
    for(let delivered=0;delivered<=160;delivered++){
      w.waiting=160-delivered;
      w.reserve=delivered;
      const end=delivered+w.pealGold;
      assert(end>=last);
      last=end;
    }
  }
});

test('late staff arrive in complete teams at the displayed combined price',()=>{
  const w=new Foundry();
  w.gold=w.total=1e9;w.choices=[1];
  for(const [key,n,step] of [['porter',8,3],['moth',6,2]]) {
    while(w.levels[key]<n)w.buy(key);
    const before=w.gold;
    const expected=Array.from({length:step},(_,i)=>Math.ceil(tools[key].cost*tools[key].growth**(n+i-tools[key].initial))).reduce((s,v)=>s+v,0);
    assert.equal(price(w.levels,key),expected);
    assert(w.buy(key));
    assert.equal(w.levels[key],n+step);
    assert.equal(before-w.gold,expected);
    invariant(w);
  }
});

test('no paid upgrade is offered when the final parts are already on the cable',()=>{
  const w=new Foundry();
  w.gold=w.total=1e9;
  for(let i=0;i<7;i++)w.choose(1);
  w.openYard();
  w.hire(2);w.hire(2);
  w.yard.built[2]=130000-2470;
  w.yard.receive(5000,'auto');
  tick(w,1.45);
  assert(w.yard.onLift(2)>=2470);
  assert.equal(w.yard.price(2),Infinity);
  const before=w.gold;
  assert(!w.hire(2));
  assert.equal(w.gold,before);
  assert.notEqual(w.yard.slowest,2);
  tick(w,1.05);
  assert.equal(w.yard.part(2),1);
});

function lateSnapshot(gifts){
  const w=new Foundry(8921);
  w.choices=gifts;
  items.forEach((key,index)=>{w.levels[key]=[44,31,10,8,14,7,6,6][index]});
  w.fillCrew();w.toggleGate();
  for(let i=0;i<1200;i++){ w.strike(true,w.canSignal);w.step(); }
  if(w.charge>=100)w.peal();
  return exportSave(w,prefs(),1000);
}

test('an uninterrupted minute matches the same minute away and ten six-second sessions across reloads',()=>{
  const totals=[];
  for(const path of ['100110','100111','100010']) {
    const raw=lateSnapshot([...path].map(Number));
    const load=()=>importSave(raw,prefs()).world;
    const visible=load(),unseen=load();let split=load();
    tick(visible,60);
    const old=unseen.total;
    const gain=sleepShift(unseen,60);
    totals.push(gain);
    for(let i=0;i<10;i++) {
      sleepShift(split,6);
      split=importSave(exportSave(split,prefs(),1000),prefs()).world;
    }
    assert.equal(visible.total-old,gain);
    assert.equal(split.total,visible.total);
    assert.equal(split.hopper,visible.hopper);
    assert.equal(split.freight,visible.freight);
    assert.equal(split.waiting,visible.waiting);
    assert.equal(split.strikes,visible.strikes);
    assert.equal(split.charge,visible.charge);
    assert.equal(split.peals,1);
    assert.deepEqual(split.income,visible.income);
  }
  assert(totals[0]>totals[1],'Eternal fire should retain this working build’s lead');
});

test('projected shifts preserve unhauled production and the train phase without extra peals',()=>{
  for(const w of [new Foundry(),importSave(lateSnapshot([1,0,0,1,1,0]),prefs()).world]) {
    if(!w.strikes){w.choices=[1,1,1,1,0,1];w.levels.ram=28;w.levels.wheel=8;w.toggleGate();}
    const initial=mass(w),peals=w.peals,hits=w.strikes,phase=w.railTime;
    sleepShift(w,28800);
    const extra=Math.floor(w.strikes/3)-Math.floor(hits/3);
    assert.equal(mass(w),initial+(w.strikes-hits+extra)*w.shot);
    assert.equal(w.peals,peals);
    assert(Math.abs(w.railTime-(phase+28800)%13)<.001);
    if(w.levels.porter===2)assert(w.waiting>1e6);
    invariant(w);
  }
});

test('closing a hidden foundry keeps its last live timestamp and full away pay',t=>{
  simulatedStores(t,null,null);
  [window.localStorage,window.sessionStorage]=[window.sessionStorage,window.localStorage];
  let clock=1830000000000;
  t.mock.method(Date,'now',()=>clock);
  const w=new Foundry(),store=new SaveStore();
  for(let i=0;i<300;i++){w.strike();w.step()}
  assert(w.buy('ram'));
  store.read(prefs());store.write(w,prefs());
  const old=window.localStorage.getItem('chimefall.v1');
  clock+=3600_000;
  store.write(w,prefs());
  const loaded=new SaveStore().read(prefs());
  assert.equal(loaded.time,clock-3600_000);
  const gold=sleepShift(loaded.world,(clock-loaded.time)/1000);
  assert.equal(gold,sleepShift(importSave(old,prefs()).world,3600));
  assert(gold>7000);
});

test('stale tabs adopt newer work and deliberate reset or import can still replace it',t=>{
  simulatedStores(t,null,null);
  [window.localStorage,window.sessionStorage]=[window.sessionStorage,window.localStorage];
  const first=new SaveStore(),second=new SaveStore();
  const morning=new Foundry();
  morning.strike();tick(morning,2);
  first.write(morning,prefs());
  const older=second.read(prefs()).world;
  tick(morning,30);morning.strike();tick(morning,5);
  first.write(morning,{...prefs(),mute:true});
  tick(older,4);
  const settings=prefs();
  const update=second.write(older,settings);
  assert.equal(update.world.gold,morning.gold);
  assert.equal(settings.mute,true);
  assert.equal(new SaveStore().read(prefs()).world.age,morning.age);
  first.write(new Foundry(),prefs(),true);
  assert.equal(second.newer(settings).world.age,0);
  tick(older,5);
  second.write(older,settings,true);
  assert.equal(new SaveStore().read(prefs()).world.age,older.age);
});

test('a self-powered Hotfoot relay works away while a short-lived spark goes quiet',()=>{
  const start=(strong)=>{
    const w=new Foundry(8921);
    w.levels.porter=strong?14:2;
    w.levels.alloy=3;
    w.levels.wheel=strong?4:0;
    w.levels.basket=strong?0:7;
    w.choices=[0,0];w.fillCrew();
    w.strikes=12;w.pulses=[.96,0];
    w.waiting=w.pile[25]=160;
    return w;
  };
  for(const strong of [true,false]) {
    const live=start(strong),away=start(strong),allNight=start(strong);
    assert(live.relayActive);
    const before=mass(live),hits=live.strikes;
    tick(live,600);
    sleepShift(away,600);sleepShift(allNight,28800);
    assert.equal(mass(away),before+(away.strikes-hits)*away.shot);
    assert.equal(mass(allNight),before+(allNight.strikes-hits)*allNight.shot);
    assert.equal(allNight.peals,0);
    if(strong) {
      assert(live.strikes>1000);assert(away.relayActive);
      assert(Math.abs(live.gold-away.gold)<live.gold*.12);
      assert(allNight.gold>away.gold*35);
    } else {
      assert(!live.relayActive);assert(!away.relayActive);
      assert.equal(away.gold,live.gold);
      assert.equal(allNight.gold,live.gold);
    }
  }
});

test('the shipyard clock stops when the last load lands even during a long absence',()=>{
  const raw=lateSnapshot([1,0,0,1,1,0,0]);
  const live=importSave(raw,prefs()).world;
  live.openYard();
  while(live.yard.working && live.yard.age<500)live.step();
  assert(live.yard.ready);
  for(const seconds of [600,28800]) {
    const dormant=importSave(raw,prefs()).world;
    dormant.openYard();sleepShift(dormant,seconds);
    assert(dormant.yard.ready);
    assert(Math.abs(live.yard.age-dormant.yard.age)<4);
    assert.equal(dormant.journey.launches,0);
    assert(dormant.age>=seconds);
  }
});

test('every companion logs a separate fastest start-to-ready time, retained on recast and reload',()=>{
  const first=new Foundry();
  first.age=5;
  first.gold=first.total=2e8;
  for(let i=0;i<7;i++)first.choose(0);
  first.openYard();first.yard.phase='ready';first.yard.age=3;
  assert(first.launch());
  assert.equal(first.journey.flightBest,8);
  let w=first;
  for (const [who,when,record] of [['ice',120,true],['ice',150,false],['inlet',160,true],['ice',114,true]]) {
    w=w.recast(who);
    w.age=when-50;w.total=w.gold=2e8;
    for(let i=0;i<7;i++)w.choose(0);
    assert(w.openYard());w.yard.age=50;
    w.yard.built=[154000,171000,130000];w.yard.phase='ready';
    tick(w,11);
    assert(w.launch());
    assert.equal(w.journey.flightRecord,record);
    assert(!w.launch());
    w=importSave(exportSave(w,prefs()),prefs()).world;
    assert.equal(w.journey.flightBest,record?when:120);
    assert.equal(w.journey.flightTimes.crew,8);
  }
  assert.equal(w.journey.launches,5);
  assert.equal(w.journey.flightTimes.ice,114);
  assert.equal(w.journey.flightTimes.inlet,160);
});

test('queued peaks wait for the player and choosing each one fills a separate peal',()=>{
  const w=new Foundry();
  for(let i=0;i<300;i++){w.strike();w.step()}
  assert(w.buy('ram'));
  sleepShift(w,3600);
  assert.equal(w.waitingPeaks,2);
  const total=w.total;
  assert(w.choose(1));assert.equal(w.waitingPeaks,1);
  assert.equal(w.total,total);assert.equal(w.charge,100);
  assert(w.peal());tick(w,2);
  assert(w.choose(0));assert.equal(w.waitingPeaks,0);
  assert.equal(w.charge,100);
  sleepShift(w,28800);
  assert(w.full);assert.equal(w.reserve,24000);
  assert.equal(w.choices.length,2);
  assert(w.peal());assert(!w.full);
});

test('a companion can earn colors only after launch and on its own qualifying work',()=>{
  const drake=withCompanion('cinder');
  for(let n=1;n<=8;n++)drake.strike(false);
  assert.equal(drake.journey.commissions.progress.cinder,0);
  drake.journey.launches=1;
  for(let n=1;n<=8;n++)drake.strike(false);
  assert.equal(drake.journey.commissions.progress.cinder,0,'Automatic drake hits are ordinary production');
  for(let n=1;n<=7;n++)drake.strike(false);
  assert(drake.strike(true,true));
  assert.equal(drake.journey.commissions.progress.cinder,1);
  assert(!drake.journey.stitch('city'));
  assert(!drake.journey.commissions.wear('cinder'));

  const tern=withCompanion('inlet');
  tern.journey.launches=1;tern.levels.basket=3;tern.strikes=1;
  tern.waiting=tern.pile[38]=23;tern.journey.wait=0;
  tick(tern,1.8);
  assert.equal(tern.journey.commissions.progress.inlet,0);
  tern.waiting=tern.pile[38]=24;tern.journey.wait=0;
  tick(tern,1);
  const home=importSave(exportSave(tern,prefs()),prefs()).world;
  assert.equal(home.journey.commissions.progress.inlet,0);
  tick(home,1);
  assert.equal(home.journey.commissions.progress.inlet,1);
  tick(home,2);
  assert.equal(home.journey.commissions.progress.inlet,1);

  const moth=withCompanion('ice');
  moth.journey.launches=1;moth.charge=100;
  assert(moth.peal());moth.journey.echo=STEP;
  moth.waiting=moth.pile[18]=63;moth.step();
  assert.equal(moth.journey.commissions.progress.ice,0);
  tick(moth,2);moth.charge=100;assert(moth.peal());
  moth.journey.echo=STEP;moth.waiting=moth.pile[18]=64;moth.step();
  assert.equal(moth.journey.commissions.progress.ice,1);
});

test('only a perfect signal and a half-full paid train earn the owl’s colors',()=>{
  const w=withCompanion('city');
  w.journey.launches=1;
  for(const [boost,n,expected] of [[1,44,0],[2,26,0],[2,27,1]]) {
    w.railTime=10.51;w.freight=n;w.trainBoost=boost;
    for(let i=0;i<120 && w.freight;i++)w.step();
    assert.equal(w.freight,0);
    assert.equal(w.journey.commissions.progress.city,expected);
  }
});

test('unfinished stitches, earned artwork and equipped colors survive every recast separately',()=>{
  const w=withCompanion('cinder');
  w.journey.launches=1;
  w.total=w.gold=2e8;
  for(const side of [0,0,0,0,1,1,0])w.choose(side);
  const before=[w.gold,w.total,w.age,w.value];
  assert(w.journey.stitch('cinder',11));
  assert.equal(w.journey.commissions.progress.cinder,10);
  assert.equal(w.journey.commissions.newest,'cinder');
  assert.equal(w.journey.commissions.flying,undefined);
  assert(!w.journey.stitch('cinder'));
  assert(w.journey.commissions.wear('cinder'));
  assert(!w.journey.commissions.wear('city'));
  assert.deepEqual([w.gold,w.total,w.age,w.value],before);
  const city=w.recast('city');
  city.journey.stitch('city',2);
  const copy=importSave(exportSave(city,prefs()),prefs()).world;
  assert.equal(copy.journey.commissions.flying,'cinder');
  assert.equal(copy.journey.commissions.progress.city,2);
  assert.equal(copy.journey.commissions.newest,undefined);
  assert(copy.journey.commissions.wear());
  assert.equal(copy.journey.commissions.flying,undefined);
  assert(copy.journey.commissions.earned('cinder'));
  const damaged=JSON.parse(exportSave(copy,prefs()));
  damaged.journey.commissions={progress:{inlet:-3,ice:999,cinder:10},flying:'city'};
  const clean=importSave(JSON.stringify(damaged),prefs()).world.journey.commissions;
  assert(!clean.flying);assert.equal(clean.progress.ice,0);assert.equal(clean.progress.inlet,0);
  assert.equal(clean.progress.cinder,10);
});

test('the complete fleet can depart again without another recorded flight, spent gold or work',()=>{
  const w=withCompanion('cinder');
  w.journey.launches=1;
  w.gold=w.total=2e8;
  for(const side of [0,0,0,0,1,1,0])w.choose(side);
  w.journey.commissions.add('inlet',8);
  w.journey.commissions.add('ice',6);
  w.journey.commissions.add('city',5);
  assert(!w.journey.commissions.complete);
  w.journey.stitch('cinder',10);
  assert(w.journey.commissions.complete);
  assert(!w.replayFlight());
  w.openYard();w.yard.age=67;w.yard.phase='ready';w.yard.built=[154000,171000,130000];
  const fx=[];
  w.emit=(event,x,y,power)=>{if(event==='launch')fx.push(power)};
  assert(w.launch());
  assert.equal(w.journey.launches,2);
  assert(!w.replayFlight());
  tick(w,14.1);
  const snapshot=exportSave(w,prefs(),1);
  assert(w.canReplay);
  assert(w.replayFlight());
  const old=JSON.parse(snapshot);old.yard.flight=0;
  assert.deepEqual(JSON.parse(exportSave(w,prefs(),1)),old);
  assert.deepEqual(fx,[2,2]);
  assert(!w.canReplay);
  assert(!w.launch());
});


import { Atlas, Voyage, supplies } from '../src/prototypes/chimefall/voyage.ts';

test('only a delivered parcel can enter the rigging, then a completed lantern advances the voyage',()=>{
  const v=new Voyage(0);
  const made=[0,0,0];
  v.cue=(key,side)=>{if(key==='glass'||key==='flame')made[side]++};
  assert(!v.send(-1));assert(!v.send(3));
  assert(v.ring());assert(!v.ring());
  while(!v.parcels.length)v.step(STEP);
  assert.equal(v.stock[0],0);
  assert.equal(v.parcels[0].side,0);
  assert.equal(v.lit,0);
  assert(v.send(2));assert.equal(v.at(2),0);
  while(!v.fitting)v.step(STEP);
  assert.equal(v.lit,0);
  assert.equal(v.stock[0]+v.inTransit(0),made[0]-2);
  assert.equal(v.stock[2]+v.inTransit(2),made[2]-1);
  assert(v.send(1));
  while(v.lit<1)v.step(STEP);
  assert(v.time<7);assert(v.time>2);
});

test('the three voyages can finish without steering and preserve bests on a repeat trip',()=>{
  const atlas=new Atlas();
  assert(!atlas.board(1));assert(!atlas.board(2));assert(!atlas.board(7));
  for(let i=0;i<3;i++){
    const v=atlas.board(i);
    assert.equal(atlas.board(i),v);
    assert(!atlas.finish(v));
    for(let frame=0;frame<60*320&&!v.done;frame++)v.step(STEP);
    assert(v.done);assert(atlas.finish(v));assert(!atlas.finish(v));
    assert.equal(v.lit,v.target);
    assert(!v.ring());assert(!v.send(2));
    const time=v.time;
    v.step(STEP);assert.equal(v.time,time);
    assert.equal(atlas.board(i).lit,0);
    assert.equal(atlas.best[i],time);
  }
  assert.equal(atlas.count,3);
});

test('lightning and blossoms reward matching the helpers to active jobs',()=>{
  const storm=new Voyage(1),orchard=new Voyage(2);
  storm.send(storm.nextBolt);orchard.send(0);
  for(let i=0;i<60*60;i++){
    if(storm.untilBolt<1.4)storm.send(storm.nextBolt);
    storm.step(STEP);
    if(orchard.flowers&1)orchard.send(orchard.flowers&4?1:2);
    else orchard.send(0);
    orchard.step(STEP);
  }
  assert.equal(storm.gifts,8);
  assert(orchard.gifts>=3);
  assert(orchard.lit>orchard.gifts);
});

test('voyage controls, crew transit and parts persist independently of a recast or an away shift',()=>{
  const w=withCompanion('city');
  w.journey.launches=1; w.total=w.gold=2e8;
  for(const side of [1,0,1,1,0,1,0])w.choose(side);
  const v=w.journey.atlas.board(0);
  while(!v.parcels.length)v.step(STEP);
  v.ring();v.send(2);v.step(STEP);
  const body=JSON.stringify(v);
  const copy=importSave(exportSave(w,prefs()),prefs()).world;
  assert.equal(JSON.stringify(copy.journey.atlas.board(0)),body);
  sleepShift(copy,500);
  assert.equal(JSON.stringify(copy.journey.atlas.board(0)),body);
  const next=copy.recast('city');
  assert.equal(JSON.stringify(next.journey.atlas.board(0)),body);
  assert(next.journey.atlas.board(0)!==v);
  const broken=JSON.parse(exportSave(copy,prefs()));
  broken.journey.atlas.runs[0]={hands:[8,null],stock:[1e12,0,-1],work:[3],parcels:Array(58).fill({side:2,time:-2})};
  broken.journey.atlas.best=[0,37,83];
  const clean=importSave(JSON.stringify(broken),prefs()).world.journey.atlas;
  assert.deepEqual(clean.best,[0,0,0]);
  assert.equal(clean.board(0).parcels.length,supplies);
  assert(!clean.board(2));
});

test('a flower lantern crossing a port boundary waits for the previous island to light',()=>{
  const v=new Voyage(2);
  v.restore({time:42,lit:5,focus:1,hands:[1,1],work:[0,.999,0],flowers:5,fitting:true});
  v.step(STEP);
  assert.equal(v.lit,7);
  assert.equal(v.gifts,1);
  const [ordinary,flower]=v.outgoing;
  assert.equal(ordinary.number,6);
  assert.equal(flower.number,7);
  assert.equal(v.depart(ordinary),v.time);
  assert(v.depart(flower)>v.depart(ordinary)+1);
  const copy=new Voyage(2);
  copy.restore(JSON.parse(JSON.stringify(v)));
  assert.equal(copy.depart(copy.outgoing[1]),v.depart(flower));
});

test('a lantern crew sees when all the missing supplies are on the wire',()=>{
  const v=new Voyage(0);
  v.restore({time:3,stock:[2,0,0],parcels:[{side:2,time:.3}]});
  assert(v.awaitingDelivery);
  for(let i=0;i<30;i++)v.step(STEP);
  assert(v.fitting);
  assert(!v.awaitingDelivery);
});

test('gift estimates follow purchased tools without changing the pending choice',()=>{
  const w=new Foundry();
  w.choices=[0];w.levels.basket=8;w.levels.magnet=4;w.levels.wheel=6;
  assert.match(giftEffect(w,0),/69 drops/);
  assert.match(giftEffect(w,1),/27 to 54 drops/);
  assert.deepEqual(w.choices,[0]);
  w.choices=[1,0,0];
  assert.match(giftEffect(w,0),/24% to 49%/);
  assert.match(giftEffect(w,1),/18 to 36 drops/);
  w.choices=[1,0,1,1,1];
  w.levels.ram=17;
  assert.match(giftEffect(w,1),/20.0 blows/);
  assert.equal(w.ramRate,10);
});

import { Score } from '../src/prototypes/chimefall/score.ts';

test('soundtrack crossfades reverse continuously, retire muted tracks and abort cleanly',async()=>{
  const originalWindow=globalThis.window,originalAudio=globalThis.Audio;
  const timers=new Map(),players=[],gains=[];
  let clock=0;
  globalThis.window={
    clearTimeout(id){timers.delete(id)},
    setTimeout(fn){timers.set(++clock,fn);return clock},
  };
  globalThis.Audio=class {
    constructor(src){this.src=src;this.paused=true;players.push(this)}
    play(){this.paused=false;return Promise.resolve()}
    pause(){this.paused=true}
    removeAttribute(){delete this.src}
    load(){}
  };
  const ctx={
    currentTime:0,
    createMediaElementSource(){return {connect(g){return g}}},
    createGain(){
      const param={value:0,first:0,cancelScheduledValues(){},setValueAtTime(v){this.first=this.value=v},
        linearRampToValueAtTime(v){this.value=v}};
      gains.push(param);
      return {gain:param,connect(){},disconnect(){}};
    },
  };
  try{
    const controller=new AbortController();
    const music=new Score(controller.signal,ctx,{},'nightshift','lantern');
    music.play(false);await Promise.resolve();
    assert.equal(players.length,1);
    assert.equal(gains[0].value,1);
    music.play(true);await Promise.resolve();
    assert.equal(players[1].src,'lantern');
    assert.equal(gains[0].value,0);
    assert.equal(gains[1].value,1);
    ctx.currentTime=.71;
    music.play(false);await Promise.resolve();
    assert(Math.abs(gains[0].first-Math.SQRT1_2)<.001);
    assert(Math.abs(gains[1].first-Math.SQRT1_2)<.001);
    assert.equal(gains[0].value,1);
    assert.equal(gains[1].value,0);
    for(const fn of timers.values())fn();
    assert(!players[0].paused&&players[1].paused);
    music.play(true);music.pause();await Promise.resolve();
    assert(players.every(p=>p.paused));
    music.play(true);await Promise.resolve();
    assert(players[0].paused&&!players[1].paused);
    controller.abort();
    assert(players.every(p=>p.paused&&!p.src));
    assert.equal(timers.size,0);
  } finally {
    if(originalWindow===undefined)delete globalThis.window;else globalThis.window=originalWindow;
    if(originalAudio===undefined)delete globalThis.Audio;else globalThis.Audio=originalAudio;
  }
});

test('each purchase comes from its own workstation and a group joins in order',()=>{
  const w=new Foundry();
  w.choices=[0];w.total=w.gold=1e12;
  const sites=[];
  w.emit=(key,x,y,power)=>{if(key==='buy')sites.push([items[power-1],x,y])};
  for(const item of ['wheel','magnet','moth','flue','ram','ram','ram'])assert(w.buy(item));
  assert.deepEqual(sites.slice(0,4),[['wheel',88,145],['magnet',139,101],['moth',104,111],['flue',307,137]]);
  assert(sites[4][1]<sites[5][1]&&sites[5][1]<sites[6][1]);
  while(w.levels.porter<8)assert(w.buy('porter'));
  assert(w.buy('porter'));
  tick(w,.1);
  assert.equal(w.arrival('porter',7),1);
  assert(w.arrival('porter',8)>w.arrival('porter',9));
  assert.equal(w.arrival('porter',10),0);
  tick(w,.7);
  assert.equal(w.arrival('porter',10),1);
});

test('Bellwick waits for one order and never redirects a train in flight',()=>{
  const t=new Town();
  t.visit('inlet');t.visit('ice');
  t.receive(crateSize*40,'rail');
  t.step(40);
  assert(!t.started&&!t.crates&&!t.bells);
  assert(!t.send(-1)&&!t.send(1)&&!t.send(4)&&t.send(0));
  t.step(.18);
  assert.equal(t.bound,0);assert.equal(t.crates,4);
  assert(!t.ring());
  assert(t.send(2));
  t.step(2.8);
  assert(t.ring()&&!t.ring());
  const copy=new Town();
  copy.restore(JSON.parse(JSON.stringify(t)),['inlet','ice'],true);
  assert.deepEqual(copy,t);
  copy.step(tripTime-2.98);
  assert.equal(copy.built[0],8);
  assert.equal(copy.built[2],0);
  assert(!copy.ring());
  copy.step(tripTime,'ice');
  assert.equal(copy.built[2],5);
  const before=copy.stock;
  copy.receive(205,'magnet');
  copy.receive(3,'porter');
  assert.equal(copy.stock-before,413);
  assert.equal(copy.trips,2);
});

test('Bellwick restores older flights, keeps visit ranks and guards unseen streets',()=>{
  const w=new Foundry();
  w.total=w.gold=2e9;
  for(const side of [0,0,0,0,1,1,0])assert(w.choose(side));
  assert.deepEqual(w.journey.town.visits,[1,0,0,1]);
  w.journey.launch(120);
  const old=JSON.parse(exportSave(w,prefs()));
  delete old.journey.town;
  const restored=importSave(JSON.stringify(old),prefs()).world;
  assert.deepEqual(restored.journey.town.visits,[1,0,0,1]);
  assert(!restored.journey.town.started);
  old.journey.town={visits:[0,40,-1,1],built:[2,360,360,-9],stock:5e22,priority:1,bound:1,crates:9,shift:-2};
  const t=importSave(JSON.stringify(old),prefs()).world.journey.town;
  assert.deepEqual(t.built,[2,0,0,0]);
  assert.deepEqual(t.visits,[1,0,0,1]);
  assert.equal(t.store,stockLimit);
  assert(!t.started&&!t.crates&&!t.bells);
  const next=restored.recast('inlet');
  next.total=next.gold=2e9;
  for(const side of [0,1,0,1,0,1,0])assert(next.choose(side));
  assert.deepEqual(next.journey.town.visits,[2,0,1,1]);
  const newest=importSave(exportSave(next,prefs()),prefs()).world;
  assert.deepEqual(newest.journey.town.visits,[2,0,1,1]);
  assert.equal(newest.journey.town.capacity(0,'inlet'),6);
});

test('Bellwick overnight shipments fill open streets without taking a single coin',()=>{
  const raw=lateSnapshot([1,0,1,0,1,0]);
  const load=()=>{
    const w=importSave(raw,prefs()).world;
    w.journey.launch(100);
    return w;
  };
  const w=load(),ordinary=load();
  w.journey.town.send(3);
  tick(w,75);tick(ordinary,75);
  assert.equal(w.gold,ordinary.gold);
  assert.equal(w.delivered,ordinary.delivered);
  assert.equal(w.journey.town.level(3),2);
  // An empty store sends the first crate as soon as it is packed.
  assert.equal(w.journey.town.built[3],1+4*(Math.floor(75/tripTime)-1));
  const copy=importSave(exportSave(w,prefs()),prefs()).world;
  tick(copy,600);sleepShift(w,600);
  assert(Math.abs(copy.journey.town.built[1]-w.journey.town.built[1])<=5);
  assert.equal(w.journey.town.built[3],towerCost);
  assert.equal(w.journey.town.level(3),milestones.length);
  sleepShift(w,8*3600);
  const t=w.journey.town;
  assert.deepEqual(t.built,[0,towerCost,0,towerCost]);
  assert.equal(t.next,-1);assert(!t.canRing);assert(!t.complete);
  t.visit('ice');t.visit('inlet');
  sleepShift(w,8*3600);
  assert(t.complete);
  assert.equal(t.store,stockLimit);
  assert(!t.crates);
});

test('Bellwick keeps a signalled load and a new street order across a recast',()=>{
  const w=new Foundry();
  w.total=w.gold=2e9;
  for(const side of [0,0,1,0,0,1,1])assert(w.choose(side));
  w.journey.launch(100);
  const t=w.journey.town;
  assert(t.send(1));
  t.receive(crateSize*40,'peal');
  tick(w,3);
  assert(t.ring()&&t.send(2));
  const fresh=w.recast('cinder');
  assert.deepEqual(fresh.journey.town,t);
  tick(fresh,3.6);
  assert.equal(fresh.journey.town.built[1],8);
  assert.equal(fresh.journey.town.bound,2);
  assert(!t.built[1]);
});

test('a drag from bronze to gold starts instantly at the closest occupied slot',()=>{
  const w=new Foundry();
  w.pile[21]=21;w.pile[30]=7;w.pile[36]=100;
  w.waiting=128;
  const picks=[],top=162-w.height(30);
  w.emit=(event,x,y,n)=>{if(event==='sweep')picks.push({x,y,n});};
  assert(w.strike());
  const hand=w.hand;
  const total=mass(w);
  assert(w.sweep(220));
  assert.deepEqual(picks,[{x:219,y:top,n:5}]);
  assert.equal(w.pile[30],2);
  assert.equal(w.pile[36],100);
  assert.equal(w.hand,hand);
  assert(!w.sweep(220));
  assert(!w.strike());
  assert.equal(mass(w),total);
  tick(w,7/60);
  assert(!w.sweep(220));
  w.step();
  assert(w.sweep(220));
  assert(!w.strike());
  assert.equal(mass(w),total);
  invariant(w);
});

test('a mid-scoop save preserves both cooldowns and accepts files from before separate tools',()=>{
  const w=new Foundry();
  w.pile[42]=70;w.waiting=70;
  assert(w.sweep(BELL));
  assert(w.strike());
  const data=exportSave(w,prefs());
  const copy=importSave(data,prefs()).world;
  assert.equal(copy.hand,w.hand);
  assert.equal(copy.scoop,w.scoop);
  assert(!copy.sweep(BELL));
  assert(copy.sweep(BELL,true));
  assert(!copy.sweep(BELL));
  assert.equal(mass(copy),mass(w));
  const old=JSON.parse(data);
  delete old.scoop;
  const legacy=importSave(JSON.stringify(old),prefs()).world;
  assert(legacy.sweep(BELL));
  old.scoop=91;
  assert.equal(importSave(JSON.stringify(old),prefs()).world.scoop,0);
  tick(copy,.15);
  assert(copy.sweep(BELL));
  assert(!copy.strike());
  invariant(copy);
});

test('travelling peal lifts left to right and settles on its original credit frames',()=>{
  const w=new Foundry(1327);
  for(let i=0;i<COLUMNS;i++)w.pile[i]=8+(i%9)*7;
  w.waiting=w.pile.reduce((s,n)=>s+n,0);
  w.reserve=Math.floor(w.waiting*.31);
  w.charge=100;
  const due=w.pealGold,all=w.waiting+w.pealBonus;
  assert(w.peal());
  const flight=w.drops.slice();
  const launches=flight.filter(d=>d.release>0);
  assert.equal(launches.length,COLUMNS*4);
  assert(launches[0].release>0&&launches.at(-1).release<.28);
  const deckTime=d=>d.release+(FLOOR-d.y)*PEAL_LAYER;
  assert(launches.every((d,i)=>!i||deckTime(d)>=deckTime(launches[i-1])-1e-9));
  assert(flight.some(d=>d.release===0&&d.flight>1));
  const far=launches.at(-1),start=[far.x,far.y];
  let restored;
  for(let frame=1;frame<=82;frame++){
    w.step();
    if(restored){
      restored.step();
      assert.equal(restored.total,w.total);
      assert.equal(restored.drops.length,w.drops.length);
      for(let i=0;i<w.drops.length;i++){
        // JSON omits the optional "hot" field for entirely hot drops.
        assert.deepEqual({hot:undefined,...restored.drops[i]},w.drops[i]);
      }
    }
    assert.equal(mass(w),all);
    const expected=flight.reduce((n,d)=>n+(d.flight<=frame*STEP?d.n:0),0);
    assert.equal(w.delivered,expected,'delivery frame '+frame);
    if(frame===7){
      assert(launches[0].x<159);
      assert.deepEqual([far.x,far.y],start);
      restored=importSave(exportSave(w,prefs()),prefs()).world;
    }
    if(frame===18)assert(far.x<start[0]&&far.y<start[1]);
  }
  assert.equal(w.total,due);
  assert.equal(w.delivered,all);
  invariant(w);
});

test('peal checkpoints reject invalid delays while preserving older ballistics',()=>{
  const w=new Foundry();
  w.pile[0]=23;w.waiting=23;w.charge=100;assert(w.peal());
  const raw=JSON.parse(exportSave(w,prefs()));
  const d=raw.drops[0];
  for(const bad of [-.01,.9,d.flight,{},null,'now']){
    d.release=bad;
    assert.throws(()=>importSave(JSON.stringify(raw),prefs()));
  }
  d.kind='rain';d.release=.06;
  assert.throws(()=>importSave(JSON.stringify(raw),prefs()));
  d.kind='peal';delete d.release;
  const old=importSave(JSON.stringify(raw),prefs()).world;
  const x=old.drops[0].x,vx=old.drops[0].vx;
  old.step();assert.equal(old.drops[0].x,x+STEP*vx);
});


import {NightPost,passage,lamps} from '../src/prototypes/chimefall/nightpost.ts';

function mailTown(w=new Foundry(40)){
  const j=w.journey;
  j.launches=1;
  j.seen=['inlet','cinder','ice','city'];
  j.atlas.best=[54,70,99];
  j.town.visits.fill(1);
  j.town.built.fill(towerCost);
  j.town.post.chart(j.atlas.count);
  j.town.stock=crateSize*stockLimit;
  return w;
}

test('Night Post uses only surplus crates once the last street opens and never redirects cargo',()=>{
  const t=mailTown().journey.town;
  t.built[2]--;
  assert(t.send(2));
  t.step(6);
  assert.equal(t.post.aboard,-1);
  assert.equal(t.store,stockLimit-1);
  t.step(1);
  assert(t.complete);
  assert.equal(t.store,stockLimit-2);
  const p=t.post;
  assert.equal(p.aboard,0);
  assert(Math.abs(p.elapsed-.6)<1e-7);
  assert(p.send(2));assert(!p.send(2));assert(!p.send(3));assert(!p.send(1.1));
  assert.equal(p.following,2);
  t.step(passage);
  assert.equal(p.aboard,2);
  assert.deepEqual(p.letters,[2,1,1]);
  assert.equal(p.trips,1);
  assert(p.send(-1));
  t.step(passage*2);
  assert.deepEqual(p.letters,[3,1,2]);
  assert.equal(p.aboard,1);
  assert.equal(p.trips,3);
  assert.equal(t.store,stockLimit-5);
});

test('Night Post waits for a crate and gives the same receipt in a split sleep',()=>{
  const a=mailTown().journey.town,b=mailTown().journey.town;
  a.stock=b.stock=0;
  for(let i=0;i<3600;i++){
    if(!(i%15))b.away(15,new Map([['porter',15]]),1);
  }
  a.away(3600,new Map([['porter',3600]]),1);
  assert.equal(a.post.trips,14);
  assert.equal(a.post.aboard,-1);
  assert.deepEqual(a.post,b.post);
  assert.equal(a.stock,b.stock);
  a.step(.2);
  assert.equal(a.post.aboard,2);
  a.away(8*3600,new Map([['rail',90000000]]),1);
  assert.equal(a.post.trips,174);
  assert.equal(a.store,stockLimit);
});

test('Night Post credits each old voyage once and holds unopened and installed mail across a recast',()=>{
  const old=mailTown();
  old.total=old.gold=2e10;
  for(const side of [1,0,1,0,0,1,1])assert(old.choose(side));
  const partial=JSON.parse(exportSave(old,prefs()));
  delete partial.journey.town.post;
  const w=importSave(JSON.stringify(partial),prefs()).world;
  const p=w.journey.town.post;
  assert.deepEqual(p.letters,[1,1,1]);
  assert(p.light(2));assert(!p.light(2));
  p.voyage(0,3);
  assert.deepEqual(p.letters,[1,0,0]);
  assert(p.send(1));
  tick(w,4.9);
  const fresh=w.recast('ice');
  assert(fresh);
  const copy=importSave(exportSave(fresh,prefs()),prefs()).world;
  assert.deepEqual(copy.journey.town.post,p);
  copy.journey.town.step(passage);
  assert.equal(copy.journey.town.post.unread,2);
  assert.equal(p.unread,1);
  const bad=JSON.parse(exportSave(copy,prefs()));
  bad.journey.atlas.best=[34,0,99];
  bad.journey.town.post={known:5,active:2,order:2,aboard:2,elapsed:139,trips:2e9,
    letters:[-4,9,68],opened:[0,9,9],change:{peal:9}};
  const clean=importSave(JSON.stringify(bad),prefs()).world.journey.town.post;
  assert.equal(clean.known,1);assert.equal(clean.active,-1);assert.equal(clean.aboard,-1);
  assert.equal(clean.order,-1);assert.equal(clean.unread,1);assert.equal(clean.read,0);
  assert(!clean.light(2));
});

test('Night Post lamps leave unopened earnings alone, keep partial coins and quote a peal exactly',()=>{
  const p=new NightPost();
  p.chart(3);
  assert.equal(p.pay('porter',7),7);
  assert.equal(p.pay('tern',7),7);
  for(let i=0;i<3;i++)assert.equal(p.rank(i,true),1);
  assert(p.light(0));
  assert.equal(p.pay('auto',4),4);
  assert.equal(p.pay('porter',3),3);
  assert.equal(p.pay('rail',3),3);
  assert.equal(p.quote('porter',1),2);
  assert.equal(p.pay('porter',1),2);
  for(let n=0;n<lamps.length;n++){
    p.letters[1]=lamps[n]-p.opened[1];
    assert(p.light(1));
    for(const k of ['auto','moth','magnet'])assert.equal(p.pay(k,8),8+2*(n+1));
    assert.equal(p.pay('porter',8),8);
  }
  const w=mailTown();
  const m=w.journey.town.post;
  assert(m.light(2));
  m.pay('peal',2);
  w.pile[35]=w.waiting=43;
  w.reserve=27;w.charge=100;
  const estimate=w.pealGold;
  assert(w.peal());tick(w,1.53);
  assert.equal(w.income.peal,estimate);
  assert.equal(m.paid[2],estimate-43-27-2*3*w.shot);
});

test('Night Post pays the installed lamp during an hour away and seals further gifts for later',()=>{
  const state=mailTown();
  state.levels.ram=1;
  assert(state.journey.town.post.light(0));
  const plain=mailTown();plain.levels.ram=1;
  const live=importSave(exportSave(state,prefs()),prefs()).world;
  sleepShift(plain,3600);
  sleepShift(state,3600);
  tick(live,3600);
  const p=state.journey.town.post;
  assert.equal(p.trips,20);
  assert.equal(p.unread,20);
  assert.equal(p.rank(),1);assert.equal(p.rank(0,true),2);
  assert.deepEqual(p.letters,live.journey.town.post.letters);
  assert(Math.abs(state.total/live.total-1)<.045);
  assert(Math.abs(p.paid[0]/live.journey.town.post.paid[0]-1)<.045);
  assert(Math.abs(state.total-plain.total-p.paid[0])<8);
  assert.equal(Object.values(state.income).reduce((a,b)=>a+b,0),state.total);
  assert(p.light(0));assert.equal(p.rank(),2);assert.equal(p.unread,0);
});


import {catchPoint,catchLead,passengerPeriod} from '../src/prototypes/chimefall/nightpost.ts';

test('Night Post catches exactly on contact and three collections earn a single sealed letter',()=>{
  const t=mailTown().journey.town,p=t.post;
  assert(!p.catchBag(t.age));
  t.step(catchPoint-catchLead-.1);
  assert(!p.catchBag(t.age));
  t.step(.21);assert(p.catchBag(t.age));
  assert(!p.catchBag(t.age));assert.equal(p.catches,0);
  t.step(catchLead-.12);
  assert(p.armed);assert.equal(p.unread,3);
  t.step(.025);assert(!p.armed);
  assert.equal(p.catches,1);assert.equal(p.unread,3);
  assert(!p.catchBag(t.age));
  for(let i=0;i<2;i++){
    t.step(passengerPeriod-1.6);
    assert(p.catchBag(t.age));
    t.step(1.6);
  }
  assert.equal(p.catches,3);
  assert.equal(p.unread,4);
  t.step(passengerPeriod*3);
  assert.equal(p.unread,4);
  assert.equal(p.catches,3);
});

test('Night Post cannot arm a second catch on the rounding boundary',()=>{
  const p=new NightPost();
  p.chart(1);
  assert(p.catchBag(catchPoint-1));
  const age=catchPoint-1e-10;
  p.collect(age);
  assert.equal(p.catches,1);
  assert(!p.armed);
  assert(!p.catchBag(age));
  const copy=new NightPost();
  copy.restore(p,1,true,age);
  assert(!copy.catchBag(age));
  assert(copy.catchBag(catchPoint+passengerPeriod-1));
  copy.collect(catchPoint+passengerPeriod);
  assert.equal(copy.catches,2);
});

test('Night Post keeps one armed pouch through a recast and sleep, without auto-catching again',()=>{
  const w=mailTown();
  w.total=w.gold=2e10;
  for(const side of [1,0,1,0,0,1,1])assert(w.choose(side));
  const t=w.journey.town,p=t.post;
  t.step(catchPoint-1);
  p.catches=2;
  assert(p.catchBag(t.age));
  const copy=importSave(exportSave(w,prefs()),prefs()).world;
  const fresh=copy.recast('ice');
  assert(fresh.journey.town.post.armed);
  sleepShift(fresh,80);
  const post=fresh.journey.town.post;
  assert.equal(post.catches,3);
  assert.equal(post.unread,4);
  assert.equal(post.read,0);
  assert.equal(post.active,-1);
  assert(!post.armed);
  const reloaded=importSave(exportSave(fresh,prefs()),prefs()).world;
  sleepShift(reloaded,40);
  assert.equal(reloaded.journey.town.post.unread,4);
});


import {Striker} from '../src/prototypes/chimefall/striker.ts';

test('Striker anticipates both held and automatic hits, tracking the observable beam without moving the clock',()=>{
  for(const [ram,held] of [[0,true],[1,false],[2,false],[2,true],[7,false],[23,true],[32,false]]){
    const w=new Foundry(371),b=new Striker();
    w.levels.ram=ram;
    const initial=w.nextKnock;
    assert.equal(initial,ram?Math.ceil((1.7/ram)/STEP-1e-7)*STEP:Infinity);
    let prev=b.at(w,held,false);
    const hits=[];
    for(let i=0;i<380;i++){
      const age=w.age,blow=w.lastBlow,left=w.nextKnock;
      if(held)w.strike();
      w.step();
      const pos=b.at(w,held,false);
      assert.equal(w.age,age+STEP);
      assert(pos.y<=91&&pos.y>=88);
      if(i>0)assert(Math.abs(prev.x-pos.x)<=5,[ram,held,i,prev.x,pos.x,left].join(' '));
      if(w.lastBlow!==blow){
        hits.push(i);
        assert(Math.abs(pos.x-267)<=2);
        if(!held)assert(left<=STEP*2,[ram,i,left].join(' '));
      }
      prev=pos;
    }
    assert(hits.length>=3);
  }
});

test('Striker brakes a released return without making an extra hit',()=>{
  const w=new Foundry(),b=new Striker();
  let last;
  for(let i=0;i<90;i++){
    const held=i<21;
    if(held)w.strike();
    w.step();
    const pos=b.at(w,held,false);
    if(last)assert(Math.abs(pos.x-last.x)<=5);
    if(i>21)assert(pos.x>268);
    last=pos;
  }
  assert.equal(w.strikes,1);
  assert(last.x>=282);
  assert.equal(b.at(w,true,true).x,277);
});

test('Striker sees a Hotfoot spark on the wire before the first ringer',()=>{
  const w=new Foundry();
  w.pulses.push(.8);
  const left=w.nextKnock;
  assert(left<=STEP*6);
  tick(w,left+STEP);
  assert.equal(w.strikes,1);
  assert.equal(w.nextKnock,Infinity);
});

test('Bellship driving wheels keep a fixed crank throw and rigid rods through a turn',async()=>{
  const {crankAt}=await import('../src/prototypes/chimefall/boilerdeck.ts');
  let min=0,max=-100;
  for(let step=0;step<=120;step++){
    const {x,y,slider,front}=crankAt(Math.PI*step/60);
    min=Math.min(min,slider);max=Math.max(max,slider);
    assert(Math.abs(Math.hypot(x+40,y+3)-4.2)<1e-10);
    assert(Math.abs(Math.hypot(front+17,y+3)-4.2)<1e-10);
    assert(Math.abs(front-x-23)<1e-10);
    assert(Math.abs(Math.hypot(x-slider,y+3)-17)<1e-10);
  }
  assert(Math.abs(max-min-8.4)<1e-10);
});

test('Seven peak castings remain distinct and leave space for the lighthouse',async()=>{
  const {castings,beacon}=await import('../src/prototypes/chimefall/beacons.ts');
  assert.equal(new Set(castings).size,7);
  for(let n=1;n<=7;n++){
    for(const way of [0,1]){
      const choices=Array.from({length:n},()=>way);
      for(let i=0;i<n;i++){
        const {x,y}=beacon(i,choices);
        assert(y>6&&y<31);
        if(i)assert(x-beacon(i-1,choices).x>=17);
        if(way===0&&n>=3&&n<5)assert(Math.abs(x-145)>=17);
      }
    }
  }
});

test('Lookout answers each key independently and returns to rest',async()=>{
  const {flagAt}=await import('../src/prototypes/chimefall/lookout.ts');
  for(let i=0;i<7;i++){
    const side=i<4?-1:1,level=i<4?i+1:7-i;
    assert.equal(flagAt(i,0,side),.12);
    assert.equal(flagAt(i,.34,side),level*Math.PI/4);
    assert.equal(flagAt(i,1.45,side),.12);
  }
});

test('Freight clears both portals before turning while the signal keeps its physical position',async()=>{
  const {LINE_PERIOD,RETURN_START,RETURN_END,carX,cabX,SIGNAL_X}=await import('../src/prototypes/chimefall/rail.ts');
  assert(cabX(0)+13<126);
  assert(cabX(RETURN_START-.00001)-47>331);
  assert(cabX(RETURN_START)-13>331);
  assert(cabX(RETURN_END)+47<126);
  assert(cabX(LINE_PERIOD-.00001)+47<126);
  for(let t=RETURN_START;t<RETURN_END;t+=.005){
    if(Math.abs(carX(t)-SIGNAL_X)<=50)assert.equal(cabX(t),carX(t));
    assert(cabX(t+.001)<=cabX(t)+1e-8);
  }
});

test('Rolling skips tip in turn and the delivery clears the belt before the fare lands',async()=>{
  const {RETURN_END,tipTime,TIP_X,bucketAt,wagons,cabX}=await import('../src/prototypes/chimefall/rail.ts');
  const {launchAt,spillAt}=await import('../src/prototypes/chimefall/orecar.ts');
  for(let i=0;i<2;i++){
    assert(Math.abs(cabX(tipTime[i])+wagons[i]-TIP_X)<.001);
    assert(bucketAt(tipTime[i],i).angle<-.7);
    assert.equal(bucketAt(tipTime[i]-.24,i).left,1);
    assert.equal(bucketAt(tipTime[i]+.14,i).left,0);
    for(let n=1;n<=16;n++)for(let k=0;k<n;k++){
      const t=launchAt(i,k,n);
      assert(!spillAt(i,k,n,t-.05).visible);
      assert(spillAt(i,k,n,t).visible);
      assert(spillAt(i,k,n,t+.27).landed);
      const last=spillAt(i,k,n,RETURN_END-STEP);
      assert(!last.visible);
      assert(last.lift>=1,'The chain clears the hatch before payment');
    }
  }
  for(let loads=0;loads<=2;loads++){
    const w=new Foundry(20);w.choices=[1,1];w.railTime=8.37;
    const cargo=w.freight=Math.floor(w.carriage*loads/2);
    const cues=[];w.emit=e=>{if(e==='tip'||e==='freight')cues.push(e);};
    tick(w,2.3);
    assert.equal(w.total,0);
    assert.equal(w.freight,cargo);
    assert.deepEqual(cues,Array(loads).fill('tip'));
    tick(w,.25);
    assert.equal(w.lastFare,cargo*w.railPay);
    assert.equal(w.total,w.lastFare);
    assert.equal(w.freight,0);
    assert.equal(cues.length,loads+(loads?1:0));
  }
});


test('Receipt for a very long shift reports the eight-hour cap and every gift still to choose',()=>{
  const w=new Foundry(444),elapsed=3*86400+7544;
  w.levels.ram=1;
  const paid=sleepShift(w,elapsed),r=w.receipt;
  assert.equal(r.seconds,28800);assert.equal(r.away,elapsed);
  assert.equal(r.read,false);assert.equal(r.gold,paid);assert.equal(paid,w.gold);
  assert.equal(r.hits,w.strikes);assert.equal(r.delivered,w.delivered);
  assert.equal(r.trains,0);assert.equal(r.dawns,0);
  assert.equal(r.before.waiting,0);assert.equal(r.before.ready,0);
  assert.equal(r.after.waiting,w.waiting);assert.equal(r.after.ready,w.waitingPeaks);
  assert(r.after.ready>=3);assert.deepEqual(r.choices,[]);assert.deepEqual(w.choices,[]);
  assert.equal(w.peals,0);
  const copy=importSave(exportSave(w,prefs()),prefs()).world;
  assert.deepEqual(copy.receipt,r);
  for(const gap of [.5,2.1,4.5,60,119.99])sleepShift(w,gap);
  assert.equal(w.receipt,r);
  assert(w.choose(1));assert.deepEqual(r.choices,[]);
  assert.equal(w.receipt.after.ready,r.after.ready);
  assert(w.total>copy.total);
  w.receipt.read=true;
  const returned=importSave(exportSave(w,prefs()),prefs()).world;
  assert.deepEqual(returned.receipt,r);assert(returned.receipt.read);
  sleepShift(returned,120);assert(!returned.receipt.read);
  assert.equal(returned.receipt.seconds,120);
  assert.deepEqual(returned.receipt.choices,[1]);invariant(returned);
});

test('Receipt keeps a quiet or damaged optional record isolated from the foundry',()=>{
  const w=new Foundry(211);
  assert(!w.receipt);
  w.strike();sleepShift(w,121);
  const r=w.receipt;assert(r);assert.equal(r.delivered,6);
  sleepShift(w,5400);
  assert.equal(w.receipt,r,'A quiet valley must not replace the last report');
  const saved=JSON.parse(exportSave(w,prefs()));
  for(const bad of [null,[],{...r,read:1},{...r,choices:[-1]},{...r,gold:-10},
    {...r,seconds:1e6,away:1e6},{...r,slowest:5},{...r,before:{...r.before,ready:8}},
    {...r,after:{...r.after,sections:[105,-1,0]}},{...r,before:{...r.before,letters:[1,0]}}]){
    saved.receipt=bad;
    const safe=importSave(JSON.stringify(saved),prefs()).world;
    assert.equal(safe.receipt,undefined);
    assert.equal(safe.total,w.total);invariant(safe);
  }
  delete saved.receipt;
  assert.equal(importSave(JSON.stringify(saved),prefs()).world.receipt,undefined);
});

test('Receipt names the section that lagged at departure even after every lift has landed',()=>{
  const w=importSave(lateSnapshot([1,0,1,0,1,0]),prefs()).world;
  w.total=w.gold=3e8;
  assert(w.choose(0));assert(w.openYard());
  w.yard.built=[73000,119000,13000];
  const left=w.yard.slowest;
  assert.equal(left,2);
  const trips=w.railTrips;
  const gold=sleepShift(w,3600);
  const r=w.receipt;
  assert.equal(r.gold,gold);
  assert.equal(r.trains,w.railTrips-trips);assert(r.trains>0);
  assert.equal(r.slowest,left);assert.equal(r.before.sections[left],10);
  assert.deepEqual(r.after.sections,[100,100,100]);
  assert(w.yard.ready);assert.equal(w.journey.launches,0);
  assert(w.launch());
  const next=w.recast('cinder');
  assert.equal(next.dawns,r.dawns+1);
  assert.deepEqual(next.receipt,{...r,read:true});
  assert.equal(next.total,0);assert.equal(r.read,false);
});

test('Receipt records street openings and mail by island once even through a reload',()=>{
  const w=mailTown();
  w.levels.ram=1;
  const town=w.journey.town,p=town.post;
  town.built[2]=190;assert(town.send(2));
  assert(p.send(1));const initial=p.letters.slice();
  sleepShift(w,3600);
  assert(town.complete);
  const r=w.receipt;
  assert.deepEqual(r.before.streets,[5,5,3,5]);
  assert.deepEqual(r.after.streets,[5,5,5,5]);
  assert.deepEqual(r.before.letters,initial);
  assert.deepEqual(r.after.letters,p.letters);assert(r.after.letters[1]>10);
  const returned=importSave(exportSave(w,prefs()),prefs()).world;
  assert.deepEqual(returned.receipt,r);
  assert(returned.journey.town.post.light(1));
  assert.deepEqual(returned.journey.town.post.letters,[0,0,0]);
  assert.deepEqual(returned.receipt.after.letters,p.letters);
  assert.equal(returned.gold,w.gold);
});
