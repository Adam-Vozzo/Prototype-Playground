// Match the same car, lane, light phase, shutter and camera before/after changes.
// Local Vite, no test-only material or lighting overrides in the game.
import { chromium } from 'playwright';
import { mkdir,writeFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
const output='lowbeam.local/'+(process.argv[2]||'light');
await mkdir(output,{recursive:true});
const b=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const errors=[];
try{
 const p=await b.newPage({viewport:{width:1280,height:720}});
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,700));});
 const url=(process.env.Q6_VITE||'http://127.0.0.1:5273')+'/light-study.html';
 await p.route(url,r=>r.fulfill({contentType:'text/html',body:'<link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas>'}));
 await p.goto(url);
 await p.evaluate(async()=>{
   const [{createWorld,defaults},{Drive,newProfile}]=await Promise.all([
    import('/src/prototypes/lowbeam/world.ts'),import('/src/prototypes/lowbeam/drive.ts')]);
   const options=defaults(),profile=newProfile(),canvas=document.querySelector('canvas'),w=createWorld(canvas,profile,options);
   window.pose=(s=3020,x=0,cam=0,speed=35,ambient=false,quality=1,t=5)=>{
    Object.assign(options,{cam,quality});
    const d=new Drive(profile,1);const off=ambient?0:1;
    Object.assign(d,{s,x,rivalS:s+23,rivalX:-3.44,clock:t,speed,revs:6170,gas:.8,gear:3});
    d.vehicles=d.vehicles.slice(0,3);
    d.vehicles.forEach((v,i)=>Object.assign(v,{kind:[1,4,5][i],x:[3.65,0,-3.65][i],s:s+[12.2,44,88][i]+(1-off)*35}));
    for(let i=0;i<2;i++)w.render(d,1/60);
    return {s,x,cam,calls:w.renderer.info.render.calls,tris:w.renderer.info.render.triangles,light:w.scene.environmentIntensity};
   };
   window.stopStudy=()=>w.dispose();
 });
 const tests=[
  ['day',2702],['portal',2848],['entry',2885],['vault',2943],['tiled',3046],['between',3050],['under',3056],
  ['left',3161,-3.74,1,48],['close',3224,3.4,3,22,true],['driver',3310,1.2,2,45],['exit',3546,1.6,0,48],
  ['west',4870],['cutting',4951,-1.2,0,58],['amber',5016,1,1,37],['fast',3046,0,0,44,false,0],['north',15,0,0,33],
  ...Array.from({length:12},(_,i)=>['phase-'+String(i).padStart(2,'0'),3050+i,2.8,0,12,true])
 ];
 let stats=[];
 for(const [name,...pose] of tests){
   if(process.argv.length>3&&!process.argv.slice(3).some(a=>name.startsWith(a)))continue;
   const state=await p.evaluate(s=>window.pose(...s),pose);
   stats.push({name,...state});
   if(errors.length)throw Error(errors[0]);
   await p.screenshot({path:output+'/'+name+'.jpg',quality:95});
 }
 await p.evaluate(()=>window.stopStudy());
 assert.deepEqual(errors,[]);
 await writeFile(output+'/study.json',JSON.stringify(stats,null,2));
 console.log(output,stats.length+' views, peak',Math.max(...stats.map(x=>x.calls)),'calls',Math.max(...stats.map(x=>x.tris)),'tris');
}finally{await b.close();}
