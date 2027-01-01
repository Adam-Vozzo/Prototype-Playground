// Flat-strip probes use the same Drive.step and 120 Hz clock as a lap.
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { strip } from '../tools/three-nights/lowbeam/handling.mjs';
import { Drive,FIXED,idle,newProfile } from '../src/prototypes/lowbeam/drive.ts';
import { models } from '../src/prototypes/lowbeam/chassis.ts';
import { Lap,Tape } from '../src/prototypes/lowbeam/tape.ts';
import { Recorder,PassFilm } from '../src/prototypes/lowbeam/ridge/recording.ts';
import { summit } from '../src/prototypes/lowbeam/ridge/route.ts';
import { route } from '../src/prototypes/lowbeam/route.ts';
import { line,trial } from '../tools/three-nights/lowbeam/ridge-line.mjs';
import { advance,roadGrip } from '../src/prototypes/lowbeam/handling.ts';

const cars=[0,1,2],surfaces=[0,.79,1];
const rounded=value=>Math.round(1000*value)/1000;
const degrees=180/Math.PI;
const speed100=100/3.6;
const input=(wet,values={})=>({...idle(),wet,...values});

function rolling(car,speed){
  const d=strip(car,speed),body=models[car];
  d.gear=Math.max(1,body.gears.findIndex(g=>g>=speed));
  d.revs=Math.max(930,speed/body.gears[d.gear]*body.redline);
  return d;
}

function straight(car,wet){
  const sprint=rolling(car,0),brake=rolling(car,speed100),coast=rolling(car,speed100);
  const go=input(wet,{gas:1}),stop=input(wet,{brake:1}),off=input(wet);
  let t100=0,shift=0;
  for(let i=0;i<120*26&&sprint.speed<200/3.6;i++){
    sprint.step(go);
    if(!t100&&sprint.speed>=speed100)t100=sprint.time;
    if(sprint.shift>0)shift++;
  }
  while(brake.speed>.05&&brake.time<10)brake.step(stop);
  for(let i=0;i<600;i++)coast.step(off);
  return {t100:rounded(t100),t200:rounded(sprint.time),stop:rounded(brake.s),coast:rounded(coast.speed*3.6),shift};
}

function pulse(car,wet,speed,ticks,values={}){
  const d=rolling(car,speed);
  const drive=input(wet,values);
  const trace=[];
  let peakRate=0,peakRoll=0,peakAccel=0,peakSlip=0;
  for(let i=0;i<240;i++){
    const last=d.lateral;
    drive.steer=i<ticks?1:0;
    d.step(drive);
    const side=(d.lateral-last)/FIXED;
    const beta=Math.asin(Math.max(-1,Math.min(1,d.lateral/Math.max(1,d.speed))))+d.yaw;
    peakRate=Math.max(peakRate,Math.abs(d.yawRate));
    peakRoll=Math.max(peakRoll,Math.abs(d.roll));
    peakAccel=Math.max(peakAccel,Math.abs(side));
    peakSlip=Math.max(peakSlip,Math.abs(beta));
    trace.push({x:d.x,yaw:-d.yaw,rate:d.yawRate,rack:d.steer,roll:d.roll,side});
  }
  return {trace,peakRate,peakRoll,peakAccel,peakSlip};
}

function report(){
  for(const car of cars){
    for(const wet of surfaces)console.log(models[car].name,wet,straight(car,wet));
    for(const speed of [10,speed100,50,70]){
      for(const ticks of [12,30,36,72]){
        const {trace,peakRate,peakRoll,peakAccel,peakSlip}=pulse(car,.79,speed,ticks);
        const peak=value=>rounded(value*degrees);
        console.log(models[car].code,rounded(speed),ticks,
          [rounded(trace[11].rack),rounded(trace[59].x),rounded(trace[119].x),rounded(trace[239].x),
           peak(trace[239].yaw),peak(peakRate),peak(peakRoll),rounded(peakAccel),peak(peakSlip)].join(' '));
      }
    }
  }
}

if(process.argv.includes('--measure'))report();

test('longitudinal response separates dry and wet grip on each chassis',()=>{
  for(const car of cars){
    const dry=straight(car,0),wet=straight(car,1);
    assert.ok(wet.stop>dry.stop+3);
    assert.ok(dry.t100>2&&wet.t100<9&&wet.t100>dry.t100);
    assert.ok(wet.t200<26&&wet.shift>0);
    assert.ok(wet.coast>60&&wet.coast<94);
  }
});

