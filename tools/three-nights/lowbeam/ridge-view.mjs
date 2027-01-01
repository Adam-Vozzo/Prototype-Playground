// Fixed-camera pass studies from the offline Studio edition, no paint-over.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const folder='lowbeam.local/ridge/'+(process.argv[2]||'alpha');
const views=[
 ['brake',902,0,0],['chicane',3460,3,38],['haze',3662,0,50,'down'],['woods',5345,0,49],['bay',269,1,52],
 ['bays',119,0,42],['board',1389,0,52],['early',1450,0,52],['apex',1576,0,36],['hard',4046,2,28],
 ['inward',1622,0,33,'down'],['split',2976,0,56],['last',5951,0,53],['timing',5982,0,48],['gateBack',15,0,48,'down'],
 ['grid',0,0,0],['sail',350,1,48],['mill',625,0,47],['town',876,2,39],['steps',1290,3,45],
 ['climb',1515,0,35],['switch',1625,1,32],['east',1740,0,48],['fly',2080,0,50],
 ['hairpin',2210,2,34],['gorge',2780,0,54],['kite',2860,0,51],['truss',2963,2,55],
 ['mouth',2880,0,54],['gate',2887,0,54],['deck',2924,0,52],['look',3020,0,54],['riser',3117,0,56,'down'],
 ['cross',3050,0,62],['mist',3400,0,39],['toward',3725,1,51],['fold',4025,2,39],
 ['bluff',4210,0,49],['corner',4361,3,31],['old',4940,0,43],['red',5212,2,42],
 ['dawn',5640,0,51],['crest',5720,1,49],['point',5880,0,56],['finish',5964,2,55],
 ['ascend',5704,0,0,'park'],['descend',6000,0,0,'other'],['pointDown',5920,0,49,'down'],
 ['millDown',923,3,34,'down'],['return',3070,0,65,'down'],['tall',2884,0,60,'rear']
];
const phone=process.argv.includes('--phone'),tags=process.argv.slice(3).filter(s=>!s.startsWith('-'));
const stats={errors:[],views:[],warn:[]};
await mkdir(folder,{recursive:true});
const b=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const p=await b.newPage({viewport:phone?{width:390,height:844}:{width:1280,height:720}});
p.setDefaultTimeout(53000);
p.on('pageerror',e=>stats.errors.push(e.stack?.slice(0,1700)||e.message));
p.on('request',r=>{if(r.url().startsWith('http'))stats.errors.push(r.url().slice(0,185))});
p.on('console',m=>{if(m.type()==='error')stats.errors.push(m.text().slice(0,1700));else if(m.type()==='warning'&&stats.warn.length<4)stats.warn.push(m.text().slice(0,225))});
try{
 await p.goto(pathToFileURL('lowbeam.local/studio/index.html').href+'?preload');
 await p.waitForFunction(()=>window.__lowbeam&&!document.querySelector('.lb-inlet'));
 const options={quality:process.argv.includes('--fast')?0:process.argv.includes('--ultra')?2:1,wet:process.argv.includes('--rain')?1:process.argv.includes('--dry')?.08:.79};
 stats.ms=await p.evaluate(async v=>{
   const start=performance.now(),g=window.__lowbeam;
   Object.assign(g.opt,v);
   await g.world.preparePass();
   return performance.now()-start;
 },options);
 for(const a of views){
   if(tags.length&&!tags.includes(a[0]))continue;
   const {image,before,...result}=await p.evaluate(([[name,s,pose,speed,mode],compare])=>{
     const g=window.__lowbeam,world=g.world;
     const down=mode==='down'||mode==='other',park=mode==='park'||mode==='other';
     if(!g.drive().rally||!!g.drive().id!==down)g.launch('ridge',Number(down));
     const d=g.drive().snapshot();
     d.clock=20;d.s=down?6000-s:s;d.speed=speed;d.time=s/44;d.x=park?0:-1.81;
     d.brake=0;d.countdown=0;d.revs=5147;d.gear=4;g.opt.cam=pose;
     let before;
     if(compare){
       const screen=world.pass.glaze,draw=screen.draw;
       screen.draw=undefined;
       try{
         world.render(d,0,park,false,undefined,false,undefined,false,mode==='rear');
         before=world.renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1];
       }finally{screen.draw=draw;}
     }
     const start=performance.now();
     world.render(d,0,park,false,undefined,false,undefined,false,mode==='rear');
     const info=world.renderer.info,gl=world.renderer.getContext();
     return {name,s,pose,before,calls:info.render.calls,triangles:info.render.triangles,ms:performance.now()-start,gl:gl.getError(),image:world.renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1]};
   },[a,process.argv.includes('--compare')]);
   stats.views.push(result);
   if(before)await writeFile(folder+'/'+a[0]+'-before.jpg',Buffer.from(before,'base64'));
   await writeFile(folder+'/'+a[0]+'.jpg',Buffer.from(image,'base64'));
   if(stats.errors.length)break;
 }
 console.log(stats.ms,'ms, first',stats.views[0],stats.views.length,'views, peak',Math.max(...stats.views.map(v=>v.triangles)),'triangles',stats.warn);
 if(stats.errors.length)console.log(stats.errors.slice(0,2));
 assert.ok(stats.views.every(r=>!r.gl));assert.equal(stats.errors.length,0);
}finally{
 await writeFile(folder+'/views.json',JSON.stringify(stats,null,2));await b.close();
}
