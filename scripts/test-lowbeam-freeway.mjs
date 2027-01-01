import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { commute } from '../tools/three-nights/lowbeam/commute.mjs';
import { Drive, FIXED, idle, newProfile } from '../src/prototypes/lowbeam/drive.ts';
import { Tape } from '../src/prototypes/lowbeam/tape.ts';
import { Journey } from '../src/prototypes/lowbeam/freeway/journey.ts';
import { links, startLink } from '../src/prototypes/lowbeam/freeway/layout/index.ts';
import { itinerary, places } from '../src/prototypes/lowbeam/freeway/navigation.ts';
import { load, storageKey } from '../src/prototypes/lowbeam/save.ts';

const gas={...idle(),gas:1};
function opening(link=startLink,s=0,x=-2.4,speed=0,p=newProfile()){
  const d=new Drive(p,0,'cruise');
  const j=new Journey(links,link,p);
  j.s=d.s=s;
  d.speed=speed;
  j.start(d);
  d.x=x;
  j.sync(d);
  d.begin();
  return d;
}

test('every stretch of the motorway can reach all 34 places, even behind us',()=>{
  const split=links.filter(l=>l.next.length===2),merge=links.filter(l=>l.prev.length===2);
  assert.equal(links.length,54);
  assert.equal(split.length,18);
  assert.equal(merge.length,18);
  assert.equal(places.length,34);
  assert.ok(links.reduce((sum,l)=>sum+l.length,0)>145000);
  for(const l of links){
    assert.equal(links[l.id],l);
    for(const next of l.next)assert.ok(links[next].prev.includes(l.id));
    if(l.next.length===2)assert.notEqual(links[l.next[0]].code,links[l.next[1]].code);
    for(const p of places)for(const s of [0,l.length*.5,l.length]){
      const plan=itinerary(links,l,s,p);
      assert.equal(plan.path[0],l.id);
      assert.equal(plan.path.at(-1),p.link);
      let total=p.s-s;
      for(let i=1;i<plan.path.length;i++){
        const before=links[plan.path[i-1]];
        assert.ok(before.next.includes(plan.path[i]));
        total+=before.length;
      }
      assert.ok(Math.abs(plan.distance-total)<1e-7&&total>=0);
      if(l.id===p.link&&s>p.s)assert.ok(plan.path.length>1);
    }
  }
});

test('all motorway joins preserve world heading and the chosen lane, even against GPS',()=>{
  let transitions=0,against=0;
  for(const link of links)for(const [index,next] of link.next.entries()){
    const x=link.next.length===1?0:index===0?-2.4:2.4;
    const d=opening(link.id,link.length-4,x,35),copy=d.snapshot();
    const j=d.freeway;
    const yaw=()=>{const f=d.road.tangent(d.s);return Math.atan2(-f.x,-f.z)+d.yaw;};
    const initial=yaw();
    if(link.next.length>1){
      const goal=places.find(p=>j.preview(p).path[1]===link.next[1-index]);
      assert.ok(goal);
      j.select(goal);
      assert.equal(j.nextFork().recommended,1-index);
      against++;
    }
    for(let i=0;i<66;i++){
      const before=j.at(d.s,d.x),speed=d.speed;
      d.step(gas);copy.step(gas);
      const worldDistance=j.at(d.s,d.x).distanceTo(before);
      assert.ok(Math.abs(worldDistance-(speed+d.speed)*FIXED*.5)<.002);
      assert.ok(Math.abs(Math.sin(yaw()-initial))<1e-6);
    }
    assert.equal(j.link.id,next);
    if(j.target){
      assert.equal(j.path[0],next);
      assert.equal(j.path.at(-1),j.target.link);
    }
    assert.equal(d.scrape+d.impacts,0);
    assert.deepEqual([d.s,d.x,d.speed,d.yaw],[copy.s,copy.x,copy.speed,copy.yaw]);
    transitions++;
  }
  assert.equal(transitions,72);
  assert.equal(against,36);
});

