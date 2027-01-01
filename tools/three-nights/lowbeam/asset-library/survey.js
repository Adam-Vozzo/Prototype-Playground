// Cameras refer to real link stations. For local offsets the positive axes
// are distance along the road, right across the road and height above it.
import { passViews } from './pass.js';
import { harbourViews } from './harbour.js';
import { links } from '../../../../src/prototypes/lowbeam/freeway/layout/index.ts';
import { sites } from '../../../../src/prototypes/lowbeam/freeway/signs/plan.ts';
import { places } from '../../../../src/prototypes/lowbeam/freeway/navigation.ts';
import { fuelSites } from '../../../../src/prototypes/lowbeam/freeway/service-sites.ts';
import { drivers } from '../../../../src/prototypes/lowbeam/drive.ts';
import { models } from '../../../../src/prototypes/lowbeam/chassis.ts';
import { steeringCentres } from '../../../../src/prototypes/lowbeam/cars/steering.ts';
import { cast } from '../../../../src/prototypes/lowbeam/regulars/cut.ts';
import { shapes } from '../../../../src/prototypes/lowbeam/fleet/dimensions.ts';

function camera(place, values) {
  const [distance,x,h,target,tx,ty,fov=48] = values;
  const link = links[place.link];
  const s=place.s+distance;
  if(s<0 || s>link.length)throw Error('Camera off '+link.name+' at '+s);
  return {eye:link.at(s,x,h).toArray(),target:link.at(place.s+target,tx,ty).toArray(),
    link:link.id,s,x,fov,location:link.name+' · '+Math.round(s)+' m'};
}

function roadFurniture() {
  const poses = {};
  const install=(id,place,...views)=>poses[id]=views.map(v=>camera(place,v));
  const boards=links.flatMap(sites);
  const board=(kind,test=()=>true)=>{
    const mark=boards.find(site=>site.kind===kind && test(site));
    if(!mark)throw Error('Missing '+kind+' from freeway');
    return {link:mark.link.id,s:mark.s};
  };
  const fork=board('fork');
  install('SG-01',fork,[-12,-1.75,2.21,0,0,7.36,34],[-32,-2.4,2,0,0,6.2,46]);
  install('SG-02',board('advance',v=>v.side<0),[-12,-2.4,1.92,0,-5.94,4.68,23]);
  install('SG-03',board('route',v=>v.side<0),[-7,-2.35,1.61,0,-5.78,4.2,21]);
  install('SG-04',board('km'),[-5,2.21,1.7,0,5.32,3.38,19]);
  install('SG-05',board('place',v=>v.link.id===29),[-8,-2.56,1.65,0,-5.89,4.59,24]);
  install('SG-06',board('merge',v=>v.link.id===4),[-9,2.17,1.5,0,5.57,4.25,21],[4,7.77,3.7,0,5.58,3.88,36]);
  install('SG-07',board('bend',v=>v.link.id===17),[-8,-3.2,1.5,0,-5.49,3.72,19],[-29,-1.82,2,3,-4,2.8,42]);
  install('SG-08',board('place',v=>v.place?.kind==='fuel'),[-11,-2.4,1.45,0,-6.1,4.73,21]);
  install('SG-09',fork,[9,3.35,2.1,0,0,6.96,52],[-.95,-7.95,6.24,.25,-3.8,7.61,61],[1.45,7.05,-.45,-.06,5.37,.65,44]);
  install('SG-10',fork,[-3,2.24,6.6,-1.14,1.125,5.96,35],[-2.08,.791,7.02,-1.142,1.125,5.923,36],[-1.42,2.12,1.02,.2,2.17,6.63,47]);
  const events=places.filter(v=>v.kind==='toll'||v.kind==='sprint');
  for(const place of events) {
    const id='GT-'+String(place.id).padStart(2,'0');
    install(id,place,[-13,-1,2.08,0,0,5.2,39],[9,1.2,2,0,0,6.1,50]);
  }
  const byId=id=>events.find(v=>v.id===id);
  install('GE-01',byId(2),[-2.3,-2.7,2.9,.13,-2.4,6.02,46],[-3.82,-7.09,5.91,.5,-3.65,7.2,46]);
  install('GE-02',byId(1),[-1.63,-2.18,4.53,.01,-2.43,6.07,46],[-3.42,7.19,5.31,.22,2.35,7.25,46]);
  install('GE-03',byId(16),[-1.24,.95,4.2,1.4,2.61,6.17,47],[-3.14,8.22,6.45,1.77,4.23,6.72,66]);
  install('GE-04',byId(2),[1.4,-7.06,-.5,.64,-5.42,.58,52]);
  const owl=fuelSites[0];
  install('ST-01',owl,[-15.12,4.63,2.08,-1.62,-11.85,2.65,42],[-21,-1,15.7,-1,-11.34,3.37,52],[11.3,-23.8,2,-1,-15.31,2.94,49]);
  install('ST-02',owl,[-44,-8.16,1.88,-34,-13.58,3.368,45]);
  install('ST-03',owl,[10.49,-4.78,2.08,12.39,-9.36,5.22,44],[-7.28,-6.74,2.315,.76,-11.56,4.47,57]);
  install('ST-04',owl,[4.585,-8.68,2.412,4,-9.1,4.53,53]);
  install('ST-05',owl,[-2.12,-10.731,1.65,-1.73,-13.633,1.783,48],[-5.56,-7.658,1.53,-6.36,-13.75,1.507,46]);
  install('ST-06',owl,[5.22,-10.35,1.56,5.85,-12.93,1.4,47]);
  install('ST-07',owl,[.27,-8.6,1.461,0,-12.02,1.499,49],[-2.89,-10.3,1.33,-.03,-12.28,1.454,49]);
  install('ST-08',owl,[-.246,-11.146,.989,.017,-12.213,1.028,37],[.644,-10.846,1.309,.263,-11.917,1.017,46]);
  install('ST-09',owl,[.745,-11.053,1.081,.52,-12.089,1.018,40]);
  install('ST-10',owl,[1.784,-10.313,1.159,.296,-12.12,1.486,53],[.183,-10.787,1.277,.239,-12,1.229,46]);
  install('ST-11',owl,[0,-10.35,1.56,0,-12,1.56,53]);
  install('ST-12',owl,[9.876,-12.21,1.39,9.05,-13.21,.889,59]);
  install('ST-13',owl,[-5.088,-11.312,1.09,-4.212,-12.96,.684,42]);
  install('ST-14',owl,[-2.9,-12.06,.56,-3.57,-12.958,.59,54]);
  install('ST-15',owl,[-5.23,-17.877,2.23,-7.24,-15.4,1.68,37],[4.167,-11.99,4.2,5.26,-14.4,4,32]);
  install('ST-16',owl,[-4.137,-9.95,2.231,-6.331,-13.39,1.763,56]);
  install('ST-17',owl,[3.426,-10.14,1.6,4.133,-13.462,1.593,54]);
  install('ST-18',owl,[-.948,-12.031,1.653,-1.611,-13.549,1.471,28],[1.94,-12.154,1.661,1.699,-13.648,1.418,31]);
  return poses;
}

