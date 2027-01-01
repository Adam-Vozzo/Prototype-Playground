// Run with Node 24+. Strict, deterministic gameplay and file format checks.
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { Drive,drivers,FIXED,idle,newProfile,sec,chooseCar } from '../src/prototypes/lowbeam/drive.ts';
import { route,LANE,HALF } from '../src/prototypes/lowbeam/route.ts';
import { Tape,Lap } from '../src/prototypes/lowbeam/tape.ts';
import { strip } from '../tools/three-nights/lowbeam/handling.mjs';
import { pilot } from '../tools/three-nights/lowbeam/pilot.mjs';

const go={...idle(),gas:1};
const line=d=>[d.time,d.s,d.x,d.speed,d.gear,d.heat,d.charge,d.impacts,d.close,d.rivalS,d.rivalX,d.vehicles.map(v=>[v.s,v.x])];

test('closed circuit stays continuous and verticals remain orthogonal',()=>{
 assert.equal(route.at(route.length).distanceTo(route.at(0)),0);
 assert.equal(route.distance(.5,route.length-1),1.5);
 assert.equal(route.distance(route.length-1,.5),-1.5);
 for(let i=0;i<route.length;i+=11){
  const {f,r,u}=route.frame(i);
  assert.ok(Math.abs(f.dot(u))<1e-6 && Math.abs(f.dot(r))<1e-6);
  assert.ok(u.y>.94);
  assert.ok(Math.abs(route.at(i,LANE).distanceTo(route.at(i))-LANE)<.01);
 }
});

test('display clock carries through the minute and never shows 60.00',()=>{
 assert.equal(sec(12.3),'0:12.30');assert.equal(sec(59.999),'1:00.00');assert.equal(sec(119.999),'2:00.00');
});

test('reserved stake is paid only once, a retry keeps it, wins settle once',()=>{
 const p=newProfile(),start=p.cash;
 const d=new Drive(p);d.begin();d.begin();
 assert.equal(p.cash,start-d.fee);
 const retry=new Drive(p);retry.fee=d.fee;retry.begin(true);
 assert.equal(p.cash,start-d.fee);
 retry.countdown=0;retry.s=retry.start+retry.goal;retry.step(go);
 assert.ok(retry.won);assert.equal(p.beaten,1);
 assert.equal(p.cash,start+d.challenge.stake);
 const total=p.cash;
 retry.step(go);retry.bank();retry.begin();
 assert.equal(p.cash,total);
});

test('a loss cannot make a negative wallet and free drive can always earn',()=>{
 const p=newProfile();p.cash=10;
 const d=new Drive(p);d.begin();d.countdown=0;d.time=100;d.rivalFinish=65;d.s=d.start+d.goal;
 d.step(go);assert.equal(d.won,false);assert.equal(p.cash,0);
 const free=new Drive(p,0,'cruise');free.begin();free.earned=39;free.bank();free.bank();
 assert.equal(p.cash,39);assert.equal(p.beaten,0);
});

test('boost heats, cuts out and recovers after lifting',()=>{
 const d=strip(0,65);
 d.gas=1;d.heat=.993;d.charge=.99;
 for(let i=0;i<120;i++)d.step({...go,boost:true});
 assert.ok(d.hot);
 for(let i=0;i<720;i++)d.step(idle());
 assert.ok(!d.hot&&d.heat<.44);
});

test('contact separates a car from the front of a truck without a second pass reward',()=>{
 const d=new Drive(newProfile(),0,'cruise');d.begin();
 d.x=0;d.speed=78;
 const truck=d.vehicles[0];d.vehicles=[truck];
 Object.assign(truck,{s:6.01,x:0,lane:0,cruise:18,speed:18});
 for(let i=0;i<240;i++){
   d.step(go);
   assert.ok(Math.abs(d.s-truck.s)>truck.long+2.13||Math.abs(d.x-truck.x)>.84+truck.wide-.01);
 }
 assert.equal(d.passes,0);assert.ok(d.impacts>0&&d.impacts<=2);
});

test('stock keyboard pilot can win the first contract',()=>{
 const d=new Drive(newProfile()),controller=pilot('button');d.begin();
 for(let i=0;i<120*140&&!d.finish;i++)d.step(controller(d));
 assert.ok(d.won);assert.ok(d.passes>3);assert.ok(d.time>25&&d.time<65);
});

test('checkpoint replay is seekable and never mutates player money, records or traffic',()=>{
 const p=newProfile(),d=new Drive(p,0,'duel'),film=new Tape(),controller=pilot('button');
 const points=new Map();
 d.begin();
 for(let i=0;i<120*150&&!d.finish;i++){
   if(!d.racing){d.step(go);continue;}
   const input=controller(d);
   if(i%307===0)points.set(film.seconds,line(d));
   film.record(d,input);d.step(input);
 }
 assert.ok(d.finish&&film.available);
 const json=JSON.stringify(p),finish=line(d);
 for(const [t,snapshot] of [...points.entries()].reverse())assert.deepEqual(line(film.seek(t)),snapshot);
 assert.deepEqual(line(film.seek(film.seconds)),finish);
 const copy=film.seek(0);
 copy.profile.cash=1;copy.profile.records[1]=2;copy.profile.upgrades[0]=9;copy.vehicles[0].s=1;
 assert.equal(JSON.stringify(p),json);
 assert.deepEqual(line(d),finish);
});

test('free drive retains only the last three minutes, even at rest',()=>{
 const d=new Drive(newProfile(),0,'cruise');d.begin();d.vehicles=[];
 const input=idle(),t=new Tape();
 for(let n=0;n<200*120;n++){t.record(d,input);d.step(input);}
 assert.equal(t.seconds,180);assert.ok(Math.abs(t.seek(0).time-20)<1e-7);
 assert.ok(Math.abs(t.seek(180).time-200)<1e-7);
});

test('time trial saves a portable, bounded ghost and rejects damaged data',()=>{
 const d=new Drive(newProfile(),0,'time'),lap=new Lap(),input=pilot('flow');
 d.begin();
 for(let i=0;i<120*260&&!d.finish;i++){
   if(d.racing)lap.sample(d);
   d.step(input(d));
 }
 assert.ok(d.finish&&d.won&&d.record);
 lap.duration=d.time;
 const packed=lap.pack();
 assert.ok(packed.length<56000);
 const loaded=Lap.unpack(packed,d.time);assert.ok(loaded);
 const a={},b={};
 for(let t=1;t<d.time;t+=.13){
   assert.ok(lap.at(t,a)&&loaded.at(t,b));assert.ok(Math.abs(a.s-b.s)<.006);
   assert.ok(Math.abs(a.x-b.x)<.001&&Math.abs(b.x)<HALF);
   assert.ok(Math.abs(loaded.timeAt(b.s)-t)<.012);
 }
 assert.equal(loaded.at(d.time+.01,b),false);
 assert.equal(Lap.unpack(packed,d.time-.1),undefined);
 assert.equal(Lap.unpack('[]',d.time),undefined);
 assert.equal(Lap.unpack('bad data',d.time),undefined);
 assert.equal(Lap.unpack(JSON.stringify([d.time,'QQ==']),d.time),undefined);
});

