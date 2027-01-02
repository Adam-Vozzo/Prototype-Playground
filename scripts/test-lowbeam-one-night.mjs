import {test} from 'node:test';
import assert from 'node:assert/strict';
import {allLinks as roads} from '../src/prototypes/lowbeam/freeway/layout/index.ts';
import {places,returnPlaces} from '../src/prototypes/lowbeam/freeway/navigation.ts';
import {destination} from '../src/prototypes/lowbeam/freeway/map/survey.ts';
import {signPlan} from '../src/prototypes/lowbeam/freeway/map/pins.ts';

const near=(n,x,eps=1e-7)=>assert.ok(Math.abs(n-x)<=eps,`${n} should be within ${eps} of ${x}`);

test('NV-97 leaders stay on the paper through fractional pans, filtering and zoom',()=>{
  for (const set of [places,returnPlaces]) for (const scale of [.017,.043,.087]) {
    const pins=set.map(place=>({place,anchor:destination(roads[place.link],place)}));
    const driver=roads[set[0].link].at(set[0].s,-2.4);
    const fit={x:1000,z:250,width:scale*19000,height:scale*14000,scale};
    const plan=signPlan(pins,roads,driver,fit,[]);
    assert.ok(plan(fit).filter(p=>p.alpha>.8).length>=Math.min(25,Math.floor(scale*540)));
    for (const k of [1,1.325,3.1,12,18]) {
      const start={...fit,scale:scale*k}, ref=plan(start);
      for (let frame=0;frame<80;frame++) {
        const dx=frame*3.125, dy=-frame*1.29;
        const now=plan({...start,x:fit.x+dx/start.scale,z:fit.z+dy/start.scale});
        now.forEach(({p,at,alpha},i)=>{
          near(ref[i].at.x-at.x,dx);near(ref[i].at.y-at.y,dy);
          near(ref[i].p.x-p.x,dx);near(ref[i].p.y-p.y,dy);
          near(ref[i].alpha,alpha);
        });
      }
    }
    let prev=plan(fit);
    for (let mag=scale;mag<=2;mag*=1.01) {
      const now=plan({...fit,scale:mag});
      now.forEach(({p,at,alpha},i)=>{
        const old=prev[i];
        if (old.alpha*alpha>0) assert.ok(Math.hypot(at.x-p.x-old.at.x+old.p.x,at.y-p.y-old.at.y+old.p.y)<4);
      });
      prev=now;
    }
  }
});

import {Drive,newProfile,idle,FIXED} from '../src/prototypes/lowbeam/drive.ts';
import {Journey} from '../src/prototypes/lowbeam/freeway/journey.ts';
import {returns,centreLine,shared} from '../src/prototypes/lowbeam/freeway/layout/returns.ts';
import {reverseId,backStation} from '../src/prototypes/lowbeam/freeway/layout/index.ts';
import {plan} from '../src/prototypes/lowbeam/freeway/surface/plan.ts';
import {sites} from '../src/prototypes/lowbeam/freeway/signs/plan.ts';

