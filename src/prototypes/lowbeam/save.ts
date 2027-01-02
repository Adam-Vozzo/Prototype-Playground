import { finish,type Contents,type Car } from './chassis.ts';
import { copies,write } from './storage.ts';
import { newProfile, presets, hasCar, type Profile, drivers } from './drive.ts';
import { clamp } from './route.ts';
import { defaults, type Options } from './preferences.ts';

export const storageKey='lowbeam/port/1';
export function load(){
 const profile=newProfile(),opt=defaults();
 type Save={tune?:Partial<Profile>&{spare?:Contents};prefs?:Partial<Options>;savedAt?:number};
 let state:Save={},last=-1;
 for(const raw of copies(storageKey)){
   try{
     const value=JSON.parse(raw) as Save;
     const object=(o:unknown)=>o!==null&&typeof o==='object'&&!Array.isArray(o);
     if(!object(value)||(!object(value.tune)&&!object(value.prefs)))continue;
     if(value.tune!==undefined&&!object(value.tune))continue;
     const stamp=value.savedAt??0;
     if(Number.isSafeInteger(stamp)&&stamp>last&&stamp<Date.now()+86400000){
       state=value;last=stamp;
     }
   }catch{ /* one corrupted copy cannot suppress the other */ }
 }
 try{
   const {tune,prefs}=state;
   const integer=(x:unknown,def:number,limit=1e9)=>typeof x==='number' && Number.isFinite(x)?clamp(Math.floor(x),0,limit):def;
   if(tune){
     profile.cash=integer(tune.cash,950);
     profile.condition.forEach((car,i)=>{
       const stored=tune.condition?.[i];
       if(!stored)return;
       for(const field of ['fuel','wearLeft','wearRight','wearNose'] as const){
         if(Number.isFinite(stored[field]))car[field]=clamp(stored[field]);
       }
       const id=stored.recoverySite;
       if(typeof id==='number'&&Number.isInteger(id)&&id>=0&&id<68&&id%34>=21)car.recoverySite=id;
     });
     const book=tune.book;
     if(book){
       for(const key of ['roads','stamps'] as const){
         if(Array.isArray(book[key]))profile.book[key]=book[key].slice(0,256).map(value=>value===true);
       }
       if(Array.isArray(book.times))profile.book.times=book.times.slice(0,256).map(t=>Number.isFinite(t)&&t>=8&&t<86400?t:0);
     }
     profile.beaten=integer(tune.beaten,0,drivers.length);
     profile.bestChain=integer(tune.bestChain,0);profile.travelled=integer(tune.travelled,0);
     profile.passes=integer(tune.passes,0);
     profile.rounds=integer(tune.rounds,0,7);
     profile.dinner=integer(tune.dinner,0,31);
     const bowl=tune.udon;
     if(typeof bowl==='number'&&Number.isInteger(bowl)&&bowl>=0&&bowl<drivers.length&&!(profile.dinner&(1<<bowl)))profile.udon=bowl;
     if(Array.isArray(tune.pairs))profile.pairs=tune.pairs.slice(0,drivers.length).map(v=>Number.isFinite(v)&&v>0&&v<=1200?v:0);
     const item=tune.carry;
     if(typeof item==='number'&&Number.isInteger(item)&&item>=0&&item<3&&!(profile.rounds&(1<<item)))profile.carry=item;
     if(Array.isArray(tune.records))profile.records=tune.records.slice(0,drivers.length+1).map(x=>Number.isFinite(x)&&x>0?x:0);
     if(Array.isArray(tune.runs))for(const [i,v] of tune.runs.slice(0,2).entries()){
       if(!v||!Number.isFinite(v.time)||v.time<50||v.time>86400)continue;
       const splits:number[]=[];
       if(Array.isArray(v.splits))for(const t of v.splits.slice(0,4)){
         if(!Number.isFinite(t)||t<=(splits.at(-1)??0)||t>v.time+.001)break;
         splits.push(t);
       }
       const line=integer(v.line,0,20);
       profile.runs[i]={time:v.time,line,best:integer(v.best,0,line),seal:integer(v.seal,0,3),splits};
     }
     if(Array.isArray(tune.air))for(const v of tune.air.slice(0,3)){
       if(!v||!Number.isFinite(v.time)||v.time<=0||v.time>1200)break;
       profile.air.push({time:v.time,score:integer(v.score,0,12)});
     }
     profile.car=(tune.car===1||tune.car===2)&&(hasCar(profile,tune.car)||tune.loan===tune.car)?tune.car:0;
     if(!hasCar(profile,profile.car))profile.loan=profile.car;
     const restore=(saved:Partial<Contents>|undefined,car:Car)=>{
       const out=finish(car);
       if(!saved)return out;
       out.paint=integer(saved.paint,out.paint,0xffffff);
       out.livery=integer(saved.livery,out.livery,2);out.rims=integer(saved.rims,out.rims,2);out.wing=integer(saved.wing,out.wing,profile.beaten>=drivers.length?3:2);
       if(typeof saved.plate==='string'&&/^\d{4}$/.test(saved.plate))out.plate=saved.plate;
       for(let i=0;i<3;i++)out.upgrades[i]=integer(saved.upgrades?.[i],0,3);
       return out;
     };
     Object.assign(profile,restore(tune,profile.car));
     // The two-car edition stored one spare, always the other coupe.
     // Its plate, paint and earned parts must survive the new garage.
     for(const i of [0,1,2] as const){
       if(i===profile.car)continue;
       const go=tune.parked?.[i]??(i===1-profile.car?tune.spare:undefined);
       if(go)profile.parked[i]=restore(go,i);
     }
   }
   if(prefs){
     for(const k of ['music','mix','motion','bloom','retro','wet','exposure'] as const){
       const val=prefs[k];
       if(typeof val==='number'&&Number.isFinite(val))opt[k]=clamp(val,k==='exposure'?.35:0,k==='exposure'?1.65:k==='bloom'?1.65:1);
     }
     if(typeof prefs.response==='number'&&Number.isFinite(prefs.response))opt.response=clamp(prefs.response,.5,1.6);
     opt.uiScale=integer(prefs.uiScale,opt.uiScale,2);
     opt.quality=integer(prefs.quality,opt.quality,2);
     const requested=integer(prefs.station,0,4);
     opt.station=presets(profile).includes(requested)?requested:0;
     opt.cam=integer(prefs.cam,0,3);opt.units=integer(prefs.units,0,1);opt.outbound=integer(prefs.outbound,0,1);
   }
 }catch{ /* A storage failure must never prevent driving. */ }
 function save(){
   last=Math.max(Date.now(),last+1);
   return write(storageKey,JSON.stringify({tune:profile,prefs:opt,savedAt:last}));
 }
 return {profile,opt,save};
}
