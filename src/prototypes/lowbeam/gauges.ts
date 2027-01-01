import { Vector3 } from 'three';
import { clamp } from './route.ts';
import {airLimit,radioLane} from './relay.ts';
import { sec, type Drive } from './drive.ts';
import type { Options } from './world.ts';

const white='#fffef3',amber='#ffae52',red='#ff5436',mint='#a2fad3';
import type { Lap } from './tape.ts';

export function createGauges(canvas:HTMLCanvasElement){
 const c=canvas.getContext('2d')!;
 const label=(value:string,x:number,y:number,size:number,color=white,align:CanvasTextAlign='left',bold=700)=>{
   c.fillStyle=color;c.font=bold+' '+size+'px Lowbeam, Arial, sans-serif';c.textAlign=align;c.fillText(value,x,y);
 };
 const arc=(r:number,a:number,b:number,w:number,color:string)=>{
   c.beginPath();c.arc(0,0,r,a,b);c.lineWidth=w;c.strokeStyle=color;c.stroke();
 };
 const line=(x1:number,y1:number,x2:number,y2:number,w:number,color:string)=>{
   c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.lineWidth=w;c.strokeStyle=color;c.stroke();
 };
 const dial=(d:Drive,opt:Options)=>{
   const start=Math.PI*.782,sweep=Math.PI*1.44;
   const fade=c.createRadialGradient(0,0,40,0,0,111);
   fade.addColorStop(0,'rgba(4,7,8,.76)');fade.addColorStop(.76,'rgba(6,8,9,.74)');fade.addColorStop(.88,'rgba(6,8,9,.42)');fade.addColorStop(1,'rgba(0,0,0,0)');
   c.fillStyle=fade;c.fillRect(-112,-112,224,224);
   arc(86,start,start+sweep,1.2,'#9e998789');
   arc(82,start,start+sweep*7/9,2.4,'#ffd390aa');
   arc(82,start+sweep*7/9,start+sweep,4,'#fa4933');
   for(let i=0;i<=45;i++){
     const angle=start+sweep*i/45;
     const x=Math.cos(angle),y=Math.sin(angle);
     const color=i<35?'#ffdbab':'#ff6047';
     const r=i%5===0?65:74;
     line(x*81,y*81,x*r,y*r,i%5===0?2:1,color);
     if(i%5===0)label(String(i/5),x*57,y*57+4.5,12,color,'center');
   }
   label('× 1000',0,-30,9,'#e7c994','center');
   const angle=start+sweep*clamp(d.revs/9000),sn=Math.sin(angle),cs=Math.cos(angle);
   c.shadowColor='#ff451d';c.shadowBlur=6;
   line(-cs*12,-sn*12,cs*77,sn*77,2.6,'#ff5731');
   c.shadowBlur=0;arc(5,0,Math.PI*2,9,'#191c1d');
   c.shadowColor='#000';c.shadowBlur=5;
   label(String(Math.round(d.speed*(opt.units?2.23694:3.6))).padStart(2,'0'),-2,41,39,white,'center',800);
   label(opt.units?'MPH':'KM/H',-2,55,10,'#c3cac6','center');
   c.fillStyle='#100f10';c.fillRect(-106,14,30,39);
   label(''+d.gear,-91,44,26,amber,'center',800);
   for(let i=0;i<20;i++){
     const a=1.125+i*.046;
     arc(88,a,a+.037,6,i>=20*(1-d.charge)?mint:'#6d89817e');
   }
   label(d.hot?'HOT':'BOOST',0,78,10,d.hot?red:mint,'center');
   arc(97,start,start+sweep,1,'#7683827a');
   arc(97,start,start+sweep*d.heat,3,d.heat>.77?red:amber);
   c.shadowBlur=0;
 };
 const p=new Vector3(),q=new Vector3();
 function ribbon(d:Drive){
   const route=d.road;
   route.at(d.s,d.x,0,p);
   const {r,f}=route.frame(d.s);
   c.save();c.lineCap='round';
   c.beginPath();c.rect(-108,-125,226,159);c.clip();
   c.beginPath();
   for(let z=-70;z<=330;z+=8){
     route.at(d.s+z,0,0,q).sub(p);
     c.lineTo(q.dot(r)*.36,-q.dot(f)*.36);
   }
   c.shadowBlur=8;c.shadowColor='black';c.strokeStyle='#070910ed';c.lineWidth=8;c.stroke();
   c.shadowBlur=0;c.strokeStyle='#d3d3c6bd';c.lineWidth=3.5;c.stroke();
   if(d.rally){
     for(const bend of d.rally.corners){
       if(bend.apex<d.s-30||bend.apex>d.s+302)continue;
       route.at(bend.apex,bend.side*3.5,0,q).sub(p);
       c.beginPath();c.arc(q.dot(r)*.36,-q.dot(f)*.36,3.8,0,Math.PI*2);
       c.fillStyle=amber;c.fill();
     }
   }
   if(d.mode==='duel'&&Math.abs(d.rivalS-d.s)<340){
     route.at(d.rivalS,d.rivalX,0,q).sub(p);
     const x=q.dot(r)*.36,y=-q.dot(f)*.36;
     c.beginPath();c.arc(x,y,4.8,0,2*Math.PI);c.fillStyle=red;c.fill();
   }
   c.beginPath();c.moveTo(0,-10);c.lineTo(7,7);c.lineTo(0,4);c.lineTo(-7,7);c.closePath();
   c.fillStyle=mint;c.fill();c.strokeStyle='#144334';c.lineWidth=1;c.stroke();
   c.restore();
 }
 function draw(d:Drive,opt:Options,touch:boolean,best?:Lap,rear=false){
   const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(2,devicePixelRatio);
   const W=Math.round(w*ratio),H=Math.round(h*ratio);
   if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
   c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);
   const small=w<660||h<450;
   const unit=clamp(Math.min(w/1080,h/697),.65,1.32);
   c.save();c.scale(unit,unit);
   const right=w/unit,low=h/unit;
   const y0=touch?(Math.min(113,Math.max(70,h*.16))+15)/unit:6;
   if(opt.cam!==2||rear){
     c.save();c.translate(right-137,low-128-y0);dial(d,opt);c.restore();
   }
   if(w>540||!touch){
     c.save();c.translate(120,low-75-y0);ribbon(d);c.restore();
   }
   c.shadowBlur=6;c.shadowColor='#04080a';c.shadowOffsetY=2;
   const left=small?23:37;
   label(d.road.district(d.s).toUpperCase(),left,40,14,mint);
   const relay=d.relay,remain=relay?relay.show.seconds-d.time:0;
   label(relay?sec(remain):sec(d.time),left,78,34,relay&&remain<=7?red:white,'left',800);
   label(isFinite(d.goal)?(d.remaining/1000).toFixed(2)+' KM LEFT':(d.distance/1000).toFixed(2)+' KM',left,99,14,'#dedecf');
   if(d.rally){
     const r=d.rally;
     const passed=d.time-r.stamp<1.55;
     const last=r.log.at(-1);
     const scored=last==='perfect'||last==='apex';
     const gain=Math.round(r.tempo*100);
     const note=scored?(last==='perfect'?'PERFECT':'APEX')+'   '+(gain?'+'+gain+'%':'FULL'):last==='wide'?'WIDE':last==='scuffed'?'GUARDRAIL':'TOO SLOW';
     const lead=r.line>=7;
     label(r.line+(lead?' / 20':' / 7')+'  APEXES',left,124,16,lead?mint:white);
     if(passed)label(note,left,146,15,scored?mint:amber);
     else if(best&&d.time>.7){
       const delta=d.time-best.timeAt(d.s);
       label((delta<0?'−':'+')+Math.abs(delta).toFixed(2)+' s',left,146,16,delta<0?mint:amber);
     }else label('BEAT  '+sec(r.stage.par).slice(0,-3),left,146,14,amber);
     if(d.time>.56&&d.racing){
       const turn=r.next,then=r.following(d.s,d.speed);
       const compact=right<730;
       const x=compact?right-123:right*.5,y=compact?130:103;
       const warm=r.warning(d.s,d.speed)>.22;
       const urgent=warm&&d.brake<.3;
       const u=warm?red:turn&&turn.start<d.s+54?amber:white;
       c.save();
       c.translate(x,y);
       c.fillStyle=warm?'#35100ddd':'#060e19bd';c.fillRect(-107,-33,214,64);
       if(turn){
         const m=Math.ceil(Math.max(0,turn.start-d.s)/5)*5;
         const sign=turn.side;
         const distance=(a:number)=>opt.units?Math.round(a*3.28084/10)*10+' ft':a+' m';
         const timing=m>0?distance(m):d.s>turn.apex+6?'EXIT':'INSIDE';
         const word=urgent?'BRAKE':warm?'BRAKING':turn.label.toUpperCase();
         const smallText=(turn.side<0?'LEFT':'RIGHT')+'  '+timing;
         label(word,-43,-8,17,urgent?'#ffd2ae':u,'left',800);
         label(smallText,-43,15,13,white);
         label(String(Math.round(turn.pace*(opt.units?2.23694:3.6))),97,-5,24,white,'right',800);
         label(opt.units?'MPH':'KM/H',96,14,11,u,'right');
         if(then){
           const warn=r.warning(d.s,d.speed,then)>.22;
           const dir=then.side<0?'LEFT':'RIGHT';
           const gap=distance(Math.ceil((then.start-d.s)/5)*5);
           c.fillStyle=warn?'#5b2018e9':'#0b131de3';c.fillRect(-107,32,214,23);
           label((warn?'BRAKE':'THEN')+'   /   '+dir+'   '+gap,0,48,13,warn?'#ffba81':'#d9e5ee','center',800);
         }
         c.translate(-78,0);c.scale(sign,1);
         c.strokeStyle=u;c.lineWidth=5;c.lineJoin='round';c.lineCap='round';
         c.beginPath();c.moveTo(-14,19);
         if(turn.label==='Hairpin'){
           c.lineTo(-14,-4);c.bezierCurveTo(-14,-24,13,-24,13,-6);c.lineTo(13,8);
           c.moveTo(6,1);c.lineTo(13,9);c.lineTo(20,1);
         }else{
           c.lineTo(-14,3);c.bezierCurveTo(-14,-11,-7,-13,9,-13);
           c.moveTo(4,-21);c.lineTo(14,-13);c.lineTo(4,-5);
         }
         c.stroke();
       }else label('FINISH   /   '+(opt.units?Math.ceil(d.remaining*3.28084)+' FT':Math.ceil(d.remaining)+' M'),0,6,17,mint,'center');
       c.restore();
     }
   }else if(d.pair){
     const r=d.pair,pilot=d.challenge.name;
     const gap=d.rivalS-d.s;
     label(pilot+'   /   '+(r.ready?r.sets+' PAIRS  •  ✓':r.sets+' OF '+r.need+' PAIRS'),left,125,16,r.ready?mint:white);
     label(d.rivalFinish?'AT THE LINE':Math.abs(gap)<2?'SIDE BY SIDE':Math.round(Math.abs(gap))+' m '+(gap<0?'BEHIND':'AHEAD'),left,146,14,mint);
     if(d.racing&&d.time>.51){
       const tiny=right<646,x=tiny?right*.67:right*.5,y=small?102:72;
       const tone=r.inside||r.ready?mint:amber,half=tiny?86:108;
       const cue=r.instruction(d,!!opt.units);
       const recent=d.time-r.stamp<.58;
       c.fillStyle='#07101594';c.fillRect(x-half-10,y-21,half*2+20,54);
       const reply=d.time-r.wave<.52;
       const status=r.ready?r.sets===r.need?'GOAL MET':'BONUS PAIR':'PAIR COMPLETE';
       label(reply?'WAVE RECEIVED':recent?r.follow?status:'TOW LOCKED':cue,x,y,tiny?14:16,recent||reply?mint:tone,'center',800);
       const done=r.follow?0:1;
       for(let k=0;k<2;k++){
         const from=x-half+k*(half+3),to=from+half-3;
         line(from,y+10,to,y+10,4,'#d6e4e63f');
         const complete=k<done?1:k===done?r.progress:0;
         if(complete>0)line(from,y+10,from+(to-from)*complete,y+10,4,mint);
         label(k===0?'FOLLOW':'LEAD',(from+to)*.5,y+26,12,k===done?white:'#aabaaf','center');
       }
     }
   }else if(d.mode==='duel'){
     const lead=d.s-d.rivalS;
     if(d.rivalFinish)label(d.challenge.name+'  •  '+sec(d.rivalFinish)+'  FIN',left,126,16,amber);
     else label((lead>=0?'1 / 2  ':'2 / 2  ')+d.challenge.name+'  '+(lead>=0?'−':'+')+Math.round(Math.abs(lead))+' m',left,126,17,lead>=0?white:amber);
     label('¥ '+d.earned.toLocaleString()+'  •  '+d.passes+(d.passes===1?' pass':' passes'),left,148,14,mint);
   }else if(relay){
     label(relay.hits+' / '+relay.show.required+'   ON AIR',left,124,16,relay.ready?mint:white);
     if(relay.show.chain){
       const done=relay.longest>=relay.show.chain;
       label(done?'LINKED':'LINK   '+relay.chain+' / '+relay.show.chain,left,145,14,done?mint:amber);
     }
     if(!d.waiting&&d.countdown<=0){
       const next=relay.next;
       const y=small?112:73,cx=right*.5;
       const speed=relay.show.floor;
       const stale=d.time-relay.stamp<.74;
       const hit=relay.log[relay.last];
       if(stale){
         const off=hit==='miss'||hit==='slow';
         label(off?hit==='miss'?'MISSED':'TOO SLOW':hit==='centre'?'CENTRE  +25%':'ON AIR  +10%',
          cx,y+7,19,off?amber:mint,'center',800);
       }else if(next){
         const meters=Math.max(0,Math.ceil(next.at-d.distance));
         const signal=d.speed<speed?amber:mint;
         const emphasis=meters<205;
         // Mirror the three illuminated boards on the road. Distance remains
         // readable when a truck or a crest hides the installation.
         const w=small?23:29;
         c.save();
         c.fillStyle='rgba(6,12,16,.77)';c.fillRect(cx-w*1.5-8,y-22,w*3+16,26);
         for(let i=-1;i<=1;i++){
           const key=i===next.lane,x=cx+i*w;
           const tone=key?signal:'#aaa99596';
           if(key){
             line(x-7,y-13,x,y-6,emphasis?4:3,tone);
             line(x,y-6,x+7,y-13,emphasis?4:3,tone);
           }else line(x-5,y-9,x+5,y-9,2,tone);
         }
         c.restore();
         label(radioLane(next.lane).toUpperCase()+'  '+meters+' m',cx,y+22,16,signal,'center',800);
         if(speed)label(airLimit(speed,opt.units)+' +',cx,y+41,13,signal,'center');
       }else label(relay.ready?'BRING IT HOME':'FINISH TO BANK PASSES',cx,y+6,16,relay.ready?mint:amber,'center');
     }
   }else if(d.mode==='time'){
     if(best){
       const diff=d.time-best.timeAt(d.distance);
       label('BEST  '+sec(best.duration),left,126,16,white);
       if(d.time>.7)label((diff>0?'+':'−')+Math.abs(diff).toFixed(2)+' s',left,150,21,diff>0?amber:mint);
     }else label('SET A GHOST',left,126,15,mint);
   }else if(d.mode==='cruise'){
     label('¥ '+d.earned.toLocaleString()+'  •  '+d.passes+(d.passes===1?' pass':' passes'),left,126,16,white);
   }
   if(d.waiting){
     label(d.rally?d.rally.stage.name.toUpperCase():d.pair?'PAIR RUN':relay?relay.show.title.toUpperCase():'TIME TRIAL',right*.5,low*.31,31,white,'center',800);
     label(touch?'HOLD GAS TO START':'HOLD W / ↑ / RT TO START',right*.5,low*.31+26,15,mint,'center');
   }else if(d.countdown>0){
     const n=Math.ceil(d.countdown);
     if(d.pair)label('FOLLOW '+d.challenge.name.toUpperCase()+'   /   6–'+d.pair.max+' M',right*.5,low*.39-85,16,mint,'center');
     else if(d.mode==='duel'&&right>680)label(d.challenge.name.toUpperCase()+'   /   “'+d.challenge.line+'”',right*.5,low*.39-91,16,white,'center');
     label(String(n),right*.5,low*.39,89,white,'center',800);
     label('HOLD ACCELERATOR',right*.5,low*.39+27,13,mint,'center');
   } else if(!relay&&d.time<.64)label('GO',right*.5,low*.34,55,mint,'center',800);
   else if(!d.rally&&!relay&&!d.pair&&(d.tagTime>0 || d.inDraft>.19||d.hot)){
     const txt=d.hot?'COOLING':d.tagTime>0?d.tag:'SLIPSTREAM';
     label(txt,right*.5,small?182:71,16,d.hot?red:mint,'center');
   }
   if(isFinite(d.goal)&&!small){
     line(right*.35,42,right*.65,42,2,'#e7efeb6b');
     line(right*.35,42,right*(.35+.30*clamp(d.distance/d.goal)),42,2.5,mint);
     if(d.mode==='duel'){
       const x=right*(.35+.30*clamp((d.rivalS-d.start)/d.goal));
       line(x,37,x,47,3,red);
     }
   }
   if(opt.cam===2&&!rear){
     const x=touch?left:right-164,y=touch?(d.mode==='cruise'||relay&&!relay.show.chain?164:184):low-y0-30;
     if(d.car===0||small)label((opt.units?Math.round(d.speed*2.23694):d.kmh)+(opt.units?' MPH':' KM/H'),x+133,y-12,16,white,'right');
     label(d.hot?'HOT':'BOOST',x,y-12,12,d.hot?red:mint);
     line(x,y,x+133,y,4,'#424342');
     line(x,y,x+d.charge*133,y,4,d.hot?red:mint);
   }
   c.restore();
 }
 return {draw};
}