function drive(link,s,x,car=0,speed=0){
  const profile=newProfile();
  profile.car=car;
  const d=new Drive(profile,0,'cruise');
  const j=new Journey(roads,link,profile);
  d.s=j.s=s;
  j.start(d);
  d.x=x;d.speed=speed;j.sync(d);d.begin();
  return d;
}
test('median openings meet the opposing road at grade and clear road fixtures',()=>{
  let n=0,worst=0;
  for(const road of roads){
    const other=roads[reverseId(road.id)];
    const signs=sites(road).filter(b=>b.side>=0);
    for(const {start,end} of returns[road.id]){
      n++;
      for(let s=start;s<=end;s+=2){
        const peer=backStation(road,s);
        assert.ok(!road.tunnel(s)&&!road.bridge(s));
        near(road.half(s),4.8);
        const gap=road.at(s,centreLine).distanceTo(other.at(peer,centreLine));
        worst=Math.max(worst,gap);
        assert.ok(gap<.03,`${road.name} at ${s} m, ${gap} m step`);
        assert.ok(shared(other.id,peer,-.001));
      }
      for(const post of signs)assert.ok(post.s<start-5||post.s>end+5,road.name+' sign '+post.s);
      for(const pole of plan(road).lamps)assert.ok(pole.side===-1||pole.s<start-1||pole.s>end+1);
    }
  }
  assert.ok(n>=200);
  console.log(n/2,'shared sections, worst joint',worst,'m');
});
test('crossing either way changes the road frame, preserving physical pose, velocity, traffic and GPS',()=>{
  for(const from of roads){
    const d=drive(from.id,220,0);
    const j=d.freeway;
    for(const {start,end} of returns[from.id]){
      // A fresh local odometer avoids accumulating rounding across this sweep.
      const v=drive(from.id,(start+end)*.5,centreLine-.2,0,6);
      const trip=v.freeway,flow=trip.flow;
      trip.select(trip.places[3]);
      v.yaw=-1.28;v.lateral=-v.speed*Math.sin(v.yaw);
      v.x=centreLine+.03;
      const original=from.at(trip.s,v.x);
      const heading=from.frame(trip.s).yaw+v.yaw;
      const before=v.lateral;
      trip.sync(v,FIXED);
      assert.equal(trip.link.id,reverseId(from.id));
      assert.equal(trip.target.name,j.places[3].name);
      assert.equal(trip.flow,flow);
      assert.ok(original.distanceTo(trip.link.at(trip.s,v.x))<.02);
      near(Math.cos(heading-trip.link.frame(trip.s).yaw-v.yaw),1,1e-6);
      near(v.lateral,-before,.02);
      assert.ok(v.roadSpeed<0);
      trip.sync(v,FIXED);
      assert.equal(trip.link.id,reverseId(from.id));
    }
  }
});

test('steering and throttle alone can turn all three cars around on Quay Line',()=>{
  for(const car of [0,1,2]){
    const d=drive(0,290,0,car,2);
    const j=d.freeway;
    const heading=()=>j.link.frame(j.s).yaw+d.yaw;
    const start=heading();
    let across=false,last=start;
    for(let t=0;t<860;t++){
      const yaw=j.link.id===0?Math.abs(d.yaw):Math.PI-d.yaw;
      d.step({...idle(),steer:yaw<3.02?1:0,gas:d.speed<3.8?.45:.04});
      if(d.roadSpeed<0)across=true;
      assert.ok(Math.cos(heading()-last)>.9995);
      last=heading();
    }
    assert.ok(across);
    assert.equal(j.link.id,reverseId(0));
    assert.equal(d.impacts,0);
    assert.equal(d.damage,0);
    assert.ok(Math.cos(heading()-start)<-.995&&d.roadSpeed>3);
  }
});

test('a wrong-way car can drive, collide head-on and displace a van',()=>{
  const d=drive(0,416,-2.4,0,21);
  d.yaw=Math.PI;
  const j=d.freeway;
  const van=j.flow.nearby.find(c=>c.link===j.link);
  assert.ok(van);
  Object.assign(van,{s:408,x:-2.4,lane:-1,kind:4,speed:15,long:2.41,plan:2,change:0,acceleration:0});
  for(let i=0;i<24&&!d.impacts;i++)d.step(idle());
  assert.ok(j.s<415);
  assert.equal(d.impacts,1);
  assert.ok(d.wearNose>0&&d.speed<1);
  assert.ok(van.speed<1&&van.touched);
  assert.equal(d.passes,0);
  assert.equal(d.reverse,false);
});
test('side load moves the real traffic body and the impulse survives a checkpoint',()=>{
  const d=drive(0,402,-.35,0,10);
  const j=d.freeway;
  const car=j.flow.nearby.find(c=>c.link===j.link);
  Object.assign(car,{s:402,x:1.48,lane:1,wide:.9,long:2.17,speed:10,change:0,deflection:-.92,plan:1});
  d.yaw=-.32;
  d.step(idle());
  assert.ok(car.kick>0&&car.x>1.48&&car.touched>0);
  const copy=d.snapshot();
  const x=car.x;
  for(let i=0;i<24;i++){d.step(idle());copy.step(idle());}
  assert.ok(car.x>x+.1);
  const saved=copy.freeway.flow.nearby.find(c=>c.id===car.id);
  assert.deepEqual(saved,car);
});

