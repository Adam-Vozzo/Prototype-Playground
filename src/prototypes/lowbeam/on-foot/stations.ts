import { hoodSpecs } from '../cars/hood-spec.ts';
import { models,type Car } from '../chassis.ts';
import { chooseCar,hasCar,upgrades,type Profile } from '../drive.ts';
import { partBenefit } from '../parts.ts';
import { calls,colours,canPaint,swatch,collect } from './calls.ts';
import type { Options } from '../preferences.ts';
import type { BayCue } from '../bay-audio/index.ts';
import { canBoard } from './boarding.ts';
import type { Walker } from './path.ts';

export type Spot={key:string;title:string;x:number;y:number;z:number;range:number};
export const counter={key:'drinks',title:'Night orders',x:.101,y:1.199,z:8.949,range:2.94};
export const spots:Spot[]=[
 counter,
 {key:'keys',title:'Key locker',x:6.798,y:1.294,z:-9.3,range:3.08},
 {key:'work',title:'Power bench',x:1.37,y:1.148,z:-9.18,range:3.06},
 {key:'tyres',title:'Tyre rack',x:-9.044,y:1.06,z:3.23,range:3.1},
 {key:'paint',title:'Paint & trim',x:-8.91,y:1.112,z:-2.43,range:3.4},
 {key:'car',title:'Driver’s door',x:.907,y:1.06,z:.025,range:2.37},
 {key:'passenger',title:'Passenger door',x:-.907,y:1.06,z:.025,range:2.37},
 ...calls.map(({place,x,y,z},i)=>({key:'drop'+i,title:place,x,y:y+.126,z,range:2.39})),
];
const byCar=hoodSpecs.map(({trigger},i):Spot[]=>[
 ...spots,
 {key:'engine',title:i===1?'Lift engine cover':'Lift bonnet',...trigger,range:2.48},
 i===1?{key:'trim',title:'Aero shop',x:0,y:.723,z:-1.89,range:2.48}:
  {key:'trim',title:'Rear wing',x:0,y:.834,z:i===2?1.62:1.947,range:2.44}
]);
export function closest(p:Walker,held:number,aspect=1.78,car:Car=0){
 let best:Spot|undefined,val=0;
 for(const s of byCar[car]){
   const x=s.x-p.x,z=s.z-p.z,range=Math.hypot(x,z);
   if(range>s.range||s.key.startsWith('drop')&&s.key!=='drop'+held)continue;
   if(((s.key==='car'||s.key==='passenger')&&p.x*s.x<0)||((s.key==='trim'||s.key==='engine')&&p.z*Math.sign(s.z)<.75))continue;
   const cos=(x*p.facingX+z*p.facingZ)/Math.max(.01,range);
   const dot=(x*p.facingX+z*p.facingZ)*Math.cos(p.pitch)+(s.y-p.eye)*Math.sin(p.pitch);
   const align=dot/Math.max(.01,Math.hypot(x,z,s.y-p.eye));
   // The handoff should already be ahead of us when the prompt appears.
   // Keep a little extra tolerance by the other, much wider workbenches.
   if(s.key==='drop'+held&&cos<(aspect<.85?.978:.904))continue;
   if(s===counter&&cos<.64||cos<.37&&range>1.24||cos<-.16)continue;
   const score=align*.61+(1-range/s.range)*.48+(s.key==='drop'+held?.6:0);
   if(score>val){best=s;val=score;}
 }
 return best;
}
type Item={key:string;text:string;sub?:string;active?:boolean;disabled?:boolean;chip?:string};
export type Desk={title:string;text:string;items:Item[]};
const yen=(n:number)=>'¥'+n.toLocaleString('en-US');
export function desk(id:string,p:Profile,opt:Options):Desk{
 const name=models[p.car].name;
 const part=(i:number)=>{
   const u=upgrades[i],v=p.upgrades[i],price=u.cost[v];
   return {key:'part-'+i,text:u.name+'  '+(price?yen(price):' · Max'),sub:partBenefit(p,i,opt.units),disabled:!price||price>p.cash};
 };
 const paint=(i:number)=>({key:'paint-'+i,text:colours[i][0],chip:swatch(colours[i][1]),active:p.paint===colours[i][1]});
 if(id==='drinks'){
   const n=calls.filter((_,i)=>p.rounds&(1<<i)).length;
   return {title:'Night orders',text:n===3?'The whole shift has a drink. Three new colours are yours.':
     'Drinks are on the house. Take one to a crew member for a new paint colour. You can swap orders here.',
     items:calls.map((c,i)=>({
       key:'take-'+i,text:c.drink+'  /  '+c.name,chip:c.can,sub:p.rounds&(1<<i)?'Delivered   ·   '+c.paint:p.carry===i?'In hand   ·   '+c.place:c.place,
       active:p.carry===i,disabled:!!(p.rounds&(1<<i))
     }))};
 }
 const drop=Number(id.slice(4));
 if(id.startsWith('drop')&&calls[drop]){
   const c=calls[drop];
   if(p.rounds&(1<<drop))return {title:c.paint,text:c.thanks,items:[paint(12+drop)]};
   return {title:c.name,text:c.ask,items:[{key:'give-'+drop,text:'Leave the '+c.drink.toLowerCase(),sub:'Unlock '+c.paint,chip:swatch(c.tint)}]};
 }
 if(id==='engine'){
   const block=['2.6 L straight-six','3.6 L V6','1.6 L inline-four'][p.car];
   return {title:name,text:block+'   /   '+yen(p.cash),items:[
     part(0),part(2),{key:'shut',text:p.car===1?'Lower engine cover':'Lower bonnet'},
   ]};
 }
 if(id==='work')return {title:'Power bench',text:name+'   /   '+yen(p.cash),items:[part(0),part(2)]};
 if(id==='tyres')return {title:'Rolling stock',text:name+'   /   '+yen(p.cash),items:[part(1),
   ...['Silver','Bronze','Dark'].map((s,i)=>({key:'rims-'+i,text:s+' rims',active:p.rims===i}))]};
 if(id==='keys')return {title:'Key locker',text:'Separate builds and plates for every car.',items:models.map((m,i)=>({
   key:'car-'+i,text:m.name,active:p.car===i,sub:hasCar(p,i)?m.layout:i===1?'Beat Rei':'Finish Soundcheck',disabled:!hasCar(p,i)
 }))};
 if(id==='paint')return {title:'Paint rack',text:name,items:colours.flatMap((_,i)=>canPaint(p,i)?[paint(i)]:[])};
 if(id==='trim')return {title:'Aero shop',text:name,items:['Clean','Street','Circuit','Touring'].map((s,i)=>({
   key:'wing-'+i,text:s,disabled:i===3&&p.beaten<5,sub:i===3&&p.beaten<5?'Beat Rei':'',active:p.wing===i
 }))};
 if(id==='passenger')return {title:name,text:'Passenger side. The driving seat is on the right.',items:[
   {key:'station',text:'Change radio station'},{key:'leave',text:'Garage menu'},
 ]};
 return {title:name,text:'Drive from this seat or open the full garage.',items:[
   {key:'road',text:'Start free drive',sub:'Cabin camera  /  no stake'},
   ...canBoard(p.car)?[{key:'sit',text:'Sit inside',sub:'Look around the cabin'}]:[],
   {key:'station',text:'Change radio station'},{key:'leave',text:'Garage menu'},
 ]};
}

