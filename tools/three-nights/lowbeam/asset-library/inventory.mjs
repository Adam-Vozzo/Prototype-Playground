// Each row is a stable subject. Images are ordered inspection views relative
// to lowbeam.local. A camera survey can replace a historical frame in place.
import { readdirSync } from 'node:fs';
import path from 'node:path';

const rows = [];
function set(category, group, prefix, folder, entries) {
  for (const [number, name, source, shots, description] of entries) {
    const id = prefix + '-' + String(number).padStart(2, '0');
    const images = shots.split(' ').filter(Boolean).map(shot => folder + '/' + shot + (/\.(webp|jpg|png)$/.test(shot) ? '' : '.jpg'));
    rows.push({ id, name, source, category, group, images, description });
  }
}

set('City', 'Road views', 'FW', 'freeway-city', [
  [1, 'Glass Mile', 'freeway/city/districts.ts', 'detailV5/2-1410 detailV5/2-1205 film02/2-1220'],
  [2, 'Signal Ridge terminal', 'freeway/city/port.ts', 'film04/6-1210--64-9-6--2--8-49 film03/6-1133--47-6-6--2--6-56'],
  [3, 'Lantern Strait carrier', 'freeway/city/carrier.ts', 'film04/21-1090--86-6-4--2--12-58 film02/21-789--29-4-4--1--3-52'],
  [4, 'Foundry bend', 'freeway/city/broadcast.ts', 'film01/1-198 detailV5/1-100 v3/1-180'],
  [5, 'Promenade wheel', 'freeway/city/port.ts', 'detailV5/49-120 detailV5/28-298 v3/49-75'],
  [6, 'Beacon Hill', 'freeway/city/beacons.ts', 'film04/15-328 detailV5/15-300 detailV5/15-510'],
  [7, 'Ferry Landing', 'freeway/city/transit.ts', 'film02/27-990--63-17-5--2--14-48 film01/27-910-0-5'],
  [8, 'Quay Line local', 'freeway/city/transit.ts', 'film02/29-650-18-1-1 v3/29-650-28-1-1 film01/29-480-0-1'],
  [9, 'Salt Market', 'freeway/city/fronts.ts', 'detailV5/8-1320 film04/8-1947'],
  [10, 'Tidal Flats', 'freeway/city/beacons.ts', 'film02/32-2560 detailV5/32-1530 coastV4/32-2680'],
  [11, 'Quay Line start', 'freeway/city/districts.ts', 'detailV5/0-0 detailV5/0-130 film01/0-340'],
  [12, 'Cape Zinc waterfront', 'freeway/city/coast.ts', 'detailV5/16-1790 film04/16-4095'],
]);

const crossings = ['Signal Ridge', 'High Channel', 'Longwater', 'Cape Zinc', 'Lantern Bridge', 'Channel Spur', 'Tidal Flats', 'Customs Cut', 'Zinc Inlet', 'Canal Road'];
set('Roadways', 'Crossing views', 'BR', 'freeway-bridges',
  ['ridge','high','water','zinc','strait','spur','tide','cut','inlet','canal'].map((key,i) =>
    [i+1, crossings[i], 'freeway/bridges/plan.ts', 'night01/'+key+' details01/'+key+i+' details01/'+key+(i+10)]));
set('Roadways', 'Driver views', 'RW', 'freeway-surface', [
  [1, 'Road deck and seams', 'freeway/surface/deck.ts', 'details1/deck joints2/joint joints2/under'],
  [2, 'Safety fence and posts', 'freeway/surface/sections.ts', 'details1/fence details1/post details1/mast'],
  [3, 'Lane split and merge', 'freeway/surface/paint.ts', 'joints2/gore joints2/left joints2/right joints2/merge'],
  [4, 'Wet and dry pavement', 'freeway/surface/paving.ts', 'controls3/wet controls3/dry'],
  [5, 'Kiln tunnel', 'freeway/surface/tunnels.ts', 'ducts3/kilnFront ducts3/kilnAisle ducts3/door ducts3/wall'],
  [6, 'Tunnel shell and ducts', 'freeway/surface/tunnels.ts', 'bore1/shell ducts3/cape ducts3/zinc bore1/under'],
  [7, 'Stacked carriageways', 'freeway/bridges/viaduct.ts', 'stacked1/quayOver stacked1/quayUnder stacked1/quayClose'],
  [8, 'Service apron', 'freeway/surface/forecourt.ts', 'service1/apron service1/turn service1/return'],
]);

