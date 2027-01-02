import {PerspectiveCamera} from 'three';
import {inPerson} from '../regulars/presence.ts';
import {driverPoint} from '../freeway/parking.ts';
import {Pair} from './pair.ts';
import {models} from '../chassis.ts';
import {drivers,sec,type Profile} from '../drive.ts';
import type {Options} from '../preferences.ts';
import {crewPaint,swatch} from '../on-foot/calls.ts';
import type {Walker} from '../on-foot/path.ts';
import type {Desk,Spot} from '../on-foot/stations.ts';
import type {CourtState} from './index.ts';
import {guest,kiosk,van,callbox,hosts,local,player,site,Terrace,type Marker,type XY} from './layout.ts';
import {clear,Directions} from './wayfinding.ts';

export type Cue='order'|'pickup'|'thank'|'phone'|'switch'|'keys'|'agree';
type Actions={
 note:(s:string)=>void;persist:()=>void;tune:()=>void;cue:(s:Cue)=>void;
 start:(id:number,pair:boolean)=>void;
 ride:()=>void;garage:()=>void;radio:()=>void;leave:()=>void;
};
type Stop=Spot&{approach:XY;point:Marker;side:number;car?:boolean};
const distance=(p:XY,q:XY)=>Math.hypot(q.x-p.x,q.z-p.z);
const spot=(key:string,title:string,m:Marker,x:number,y:number,z:number,range:number,stand:number,side=1):Stop=>({
 key,title,...local(m,x,z),y,range,approach:local(m,x,stand),point:m,side
});
const carStops:Stop[]=hosts.map(({car},i)=>({
 ...spot('host'+i,drivers[i].name,car,0,.97,0,3.15,-3.64),car:true
}));
const focus=(w:Walker,s:Stop)=>s.car?driverPoint(w,s.point):s;
export const places:Stop[]=[
 ...hosts.map(({person},i)=>inPerson(i)?spot('host'+i,drivers[i].name,person,0,1.49,0,3.72,2.44):carStops[i]),
 spot('udon','Night Udon',kiosk,0,1.08,1.59,2.97,3.22),
 spot('van','Sound van',van,0,1.17,2.084,3.82,4.41),
 spot('phone','Call box',callbox,0,1.36,.42,2.56,1.72),
 spot('ride','Your car',guest,0,1.09,1.87,3.19,3.47),
];
const udon=5,vanId=6;
export const soundSource=places[vanId];
const extraDoors=[spot('ride','Your car',guest,.89,1.0,0,2.38,0,0),
 spot('ride','Your car',guest,-.89,1.0,0,2.38,0,0),
 spot('ride','Your car',guest,0,.79,-1.8,2.84,0,0)];
