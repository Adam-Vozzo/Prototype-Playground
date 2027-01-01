// File-only proof run. Refuse software fallback on the Windows workstation.
// The catalogue itself still works without WebGL.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function capture(here,output,inventory,prefixes) {
  const dest=resolve(output,'renders');
  mkdirSync(dest,{recursive:true});
  const read=key=>JSON.parse(readFileSync(resolve(here,key+'.json'),'utf8'));
  const harness=resolve(output,'capture.html');
  writeFileSync(harness,'<!doctype html><meta charset="utf-8"><body style="margin:0;background:black"><script src="viewer.js"></script>');
  const browser=await chromium.launch({headless:true,channel:'chromium',
    args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
  const errors=[];
  try {
    const page=await browser.newPage({viewport:{width:1440,height:810}});
    const problem=s=>{errors.push(s);console.error(s.slice(0,760));};
    page.on('pageerror',e=>problem(e.stack||e.message));
    page.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text()))problem(m.text());});
    await page.route(/^https?:/,req=>{problem(req.request().url());return req.abort();});
    await page.goto(pathToFileURL(harness).href);
    const [rows,gpu]=await page.evaluate(([catalogue,city,roads])=>{
      const rows=LowbeamLibrary.survey(catalogue,city,roads);
      window.inspect=LowbeamLibrary.createInspector({capture:true});
      document.body.append(window.inspect.canvas);
      return [rows,window.inspect.gpu];
    },[inventory,read('city'),read('roads')]);
    console.log('GPU',gpu);
    for(const prefix of prefixes){
      if(!rows.some(row=>row.views&&row.id.startsWith(prefix)))throw Error('No 3D IDs match '+prefix);
    }
    // An anchor edit must never leave a thumbnail pointing at the old angle.
    // Geometry changes still require the corresponding IDs or a full run.
    const surveyFile=resolve(output,'survey.json');
    const cached=new Map();
    if(prefixes.length&&existsSync(surveyFile)){
      for(const row of JSON.parse(readFileSync(surveyFile,'utf8')))cached.set(row.id,row.views);
    }
    let count=0;
    for(const item of rows) {
      if(!item.views)continue;
      const poses=[];
      for(const [i,camera] of item.views.entries()) {
        const file=item.id+'-'+(i+1)+'.jpg';
        const location=resolve(dest,file);
        const changed=JSON.stringify(cached.get(item.id)?.[i])!==JSON.stringify(camera);
        if(!prefixes.length||prefixes.some(s=>item.id.startsWith(s))||changed||!existsSync(location)){
          const image=await page.evaluate(async ([row,i])=>{
            await window.inspect.show(row,i);
            return window.inspect.jpeg();
          },[item,i]);
          const data=Buffer.from(image,'base64');
          if(data.length<5800||errors.length)throw Error('Invalid frame '+file+' / '+data.length+' bytes');
          writeFileSync(location,data);
          if(++count%24===1)console.log('Frame',count,file);
        }
        poses.push('asset-library/renders/'+file);
      }
      item.images=[...poses,...item.images];
    }
    await page.evaluate(()=>window.inspect.dispose());
    if(errors.length)throw Error(errors[0]);
    writeFileSync(surveyFile,JSON.stringify(rows));
    console.log(count,'new views');
    return rows;
  } finally {
    await browser.close();
  }
}