const pose=(eye,target,fov=38)=>({eye,target,fov});
function vehicles() {
  const list=[];
  const front=pose([3.85,1.58,-4.91],[0,.64,0],32);
  const back=pose([-3.67,1.36,4.97],[0,.62,0],32);
  const profile=pose([5.65,.97,.19],[0,.67,0],32);
  for(const m of shapes){
    const large=m.kind===5, h=large?1.63:m.kind===4?1.07:.72;
    const k=large?1.68:m.kind===4?1.11:1;
    list.push({id:'TR-0'+(m.kind+1),name:['Liftback','Sedan','Taxi','Estate wagon','Courier van','Box truck'][m.kind],
      category:'Traffic',group:'Fleet',source:m.kind===5?'fleet/truck.ts':'fleet/body.ts',scene:'fleet',model:m.kind,
      views:[front,back,profile].map(v=>pose(v.eye.map(x=>x*k),[0,h,0],35))});
  }
  for (const [i,driver] of drivers.entries()) {
    list.push({id:'RV-0'+(i+1),name:driver.name+' / '+['Notchback','Hatchback','Estate','Targa','GT'][i],
      category:'Cars',group:'Orca 32T',source:'cars/rival.ts',scene:'rival',model:i,views:[front,back,profile]});
  }
  for(const [i,model] of models.entries()){
    const number=n=>String(10*i+n).padStart(2,'0');
    const car=(n,views,extra={})=>list.push({id:'CR-'+number(n),scene:'car',model:i,views,...extra});
    const z=i===1?1:-1, size=i===2?.847:1;
    car(1,[front,back,profile]);
    car(2,[pose([2.1,.46,-1.81*size],[.82,.34,-1.31*size],39),pose([-2.14,.45,1.72*size],[-.8,.34,1.3*size],39)]);
    car(3,[pose([1.15,.86,-3.18*size],[.54,.62,-2.06*size],40),pose([1.19,.82,3.25*size],[.56,.64,2.08*size],40)]);
    car(4,[pose([2.23,1.42,.74],[.68,.81,.12],39),pose([2.21,1.01,-1.4],[.63,.83,-.34],43)]);
    car(5,[back,front],{wear:true});
    car(6,[pose([.12,2.03,2.91*z*size],[0,.68,1.36*z*size],43),pose([1.27,1.87,1.72*z*size],[0,.69,1.31*z*size],48)],
      {name:'Engine bay',group:model.name,category:'Cars',source:'cars/motor-'+model.code+'.ts',hood:true});
    car(7,[pose([2.78,1.37,.96],[.61,.72,-.15],45),pose([1.33,1.19,.28],[.29,.77,-.49],58)],
      {name:'Driver door and jamb',group:model.name,category:'Cars',source:'cars/'+model.code+'-entry.ts',door:true});
    car(8,['touring','circuit','street','clean'].map(wing=>({
      ...pose([2.64,1.47,3.91*size],[0,.98,1.56*size],32),wing,location:'Rear aero · '+wing
    })),{name:'Rear aero options',group:model.name,category:'Cars',source:'cars/'+(i?model.code+'-':'')+'aero.ts'});
    car(9,['works','pinstripe','plain'].map((livery,j)=>({
      ...front,livery,rim:['dark','bronze','silver'][j],location:'Paint and rims · '+livery
    })),{name:'Liveries and wheel finishes',group:model.name,category:'Cars',source:'cars/finishes.ts'});
    const cockpit=(n,views,extra={})=>list.push({id:'CP-'+number(n),model:i,scene:'car',views,...extra});
    const [x,y,zWheel]=steeringCentres[i].toArray();
    cockpit(1,[pose([0,0,0],[0,-.211,-.784],69),pose([.04,-.08,-.129],[0,-.172,-.78],44)],{
      scene:'cockpit',description:'The first-person dashboard and instrument panel in a neutral setting. Mirror feeds are static.'
    });
    cockpit(2,[pose(i===2?[x,y+.174,zWheel+.214]:[x,y+.207,zWheel+.297],[x,y,zWheel],i===2?80:63)],{driver:true});
    cockpit(3,[pose(i===1?[.914,.958,.099]:[1.18,1.027,zWheel+.16],[x,.797,zWheel+.47],i===1?66:49)],{door:true});
  }
  for(const [i,actor] of cast.entries()){
    const k=actor.scale;
    const full=pose([.82,1.21,3.12],[0,.872*k,0],37);
    const face=pose([-.223,1.62*k,.741],[0,1.558*k,.027],35);
    list.push({id:'RG-0'+(i+1),scene:'regular',model:i,views:[full,face]});
  }
  for(const [id,model,view] of [
    [6,1,pose([.935,1.26,-1.49],[0,1.304,0],37)],
    [7,0,pose([.58,1.51,1.65],[0,1.336,.088],37)],
    [8,4,pose([.46,1.708,.693],[0,1.63,.037],31)],
    [9,3,pose([-.127,1.585,.683],[0,1.512,.064],34)],
  ]){
    list.push({id:'RG-0'+id,scene:'regular',model,views:[view]});
  }
  list.push({
    id:'UI-14',name:'Kogane Q6',group:'Handset',category:'Interface',scene:'phone',
    source:'identity/q6/index.ts',description:'Display shell, keypad, radio, hinge and rear camera. The menu uses a live overlay in place of the preview screen.',
    views:[{...pose([73,25,307],[0,0,4],36),open:1},
      {...pose([62,-19,165],[0,-42,6],36),open:0},
      {...pose([-184,50,148],[0,-34,29],36),open:.48},
      {...pose([65,4,-309],[0,0,0],36),open:1},
      {...pose([23,-17,83],[0,-36,9],39),open:1}]
  });
  return list;
}

