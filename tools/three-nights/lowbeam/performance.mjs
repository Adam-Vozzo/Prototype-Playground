// Isolate the renderer from page capture, video encoders, input polling and
// animation-frame scheduling. Renderer submission time and GPU time are
// different measurements. Do not convert either in isolation to display FPS.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
const out='lowbeam.local/'+(process.argv[2]||'performance');
const n=Math.max(8,Math.min(90,Number(process.argv[3]||24)));
const w=Number(process.argv[4]||1280),h=Math.round(w*9/16);
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'chromium',args:[
  '--disable-background-networking','--mute-audio','--enable-gpu','--ignore-gpu-blocklist',
  '--use-angle=d3d11','--enable-webgl-developer-extensions'
]});
try{
  const errors=[],p=await browser.newPage({viewport:{width:w,height:h}});
  p.on('pageerror',e=>errors.push(e.message.slice(0,600)));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))});
  await p.addInitScript(()=>{
    const callbacks=new Map();let serial=1;
    window.requestAnimationFrame=fn=>{callbacks.set(++serial,fn);return serial;};
    window.cancelAnimationFrame=id=>callbacks.delete(id);
    window.stepPage=stamp=>{
      const pending=[...callbacks.values()];
      callbacks.clear();
      pending.forEach(fn=>fn(stamp));
    };
  });
  const start=performance.now();
  await p.goto(pathToFileURL('lowbeam.local/studio/index.html').href);
  const setup=await p.evaluate(async()=>{
    const app=window.__lowbeam;const world=app.world;
    await document.fonts.ready;
    const gl=world.renderer.getContext();
    const debug=gl.getExtension('WEBGL_debug_renderer_info');
    const gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'WebGL 2';
    const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');
    const start=performance.now();
    window.stepPage(performance.now());
    const first=performance.now()-start;
    app.launch('duel',0);
    return {gpu,timers:!!timer,firstMs:Math.round(first)};
  });
  setup.openMs=Math.round(performance.now()-start);
  const stat=xs=>{
    if(!xs.length)return null;
    const values=xs.slice().sort((a,b)=>a-b);
    const pct=q=>+values[Math.min(values.length-1,Math.floor(values.length*q))].toFixed(3);
    return [pct(.5),pct(.9),pct(1)];
  };
  const results=[];
  console.log(w,h,n,setup);
  const scenes=[[1,0,1490],[1,0,3052],[1,2,5560],[0,0,1490],[0,2,5560],[2,0,1490],[2,2,5560]];
  for(const [quality,cam,marker] of scenes){
    const data=await p.evaluate(async({quality,cam,marker,n})=>{
      const app=window.__lowbeam,{world,opt}=app;
      const d=app.drive(),renderer=world.renderer,gl=renderer.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
      const submit=[],queries=[],calls=[],tri=[],mirror=[],post=[],rear=[],draws=[];
      const old=renderer.render;
      // Label render passes by target and camera identity. Grouped totals
      // include culling, traffic and weather preparations outside draw calls.
      renderer.render=function(scene,camera){
         const before=renderer.info.render.calls;
         old.call(this,scene,camera);
         draws.push([camera===world.camera?'main':camera.isPerspectiveCamera?'reflection':'film',renderer.info.render.calls-before]);
      };
      const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
      opt.quality=quality;opt.cam=cam;opt.wet=.93;
      const render=i=>{
        const s=marker+i*1.034;
        app.jump(s,-1.63);
        d.clock=41.8+i/60;d.speed=62.04;d.revs=6550;d.gear=5;
        d.rivalS=s+18+i*.12;d.rivalSpeed=69;d.rivalX=2.82;
        world.render(d,1/60);
      };
      for(let i=-8;i<0;i++)render(i);
      const scratch=new Uint8Array(4);
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,scratch);
      for(let i=0;i<n;i++){
        if(ext){
          const q=gl.createQuery();queries.push(q);gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
        }
        draws.length=0;
        const t=performance.now();
        render(i);
        submit.push(performance.now()-t);
        if(ext)gl.endQuery(ext.TIME_ELAPSED_EXT);
        calls.push(renderer.info.render.calls);tri.push(renderer.info.render.triangles);
        const rt=draws.filter(a=>a[0]==='reflection');
        mirror.push(quality>0?rt[0]?.[1]??0:0);
        rear.push(rt[quality>0?1:0]?.[1]??0);
        post.push(draws.filter(a=>a[0]==='film').reduce((v,a)=>v+a[1],0));
        if(i%4===3){gl.flush();await wait(2);}
      }
      renderer.render=old;
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,scratch);
      let gpu=[];
      if(ext){
        const stop=performance.now()+4500;
        while(!gl.getQueryParameter(queries.at(-1),gl.QUERY_RESULT_AVAILABLE)&&performance.now()<stop)await wait(20);
        if(!gl.getParameter(ext.GPU_DISJOINT_EXT))gpu=queries.filter(q=>gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))
          .map(q=>gl.getQueryParameter(q,gl.QUERY_RESULT)*1e-6).filter(x=>x>0);
        for(const q of queries)gl.deleteQuery(q);
      }
      return {submit,gpu,calls,tri,mirror,post,rear,textureCount:renderer.info.memory.textures,
         geometryCount:renderer.info.memory.geometries,w:gl.drawingBufferWidth,h:gl.drawingBufferHeight,glError:gl.getError()};
    },{quality,cam,marker,n});
    const summary={quality,cam,marker,size:[data.w,data.h],cpuMs:stat(data.submit),gpuMs:stat(data.gpu),
      calls:stat(data.calls),triangles:stat(data.tri),roadMirror:stat(data.mirror),rear:stat(data.rear),film:stat(data.post)};
    console.log(quality,cam,marker,data.w+'x'+data.h,'cpu/gpu',summary.cpuMs,summary.gpuMs,'peak',summary.calls[2],summary.triangles[2]);
    results.push({summary,data});
    assert.equal(data.glError,0);
    assert.ok(data.calls.every(x=>x>12));
    assert.ok(data.post.every(x=>x>=1));
  }
  await writeFile(out+'/frames.json',JSON.stringify({setup,results,errors},null,2));
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
