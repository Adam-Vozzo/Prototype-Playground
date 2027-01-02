import {load} from '../src/prototypes/lowbeam/save.ts';
import {drivingPad} from '../src/prototypes/lowbeam/controls.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Euler,Vector3} from 'three';
import {Drive,FIXED,newProfile,idle} from '../src/prototypes/lowbeam/drive.ts';
import {Tape} from '../src/prototypes/lowbeam/tape.ts';
import {Presentation,viewDelay} from '../src/prototypes/lowbeam/presentation.ts';
import {seatView} from '../src/prototypes/lowbeam/mount.ts';
import {Journey} from '../src/prototypes/lowbeam/freeway/journey.ts';
import {allLinks as roads,links,reverseId,backStation} from '../src/prototypes/lowbeam/freeway/layout/index.ts';
import {places,returnPlaces,allPlaces,itinerary} from '../src/prototypes/lowbeam/freeway/navigation.ts';
import {workshop,stand} from '../src/prototypes/lowbeam/freeway/visit.ts';

const accelerate={...idle(),gas:1};
const brake={...idle(),brake:1};
function drive(link=0,s=200,x=-2.4,car=0,speed=0) {
  const p=newProfile();
  p.car=car;
  const d=new Drive(p,0,'cruise');
  const j=new Journey(roads,link,p);
  d.s=j.s=s;d.speed=speed;
  j.start(d);
  d.x=x;j.sync(d);d.begin();
  return d;
}
function step(d,n,input=idle()){for(let i=0;i<n;i++)d.step(input);}
const near=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,JSON.stringify({a,b,tol}));

test('each side of the median reaches its 34 sites and routes to its own pump',()=>{
  assert.equal(roads.length,108);
  assert.equal(allPlaces.length,68);
  for(const [i,p] of allPlaces.entries())assert.equal(i,p.id);
  let count=0;
  for(const road of roads){
    const other=roads[reverseId(road.id)];
    assert.deepEqual(other.next,[...road.prev].reverse().map(reverseId));
    for(const s of [0,road.length*.5,road.length]){
      const peer=backStation(road,s);
      near(backStation(other,peer),s);
      const v=road.tangent(s),w=other.tangent(peer);
      assert.ok(v.dot(w)<-.97);
      const span=road.at(s).distanceTo(other.at(peer));
      assert.ok(span>=11.31,road.name+' '+span);
      const stops=road.id<links.length?places:returnPlaces;
      for(const place of stops){
        const route=itinerary(roads,road,s,place);
        assert.equal(route.path[0],road.id);
        assert.equal(route.path.at(-1),place.link);
        let len=place.s-s;
        for(let k=1;k<route.path.length;k++){
          const from=roads[route.path[k-1]];
          assert.ok(from.next.includes(route.path[k]));
          len+=from.length;
        }
        near(route.distance,len);
        assert.ok(route.distance>=0);count++;
      }
      const j=new Journey(roads,road.id,newProfile());
      j.s=s;
      const pump=j.nearestPump();
      assert.ok((places.includes(pump)||returnPlaces.includes(pump))&&pump.kind==='fuel');
      assert.equal(j.preview(pump).path.at(-1),pump.link);
      near(j.preview(pump).distance,Math.min(...stops.filter(p=>p.kind==='fuel').map(p=>j.preview(p).distance)));
    }
  }
  assert.equal(count,11016);
});

test('the 144 directed joins can be crossed in reverse without jumping between decks',()=>{
  let joins=0;
  for(const road of roads)for(const [side,id] of road.prev.entries()){
    const x=road.prev.length===1?0:side===0?-2.4:2.4;
    const d=drive(road.id,.31,x,0,6),j=d.freeway;
    d.reverse=true;
    const origin=j.at(d.s,d.x);
    for(let i=0;i<10;i++){
      const point=j.at(d.s,d.x),speed=d.speed;
      d.step(brake);
      near(point.distanceTo(j.at(d.s,d.x)),FIXED*(speed+d.speed)*.5,.001);
    }
    assert.equal(j.link.id,id);
    assert.ok(d.s<0&&d.signedSpeed<0&&d.distance>.48);
    assert.ok(j.at(d.s,d.x).distanceTo(origin)<.53);
    assert.equal(d.impacts+d.scrape,0);
    assert.equal(d.earned,0);
    joins++;
  }
  assert.equal(joins,144);
});

