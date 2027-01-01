import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const dir='lowbeam.local/asset-library';
const url=pathToFileURL(dir+'/index.html').href;
const browser=await chromium.launch({headless:true,channel:'chromium',args:['--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const problems=[];
try {
  const page=await browser.newPage({viewport:{width:1536,height:900},hasTouch:true});
  page.setDefaultTimeout(6000);
  page.on('pageerror',e=>{problems.push(e.message);console.log(e.message)});
  page.on('console',m=>{if(m.type()==='error')problems.push(m.text())});
  await page.route(/^https?:/,r=>{problems.push(r.request().url());return r.abort();});
  const snap=async file=>{
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(220);
    await page.screenshot({path:dir+'/'+file+'.jpg',quality:92});
  };
  await page.goto(url);
  await page.waitForSelector('article img');
  await snap('grid');
  await page.locator('.open').first().click();
  await snap('detail');
  await page.locator('#flag').click();
  await page.locator('#note').fill('Test detail');
  await page.locator('#next').click();
  await page.locator('#close').click();
  await page.reload();
  await page.locator('#flagged').click();
  assert.equal(await page.locator('article').count(),1);
  const [file]=await Promise.all([page.waitForEvent('download'),page.locator('#export').click()]);
  assert.equal(file.suggestedFilename(),'lowbeam-review.txt');
  const review=readFileSync(await file.path(),'utf8');
  assert.ok(review.includes('Test detail')&&review.includes('CT-01'));
  assert.equal(await page.locator('#summary').inputValue(),review);
  await page.locator('#flagged').click();
  await page.locator('#models').click();
  assert.equal(await page.locator('article').count(),await page.evaluate(()=>window.catalogue.filter(r=>r.views).length));
  await page.locator('#models').click();
  await page.locator('#query').fill('gate');
  assert(await page.locator('article').count()>2);
  await page.locator('#query').fill('');
  await page.locator('#query').fill('BR-01');
  assert.equal(await page.locator('[data-id="RD-01"]').count(),1);
  await page.locator('#query').fill('');
  await page.locator('[data-cat="Waysides"]').click();
  await page.locator('#query').fill('chopsticks');
  assert.equal(await page.locator('[data-id="PA-03"]').count(),1);
  await page.locator('#query').fill('');
  await page.locator('[data-id="PA-03"]').click();
  await page.locator('#views [data-view="2"]').click();
  assert.match(await page.locator('#caption').innerText(),/return/);
  await snap('wayside-return');
  await page.locator('#close').click();
  await page.locator('[data-cat="Source files"]').click();
  const audio=page.locator('.open').filter({hasText:'Audio'});
  await audio.first().click();
  assert.equal(await page.locator('#zoomtools').isVisible(),false);
  await page.locator('#close').click();
  await page.locator('[data-cat=""]').click();
  await page.evaluate(()=>document.documentElement.style.fontSize='200%');
  await snap('text-200');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.evaluate(()=>document.documentElement.style.fontSize='');
  const bad=[];
  for (const [width,height] of [[390,844],[320,568],[360,760],[430,932],[844,390]]) {
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'reduce'});
    for(const detail of [false,true]) {
      if(detail)await page.locator('.open').first().click();
      const audit=await page.evaluate(()=>{
        const target=document.querySelector('dialog[open]')||document.documentElement;
        const small=[...target.querySelectorAll('button,a[href],input,select,textarea')].filter(el=>el.checkVisibility())
          .map(el=>[el,el.getBoundingClientRect()]).filter(([,r])=>r.width<40||r.height<40).map(([el,r])=>[el.id||el.className,r.width,r.height]);
        return {small,overflow:target.scrollWidth-target.clientWidth};
      });
      if(width<=390)await snap((detail?'detail-':'grid-')+width);
      if(audit.small.length||audit.overflow>1)bad.push({width,detail,audit});
      if(detail)await page.locator('#close').click();
    }
  }
  console.log({problems:problems.slice(0,5),bad});
  assert.deepEqual(bad,[]);
  assert.equal(problems.length,0);
} finally {await browser.close()}