test('each duel resolves with legal traffic positions across a complete race',()=>{
 for(const [id,driver] of drivers.entries()){
   const p=newProfile();p.upgrades.fill(Math.min(3,id));
   const d=new Drive(p,id),next=pilot('boost');d.begin();
   for(let i=0;i<120*260&&!d.finish;i++){
     d.step(next(d));
     assert.ok(Math.abs(d.x)<HALF-.98&&d.speed>=0&&d.speed<=92.01);
     for(const v of d.vehicles){
       if(Math.abs(route.distance(v.s,d.s))<v.long+2.13)assert.ok(Math.abs(d.x-v.x)>.84+v.wide-.02);
     }
   }
   assert.ok(d.finish,driver.title);
 }
});

test('delayed trial starts give identical launch, traffic, clock and ghost path',()=>{
 const trials=[0,851].map(wait=>{
  const d=new Drive(newProfile(),0,'time'),lap=new Lap(),recording=new Tape();
  d.begin();
  for(let i=0;i<wait;i++)d.step({...idle(),gas:.025,steer:1});
  assert.equal(d.waiting,true);assert.equal(d.time,0);assert.equal(d.distance,0);
  for(let i=0;i<620;i++){
    if(d.racing){recording.record(d,go);lap.sample(d);}
    d.step(go);
  }
  assert.ok(!d.waiting&&d.distance>20);
  return [line(d),lap.pack(),recording.seconds];
 });
 assert.deepEqual(trials[0],trials[1]);
});

test('losing drivers can cash out once without a false record or a win',()=>{
 const p=newProfile(),d=new Drive(p);
 d.begin();d.countdown=0;d.s+=1234;d.time=48;d.earned=194;d.close=5;d.best=2;d.passes=9;
 d.bank();assert.equal(d.finish,0);
 d.rivalFinish=47;d.bank();d.bank();
 assert.ok(d.retired&&!d.won&&!d.record);
 assert.equal(p.cash,950-250+194);assert.equal(p.beaten,0);assert.equal(p.records.length,0);
 assert.equal(p.travelled,1234);assert.equal(p.bestChain,2);assert.equal(p.passes,9);
});

test('rival finishes through real traffic without changing the winning replay',()=>{
 const d=new Drive(newProfile());d.begin();d.countdown=0;d.time=39;d.s=d.goal-.14;d.speed=54;
 d.rivalS=d.goal-306;d.rivalSpeed=48;d.step(go);
 assert.ok(d.finish&&d.won);
 const freeze=JSON.stringify([line(d),d.profile]);
 let count=0;for(const _ of d.runOut())count++;
 assert.ok(count>1&&count<100);assert.ok(d.rivalFinish>44&&d.rivalFinish<61);
 assert.equal(freeze,JSON.stringify([line(d),d.profile]));
});

test('a photo finish uses crossing instants inside the same tick',()=>{
 for(const ahead of [true,false]){
  const d=new Drive(newProfile());d.begin();d.countdown=0;d.time=46;d.vehicles=[];
  d.s=d.goal-(ahead?.07:.35);d.speed=60;d.rivalS=d.goal-.21;d.rivalSpeed=60;d.step(go);
  assert.ok(d.finish&&d.rivalFinish>46&&d.rivalFinish<46+FIXED);
  assert.equal(d.won,ahead);assert.equal(d.time<d.rivalFinish,ahead);
 }
});

test('beating the last driver unlocks a distinct car with separate parts and cosmetics',()=>{
 const p=newProfile();p.upgrades[0]=2;p.plate='0025';p.beaten=4;
 assert.equal(chooseCar(p,1),false);
 const d=new Drive(p,4);d.begin();d.countdown=0;d.time=117;d.s=d.start+d.goal;d.step(go);
 assert.ok(d.won&&d.unlocked);assert.equal(p.beaten,5);
 const replay=d.snapshot();
 assert.equal(chooseCar(p,1),true);assert.deepEqual(p.upgrades,[0,0,0]);
 p.upgrades[1]=3;p.plate='1800';assert.equal(chooseCar(p,1),false);
 assert.equal(chooseCar(p,0),true);assert.deepEqual(p.upgrades,[2,0,0]);assert.equal(p.plate,'0025');
 assert.equal(chooseCar(p,1),true);assert.deepEqual(p.upgrades,[0,3,0]);assert.equal(p.plate,'1800');
 assert.equal(replay.profile.car,0);assert.equal(replay.profile.plate,'0025');
});

test('a brush, a square truck impact and a clean pass have different costs',()=>{
 const attempt=(offset)=>{
   const d=new Drive(newProfile(),0,'cruise');
   const t=d.vehicles[0];d.vehicles=[t];d.begin();
   Object.assign(t,{s:6,x:0,lane:0,speed:20,cruise:20,plan:.25});
   d.x=offset;d.speed=62;
   for(let i=0;i<47;i++)d.step(go);
   return d;
 };
 const hit=attempt(0),brush=attempt(1.88),clear=attempt(2.28);
 assert.ok(hit.speed<23&&hit.impacts===1);
 assert.ok(brush.speed>53&&brush.speed<clear.speed&&brush.impacts===1);
 assert.ok(brush.x>2.01);assert.equal(brush.passes,0);
 assert.equal(clear.impacts,0);assert.equal(clear.close,1);
});

test('an outside rail absorbs the hit, then the driver can steer clear on either bend',()=>{
 for(const side of [-1,1]){
   const d=new Drive(newProfile(),0,'cruise');d.begin();d.vehicles=[];
   const bend=route.frames.findIndex(f=>f.curve*side<-.004);
   assert.ok(bend>=0);
   d.s=bend*2;d.x=(HALF-1.02)*side;d.lateral=3*side;d.speed=30;d.yaw=-Math.asin(d.lateral/d.speed);d.gear=3;
   d.step(go);assert.ok(d.scrape>0&&d.lateral*side<0);
   assert.ok(Math.abs(d.lateral)<2);
   for(let i=0;i<55;i++)d.step({...go,steer:-side});
   assert.ok(HALF-1.02-Math.abs(d.x)>.22);assert.ok(d.speed>26);
 }
});

