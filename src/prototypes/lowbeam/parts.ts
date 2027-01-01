import { models, type Car } from './chassis.ts';
import { roadGrip } from './handling.ts';
import { Drive, FIXED, idle, newProfile, type Profile } from './drive.ts';
import { spec } from './settings.ts';

// An unboosted passing test on Lantern Bridge with the actual gearbox,
// slope and drag model. A launch mostly measures the tyres.
const runs=new Map<string,number>();
function sprint(car:Car,power:number,tyres:number,imperial:boolean){
 const key=[car,power,tyres,imperial,spec['engine.pull'],spec['tyre.peak']].join('/');
 const known=runs.get(key);
 if(known!==undefined)return known;
 const p=newProfile();p.car=car;p.upgrades[0]=power;p.upgrades[1]=tyres;
 const d=new Drive(p,0,'cruise');d.vehicles.length=0;d.begin();
 d.s=1580;d.speed=imperial?60/2.236936:100/3.6;d.gear=d.speed>models[car].gears[2]?3:2;d.gas=1;
 const wanted=imperial?120/2.236936:200/3.6,input={...idle(),gas:1,wet:0};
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
 const imperial=units===1,level=p.upgrades[part];
 const unit=imperial?'mph':'km/h';
 const compare=(label:string,measure:(i:number)=>string,suffix:string)=>{
   const after=level<3?' → '+measure(level+1):'';
   return label+'   '+measure(level)+after+' '+suffix;
 };
 if(part===0)return compare((imperial?'60–120':'100–200')+' '+unit,
   k=>sprint(p.car,k,p.upgrades[1],imperial).toFixed(2),'s');
 if(part===1)return compare('Dry grip on a 250 m bend',
   k=>String(Math.round(Math.sqrt(250*roadGrip(p.car,k,0))*(imperial?2.236936:3.6))),unit);
 return compare('Full boost reserve',k=>(1/(.24-.018*k)).toFixed(2),'s');
}
