import { createTuning, type Setting } from './studio/tuning.js';
export const build='2027-01-02-a';
const test=typeof window!=='undefined'&&import.meta.env.MODE!=='production'&&
  (import.meta.env.MODE==='test'||new URLSearchParams(location.search).has('studio'));
const settings:Setting[]=[];
function slider(id:string,tab:string,heading:string,label:string,unit:string,value:number,
 min:number,max:number,step:number,says:string,find:string[]=[]){
 settings.push({id,tab,heading,label,unit,default:value,min,max,step,says,find});
}
slider('wheel.rate','Handling','Steering','Turn in','/s',3.35,1.5,6,.05,'How quickly the front wheels turn under a held key.',['sensitivity','steer']);
slider('wheel.return','Handling','Steering','Centring','/s',5.4,2,9,.1,'How quickly the front wheels centre when you release a key.');
slider('tyre.peak','Handling','Grip','Dry grip','m/s²',11.05,8,15,.05,'The force budget shared by steering, acceleration and braking.');
slider('tyre.wet','Handling','Grip','Wet penalty','×',.21,0,.4,.01,'Fraction of dry grip lost in full rain.');
slider('tyre.stiffness','Handling','Grip','Cornering stiffness','×',1,.75,1.25,.01,'How fast tyre force builds as slip angle increases.');
slider('engine.pull','Power','Motor','Pull','m/s²',8.25,4,13,.25,'First gear acceleration before drag.');
slider('engine.boost','Power','Motor','Extra boost','m/s²',2.1,.5,6,.1,'Extra acceleration where the driven wheels can transmit it.');
slider('engine.heat','Power','Motor','Heat gain','%/s',27,12,45,1,'Overboost temperature rise before cooling.');
slider('engine.brake','Power','Motor','Braking','m/s²',11.8,6,18,.1,'Full braking on the straight.');
slider('cam.follow','Camera','Chase','Follow rate','×',13,4,25,.5,'How quickly the chase camera catches up through bends and lane changes.',['lag']);
slider('cam.distance','Camera','Chase','Behind car','m',6.55,4.5,10,.05,'Distance behind the axle centre in chase view.');
slider('cam.height','Camera','Chase','Height','m',2.19,1.1,4,.01,'Camera height above the road in chase view.');
slider('cam.fov','Camera','Chase','Field of view','°',50,38,80,1,'Vertical angle at a standstill.',['lens','zoom']);
slider('cam.surge','Camera','Speed','Rush','°',7.5,0,18,.5,'Extra field of view when driving flat out.');
slider('cam.roll','Camera','Speed','Lean','×',1,0,2,.05,'How much the chase horizon rolls through corners.');
slider('key.power','Light','Car paint','Lamplight','×',1,0,2,.05,'Moving lights falling on the car.');
slider('key.reflection','Light','Car paint','Reflections','×',1,0,2,.05,'Strength of the harbour reflected in the paint.');
slider('key.ambient','Light','Car paint','Sky fill','×',1,0,2,.05,'Light in the shadow of the car.');
slider('key.mist','Light','Distance','Mist','×',1,.5,2,.05,'How quickly the port disappears into the distance.');
export const tuning=createTuning({game:'Lowbeam',build,test,settings});
export const spec=tuning.values as Record<string,number>;