test('a missed stop uses a real cut and the pump on the return side, including recovery',()=>{
  const d=drive(37,963,0);
  const j=d.freeway;
  const goal=places.find(p=>p.name==='Market Slip'&&p.kind==='fuel');
  const other=returnPlaces[goal.id];
  j.select(goal);
  const leg=j.steps[0];
  assert.equal(leg.turn,true);
  assert.ok(shared(37,leg.to));
  assert.equal(j.path.at(-1),other.link);
  near(j.steps.at(-1).to,other.s);
  near(j.remaining,leg.to-j.s+Math.PI*centreLine+other.s-backStation(j.link,leg.to));
  assert.ok(j.remaining<3000);
  assert.equal(j.nearestPump(),other);
  d.wearNose=1;d.wearRight=1;
  assert.equal(j.dock(d,180),other);
  assert.equal(j.link.id,other.link);
  assert.equal(j.target,null);
  near(j.s,other.s);
});

test('every GPS leg joins the next at a fork, merge, or shared patch of pavement',()=>{
  for(const road of roads) {
    const j=new Journey(roads,road.id,newProfile());
    j.s=road.length*.56;
    for(const goal of j.places){
      const r=j.preview(goal);
      assert.ok(Number.isFinite(r.distance));
      const steps=r.steps;
      let dist=0;
      for(const [i,leg] of steps.entries()){
        const link=roads[leg.link], next=steps[i+1];
        assert.ok(leg.to>=leg.from&&leg.to<=link.length);
        dist+=leg.to-leg.from;
        if(leg.turn){
          assert.equal(next.link,reverseId(leg.link));
          assert.ok(shared(leg.link,leg.to));
          near(next.from,backStation(link,leg.to));
          dist+=Math.PI*centreLine;
        }else if(next){
          assert.ok(link.next.includes(next.link));
          near(leg.to,link.length);near(next.from,0);
        }else assert.ok([goal.link,reverseId(goal.link)].includes(leg.link));
      }
      near(r.distance,dist);
    }
  }
});

import {Deck,walkSite} from '../src/prototypes/lowbeam/freeway/foot/deck.ts';
import {place,relative,penetration} from '../src/prototypes/lowbeam/freeway/parking.ts';
import {driverDoors} from '../src/prototypes/lowbeam/cars/door-spec.ts';

function openGarage(car=0,side=0) {
  const p=newProfile();p.car=car;
  const d=new Drive(p,0,'cruise');
  const j=new Journey(roads,side,p);
  j.unlock(d);d.begin();d.park();
  return d;
}

