import { nightTime } from '../night-time.ts';
import { sec, type Drive } from '../drive.ts';
import type { Lap } from '../tape.ts';
import { clamp } from '../route.ts';
import { casework, createCase, diode, keycap, panel, screw, windowGlass } from './hardware.ts';
import { hot, label, line, messageTone, mint, mute, paper, range, shape, sodium, stamp, stops, trip, type Ink } from './ink.ts';
import { makeClock, numeral } from './type.ts';

function split(delta:number){
  return (delta<0?'−':'+')+Math.abs(delta).toFixed(2)+' S';
}

function finishLine(c:Ink,d:Drive,sprint:NonNullable<Drive['freeway']>['sprint'],w:number,y:number){
  const end=w-17;
  line(c,0,y,end,y,4,'#63727fa3');
  const x=clamp(sprint?1-(sprint.at-d.s)/1000:d.distance/d.goal)*end;
  if(x>0)line(c,0,y,x,y,4,sprint?.dirty?hot:mint);
  c.save();c.translate(0,y-2);
  c.fillStyle='#040e167c';
  for(let i=4;i<end;i+=5)c.fillRect(i,0,1,4);
  c.restore();
  if(d.mode==='duel'){
    const v=clamp((d.rivalS-d.start)/d.goal)*end;
    shape(c,hot,v-4,y-8,v+5,y-8,v,y+1);
  }
  line(c,x-1.8,y+4,x+1.8,y-4,3,paper);
  c.save();c.translate(end+5,y-4);c.transform(1,0,-.24,1,0,0);
  c.fillStyle=paper;
  for(let i=0;i<3;i++)for(let j=i%2;j<4;j+=2)c.fillRect(j*3,i*3,3,3);
  c.restore();
}

function earnings(c:Ink,d:Drive,w:number,y:number,compact:boolean){
  const yen='¥ '+d.earned.toLocaleString('en-US');
  label(c,yen,0,y,compact?15:19,sodium,'left',w*.49,.14);
  label(c,d.passes+(d.passes===1?' PASS':' PASSES'),w,y,compact?13:15,paper,'right',w*.48,.16);
  if(d.streakTime>0)line(c,w*.54,y+3,w*(.54+.46*clamp(d.streakTime/5)),y+3,1.8,mint);
}

function standing(d:Drive,units:number){
  if(d.rivalFinish)return 'FIN '+sec(d.rivalFinish);
  const gap=d.rivalS-d.s;
  if(Math.abs(gap)<.5)return 'LEVEL';
  const distance=range(Math.abs(gap),units);
  if(d.pair)return distance+(gap>0?' AHEAD':' BEHIND');
  return (gap>0?'LEADS BY ':'TRAILS BY ')+distance;
}