test('a live fork choice, traffic and the route history replay through a seek',()=>{
  const d=opening(),t=new Tape(),f=d.freeway;
  f.select(places[2]);
  const key=v=>[v.s,v.x,v.yaw,v.speed,v.freeway.link.id,v.freeway.s,v.freeway.path.slice(),
    v.earned,v.passes,v.freeway.flow.nearby.map(c=>[c.id,c.link.id,c.x,c.s,c.speed,c.touched])];
  const rows=[];
  for(let i=0;i<120*26&&d.s<730;i++){
    if(i%83===0)rows.push([t.seconds,key(d)]);
    t.record(d,gas);d.step(gas);
  }
  assert.equal(f.link.id,1);
  assert.ok(f.visited[1]);
  assert.equal(f.target.id,2);
  assert.ok(d.passes>0&&!d.impacts);
  const rewards=d.earned,profile=d.profile;
  d.bank();
  assert.equal(profile.cash,950+rewards);
  assert.ok(profile.book.roads[0]&&profile.book.roads[1]&&!profile.book.roads[2]);
  const frozen=JSON.stringify(profile);
  for(const [at,row] of rows.reverse())assert.deepEqual(key(t.seek(at)),row);
  const rerun=t.seek(t.seconds);
  assert.deepEqual(key(rerun),key(d));
  rerun.bank();d.bank();
  assert.equal(JSON.stringify(profile),frozen);
});

test('a clean kilometre pays a personal best, contact rejects it, and only banked trips persist',()=>{
  const p=newProfile(),gate=places.find(p=>p.kind==='sprint');
  const start=opening(gate.link,gate.s-.12,0,50,p);
  start.step(gas);
  assert.equal(start.freeway.sprint.place.id,gate.id);
  assert.ok(!p.book.stamps[gate.id]);
  const hit=start.snapshot(),slower=start.snapshot();
  function land(d,t,contact=false){
    const j=d.freeway;
    d.time=j.sprint.start+t;
    // Last integration interval, after the chassis has travelled 1 km.
    d.s=j.sprint.at+.045;
    j.sync(d);j.traffic(d,0);
    if(contact)d.bump=.24;
    j.endStep(d,d.s-.31,FIXED);
    assert.equal(j.sprint,undefined);
    return d.earned;
  }
  assert.equal(land(hit,16,true),0);
  assert.equal(hit.freeway.times[gate.id],0);
  assert.equal(land(start,18),250);
  assert.ok(start.freeway.times[gate.id]<18&&start.freeway.times[gate.id]>17.99);
  slower.freeway.times[gate.id]=start.freeway.times[gate.id];
  assert.equal(land(slower,19),110);
  start.bank();start.bank();
  assert.equal(p.cash,1200);
  assert.ok(p.book.stamps[gate.id]);
  assert.equal(p.book.times[gate.id],start.freeway.times[gate.id]);
});

test('a visit can continue from the overlook with zero trip distance',()=>{
  const d=new Drive(newProfile(),0,'cruise');
  const j=new Journey(links,startLink,d.profile);
  const meet=places.find(p=>p.kind==='meet');
  j.start(d,meet);d.begin();
  assert.equal(j.link.id,meet.link);
  assert.equal(d.distance,0);
  assert.ok(j.stamps[meet.id]&&j.s>meet.s);
  assert.equal(j.arrival,undefined);
  d.step(gas);
  assert.ok(d.distance<1&&d.distance>0);
  assert.equal(d.earned,0);
  d.bank();
  assert.equal(d.profile.travelled,0);
});

