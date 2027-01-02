import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Euler,Group,PerspectiveCamera,Quaternion,Vector3} from 'three';
import {gesture} from '../src/prototypes/lowbeam/freeway/foot/gesture.ts';
import {Drive,newProfile} from '../src/prototypes/lowbeam/drive.ts';
import {Journey} from '../src/prototypes/lowbeam/freeway/journey.ts';
import {Deck} from '../src/prototypes/lowbeam/freeway/foot/deck.ts';
import {burnTime} from '../src/prototypes/lowbeam/freeway/foot/counter.ts';
import {cruiseLinks} from '../src/prototypes/lowbeam/freeway/layout/pass.ts';
import {placeSite,placeSites} from '../src/prototypes/lowbeam/freeway/service-sites.ts';
import {teaHouse} from '../src/prototypes/lowbeam/freeway/spur.ts';

function visit(link,cash){
  const profile=newProfile(),site=placeSite(link);
  profile.cash=cash;
  const d=new Drive(profile,0,'cruise'),j=new Journey(cruiseLinks,link,profile);
  d.s=j.s=site.s;
  j.start(d);d.x=-9.2;j.sync(d);d.begin();d.park();
  const {counter}=new Deck(d,site);
  const row=key=>counter.desk(d,false).items.find(item=>item.key===key);
  return {d,profile,site,counter,row};
}

test('Tern Point in either direction and Nami let the driver carry both purchases in either order',()=>{
  for(const [link,drink,price] of [[17,'coffee',120],[71,'coffee',120],[teaHouse.link,'tea',240]]){
    for(const smokeFirst of [true,false]){
      const {d,profile,counter,row}=visit(link,price+30);
      const menu=counter.desk(d,false);
      assert.equal(menu.items.at(-1).key,'shut');
      assert.match(row('smoke').text,/¥30$/);
      assert.equal(profile.cash,price+30);
      d.clock=3.75;
      if(smokeFirst)assert.ok(counter.light(d));
      else assert.equal(counter.serve(d),drink);
      d.clock+=5;
      if(smokeFirst)assert.equal(counter.serve(d),drink);
      else assert.ok(counter.light(d));
      assert.equal(profile.cash,0);
      assert.equal(counter.held,drink);
      assert.equal(counter.servedAt,smokeFirst?8.75:3.75);
      assert.equal(counter.litAt,smokeFirst?3.75:8.75);
      assert.ok(row('drink').disabled);
      assert.equal(row('smoke'),undefined);
      assert.ok(!row('stub').disabled);
      assert.ok(counter.navigate(d));
      assert.ok(counter.smoking(d.clock));
      counter.stubOut();
      assert.equal(counter.smoking(d.clock),false);
      assert.equal(counter.held,drink);
      assert.equal(profile.cash,0);
      assert.equal(counter.desk(d,true).items.at(-1).key,'shut');
    }
  }
});

test('one debit covers the full burn, including a first frame at zero and repeated input',()=>{
  const {d,profile,site,counter,row}=visit(17,90);
  d.clock=0;
  assert.ok(counter.light(d));
  assert.equal(counter.litAt,0);
  assert.equal(counter.smoking(-.1),false);
  for(const t of [0,.008,30,burnTime-.001]){
    d.clock=t;
    assert.ok(counter.smoking(t));
    assert.equal(counter.light(d),false);
    assert.equal(profile.cash,60);
  }
  d.clock=burnTime;
  assert.equal(counter.smoking(d.clock),false);
  assert.equal(row('stub'),undefined);
  assert.equal(row('smoke').disabled,false);
  assert.equal(profile.cash,60);
  assert.ok(counter.light(d));
  assert.equal(profile.cash,30);
  counter.stubOut();
  assert.equal(row('smoke').disabled,false);
  assert.equal(profile.cash,30);
  assert.ok(counter.light(d));
  const next=new Deck(d,site).counter;
  assert.equal(next.smoking(d.clock),false);
  assert.equal(next.litAt,undefined);
  assert.equal(profile.cash,0);
});

