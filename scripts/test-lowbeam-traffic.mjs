import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { links, allLinks, reverseId, backStation } from '../src/prototypes/lowbeam/freeway/layout/index.ts';
import { Flow } from '../src/prototypes/lowbeam/freeway/traffic/index.ts';
import { advance, decide, motorist } from '../src/prototypes/lowbeam/freeway/traffic/drivers.ts';
import { offset, side } from '../src/prototypes/lowbeam/freeway/traffic/geometry.ts';

const tick=1/120;
const close=(a,b,tolerance=1e-6)=>assert(Math.abs(a-b)<tolerance,`${a} should be within ${tolerance} of ${b}`);
const position=(link,s,x=-2.4,speed=0)=>({link,s,x,speed});

test('both directions get local traffic and the median separates contact and pass credit',()=>{
  for(const link of allLinks){
    const player=position(link,link.length*.5);
    const traffic=new Flow(allLinks,63+link.id);
    traffic.spawn(player);
    const opposite=allLinks[reverseId(link.id)], s=backStation(link,player.s);
    const oncoming=traffic.nearby.filter(c=>c.link===opposite);
    assert(oncoming.length,`no oncoming traffic on ${opposite.id}`);
    assert(traffic.nearby.some(c=>c.link===link));
    assert(traffic.nearby.length<=192);
    assert(opposite.tangent(s).dot(link.tangent(player.s))<-.95);
    close(backStation(opposite,s),player.s);
    for(const c of oncoming) {
      assert(c.speed>0);
      assert.equal(traffic.sample(c,player),undefined);
    }
  }
  const original=new Flow(links,121);
  original.spawn(position(links[0],62));
  assert(original.nearby.every(c=>links[c.link.id]===c.link));
  const courier=original.nearby.find(c=>c.id===0);
  assert.equal(courier.kind,4);
  close(courier.s,212);
  close(courier.x,2.4);
});

test('at every fork and merge, a driver and both bumpers follow the receiving deck',()=>{
  for(const a of allLinks)for(const id of a.next){
    const b=allLinks[id];
    const car=motorist(9,a,a.length-.1,()=>.35);
    car.lane=a.next.length===2?side(a.next,id):1;
    car.x=car.lane*(a.half(car.s)-2.4);
    car.speed=24;
    const p=a.at(car.s,car.x);
    const x=car.x-offset(a,b);
    advance(car,tick,allLinks);
    assert.equal(car.link.id,id);
    close(car.s,.1);
    close(car.x,x,.002);
    close(p.distanceTo(b.at(car.s,car.x)),.2,.01);
    const flow=new Flow(allLinks,1);
    const hit=flow.sample(car,position(a,a.length-.1));
    close(hit.dz,.2,.01);
    close(hit.x,x+offset(a,b),.002);
    // A bumper correction belongs to the local approach even when the
    // drive's odometer has crossed a junction several laps into the trip.
    const s=7_100_000;
    flow.commit(car,{...car,s:s-.38,x:hit.x+.14,speed:-2,brake:1,touched:1.6},s,hit.x);
    assert.equal(car.link,a);
    close(car.s,a.length-.28);
    close(car.x,hit.x+.14,.002);
    close(car.speed,0);
    close(car.touched,1.6);
  }
});

function driver(link,s,lane,speed) {
  const car=motorist(8,link,s,()=>.31);
  return Object.assign(car,{lane,preferred:lane,x:2.4*lane,speed,cruise:speed,hold:0,plan:0});
}

test('passing signals precede steering and cancel if a fast player reaches the gap',()=>{
  for(const link of [links[4],allLinks[reverseId(4)]])for(const lane of [-1,1]) {
    const car=driver(link,1000,lane,26),leader=driver(link,1070,lane,19);
    const far=position(link,510),cars=[car,leader];
    decide(car,cars,far,32);
    assert.equal(car.signal,-lane);
    for(let i=0;i<60;i++)advance(car,tick,allLinks);
    close(car.x,lane*2.4);
    const cancel={...car};
    decide(cancel,[cancel,leader],position(link,car.s-85,-lane*2.4,61),32);
    assert.equal(cancel.signal,0);
    assert.equal(cancel.lane,lane);
    for(let i=0;i<450;i++){
      advance(car,tick,allLinks);
      if(Math.abs(car.x)<2.35)assert.equal(car.signal,-lane);
    }
    assert.equal(car.signal,0);
    close(car.x,-lane*2.4);
  }
});

test('a reversing player crossing a seam is visible to the approaching lane',()=>{
  const flow=new Flow(allLinks,241);
  for(const from of allLinks)for(const id of from.next){
    const to=allLinks[id],lane=side(from.next,id);
    const car=driver(from,from.length-90,lane,24);
    car.x=lane*(from.half(car.s)-2.4);
    const end=lane*(from.half(from.length)-2.4);
    const player=position(to,9,end-offset(from,to),-6);
    let min=Infinity,braked=false;
    for(let i=0;i<120*16;i++){
      if(i===360)player.speed=0;
      player.s+=player.speed*tick;
      if(player.s<0){
        player.s+=from.length;
        player.x+=offset(from,to);
        player.link=from;
      }
      if(car.plan<=0)decide(car,[car],player,34);
      advance(car,tick,allLinks);
      if(car.brake>.8)braked=true;
      const hit=flow.sample(car,player);
      if(hit)min=Math.min(min,-hit.dz-car.long-2.2);
      assert(car.speed>=0);
    }
    assert(braked);
    assert(min>4,`bumper gap ${min} on ${from.id}`);
    assert(car.speed<.2);
  }
});

test('a blocked slip builds a queue while the other carriageway keeps moving',()=>{
  for(const link of [links[1],allLinks[reverseId(1)]]){
    const player=position(link,link.length-37,0), traffic=new Flow(allLinks,119);
    const across=reverseId(link.id);
    let stopped=0,opposing=0;
    for(let i=0;i<120*55;i++){
      traffic.update(tick,player);
      if(i%60)continue;
      const line=traffic.nearby.filter(c=>c.link===link&&c.s<player.s&&c.speed<1).sort((a,b)=>b.s-a.s);
      if(line.length)assert(player.s-line[0].s-line[0].long>4);
      for(let j=1;j<line.length;j++) {
        const a=line[j-1],b=line[j];
        if(Math.abs(a.x-b.x)<a.wide+b.wide)assert(a.s-b.s-a.long-b.long>2);
      }
      stopped=Math.max(stopped,line.length);
      if(traffic.nearby.some(c=>c.link.id===across&&c.speed>14))opposing++;
    }
    assert(stopped>=2,`only ${stopped} stopped on ${link.id}`);
    assert(opposing>85);
    assert(traffic.nearby.length<=192);
  }
});

test('checkpoint restores traffic in both directions including signals, contacts and entry timing',()=>{
  const car=position(allLinks[reverseId(4)],1400,-2.4,58);
  const flow=new Flow(allLinks,178);
  function drive(traffic,player){
    for(let i=0;i<720;i++){
      player.s+=player.speed*tick;
      traffic.update(tick,player);
      if(i%180)continue;
      for(const c of traffic.nearby){
        const q=traffic.sample(c,player);
        if(q&&Math.abs(q.dz)<82){
          traffic.commit(c,{...c,x:q.x+.01,s:q.dz+.02,touched:1.5},q.dz,q.x);
          break;
        }
      }
    }
  }
  drive(flow,car);
  const copy=flow.copy(),second={...car};
  assert.notEqual(copy.nearby[0],flow.nearby[0]);
  drive(flow,car);
  drive(copy,second);
  assert.deepEqual(flow.nearby,copy.nearby);
});