test('road records survive a reload, ignore malformed entries and leave older saves playable',()=>{
  const desc=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const tab=Object.getOwnPropertyDescriptor(globalThis,'sessionStorage');
  const restore=(key,old)=>old?Object.defineProperty(globalThis,key,old):Reflect.deleteProperty(globalThis,key);
  let text=JSON.stringify({tune:{cash:1730},prefs:{cam:1}});
  try{
    Object.defineProperty(globalThis,'sessionStorage',{value:undefined,configurable:true});
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
      getItem(k){return k===storageKey?text:null;},setItem(k,v){assert.equal(k,storageKey);text=v;}
    }});
    const save=load();
    assert.deepEqual(save.profile.book,{roads:[],stamps:[],times:[]});
    save.profile.book={roads:[true,false],stamps:[false,true],times:[0,18.719]};
    assert.equal(save.profile.condition.length,3);
    assert.ok(save.profile.condition.every(v=>v.fuel===1&&!v.wearLeft));
    save.profile.condition[1].fuel=.5;
    save.profile.condition[2].wearRight=.77;
    save.opt.response=1.37;
    assert.equal(save.save(),'local');
    const back=load();
    assert.deepEqual(back.profile.condition,save.profile.condition);
    assert.equal(back.opt.response,1.37);
    assert.equal(back.profile.cash,1730);
    assert.deepEqual(back.profile.book,save.profile.book);
    text=JSON.stringify({tune:{condition:[{fuel:-5,wearLeft:1.9,wearNose:'nan'},false,{fuel:'42'}],book:{roads:[1,true],stamps:'wrong',times:[-2,14,true,null,'52',1e9]}},prefs:{response:100,cam:3}});
    const bad=load();
    assert.deepEqual(bad.profile.condition[0],{fuel:0,wearLeft:1,wearRight:0,wearNose:0});
    assert.equal(bad.profile.condition[2].fuel,1);
    assert.equal(bad.opt.response,1.6);
    assert.equal(bad.opt.cam,3);
    assert.deepEqual(bad.profile.book,{roads:[false,true],stamps:[],times:[0,14,0,0,0,0]});
  }finally{restore('localStorage',desc);restore('sessionStorage',tab);}
});

test('the fork nose deflects and dents a car driven directly into the divider',()=>{
  for(const x of [-.15,-1e-7,0,1e-7,.15]){
    const d=opening(0,links[0].length-4,x,55);
    let swaps=0;
    for(let i=0;i<210;i++){
      const before=d.freeway.link.id;
      d.step(gas);
      if(d.freeway.link.id!==before)swaps++;
    }
    assert.equal(swaps,1,'a straight car never oscillates between ramps');
    assert.equal(d.freeway.link.id,x>0?2:1);
    assert.ok(d.wearNose>.1&&d.wearNose<=.34&&d.impacts===1&&d.speed<32,JSON.stringify([d.wearNose,d.impacts,d.speed]));
  }
});

test('all 13 service bays stop a slow car on the left, keep through lanes open and restore the right car',()=>{
  const all=places.filter(p=>p.kind==='fuel');
  assert.equal(all.length,13);
  for(const pump of all){
    const p=newProfile();
    p.car=pump.id%3;
    const road=links[pump.link];
    assert.equal(road.half(pump.s),4.8);
    assert.ok(!road.tunnel(pump.s)&&!road.bridge(pump.s));
    const d=opening(pump.link,pump.s-123,2.4,18,p);
    const j=d.freeway;
    assert.equal(j.forecourt,pump);
    assert.ok(!j.dock(d),'wrong lane');
    d.speed=40;d.x=-2.4;
    assert.ok(!j.dock(d),'too fast');
    d.speed=20;
    d.fuel=.26;d.wearLeft=.5;d.wearNose=.33;
    j.select(pump);
    assert.ok(!j.dock(d),'a slow left-lane pass is not a stop');
    d.s=pump.s-3;d.x=-9.2;d.speed=2;j.sync(d);
    assert.ok(!j.dock(d),'keep rolling through the pump lane');
    d.speed=0;
    for(let tick=0;tick<24;tick++)d.step(idle());
    assert.equal(j.arrival,pump);
    const before=d.s;
    assert.equal(j.dock(d),pump);
    assert.equal(j.s,before); // A local stop moves the camera only.
    assert.equal(j.target,null);
    assert.equal(j.remaining,0);
    assert.equal(d.x,-9.2);
    assert.ok(d.leftLimit<=-10.4&&d.leftLimit>=-10.55);
    assert.ok(Math.abs(d.rightLimit-3.78)<.001);
    const state=[d.time,d.speed,d.s,d.fuel,d.damage,d.earned,d.clock];
    d.step(gas);
    assert.deepEqual([d.time,d.speed,d.s,d.fuel,d.damage,d.earned,d.clock],state);
    const damage=d.damage;
    j.service(d,'fuel');
    assert.equal(d.fuel,1);assert.equal(d.damage,damage);
    j.service(d,'repair');
    assert.equal(d.damage,0);assert.equal(d.fuel,1);
    j.leave(d);
    assert.ok(!j.servicing&&j.stamps[pump.id]&&j.visited[pump.link]);
    assert.equal(d.s,before);assert.equal(d.earned,0);assert.equal(p.cash,950);
    assert.deepEqual(p.condition,newProfile().condition);
    for(let i=0;i<90;i++)d.step(gas);
    assert.ok(d.s>before&&d.fuel<1&&d.damage===0);
  }
});

