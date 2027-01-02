import type { Drive } from '../drive.ts';
import type { Fork, Navigation } from '../freeway/navigation.ts';
import { airLimit, radioLane } from '../relay.ts';
import { clamp } from '../route.ts';
import { casework, createCase, diode, panel, screw, windowGlass } from './hardware.ts';
import { black, hot, label, line, messageTone, mint, mute, paper, range, shape, sodium, speedUnit, stamp, velocity, type Ink } from './ink.ts';
import { numeral } from './type.ts';

// A slim repeater above the mirror. The lower aperture is independent so a
// new pass or radio message never repaints the main unit at a junction.
function repeater(c:Ink,w:number,h:number){
  const small=h<44;
  casework(c,w,h,small?7:[10,10,13,13]);
  windowGlass(c,9,4.8,w-18,h-9.6,5);
  c.fillStyle='#00081448';
  for(let j=6;j<h-6;j+=2.5)c.fillRect(12,j,w-24,.8);
  for(const x of [4.6,w-4.6]){
    screw(c,x,h/2,x*.03);
    if(!small){
      line(c,x,11,x,h/2-6,1,'#59646a');
      line(c,x,h/2+6,x,h-11,1.2,'#080f14');
    }
  }
}

export function createSignal(){
  const head=createCase(repeater),tail=createCase(repeater);
  return (c:Ink,w:number,h:number,y=0)=>{
    c.save();c.translate(-w/2,y-h/2);
    (h<44?tail:head)(c,w,h,2);c.restore();
  };
}

type Signal=ReturnType<typeof createSignal>;

function flash(c:Ink,word:string,colour:string,signal:Signal){
  const w=Math.min(272,Math.max(158,56+word.length*10.2));
  signal(c,w,34,-3);
  stamp(c,-w/2+16,2,colour,.96);
  label(c,word,11,3.5,17.5,colour,'center',w-59,.12);
}

function junction(c:Ink,d:Drive,nav:Navigation,fork:Fork,units:number,signal:Signal){
  const dist=Math.max(0,Math.ceil(fork.distance/5)*5);
  const close=dist<=130;
  // Two independently switched lenses. The index underneath is wired to
  // the car's actual lane and remains visible when the route disagrees.
  signal(c,344,58);
  for(let i=0;i<2;i++){
    const road=nav.links[fork.link.next[i]],active=i===fork.recommended;
    const colour=active?black:paper,side=i===0?-1:1;
    c.save();c.translate(side*101,0);
    if(active){
      panel(c,-61,-23,122,45,4,mint);
      c.fillStyle='#106f6129';
      for(let j=-20;j<22;j+=2.5)c.fillRect(-60,j,120,.85);
    }else{
      line(c,-side*62,-19,-side*62,18,1.15,'#5581849c');
    }
    c.save();c.translate(side*39,-7);c.scale(side,.79);
    shape(c,colour,-10,16,-10,1,2,-11,-7,-11,-7,-17,12,-17,12,2,6,2,6,-7,-3,3,-3,16);
    c.restore();
    label(c,road.code,-side*11,1,25.5,colour,'center',66,.13);
    label(c,road.name.toUpperCase(),0,17,13,colour,'center',112,.05);
    const here=nav.link.id===fork.link.id&&(d.x>0?1:0)===i;
    line(c,-54,26,54,26,3.6,here?sodium:'#303b40');
    if(here)shape(c,sodium,-5.5,32,0,25,5.5,32);
    c.restore();
  }
  label(c,range(dist,units),0,-3,17,close?sodium:paper,'center',65,.07);
  const lane=fork.recommended;
  label(c,lane<0?'FORK':lane===0?'LEFT':'RIGHT',0,16,13.5,lane<0?mute:mint,'center',54,.08);
}