test('100 ms nudges stay precise and a held key still permits a lane change',()=>{
  for(const car of cars){
    const city=pulse(car,.79,speed100,12),motorway=pulse(car,.79,70,12);
    assert.ok(motorway.trace[11].rack<city.trace[11].rack);
    for(const turn of [city,motorway]){
      const end=turn.trace.at(-1);
      assert.ok(end.x>.25&&end.x<.55);
      assert.equal(turn.trace[23].rack,0);
      if(process.argv.includes('--measure'))console.log('Settled',car,end.roll*degrees,end.rate*degrees);
      assert.ok(Math.abs(end.roll)*degrees<.01&&Math.abs(end.rate)*degrees<.05);
    }
    const held=pulse(car,.79,70,30);
    assert.ok(held.trace.at(-1).x>2.5&&held.trace.at(-1).x<4);
    assert.ok(held.peakRoll>motorway.peakRoll*5);
  }
});

test('the body unloads during the first shift, settles, then noses down under braking',()=>{
  for(const car of cars){
    const d=rolling(car,0),go=input(.79,{gas:1});
    while(d.gear===1&&d.time<7)d.step(go);
    assert.equal(d.gear,2);
    const squat=d.pitch;
    assert.ok(squat>.01);
    for(let i=0;i<12;i++)d.step(go);
    assert.ok(d.pitch>0&&d.pitch<.85*squat&&d.pitchRate<0);
    for(let i=0;i<66;i++)d.step(go);
    assert.ok(d.pitch>.9*squat&&Math.abs(d.pitchRate)<.002);
    for(let i=0;i<100;i++)d.step(idle());
    assert.ok(d.pitch<0&&d.pitch>-.005);
    for(let i=0;i<36;i++)d.step(input(.79,{brake:1}));
    assert.ok(d.pitch<-.02&&d.acceleration< -8);
  }
});

test('mirrored steering produces mirrored motion and settles without a correction',()=>{
  for(const car of cars)for(const wet of surfaces)for(const speed of [16,35,60]){
    const a=rolling(car,speed),b=rolling(car,speed);
    for(let i=0;i<300;i++){
      const steer=i<36?.76:0;
      a.step(input(wet,{steer}));b.step(input(wet,{steer:-steer}));
      for(const name of ['steer','yaw','lateral','x','roll','yawRate']){
        assert.ok(Math.abs(a[name]+b[name])<1e-8,name);
      }
    }
    assert.ok(a.x>.1&&a.yaw<0);
    assert.equal(a.steer,0);
    assert.ok(Math.abs(a.yawRate)<.001&&Math.abs(a.roll)<.001);
  }
});

test('dry and wet tyre budgets limit combined turning and braking forces',()=>{
  for(const car of cars)for(const wet of surfaces){
    const d=rolling(car,42),peak=roadGrip(car,0,wet);
    for(let i=0;i<180;i++){
      const v=d.speed,a=Math.asin(d.lateral/v);
      d.step(input(wet,{brake:.72,steer:.92}));
      const drag=.26+models[car].drag*v*v;
      const longitudinal=(d.speed-v)/FIXED+drag;
      const lateral=(Math.asin(d.lateral/d.speed)-a)*v/FIXED;
      assert.ok(Math.hypot(longitudinal,lateral)<peak*1.06,car+' at '+i);
    }
  }
});

test('the rack takes up movement, centres and preserves its state in a checkpoint',()=>{
  for(const car of cars){
    const d=rolling(car,48);
    const right=input(.79,{steer:1}),release=input(.79);
    d.step(right);
    const first=d.steer;
    assert.ok(first>0&&first<.012);
    for(let i=1;i<16;i++)d.step(right);
    assert.ok(d.steer>first*18&&d.steerVelocity>0);
    assert.ok(d.frontSlip>0&&d.rollRate>0);
    const copy=d.snapshot();
    Object.defineProperty(copy,'road',{value:d.road});
    Object.defineProperty(copy,'width',{value:1000});
    for(let i=0;i<150;i++){
      d.step(release);copy.step(release);
      for(const field of ['s','x','steer','steerVelocity','pitch','roll','rollRate','pitchRate','frontSlip','rearSlip']){
        assert.equal(d[field],copy[field],field);
      }
    }
    assert.equal(d.steer,0);assert.equal(d.steerVelocity,0);
  }
});

test('a stopped car cannot rotate on steering input and a coasting car retains momentum',()=>{
  for(const car of cars){
    const parked=rolling(car,0),road=rolling(car,speed100);
    for(let i=0;i<600;i++){
      parked.step(input(.79,{steer:1}));road.step(idle());
    }
    assert.equal(parked.x,0);assert.equal(parked.s,0);assert.equal(parked.yaw,0);
    assert.ok(road.speed*3.6>76);
  }
});

test('freeway limp torque remains positive and spends no boost',()=>{
  const car=0;
  const worn=rolling(car,42),stock=rolling(car,42);
  for(const d of [worn,stock]){
    d.freeway={};
    d.gas=1;
    d.charge=.8;
  }
  worn.wearLeft=worn.wearRight=worn.wearNose=1;
  const go=input(.79,{gas:1,boost:true});
  for(let i=0;i<48;i++){advance(worn,go,FIXED);advance(stock,go,FIXED);}
  assert.equal(worn.damage,1);
  assert.equal(worn.push,0);assert.equal(worn.charge,.8);
  assert.ok(worn.acceleration>0&&worn.acceleration<stock.acceleration*.39);
});

