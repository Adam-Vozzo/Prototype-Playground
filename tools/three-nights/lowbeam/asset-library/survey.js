// Cameras refer to real link stations. For local offsets the positive axes
// are distance along the road, right across the road and height above it.
import { passViews } from './pass.js';
import { harbourViews } from './harbour.js';
import { allLinks as links, links as firstDirection } from '../../../../src/prototypes/lowbeam/freeway/layout/index.ts';
import { sites } from '../../../../src/prototypes/lowbeam/freeway/signs/plan.ts';
import { places, returnPlaces } from '../../../../src/prototypes/lowbeam/freeway/navigation.ts';
import { allFuelSites, fuelSites, placeSites } from '../../../../src/prototypes/lowbeam/freeway/service-sites.ts';
import { drivers } from '../../../../src/prototypes/lowbeam/drive.ts';
import { models } from '../../../../src/prototypes/lowbeam/chassis.ts';
import { steeringCentres } from '../../../../src/prototypes/lowbeam/cars/steering.ts';
import { cast } from '../../../../src/prototypes/lowbeam/regulars/cut.ts';
import { shapes } from '../../../../src/prototypes/lowbeam/fleet/dimensions.ts';

const address=(link,s)=>link.name+(link.id>=firstDirection.length?' · return':'')+' · '+Math.round(s)+' m';

function camera(place, values) {
  const [distance,x,h,target,tx,ty,fov=48] = values;
  const link = links[place.link];
  const s=place.s+distance;
  if(s<0 || s>link.length)throw Error('Camera off '+link.name+' at '+s);
  return {eye:link.at(s,x,h).toArray(),target:link.at(place.s+target,tx,ty).toArray(),
    link:link.id,s,x,fov,location:address(link,s)};
}

export function roadsideViews() {
  const list=[];
  const stops=placeSites.filter(p=>p.kind==='rest'||p.kind==='vista');
  function stop(id,name,file,front,close,description) {
    const p=stops.find(p=>p.id===id);
    const back=stops.find(q=>q.name===p.name&&q.id!==id);
    const opposite=id===5?[6.81,-4.18,2.32,1.216,-13.789,2.498,36]:
      id===9?[7.68,-5.98,2.38,1.196,-13.79,1.93,35]:[8.12,-7.24,2.09,.84,-13.67,1.56,32];
    const views=[camera(p,front),camera(p,close),camera(back,opposite)];
    if(id===3)views.push(camera(p,[2.992,-12.733,1.822,1.523,-14.588,1.589,42]));
    list.push({id:'PA-'+String(id).padStart(2,'0'),name:p.name+' / '+name,category:'Waysides',
      group:p.kind==='rest'?'Rest stops':'Lookouts',description,source:'freeway/waysides/'+file+'.ts',views});
  }
  stop(3,'Ramen counter','ramen',[-1.68,-6.98,1.63,0,-13.6,1.47,35],[-.36,-11.45,1.48,-.65,-13.25,1.33,42],
    'Ember Ramen. Lanterns, counter stools, bowls, chopsticks and a stockpot beneath the extractor.');
  stop(6,'Produce stall','market',[-2.67,-5.29,1.977,.07,-13.52,1.615,36],[-1.618,-11.254,1.706,-.144,-13.29,1.264,41],
    'Striped awning, fruit crates and prices. The cart waits at the far end of the market stall.');
  stop(10,'Vending shelter','vending',[2.64,-7.55,1.584,0,-13.23,1.596,36],[1.936,-11.72,1.432,.575,-13.816,1.311,35],
    'A bank of four hot and cold drink machines with coin slots, delivery hatches, recycling bins and picnic tables.');
  stop(14,'Ticket office','landing',[-4.78,-5.68,2.108,.047,-13.36,1.584,32],[-2.62,-10,1.396,-1.85,-13.15,1.778,48],
    'Sailing board, clock, ticket slot, covered gangway, life rings and mooring ropes.');
  stop(20,'Tackle shop','tackle',[4.294,-4.138,1.811,.17,-13.116,1.55,33],[4.343,-11.527,1.17,3.487,-13.45,1.238,44],
    'Fishing tackle counter. Jigs, floats, rods, reels, bait chest and two landing nets.');
  stop(5,'Signal mast','lookout',[5.786,-2.594,2.316,1.327,-13.714,2.464,33],[4.06,-9.543,3.121,5.223,-13.95,3.488,44],
    'Maritime signal flags, halyards, rigging and navigation lamps above the chart and viewer.');
  stop(9,'Pilot light','lookout',[6.363,-5.124,1.893,1.504,-13.953,1.965,32],[6.094,-10.457,1.844,4.953,-13.956,2.46,48],
    'A small striped lighthouse with a caged lantern and stepped steel foot.');
  stop(11,'Lantern walk','lookout',[-1.87,-3.56,2.134,-.092,-13.65,1.882,39],[-5.454,-11.68,2.142,-3.32,-13.634,2.718,42],
    'Eleven ribbed paper lanterns hang between the timber brackets above the viewing deck.');
  stop(18,'Bird hide','lookout',[5.62,-5.45,1.67,1.157,-13.743,1.43,37],[6.577,-10.037,1.392,4.997,-13.929,1.391,43],
    'A timber observation blind with an open slot, a shelf and a reed planter.');
  function part(id,name,site,file,...angles){
    const p=stops.find(p=>p.id===site);
    list.push({id:'PA-'+id,name,category:'Waysides',group:'Equipment',source:'freeway/waysides/'+file+'.ts',
      views:angles.map(v=>camera(p,v))});
  }
  part(21,'Binocular viewer',9,'instruments',[-.353,-13.218,1.801,0,-14.375,1.734,34],[.953,-15.46,1.893,.006,-14.379,1.578,40]);
  part(22,'Compass rose',11,'instruments',[2.702,-12.833,1.96,2.576,-13.273,1.112,59],[2.074,-11.39,1.265,2.54,-13.269,.686,42]);
  part(23,'Panorama charts',5,'instruments',[-2.743,-12.082,1.644,-3.125,-14.219,1.507,44]);
  part(24,'Railing, bench and pier lamp',5,'terrace',[-6.318,-15.026,1.875,-5.194,-13.281,.794,46],[-5.346,-11.98,3.176,-7.027,-14.104,3.645,41]);
  part(25,'Illuminated entrance blade',3,'terrace',[-11.063,-11.74,1.994,-8.632,-13.33,2.777,35]);
  return list;
}