test('the garage quotes actual improvements on all three chassis and both speed units',async()=>{
 const {partBenefit}=await import('../src/prototypes/lowbeam/parts.ts');
 for(const car of [0,1,2])for(const units of [0,1]){
   const p=newProfile();p.car=car;
   for(let i=0;i<3;i++){
     let last;
     for(let k=0;k<=3;k++){
       p.upgrades[i]=k;
       const display=partBenefit(p,i,units);
       const numbers=display.match(/([\d.]+)(?: → ([\d.]+))? (s|mph|km\/h)$/);
       assert.ok(numbers,display);
       const a=Number(numbers[1]),b=Number(numbers[2]);
       if(k)assert.equal(a,last);
       if(k===3)assert.ok(!numbers[2]);
       else assert.ok(i===0?a>b:a<b,display);
       last=b;
     }
   }
 }
});

test('paint transfer follows the struck panel and scrubs back out of a replay',()=>{
 const p=newProfile(),d=new Drive(p,0,'cruise'),t=new Tape();
 d.begin();d.vehicles=[];d.speed=38;d.x=-4;
 for(let i=0;i<240;i++){
   const input={...go,steer:-1};t.record(d,input);d.step(input);
 }
 assert.ok(d.wearLeft>.33&&d.wearLeft<=1);
 assert.equal(d.wearRight,0);assert.equal(d.wearNose,0);
 assert.equal(t.seek(t.seconds).wearLeft,d.wearLeft);
 assert.equal(t.seek(.005).wearLeft,0);
 const fresh=new Drive(p,0,'cruise');fresh.begin();fresh.speed=71;fresh.x=0;
 const truck=fresh.vehicles[0];Object.assign(truck,{s:6,x:0,lane:0,speed:20,cruise:20});fresh.vehicles=[truck];
 fresh.step(go);assert.ok(fresh.wearNose>.64&&fresh.wearNose<=1);
 assert.equal(fresh.wearLeft+fresh.wearRight,0);
});

test('the most recent valid save wins across quota failures, corruption and resets',async()=>{
 const {load,storageKey}=await import('../src/prototypes/lowbeam/save.ts');
 const old=['localStorage','sessionStorage'].map(k=>Object.getOwnPropertyDescriptor(globalThis,k));
 const fake=()=>({
   data:new Map(),blocked:false,
   getItem(k){return this.data.get(k)??null;},
   setItem(k,v){if(this.blocked)throw Error('Quota exceeded');this.data.set(k,v);}
 });
 const local=fake(),tab=fake();
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:local});
 Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:tab});
 try{
   const first=load();assert.equal(first.save(),'local');
   first.profile.cash=956;first.profile.passes=1;first.profile.travelled=382;
   first.opt.cam=2;local.blocked=true;
   assert.equal(first.save(),'tab');
   const restored=load();assert.equal(restored.profile.cash,956);assert.equal(restored.opt.cam,2);
   assert.equal(JSON.parse(local.getItem(storageKey)).tune.cash,950);
   local.data.set(storageKey,'broken');
   assert.equal(load().profile.cash,956);
   local.blocked=false;tab.blocked=true;restored.profile.cash=4;restored.opt.cam=1;
   assert.equal(restored.save(),'local');assert.equal(load().profile.cash,4);
   tab.data.set(storageKey,JSON.stringify({tune:null,savedAt:Date.now()+100}));
   assert.equal(load().profile.cash,4);
   local.blocked=true;assert.equal(restored.save(),'none');
   const lap=new Lap();lap.duration=FIXED*8*getFrameCount();lap.poses=[];
   function getFrameCount(){return Math.floor(route.length/6);}
   for(let i=0;i<=getFrameCount();i++)lap.poses.push({s:i*6,x:0,yaw:0,roll:0,pitch:0});
   tab.blocked=false;assert.equal(lap.save(),true);
   local.data.set('lowbeam/best-lap/1',JSON.stringify([99,'invalid']));
   assert.equal(Lap.best(lap.duration)?.poses.length,lap.poses.length);
 }finally{
   for(const [i,k] of ['localStorage','sessionStorage'].entries()){
     if(old[i])Object.defineProperty(globalThis,k,old[i]);else Reflect.deleteProperty(globalThis,k);
   }
 }
});

test('the chase lens clears the truck behind and preserves a tight adjacent pass and mirrors',async()=>{
 const {visibility}=await import('../src/prototypes/lowbeam/sight.ts');
 for(const distance of [4.98,6.55,8.45]){
   for(const half of [.88,1.17]){
     for(const length of [2.19,3.7]){
       const visible=(z,x,cam=distance)=>visibility(z,x,half,length,0,0,cam);
       assert.equal(visible(-length-2.15,0),0);
       assert.equal(visible(-length-2.15,0,0),1);
       for(let gap=0;gap<=distance;gap+=.21)assert.equal(visible(-length-gap,half+.85),1);
       assert.equal(visible(7,0),1);
       assert.ok(visible(-length-2.23,half+.48)>.1&&visible(-length-2.23,half+.48)<.91);
     }
   }
 }
});

import { Cadence } from '../src/prototypes/lowbeam/cadence.ts';
import { approach } from '../src/prototypes/lowbeam/engine-audio/pursuit.ts';
import { runRival } from '../src/prototypes/lowbeam/rivals.ts';

test('the driving cadence preserves 60, 90 and 100 Hz and uses an even divisor on faster screens',()=>{
 for(const refresh of [30,60,75,90,100,119.88,120,144,165,180,240,360]){
   const cadence=new Cadence(),step=1000/refresh;
   let frames=0,time=0;
   for(let i=0;i<600;i++){
     cadence.sample(step);time+=step;
     if(cadence.due(time,false)){if(i>=120)frames++;time=0;}
     assert.ok(cadence.due(1,true));
   }
   const expected=refresh<115?1:Math.floor(refresh/58);
   assert.equal(cadence.divisor,expected);
   assert.ok(Math.abs(frames-480/expected)<=1);
   assert.ok(cadence.due(43,false));
   for(let i=0;i<8;i++)cadence.sample(16.67);
   assert.equal(cadence.divisor,1);
 }
});

test('relative pitch and pan cross naturally on both sides of the player',()=>{
 const left=approach(-3.2,0,65,42),right=approach(3.2,0,65,42);
 assert.equal(left.ratio,1);assert.equal(left.level,right.level);
 assert.ok(left.pan<-.66);assert.equal(left.pan,-right.pan);
 assert.ok(approach(3.2,-16,55,81).ratio>1);
 assert.ok(approach(3.2,16,55,81).ratio<1);
 assert.ok(approach(1,18,74,65).ratio>1);
 assert.equal(approach(2,18,44,44).ratio,1);
 assert.equal(approach(0,110,14,71).level,0);
});