type Result={cue:BayCue;dismiss?:boolean;message?:string};
export function fit(p:Profile,kind:string,i:number):Result|undefined{
 if(!Number.isInteger(i)||i<0)return;
 if(kind==='take'&&calls[i]&&!(p.rounds&(1<<i))){
   p.carry=i;
   return {cue:'can',dismiss:true,message:calls[i].hint};
 }
 if(kind==='give'&&collect(p,i))return {cue:'can',message:calls[i].paint+' unlocked'};
 if(kind==='part'&&upgrades[i]){
   const price=upgrades[i].cost[p.upgrades[i]];
   if(!price||price>p.cash)return;
   p.cash-=price;p.upgrades[i]++;
   return {cue:i===1?'jack':'fit',message:upgrades[i].name+' fitted'};
 }
 if(kind==='car'&&i<models.length&&chooseCar(p,i as Car))return {cue:'keys',message:models[i].name+' on the pad'};
 if(kind==='paint'&&canPaint(p,i)){p.paint=colours[i][1];return {cue:'switch',message:colours[i][0]+' applied'};}
 if(kind==='wing'&&(i<3||i===3&&p.beaten>=5)){p.wing=i;return {cue:'fit'};}
 if(kind==='rims'&&i<3){p.rims=i;return {cue:'jack'};}
}