test('leaving a job unfinished allows its own pump to reopen before the merge',()=>{
  const pump=places.find(p=>p.kind==='fuel');
  const d=opening(pump.link,pump.s-3,-9.2);
  const j=d.freeway;
  d.wearRight=.58;d.fuel=.44;
  j.dock(d);j.leave(d);
  assert.equal(j.dock(d),pump);
  assert.equal(d.fuel,.44);
  j.service(d,'fuel');j.leave(d);
  assert.equal(j.dock(d),pump);
  assert.ok(d.damage>0);
  j.service(d,'repair');j.leave(d);
  assert.equal(d.fuel,1);assert.equal(d.damage,0);
  assert.ok(!j.canStop(d)&&!j.forecourt);
  assert.equal(d.distance,0);
});

test('hitting the taper after a pump deflects the car off the rail in the direction of travel',()=>{
  for(const site of places.filter(p=>p.kind==='fuel')){
    const d=opening(site.link,site.s+80,-9.2,20);
    let before;
    for(let tick=0;tick<300&&!d.scrape;tick++){before=d.yaw;d.step(idle());}
    assert.ok(d.wearLeft>0&&d.wearRight===0&&d.wearNose===0);
    const slope=d.freeway.apronSlope();
    assert.ok(slope>.1);
    // The contact redirects velocity at once. Rotation takes several
    // ticks, with no second collision or instant camera snap.
    assert.ok(d.lateral>d.speed*slope&&d.yaw<before&&d.yaw>before-.01);
    for(let tick=0;tick<120;tick++){
      const previous=d.yaw;
      d.step(idle());
      assert.ok(Math.abs(d.yaw-previous)<.014&&d.x>d.leftLimit,site.name);
      if(tick===19)assert.ok(d.x>d.leftLimit+.03&&d.yaw<-.1,site.name);
    }
    assert.ok(d.x>d.leftLimit+.6&&Math.abs(Math.sin(d.yaw)*d.speed+d.lateral)<.06);
  }
});

test('stock cars can drive from North Quay to service and merge using only digital controls',()=>{
  for(const car of [0,1,2]){
    const p=newProfile();p.car=car;
    const d=opening(0,0,-2.4,0,p),j=d.freeway;
    j.select(j.nearestPump());
    assert.deepEqual(j.path,[0,1,3,37]);
    const path=[];
    let next=0,input,stop=0,contact=false;
    for(let tick=0;tick<200*120;tick++){
      if(path.at(-1)!==j.link.id)path.push(j.link.id);
      if(tick>=next){
        next=tick+16;
        input=commute(d,stop>0);
        if(input.ready){
          assert.equal(j.dock(d)?.name,'Market Slip');
          stop=d.s;
          assert.ok(d.fuel<1&&d.damage===0);
          j.service(d,'fuel');j.leave(d);
          input=commute(d,true);
        }
        assert.ok([-1,0,1].includes(input.steer));
      }
      d.step(input);
      contact||=!!(d.scrape||d.impacts||d.bump);
      if(stop&&d.s>stop+230)break;
    }
    assert.deepEqual(path,[0,1,3,37]);
    assert.ok(!contact&&stop>0&&d.s>stop+230&&Math.abs(d.x+2.4)<1,JSON.stringify([car,d.time,d.x,d.impacts,stop,d.s]));
    assert.equal(d.damage,0);
  }
});