set('Signs', 'Wayfinding', 'SG', 'freeway-signs', [
  [1, 'Fork gantry', 'freeway/signs/plates.ts', ''],
  [2, 'Advance diagram', 'freeway/signs/plates.ts', 'after/advance'],
  [3, 'Route confirmation', 'freeway/signs/plates.ts', 'after/entry'],
  [4, 'Kilometre marker', 'freeway/signs/plates.ts', 'after/km'],
  [5, 'Local destination', 'freeway/signs/plates.ts', 'guides/place'],
  [6, 'Merge warning', 'freeway/signs/plates.ts', 'after/rightNear guides/left guides/right'],
  [7, 'Bend chevrons', 'freeway/signs/plates.ts', 'guides/rightArc guides/chevrons velocity/chevrons'],
  [8, 'Fuel approach', 'freeway/signs/plates.ts', 'fuel/fuel5-0 fuel/fuelApproach8-1 fuelroad/ramp27'],
  [9, 'Gantry structure', 'freeway/signs/steel.ts', ''],
  [10, 'Sign lighting', 'freeway/signs/steel.ts', ''],
]);
for (const [kind, names] of [
  ['Toll', [[2,'East Gate'],[7,'West Gate'],[13,'Basin Gate'],[17,'South Gate']]],
  ['Sprint', [[1,'Foundry Mile'],[4,'Kiln Dash'],[8,'Tideway'],[12,'Breakwater'],[16,'Midnight Run'],[19,'Customs Cut']]],
]) {
  set('Gates', kind, 'GT', 'freeway-gates', names.map(([id, name]) => {
    const filename = name.toLowerCase().replace(' ', '-') + '-approach16';
    return [id, name, 'freeway/gates/rig.ts', 'network/'+filename+' portrait/'+filename];
  }));
}
set('Gates', 'Equipment', 'GE', 'freeway-gates', [
  [1, 'Contactless readers', 'freeway/gates/hardware.ts', 'detail/reader detail/toll detail/tollback detail/tolledge'],
  [2, 'Timing cameras', 'freeway/gates/hardware.ts', 'detail/camera detail/timer detail/timerback detail/timeredge'],
  [3, 'Extended arms', 'freeway/gates/rig.ts', 'span/arm span/reverse span/lamp'],
  [4, 'Legs and brackets', 'freeway/gates/rig.ts', 'detail/leg span/base detail/flag'],
]);
set('Stations', 'Forecourt', 'ST', 'freeway-gates', [
  [1, 'Service station', 'freeway/stations/index.ts', 'owlFinish/wide owlFinish/arrival owlFinish/back owlFinish/roof'],
  [2, 'Pylon sign', 'freeway/stations/print.ts', 'owlFinish/tower owlFinish/last'],
  [3, 'Canopy and fascia', 'freeway/stations/canopy.ts', 'owlClose3/canopy owlFinish/underside owlFinish/edge'],
  [4, 'Under-canopy lamps', 'freeway/stations/canopy.ts', 'owlClose3/lamp owlFinish/underside'],
  [5, 'Shopfront', 'freeway/stations/booth.ts', 'owlClose3/shop owlClose3/shutter'],
  [6, 'Drinks rack', 'freeway/stations/cooler.ts', 'owlClose3/rack'],
]);
set('Stations', 'Dispenser', 'ST', 'freeway-gates', [
  [7, 'Pump housing', 'freeway/stations/pump.ts', 'owlFinish/pump owlFinish/pumpedge owlClose3/cap'],
  [8, 'Fuel nozzle', 'freeway/stations/handles.ts', 'pumpProof/nozzle owlClose3/grip pumpProof/fuel-model'],
  [9, 'Service tool', 'freeway/stations/handles.ts', 'pumpProof/tool pumpProof/repair-model'],
  [10, 'Hoses and reels', 'freeway/stations/handles.ts', 'pumpProof/hose pumpProof/inside'],
  [11, 'Meter and ticket', 'freeway/stations/print.ts', 'pumpProof/square pumpProof/ticket pumpProof/dock'],
]);

set('Ridge', 'Village', 'MT', 'hamlet-resume', [
  [1,'Fishing village','ridge/hamlet/village.ts','installed/village installed/dock installed/pier'],
  [2,'Grocery and vending','ridge/hamlet/fixtures.ts','installed/grocery installed/vending verified/shop.png'],
  [3,'Inn','ridge/hamlet/inn.ts','release/inn release/innBack release/noren'],
  [4,'Mill','ridge/hamlet/mill.ts','installed/mill release/millBack verified/millReverse.png'],
  [5,'Ice works','ridge/hamlet/workyard.ts','release/ice verified/iceReverse.png'],
  [6,'Slipway and skiff','ridge/hamlet/slipway.ts','installed/launch verified/skiff.png installed/pier'],
  [7,'Old shrine','ridge/hamlet/shrine.ts','release/shrine installed/gate verified/gateReverse.png'],
  [8,'Mountain spring','ridge/hamlet/garden.ts','installed/spring verified/spring.png'],
  [9,'Tea house','ridge/hamlet/summit.ts','release/tea installed/teaBack release/kitchen release/drape'],
  [10,'Summit relay','ridge/hamlet/relay.ts','release/tower relay/mast relay/antenna relay/site'],
  [11,'Relay service hut','ridge/hamlet/relay.ts','release/hut release/service'],
  [12,'Finish line','ridge/hamlet/summit.ts','installed/finish verified/finish.png'],
]);