test('rival spends real charge on the bridge and a replay reproduces every shift',()=>{
 const d=new Drive(newProfile(),0,'duel'),tape=new Tape(),control=pilot('button',121);
 d.begin();let push=0,stamp=0;let expected;
 for(let i=0;i<7200&&!d.finish;i++){
   const input=control(d);
   if(d.racing){
     if(d.rivalPush>.58&&!expected&&d.rivalShift===0){
       stamp=tape.seconds;
       expected=[d.rivalS,d.rivalSpeed,d.rivalReserve,d.rivalPush,d.rivalRevs,d.rivalGear];
     }
     tape.record(d,input);
   }
   d.step(input);
   assert.ok(d.rivalReserve>=0&&d.rivalReserve<=1);
   assert.ok(d.rivalGear>=1&&d.rivalGear<=6);
   if(d.rivalPush>.7)push+=FIXED;
 }
 assert.ok(push>.6&&stamp>18);
 const back=tape.seek(stamp);
 assert.ok(back);assert.deepEqual([back.rivalS,back.rivalSpeed,back.rivalReserve,back.rivalPush,back.rivalRevs,back.rivalGear],expected);
});

test('a trapped rival opens a way out behind two cars without clipping through',()=>{
 const d=new Drive(newProfile(),4,'duel');
 d.time=84;d.s=5646;d.x=3.65;d.speed=29;
 d.rivalLane=-1;d.rivalS=5781;d.rivalX=-3.65;d.rivalSpeed=21;d.rivalGear=2;
 const pair=d.vehicles.slice(0,2);
 for(let i=0;i<2;i++)Object.assign(pair[i],{s:d.rivalS+(i?-4:5),x:i?0:-3.65,lane:i?0:-1,
    speed:i?22:21,cruise:i?22:21,wide:.88,long:2.19});
 d.vehicles=pair;
 let slowed=false;
 for(let i=0;i<120*10;i++){
   d.time+=FIXED;d.s+=FIXED*d.speed;
   for(const v of d.vehicles)v.s+=v.speed*FIXED;
   const before=d.rivalS;runRival(d,FIXED);
   slowed||=d.rivalSpeed<18;
   assert.ok(d.rivalS>=before&&d.rivalS-before<=FIXED*98);
   for(const v of d.vehicles)assert.ok(Math.abs(v.s-d.rivalS)>=4.379||Math.abs(v.x-d.rivalX)>=1.759);
 }
 assert.ok(slowed);assert.ok(d.rivalS>pair[1].s+12);
});

test('Tobi uses five gears, turns in off throttle and trades top speed for acceleration',()=>{
 const a=strip(0,0),b=strip(2,0);
 const gears=new Set();
 for(let i=0;i<120*4.5;i++){a.step(go);b.step(go);gears.add(b.gear);}
 assert.ok(b.speed>a.speed);
 for(let i=0;i<120*18;i++){
   a.step(go);b.step(go);gears.add(b.gear);
 }
 assert.ok(a.speed>b.speed);
 assert.deepEqual([...gears],[1,2,3,4,5]);
 b.speed=81;b.charge=1;
 for(let i=0;i<120;i++)b.step({...go,boost:true});
 assert.equal(b.gear,5);assert.ok(b.speed<=81);assert.ok(Number.isFinite(b.revs));
 const lift=strip(2,52),pressing=strip(2,52);
 for(let i=0;i<100;i++){
   lift.step({...idle(),steer:1});
   pressing.step({...go,steer:1,boost:true});
 }
 assert.ok(lift.x>pressing.x+.22);
 assert.ok(Math.abs(lift.yaw)>Math.abs(pressing.yaw));
});