test('Bay 06 opens at street level with three separate cars and a walkable path to every door',()=>{
  for(const side of [0,54])for(const car of [0,1,2]){
    const d=openGarage(car,side),j=d.freeway,site=walkSite(d);
    assert.equal(site.name,'Bay 06');assert.equal(site.link,side);assert.equal(j.s,site.s);
    assert.ok(j.visit.inside);near(j.visit.shutter,0);
    const lot=new Deck(d,site),p=lot.spawn(true);
    const q=lot.spawn(true);
    for(let i=0;i<78;i++){
      q.stepOn(lot,car,{side:0,forward:1,look:0,turn:0,quick:false},1/60,1,1.78);
    }
    assert.equal(lot.closest(q)?.key,'drive');
    assert.equal(lot.closest(q)?.car,car);
    assert.equal(lot.vehicles.length,3);
    for(const [i,v] of lot.vehicles.entries()){
      const at=lot.exit(v);
      assert.ok(at?.swing);assert.ok(Math.abs(at.z)<20);
      const door=place(driverDoors[v.car].handle,v);
      Object.assign(p,at);
      p.yaw=Math.atan2(door.x-p.x,p.z-door.z);
      const hit=lot.closest(p);
      assert.equal(hit?.key,'drive');
      assert.equal(hit?.car,v.car);
      const local=relative(at,v);
      near(local.x,2.5);
      for(const [k,other] of lot.fixtures.entries())if(i!==k)assert.equal(penetration(lot.fixtures[i],other),undefined);
    }
  }
});
test('boarding the car in front of you leaves the other car, cash, odometer and GPS in place',()=>{
  const d=openGarage();
  const j=d.freeway,site=walkSite(d);
  j.select(places[9]);d.wearLeft=.75;d.fuel=.62;
  d.earned=410;j.travelled=720;d.park();d.park();
  const first=j.parking.here(d,site);
  const second=j.parking.stored.find(p=>p.car===1);
  const prior=d.snapshot();
  assert.ok(j.parking.exchange(d,site,1));
  const at=j.parking.here(d,site);
  assert.equal(at.car,second.car);near(at.x,second.x);near(at.z,second.z);near(at.yaw,second.yaw);
  assert.equal(d.fuel,1);assert.equal(d.damage,0);
  assert.equal(j.target.name,places[9].name);assert.equal(d.distance,720);assert.equal(d.profile.cash,1360);
  assert.equal(d.profile.beaten,0);assert.equal(prior.car,0);
  assert.equal(prior.freeway.parking.stored.some(q=>q.car===1),true);
  d.wearRight=.31;d.profile.paint=0x776633;
  assert.ok(j.parking.exchange(d,site,0));
  assert.deepEqual(j.parking.here(d,site),first);
  near(d.fuel,.62);near(d.wearLeft,.75);
  assert.equal(d.profile.parked[1].paint,0x776633);near(d.profile.condition[1].wearRight,.31);
  d.bank();assert.equal(d.profile.cash,1360);
});
test('steady throttle takes the centre aisle past the parked cars and out of either garage',()=>{
  for(const side of [0,54])for(const car of [0,1,2]){
    const d=openGarage(car,side);
    for(let i=0;i<860&&d.freeway.s<166;i++)d.step({...idle(),gas:.72});
    assert.ok(d.freeway.s>165&&d.freeway.visit.shutter>.7);
    assert.equal(d.freeway.visit.inside,false);
    assert.equal(d.impacts,0);near(d.damage,0);
  }
});

import {placeSites} from '../src/prototypes/lowbeam/freeway/service-sites.ts';
import {parkedCars,parkingOffset,plaza,parkedInRow} from '../src/prototypes/lowbeam/parking-area/plan.ts';
import {reflect} from '../src/prototypes/lowbeam/parking-area/walk.ts';
const parks=placeSites.filter(t=>t.kind==='rest');
test('a real parking space at every rest area, crosswise on both sides and facing either way',()=>{
  assert.equal(parks.length,10);
  for(const site of parks){
    const row=parkedCars(site);
    assert.ok(row.length>=3&&row.length<14);
    for(const side of [-1,1])for(const reverse of [1,-1])for(const i of [1,5]){
      const z=parkingOffset(i*side),x=plaza.row;
      assert.ok(!row.some(v=>v.slot===i*side));
      const d=drive(site.link,site.s-z,x),j=d.freeway;
      d.charge=.05;d.yaw=reverse*Math.PI/2;d.heat=.081;
      for(let n=0;n<54;n++)d.step({...idle(),hand:true});
      assert.equal(d.impacts,0);
      assert.ok(parkedInRow(d.x,site.s-j.s,d.yaw));
      assert.ok(j.visit.stopped&&j.stamps[site.id]);near(d.charge,1);
      assert.equal(walkSite(d),site);
      const lot=new Deck(d,site),p=lot.spawn(),v=lot.vehicles[0];
      const point=place(driverDoors[d.car].handle,v);
      p.yaw=Math.atan2(point.x-p.x,p.z-point.z);
      assert.equal(lot.closest(p)?.key,'drive',site.name+' space '+side*i+' '+reverse);
    }
    const blocked=row[0],d=drive(site.link,site.s-blocked.z,blocked.x-2.1);
    const j=d.freeway;d.yaw=Math.PI/2;
    j.parking.resolve(d);
    assert.ok(Math.abs(d.x-blocked.x)>2.1||Math.abs(j.s-site.s+blocked.z)>.2);
  }
});

