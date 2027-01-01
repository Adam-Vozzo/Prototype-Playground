// Compare deliberately different ways to run the bellship's three workshops.
import { Voyage, supplies, courses } from '../src/prototypes/chimefall/voyage.ts';
import { STEP } from '../src/prototypes/chimefall/world.ts';
import assert from 'node:assert/strict';

function play(i,name) {
  const v=new Voyage(i);
  let moves=0,chimes=0;
  for(let n=0;n<60*400 && !v.done;n++){
    if(name!=='idle'&&n%15===0){
      let job=1;
      if(name==='crew')job=v.slowest;
      if(name==='static')job=i===1?0:1;
      if(name==='captain'){
        job=v.slowest;
        if(v.index===1 && v.untilBolt<1.25)job=v.nextBolt;
        if(v.index===2 && v.fitting) {
          if(!(v.flowers&1)&&!v.full(0))job=0;
          else if(!(v.flowers&4)&&!v.full(2))job=2;
        }
      }
      if(name!=='crew'&&v.ring())chimes++;
      if(v.send(job))moves++;
    }
    v.step(STEP);
    assert(v.stock.every(n=>n>=0&&n<=supplies));
    assert(v.hands.every(n=>n>=0&&n<=2));
    assert(v.parcels.length<=supplies*2);
  }
  assert(v.done);
  return {route:courses[i].name,style:name,seconds:+v.time.toFixed(2),moves,chimes,gifts:v.gifts};
}
console.table(courses.flatMap((_,i)=>['idle','crew','static','captain'].map(s=>play(i,s))));
