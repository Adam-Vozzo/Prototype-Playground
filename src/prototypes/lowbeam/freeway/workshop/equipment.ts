import { type Kit, both, metal, tyre, rubber, zinc, grey, cream, charcoal, glow } from '../stations/stock.ts';
import { blue, dark, orange } from './hall.ts';
import { corner } from './services.ts';
import { fittings, tubeRadius, wall } from './light.ts';
import { keyCabinet, lockerDetails } from './personal.ts';
import { rag, tools } from './bench.ts';
import { chartLight, colourStation, fittingsTray, partsWall, shelves } from './supplies.ts';
import { structure, finishing } from './structure.ts';
import { magnet, rackDetails, reelDetails, spanner, vice } from './hardware.ts';
import { bay, dial, fire, oil, plate } from './print.ts';
import { lockerTag } from './paper.ts';
import type { Shop } from './profiles.ts';

const red=0xaa3222, bronze=0xb78042, alloy=0xb7bab1, tape=0xeb9c18, panel=0x40606a;
const board=5, oily=7;
type Point=[number,number,number];

// The face of the steel skin is 0.33 m behind the edge of the aisle.
// All the portable equipment hangs or stands in that narrow strip.
function bank(f:Kit,w:number,colour:number,count:number) {
  f.block(0,.094,.138,w-.084,.188,.184,dark,metal);
  f.slab(0,.512,.128,w,.842,.251,.019,colour);
  f.block(0,.519,.254,w-.034,.78,.017,rubber,tyre);
  for(let i=0;i<count;i++){
    const h=.773/count,y=.134+(i+.5)*h;
    const z=i===count-2?.283:.269;
    f.block(0,y,z-.012,w-.053,h-.014,.043,colour);
    f.block(0,y+h*.31,z+.015,w-.092,.023,.028,alloy,metal);
    if(i===0||i===count-1)f.panel(.31*w,y-.014,z+.013,.169,.04,.008,plate,0,grey);
  }
  f.block(0,.939,.14,w+.009,.034,.281,dark);
}

function tube(f:Kit,x:number,y:number,z:number,w:number,warm:boolean) {
  f.block(x,y+.052,z-.027,w+.067,.062,.094,blue);
  f.block(x,y+.019,z-.028,w+.034,.009,.093,alloy,metal);
  f.pipe([[x-w*.5,y,z],[x+w*.5,y,z]],tubeRadius,warm?0xffd19b:0xc6efff,glow+.28,1,8);
  for(const a of both){
    f.block(x+a*(w*.5+.003),y+.009,z-.017,.036,.083,.073,grey,metal);
    f.block(x+a*w*.398,y+.099,z*.5,.048,.055,z+.038,zinc,metal);
  }
}

function bench(f:Kit){
  for(const a of both)f.set(a*1.394,0,0,0,()=>bank(f,.839,a<0?red:panel,a<0?6:4));
  f.block(0,.894,.062,2.127,.086,.142,dark);
  f.block(0,.965,.141,3.802,.056,.293,0x8a6952);
  f.block(0,.989,.147,3.83,.018,.299,alloy,oily);
  f.block(0,1.697,.013,3.781,1.137,.054,0x708a86,board);
  f.block(0,1.067,.008,3.781,.136,.06,panel);
  f.block(0,1.137,.03,3.782,.012,.023,zinc,metal);
  f.block(0,2.277,.127,3.871,.197,.264,dark);
  for(let i=0;i<4;i++){
    const x=-1.442+i*.96;
    f.block(x,2.28,.263,.939,.169,.022,panel);
    f.block(x,2.228,.277,.68,.021,.021,zinc,metal);
    if(i%2===0)f.panel(x-.221,2.302,.281,.268,.057,.012,plate);
  }
  for(let i=0;i<3;i++)can(f,1.131+i*.262,.998,i!==1);
}