export function survey(inventory,city,road) {
  const result=new Map();
  const add=row=>{
    const old=result.get(row.id);
    const merged={scene:'freeway',images:[],...old,...row};
    if(!merged.name||!merged.source)throw Error('Unknown ID '+row.id);
    result.set(row.id,merged);
  };
  for(const [rows,category] of [[city,'City'],[road,'Roadways']]){
    for(const {id,name,group,source,description,alt=[],...camera} of rows){
      add({id,name,group,category,source,description,views:[camera,...alt]});
    }
  }
  for(const row of inventory) {
    // Launch edition bridge IDs still resolve to the same bridge and notes.
    const rd=row.id.replace(/^BR-/,'RD-');
    if(rd!==row.id && result.has(rd))add({id:rd,alias:row.id,images:row.images});
    else add(row);
  }
  const equipment=['Air pump','Tyre trolley','Extinguisher','Ventilation plant','Service shutter','Shop entrance','Register and counter'];
  for(const [i,name] of equipment.entries())add({id:'ST-'+(i+12),name,category:'Stations',group:'Equipment',source:'freeway/stations/booth.ts'});
  for(const [id,views] of Object.entries(roadFurniture()))add({id,views});
  for(const row of vehicles())add(row);
  for(const row of passViews())add(row);
  for(const row of harbourViews())add(row);
  for(const row of result.values())for(const cam of row.views||[]){
    if(![...cam.eye,...cam.target,cam.fov].every(Number.isFinite))throw Error('Invalid camera '+row.id);
    if(/^CT-3[678]$|^MT-20$/.test(row.id)){
      cam.exposure=2.2;
      cam.location=(cam.location||'Coast')+' · raised exposure';
    }
    if(cam.link!=null)cam.location??=links[cam.link].name+' · '+Math.round(cam.s)+' m';
  }
  return [...result.values()];
}
