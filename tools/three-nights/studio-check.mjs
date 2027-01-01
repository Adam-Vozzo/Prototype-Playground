import { chromium } from 'playwright';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { strict as assert } from 'node:assert';

const target='three-nights.local/studio-test';
await mkdir(target,{recursive:true});
const b=await chromium.launch({channel:'chromium',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--mute-audio']});
const results=[];
try{
 for(const [slug,title] of [['chimefall','Chimefall'],['moltwood','Moltwood'],['lowbeam','Lowbeam']]){
    if(process.argv.length>2&&!process.argv.includes(slug))continue;
    const standalone=await readFile(slug+'.local/'+title+'.html','utf8');
    assert.ok(!standalone.includes('Find a setting'),title+' exports the tuning panel.');
    const p=await b.newPage({viewport:{width:1200,height:740}});
    const errors=[];
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))});
    p.on('pageerror',e=>errors.push(e.message.slice(0,300)));
    p.setDefaultTimeout(15000);
    try{
      await p.goto(pathToFileURL(slug+'.local/studio/index.html').href);
      await p.waitForSelector('[data-tuning-panel]',{state:'attached'});
      const label=await p.evaluate(()=>document.body.innerText.match(/2027-01-01-[a-z]+/)?.[0]);
      await p.keyboard.press('Backquote');
      const root=p.locator('[data-tuning-panel]');
      await root.locator('aside').waitFor({state:'visible'});
      const slider=root.locator('input[type=range]').first();
      const rect=await slider.boundingBox(),value=await slider.inputValue();
      await p.mouse.click(rect.x+rect.width*.784,rect.y+rect.height*.5);
      const adjusted=await slider.inputValue();assert.notEqual(value,adjusted);
      await slider.press('ArrowLeft');
      const key=await slider.inputValue();
      await root.getByRole('button',{name:'Reset all'}).click();
      assert.equal(await slider.inputValue(),value);
      await root.getByRole('button',{name:'Undo'}).click();
      assert.equal(await slider.inputValue(),key);
      await root.getByRole('button',{name:'Reset all'}).click();
      await p.screenshot({path:target+'/'+slug+'-panel.jpg',quality:88});
      await p.keyboard.press('Backquote');
      await root.locator('aside').waitFor({state:'hidden'});
      await p.screenshot({path:target+'/'+slug+'.jpg',quality:90});
      console.log(slug,{label,value,adjusted,key,errors});
      results.push({slug,title,label,value,adjusted,key,errors});
    }catch(e){console.error(slug,String(e).slice(0,500),errors);process.exitCode=1;}
    await p.close();
 }
}finally{await b.close();}
await writeFile(target+'/checks.json',JSON.stringify(results,null,2));
