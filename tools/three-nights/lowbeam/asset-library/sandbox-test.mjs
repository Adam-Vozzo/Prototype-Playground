import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const dir='lowbeam.local/asset-library';
const full=process.argv.includes('--high');
const proofs=process.argv.includes('--proofs');
const filename=dir+(full?'/index-high.html':'/index.html');
const shell=dir+'/isolated.html';
const browser=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const problems=[];
const guard=setTimeout(()=>browser.close(),90000);
try {
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  page.setDefaultTimeout(40000);
  page.on('pageerror',e=>{problems.push(e.message);console.log(e.stack?.slice(0,500))});
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,380));if(m.type()==='error')problems.push(m.text())});
  await page.route('**/*',r=>{
    if(r.request().url()===pathToFileURL(full?filename:shell).href)return r.continue();
    problems.push(r.request().url().slice(0,240));return r.abort();
  });
  let frame;
  if(full) {
    await page.goto(pathToFileURL(filename).href,{waitUntil:'domcontentloaded'});
    frame=page;
  } else {
    const srcdoc=readFileSync(filename,'utf8').replaceAll('&','&amp;').replaceAll('"','&quot;');
    writeFileSync(shell,'<!doctype html><meta charset="utf-8"><style>*{margin:0;border:0}iframe{width:100vw;height:100vh}</style><iframe sandbox="allow-scripts allow-downloads" srcdoc="'+srcdoc+'"></iframe>');
    await page.goto(pathToFileURL(shell).href,{waitUntil:'domcontentloaded'});
    frame=page.frames()[1];
  }
  console.log('Opening',frame.url());
  await frame.waitForSelector('article img',{timeout:13000});
  const snap=async file=>{
    await frame.evaluate(()=>Promise.race([document.fonts.ready,new Promise(done=>setTimeout(done,1800))]));
    await page.waitForTimeout(170);
    await page.screenshot({path:dir+'/'+file+'.jpg',quality:94});
  };
  await snap(full?'high':'portable');
  const audit=await frame.evaluate(()=>({
    origin:window.origin,
    count:window.catalogue.length,
    embedded:Object.keys(window.pictures).length,
    loaded:[...document.querySelectorAll('img')].filter(i=>i.naturalWidth>0).length,
    missing:window.catalogue.filter(v=>v.images.some(url=>!window.pictures[url])).map(a=>a.id),
    logo:document.querySelector('.mark').naturalWidth
  }));
  console.log(audit);
  assert.ok(audit.logo>0&&audit.loaded>2);
  assert.deepEqual(audit.missing,[]);
  if(!full)assert.equal(audit.origin,'null');
  if(!full){
    // Lazy offscreen image elements intentionally do not load. Decode all
    // embedded images in small independent batches to catch broken URLs.
    const failures=await frame.evaluate(async ()=>{
      const urls=Object.entries(window.pictures);
      const bad=[];
      async function check(){
        while(urls.length){
          const [name,url]=urls.pop();
          const image=new Image();image.src=url;
          try{await image.decode();if(!image.naturalWidth)bad.push(name);}
          catch{bad.push(name);}
        }
      }
      await Promise.all([check(),check(),check()]);
      return bad;
    });
    assert.deepEqual(failures,[]);
    console.log('All embedded previews decode');
  }
  const directions=await frame.evaluate(()=>window.catalogue
    .filter(row=>row.category==='Waysides'&&['Rest stops','Lookouts'].includes(row.group))
    .map(row=>[row.id,row.views?.[0]?.link,row.views?.[2]?.link,row.views?.[2]?.location]));
  assert.equal(directions.length,9);
  for(const [id,main,back,location] of directions){
    assert.ok(Number.isInteger(main)&&Number.isInteger(back)&&main!==back,id+' return camera');
    assert.match(location,/return/,id+' return label');
  }
  for(const id of ['CT-01','SG-01','RD-32','RD-36','ST-06','PA-03','FG-01','FO-01','TR-01','UI-14','CP-01','RG-03','MT-23','HB-01']){
    const result=await frame.evaluate(async id=>{
      const el=s=>document.querySelector(s);
      if(el('#detail').open) {
        const closed=new Promise(resolve=>el('#detail').addEventListener('close',resolve,{once:true}));
        el('#close').click();await closed;
      }
      el('[data-id="'+id+'"]').click();
      async function show(button){
        el(button).click();
        while(el('#live').disabled)await new Promise(r=>requestAnimationFrame(r));
        if(!el('#stage canvas'))throw Error(id+' '+el('#caption').textContent);
      }
      await show('#live');
      const paired=['PA-03','FG-01','FO-01'].includes(id);
      if(paired)await show('#views [data-view="2"]');
      if(id==='SG-01'){
        el('#isolate').click();el('#bright').click();
      }
      el('#in').click();
      el('#pin').click();
      if(paired)await show('#views [data-view="0"]');
      await show('#recall');
      if(paired&&el('#views [aria-pressed=true]').dataset.view!=='2')throw Error(id+' lost return camera');
      if(id==='SG-01'){
        for(const btn of ['#isolate','#bright']){
          if(el(btn).getAttribute('aria-pressed')!=='true')throw Error('Lost saved setting '+btn);
        }
        el('#note').value='Test pinned gantry feedback';
        el('#note').dispatchEvent(new Event('input'));
      }else el('#unpin').click();
      return [id,el('#stage canvas').width,el('#stage canvas').height];
    },id);
    console.log(result);
    if(proofs)await snap((full?'high-':'portable-')+id);
  }
  await frame.locator('#close').click();
  await frame.locator('#flagged').click();
  const notes=await frame.locator('#summary').inputValue();
  assert.ok(notes.includes('SG-01')&&notes.includes('gantry feedback')&&notes.includes('"isolated":true'));
  assert.equal(await frame.locator('article').count(),1);
  await snap((full?'high-':'portable-')+'review');
  console.log(problems.slice(0,8));
  assert.equal(problems.length,0);
} finally {clearTimeout(guard);await browser.close()}
