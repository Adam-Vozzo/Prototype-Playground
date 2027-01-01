import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { Drive, FIXED, idle, newProfile } from '../src/prototypes/lowbeam/drive.ts';
import { DriveKeys, stickInput } from '../src/prototypes/lowbeam/controls.ts';
import { route } from '../src/prototypes/lowbeam/route.ts';
import { ridge, descent } from '../src/prototypes/lowbeam/ridge/route.ts';
import { models, finish } from '../src/prototypes/lowbeam/chassis.ts';
import { strip } from '../tools/three-nights/lowbeam/handling.mjs';

const cars=[0,1,2],surfaces=[0,.79,1];
function rolling(car=0,speed=35,road=route,s=1740){
  const profile={...newProfile(),...finish(car),car};
  const d=new Drive(profile,road===descent?1:0,road===route?'cruise':'ridge');
  const m=models[car];
  d.begin();
  d.gear=m.gears.findIndex(g=>g>=speed);
  if(d.gear<1)d.gear=m.gears.length-1;
  d.revs=Math.max(930,Math.min(m.redline+330,speed/m.gears[d.gear]*m.redline));
  Object.assign(d,{s,x:0,speed,vehicles:[],countdown:0,waiting:false});
  return d;
}
function heading(d){
  const f=d.road.tangent(d.s);
  return Math.atan2(f.x,-f.z)-d.yaw;
}

test('releasing the wheel leaves the car on its world tangent, on either side of a bend',()=>{
  // Check the physical path, too. A vehicle facing straight while its
  // centre slides along the lane is still following the road for the driver.
  let trials=0,mostTurn=0;
  for(const road of [route,ridge,descent]){
    const starts=road===route?[190,480,2500,3430]:
      road.turns.filter((_,i)=>[0,5,13,19].includes(i)).map(t=>t.start+t.ease);
    for(const s of starts)for(const car of cars)for(const wet of surfaces)for(const speed of [25,55])for(const gas of [0,1]){
      const d=rolling(car,speed,road,s),a=heading(d),origin=road.at(s,0);
      const input={...idle(),gas,wet};
      for(let i=0;i<480;i++){
        d.step(input);
        if(d.scrape)break;
        const p=road.at(d.s,d.x);
        assert.ok(Math.abs(Math.sin(heading(d)-a))<1e-6);
        assert.ok(Math.abs((p.x-origin.x)*Math.cos(a)+(p.z-origin.z)*Math.sin(a))<.05);
        assert.ok(Math.abs(Math.asin(d.lateral/d.speed)+d.yaw)<1e-6);
        assert.equal(d.steer,0);
        mostTurn=Math.max(mostTurn,Math.abs(d.yaw));
      }
      assert.ok(d.scrape>0,'no lane defence should rescue a driver on a bend');
      trials++;
    }
  }
  assert.equal(trials,432);
  assert.ok(mostTurn>.22);
});

test('short taps, dual bindings and a lane change are reproducible from 15 to 240 Hz',()=>{
  const events=[[1,'KeyW',1],[14,'KeyD',1],[31,'KeyD',0],[103,'KeyD',1],[193,'ArrowRight',1],
    [287,'KeyD',0],[513,'ArrowRight',0],[757,'KeyA',1],[1239,'KeyA',0],[1543,'KeyD',1],[1561,'KeyD',0]];
  let reference;
  for(const fps of [15,24,30,40,60,75,90,120,144,165,240]){
    const d=rolling(),keys=new DriveKeys(),base=idle(),input=idle();
    d.x=-3.65;d.gas=1;
    let next=0,tick=0,right=0,left=0,carry=0,last=0;
    for(let frame=1;tick<240;frame++){
      const now=frame*1000/fps;
      while(next<events.length&&events[next][0]<=now){
        const [ms,k,value]=events[next++];keys.set(k,!!value,ms);
      }
      carry+=Math.min(.1,(now-last)/1000);last=now;
      while(carry>=FIXED&&tick<240){
        keys.sample(base,now-(carry-FIXED)*1000,input);
        right+=+(input.steer>0);left+=+(input.steer<0);
        d.step(input);tick++;carry-=FIXED;
      }
    }
    assert.deepEqual([right,left],[53,58]);
    const row=[d.x,d.s,d.speed,d.yaw,d.steer,d.lateral,d.yawRate];
    reference??=row;
    assert.deepEqual(row,reference);
    keys.reset();keys.sample(base,3000,input);
    assert.equal(input.steer+input.gas,0);
  }
});

