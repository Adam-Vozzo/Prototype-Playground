// Measure the first usable frame in a fresh profile, with no assets in HTTP
// cache. Browser paint events and GL submit time describe different things.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const out='lowbeam.local/'+(process.argv[2]||'open');
const production=process.argv.includes('--game'),phone=process.argv.includes('--phone');
const w=phone?390:1440,h=phone?844:810;
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
try{
 const page=await browser.newPage({viewport:{width:w,height:h}});
 const errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url().slice(0,100))});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
 await page.addInitScript(()=>{
   const rec=window.stages={long:[],ticks:[],programs:0,queries:0,blocks:0,flushes:0,first:0,shown:0,removed:0,ready:0};
   const now=()=>Math.round(performance.now());
   const observer=new PerformanceObserver(ls=>{for(const t of ls.getEntries())if(t.duration>55)rec.long.push([Math.round(t.startTime),Math.round(t.duration)])});
   observer.observe({type:'longtask',buffered:true});
   const watch=new MutationObserver(()=>{
     if(!rec.shown&&document.querySelector('.lb-inlet'))rec.shown=now();
     if(rec.shown&&!rec.removed&&!document.querySelector('.lb-inlet'))rec.removed=now();
     if(!rec.ready&&document.querySelector('.lb-game[data-screen]'))rec.ready=now();
   });
   watch.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-screen']});
   const proto=WebGL2RenderingContext.prototype;
   for(const key of ['linkProgram','getProgramParameter','getUniformLocation','getAttribLocation','getShaderParameter','getShaderInfoLog','getProgramInfoLog','getActiveUniform','getActiveAttrib','bindBuffer','bufferData','texImage2D','texStorage2D','texSubImage2D','generateMipmap','getExtension','createProgram','compileShader','finish','readPixels','getParameter','drawArrays','drawElements','drawElementsInstanced']){
     const real=proto[key];
     proto[key]=function(...a){
       if(rec.first)return real.apply(this,a);
       const start=performance.now(),value=real.apply(this,a),delta=performance.now()-start;
       if(key==='linkProgram')rec.programs++;
       if(key==='getProgramParameter')rec.queries++;
       if(delta>6){(rec.slow??=[]).push([key,Math.round(delta)]);rec.blocks+=Math.round(delta);}
       if((key==='drawArrays'||key==='drawElements')&&!this.getParameter(this.FRAMEBUFFER_BINDING))rec.first=now();
       return value;
     };
   }
   function tick(t){if(!rec.first){if(rec.ticks.length<16)rec.ticks.push(now());requestAnimationFrame(tick);}}
   requestAnimationFrame(tick);
 });
 await page.goto(pathToFileURL('lowbeam.local/'+(production?'Lowbeam.html':'studio/index.html')).href+(process.argv.includes('--preload')?'?preload':''),{waitUntil:'commit'});
 await page.waitForFunction(()=>window.stages.first&&!document.querySelector('.lb-inlet')&&document.querySelector('[data-act=quick]'),null,{timeout:50000});
 await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
 const stats=await page.evaluate(()=>({...window.stages,setup:window.__lowbeam?.world.setup,
     paint:performance.getEntriesByType('paint').map(t=>[t.name,Math.round(t.startTime)]),
     bytes:performance.getEntriesByType('navigation')[0].decodedBodySize}));
 await page.screenshot({path:out+'/ready.jpg',quality:93});
 await writeFile(out+'/report.json',JSON.stringify({stats,errors,requests},null,2)+'\n');
 console.log(JSON.stringify(stats));
 assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
 assert.ok(stats.first&&stats.ready);
}finally{await browser.close();}