function benchTools(f:Shop){
  f.block(-1.155,1.873,.054,1.16,.043,.031,charcoal);
  for(let i=0;i<9;i++)f.set(-1.663+.118*i,1.871,0,0,()=>spanner(f,.368-i*.022));
  f.block(.807,1.671,.101,.914,.032,.13,dark,metal);
  for(let i=0;i<7;i++){
    const x=.483+i*.103;
    const h=1.821+(i*3%5)*.018;
    const plastic=[red,red,tape,charcoal,tape,red,charcoal][i];
    f.pipe([[x,1.434+.025*(i%4),.13],[x,1.717,.13]],.006,alloy,oily,1,8);
    f.pipe([[x,1.687,.13],[x,1.71,.13]],.023,zinc,metal,1,10);
    f.pipe([[x,1.709,.13],[x,h,.13]],.024,plastic,1,1,12);
    f.pipe([[x,1.737,.13],[x,h-.018,.13]],.025,charcoal,tyre,1,12);
    f.pipe([[x,h-.007,.13],[x,h+.008,.13]],.022,plastic,1,1,10);
    f.pipe([[x,h+.007,.13],[x,h+.012,.13]],.016,grey,metal,1,10);
  }
  f.set(-1.264,.998,.17,0,()=>vice(f));
  f.set(.381,0,0,0,()=>rag(f));
  tools(f);
  magnet(f);
}

function can(f:Kit,x:number,y:number,pale:boolean) {
  f.slab(x,y+.152,.138,.232,.301,.173,.024,pale?cream:orange);
  for(const h of [.013,.294])f.slab(x,y+h,.138,.238,.017,.179,.026,grey,metal);
  f.pipe([[x+.048,y+.301,.138],[x+.048,y+.343,.138]],.042,red);
  f.panel(x,y+.16,.228,.19,.131,.008,oil);
}

function tyreRack(f:Kit){
  for(const a of both){
    f.block(1.646*a,1.084,.165,.076,2.168,.29,orange);
    f.block(1.646*a,.067,.165,.181,.134,.303,grey,metal);
  }
  for(let j=0;j<2;j++){
    const h=.292+j*.812;
    f.block(0,h,.152,3.274,.079,.285,grey,metal);
    f.block(0,h+.045,.051,3.33,.105,.062,blue);
  }
  f.block(0,2.088,.128,3.301,.148,.244,blue);
  f.panel(.998,2.089,.255,.371,.089,.014,plate);
}

function reel(f:Kit){
  // The gauge taps the supply upstream of the reel. The return end is
  // locked to the heel of the impact driver in its holster.
  f.block(-1.057,1.822,.057,.45,.477,.155,blue);
  f.panel(-1.057,1.829,.154,.368,.368,.029,dial,0,grey);
  f.pipe([[-1.06,1.562,.094],[-1.06,1.263,.094],[-.921,1.207,.094],
    [-.772,1.245,.094],[-.612,1.721,.094],[-.201,1.723,.094]],.027,bronze,metal,9,8);
  f.block(0,1.733,.053,.502,.47,.136,dark,metal);
  for(const z of [.09,.236]){
    f.ring(0,1.748,z,.39,z+.043,.383,red,metal,1,24);
    f.ring(0,1.748,z+.043,.383,z+.044,0,orange,1,1,24);
  }
  f.ring(0,1.748,.123,.322,.243,.322,rubber,tyre,1,24);
  f.ring(0,1.748,.281,.233,.286,0,red,1,1,24);
  f.ring(0,1.748,.287,.089,.297,0,charcoal,metal,1,12);
  f.ring(0,1.748,.297,.047,.309,0,alloy,metal,1,6);
  const line:Point[]=[[.307,1.778,.191],[.328,1.531,.188],[.19,.989,.167],
    [.23,.45,.193],[.506,.276,.216],[.922,.343,.188],[1.074,.659,.158],[1.032,1.081,.169]];
  f.pipe(line,.024,orange,1,28,8);
  f.pipe([[1.032,1.048,.169],[1.032,1.188,.169]],.034,bronze,metal,1,6);
  f.block(1.037,1.353,.038,.442,.492,.095,panel,metal);
  f.block(1.041,1.345,.118,.219,.057,.184,grey,metal);
  f.pipe([[1.032,1.161,.169],[.993,1.478,.184]],.059,charcoal,tyre,1,8);
  f.pipe([[.873,1.486,.181],[1.103,1.486,.181]],.101,orange,1,1,12);
  f.pipe([[1.105,1.486,.181],[1.179,1.486,.181]],.078,zinc,oily,1,10);
  f.pipe([[1.177,1.486,.181],[1.272,1.486,.181]],.036,grey,oily,1,6);
  f.block(1.077,1.399,.18,.051,.081,.064,red);
  f.panel(.978,1.49,.283,.159,.054,.009,plate);
}

