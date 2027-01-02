// A long-form play check. An ordinary stock car, live traffic, digital pedals
// and steering sampled at 30 Hz, and the same fixed steps used for a recording.
// Do not reposition the driver or restart the population between stops.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Drive, newProfile, idle} from '../src/prototypes/lowbeam/drive.ts';
import {models} from '../src/prototypes/lowbeam/chassis.ts';
import {Journey} from '../src/prototypes/lowbeam/freeway/journey.ts';
import {cruiseLinks} from '../src/prototypes/lowbeam/freeway/layout/pass.ts';
import {teaHouse,spur} from '../src/prototypes/lowbeam/freeway/spur.ts';
import {smooth} from '../src/prototypes/lowbeam/route.ts';

const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));

for(const [car,model] of models.entries())test(model.name+' can drive Bay 06 to Nami and back using the same road',()=>{
  const p=newProfile();p.car=car;
  const d=new Drive(p,0,'cruise'),j=new Journey(cruiseLinks,0,p);
  j.unlock(d);d.begin();j.select(teaHouse);
  d.park();j.visit.shutter=1;
  const route=[0];
  let stage='outbound',wait=0;
  const change=next=>{stage=next;wait=0;};
  const location=()=>stage+' on '+j.link.id+' at '+j.s.toFixed(2)+' m, x '+d.x.toFixed(2);

  // Feed forward the bend's lateral acceleration, then compensate for
  // lane error and rack inertia. Descending reverses the two road axes.
  function pedals(aim,speed,sign=1,steering=null,halt=false){
    const v=d.speed;
    const bend=d.road.frame(d.s+sign*.43*v).curve*v*v*sign;
    const lateral=v*Math.sin(d.tyreDrift-d.yaw+(sign<0?Math.PI:0));
    const side=bend+3.56*(aim-d.x)*sign-3.23*lateral-.39*(d.yawRate*v-bend);
    const lock=side*(.104+6.7/Math.max(100,v*v))-.43*d.steer;
    return {gas:+(!halt&&v<speed-.15),brake:+(halt?v>.39:v>speed+.45),
      steer:steering??(v<1.2||Math.abs(lock)<.16?0:Math.sign(lock)),hand:halt&&v<2,boost:false};
  }

  function drive(){
    const {link,s,half}=j,{x,speed:v,yaw}=d;
    const id=link.id;
    const outbound=['outbound','leave','climb','spur'].includes(stage);
    let aim=2.4-half,speed=31;
    if(route.at(-1)!==id)route.push(id);
    if(id===0&&s<198){
      aim=s<149?-10.55:-10.55+8.15*smooth((s-144+v*.48)/45);
      speed=16;
    }
    if(!j.mountain&&link.next[1]&&link.length-s<350&&j.steps?.[1]?.link===link.next[1])aim=half-2.4;
    if(!j.mountain&&link.prev.length>1&&x>0&&(s<40||d.vehicles.some(c=>c.x<.3&&Math.abs(c.s-d.s)<22)))aim=half-2.4;
    if(id===15)aim=half-2.4;

    if(id===spur.from&&outbound){
      const gap=1650-s;
      if(stage==='outbound'&&gap<154){
        aim=-2.4-6.8*smooth((115-gap+v*.5)/81);
        speed=Math.min(speed,Math.sqrt(15**2+10*Math.max(0,gap-135)),Math.sqrt(8*Math.max(0,gap-1.5)));
        if(gap<3.9){
          if(v<.1&&++wait>80){assert.ok(j.stamps[10],location());change('leave');}
          return pedals(aim,speed,1,null,true);
        }
      }
      if(stage==='leave'){
        aim=-9.2;
        speed=Math.min(7,Math.sqrt(3.6**2+4*Math.max(0,1696-s)));
        if(s>1698.2)change('spur');
      }
      if(stage==='spur'){
        if(yaw<1.42&&x>-16)return pedals(0,3.7,1,-1);
        const turn=(1703.6-s)*1.34-v*Math.sin(Math.PI/2-yaw)*2.3-d.yawRate*v*.36;
        return pedals(0,5.4,1,Math.abs(turn)<.16?0:Math.sign(turn));
      }
    }
    if(j.mountain&&outbound){
      if(stage==='spur')change('climb');
      aim=-2.4;
      const gap=spur.stop-s;
      speed=Math.min(28,Math.sqrt(6.8**2+8*Math.max(0,gap-37)),Math.sqrt(6.6*Math.max(0,gap-1.58)));
      if(gap<32)aim=-2.4-6.8*smooth((29-gap+v*.63)/21);
      if(gap<3.5){
        if(v<.1&&++wait>80){
          assert.equal(j.arrival?.id,teaHouse.id,location());
          j.visit.pending=undefined;j.select(j.places[0]);change('summit');
        }
        return pedals(aim,speed,1,null,true);
      }
    }
    if(j.mountain&&!outbound){
      if(stage==='summit'){
        if(wrap(yaw)>-3&&wrap(yaw)<1)return pedals(0,3.5,1,1);
        change('coast');
      }
      aim=2.4;
      speed=Math.min(28,Math.sqrt(6**2+8*Math.max(0,s-30)));
    }
    if(id===spur.from&&!outbound){
      if(stage==='coast'){
        if(x<-16){
          const turn=(s-1708.4)*1.38-v*Math.sin(-Math.PI/2-yaw)*2.6-d.yawRate*v*.36;
          return pedals(0,4.8,1,Math.abs(turn)<.16?0:Math.sign(turn));
        }
        if(wrap(yaw)<-.12)return pedals(0,3.7,1,-1);
        change('merge');
      }
      if(stage==='merge'){
        const turn=j.steps[0].to;
        if(s<1800)speed=15;
        aim=-11.25+13.65*smooth((s-1711+v*.63)/63);
        speed=Math.min(speed,Math.sqrt(3.8**2+7*Math.max(0,turn-s-9)));
        if(s>turn-8){
          // Wait for traffic on the other carriageway to pass. A real
          // crossing must yield to those cars before the player changes link.
          const peer=j.oppositeLane(x);
          assert.ok(peer,location());
          if(j.flow.nearby.some(c=>c.link===peer.link&&c.x>-.9&&
            c.s>peer.s-5.7*Math.max(1,c.speed)-12&&c.s<peer.s+14))return pedals(2.4,0,1,null,true);
          if(s>turn-4)change('median');
        }
      }
      if(stage==='median')return pedals(0,3.6,1,1);
    }
    if(id===71&&stage==='median'){
      if(wrap(yaw)>.13)return pedals(0,3.5,1,1);
      change('home');
    }
    if(id===54){
      const gap=120-s;
      aim=-2.4-8.15*smooth((99-gap+v*.62)/60);
      speed=Math.min(16,Math.sqrt(8*Math.max(0,gap-1.3)));
      if(gap<3.4){
        if(v<.1&&++wait>80)change('parked');
        return pedals(aim,speed,1,null,true);
      }
    }
    const sign=j.mountain&&!outbound?-1:1;
    for(let at=2;at<152;at+=8){
      const k=Math.abs(d.road.frame(d.s+sign*at).curve);
      speed=Math.min(speed,Math.sqrt(5.3/Math.max(.00001,k)+10*Math.max(0,at-v*.62)));
    }
    for(const c of d.vehicles){
      const z=c.s-d.s-c.long-2.3;
      if(z<0||z>84||Math.min(Math.abs(c.x-x),Math.abs(c.x-aim))>c.wide+1.32)continue;
      speed=Math.min(speed,Math.max(0,c.speed+(z-16)*.42));
    }
    return pedals(aim,speed,sign);
  }

  let input=idle();
  for(let step=0;step<180000&&stage!=='parked';step++){
    if(step%4===0)input=drive();
    d.step(input);
    if(d.impacts||d.scrape||!Number.isFinite(d.speed+d.yaw+d.x+j.s))assert.fail(location());
  }
  assert.equal(stage,'parked',location());
  assert.equal(j.arrival?.kind,'garage');
  assert.ok(j.visit.inside&&d.speed<.1);
  assert.equal(d.damage,0);
  assert.deepEqual(route,[0,2,13,15,17,108,17,71,69,67,56,54]);
});
