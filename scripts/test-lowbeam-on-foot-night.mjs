import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Drive,newProfile} from '../src/prototypes/lowbeam/drive.ts';
import {Journey} from '../src/prototypes/lowbeam/freeway/journey.ts';
import {paths} from '../src/prototypes/lowbeam/freeway/foot/paths.ts';
import {Deck,walkSite} from '../src/prototypes/lowbeam/freeway/foot/deck.ts';
import {cruiseLinks} from '../src/prototypes/lowbeam/freeway/layout/pass.ts';
import {placeSite} from '../src/prototypes/lowbeam/freeway/service-sites.ts';
import {HarbourGlass,crown,lookout,telescope} from '../src/prototypes/lowbeam/freeway/mountain/lookout.ts';
import {teaHouse} from '../src/prototypes/lowbeam/freeway/spur.ts';
import {aisle,bottomDoor,regulars,roofDoor,top} from '../src/prototypes/lowbeam/freeway/overlook/layout.ts';
import {conversation,followLead} from '../src/prototypes/lowbeam/freeway/overlook/talk.ts';
import {plaza} from '../src/prototypes/lowbeam/parking-area/plan.ts';
import {reflect} from '../src/prototypes/lowbeam/parking-area/walk.ts';

function parked(link,x,z=0,yaw=0,car=0){
  const profile=newProfile();
  profile.car=car;
  const d=new Drive(profile,0,'cruise'),j=new Journey(cruiseLinks,link,profile);
  const site=placeSite(link);
  d.s=j.s=site.s-z;
  j.start(d);d.x=x;d.yaw=yaw;
  j.sync(d);d.begin();d.park();
  if(site.kind==='meet')j.visit.inside=true;
  assert.equal(walkSite(d),site);
  const deck=new Deck(d,site);
  return {d,j,deck,p:deck.spawn()};
}

test('Nami terrace follows the pass survey, limits walking to the rail and keeps the car accessible',()=>{
  for(const car of [0,1,2]){
    const {d,j,deck,p}=parked(teaHouse.link,-9.2,0,0,car);
    assert.equal(deck.closest(p)?.key,'drive');
    for(const [x,z] of [[-25,-19],[0,23]]){
      Object.assign(p,{x,z});
      assert.ok(deck.resolve(p));
      const q=deck.ground(p);
      assert.equal(q.link,cruiseLinks[teaHouse.link]);
      assert.equal(q.at,z<0?6303:6270);
      assert.equal(q.x,x<0?-18.7:-6.3);
      assert.ok(q.link.at(q.at,q.x).toArray().every(Number.isFinite));
    }
    assert.equal(j.s,teaHouse.s);assert.equal(d.x,-9.2);
    j.s=6304;assert.equal(walkSite(d),undefined);
    j.s=teaHouse.s;d.x=-4;assert.equal(walkSite(d),undefined);
    const corner=parked(teaHouse.link,-7.35,-16,Math.PI*.75,car);
    assert.equal(corner.deck.closest(corner.p)?.key,'drive');
  }
});

test('a summit walk can cross the road, climb the sea rail, use the optics and follow the compass back',()=>{
  const {d,deck,p}=parked(teaHouse.link,-9.2);
  const stride={turn:0,look:0,side:0,quick:true,forward:1};
  Object.assign(p,{x:-15,z:-lookout.s,yaw:Math.PI/2});
  let prev=0;
  for(let steps=0;p.x<28&&steps<800;steps++){
    p.stepOn(deck,0,stride,1/60,0,1.76);
    const y=deck.ground(p).height;
    assert.ok(y>=prev&&y-prev<.046);
    prev=y;
    assert.equal(deck.closest(p),undefined);
  }
  assert.equal(prev,crown);
  for(let i=0;i<150;i++){
    p.yaw=Math.atan2(telescope.x-p.x,p.z-telescope.z);
    p.stepOn(deck,0,stride,1/60,0,1.76);
  }
  assert.ok(Math.hypot(p.x-telescope.x,p.z-telescope.z)>=.529);
  assert.equal(deck.closest(p).key,'scope');
  const scope=new HarbourGlass();
  for(let i=0;i<=40;i++)for(const dir of [-1,1]){
    scope.turn(-10,dir*10);
    scope.turn(i*.015,0);
    scope.zoom(10);
    scope.update(.01,{...stride,forward:0},0);
    assert.ok(scope.fov>8&&scope.fov<30&&scope.yaw>0&&scope.yaw<1.1);
    const railX=lookout.front-scope.x,railZ=scope.z+lookout.s+lookout.half;
    const range=Math.min(railX/Math.sin(scope.yaw),railZ/Math.cos(scope.yaw));
    const drop=range*Math.tan(Math.abs(scope.pitch)+scope.fov*Math.PI/360);
    assert.ok(scope.eye-drop>1.11,'the bottom ray should clear the handrail');
    assert.equal(deck.ground(scope).height,crown);
  }
  for(let i=0;i<1200;i++){
    const g=deck.guide(p,d.car);
    if(g.metres<.34)break;
    p.yaw+=g.angle;
    p.stepOn(deck,0,stride,1/60,0,1.76);
  }
  assert.equal(deck.closest(p)?.key,'drive');
  assert.equal(d.x,-9.2);
});