function locker(f:Kit,i:number) {
  if(i===2){keyCabinet(f);return;}
  const colour=[dark,panel,0x758384,red][i%4];
  f.block(0,.086,.119,.613,.172,.231,dark,metal);
  f.block(0,1.142,.133,.653,2.01,.264,colour,metal);
  f.block(0,1.145,.269,.612,1.944,.024,colour);
  for(let j=0;j<4;j++){
    const y=1.796+j*.048;
    f.block(0,y,.282,.344,.021,.004,rubber,tyre);
    f.quad([-.179,y+.014,.28],[.179,y+.014,.28],[.169,y+.001,.299],[-.169,y+.001,.299],colour,1);
  }
  f.panel(0,1.64,.287,.241,.064,.012,lockerTag(i<2?i:i-1));
  f.block(-.237,1.111,.284,.058,.19,.032,zinc,metal);
  f.block(-.237,1.083,.3,.029,.105,.008,charcoal,tyre);
}

function cabinet(f:Kit,sign:number) {
  f.block(0,1.104,.021,1.533,1.808,.059,dark,metal);
  f.block(.283,1.166,.127,.861,1.359,.215,red);
  f.block(.282,1.237,.234,.697,.974,.019,orange);
  f.panel(.279,1.487,.249,.542,.139,.024,plate);
  f.pipe([[.531,.842,.239],[.531,.859,.276],[.531,1.223,.276],[.531,1.232,.239]],.015,zinc,metal,6,6);
  // Outside the fire cabinet the last loop returns to a clipped nozzle.
  f.block(-.43,1.763,.096,.358,.135,.149,red);
  f.pipe([[-.321,1.788,.136],[-.611,1.644,.141],[-.63,.961,.181],
    [-.604,.614,.205],[-.433,.572,.219],[-.306,.859,.222],[-.284,1.621,.236]],.031,rubber,tyre,19,8);
  f.pipe([[-.284,1.599,.236],[-.284,1.763,.236]],.051,bronze,metal);
  f.pipe([[-.284,1.762,.236],[-.284,1.914,.236]],.039,alloy,metal);
  f.block(-.291,1.731,.214,.126,.048,.157,zinc,metal);
  f.ring(-.44,1.445,.044,.106,.127,.074,bronze,metal);
  f.ring(-.44,1.445,.127,.074,.145,0,grey,metal);
  f.block(-.44,1.445,.149,.209,.047,.033,red);
  f.panel(0,2.1,.101,1.513,.206,.089,fire,.251,red);
  f.set(sign*1.412,0,0,0,()=>bank(f,.892,sign<0?blue:red,4));
}

export function equipment(f:Shop){
  structure(f);
  for(const {x,y,z,w} of fittings){
    if(!w)continue;
    const road=Math.abs(x)<5;
    f.set(x,0,road?wall:-wall,road?Math.PI:0,()=>tube(f,0,y,z,2*Math.abs(w),w>0));
  }
  for(const end of both)f.set(end*corner.along,0,4.355,Math.PI,()=>{
    tube(f,0,corner.height,4.355-corner.depth,corner.width,true);
  });
  f.set(-17.252,0,-4.355,0,()=>cabinet(f,1));
  f.set(-12.5,0,-4.355,0,()=>tyreRack(f));
  f.set(7.5,0,-4.355,0,()=>bench(f));
  f.set(12.5,0,-wall,0,()=>{
    shelves(f);
    tube(f,0,chartLight.height,chartLight.depth,chartLight.span,false);
    tube(f,0,2.636,.19,2.714,false);
  });
  f.set(17.321,0,-4.355,0,()=>cabinet(f,-1));
  f.set(-2.5,0,4.355,Math.PI,()=>{
    for(let i=0;i<5;i++)f.set((i-2)*.709,0,0,0,()=>locker(f,i));
  });
  f.set(2.5,0,4.355,Math.PI,()=>{
    f.panel(0,2.59,.04,2.603,1.69,.073,bay);
    partsWall(f);
    for(const a of both)f.set(a*.762,0,0,0,()=>bank(f,1.479,a<0?red:grey,a<0?7:4));
  });
}

export function closeWork(f:Shop){
  finishing(f);
  f.set(-2.5,0,wall,Math.PI,()=>lockerDetails(f));
  f.set(7.5,0,-wall,0,()=>benchTools(f));
  f.set(-12.5,0,-wall,0,()=>rackDetails(f));
  f.set(-7.5,0,-wall,0,()=>{reel(f);reelDetails(f);});
  f.set(12.5,0,-wall,0,()=>colourStation(f));
  f.set(2.5,0,wall,Math.PI,()=>fittingsTray(f));
}