test('three cars keep independent parts, paint and plates across switches, reload and replay',async()=>{
 const {load}=await import('../src/prototypes/lowbeam/save.ts');
 const p=newProfile(),raw=new Map();
 const setup=(plate,color,level)=>({plate,paint:color,upgrades:[1,2,level]});
 const slots=['localStorage','sessionStorage'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
 for(const [k] of slots)Object.defineProperty(globalThis,k,{configurable:true,value:{getItem:k=>raw.get(k),setItem:(k,v)=>raw.set(k,v)}});
 try{
   assert.equal(chooseCar(p,2),false);
   const old={...p,car:1,beaten:5,...setup('0007',24,3),spare:setup('0003',11,1)};
   delete old.parked;delete old.air;
   const {storageKey}=await import('../src/prototypes/lowbeam/save.ts');
   raw.set(storageKey,JSON.stringify({tune:old}));
   const s=load();assert.equal(s.profile.car,1);
   assert.ok(chooseCar(s.profile,0));assert.equal(s.profile.plate,'0003');
   assert.equal(chooseCar(s.profile,2),false);
   s.profile.air.push({time:49.3,score:4});
   assert.ok(chooseCar(s.profile,2));assert.equal(s.profile.paint,0xf59f19);
   Object.assign(s.profile,setup('1998',43,2));
   const d=new Drive(s.profile);const copy=d.snapshot();
   s.save();const q=load().profile;
   for(const [id,plate,paint,score] of [[2,'1998',43,2],[1,'0007',24,3],[0,'0003',11,1],[2,'1998',43,2]]){
     if(id!==q.car)assert.ok(chooseCar(q,id));
     assert.equal(q.plate,plate);assert.equal(q.paint,paint);assert.equal(q.upgrades[2],score);
   }
   s.profile.parked[0].upgrades[2]=3;s.profile.air[0].time=45;
   assert.equal(copy.profile.parked[0].upgrades[2],1);assert.equal(copy.profile.air[0].time,49.3);
 }finally{for(const [k,v] of slots)if(v)Object.defineProperty(globalThis,k,v);else Reflect.deleteProperty(globalThis,k);}
});

test('radio time starts on throttle and a timed-out signal never awards a car',()=>{
 const p=newProfile(),d=new Drive(p,0,'relay')
 d.begin()
 const first=d.vehicles[0].s
 for(let i=0;i<360;i++)d.step(idle())
 assert.equal(first,d.vehicles[0].s)
 assert.equal(d.countdown,1.9);assert.equal(d.time,0);assert.equal(p.cash,950)
 d.step(go);assert.equal(d.waiting,false)
 d.vehicles=[];d.countdown=0
 d.time=d.relay.show.seconds+2;d.s=d.start+d.goal-.05;d.speed=60
 for(const g of d.relay.show.gates)d.relay.cross(g.at,g.lane*LANE,d.speed,6)
 d.step(go)
 assert.equal(d.finish,1);assert.equal(d.won,false);assert.equal(d.relay.hits,4)
 assert.equal(p.air.length,0);assert.equal(chooseCar(p,2),false)
 assert.equal(p.cash,950)
})

test('the three broadcasts require lane accuracy, a linked signal and a minimum crossing speed',async()=>{
 const {Relay}=await import('../src/prototypes/lowbeam/relay.ts')
 const a=new Relay(0)
 assert.equal(a.cross(a.next.at-.01,0,52,1),undefined)
 assert.equal(a.cross(a.next.at,0,52,1),'centre')
 assert.equal(a.cross(a.next.at,-LANE+1.59,52,2),'lock')
 assert.equal(a.cross(a.next.at,0,52,3),'miss')
 assert.equal(a.ready,false)
 const b=a.copy();b.cross(b.next.at,0,52,4);assert.equal(b.ready,true)
 assert.equal(a.log.length,3);assert.equal(a.ready,false)
 const c=new Relay(1)
 for(const [i,g] of c.show.gates.entries())c.cross(g.at,g.lane*LANE+((i===2||i===5)?3:0),47,i+1)
 assert.equal(c.hits,4);assert.equal(c.longest,2);assert.equal(c.ready,false)
 const d=new Relay(2)
 assert.equal(d.cross(d.next.at,d.next.lane*LANE,d.show.floor-.01,11),'slow')
 assert.equal(d.cross(d.next.at,d.next.lane*LANE,d.show.floor,18),'centre')
 assert.equal(d.hits,1)
})

test('radio pilot earns the Tobi, including on legacy saves, without contaminating duel or trial times',()=>{
 const p=newProfile(),d=new Drive(p,0,'relay')
 const input=pilot('button',121,0,41),t=new Tape()
 d.begin();const pre=p.cash
 for(let n=0;!d.finish&&n<120*110;n++){
   const a=input(d)
   if(d.racing)t.record(d,a)
   d.step(a)
 }
 assert.equal(d.finish,1);assert.equal(d.won,true);assert.equal(d.unlocked,true)
 assert.equal(p.cash-pre,d.relay.show.prize+d.earned+(d.relay.clear?180:0)+45*d.relay.centres)
 assert.equal(p.air[0].time,d.time);assert.equal(p.air[0].score,d.relay.hits)
 assert.equal(p.records.length,0);assert.equal(p.beaten,0)
 assert.equal(chooseCar(p,2),true)
 const freeze=JSON.stringify(p)
 const replay=t.seek(t.seconds)
 assert.deepEqual(replay.relay.log,d.relay.log);assert.equal(replay.relay.stamp,d.relay.stamp)
 assert.equal(replay.car,0);assert.equal(t.seek(.2).relay.log.length,0)
 assert.deepEqual(t.seek(t.seconds).relay.log,d.relay.log)
 assert.equal(JSON.stringify(p),freeze)
})

test('friction heats the axle under load and moving air cools it without heating at rest',()=>{
 for(const car of [0,1,2]){
   const d=strip(car,0);
   // Hold the parking brake too. A sustained foot brake alone selects reverse.
   for(let i=0;i<180;i++)d.step({...idle(),hand:true,brake:1});
   assert.ok(!d.reverse&&d.speed===0);
   assert.equal(d.rotors.front.glow+d.rotors.rear.glow,0);
   d.speed=80;d.gear=5;
   const hot=[0,0];
   for(let i=0;i<1200&&d.speed>.1;i++){
     d.step({...idle(),brake:1,wet:.65});
     hot[0]=Math.max(hot[0],d.rotors.front.glow);
     hot[1]=Math.max(hot[1],d.rotors.rear.glow);
   }
   assert.ok(d.speed<=.1&&hot[0]>.45&&hot[0]>hot[1]&&hot[1]>.2,JSON.stringify({car,hot}));
   const rest=d.rotors.copy(),dry=d.rotors.copy(),wet=d.rotors.copy();
   const start=rest.front.skin;
   for(let i=0;i<1200;i++){
     rest.step(car,FIXED,0,15,0,0);dry.step(car,FIXED,60,0,0,0);wet.step(car,FIXED,60,0,0,1);
   }
   assert.ok(start>rest.front.skin&&rest.front.skin>dry.front.skin&&dry.front.skin>wet.front.skin);
   assert.equal(start,d.rotors.front.skin);
 }
});
test('a replay crossing a weather edit keeps both brake temperatures and the old surface state',()=>{
 const d=new Drive(newProfile(),0,'cruise'),t=new Tape();d.begin();d.countdown=0;d.speed=78;d.vehicles=[];
 const trace=[];
 for(let i=0;i<760;i++){
   const control={...idle(),brake:i<360?.79:0,gas:i>500?.5:0,hand:i>=400&&i<424,wet:i<115?.98:0};
   t.record(d,control);d.step(control);
   trace.push(d.rotors.copy());
 }
 for(const j of [42,572,745,252,388,314,445,712,760]){
    assert.deepEqual(t.seek(j*FIXED).rotors,trace[j-1]);
 }
 assert.ok(trace[365].front.glow>trace[91].front.glow);
 assert.deepEqual(d.rotors,trace.at(-1));
});

test('every walk order persists across a reload, unlocks just one paint and cannot pay twice',async()=>{
 const {fit,desk}=await import('../src/prototypes/lowbeam/on-foot/stations.ts');
 const {calls,canPaint}=await import('../src/prototypes/lowbeam/on-foot/calls.ts');
 const {storageKey,load}=await import('../src/prototypes/lowbeam/save.ts');
 const slots=['localStorage','sessionStorage'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]),raw=new Map();
 for(const [k] of slots)Object.defineProperty(globalThis,k,{configurable:true,value:{getItem:k=>raw.get(k),setItem:(k,v)=>raw.set(k,v)}});
 try{
   const legacy=newProfile();delete legacy.carry;delete legacy.rounds;
   raw.set(storageKey,JSON.stringify({tune:legacy}));
   let game=load();assert.equal(game.profile.carry,-1);assert.equal(game.profile.rounds,0);
   assert.equal(desk('paint',game.profile,game.opt).items.length,8);
   for(const i of [1,0,2]){
     const cash=game.profile.cash;
     assert.equal(fit(game.profile,'paint',12+i),undefined);
     assert.equal(fit(game.profile,'take',i).cue,'can');
     assert.equal(fit(game.profile,'give',(i+1)%3),undefined);
     game.save();game=load();
     const p=game.profile;assert.equal(p.carry,i);
     assert.equal(fit(p,'give',i).cue,'can');
     assert.equal(p.carry,-1);assert.equal(p.cash,cash);assert.ok(canPaint(p,12+i));
     assert.equal(fit(p,'take',i),undefined);assert.equal(fit(p,'give',i),undefined);
     assert.ok(fit(p,'paint',12+i));assert.equal(p.paint,calls[i].tint);
     assert.equal(canPaint(p,8),false);
     p.carry=i;game.save();game=load();assert.equal(game.profile.carry,-1);
   }
   const {profile:p,opt}=game;assert.equal(p.rounds,7);
   assert.equal(desk('paint',p,opt).items.length,11);
   assert.ok(desk('drinks',p,opt).items.every(b=>b.disabled));
   p.air=[{time:50,score:4},{time:60,score:6},{time:80,score:10}];
   assert.equal(desk('paint',p,opt).items.length,15);assert.ok(chooseCar(p,2));
   assert.ok(fit(p,'paint',13));assert.equal(p.paint,calls[1].tint);
   assert.ok(chooseCar(p,0));assert.equal(p.paint,calls[2].tint);
   assert.ok(chooseCar(p,2));assert.equal(p.paint,calls[1].tint);
 }finally{for(const [k,v] of slots)if(v)Object.defineProperty(globalThis,k,v);else Reflect.deleteProperty(globalThis,k);}
});

