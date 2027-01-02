// Matched views through the actual Lowbeam renderer. This is an isolated,
// muted studio session. No screenshots or controls ship inside the game.
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const folder=process.argv[2]||'road-review';
if(!/^[\w-]+$/.test(folder))throw Error('Specify a folder name');
const dir='lowbeam.local/'+folder;
await mkdir(dir,{recursive:true});
const report={errors:[],poses:[],mounts:[]};
const browser=await chromium.launch({headless:true,channel:'chromium',
 args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--mute-audio']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
page.setDefaultTimeout(240000);
const error=x=>{report.errors.push(String(x).slice(-1500));console.log(report.errors.at(-1));};
page.on('pageerror',e=>error(e.stack??e.message));
page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|shader error/i.test(m.text()))error(m.text())});
const images=[];
const view=(name,link,s,cam=0,x=-2.4,rest={})=>images.push({name,link,s,cam,x,...rest});
const port=(name,s,cam=0,x=0,rest={})=>view(name,-1,s,cam,x,rest);
const eye=(name,s,at,aim,fov)=>port(name,s,0,0,{eye:{at,aim,fov}});
const rush={speed:74},burst={...rush,boost:1,kick:.68};
for(const [id,cam] of ['chase','low','cabin','bumper'].entries()){
 for(const [s,label] of [[48,'shops'],[483,'split'],[736,'bend']]){
   const link=s>620?1:0,station=s>620?s-620:s;
   // At the seam our lane becomes the centre of the split deck.
   const x=link===1?0:-2.4;
   view(cam+'-'+label,link,station,id,x,rush);
   view(cam+'-'+label+'-boost',link,station,id,x,burst);
 }
}
for(const s of [0,47,48,79,110,136,265,430,535]){
 for(const cam of [0,2])view('live-'+(cam?'cabin':'chase')+'-'+s,0,s,cam,-2.4,{run:true});
}
view('bay-open-seat',0,91,2,-10.55,{speed:6,door:1});
view('bay-approach',0,47,0,-2.4,{speed:18});
view('bay-open',0,91,0,-10.55,{speed:6,door:1});
view('bay-interior',0,120,0,-10.55,{speed:3,door:1});
view('overlook-door',29,1100,0,-10.55,{speed:5,door:1});
view('overlook-interior',29,1129,0,-10.55,{speed:2,door:1});
for(const [i,name] of ['aster','ibis','tobi'].entries()){
 const spot=37;
 for(const reverse of [false,true])view(name+'-tail-'+(reverse?'R':'D'),spot,902,1,-9.2,{car:i,speed:0,reverse});
}
for(const wet of [0,.79])for(const brake of [0,1]){
 view('contact-'+wet+'-'+brake,0,79,0,-2.4,{speed:12,wet,brake});
}
view('reverse-aim',0,262,0,-1.2,{speed:4,reverse:true,rear:true,yaw:.57});
view('rolling',0,265,0,-2.4,{speed:74,motion:0});
view('rolling-motion',0,265,0,-2.4,rush);
view('rolling-boost',0,265,0,-2.4,burst);
view('oncoming',54,83,1,-2.4,{speed:52});
view('wide-lantern',21,535,0,-2.4,{speed:51});
view('zinc',16,4010,0,-2.4,{speed:39});
view('north-coast',15,330,0,-2.4,{speed:39});
for(const s of [1876,1955,2199])view('tunnel-'+s,4,s,0,-2.4,{speed:36});
for(const s of [4525,4630,6815,6860])port('freight-'+s,s,0,-3.65);
eye('quay-crossing',58,[-26,-4.3,-11],[-56,-7.2,-65],49);
eye('quay-crossing-west',58,[-26,-4.3,-11],[-83,-4,-65],55);
eye('freight-south',4630,[1505,7,309],[1359,1,467],53);
for(const s of [4909,4916,2893,2900])port('signals-chase-'+s,s);
for(const [s,x] of [[4909,0],[4913,-3.65],[2897,3.65]])port('signals-hood-'+s,s,3,x);
for(const clock of [0,.849])port('train-harbour-'+clock,5660,2,-3.65,{clock});
for(const clock of [1,1.05,1.849])view('train-approach-'+clock,29,650,0,-2.4,{clock,orbit:[18,6,4,-2,-12,49]});
view('anchorage',21,1090,0,-2.4,{clock:6,orbit:[-86,6,4,-2,-12,58]});