test('brake changes direction only at rest and a real steering rack steers backwards',()=>{
  for(const car of [0,1,2]){
    const d=drive(0,202,-2.4,car);
    step(d,32,brake);
    assert.equal(d.reverse,false);near(d.s,202);
    step(d,120,{...brake,hand:true});
    assert.equal(d.reverse,false);
    step(d,59,brake);
    assert.ok(d.reverse&&d.signedSpeed<=0);
    for(let i=0;i<160;i++)d.step({...brake,steer:i>110?1:0,boost:true});
    assert.ok(d.s<201&&d.yaw>0&&d.speed>2);
    assert.ok(d.angles.radians.some(a=>a<0));
    assert.equal(d.push,0);
    step(d,200,accelerate);
    assert.ok(!d.reverse&&d.signedSpeed>0);
  }
});

test('each real stop requires the correct apron and a pause, in both directions',()=>{
  let visits=0;
  for(const p of allPlaces){
    if(p.kind==='toll'||p.kind==='sprint')continue;
    const enclosed=['garage','meet'].includes(p.kind);
    const main=drive(p.link,p.s);
    step(main,42);
    assert.ok(!main.freeway.arrival&&!main.freeway.stamps[p.id]);
    assert.ok(!main.freeway.canStop(main));
    const driver=drive(p.link,p.s-35,enclosed?workshop.centre:stand.centre);
    const j=driver.freeway;
    j.select(p);
    driver.heat=.71;
    // Advancing in 10 cm increments also exercises the swept door edge.
    for(let tick=0;tick<350;tick++){
      const before=driver.s;
      driver.speed=12;driver.s+=.1;
      j.sync(driver,FIXED);
      assert.ok(!j.visit.blocked);
      assert.ok(driver.x>=driver.leftLimit&&driver.x<=driver.rightLimit);
      j.traffic(driver,0);j.endStep(driver,before,FIXED);
      assert.equal(j.arrival,undefined);
    }
    if(enclosed)assert.ok(j.visit.inside&&j.visit.shutter===1);
    driver.speed=0;
    step(driver,12);
    assert.equal(j.arrival,undefined);
    step(driver,12);
    assert.ok(j.stamps[p.id],p.name);
    assert.equal(j.target,null);
    if(p.kind==='rest'){
      assert.equal(j.arrival,undefined);assert.equal(driver.charge,1);assert.equal(driver.heat,0);
    }else assert.equal(j.arrival.id,p.id);
    if(p.kind==='fuel'){
      driver.fuel=.21;driver.wearLeft=.4;
      assert.equal(j.dock(driver).id,p.id);
      const wear=driver.damage;
      j.service(driver,'fuel');assert.equal(driver.damage,wear);
      j.service(driver,'repair');assert.equal(driver.damage,0);
      j.leave(driver);assert.equal(j.canStop(driver),false);
    }
    visits++;
  }
  assert.equal(visits,48);
});

test('a closed door arrests an early entry and opens without pushing or trapping the car',()=>{
  for(const p of allPlaces.filter(p=>p.kind==='garage')){
    const d=drive(p.link,p.s-23.5,workshop.centre,0,26),j=d.freeway;
    step(d,7,accelerate);
    assert.ok(!j.visit.inside&&j.s<p.s-workshop.end);
    assert.equal(d.impacts,1);assert.ok(d.speed<1);
    step(d,120);
    assert.equal(j.visit.shutter,1);
    step(d,180,accelerate);
    assert.ok(j.visit.inside&&j.s>p.s-workshop.end);
    assert.equal(d.impacts,1);
    const out=new Drive(newProfile(),0,'cruise');
    const fresh=new Journey(roads,p.link,out.profile);
    fresh.start(out,p);out.begin();
    step(out,120);
    assert.ok(!fresh.arrival&&fresh.visit.inside&&fresh.visit.shutter===1);
    step(out,360,accelerate);
    assert.ok(!fresh.visit.inside&&!fresh.arrival&&out.impacts===0);
  }
});