const all=[...places,...extraDoors,...carStops.filter((_,i)=>inPerson(i))];
const hello=[
 '“I’ve got nine minutes before the next ferry. Want a run under the bridge?”',
 '“You hear the fans start up? The first one means a long right. By the second, be in the left lane.”',
 '“The loading bays are empty. Let’s make a little noise on the way past.”',
 '“Those notes coming off the walls in Narrows? I sampled them for Nao. Got time for another take?”',
 '“Once around. I want to see the sun catch the top of the wheel.”'
];
const thanks=[
 '“Extra spring onion! Here, the paint code for my Orca. Save your boost for the bridge.”',
 '“Nice. Still steaming. My blue has a bit of ice in it. You’ll see under the tunnel lights.”',
 '“My first delivery all night. You can borrow the yellow. Keep one eye out for the train.”',
 '“That hit the spot. Try my violet on a wet road with the radio up.”',
 '“I was out of change. My paint’s yours. It looks black at night. Take it under the white lights.”'
];
const label=(n:number)=>'¥'+Math.round(n).toLocaleString('en-US');
const rollCall=(id:number)=>id>=0&&id<hosts.length;
const asked=(key:string)=>/^(host|pair|race)\d$/.test(key)?Number(key.slice(4)):-1;
const done=(p:Profile,i:number)=>!!(p.dinner&(1<<i));
export class Visit {
 readonly floor=new Terrace();
 readonly eye=new PerspectiveCamera(59,1.78,.037,1640);
 readonly state:CourtState={seconds:0,serve:0,focus:-1,gesture:0};
 readonly paths=new Directions();
 readonly site=site;
 target:number;
 station=3;
 private waiting=-1;
 private ready=false;
 private lastGesture=0;
 private greeted=-1;
 private cooldown=0;
 private selected?:Stop;
 private p:Profile;
 private opt:Options;
 private a:Actions;
 constructor(p:Profile,opt:Options,a:Actions){
   this.p=p;this.opt=opt;this.a=a;
   this.target=p.udon>=0?p.udon:Math.min(p.beaten,hosts.length-1);
 }
 spawn(w:Walker){
   w.x=player.x;w.z=player.z;w.yaw=player.yaw;w.pitch=-.057;
   const goal=places[this.target];
   if(this.target===0)w.yaw=Math.atan2(goal.x-w.x,w.z-goal.z);
 }
 get objective(){return this.target===this.p.udon&&this.target>=0?'Udon  /  '+places[this.target].title:places[this.target]?.title??'';}
 get carry(){return this.p.udon>=0;}
 get service(){return this.waiting;}
 arrived(s?:Spot){return !!s&&s.key===places[this.target]?.key;}
 pickUp(){if(this.ready)this.order('pickup','udon');}
 direction(w:Walker){
   const s=places[this.target];
   // Turn from the walkable approach toward the face before we reach
   // the button. Otherwise braking on the first prompt can carry it
   // past the edge of the player's view, especially by the open van.
   const near=focus(w,s);
   const close=distance(w,near)<s.range+.43&&this.visible(w,s);
   return this.paths.direction(w,s.approach,near,close);
 }
 private visible(w:Walker,s:Stop){
   if(s.car)return clear(w,driverPoint(w,s.point,true),.115);
   const m=s.point,dx=w.x-m.x,dz=w.z-m.z;
   const z=dx*Math.sin(m.yaw)+dz*Math.cos(m.yaw);
   if(rollCall(asked(s.key))){
     // No conversations through an intervening car or over a driver's back.
     if(z<-.41)return false;
     const ratio=.68/Math.max(.68,Math.hypot(dx,dz));
     return clear(w,{x:s.x+dx*ratio,z:s.z+dz*ratio},.115);
   }
   if(s.key==='ride'){
     if(s.side)return z>2;
     const x=dx*Math.cos(m.yaw)-dz*Math.sin(m.yaw);
     if(s===extraDoors[0])return x>.9;
     if(s===extraDoors[1])return x<-.9;
     return z< -2;
   }
   return z>(s.key==='phone'?.5:s.key==='van'?2.28:1.6);
 }
 closest(p:Walker,aspect:number){
   let best:Stop|undefined,val=-1;
   for(const s of all){
     const q=focus(p,s),x=q.x-p.x,z=q.z-p.z,range=Math.hypot(x,z);
     const retained=this.selected===s;
     if(range>s.range+(retained?.135:0)||!this.visible(p,s))continue;
     const cos=(x*p.facingX+z*p.facingZ)/Math.max(.01,range);
     // Keep a face or a machine visible as the action appears. A prompt
     // under a different car is particularly misleading on a narrow screen.
     const edge=s.key==='ride'?.92:retained?.86:range<1.12?.81:.65;
     const fit=Math.cos(Math.atan(Math.max(.16,aspect*Math.tan(p.fov*Math.PI/360)*edge)));
     if(cos<Math.max(.65,fit))continue;
     const score=cos-.29*range/s.range+(places[this.target]?.key===s.key ? .18 : 0);
     if(score>val){best=s;val=score;}
   }
   this.selected=best;
   if(!best)return;
   let title=best.title;
   if(best.key==='udon'&&this.waiting>=0)title=this.ready?'Pick up udon':'Cooking…';
   else if(asked(best.key)===this.p.udon&&this.carry)title='Udon for '+title;
   return {...best,...focus(p,best),title};
 }
 aim(key:string):Spot|undefined{
   if(key==='map')return;
   const host=asked(key);
   const s=key==='ride'||(host>=0&&this.selected?.key==='host'+host)?this.selected:places[host]??places.find(v=>v.key===key);
   if(!s)return;
   return {...s,y:s.y-(rollCall(host)&&!s.car ? .23 : 0)};
 }
 private gesture(id:number,n:number){
   this.state.focus=id;this.state.gesture=n;this.lastGesture=1.64;this.cooldown=3;
 }
 update(w:Walker,dt:number,active:string){
   const s=this.state;
   s.seconds+=dt;
   this.lastGesture-=dt;this.cooldown-=dt;
   if(this.lastGesture<=0)s.gesture=0;
   if(this.waiting>=0){
     s.serve=Math.min(1,s.serve+dt/1.6);
     if(!this.ready&&s.serve>=1){this.ready=true;this.a.note('Hot udon for '+drivers[this.waiting].name);}
   }else s.serve=Math.max(0,s.serve-dt/.55);
   let id=asked(active);
   if(id<0&&!active){
     let nearest=5.48;
     for(let i=0;i<hosts.length;i++){
       const p=places[i],d=distance(w,p);
       if(d<nearest&&this.visible(w,p)){nearest=d;id=i;}
     }
   }
   if(id>=0&&id!==this.greeted&&this.cooldown<=0){
     this.greeted=id;this.gesture(id,1);
   }
   if(id<0&&this.greeted>=0&&distance(w,places[this.greeted])>7.5)this.greeted=-1;
   if(this.lastGesture<=0||id!==s.focus){
     if(id!==s.focus)s.gesture=0;
     s.focus=id;
   }
 }
 camera(w:Walker,aspect:number){
   const cam=this.eye;cam.aspect=aspect;cam.fov=w.fov;
   cam.position.set(w.x,w.eye,w.z);cam.rotation.set(w.pitch,-w.yaw,w.roll,'YXZ');
   cam.updateProjectionMatrix();cam.updateMatrixWorld(true);return cam;
 }
 private home(id:number):Desk{
   const d=drivers[id],p=this.p,items:Desk['items']=[];
   const stake=Math.min(p.cash,d.stake),help=p.udon===id;
   if(help)items.push({key:'give',text:'Hand over the udon',chip:swatch(d.paint),sub:'Unlock '+crewPaint[id]+' paint'});
   items.push({key:'pair',text:'Drive together',sub:p.pairs[id]?'Pair best  ·  '+sec(p.pairs[id]):'Take turns leading  ·  No stake'});
   items.push({key:'bet',text:id<=p.beaten?'Race for '+label(d.stake):'Race locked',sub:id<=p.beaten?'Stake '+label(stake)+'  /  '+d.title:'Beat '+drivers[id-1].name+' first',disabled:id>p.beaten});
   if(!done(p,id)&&!help&&p.udon<0)items.push({key:'food',text:'Get '+d.name+' some udon',sub:'Night Udon  /  '+crewPaint[id]+' paint',chip:swatch(d.paint)});
   if(done(p,id)&&p.paint!==d.paint)items.push({key:'mix',text:'Use '+crewPaint[id]+' paint',chip:swatch(d.paint)});
   return {title:d.name,text:done(p,id)?thanks[id]:hello[id],items};
 }
 desk(key:string):Desk{
   const p=this.p,id=asked(key);
   if(rollCall(id)){
     const d=drivers[id],run=new Pair(id);
     if(key.startsWith('pair'))return {
       title:'Pair run  /  '+d.name,
       text:'Complete '+run.need+' exchanges. Follow '+d.name+' at 6–'+run.max+' m, then pass and hold the lead. Lift off the gas to wave them through. Repeat before the finish.',
       items:[
        {key:'accept',text:'Run together  ·  '+(d.distance/1000).toFixed(2)+' km',sub:p.pairs.some(Boolean)?'No stake  /  '+d.title:'No stake  /  Win High Water for your radio'},
        {key:'cancel',text:'Back'}]
     };
     if(key.startsWith('race'))return {
       title:d.title,text:d.line,items:[
         {key:'wager',text:'Stake '+label(Math.min(d.stake,p.cash)),sub:'Prize '+label(d.stake)+'  /  Balance '+label(p.cash)},
         {key:'cancel',text:'Back'}]
     };
     return this.home(id);
   }
   if(key==='map')return {title:'Overlook 07',text:'Choose a destination to follow the arrow on foot.',items:[
     ...places.map((s,i)=>({key:'guide-'+i,text:s.title,active:this.target===i,
       sub:i<5?(p.udon===i?'Udon in hand':p.pairs[i]?'Pair best  ·  '+sec(p.pairs[i]):drivers[i].title):
       ['Crew orders','High Water  /  88.7 FM','Weather line',models[p.car].name][i-5]})),
     {key:'clear',text:'Hide guide'}]};
   if(key==='van')return {title:'High Water',text:p.pairs.some(Boolean)?'“Heard the exchange from up here. High Water is on your presets now. Take it under the bridge.”  — Nao':'“You found the late show. Trade the lead with any driver and I’ll put this on your car radio.”  — Nao',items:[
     {key:'record',text:this.station===3?'Play car preset':'Play High Water',sub:'Sound van  /  88.7 FM'},
     {key:'guide-0',text:'Find Mako',sub:'Drive together  /  Last ferry'},
     {key:'view',text:'Listen here'}]};
   if(key==='phone')return {title:'Weather line',text:'“Port lookout here. I can tell you what’s moving in over the water.”',items:[
     {key:'sky-0',text:'Dry night',active:this.opt.wet===0},
     {key:'sky-79',text:'After rain',active:this.opt.wet>0&&this.opt.wet<=.85},
     {key:'sky-100',text:'Passing shower',sub:'Rain on the windscreen in cockpit view',active:this.opt.wet>.85}]};
   if(key==='ride')return {title:models[p.car].name,text:'Your car is waiting by the east ramp.',items:[
     {key:'go',text:'Start free drive'},{key:'garage',text:'Go to Bay 06'},{key:'exit',text:'Main menu'}]};
   if(p.udon>=0)return {title:'Night Udon',text:'Your order is ready. Find '+drivers[p.udon].name+' by the cars.',items:[
     {key:'guide-'+p.udon,text:'Show the way'}]};
   if(this.waiting>=0)return {title:'Night Udon',text:'One bowl for '+drivers[this.waiting].name+'.',items:[
     {key:this.ready?'pickup':'view',text:this.ready?'Pick up udon':'Watch the tray'}]};
   return {title:'Night Udon',text:p.dinner===31?'Five empty bowls. The crew left their paint codes at Bay 06.':'Dinner is on Nao. Deliver a bowl to borrow a driver’s colour.',items:drivers.map((d,i)=>({
     key:'cook-'+i,text:d.name,active:this.guest===i,chip:swatch(d.paint),sub:(done(p,i)?'Delivered  /  ':'')+crewPaint[i],disabled:done(p,i)
   })).sort((a,b)=>Number(b.active)-Number(a.active))};
 }
 private guest=-1;
 // A successful interaction either closes the desk or returns a key for
 // another page. Starting a run can unmount the controller synchronously.
 order(key:string,active:string){
   const a=this.a,p=this.p,id=asked(active);
   const [kind,n]=key.split('-'),i=Number(n);
   if(kind==='guide'&&places[i]){this.target=i;a.cue('switch');}
   else if(key==='clear')this.target=-1;
   else if(key==='view')return;
   else if(key==='record'){this.radio();return;}
   else if(kind==='sky'&&[0,79,100].includes(i)){this.opt.wet=i/100;a.cue('phone');a.persist();a.note(['Dry roads','After rain','Passing shower'][i===0?0:i===79?1:2]);}
   else if(key==='go'){a.cue('keys');a.ride();}
   else if(key==='garage')a.garage();
   else if(key==='exit')a.leave();
   else if(kind==='cook'&&rollCall(i)&&!done(p,i)&&p.udon<0&&this.waiting<0&&this.state.serve===0){
     this.waiting=i;this.guest=i;this.target=udon;this.ready=false;a.cue('order');
   }
   else if(key==='pickup'&&this.ready&&this.waiting>=0&&p.udon<0){
     p.udon=this.target=this.waiting;this.waiting=-1;this.ready=false;a.cue('pickup');a.persist();
     a.note('Take the bowl to '+drivers[p.udon].name);
   }
   else if(rollCall(id)){
     if(key==='give'&&p.udon===id&&!done(p,id)){
       p.udon=-1;p.dinner|=1<<id;this.target=-1;this.gesture(id,3);
       a.cue('thank');a.persist();a.note(crewPaint[id]+' unlocked');return active;
     }
     if(key==='food'&&!done(p,id)&&p.udon<0){this.guest=id;this.target=udon;a.note('Order for '+drivers[id].name+' at Night Udon');}
     if(key==='mix'&&done(p,id)){p.paint=drivers[id].paint;a.tune();a.persist();a.cue('switch');a.note(crewPaint[id]+' applied');}
     if(key==='cancel')return 'host'+id;
     if(key==='bet'&&id<=p.beaten){this.gesture(id,2);return 'race'+id;}
     if(key==='pair'){this.gesture(id,2);return 'pair'+id;}
     if(key==='wager'&&id<=p.beaten&&active==='race'+id){a.cue('agree');a.start(id,false);}
     if(key==='accept'&&active==='pair'+id){a.cue('agree');a.start(id,true);}
   }
 }
 radio(){
   this.station=this.station===3?(this.opt.station===3?0:this.opt.station):3;
   this.a.cue('switch');this.a.radio();
   this.a.note(this.station===3?'High Water  /  88.7 FM':'Sound van  /  Car radio');
 }
}
