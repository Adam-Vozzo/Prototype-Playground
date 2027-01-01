import { createTuning, type Setting } from './studio/tuning.js';
export const build='2027-01-01-n';
const test=typeof window!=='undefined'&&import.meta.env.MODE!=='production'&&
  (import.meta.env.MODE==='test'||new URLSearchParams(location.search).has('studio'));
const settings:Setting[]=[];
function slider(id:string,tab:string,heading:string,label:string,unit:string,value:number,
 min:number,max:number,step:number,says:string,find:string[]=[]){
 settings.push({id,tab,heading,label,unit,default:value,min,max,step,says,find});
}
slider('wheel.speed','Handling','Steering','Lane speed','m/s',10.7,5,16,.1,'Maximum speed across the road on standard tyres.',['turn','steer']);
slider('wheel.turn','Handling','Steering','Turn in','×',9.8,3,22,.1,'How quickly a key press turns the wheel.',['sensitivity']);
slider('wheel.release','Handling','Steering','Centring','×',16,6,32,.5,'How quickly the wheel straightens on release.');
slider('tyre.grip','Handling','Grip','Side grip','×',4.9,2,10,.1,'Strength of the response to steering and the force of a bend.');
slider('tyre.break','Handling','Grip','Let go','m/s²',10,4,22,.5,'Lateral force before the tyres begin to slide.');
slider('tyre.slip','Handling','Grip','Drift angle','°',13.75,3,27,.25,'Extra rotation when pulling the handbrake.',['slide']);
slider('engine.pull','Power','Motor','Pull','m/s²',8.25,4,13,.25,'First gear acceleration before drag.');
slider('engine.boost','Power','Motor','Extra boost','m/s²',6.6,1,13,.1,'Extra acceleration above the normal turbo limit.');
slider('engine.heat','Power','Motor','Heat gain','%/s',27,12,45,1,'Overboost temperature rise before cooling.');
slider('engine.brake','Power','Motor','Braking','m/s²',15.4,6,28,.1,'Full braking on the straight.');
slider('cam.follow','Camera','Chase','Follow rate','×',13,4,25,.5,'How closely the camera follows a lane change.',['lag']);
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