test('climb, cross and descend Tern Point on foot in either direction without moving the car',()=>{
  const x=plaza.stairs;
  for(const site of parks.filter(p=>p.name==='Tern Point')){
    const d=drive(site.link,site.s,-9.2),lot=new Deck(d,site),p=lot.spawn(),j=d.freeway;
    const pose=()=>{
      const {link,at,x,height}=lot.ground(p);
      return link.at(at,x,height);
    };
    function go(x,z){
      const a=Math.hypot(x-p.x,z-p.z),n=Math.ceil(a/.055);
      const startX=p.x,startZ=p.z;
      for(let i=1;i<=n;i++){
        const before=pose();
        p.x=startX+(x-startX)*i/n;p.z=startZ+(z-startZ)*i/n;
        assert.ok(lot.resolve(p));
        assert.ok(pose().distanceTo(before)<.091,'foot continuity at '+[p.x,p.z]);
      }
      near(p.x,x);near(p.z,z);
    }
    // Walk the marked zebra from the short-stay space. The round trip
    // also exercises both walls of the raised gallery and both tills.
    Object.assign(p,{x:-12.1,z:4.39});
    go(-24,4.39);go(-28,16.4);go(x,16.4);go(x,0);
    near(lot.ground(p).height,plaza.top);
    go(2,0);go(11.4-x,0);go(11.4-x,-16.4);
    near(lot.ground(p).height,.16);
    go(11.4+34.66,-16.4);go(11.4+34.66,0);
    p.yaw=Math.PI*.5;
    assert.equal(lot.closest(p)?.key,'break');
    go(11.4+34.66,-16.4);go(reflect({x,z:0}).x,-16.4);go(11.4-x,0);
    go(x,0);go(x,16.4);go(-34.66,16.4);go(-34.66,0);
    p.yaw=-Math.PI*.5;
    assert.equal(lot.closest(p)?.key,'break');
    near(d.x,-9.2);near(j.s,site.s);
  }
});

import {cruiseLinks,pass,toCity} from '../src/prototypes/lowbeam/freeway/layout/pass.ts';
import {spur,teaHouse} from '../src/prototypes/lowbeam/freeway/spur.ts';
import {ridge} from '../src/prototypes/lowbeam/ridge/route.ts';

function climb(link,s,x,yaw=0,car=0){
  const profile=newProfile();profile.car=car;
  const d=new Drive(profile,0,'cruise'),j=new Journey(cruiseLinks,link,profile);
  d.s=j.s=s;j.start(d);
  d.x=x;d.yaw=yaw;j.sync(d);d.begin();
  return d;
}