function bend(c:Ink,d:Drive,units:number,signal:Signal){
  const r=d.rally!,turn=r.next;
  if(!turn){flash(c,'FINISH   /   '+range(d.remaining,units),mint,signal);return;}
  const warm=r.warning(d.s,d.speed)>.22,urgent=warm&&d.brake<.3;
  const tone=warm?hot:turn.start<d.s+54?sodium:paper;
  const m=Math.ceil(Math.max(0,turn.start-d.s)/5)*5;
  const timing=m>0?range(m,units):d.s>turn.apex+6?'EXIT':'INSIDE';
  const word=urgent?'BRAKE':warm?'BRAKING':turn.label.toUpperCase();
  signal(c,272,60);
  if(warm)panel(c,-125,-24,250,48,4,'#501710db');
  line(c,-66,-18,-66,18,.9,warm?'#e48c7f':'#477080');
  line(c,60,-18,60,18,.9,warm?'#e48c7f':'#477080');
  label(c,word,-58,-2,22,warm?'#ffb290':tone,'left',111,.16);
  label(c,(turn.side<0?'LEFT':'RIGHT')+'   '+timing,-60,18,14.7,paper,'left',114,.1);
  label(c,String(velocity(turn.pace,units)),115,3,27,paper,'right',49,.13);
  label(c,speedUnit(units),115,20,12.5,mute,'right');
  const next=r.following(d.s,d.speed);
  if(next){
    const warn=r.warning(d.s,d.speed,next)>.22;
    const gap=range(Math.ceil((next.start-d.s)/5)*5,units);
    signal(c,238,28,47);
    if(warn)panel(c,-109,38,218,18,3,'#6b2119');
    label(c,(warn?'BRAKE':'THEN')+'   /   '+(next.side<0?'LEFT':'RIGHT')+'   '+gap,0,52,14.5,warn?'#ffc9a6':paper,'center',207,.08);
  }
  c.save();c.translate(-93,1);c.scale(turn.side,1);
  c.strokeStyle=tone;c.lineWidth=6;c.lineJoin='round';c.lineCap='round';
  c.beginPath();c.moveTo(-14,18);
  if(turn.label==='Hairpin'){
    c.lineTo(-14,-4);c.bezierCurveTo(-14,-24,13,-24,13,-6);c.lineTo(13,9);
    c.moveTo(6,2);c.lineTo(13,10);c.lineTo(20,2);
  }else{
    c.lineTo(-14,3);c.bezierCurveTo(-14,-11,-7,-13,9,-13);
    c.moveTo(4,-21);c.lineTo(14,-13);c.lineTo(4,-5);
  }
  c.stroke();c.restore();
}

function pair(c:Ink,d:Drive,units:number,signal:Signal){
  const r=d.pair!;
  const fresh=d.time-r.stamp<.58,reply=d.time-r.wave<.52;
  const status=r.ready?r.sets===r.need?'GOAL MET':'BONUS PAIR':'PAIR COMPLETE';
  const cue=reply?'WAVE RECEIVED':fresh?r.follow?status:'TOW LOCKED':r.instruction(d,!!units);
  signal(c,264,62);
  label(c,cue,0,-5,18,r.inside||r.ready||reply||fresh?mint:sodium,'center',227,.15);
  for(let k=0;k<2;k++){
    const x=-112+k*116,done=r.follow?0:1;
    line(c,x,3,x+108,3,4,'#535e70');
    const value=k<done?1:k===done?r.progress:0;
    if(value>0)line(c,x,3,x+108*value,3,4,mint);
    label(c,k===0?'FOLLOW':'LEAD',x+53,21,13,k===done?paper:mute,'center',95,.12);
  }
}

function air(c:Ink,d:Drive,units:number,signal:Signal){
  const r=d.relay!,next=r.next,speed=r.show.floor;
  if(d.time-r.stamp<.74){
    const hit=r.log[r.last],off=hit==='miss'||hit==='slow';
    flash(c,off?hit==='miss'?'MISSED':'TOO SLOW':hit==='centre'?'CENTRE   +25%':'ON AIR   +10%',off?sodium:mint,signal);
  }else if(next){
    const left=Math.max(0,next.at-d.distance);
    const tone=d.speed<speed?sodium:mint;
    signal(c,249,55);
    line(c,-8,-17,-8,17,1.1,'#3f5d63');
    for(let k=-1;k<=1;k++){
      const x=-61+k*32,active=k===next.lane;
      if(active)shape(c,tone,x-14,-12,x,-3,x+14,-12,x+14,-4,x,6,x-14,-4);
      else line(c,x-8,-2,x+8,-2,3.2,'#8b9da6');
      if(left<205&&active)line(c,x-10,13,x+10,13,3,tone);
    }
    label(c,radioLane(next.lane).toUpperCase()+'   '+range(left,units),1,speed?-4:7,17,tone,'left',103,.13);
    if(speed)label(c,airLimit(speed,units)+' +',1,16,14,paper,'left',98,.11);
  }else flash(c,r.ready?'BRING IT HOME':'FINISH TO BANK PASSES',r.ready?mint:sodium,signal);
}