test('an unaffordable cigarette or a directions-only counter cannot charge cash',()=>{
  for(const site of placeSites.filter(s=>s.kind==='rest'&&s.name!=='Tern Point')){
    const {d,profile,counter,row}=visit(site.link,500);
    assert.equal(row('smoke'),undefined);
    assert.equal(counter.light(d),false);
    assert.equal(profile.cash,500);
  }
  const {d,profile,counter,row}=visit(teaHouse.link,29);
  assert.equal(row('smoke').disabled,true);
  assert.match(row('smoke').sub,/¥1 /);
  assert.equal(counter.light(d),false);
  assert.equal(counter.litAt,undefined);
  assert.equal(profile.cash,29);
});

test('a sip and a draw share the walk clock and never charge or overlap',()=>{
  for(const link of [17,71,teaHouse.link]){
    const {counter,d,profile}=visit(link,540);
    assert.equal(counter.use('drink',0),false);
    assert.equal(counter.use('smoke',0),false);
    assert.ok(counter.serve(d));
    assert.ok(counter.light(d));
    const cash=profile.cash;
    assert.ok(counter.use('drink',0));
    assert.equal(counter.elapsed('drink',.5),0); // cup still rising
    assert.equal(counter.active(.5),'drink');
    assert.equal(counter.use('drink',1.4),false);
    assert.equal(counter.use('smoke',1.6),false);
    assert.equal(counter.elapsed('smoke',1.61),0);
    const sip=counter.elapsed('drink',1.81);
    assert.ok(sip>0);
    assert.equal(counter.elapsed('drink',1.81),sip);
    assert.equal(counter.active(3),undefined);
    assert.ok(counter.use('smoke',3));
    assert.equal(counter.active(4.55),'smoke');
    assert.equal(counter.use('drink',4.55),false);
    assert.equal(counter.active(5.6),undefined);
    assert.ok(counter.use('smoke',6));
    counter.stubOut();
    assert.equal(counter.active(6.6),undefined);
    assert.equal(counter.use('smoke',7),false);
    assert.ok(counter.use('drink',7));
    assert.equal(profile.cash,cash);
    d.clock=9;
    assert.ok(counter.light(d));
    assert.equal(counter.active(9),undefined);
    assert.equal(counter.use('smoke',d.clock+burnTime-.01),false);
    assert.equal(counter.use('smoke',d.clock+burnTime),false);
    assert.ok(counter.use('drink',d.clock+burnTime));
  }
});

test('cup, can and filter reach the mouth in camera space and lower without drift',()=>{
  const camera=new PerspectiveCamera(),root=new Group(),place=gesture();
  camera.position.set(447.1,5.31,-1380.6);
  camera.rotation.set(-.19,2.7,.05,'YXZ');
  camera.updateMatrixWorld();
  for(const item of ['tea','coffee','smoke']){
    const tea=item==='tea',smoke=item==='smoke';
    // Cigarette geometry is authored in mm. Tin and cup use metres.
    const point=smoke?new Vector3(0,0,-16):new Vector3(0,tea?.112:.123,tea?.034:.028);
    root.scale.setScalar(smoke?.00049:.49);
    function sample(seconds,motion=1){
      root.position.set(smoke?-.24:.24,-.22,-.45);
      const rest=new Quaternion().setFromEuler(new Euler(.03,.24,-.08));
      const target=new Quaternion().setFromEuler(new Euler(smoke?2.8:.58,-.1,.03));
      place(root,camera,rest,target,seconds,motion,tea,smoke);
      return camera.worldToLocal(root.localToWorld(point.clone()));
    }
    const start=sample(0),lip=sample(.93);
    assert.ok(start.x*(smoke?-1:1)>.09);
    assert.ok(Math.abs(lip.x)<.008&&lip.y<-.03&&lip.y>-.045&&lip.z<-.06&&lip.z>-.07);
    assert.ok(sample(1.08).distanceTo(lip)<1e-8);
    assert.ok(sample(2).distanceTo(start)<1e-8);
    assert.ok(sample(.93,0).distanceTo(start)<.15*lip.distanceTo(start));
  }
});