test('even the longest directed stretch to the nearest fuel stop is under 12 km',()=>{
  const stations=places.filter(p=>p.kind==='fuel');
  const mileposts=[...links.map(l=>[l,0]),...stations.map(p=>[links[p.link],p.s+.01])];
  for(const [link,s] of mileposts){
    const nearest=Math.min(...stations.map(p=>itinerary(links,link,s,p).distance));
    assert.ok(nearest<12000,link.name+' '+nearest);
  }
  // No possible choice of ramps strands a driver in a cycle with no fuel.
  const clear=new Set(stations.map(p=>p.link));
  const path=new Set();
  function visit(id){
    if(clear.has(id))return;
    assert.ok(!path.has(id),'unserved cycle at '+id);
    path.add(id);
    for(const next of links[id].next)visit(next);
    path.delete(id);clear.add(id);
  }
  for(const link of links)visit(link.id);
});

test('a tow, service and GPS changes survive straight playback and seeks without minting rewards',()=>{
  const d=opening(0,10,-2.4,21),j=d.freeway,t=new Tape();
  d.wearLeft=.44;d.wearRight=.13;
  d.fuel=.00001;
  const row=car=>[car.freeway.link.id,car.freeway.s,car.s,car.x,car.speed,car.damage,car.fuel,car.earned,
    car.freeway.target?.id,car.freeway.path.slice(),car.freeway.flow.nearby.map(c=>[c.id,c.link.id,c.s])];
  const samples=[];
  for(let i=0;i<500;i++){
    if(i===52){j.select(places[2]);t.mark(d);}
    if(i===138){
      assert.equal(d.fuel,0);assert.equal(d.gas,0);
      const nearest=j.nearestPump(),dist=d.distance;
      j.sprint={place:places[1],start:0,at:d.s+930,dirty:false};
      assert.equal(j.dock(d),nearest);
      assert.equal(j.sprint,undefined);
      assert.equal(d.distance,dist);assert.equal(d.earned,0);
      assert.equal(j.target.id,2);
      j.service(d,'repair');assert.equal(d.damage,0);assert.equal(d.fuel,0);
      j.service(d,'fuel');j.leave(d);t.mark(d);
      assert.equal(d.fuel,1);
    }
    if(i===240){j.select(null);t.mark(d);}
    if(i%31===0||[51,52,137,138,239,240].includes(i))samples.push([t.seconds,row(d)]);
    t.record(d,gas);d.step(gas);
  }
  for(const [when,actual] of [...samples,...samples.slice().reverse()])assert.deepEqual(row(t.seek(when)),actual);
  assert.deepEqual(row(t.seek(t.seconds)),row(d));
  assert.equal(d.impacts,0);
});

test('fuel and wear are per vehicle and never contaminate a timed or port run',()=>{
  for(const car of [0,1,2]){
    const profile=newProfile();
    profile.car=car;
    profile.condition[car]={fuel:.235,wearLeft:.44,wearRight:.2,wearNose:.16};
    const d=opening(0,0,-2.4,16,profile);
    assert.ok(d.damage>.4&&d.fuel===.235);
    d.freeway.service(d,'repair');
    assert.ok(d.damage>.4);
    const clean=d.snapshot();clean.wearNose=clean.wearLeft=clean.wearRight=0;
    for(let i=0;i<380;i++){d.step(gas);clean.step(gas);}
    assert.ok(d.fuel<.235&&d.speed<clean.speed);
    d.bank();
    assert.equal(profile.condition[car].fuel,d.fuel);
    assert.equal(profile.condition[(car+1)%3].fuel,1);
    for(const mode of ['time','duel','ridge','cruise','relay']){
      const spare=new Drive(profile,0,mode);
      assert.equal(spare.damage,0);assert.equal(spare.fuel,1);
      spare.saveCondition();
      assert.equal(profile.condition[car].fuel,d.fuel);
    }
  }
});