for (const [i,name] of ['Aster 26R','Ibis M36','Tobi 16T'].entries()) {
  const code=name.split(' ')[0].toLowerCase();
  const shots = (...views)=>views.map(v=>'grade02/'+code+'-'+v).join(' ');
  const base=i*10;
  set('Cars',name,'CR','coachwork-resume',[
    [base+1, name, 'cars/'+(i?code:'index')+'.ts',shots('stance','nose','tail','park','chase')],
    [base+2, 'Wheels and tyres', 'cars/wheels.ts',shots('wheel','foot','loaded')],
    [base+3, 'Lamp assemblies', 'cars/lamp-glass.ts',shots('frontlight','lamp','light')],
    [base+4, 'Glass and doors', 'cars/door-pull.ts',shots('glass','handle','lip')],
    [base+5, 'Paint and wear', 'cars/wear.ts',shots('finish0','finish1','finish2','scraped','fixed')],
  ]);
  set('Cockpit', name, 'CP', 'coachwork-resume', [
    [base+1, name+' interior', 'cockpit/index.ts', 'cut08/'+i+'-wide cut08/'+i+'-near cut08/'+i+'-seat'],
    [base+2, 'Steering and hands', 'cars/steering.ts','handwheel01/'+i+'-hands-lock handwheel01/'+i+'-hands-fast handwheel01/'+i+'-cabin-lock'],
    [base+3, 'Seat and cabin', 'cars/seat.ts','seat02/'+i+'-profile seat02/'+i+'-above seat02/'+i+'-other'],
  ]);
}
set('Interface','Driving','UI','instruments',[
  [1,'Instrument cluster','instruments/cluster.ts','fit4/unitMain fit4/unitPhone check-hidpi/unitSmall'],
  [2,'Timing and rivals','instruments/timing.ts','final/statusRace fit4/dashHot fit4/launch'],
  [3,'Service display','instruments/service.ts','fuel/serviceMain fuel/serviceAt fuel/serviceThin'],
  [4,'Navigation unit','instruments/map.ts','final/navPad final/dirtyPhone'],
]);
set('Interface','Map','UI','navigation-map',[
  [5,'Network and destination','freeway/map/index.ts','final-map.png final-junction.png final-sprint.png final-pad.png'],
  [6,'Service map','freeway/map/controls.ts','gas.png gas-filter.png gas-phone.png'],
]);
set('Interface','Menus','UI','phone/red2',[
  [7,'Home screen','identity/handset.ts','home1440 home390 home844'],
  [8,'Crew roster','identity/crew.ts','list1440 list390'],
  [9,'Workshop controls','identity/garage.ts','tune1440 tune390'],
  [10,'Frequency','air-menu.ts','frequency1440 frequency390'],
  [11,'Mountain pass','ridge/menu.ts','pass1440 pass390'],
  [12,'Results','menu.ts','result1440 result390'],
  [13,'Settings and help','menu.ts','settings1440 help1440 pause1440'],
]);

const capitalize = word=>word[0].toUpperCase()+word.slice(1);
export function media(src) {
  const files = readdirSync(src,{recursive:true}).map(file=>file.replaceAll('\\','/')).filter(file=>/\.(svg|webp|jpg|png|wav|mp3|glb|gltf)$/i.test(file)).sort();
  return files.map(file=>{
    const ext=path.extname(file), base=path.basename(file,ext);
    const audio=/^\.(mp3|wav)$/.test(ext);
    const group=audio?'Audio':ext==='.svg'?'Graphics':file.startsWith('identity/')?'Portraits':file.includes('/')?capitalize(file.split('/')[0]):'Environment';
    const id='FILE-'+file.replace(/[^a-z0-9]+/gi,'-').toUpperCase();
    const name=base.split('-').map(capitalize).join(' ');
    return {id,name,source:file,category:'Source files',group,images:audio?[]:['../src/prototypes/lowbeam/'+file],audio,kind:'file'};
  });
}
export default rows;