export function guidance(c:Ink,d:Drive,units:number,nav:Navigation|undefined,fork:Fork|null,tuck:boolean,motion:number,signal:Signal){
  if(d.waiting||!d.racing||d.time<.58)return;
  if(d.rally)return bend(c,d,units,signal);
  if(d.pair)return pair(c,d,units,signal);
  if(d.relay)return air(c,d,units,signal);
  if(nav&&fork){
    junction(c,d,nav,fork,units,signal);
    if(tuck||(d.tagTime<=0&&!d.hot))return;
    c.translate(0,55);
  }
  if(d.tagTime>0){
    // Fade the message with simulation time, including replay seeks.
    const tail=clamp(1-d.tagTime/.16);
    c.globalAlpha=1-motion*tail*tail;
    flash(c,d.tag,messageTone(d),signal);
  }else if(d.hot)flash(c,'LIFT TO COOL',hot,signal);
  else if(d.inDraft>.19)flash(c,'SLIPSTREAM',mint,signal);
}

export function start(c:Ink,d:Drive,device:string,motion:number,signal:Signal){
  if(d.waiting){
    const title=d.rally?.stage.name??(d.pair?'PAIR RUN':d.relay?.show.title??'TIME TRIAL');
    const key=device==='touch'?'GAS':device==='pad'?'RT':'W / UP';
    signal(c,276,69);
    label(c,title.toUpperCase(),0,-1,27,paper,'center',242,.16);
    label(c,'HOLD '+key+' TO START',0,21,16,mint,'center',225,.1);
  }else if(d.countdown>0){
    const n=Math.ceil(d.countdown),pulse=Math.max(0,1-(n-d.countdown)*5);
    const launch=d.revs>3000&&d.revs<5650;
    signal(c,276,69);
    numeral(c,n,-94,23,45+4*pulse*motion,paper,.17);
    line(c,-64,-23,-64,23,1.2,'#44636b');
    for(let i=0;i<3;i++){
      const x=-26+i*42;
      c.save();c.translate(x,-13);c.scale(2.1,2.1);
      if(i<n)diode(c,0,0,hot);
      else{panel(c,-3,-3,6,6,3,'#411e20');line(c,-1.4,-1.4,1,-1.4,.65,'#754c46');}
      c.restore();
    }
    label(c,launch?'LAUNCH READY':'HOLD ACCELERATOR',30,19,17,launch?mint:sodium,'center',168,.09);
  }else if(!d.relay&&!d.freeway&&d.time<.58){
    const amount=clamp(d.time/.58);
    c.globalAlpha=clamp((1-amount)*4);
    signal(c,174,67);
    for(const x of [-63,63]){
      c.save();c.translate(x,0);c.scale(2.4,2.4);diode(c,0,0,mint);c.restore();
    }
    label(c,'GO',0,17,51+5*amount*motion,mint,'center',91,.19);
  }
}

export function transmission(c:Ink,d:Drive,units:number,width:number,signal:Signal){
  if(d.pair&&width>210){
    const lead=range(6,units).split(' ')[0]+'–'+range(d.pair.max,units);
    signal(c,Math.min(305,width),30);
    label(c,'FOLLOW '+d.challenge.name.toUpperCase()+'   /   '+lead,0,5,15,mint,'center',Math.min(279,width-28),.08);
  }else if(!d.pair&&width>310){
    signal(c,width,31);
    label(c,d.challenge.name.toUpperCase()+'   /   “'+d.challenge.line+'”',0,5,14.5,paper,'center',width-26,.04);
  }
}