test('a walk-up purchase uses the same wallet and fitted stages as the workshop',async()=>{
 const {fit,desk}=await import('../src/prototypes/lowbeam/on-foot/stations.ts');
 const {defaults}=await import('../src/prototypes/lowbeam/preferences.ts');
 const p=newProfile();
 for(const [kind,i] of [['part',5],['part',NaN],['paint',8],['car',1],['car',2],['wing',3],['rims',3],['give',0],['take',3]])assert.equal(fit(p,kind,i),undefined);
 assert.deepEqual(p,newProfile());
 assert.ok(fit(p,'part',1));assert.ok(fit(p,'part',0));assert.equal(p.cash,90);
 assert.deepEqual(p.upgrades,[1,1,0]);
 assert.equal(fit(p,'part',2),undefined);assert.equal(p.cash,90);
 assert.ok(desk('work',p,defaults()).items.every(i=>i.disabled));
 const d=new Drive(p,0,'cruise');const race=d.snapshot();
 assert.ok(fit(p,'take',2));assert.ok(fit(p,'give',2));assert.equal(race.profile.rounds,0);
 assert.equal(race.profile.carry,-1);assert.equal(p.rounds,4);
});

test('boarding clears the sill while the door is open and stepping back restores the same place',async()=>{
 const {Boarding}=await import('../src/prototypes/lowbeam/on-foot/boarding.ts');
 const {Walker}=await import('../src/prototypes/lowbeam/on-foot/path.ts');
 for(let i=0;i<3;i++)for(const hz of [10,30,72,144]){
   const p=new Walker();p.x=1.54;p.z=.73;p.pitch=-.38;p.yaw=-1.8;
   const trip=new Boarding(p,i,false),events=[],sound=k=>events.push(k);
   const start=[p.x,p.z,p.eye,p.pitch,p.yaw,p.roll,p.fov];
   let state='';
   for(let j=0;j<hz*5&&!state;j++){
     state=trip.advance(p,1/hz,1.77,1,sound);
     assert.ok(p.door>=0&&p.door<=1);
     assert.ok(p.fov>=57&&p.fov<=69);
     if(p.x<1.27&&p.x>.59)assert.equal(p.door,1);
   }
   assert.equal(state,'seated');assert.equal(p.sealed,1);assert.deepEqual(events,['handle','door']);
   const {x,y,z}=trip.spec.eye;
   assert.ok(Math.hypot(p.x-x,p.eye-y,p.z-z)<1e-7);
   p.turn(-1.5,-.42);trip.back(p);state='';
   for(let j=0;j<hz*5&&!state;j++)state=trip.advance(p,1/hz,1.77,1,sound);
   assert.equal(state,'back');assert.equal(p.aboard,false);assert.deepEqual(events,['handle','door','handle','door']);
   const finish=[p.x,p.z,p.eye,p.pitch,p.yaw,p.roll,p.fov];
   assert.ok(finish.every((v,i)=>Math.abs(v-start[i])<1e-7));
 }
});
test('skip, reduced motion and mid-boarding cancellation end in exactly one camera state',async()=>{
 const {Boarding}=await import('../src/prototypes/lowbeam/on-foot/boarding.ts');
 const {Walker}=await import('../src/prototypes/lowbeam/on-foot/path.ts');
 for(const t of [.12,.55,.93,1.22,1.59,1.81,2.3,2.6,2.9]){
   const p=new Walker();p.x=2.5;p.z=.66;
   const b=new Boarding(p,2,true);
   for(let f=0;f<Math.floor(t*60);f++)assert.equal(b.advance(p,1/60,.53,1,()=>{}),'');
   b.back(p);b.skip();assert.equal(b.advance(p,1/60,.53,1,()=>{}),'back');
   assert.equal(p.door,0);assert.equal(p.aboard,false);assert.equal(p.x,2.5);
 }
 for(const method of ['skip','reduce']){
   const p=new Walker(),b=new Boarding(p,1,true);
   if(method==='skip')b.skip();
   const cues=[];assert.equal(b.advance(p,.01,.45,method==='skip'?1:0,k=>cues.push(k)),'road');
   assert.deepEqual(cues,['door']);assert.equal(p.sealed,1);
 }
});

test('a quay handoff needs the right cargo and an aim at the visible drum',async()=>{
  const {Walker}=await import('../src/prototypes/lowbeam/on-foot/path.ts');
  const {calls}=await import('../src/prototypes/lowbeam/on-foot/calls.ts');
  const {closest}=await import('../src/prototypes/lowbeam/on-foot/stations.ts');
  const p=new Walker(),c=calls[1];
  Object.assign(p,{x:c.x+2,z:c.z,yaw:-Math.PI/2,pitch:-.31});
  for(const aspect of [1.777,.465]){
    assert.equal(closest(p,1,aspect)?.key,'drop1');
    assert.notEqual(closest(p,2,aspect)?.key,'drop1');
    p.yaw=-.59;
    assert.notEqual(closest(p,1,aspect)?.key,'drop1');
    p.yaw=-Math.PI/2;
    p.x=c.x+2.61;assert.notEqual(closest(p,1,aspect)?.key,'drop1');p.x=c.x+2;
  }
});