function details(c:Ink,d:Drive,best:Lap|undefined,w:number,y:number,units:number,tiny:boolean,tuck:boolean){
  const row=(a:string,b:string,tone:string)=>{
    label(c,a,0,y,tiny?14.5:16,paper,'left',w*.48,.13);
    label(c,b,w,y,tiny?14.5:16,tone,'right',w*.5,.13);
  };
  if(d.rally){
    const r=d.rally,tier=r.line>=7,latest=r.log.at(-1);
    row('APEXES',r.line+' / '+(tier?r.corners.length:7),tier?mint:sodium);
    y+=19;
    if(latest&&d.time-r.stamp<1.55){
      const gain=Math.round(r.tempo*100);
      const clean=latest==='perfect'||latest==='apex';
      const text=clean?latest.toUpperCase()+(gain?'   +'+gain+'%':'   FULL'):
        latest==='wide'?'WIDE':latest==='scuffed'?'GUARDRAIL':'TOO SLOW';
      label(c,text,0,y,16,clean?mint:sodium,'left',w,.15);
    }else if(best&&d.time>.7){
      const delta=d.time-best.timeAt(d.s);
      label(c,split(delta),0,y,17,delta<0?mint:sodium,'left',w,.15);
    }else label(c,'BEAT   '+sec(r.stage.par).slice(0,-3),0,y,14,sodium,'left',w,.15);
  }else if(d.mode==='duel'){
    const gap=d.rivalS-d.s;
    label(c,d.challenge.name.toUpperCase(),0,y,16,paper,'left',w*.35,.13);
    label(c,standing(d,units),w,y,15.5,gap>0?sodium:mint,'right',w*.62,.14);
    if(d.pair){
      y+=19;
      row('PAIRS',d.pair.sets+' / '+d.pair.need,d.pair.ready?mint:sodium);
    }else earnings(c,d,w,y+20,tiny);
  }else if(d.relay){
    const r=d.relay;
    row('ON AIR',r.hits+' / '+r.show.required,r.ready?mint:paper);
    if(r.show.chain){
      y+=20;
      const done=r.longest>=r.show.chain;
      row('LINK',done?'LINKED':r.chain+' / '+r.show.chain,done?mint:sodium);
    }
  }else if(d.mode==='time'){
    if(best){
      row('BEST',sec(best.duration),paper);
      if(d.time>.7){
        const delta=d.time-best.timeAt(d.distance);
        label(c,split(delta),0,y+20,tiny?18:20,delta<=0?mint:sodium,'left',w,.15);
      }
    }else label(c,'SET A GHOST',0,y,15,mint,'left',w,.15);
  }else if(tuck&&(d.tagTime>0||d.hot)){
    // A simultaneous junction and camera notice leave the income row free.
    const message=d.tagTime>0?d.tag:'LIFT TO COOL';
    const text=message.length>25&&message.includes(' / ')?message.split('/').at(-1)!.trim():message;
    label(c,text,0,y,15,messageTone(d),'left',w,.14);
  }else earnings(c,d,w,y,tiny);
}

const small=187;

function timerCase(c:Ink,w:number,h:number,roam=false){
  const tiny=w<small,left=tiny?4:7,right=tiny?w-4:w-36;
  if(tiny){
    // On the short body the two switches sit on the shoulder.
    panel(c,12,-3,18,6,2,stops(c.createLinearGradient(0,-3,0,1),'#ffc193','#831a0f'));
    panel(c,34,-3,17,6,2,stops(c.createLinearGradient(0,-3,0,1),'#a6acaf','#17202b'));
  }
  casework(c,w,h,tiny?6:[10,13,7,10]);
  windowGlass(c,left,left,right-left,h-left*2,tiny?2:4);
  // Phosphor dots and a faint pool of light beneath the clock.
  c.save();c.beginPath();c.roundRect(left,left,right-left,h-left*2,tiny?2:4);c.clip();
  const glow=c.createRadialGradient(right*.45,41,2,right*.45,41,right*.65);
  glow.addColorStop(0,'#4bffff23');glow.addColorStop(1,'#50edce00');
  c.fillStyle=glow;c.fillRect(0,0,right,h);
  c.fillStyle='#020a1544';
  for(let j=left;j<h;j+=2)c.fillRect(left,j,right-left,.7);
  c.restore();
  if(tiny)return;
  const x=w-18;
  line(c,x-14,9,x-14,h-10,.9,'#070a0d');
  line(c,x-13,9,x-13,h-10,.8,'#43484c');
  stamp(c,x-6,15,'#cad5db',.74);
  label(c,'LT-02',x,25,8.3,'#afbbc7','center',23,.12,true);
  keycap(c,x-11,31,22,16,roam?'H':'LAP',true);
  keycap(c,x-11,54,22,14,roam?'MIN':'MEM');
  for(let y=74;y<h-14;y+=3){
    line(c,x-9,y+.8,x+9,y+.8,.9,'#50545a');
    line(c,x-9,y,x+9,y,1.4,'#070a0d');
  }
  screw(c,x+7,h-8,.47);
}

function rank(c:Ink,d:Drive){
  const place=d.s>=d.rivalS?1:2;
  numeral(c,place,12,56,30,place===1?sodium:paper,.17);
  line(c,21,55,29,39,1.6,mute);
  label(c,'2',32,55,14,mute,'center',11,.12);
}

/** The LT-02 holds its clock and finish tape still for the whole run.
 * A second line of the display is fitted for events that need a split. */
