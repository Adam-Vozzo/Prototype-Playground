import { createTuning, type Setting } from './studio/tuning.js';

// The studio export and ?studio=1 in the development server can change these
// live. Players and node simulations always start with the authored numbers.
const test = typeof window !== 'undefined' && import.meta.env.MODE !== 'production'
  && (import.meta.env.MODE === 'test' || new URLSearchParams(location.search).has('studio'));
const settings: Setting[] = [];
function knob(id: string, tab: string, heading: string, label: string, unit: string, value: number,
  min: number, max: number, step: number, says: string, find: string[] = []) {
  settings.push({id,tab,heading,label,unit,default:value,min,max,step,says,find});
}
knob('bell.interval','Bell','Controls','Strike interval','s',.4,.2,.85,.01,'Time between blows while holding the bell.',['repeat','toll']);
knob('bell.sweep','Bell','Controls','Sweep interval','s',.13,.05,.5,.01,'Time between throws when sweeping with a hand.',['repeat','hold']);
knob('bell.spread','Bell','Gold','Shower spread','px/s',155,40,300,5,'Range of horizontal speeds for fresh drops.',['width','heap']);
knob('bell.bounce','Bell','Gold','Bounce','%',.21,.04,.65,.01,'Fraction of falling speed left after the first impact.',['floor']);
knob('bell.fuel','Bell','Gold','Peal charge','%/s',8,2,22,.5,'Most charge the bell can gain each second before gifts.',['burst']);
knob('crew.foot','Crew','Couriers','Walking speed','px/s',92,32,210,1,'Base sootling speed before gifts.',['run','porter']);
knob('crew.flight','Crew','Couriers','Flight speed','px/s',155,60,310,1,'Base moonmoth speed.',['wing']);
knob('crew.load','Crew','Couriers','Loaded speed','%',.93,.4,1.2,.01,'A carrier brings a load back at this fraction of normal speed.',['return','weight']);
knob('crew.rest','Crew','Couriers','Handoff pause','s',.07,.01,.36,.01,'How long a carrier stops when lifting or delivering a load.',['delay','pick']);
knob('crew.ram','Crew','Machines','Ringer cycle','s',1.7,.9,3,.05,'Time for one ringer to make a blow.',['hammer','automatic']);
knob('train.distance','Freight','Signal','Signal radius','px',26,10,50,1,'How close the engine must be to the bell for a signal to count.',['timing','whistle']);
knob('train.every','Freight','Hopper','Reserve one in','drops',3,1,12,1,'One in this many landing drops goes to the train while its hopper is open.',['reserve','scoop']);
knob('fx.shake','Feel','Impact','Peal shake','×',1,0,2,.1,'How strongly a peal moves the frame.',['camera']);
knob('fx.sparks','Feel','Impact','Falling sparks','×',1,0,2,.1,'Density of the short-lived trails from strikes and deliveries.',['particles']);
knob('fx.bell','Feel','Sound','Bronze volume','×',1,.05,1.5,.05,'Level of the main bell recording relative to its softer harmonics.',['audio','gong']);
knob('fx.bank','Feel','Sound','Coin volume','×',1,0,1.8,.05,'Level of coins arriving at the forge.',['audio','delivery']);
export const tuning = createTuning({game:'Chimefall',build:'2027-01-01-be',test,settings});
export const knobs = tuning.values as Record<string,number>;
