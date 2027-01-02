import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Drive,newProfile} from '../src/prototypes/lowbeam/drive.ts';
import {Journey} from '../src/prototypes/lowbeam/freeway/journey.ts';
import {Deck,walkSite} from '../src/prototypes/lowbeam/freeway/foot/deck.ts';
import {cruiseLinks} from '../src/prototypes/lowbeam/freeway/layout/pass.ts';
import {placeSite} from '../src/prototypes/lowbeam/freeway/service-sites.ts';
import {teaHouse} from '../src/prototypes/lowbeam/freeway/spur.ts';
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