test('Tern Point to Nami Pass is a physical side road, including its grade and summit',()=>{
  const highway=roads[spur.from];
  for(let x=-8;x<=8;x+=.125)near(highway.at(spur.station+x,spur.edge).distanceTo(pass.at(0,x)),0);
  for(let s=0;s<=spur.cap;s+=.5){
    const p=pass.at(s),f=pass.frame(s);
    near(p.distanceTo(f.p),0);
    const step=pass.at(s+.1).sub(p);
    near(step.length(),.1,.0002);
    assert.ok(step.normalize().dot(f.f)>.9998, 'tangent '+s);
    near(f.r.dot(f.f),0,.002);
    near(f.f.length(),1);
    if(s>=80)near(p.distanceTo(ridge.at(s-spur.lead).applyMatrix4(toCity)),0);
  }
  for(const l of plan(highway).lamps)assert.ok(l.side===1||Math.abs(l.s-spur.station)>spur.half);
});
test('drive through the mountain entrance in both directions and gears, preserving pose, odometer and traffic',()=>{
  for(const arriving of [false,true])for(const reverse of [true,false])for(const car of [0,1,2]){
    const d=arriving?climb(spur.from,spur.station-2,-27,Math.PI/2,car):climb(spur.road,24,2,Math.PI,car);
    const j=d.freeway,old=j.link;
    if(reverse){d.yaw-=Math.PI;d.reverse=true;}
    d.speed=6;d.lateral=-d.signedSpeed*Math.sin(d.yaw);
    const flow=j.flow;
    j.select(arriving?teaHouse:j.places[0]);
    let last=j.link.at(j.s,d.x),heading=j.link.frame(j.s).yaw+d.yaw,before;
    for(let n=0;n<1200&&j.link===old;n++){
      before=d.s;
      d.step({...idle(),gas:!reverse&&d.speed<6?.25:0,brake:reverse&&d.speed<6?.25:0});
      const now=j.link.at(j.s,d.x);
      assert.ok(now.distanceTo(last)<.079,'displacement '+now.distanceTo(last)+' at '+j.s);
      last=now;
      assert.ok(Math.abs(d.s-before)<.078);
    }
    assert.equal(j.link.id,arriving?spur.road:spur.from,'crossed '+arriving+' reverse='+reverse+' at '+j.s+' '+d.x);
    assert.equal(j.flow,flow);assert.equal(d.impacts,0);
    assert.ok(Math.cos(heading-j.link.frame(j.s).yaw-d.yaw)>.9995);
    assert.ok(j.target);
    assert.equal(j.path[0],j.link.id);
  }
});
test('summit stop, descending GPS, and every highway approach to Nami Pass',()=>{
  for(const road of roads){
    const d=climb(road.id,road.length*.61,-1.9);
    const j=d.freeway;
    assert.ok(j.places.includes(teaHouse));
    j.select(teaHouse);
    assert.ok(Number.isFinite(j.remaining));
    assert.equal(j.steps.at(-2).to,spur.station);
    assert.equal(j.steps.at(-2).link,spur.from);
    assert.deepEqual(j.steps.at(-1),{link:spur.road,from:0,to:spur.stop,turn:false});
    near(j.steps.reduce((m,v)=>m+v.to-v.from+(v.turn?Math.PI*centreLine:0),-spur.edge),j.remaining,.0001);
  }
  const d=climb(spur.road,spur.stop,-9.2),j=d.freeway;
  j.select(teaHouse);
  for(let n=0;n<60;n++)d.step({...idle(),hand:true});
  assert.equal(j.visit.pending?.id,teaHouse.id);assert.ok(j.stamps[68]);assert.equal(j.target,null);
  j.visit.pending=undefined;
  for(const p of j.places.filter(p=>p!==teaHouse)){
    j.select(p);
    assert.equal(j.path[0],spur.road);assert.equal(j.path[1],spur.from);
    assert.ok(j.remaining>6100&&j.remaining<300000);
    const distance=j.remaining;
    d.s-=.8;j.sync(d);
    near(j.remaining,distance-.8);
  }
  const nearest=j.nearestPump();assert.equal(nearest.kind,'fuel');
});

