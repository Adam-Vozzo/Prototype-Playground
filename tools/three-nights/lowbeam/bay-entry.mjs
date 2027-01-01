// Split menu latency, shader submission, the first walk and first photo.
// Run on the offline studio file with an untouched browser profile.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
import {pathToFileURL} from 'node:url';
const dir='lowbeam.local/'+(process.argv[2]||'bay-sample');
await mkdir(dir,{recursive:true});
const b=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const rec={errors:[],runs:[]};
const url=pathToFileURL('lowbeam.local/studio/index.html').href+'?preload';
const p=await b.newPage({viewport:{width:1280,height:720}});
p.on('pageerror',e=>rec.errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')rec.errors.push(m.text().slice(0,700));});
try{
 await p.goto(url);await p.waitForSelector('[data-act=tune]',{timeout:60000});
 await p.evaluate(()=>{
   const g=window.__lowbeam,r=g.world.renderer,film=g.world.film;
   const time=performance.now.bind(performance);
   let start=0,last=time(),state='',data=[];
   window.stage=(name,reset=false)=>{
     if(reset){data=[];start=time();}
     state=name;data.push([name,Math.round(time()-start)]);last=time();
   };
   window.events=()=>data;
   const round=x=>Math.round(x*10)/10;
   const begin=(fn,owner)=>{
     const orig=owner[fn].bind(owner);
     owner[fn]=(...args)=>{
       const before=r.info.programs.length;
       const t=time(),result=orig(...args),end=time();
       const label=fn==='draw'?(args[2].lens?'lens':args[0]===g.world.scene?'road':'room'):fn;
       if(label!=='road'||end-t>18)data.push([label,round(t-start),round(end-t),r.info.render.calls,before,r.info.programs.length]);
       if(result?.then)result.then(()=>data.push([fn+'-ready',round(time()-start),round(time()-t)]));
       return result;
     };
   };
   begin('compileAsync',r);begin('render',g.world);begin('draw',film);begin('prepareBay',g.world);begin('explore',g.world);
   function tick(){
     const t=time(),dt=t-last;
     if(dt>25)data.push(['frame',round(t-start),round(dt),state]);
     last=t;requestAnimationFrame(tick);
   }
   requestAnimationFrame(tick);
 });
 const mark=(name,reset=false)=>p.evaluate(([n,r])=>window.stage(n,r),[name,reset]);
 const frames=n=>p.evaluate(count=>new Promise(done=>{
    const step=()=>--count?requestAnimationFrame(step):done();
    requestAnimationFrame(step);
 }),n);
 for(let i=0;i<2;i++){
   await mark('click',true);await p.locator('[data-act=tune]').click();await p.waitForSelector('[data-act=walk]',{timeout:60000});
   await frames(5);await mark('walk');await p.locator('[data-act=walk]').click();await p.waitForSelector('.lb-walk');await frames(6);
   await p.evaluate(()=>{
     const w=window.__lowbeam.walk();w.clear();window.stage('quay');
     Object.assign(w.player,{x:4.65,z:13.54,yaw:Math.PI,pitch:-.095});
   });await frames(5);
   await mark('photo');await p.keyboard.press('f');await p.waitForSelector('.lb-ph');await frames(5);
   await p.keyboard.press('Escape');await frames(4);
   await p.keyboard.press('Escape');await p.waitForSelector('[data-act=walk]');await frames(3);
   await p.keyboard.press('Escape');await p.waitForSelector('[data-act=tune]');await frames(4);
   const data=await p.evaluate(()=>window.events());rec.runs.push(data);
   const find=k=>data.find(m=>m[0]===k);
   const after=(k,t)=>data.find(m=>m[0]===k&&m[1]>find(t)[1]);
   const memory=await p.evaluate(()=>({...window.__lowbeam.world.renderer.info.memory}));
   console.log(JSON.stringify({opening:find('prepareBay-ready'),room:find('room'),first:find('render'),walk:find('explore'),quay:after('explore','quay'),photo:find('lens'),warm:after('explore','photo'),memory,stalls:data.filter(a=>a[0]==='frame'&&a[2]>45).slice(0,7)}));
   assert.ok(find('room')&&find('lens')&&find('explore'));
 }
 assert.deepEqual(rec.errors,[]);
}finally{
 await writeFile(dir+'/bay.json',JSON.stringify(rec,null,1));console.log(rec.errors);await b.close();
}