test('the telescope pedestal never pushes a walker through the seaward railing',()=>{
  const {deck}=parked(teaHouse.link,-9.2);
  for(let i=0;i<=180;i++){
    const a=i*Math.PI/90;
    const p={x:telescope.x+Math.cos(a)*.284,z:telescope.z+Math.sin(a)*.284};
    assert.ok(deck.resolve(p));
    assert.ok(p.x<=lookout.front-.35&&p.z>=-lookout.s-lookout.half+.35);
    assert.ok(Math.hypot(p.x-telescope.x,p.z-telescope.z)>=.52999);
  }
});

test('the tactile path stays on the ground under both Tern Point staircases',()=>{
  for(const link of [17,71]){
    const {deck,p}=parked(link,-9.2);
    for(const across of [false,true])for(const z of [3.12,4.39,5.65]){
      for(let x=-29.3;x>-36;x-=.045){
        const q=across?reflect({x,z}):{x,z};
        Object.assign(p,q);
        assert.ok(deck.resolve(p));
        assert.ok(Math.hypot(q.x-p.x,q.z-p.z)<.001);
        assert.ok(deck.ground(p).height<=.16);
      }
    }
  }
});

test('the Tern Point gallery cannot board the car directly below it or put the driver onto the stairs',()=>{
  for(const link of [17,71]){
    const {deck,p}=parked(link,-9.2);
    assert.equal(deck.closest(p)?.key,'drive');
    deck.plaza.upper.add(p);
    assert.equal(deck.ground(p).height,plaza.top);
    assert.equal(deck.closest(p),undefined);
    const side=parked(link,-29.55,6.6,Math.PI);
    assert.equal(side.deck.ground(side.p).height,0);
    assert.equal(side.deck.closest(side.p)?.key,'drive');
  }
});

test('the car compass leads a walker back from either counter around steps, islands and parked cars',()=>{
  for(const link of [17,71,3])for(const z of [0,8,-8,20.8,-20.8]){
    const {deck,p,d,j}=parked(link,z?plaza.row:-9.2,z,z?Math.PI/2:0);
    const start=[d.x,j.s,d.yaw],door=deck.exit(deck.vehicles[0]);
    const counter={x:-34.66,z:0};
    Object.assign(p,deck.plaza.peer?reflect(counter):counter);
    let highest=0;
    for(let n=0;n<3100;n++){
      const cue=deck.guide(p,d.car);
      if(cue.metres<.35)break;
      p.yaw+=cue.angle;
      p.stepOn(deck,d.car,{forward:1,side:0,turn:0,look:0,quick:true},1/60,0,1.78);
      highest=Math.max(highest,deck.ground(p).height);
    }
    if(deck.plaza.peer)assert.equal(highest,plaza.top);
    assert.ok(Math.hypot(p.x-door.x,p.z-door.z)<.36,'Return route '+link+' at '+z);
    p.yaw=door.yaw;
    assert.equal(deck.closest(p)?.key,'drive');
    assert.deepEqual([d.x,j.s,d.yaw],start);
  }
});

test('counter directions are free and a drink can be charged only once during a visit',()=>{
  for(const [id,destination,price] of [[3,5,0],[8,10,0],[16,11,0],[17,68,120],[71,68,120],[27,15,0],[108,0,240]]){
    const {deck,d,j}=parked(id,-9.2);
    const {counter}=deck, {x,s,profile}=d;
    const cash=profile.cash;
    assert.ok(counter);
    const order=counter.desk(d,false);
    assert.equal(order.items.at(-1).key,'shut');
    assert.equal(j.target,null);
    assert.equal(counter.navigate(d).id,destination);
    assert.equal(j.target.id,destination);
    assert.equal(j.steps[0].link,id);
    assert.ok(j.remaining>0&&Number.isFinite(j.remaining));
    assert.equal(d.s,s);
    assert.equal(d.x,x);
    assert.equal(profile.cash,cash);
    if(!price){assert.equal(counter.serve(d),undefined);continue;}
    profile.cash=price-1;
    assert.equal(counter.serve(d),undefined);
    assert.equal(profile.cash,price-1);
    assert.ok(counter.desk(d,true).items.find(i=>i.key==='drink').disabled);
    profile.cash=cash;
    assert.equal(counter.serve(d),price===120?'coffee':'tea');
    assert.equal(profile.cash,cash-price);
    assert.equal(counter.serve(d),undefined);
    assert.equal(profile.cash,cash-price);
  }
});

import {roadsideListener} from '../src/prototypes/lowbeam/freeway/foot/listen.ts';
import {backStation} from '../src/prototypes/lowbeam/freeway/layout/index.ts';