test('a wreck can crawl but never boost, and only a confirmed recovery charges the quoted wallet',()=>{
  for(const cash of [950,72,0])for(const link of [0,reverseId(0)]){
    const d=drive(link,200),f=d.freeway;
    d.profile.cash=cash;d.wearNose=1;d.wearRight=.8;
    assert.equal(d.damage,1);
    step(d,770,{...accelerate,boost:true});
    assert.ok(d.speed>1&&d.speed<=20/3.6+.001&&d.push===0);
    const nearest=f.nearestPump(),cost=Math.min(180,cash);
    const before=[d.s,d.x,d.speed,d.distance,d.earned,d.profile.cash];
    assert.equal(f.quote(d),cost);
    assert.equal(f.dock(d),undefined);
    assert.equal(f.dock(d,cost+1),undefined);
    assert.deepEqual([d.s,d.x,d.speed,d.distance,d.earned,d.profile.cash],before);
    assert.equal(f.dock(d,cost),nearest);
    assert.equal(f.dock(d,cost),undefined);
    assert.equal(d.profile.cash,cash-cost);
    assert.equal(d.damage,1);
    assert.equal(d.distance,before[3]);assert.equal(d.earned,before[4]);
    f.service(d,'repair');f.leave(d);
    assert.equal(d.damage,0);
    step(d,360,accelerate);
    assert.ok(d.speed>20/3.6);
  }
});

test('reverse cannot farm a toll, and replay retains signed motion and the boost release',()=>{
  const gate=places.find(p=>p.kind==='toll');
  const d=drive(gate.link,gate.s-.02,-2.4,0,3);
  d.step(accelerate);
  assert.equal(d.earned,60);
  const t=new Tape(),states=[];
  const pose=v=>[v.reverse,v.s,v.x,v.speed,v.boostEnvelope,v.boostKick,v.earned,...v.angles.radians];
  for(let tick=0;tick<770;tick++){
    const c=tick<230?brake:{...accelerate,boost:true};
    if(!(tick%61))states.push([t.seconds,pose(d)]);
    t.record(d,c);d.step(c);
  }
  assert.ok(states.some(([,v])=>v[0]&&v[1]<gate.s));
  assert.equal(d.earned,60);
  for(const [at,state] of states.reverse())assert.deepEqual(pose(t.seek(at)),state);
});

test('a 120 Hz simulation presents steady cabin and bumper views at non-divisor refresh rates',()=>{
  const eye=new Vector3(),aim=new Vector3(),origin=new Vector3(),body=new Euler();
  for(const rate of [60,72,90,120,144,165,240]){
    const d=drive(0,198);
    const camera=new Presentation();
    let carry=0,last;
    for(let i=0;i<rate*2;i++){
      carry+=1/rate;
      while(carry+1e-12>=FIXED){
        camera.before(d);d.s+=72*FIXED;d.freeway.s=d.s;d.clock+=FIXED;carry-=FIXED;
        d.angles.step(d.car,FIXED,72,0);
      }
      const before=[d.s,d.clock,d.freeway.s,...d.angles.radians];
      const picture=camera.sample(d,carry/FIXED);
      if(picture===d)continue;
      assert.deepEqual([d.s,d.clock,d.freeway.s,...d.angles.radians],before);
      assert.ok(viewDelay(picture)<=FIXED+1e-8);
      if(last!==undefined)near(picture.s-last,72/rate);
      last=picture.s;
      near(picture.freeway.s,picture.s);
      origin.set(0,0,-picture.s);
      for(const bumper of [true,false]){
        seatView(picture,bumper,body,origin,eye,aim);
        near(aim.y-eye.y,bumper?0:.007);
        near(aim.z-eye.z,-1);
      }
    }
    assert.ok(last>340);
    d.x=-9.2;
    assert.equal(camera.sample(d,.2),d);
  }
});