test('pair driving never stakes cash, writes duel times, or skips a driver',async()=>{
 const {presets}=await import('../src/prototypes/lowbeam/drive.ts');
 const {chase}=await import('../tools/three-nights/lowbeam/pair-line.mjs');
 const p=newProfile();
 for(const id of [3,0,3]){
   const d=new Drive(p,id),money=p.cash;
   d.join();d.begin();assert.equal(p.cash,money);
   assert.equal(d.fee,0);assert.ok(d.waiting);
   for(let t=0;t<90;t++)d.step(idle());
   assert.equal(d.time,0);assert.equal(d.rivalS,d.start+15);
   const input=idle(),run=chase(id,0);
   const tape=new Tape();
   let j=0,frame=0;
   while(!d.finish&&frame<260*120){
     const row=run.commands[j];
     if(row&&frame===row[0]){
       Object.assign(input,{steer:row[1],gas:row[2],brake:row[3],boost:!!row[4]});j++;
     }
     if(d.racing)tape.record(d,input);
     d.step(input);frame++;
   }
   assert.ok(d.won);assert.equal(d.pair.sets,run.summary.sets);
   assert.equal(p.cash,money+d.earned+d.pair.prize);
   assert.ok(p.pairs[id]>0);assert.equal(p.beaten,0);assert.deepEqual(p.records,[]);
   assert.deepEqual(presets(p),[0,1,3]);
   const saved=JSON.stringify(p),clone=d.snapshot();
   clone.pair.hits=0;clone.profile.pairs[id]=99;
   assert.ok(d.pair.ready);
   const frame2=tape.seek(tape.seconds*.8);
   assert.ok(frame2.pair.hits>0&&frame2.pair.hits<=d.pair.hits);
   assert.notEqual(frame2.pair,d.pair);
   d.bank();d.step(input);d.runOut().next();
   assert.equal(JSON.stringify(p),saved);
 }
});
test('a pair requires a real lift and recovery after contact',()=>{
 const d=new Drive(newProfile());d.join();
 const run=(gap,seconds)=>{
   for(let i=0;i<seconds*120;i++){
     d.time+=FIXED;d.rivalS=d.s+gap;d.pair.step(d,FIXED);
   }
 };
 d.speed=d.rivalSpeed=40;d.gas=1;
 run(2,2);run(46,2);assert.equal(d.pair.hits,0);
 run(20,2);run(-15,2);assert.equal(d.pair.hits,2);
 run(16,5);assert.equal(d.pair.hits,2);
 d.gas=0;run(16,.21);assert.equal(d.pair.wave,-10);
 run(16,.79);d.gas=1;
 const blink=d.pair.wave;
 assert.ok(blink>d.time-.79&&blink<d.time-.67);
 const copy=d.snapshot();
 assert.deepEqual([-.2,.09,.22,.35,.52].map(t=>copy.pair.flash(blink+t)),[0,1,0,.78,0]);
 d.impacts++;run(16,1.5);assert.equal(d.pair.links,0);assert.equal(d.pair.hits,2);
 run(16,1);run(-21,2);assert.equal(d.pair.sets,2);
 assert.equal(d.pair.ready,true);
 assert.equal(d.pair.instruction(d,false),'LIFT FOR EXTRA PAIR');
 d.s=d.start+d.goal-140;
 assert.equal(d.pair.instruction(d,false),'FINISH THE RUN');
});
test('a full-throttle pair attempt cannot earn High Water or consume a wager',()=>{
 const p=newProfile(),d=new Drive(p,2),cash=p.cash,input=pilot('button');
 d.join();d.begin();
 for(let f=0;f<24000&&!d.finish;f++)d.step({...input(d),gas:1,brake:0});
 assert.ok(d.finish&&!d.won);assert.equal(d.reward,d.earned);
 assert.equal(p.cash,cash+d.earned);assert.ok(d.pair.sets<=1);
 assert.deepEqual(p.pairs,[]);assert.equal(p.beaten,0);
});
test('dinners advance only on pickup and handoff, and are separate from workshop orders',async()=>{
 const {Visit,places}=await import('../src/prototypes/lowbeam/meet/visit.ts');
 const {canPaint}=await import('../src/prototypes/lowbeam/on-foot/calls.ts');
 const {Walker}=await import('../src/prototypes/lowbeam/on-foot/path.ts');
 const p=newProfile(),cues=[];
 const meet=new Visit(p,{},{
   persist(){},note(){},tune(){},cue(c){cues.push(c);}
 });
 const w=new Walker();p.carry=2;
 for(const i of [4,3,0,1,2]){
   const advance=t=>{for(let n=0;n<t*120;n++)meet.update(w,FIXED,'');};
   Object.assign(w,places[5].approach);
   meet.order('cook-'+i,'udon');advance(1.5);meet.pickUp();assert.equal(p.udon,-1);
   advance(.15);meet.pickUp();assert.equal(p.udon,i);assert.equal(meet.target,i);
   meet.order('give','host'+((i+1)%5));assert.equal(p.udon,i);assert.equal(canPaint(p,15+i),false);
   Object.assign(w,places[i].approach);
   meet.order('give','host'+i);meet.order('give','host'+i);
   assert.equal(p.udon,-1);assert.equal(canPaint(p,15+i),true);
   meet.order('mix','host'+i);assert.equal(p.paint,drivers[i].paint);
   advance(.61);assert.equal(meet.state.serve,0);
 }
 assert.equal(cues.filter(x=>x==='thank').length,5);
 assert.equal(p.dinner,31);assert.equal(p.carry,2);assert.equal(p.rounds,0);
 assert.equal(p.cash,950);assert.equal(p.beaten,0);
});

test('the engine cover follows the latch, can reverse and stays parked while fitting parts',async()=>{
 const {hoodSpecs}=await import('../src/prototypes/lowbeam/cars/hood-spec.ts');
 const {Walker}=await import('../src/prototypes/lowbeam/on-foot/path.ts');
 const {Bonnet}=await import('../src/prototypes/lowbeam/on-foot/bonnet.ts');
 const {closest,desk,fit}=await import('../src/prototypes/lowbeam/on-foot/stations.ts');
 const {defaults}=await import('../src/prototypes/lowbeam/preferences.ts');
 for(const [car,s] of hoodSpecs.entries())for(const hz of [12,30,60,144]){
   const p=Object.assign(new Walker(),{x:s.eye.x,z:s.eye.z,eye:s.eye.y,yaw:Math.atan2(-s.eye.x,s.eye.z-s.trigger.z)});
   const cover=new Bonnet(),cues=[],play=s=>cues.push(s);
   assert.equal(closest(p,-1,.45,car)?.key,'engine');
   assert.equal(closest(p,-1,1.78,car)?.key,'engine');
   for(const until of [.02,.22,.64,1]){
     cover.lift(p,car,play);
     let i=0;
     do{
       const was=p.hood;
       cover.step(p,car,1/hz,1,play);
       assert.ok(p.hood>=was&&p.hood<=1);i++;
       assert.ok(i<=hz*1.3);
     }while(p.hood<until);
     assert.equal(closest(p,-1,1.78,car)?.key,'engine');
     if(until===1){
       const profile=newProfile();profile.car=car;
       const engine=desk('engine',profile,defaults());
       assert.equal(engine.items.at(-1).key,'shut');
       assert.ok(fit(profile,'part',0));assert.equal(profile.upgrades[0],1);
       cover.step(p,car,.25,1,play);assert.equal(p.hood,1);
       assert.equal(cues.at(-1),'brace');
     }
     cover.lower();
     while(cover.moving){
       const was=p.hood;
       cover.step(p,car,1/hz,1,play);
       assert.ok(p.hood<=was+1e-10&&p.hood>=0);
     }
     assert.equal(p.hood,0);assert.equal(cues.at(-1),'latch');
   }
   assert.equal(cues.filter(k=>k==='catch').length,4);
   assert.equal(cues.filter(k=>k==='brace').length,1);
   assert.equal(cues.filter(k=>k==='latch').length,4);
   p.yaw=-.2;p.pitch=0;cover.lift(p,car,play);cover.step(p,car,.3,0,play);
   assert.equal(p.yaw,-.2);assert.equal(p.pitch,0);assert.ok(p.hood>0);
   cover.step(p,(car+1)%3,.1,1,play);assert.equal(p.hood,0);
 }
});

