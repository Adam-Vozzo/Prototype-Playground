import { models, type Car } from './chassis.ts';
import { Drive, FIXED, idle, newProfile, type Profile } from './drive.ts';
import { spec } from './settings.ts';

// An unboosted rolling test on the start straight with the actual gearbox,
// launch response, slope and drag model. Reuse times across cosmetic edits.
const runs=new Map<string,number>();
function sprint(car:Car,power:number,imperial:boolean){
 const key=[car,power,imperial,spec['engine.pull']].join('/');
 const known=runs.get(key);
 if(known!==undefined)return known;
 const p=newProfile();p.car=car;p.upgrades[0]=power;
 const d=new Drive(p,0,'cruise');d.vehicles.length=0;d.begin();
 const wanted=imperial?60/2.236936:100/3.6,input={...idle(),gas:1};
 let before=0;
 while(d.speed<wanted&&d.time<18){
   before=d.speed;d.step(input);
 }
 const t=d.time-FIXED*(d.speed-wanted)/Math.max(.001,d.speed-before);
 if(runs.size>128)runs.clear();
 runs.set(key,t);
 return t;
}

export function partBenefit(p:Profile,part:number,units:number){
 const imperial=units===1,level=p.upgrades[part],car=models[p.car];
 const unit=imperial?'mph':'km/h';
 const compare=(label:string,measure:(i:number)=>string,suffix:string)=>{
   const after=level<3?' → '+measure(level+1):'';
   return label+'   '+measure(level)+after+' '+suffix;
 };
 if(part===0)return compare('0–'+(imperial?'60':'100')+' '+unit,
   k=>sprint(p.car,k,imperial).toFixed(2),'s');
 if(part===1)return compare('Grip on a 250 m bend',
   k=>String(Math.round(Math.sqrt(250*spec['tyre.break']*car.grip*(1+.082*k))*(imperial?2.236936:3.6))),unit);
 return compare('Full boost reserve',k=>(1/(.24-.018*k)).toFixed(2),'s');
}