test('presentation crosses both arms of every fork and merge without a long-short frame pair',()=>{
  for(const a of roads)for(const id of a.next)for(const reverse of [false,true]){
    const b=roads[id];
    const side=(neighbours,i)=>neighbours.length<2?0:neighbours[0]===i?-2.4:2.4;
    const x=reverse?side(b.prev,a.id):side(a.next,id);
    const speed=reverse?-7:74;
    for(const hz of [60,72,144]){
      const d=drive(reverse?id:a.id,reverse?.19:a.length-2.09,x,0,Math.abs(speed));
      d.reverse=reverse;
      const camera=new Presentation();
      let carry=.31*FIXED,previous,first;
      for(let i=0;i<hz*.08+1;i++){
        carry+=1/hz;
        while(carry>=FIXED){
          camera.before(d);d.s+=speed*FIXED;d.clock+=FIXED;
          d.freeway.sync(d,FIXED);carry-=FIXED;
        }
        const picture=camera.sample(d,carry/FIXED);
        if(picture===d&&i===0)continue;
        assert.notEqual(picture,d,'uninterpolated '+a.id+' / '+id+' at '+hz);
        first??=picture;
        assert.equal(picture,first);
        const world=picture.road.at(picture.s,picture.x);
        if(previous)near(world.distanceTo(previous),Math.abs(speed)/hz,.0001);
        previous=world;
      }
      assert.equal(d.freeway.link.id,reverse?a.id:id);
    }
  }
});

test('rival spoke angles come from simulation, including after a non-linear replay seek',()=>{
  for(const id of [0,4]){
    const d=new Drive(newProfile(),id,'duel'),t=new Tape();
    d.begin();d.countdown=0;
    const poses=[];
    for(let i=0;i<570;i++){
      if(!(i%73))poses.push([t.seconds,[...d.rivalAngles.radians]]);
      t.record(d,accelerate);d.step(accelerate);
    }
    assert.ok(d.rivalAngles.radians.every(a=>Math.abs(a)>.0001));
    for(const [s,angles] of [...poses,...poses.reverse()])assert.deepEqual(t.seek(s).rivalAngles.radians,angles);
  }
});

test('Space holds every car on a wet descent in drive and reverse',()=>{
  for(const car of [0,1,2])for(const reverse of [false,true]){
    const d=drive(reverse?0:reverseId(0),100,-2.4,car);
    d.reverse=reverse;
    const start=d.s;
    step(d,420,{...idle(),hand:true,wet:1});
    near(d.s,start);near(d.speed,0);
    assert.equal(d.reverse,reverse);
    if(!reverse){
      step(d,240);
      assert.ok(d.s>start+.01,'the hill test must have enough grade to roll');
    }
  }
});

test('backing into either rail removes normal speed without snapping the car straight',()=>{
  for(const car of [0,1,2])for(const side of [-1,1]){
    const trials=[];
    for(const v of [4.9,4.999,5.001,5.1]){
      // Use the solid rail past the two-way opening at 260–360 m.
      const d=drive(0,420,0,car,v);
      d.reverse=true;d.yaw=side*.7;d.lateral=v*Math.sin(d.yaw);
      d.x=(side<0?d.leftLimit:d.rightLimit)-side*.001;
      d.step(idle());
      assert.ok(d.speed<v*.8&&d.speed>0);
      assert.ok(d.lateral*side<=0);
      assert.ok(Math.abs(d.yaw-side*.7)<.02);
      assert.equal(d.impacts,0);
      trials.push(d.speed);
      step(d,180,accelerate);
      assert.ok(!d.reverse&&d.x*side<3.68);
    }
    near(trials[1],trials[2],.004);
  }
});

