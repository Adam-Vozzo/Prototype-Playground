// Paired engine captures. Change one renderer input at a time.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const folder='lowbeam.local/shutter/'+(process.argv[2]||'a');
const stats={errors:[],views:[]};
await mkdir(folder,{recursive:true});
const b=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const p=await b.newPage({viewport:{width:1280,height:720}});
p.on('pageerror',e=>stats.errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')stats.errors.push(m.text().slice(0,1800));});
try{
 await p.goto(pathToFileURL('lowbeam.local/studio/index.html').href);
 await p.waitForFunction(()=>!!window.__lowbeam);
 const views=[
   ['open',642,0,69,8,21,0],
   ['pace',1106,0,65,2.2,65,2],
   ['gantry',1557,1,71,11.9,21,5],
   ['tile',3348,0,71,4,20,5],
   ['sodium',5010,1,59,2.5,33,0],
   ['high',4511,0,76,13.4,17,3,2],
   ['cabin',2410,2,75,6.5,23,4],
   ['drops',1734,2,64,4.3,19,5,1,1],
   ['bumper',1702,3,65,7,25,1],
   ['fast',1612,0,62,5,17,5,0],
   ['still',200,0,0,9,15,0],
 ];
 await p.evaluate(()=>{
   const g=window.__lowbeam,f=g.world.film,draw=f.draw;
   f.draw=(s,v,shot)=>draw(s,v,window.baseline?{...shot,travel:undefined}:shot);
   window.showStudy=([name,s,cam,speed,z,v,kind,quality=1,wet=.83])=>{
     g.launch('duel',0);
     const d=g.drive(),world=g.world;
     g.opt.cam=cam;g.opt.wet=wet;g.opt.quality=quality;
     d.s=s;d.x=-1.78;d.speed=speed;d.clock=36.5;d.time=21;d.gear=5;d.revs=6588;
     d.rivalS=s+41;d.rivalX=-3.65;d.rivalSpeed=51;
     Object.assign(d.vehicles[0],{x:1.88,s:s+z,kind,speed:v});
     d.vehicles.length=1;
     world.render(d,.016);
     const eye=world.camera,canvas=world.renderer.domElement;
     const data=[];
     for(const mode of [true,false,false]){
       window.baseline=mode;
       world.render(d,0);
       data.push(canvas.toDataURL('image/png').split(',')[1]);
     }
     const stable=data[2]===data[1];
     if(stable)data.pop();
     return {name,data,stable,calls:world.renderer.info.render.calls,changed:data[0]!==data[1],gl:world.renderer.getContext().getError(),fov:eye.fov};
   };
 });
 for(const v of views){
   if(process.argv.length>3&&!process.argv.slice(3).includes(v[0]))continue;
   const {data,...r}=await p.evaluate(v=>window.showStudy(v),v);
   stats.views.push(r);
   for(let i=0;i<data.length;i++)await writeFile(folder+'/'+v[0]+['-old','-new','-again'][i]+'.png',Buffer.from(data[i],'base64'));
   console.log(r.name,r.calls,r.changed,r.stable,r.gl);
   if(stats.errors.length)break;
 }
 assert.deepEqual(stats.errors,[]);
}finally{
 await writeFile(folder+'/views.json',JSON.stringify(stats,null,2));await b.close();
}