try{
 const path=process.argv[3]||'lowbeam.local/studio/index.html';
 await page.goto(pathToFileURL(path).href+'?showroom');
 await page.waitForFunction(()=>!!window.__lowbeam);
 await page.evaluate(async()=>{
   const g=window.__lowbeam,w=g.world;
   await w.prepareNetwork();
   g.launch('cruise');
   g.invoke('pause');
   const base=g.drive();
   const trip=w.network.createTrip(base.profile);
   const el=w.renderer.domElement;
   const plane=new w.camera.constructor(48,16/9,.18,3200);
   // Roll one traffic seed from the lights. Re-spawning traffic at each
   // view would change the gaps, especially the courier in the right lane.
   const run=new base.constructor(structuredClone(base.profile),0,'cruise');
   const leg=w.network.createTrip(run.profile);
   leg.start(run);run.begin();
   window.shot=(row)=>{
     const {name,s,x,link,cam,car=0,wet=.79,clock=6,motion=1,reverse=false,brake=0,speed=28,yaw=0,boost=0,kick=0}=row;
     const d=row.run?run:new base.constructor({...base.profile,car},0,'cruise');
     if(row.run){
       let i=0;
       while(leg.s<s&&i++<6000)d.step({gas:1,steer:0,brake:0,hand:false,boost:false,wet});
       if(leg.link.id!==0||leg.s<s||d.impacts||d.bump)throw Error('Launch lost its gap at '+name);
       row.station=leg.s;row.elapsed=d.clock;row.speed=d.speed;
       row.cars=d.vehicles.filter(v=>Math.abs(v.s-d.s)<150).map(v=>[v.id,v.kind,v.s-d.s,v.x]);
     }else{
       d.s=s;d.x=x;d.clock=clock;d.speed=speed;d.time=clock;
     }
     if(link>=0&&!row.run){
       const f=new trip.constructor(trip.links,link,d.profile,951);
       f.s=s;f.start(d);d.x=x;f.sync(d);
       if(row.door){
         f.visit.inside=true;f.visit.alongside=true;f.visit.shutter=1;
         f.visit.blocked=false;d.s=f.s=s;
       }
       f.flow.spawn({link:f.link,s,x,speed:reverse?-speed:speed});
       f.traffic(d,0);
     }
     Object.assign(g.opt,{quality:1,cam,motion,exposure:.85,bloom:.71,wet});
     if(d.x<d.leftLimit||d.x>d.rightLimit)throw Error(name+' outside rails at '+[d.leftLimit,d.x,d.rightLimit]);
     if(!row.run)Object.assign(d,{speed,brake,yaw,lateral:(reverse?1:-1)*speed*Math.sin(yaw),reverse,
       gear:reverse?1:speed>69?6:speed>52?5:speed>39?4:speed>26?3:speed>16?2:1,
       gas:speed?.83:0,revs:speed?5800:930,push:boost,boostEnvelope:boost,boostKick:kick});
     if(!row.run)d.begin();
     let eye=row.eye;
     if(row.orbit){
       const [angle,back,high,cross,tilt,fov]=row.orbit,frame=d.road.frame(s);
       const a=angle*Math.PI/180,b=tilt*Math.PI/180;
       const at=d.road.at(s,x).addScaledVector(frame.r,cross).addScaledVector(frame.f,-back);
       at.y+=high;
       const target=at.clone().addScaledVector(frame.f,Math.cos(a)).addScaledVector(frame.r,Math.sin(a));
       target.y=at.y+Math.tan(b);
       eye={at:at.toArray(),aim:target.toArray(),fov};
     }
     const photo=eye?{compose:()=>{plane.position.fromArray(eye.at);plane.lookAt(...eye.aim);
         plane.fov=eye.fov;plane.updateProjectionMatrix();plane.updateMatrixWorld();return plane;},
         occluded:()=>false,lens:()=>undefined,shutter:0}:undefined;
     w.render(d,0,false,false,undefined,false,photo,false,!!row.rear);
     const lens=eye?plane:w.camera,info=w.renderer.info.render;
     const origin=w.hero.root.position;
     const mount=lens.position.clone().sub(origin).applyQuaternion(w.hero.root.quaternion.clone().invert());
     const ray=lens.getWorldDirection(origin.clone()).applyQuaternion(w.hero.root.quaternion.clone().invert());
     const data=el.toDataURL('image/jpeg',.959).split(',')[1];
     return {row,eye:lens.position.toArray(),mount:mount.toArray(),ray:ray.toArray(),
       fov:lens.fov,draws:info.calls,triangles:info.triangles,width:el.width,height:el.height,data};
   };
 });
 console.log('Network ready');
 for(const row of images){
   const {data,...pose}=await page.evaluate(data=>window.shot(data),row);
   assert.ok(data&&data.length>5500,row.name);
   report.poses.push(pose);
   await writeFile(dir+'/'+row.name+'.jpg',Buffer.from(data,'base64'));
   if(report.poses.length%8===0)console.log('Rendered',report.poses.length,row.name);
   if(report.errors.length)throw Error('Rendering failed at '+row.name);
 }
 for(const camera of ['cabin','bumper']){
   const rows=report.poses.filter(i=>i.row.name.startsWith(camera+'-'));
   const ref=rows[0];
   const max=(k)=>Math.max(...rows.map(r=>Math.hypot(...r[k].map((x,i)=>x-ref[k][i]))));
   report.mounts.push({camera,frames:rows.length,eyeDrift:max('mount'),axisDrift:max('ray'),fovRange:Math.max(...rows.map(r=>Math.abs(r.fov-ref.fov)))});
   assert.ok(max('mount')<.00001&&max('ray')<.00001,camera);
   assert.ok(rows.every(r=>r.fov===ref.fov));
 }
 console.log(JSON.stringify(report.mounts));
 assert.deepEqual(report.errors,[]);
}catch(e){
 error(e.stack);process.exitCode=1;
}finally{
 await writeFile(dir+'/review.json',JSON.stringify(report,null,2));await browser.close();
}