// Bay 06 and Overlook 07 share the Waysides collection. Keep their current
// drive-through buildings separate from the workshop and meet archives.
function buildings() {
  const list=[];
  function add(id,name,file,...angles){
    const garage=id.startsWith('FG');
    const [stop,back]=placeSites.filter(p=>p.kind===(garage?'garage':'meet'));
    const views=angles.map(angle=>{
      const pose=camera(angle[8]?back:stop,angle);
      if(garage)pose.shutter=angle[7]??1;
      return pose;
    });
    const dir=garage?'workshop':'overlook';
    list.push({id,name,category:'Waysides',group:stop.name,source:'freeway/'+dir+'/'+file+'.ts',views});
  }
  // Distance, lateral position and height at the eye and at the target,
  // then vertical FOV, shutter opening and the return carriageway flag.
  add('FG-01','Bay 06 / Drive-through workshop','hall',
    [-33,-8.4,1.41,-20,-10.65,2.8,41,0],
    [-17,-10.55,2.19,2,-10.55,.62,55],
    [33,-6.85,1.43,20.5,-10.55,2.8,43,.32,true]);
  add('FG-02','Roller shutters and guide rails','shutter',
    [-30,-10.44,1.19,-20.5,-10.7,2.78,45,.49],
    [-17.22,-13.99,1.49,-20.49,-12.813,4.82,52,.75],
    [-21.705,-13.91,1.43,-20.54,-14.82,1.94,62,.31]);
  add('FG-03','Workbench and tool rack','equipment',[5,-12.38,1.49,7.5,-15.1,1.54,56]);
  add('FG-04','Hose reel and air wrench','equipment',[-7.18,-13.11,1.47,-7.54,-15.1,1.71,60]);
  add('FG-05','Oil and parts stock','equipment',[12.84,-12.77,1.51,12.48,-15.15,1.46,60]);
  add('FG-06','Wheel and tyre racks','equipment',[-12.49,-12.57,1.55,-12.46,-15.12,1.69,61]);
  add('FG-07','Service wall and lockers','equipment',
    [-3.71,-11.06,1.32,-1.86,-15.16,2.09,52],[4,-8.62,1.73,.12,-14.5,2.05,56]);
  add('FG-08','Roof, lighting and street side','hall',
    [-25,11,16,-1,-10.55,3,46],[-2.11,-9.02,1.53,-2.27,-12.32,4.72,47],
    [-.39,-10.2,1.48,1.9,-6.16,1.654,55,1,true]);
  add('FO-01','Overlook 07 / Meet deck','deck',
    [-34.1,-9.13,1.78,-18.28,-10.65,3.69,45],
    [-15,-10.52,2.35,8,-10.65,1.66,53],
    [34.55,-9.05,1.76,18.18,-10.67,3.71,46,null,true]);
  add('FO-02','Night permits and call box','window',
    [6.31,-10.66,1.55,1,-13.68,1.53,44],[-5.71,-11.51,1.51,-3.33,-14.89,1.64,42],
    [-.2,-11.47,1.43,.52,-14.89,1.37,47]);
  add('FO-03','Radio studio','terrace',[-8,-6.17,7.31,-1.2,-12.44,6.91,46]);
  add('FO-04','Upper parking and meet cars','index',
    [-24.75,-2.23,10.12,-10.72,-9.91,5.68,46],[-17.61,-12.39,6.74,-12.1,-8.87,5.92,44],
    [-19,-.7,11.1,-5,-10.1,5.98,45]);
  add('FO-05','Structural steel and lighting','deck',
    [-12.2,-12.4,1.58,-10,-14.71,3.78,56],[-10.44,-9.11,1.52,-6.06,-10.64,4.45,49]);
  add('FO-06','Kerbs and pier guards','deck',
    [-21.27,-7.93,.51,-19.94,-6.34,.58,48],[-16.59,-4.45,1.23,-10.13,-7.67,2.21,56,null,true]);
  return list;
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
  install('SG-09',fork,[9,3.35,2.1,0,0,6.96,52],[-.95,7.95,6.24,.25,3.8,7.61,61],[1.45,7.05,-.45,-.06,5.37,.65,44]);
  install('SG-10',fork,[-3,2.24,6.6,-1.14,1.125,5.96,35],[-2.08,.791,7.02,-1.142,1.125,5.923,36],[-1.42,2.12,1.02,.2,2.17,6.63,47]);
  const events=places.filter(v=>v.kind==='toll'||v.kind==='sprint');
  for(const place of events) {
    const id='GT-'+String(place.id).padStart(2,'0');
    install(id,place,[place.id===16?-18:-13,-1,2.08,0,0,5.2,39],[9,1.2,2,0,0,6.1,50]);
    if([1,2,16].includes(place.id)){
      const back=returnPlaces.find(p=>p.name===place.name&&p.kind===place.kind);
      poses[id].push(camera(back,[-18,-2.32,1.78,0,0,4.96,36]));
    }
  }
  const byId=id=>events.find(v=>v.id===id);
  install('GE-01',byId(2),[-2.3,-2.7,2.9,.13,-2.4,6.02,46],[-3.82,-7.09,5.91,.5,-3.65,7.2,46]);
  install('GE-02',byId(1),[-1.63,-2.18,4.53,.01,-2.43,6.07,46],[-3.42,7.19,5.31,.22,2.35,7.25,46]);
  install('GE-03',byId(16),[-1.24,.95,4.2,1.4,2.61,6.17,47],[-3.14,8.22,6.45,1.77,4.23,6.72,66]);
  install('GE-04',byId(2),[1.4,-7.06,-.5,.64,-5.42,.58,52]);
  const owl=fuelSites[0];
  const opposite=allFuelSites.find(s=>s.name===owl.name&&s.link!==owl.link);
  const deliveries=[owl,fuelSites[1],fuelSites[5]];
  install('ST-01',owl,[-15.12,4.63,2.08,-1.62,-11.85,2.65,42],[-21,-1,15.7,-1,-11.34,3.37,52],[11.3,-23.8,2,-1,-15.31,2.94,49]);
  poses['ST-01'].push(camera(opposite,[-22,-7.2,2.2,-.28,-10.8,2.8,39]));
  install('ST-02',owl,[-44,-8.16,1.88,-34,-13.58,3.368,45]);
  install('ST-03',owl,[10.49,-4.78,2.08,12.39,-9.36,5.22,44],[-7.28,-6.74,2.315,.76,-11.56,4.47,57]);
  install('ST-04',owl,[4.585,-8.68,2.412,4,-9.1,4.53,53]);
  install('ST-05',owl,[-2.12,-10.731,1.65,-1.73,-13.633,1.783,48],[-5.56,-7.658,1.53,-6.36,-13.75,1.507,46]);
  poses['ST-06']=deliveries.map(p=>camera(p,[5.22,-10.35,1.56,5.85,-12.93,1.4,47]));
  poses['ST-19']=deliveries.map(p=>camera(p,[-5.382,-11.42,1.641,-5.012,-13.351,1.462,35]));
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
    const dashboard=i===0?[
      pose([0,.011,.054],[-.114,-.283,-.521],46),
      pose([.016,-.079,-.131],[-.047,-.252,-.624],34),
      pose([-.242,-.219,-.286],[-.354,-.328,-.559],37),
      pose([-.325,-.305,-.491],[-.347,-.32,-.565],80),
    ]:[pose([0,0,0],[0,-.211,-.784],69),pose([.04,-.08,-.129],[0,-.172,-.78],44)];
    cockpit(1,dashboard,{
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
  for(const [i,name] of equipment.entries()){
    const file=i>=5?'counter':'booth';
    add({id:'ST-'+(i+12),name,category:'Stations',group:'Equipment',source:'freeway/stations/'+file+'.ts'});
  }
  add({id:'ST-19',name:'Parts suppliers',category:'Stations',group:'Equipment',
    source:'freeway/stations/booth.ts',description:'Tyres, oil and filters. These three marques also appear on the canopy ends.'});
  for(const [id,views] of Object.entries(roadFurniture()))add({id,views});
  for(const row of roadsideViews())add(row);
  for(const row of buildings())add(row);
  for(const row of vehicles())add(row);
  for(const row of passViews())add(row);
  for(const row of harbourViews())add(row);
  for(const row of result.values())for(const cam of row.views||[]){
    if(![...cam.eye,...cam.target,cam.fov].every(Number.isFinite))throw Error('Invalid camera '+row.id);
    if(/^CT-3[678]$|^MT-20$/.test(row.id)){
      cam.exposure=2.2;
      cam.location=(cam.location||'Coast')+' · raised exposure';
    }
    if(cam.link!=null)cam.location??=address(links[cam.link],cam.s);
  }
  return [...result.values()];
}