test('opposed keys cancel, analogue response is symmetric and the rack has adjustable rates',()=>{
  const keys=new DriveKeys(),input=idle(),base={...idle(),steer:.38};
  keys.set('ArrowLeft',true,0);keys.set('KeyD',true,0);
  keys.sample(base,5,input);assert.equal(input.steer,0);
  keys.set('KeyD',false,9);keys.sample(base,10,input);assert.equal(input.steer,-1);
  keys.reset();keys.sample(base,14,input);assert.equal(input.steer,.38);
  assert.equal(stickInput(.08),0);assert.equal(stickInput(1),1);
  for(let i=1;i<=100;i++){
    const x=i/100;
    assert.equal(stickInput(x),-stickInput(-x));
    assert.ok(stickInput(x)>=stickInput(x-.01)-1e-9&&stickInput(x)<=x);
  }
  const wheel=response=>{
    const d=rolling();
    for(let t=0;t<12;t++)d.step({...idle(),steer:1,response});
    const lock=d.steer;
    for(let t=0;t<55;t++)d.step(idle());
    assert.equal(d.steer,0);
    return lock;
  };
  assert.ok(wheel(.5)<wheel(1)&&wheel(1)<wheel(1.6));
});

test('a brush cannot launch the car across the bridge or turn it back across traffic',()=>{
  for(const sign of [-1,1]){
    const d=rolling();
    d.x=sign*(d.rightLimit-.001);d.lateral=.2*sign;d.yaw=-Math.asin(d.lateral/d.speed);
    d.step(idle());
    assert.ok(d.scrape>0&&Math.abs(d.lateral)<=.2);
    assert.ok(Math.abs(d.yaw)<.006);
    for(let i=0;i<240;i++)d.step(idle());
    assert.ok(d.x*sign>4.8&&d.impacts===0);
  }
  function strike(v){
    const d=rolling(0,55);
    d.x=d.rightLimit-.001;d.lateral=v;d.yaw=-Math.asin(v/55);
    for(let i=0;i<120;i++)d.step({...idle(),gas:1});
    return d.speed;
  }
  assert.ok(Math.abs(strike(4.49)-strike(4.51))<.2);
});

test('a short steering correction under heavy braking settles on stock and upgraded Tobi',()=>{
  for(const level of [0,3])for(const wet of surfaces)for(const direction of [-1,1]){
    for(const speed of [45,50,55,60,65,70,75,80])for(const duration of [6,12]){
      const d=rolling(2,speed);
      d.profile.upgrades.fill(level);
      d.x=-direction*3.65;
      for(let i=0;i<480;i++){
        d.step({...idle(),wet,brake:1,steer:i<duration?direction:0});
        if(i>=120)assert.ok(Math.abs(d.yawRate)<.003);
        assert.equal(d.scrape,0);
      }
    }
  }
});

test('even a held handbrake cannot store angular velocity against the yaw limit',()=>{
  for(const car of cars)for(const speed of [25,35,55,75])for(const duration of [48,72,96,120]){
    const d=rolling(car,speed);
    d.x=-3.65;
    let pinned=0;
    for(let i=0;i<duration+240;i++){
      d.step(i<duration?{...idle(),steer:1,gas:1,hand:true}:idle());
      if(d.scrape)break;
      if(Math.abs(d.yaw)>.96999){
        if(i>=duration)pinned++;
        assert.ok(d.yawRate*d.yaw>=0);
      }
    }
    assert.ok(pinned<4);
  }
});

test('boost adds usable thrust, charging only when the driven wheels can take it',()=>{
  for(const car of cars){
    for(const brakes of [{brake:1},{hand:true}]){
      const d=strip(car,35);
      d.gas=1;
      const before=d.charge;
      for(let i=0;i<240;i++)d.step({...idle(),gas:1,boost:true,...brakes});
      assert.equal(d.charge,before);assert.equal(d.heat,0);assert.equal(d.push,0);
    }
    const a=strip(car,0),b=strip(car,0);
    for(let i=0;i<60;i++)b.step({...idle(),gas:1,boost:true});
    assert.equal(b.charge,a.charge);
  }
  const sprint=boost=>{
    const d=strip(0,0);
    while(d.speed<200/3.6&&d.time<25)d.step({...idle(),gas:1,boost});
    assert.ok(d.time<25);
    return d.time;
  };
  assert.ok(sprint(false)-sprint(true)>.5);
});