test('the sound of a passing car follows its lane across the gallery in both directions',()=>{
  const {d,j,deck,p}=parked(17,-9.2);
  const listener=roadsideListener(d,deck,p);
  const origin=deck.site.s;
  const other=backStation(j.link,origin);
  const a={id:4,link:j.link,kind:2,s:origin-14,x:2.4,speed:24};
  const b={id:9,link:j.links[71],kind:5,s:other-14,x:2.4,speed:24};
  j.flow.nearby=[a,b];
  for(const eyes of [plaza.median-.002,plaza.median+.002]){
    Object.assign(p,{x:eyes,z:0,yaw:0});
    deck.plaza.floor=()=>plaza.top;
    a.s=origin-14;b.s=other-14;
    const mix=listener(.8).street;
    assert.equal(mix.height,plaza.top);
    assert.equal(mix.ceiling,1);
    const go=mix.voices.find(v=>v.id===4),back=mix.voices.find(v=>v.id===9);
    assert.ok(go.level>0&&back.level>0);
    assert.ok(go.z>13&&go.x<eyes&&back.z< -13&&back.x>eyes);
    const rates=[go.rate,back.rate];
    j.flow.nearby.reverse();
    a.s=origin+14;b.s=other+14;
    listener(.8);
    assert.ok(go.id===4&&back.id===9&&go.z< -13&&back.z>13);
    assert.ok(go.rate<rates[0]&&back.rate<rates[1]);
  }
  j.flow.nearby=[];
  assert.ok(listener(.8).street.voices.every(v=>v.level===0));
});

test('either side of Q1 leads on foot to the five drivers, radio studio and same parked car',()=>{
  const stride={turn:0,look:0,side:0,quick:true,forward:1};
  for(const link of [29,83])for(const actor of link===29?[0,1,2,-1]:[3,4,-1]){
    const {p,d,j,deck}=parked(link,-10.55),meet=deck.meet;
    const start=[d.x,j.s,d.yaw],door=deck.exit(deck.vehicles[0]);
    function step(angle){
      p.yaw=angle;
      const before=meet.floor(p);
      p.stepOn(deck,d.car,stride,1/60,0,1.78);
      assert.ok(Math.abs(meet.floor(p)-before)<.06);
      assert.equal(deck.ground(p).height,meet.floor(p));
    }
    function walk(x,z){
      for(let i=0;i<420&&Math.hypot(x-p.x,z-p.z)>.1;i++)step(Math.atan2(x-p.x,p.z-z));
      p.stop();
      assert.ok(Math.hypot(x-p.x,z-p.z)<.15,'Stuck at '+[p.x,p.z]+' on the way to '+[x,z]);
    }
    walk(p.x,-bottomDoor);
    walk(aisle,-bottomDoor);
    walk(aisle,-roofDoor);
    walk(-12.2,-roofDoor);
    assert.equal(meet.floor(p),top);
    const spot=actor===-1?{x:-11.62,along:-.73}:actor===0?regulars[0]:meet.stalls.find(car=>car.driver===actor);
    // Go all the way from the stairs, following the open aisle around the
    // radio booth. Approach each window or meet Mako by the front wing.
    const [x,z]=[[-9.8,.73],[-10.67,14.42],[-11.31,7.5],[-10.64,-15.37],[-10.38,15.48],[-10.64,-15.37]][actor+1];
    const route=paths(meet.roof,{x,z},[-14.47,-6.84,19.66]);
    for(let i=0;i<1300&&Math.hypot(p.x-x,p.z-z)>.14;i++){
      const q=route(p)??{x,z};
      step(Math.atan2(q.x-p.x,p.z-q.z));
    }
    p.stop();
    assert.ok(Math.hypot(p.x-x,p.z-z)<.16,'Cannot walk to '+actor+' from the landing on '+link);
    p.yaw=Math.atan2(spot.x-p.x,p.z+spot.along);
    const hit=deck.closest(p)?.key;
    assert.equal(hit,actor===-1?'broadcast':'host'+actor);
    const desk=conversation(hit,d,{units:0,music:0,station:1},meet);
    if(actor!==-1){
      assert.equal(meet.talk,actor);
      assert.equal(desk.items[0].key,'follow');
      assert.equal(j.target,null);
      const next=followLead(d,meet);
      assert.equal(next.id,[14,4,10,45,teaHouse.id][actor]);
      assert.equal(next,j.target);
      assert.ok(j.remaining>0&&Number.isFinite(j.remaining));
    }else assert.equal(desk.items[0].key,'tune');
    for(let n=0;n<1900;n++){
      const cue=deck.guide(p,d.car);
      if(cue.metres<.31)break;
      step(p.yaw+cue.angle);
    }
    assert.ok(Math.hypot(p.x-door.x,p.z-door.z)<.35,'Return from '+hit+' at '+[p.x,p.z,meet.floor(p)]);
    assert.equal(meet.floor(p),0);
    p.yaw=door.yaw;
    assert.equal(deck.closest(p)?.key,'drive');
    assert.deepEqual([d.x,j.s,d.yaw],start);
  }
});