export function createTiming(){
  const clock=makeClock(),housing=createCase(timerCase);
  const travel=createCase((c,w,h)=>timerCase(c,w,h,true));
  return (c:Ink,d:Drive,best:Lap|undefined,units:number,w:number,freeway:Drive['freeway'],tuck:boolean,pixels:number)=>{
    const sprint=freeway?.sprint;
    const roam=!!freeway&&!sprint;
    const duel=d.mode==='duel'&&!d.pair;
    const limited=isFinite(d.goal),tiny=w<small;
    const title=sprint?sprint.dirty?'SPRINT / HIT':'SPRINT':d.rally?'NAMI PASS':d.relay?'RELAY':d.pair?'PAIR RUN':duel?'WAGER':
      d.mode==='time'?'TIME TRIAL':freeway?'FREE ROAM':'FREE DRIVE';
    const value=sprint?d.time-sprint.start:d.relay?d.relay.show.seconds-d.time:d.time;
    const warn=!!d.relay&&value<=7;
    const distance=sprint?range(sprint.at-d.s,units)+' LEFT':trip(limited?d.remaining:d.distance,units)+(limited?' LEFT':'');
    const ink=sprint?.dirty||warn?hot:sodium;
    const splitRow=!!(d.rally||d.relay?.show.chain||d.mode==='duel'||d.mode==='time'&&best);
    const h=(tiny?94:98)+(splitRow?20:0)+(tiny&&duel?16:0);
    c.transform(.984,.014,-.04,1,3,-2);
    (roam?travel:housing)(c,w,h,pixels);
    if(!tiny)diode(c,w-24,h-9,ink===hot?hot:d.racing?mint:sodium);
    const left=tiny?8:12,span=w-(tiny?16:54);
    c.translate(left,0);
    if(tiny){
      stamp(c,.5,18,ink,.64);
      label(c,title,16,18,13.7,ink,'left',span-16,.12);
      clock(c,roam?nightTime(d.clock):sec(value).padStart(8,'0'),0,41,19.5,span,warn);
      if(roam&&span>109)label(c,'24H',span,40,12,mint,'right',span-80,.1);
      label(c,distance,0,57,13.6,paper,'left',span,.08);
      if(limited||sprint)finishLine(c,d,sprint,span,65);
      else line(c,0,63,span,63,.8,'#8dbfc677');
      if(duel){
        const place=d.s>=d.rivalS?'1ST':'2ND';
        label(c,place,0,84,16,sodium,'left',span*.33,.13);
        label(c,d.challenge.name.toUpperCase(),span,84,14,paper,'right',span*.62,.1);
        const gap=d.rivalS-d.s;
        label(c,standing(d,units),0,101,14,gap>0?sodium:mint,'left',span,.1);
        earnings(c,d,span,119,true);
      }else details(c,d,best,span,83,units,true,tuck);
    }else{
      const shift=duel?42:0;
      const mark=span>157&&!sprint?.dirty?20:0;
      if(mark)stamp(c,0,22.5,ink,.78);
      label(c,title,mark,22.5,14.3,ink,'left',span*.49-mark,.12);
      label(c,distance,span,22.5,14.1,paper,'right',span*.46,.08);
      if(duel)rank(c,d);
      if(roam){
        clock(c,nightTime(d.clock),0,56,29,span-39);
        // A cut moon beside the 24-hour legend distinguishes the night
        // display from the split timer, even when a sprint just ended.
        const x=span-37;
        c.fillStyle=mint;c.beginPath();c.moveTo(x+6,35);
        c.bezierCurveTo(x-5,41,x+3,57,x+15,49);
        c.bezierCurveTo(x+7,50,x+2,42,x+6,35);c.fill();
        label(c,'24H',span,48,12.4,mint,'right',21,.09);
      }else clock(c,sec(value).padStart(8,'0'),shift,56,29,span-shift,warn);
      if(limited||sprint)finishLine(c,d,sprint,span,65);
      else{
        line(c,0,64,span*.7,64,.95,'#8bbfc4ae');
        for(let i=span*.71;i<span-2;i+=4)line(c,i,66,i+1,62,1.75,'#9fcbc9a1');
      }
      details(c,d,best,span,84,units,false,tuck);
    }
  };
}