test('a reversing car takes damage from closing speed at the rear bumper',()=>{
  for(const speed of [0,20]){
    const d=drive(0,265,-2.4,0,1);
    d.reverse=true;
    // Drive.vehicles is populated at the start of a fixed step. Construct
    // this contact from an actual motorist before the first tick.
    const traffic=d.freeway.flow.nearby.find(car=>car.link===d.freeway.link);
    assert.ok(traffic);
    const v={...traffic,s:d.s-3.77,x:d.x,long:2.17,wide:.9,speed,brake:0};
    assert.ok(d.contact(v,-(2.17+2.1)+.5));
    assert.equal(d.speed,0);assert.equal(v.speed,0);
    assert.equal(v.shove,0);
    assert.equal(d.impacts,speed?1:0);
    assert.equal(d.damage>0,speed>0);
  }
});

test('delivery to Night Owl survives a reload until repair and never charges twice',()=>{
  const saved=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const items=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v)
  }});
  try{
    for(const link of [0,reverseId(0)]){
      items.clear();
      const state=load(),d=new Drive(state.profile,0,'cruise');
      const trip=new Journey(roads,link,d.profile);
      trip.start(d);d.begin();
      d.fuel=.13;d.wearLeft=1;d.wearNose=1;
      const pump=trip.dock(d,180);
      assert.equal(trip.fares,180);assert.equal(d.profile.cash,770);
      assert.equal(state.save(),'local');
      for(const job of ['fuel','repair']){
        const next=load(),driver=new Drive(next.profile,0,'cruise');
        const savedTrip=new Journey(roads,reverseId(link),driver.profile);
        savedTrip.start(driver);driver.begin();
        assert.equal(savedTrip.link.id,pump.link);
        near(savedTrip.s,pump.s);near(driver.x,stand.centre);
        step(driver,24);
        assert.equal(savedTrip.arrival.id,pump.id);
        assert.ok(!savedTrip.canTow(driver));
        assert.equal(savedTrip.dock(driver).id,pump.id);
        savedTrip.service(driver,job);
        assert.equal(driver.profile.cash,770);assert.equal(savedTrip.fares,0);
        next.save();
      }
      const last=load().profile;
      assert.equal(last.cash,770);
      assert.deepEqual(last.condition[0],newProfile().condition[0]);
    }
  }finally{
    if(saved)Object.defineProperty(globalThis,'localStorage',saved);
    else delete globalThis.localStorage;
  }
});

test('only the marked box accepts a stop and a local pump leaves the car where it parked',()=>{
  for(const site of allPlaces.filter(p=>p.kind!=='sprint'&&p.kind!=='toll')){
    const hall=['garage','meet'].includes(site.kind);
    const x=hall?workshop.centre:stand.centre;
    const d=drive(site.link,site.s-29,x),j=d.freeway;
    step(d,150);
    const park=offset=>{
      d.s+=site.s+offset-j.s;d.speed=0;j.sync(d);step(d,28);
    };
    for(const ds of [-10,-7.34,-4,4,7.34,10]){
      park(ds);
      assert.equal(j.arrival,undefined,site.name);
      assert.ok(!j.stamps[site.id]&&!j.atDispenser(d)&&!j.visit.stopped);
    }
    d.reverse=true;d.x=x+.48;
    park(1.62);
    assert.ok(j.stamps[site.id]&&j.visit.stopped,site.name);
    if(site.kind==='fuel'){
      const before=j.at(d.s,d.x),road=j.s;
      assert.equal(j.dock(d),site);
      near(j.s,road);near(j.at(d.s,d.x).distanceTo(before),0);
      j.leave(d);near(j.at(d.s,d.x).distanceTo(before),0);
    }
  }
});