import {ridge,descent,apron,summit,spanIn,spanOut} from '../src/prototypes/lowbeam/ridge/route.ts';
import {line as bendLine} from '../tools/three-nights/lowbeam/ridge-line.mjs';
import {marks,rank,stages} from '../src/prototypes/lowbeam/ridge/rally.ts';

test('Nami Pass has continuous grade, no loop seam and one physical road in both directions',()=>{
 assert.ok(Math.abs(ridge.at(0).y-49)<1e-6);
 assert.ok(Math.abs(ridge.at(summit).y-346.0865)<.01);
 assert.ok(ridge.at(0).distanceTo(ridge.at(summit))>3000);
 assert.equal(ridge.turns.length,20);
 assert.equal(ridge.turns.filter(c=>Math.abs(c.arc)>=130).length,5);
 assert.ok(ridge.turns.every(t=>t.radius>45));
 for(let s=-apron;s<=summit+apron;s+=2){
   const a=ridge.frame(s),b=descent.frame(summit-s);
   assert.ok(a.f.dot(b.f)<-.999999&&a.r.dot(b.r)<-.999999&&a.u.dot(b.u)>.99999);
   assert.ok(Math.abs(a.f.dot(a.r))<1e-6&&Math.abs(a.u.dot(a.r))<1e-6);
   assert.equal(a.curve,-b.curve);
   assert.ok(Math.abs(a.f.y)<=.112);
   assert.ok(ridge.at(s+.39,-3.2,.8).distanceTo(descent.at(summit-s-.39,3.2,.8))<1e-7);
   assert.equal(s>=spanIn&&s<=spanOut,ridge.bridge(s));
   assert.equal(descent.district(summit-s),ridge.district(s));
   if(ridge.bridge(s))assert.ok(Math.abs(a.curve)<1e-6);
   if(s<summit+apron)assert.ok(Math.abs(a.p.distanceTo(ridge.frame(s+1).p)-1)<.00005);
 }
});

test('a mountain record needs both the clock and the line for a medal',()=>{
 for(const stage of stages){
   assert.equal(rank(stage,stage.gold-.1,marks[1]-1),0);
   for(let i=1;i<=3;i++){
     const t=[0,stage.par,stage.silver,stage.gold][i];
     assert.equal(rank(stage,t,marks[i]),i);
     assert.equal(rank(stage,t+.01,marks[i]),i-1);
     assert.equal(rank(stage,t-.01,marks[i]-1),i-1);
   }
 }
});

test('a stock keyboard trip can earn both stages without changing a port wager or its trial ghost',()=>{
 const p=newProfile(),cost=p.cash;
 p.records[5]=112;
 for(const id of [0,1]){
   const d=new Drive(p,id,'ridge',133),replay=new Tape(),lap=new Lap(id);
   d.begin();
   for(let i=0;i<240;i++)d.step(idle());
   assert.ok(d.waiting&&d.s===0&&d.time===0);
   assert.equal(d.fee,0);
   assert.equal(d.vehicles.length,0);
   let input=go;
   for(let i=0;i<120*360&&!d.finish;i++){
     if(i%18===0)input=bendLine(d,'key',1.1);
     if(d.racing){replay.record(d,input);lap.sample(d);}
     d.step(input);
   }
   assert.ok(d.won&&d.finish&&d.record);
   assert.equal(d.unlocked,id===0);
   assert.ok(d.rally.line>=16&&d.impacts===0);
   assert.equal(d.rally.splits.length,4);
   assert.ok(Math.abs(d.rally.splits[3]-d.time)<.00001);
   assert.equal(p.runs[id].time,d.time);
   assert.equal(p.records[5],112);
   assert.equal(p.beaten,0);
   const snap=JSON.stringify(p);
   lap.duration=d.time;
   const data=lap.pack(),ghost=Lap.unpack(data,d.time,id);
   assert.ok(ghost);
   assert.ok(!Lap.unpack(data,d.time));
   assert.equal(ghost.course,id);
   assert.ok(Math.abs(ghost.timeAt(summit)-d.time)<.075);
   const end=replay.seek(replay.seconds);
   assert.ok(end.finish&&Math.abs(end.time-d.time)<.00001);
   assert.deepEqual(end.rally.log,d.rally.log);
   assert.deepEqual(replay.seek(2).rally.splits,[]);
   const mid=replay.seek(62);
   assert.notEqual(mid.rally,d.rally);
   assert.ok(mid.rally.log.length>0&&mid.rally.log.length<20);
   assert.equal(JSON.stringify(p),snap);
 }
 assert.ok(p.cash>cost);
 assert.notEqual(p.runs[0].time,p.runs[1].time);
});

test('holding straight into the barriers cannot win a stock mountain stage',()=>{
 for(const id of [0,1])for(const car of [0,1,2]){
   const p=newProfile();p.car=car;
   const d=new Drive(p,id,'ridge');
   d.begin();
   for(let i=0;i<120*400&&!d.finish;i++)d.step(go);
   assert.equal(d.rally.log.length,20);
   assert.equal(d.won,false);
   assert.ok(d.finish&&!d.unlocked&&!p.runs[id].seal);
 }
});

test('a bend stays on the pace board through its exit in both directions',()=>{
 for(const id of [0,1]){
   const d=new Drive(newProfile(),id,'ridge'),r=d.rally;
   const c=r.next;
   assert(!r.following(c.apex-1,91));
   assert(!r.following(c.apex,24));
   assert.equal(r.next,c);
   const exit=c.end-5;
   assert.equal(r.following(exit,84),r.corners[1]);
   assert.equal(r.next,c);
   assert.equal(r.warning(exit,84),0);
   assert.ok(r.warning(exit,84,r.corners[1])>.22);
   d.speed=c.pace;d.x=c.side*2.5;d.charge=1;d.s=c.apex+.1;
   r.step(d,c.apex-.1,1/120);
   d.s=c.end-3.8;r.step(d,exit,1/120);
   assert.equal(r.log[0],'perfect');
   assert.equal(r.tempo,0);
   assert.equal(r.next,r.corners[1]);
   assert.equal(r.following(c.end-.2,96),undefined);
 }
});