test('ghost motion reverses but split times retain first arrival through the finish tick',()=>{
  for(const id of [-1,0,1]){
    const lap=new Lap(id),finish=id<0?route.length:summit;
    const points=[0,3,2.4,1.8,2.4,3.6];
    while(finish-points.at(-1)>4)points.push(points.at(-1)+4);
    for(const [i,s] of points.entries())lap.sample({s,time:i/15,x:0,yaw:0,pitch:0,roll:0});
    const last=(points.length-1)/15;
    lap.duration=last+.051;
    const saved=Lap.unpack(lap.pack(),lap.duration,id);
    for(const copy of [lap,saved]){
      const pose={};
      assert.ok(copy&&copy.at(1.5/15,pose));
      assert.ok(Math.abs(pose.s-2.7)<1e-8);
      assert.ok(Math.abs(copy.timeAt(2.7)-.9/15)<1e-8);
      assert.ok(Math.abs(copy.timeAt(3.1)-(4+.7/1.2)/15)<1e-8);
      for(const t of [last,last+.026,lap.duration]){
        assert.ok(copy.at(t,pose));
        assert.ok(Math.abs(copy.timeAt(pose.s)-t)<1e-8);
      }
      assert.equal(pose.s,finish);
    }
    lap.poses[2].s=.1;
    assert.equal(Lap.unpack(lap.pack(),lap.duration,id),undefined);
  }
});

test('backing up and reselecting first preserves heading through a smooth stop',()=>{
  for(const car of cars){
    const d=rolling(car,0),go=input(.79,{gas:1}),back=input(.79,{brake:1});
    let changed=0;
    for(let i=0;i<620;i++){
      const key=i<310?back:go;
      const before=d.signedSpeed;
      d.step(key);
      assert.ok(Math.abs(d.signedSpeed-before)<.12);
      assert.equal(d.yaw,0);assert.equal(d.x,0);
      if(d.reverse!==!!(changed%2))changed++;
      if(i===309)assert.ok(d.reverse&&d.s< -3&&d.signedSpeed< -3);
    }
    assert.equal(changed,2);
    assert.ok(d.signedSpeed>4);
    assert.equal(d.gear,1);
  }
});

test('a saved mountain film follows the wheels through reverse and resumes forward playback',()=>{
  const d=new Drive(newProfile(),0,'ridge'),film=new Recorder(),tape=new Tape(),expected=[];
  d.begin();d.countdown=0;d.waiting=false;
  const go=input(.79,{gas:1}),back=input(.79,{brake:1});
  let key=go;
  for(let i=0;i<120*330&&!d.finish;i++){
    if(i<480)key=go;
    else if(i<1050)key=back;
    else if((i-1050)%18===0)key=line(d,'key');
    film.sample(d);
    if(i<1800)tape.record(d,key);
    if(i<1800&&i%3===0)expected.push({time:d.time,s:d.s,reverse:d.reverse,angle:d.angles.radians[0],speed:d.signedSpeed});
    d.step(key);
  }
  assert.ok(d.finish);
  const saved=PassFilm.unpack(film.pack(d),d.time,0);
  assert.ok(saved);
  assert.ok(expected.some(p=>p.speed< -3));
  let backed=false,resumed=false;
  for(const p of expected){
    const view=saved.seek(p.time),replay=tape.seek(p.time);
    assert.equal(replay.reverse,p.reverse);
    assert.equal(replay.angles.radians[0],p.angle);
    assert.equal(replay.s,p.s);
    // A film frame lasts 50 ms. Compare the halfway point as well to
    // catch a wheel turning the long way around a negative wrap.
    assert.ok(Math.abs(view.s-p.s)<.02);
    assert.ok(Math.abs(view.signedSpeed-p.speed)<.13);
    assert.ok(Math.abs(Math.sin(.5*(view.angles.radians[0]-p.angle)))<.026);
    if(p.speed< -1)backed=view.reverse;
    if(backed&&p.speed>1&&!resumed)resumed=!view.reverse&&view.gear===1;
  }
  assert.ok(backed&&resumed);
  assert.equal(saved.seek(d.time).s,summit);
});

test('Nami Pass pace notes can be followed with stock keyboard inputs in both directions',()=>{
  for(const stage of [0,1])for(const car of cars){
    const run=trial(stage,car,'key',18,car===0?1.1:1);
    if(process.argv.includes('--measure'))console.log('Nami',stage,models[car].code,
      {time:run.time,line:run.line,rail:run.rail,seal:run.seal,impacts:run.impacts});
    assert.equal(run.cards.length,20);
    assert.ok(run.won&&run.line>=12&&run.impacts===0,JSON.stringify([stage,car,run.time,run.line,run.impacts]));
  }
});