test('shallow rail impulses change velocity before body angle in both directions',()=>{
  for(const car of [0,1,2])for(const side of [-1,1])for(const normal of [.2,2,3,4]){
    const d=drive(0,420,0,car,74);
    d.x=side*(d.rightLimit-.001);
    d.lateral=side*normal;d.yaw=-Math.asin(d.lateral/d.speed);
    d.gear=5;
    let strikes=0;
    for(let i=0;i<75;i++){
      const yaw=d.yaw;
      d.step(idle());
      if(i===0){
        assert.ok(d.lateral*side<0&&Math.abs(d.lateral)<=normal);
        assert.ok(d.speed<=74);
      }
      if((side===1?d.rightLimit-d.x:d.x-d.leftLimit)<1e-7)strikes++;
      assert.ok(Math.abs(d.yaw-yaw)<.01,'angular step '+car+'/'+side+'/'+normal);
    }
    assert.equal(strikes,1);
  }
});

test('a fresh drive can reverse back inside a garage or pump after clearing its parking marks',()=>{
  for(const site of allPlaces.filter(p=>['garage','meet','fuel'].includes(p.kind))){
    const fuel=site.kind==='fuel';
    const d=new Drive(newProfile(),0,'cruise');
    const j=new Journey(roads,site.link,d.profile);
    j.start(d,site);d.begin();
    if(fuel){
      d.x=stand.centre;
      j.dock(d);j.service(d,'repair');j.service(d,'fuel');j.leave(d);
    }
    d.speed=0;step(d,30);
    assert.ok(!j.arrival,site.name);
    const pass=offset=>{
      const before=d.s;
      d.s+=site.s+offset-j.s;d.speed=2;
      j.sync(d,FIXED);j.traffic(d,0);j.endStep(d,before,FIXED);
    };
    pass(fuel?9:23.8);
    d.reverse=true;
    for(let s=fuel?8:23;s>=0;s--)pass(s);
    d.speed=0;step(d,25);
    assert.equal(j.arrival?.id,site.id,site.name);
  }
});

test('the second arm is discovered after backing up and changing exits',()=>{
  const d=drive(0,roads[0].length-.15,-2.4),j=d.freeway;
  const move=(dn,x)=>{
    const prev=d.s;
    d.x=x;d.s+=dn;d.speed=7;d.reverse=dn<0;
    j.sync(d,FIXED);j.traffic(d,0);j.endStep(d,prev,FIXED);
  };
  move(.32,-2.4);move(70,0);
  assert.ok(j.visited[1]&&!j.visited[2]);
  move(-41,0);move(.2,3.3);
  assert.equal(j.link.id,2);assert.ok(!j.visited[2]);
  move(43,0);
  assert.ok(j.visited[1]&&j.visited[2]);
});

test('passing another marker does not unlock an already-paid toll on the same leg',()=>{
  const toll=places.find(p=>p.kind==='toll');
  const sprint=places.find(p=>p.kind==='sprint'&&p.link!==toll.link);
  const d=drive(toll.link,toll.s-.02,-2.4,0,3);
  d.step(accelerate);
  assert.equal(d.earned,60);
  const copy=d.snapshot(),j=copy.freeway;
  const cross=p=>{
    j.link=roads[p.link];j.s=p.s+.01;copy.s=j.s;
    j.traffic(copy,0);j.endStep(copy,copy.s-.02,FIXED);
  };
  cross(sprint);assert.equal(j.sprint.place.id,sprint.id);
  cross(toll);assert.equal(copy.earned,60);
});

test('auxiliary input devices never take over driving, the pump or a recovery prompt',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  const auxiliary={connected:true,buttons:Array(8)},game={connected:true,mapping:'standard',buttons:Array(17)};
  try{
    Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>[null,auxiliary,game]}});
    assert.equal(drivingPad(),game);
    game.connected=false;
    assert.equal(drivingPad(),undefined);
    globalThis.navigator.getGamepads=()=>{throw Error('denied')};
    assert.equal(drivingPad(),undefined);
  }finally{
    if(original)Object.defineProperty(globalThis,'navigator',original);
    else delete globalThis.navigator;
  }
});