test('Both E9 carriageways descend beneath unbroken water. Both mouths and the bores stay dry',async()=>{
  const {cuts,island,tideCrossings}=await import('../src/prototypes/lowbeam/freeway/cuts/survey.ts');
  const {seaLevel}=await import('../src/prototypes/lowbeam/freeway/view.ts');
  const c=cuts.find(c=>c.id===island);
  const spans=tideCrossings();
  const dry=p=>spans.some(([a,b])=>{
    const x=p.x-a.x,z=p.z-a.z,u=b.x-a.x,v=b.z-a.z;
    const t=Math.min(1,Math.max(0,(x*u+z*v)/(u*u+v*v)));
    return Math.hypot(x-u*t,z-v*t)<13.62;
  });
  for(const l of [c.link,c.reverse]){
    let under=0,deep=0;
    for(let s=1;s<l.length;s++){
      const f=l.frame(s),h=seaLevel-f.p.y;
      if(h>0)under++;
      if(h>10)deep++;
      assert.ok(Math.abs(f.f.y)<.071);
      if(h>-2){
        assert.ok(l.tunnel(s));
        near(f.p.distanceTo(l.at(s-1)),1,.001);
        for(const x of [-5.62,-2.4,0,2.4,5.62]){
          if(h>-.5&&h<7.82)assert.ok(dry(l.at(s,x)),l.id+' floor at '+s);
          if(h>10.58)assert.ok(!dry(l.at(s,x)),l.id+' water at '+s);
        }
      }
    }
    assert.ok(under>=660&&deep>=302);
  }
});

test('Every tube has an earthwork or reclamation above both roofs',async()=>{
  const {cuts,grade,rim}=await import('../src/prototypes/lowbeam/freeway/cuts/survey.ts');
  assert.equal(cuts.length,8);
  for(const c of cuts)for(let s=c.start;s<=c.end;s+=2){
    const crown=rim(c,s);
    for(const x of [-11.4,-5.7,0,5.7,11.4]){
      assert.ok(grade(c,s,x,crown).height>=9.3+c.lift(s),c.title+' at '+s);
    }
  }
});

test('both tunnel frames clear the traffic lanes and all the printed distance panels face the driver',async()=>{
  const {cuts,centre}=await import('../src/prototypes/lowbeam/freeway/cuts/survey.ts');
  const {Yard}=await import('../src/prototypes/lowbeam/freeway/waysides/joinery.ts');
  const {portal,surveyPoint}=await import('../src/prototypes/lowbeam/freeway/cuts/portal.ts');
  const {DoubleSide,Mesh,MeshBasicMaterial,Raycaster}=await import('three');
  const material=new MeshBasicMaterial({side:DoubleSide});
  for(const c of cuts)for(const dir of [1,-1])for(const close of [false,true]){
    const f=new Yard();f.fine=close;portal(f,c,dir);
    const g=f.buffers(f.indices.length).make();
    const p=g.getAttribute('position'),k=g.getAttribute('ink');
    const at=(x,y,z)=>surveyPoint(c,dir,x,y,z);
    for(let i=0;i<p.count;i++){
      const v=at(p.getX(i),p.getY(i),p.getZ(i));
      p.setXYZ(i,v.x,v.y,v.z);
    }
    g.computeBoundingSphere();
    const mesh=new Mesh(g,material);
    function cast(eye,to){
      return new Raycaster(eye,to.clone().sub(eye).normalize(),.02,eye.distanceTo(to)+.09).intersectObject(mesh,false)[0];
    }
    for(const side of [-1,1]){
      const height=side===dir?c.lift(dir>0?c.start:c.end):0;
      for(const offset of [-3.93,0,3.93]){
        const x=side*centre+offset;
        for(const y of [.63,4.01])assert.ok(!cast(at(x,y+height,3),at(x,y+height,-2)),c.title+' clearance');
      }
      for(const offset of [-3.33,0,3.33]){
        const hit=cast(at(-centre-2.4,1.31,close?28:120),at(side*centre+offset,height+8.84,.559));
        assert.ok(hit&&k.getW(hit.face.a)<0,c.title+' '+dir+' sign '+side+' at '+offset);
      }
    }
    g.dispose();
  }
  material.dispose();
});
