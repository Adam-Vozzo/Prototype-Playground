import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const out='lowbeam.local/ridge/'+(process.argv[2]||'menu')
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chromium',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']})
const p=await browser.newPage({viewport:{width:1440,height:900}})
const stats={errors:[],warn:[],views:[]}
p.on('pageerror',e=>stats.errors.push(e.stack?.slice(0,700)))
p.on('request',r=>{if(r.url().startsWith('http'))stats.errors.push(r.url().slice(0,180))})
p.on('console',m=>{if(m.type()==='error')stats.errors.push(m.text().slice(0,1200));else if(m.type()==='warning'&&stats.warn.length<5)stats.warn.push(m.text().slice(0,180))})
const click=act=>p.locator('[data-act="'+act+'"]').click()
const key=k=>p.keyboard.press(k)
const save=async tag=>{
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
 await p.screenshot({path:out+'/'+tag+'.jpg',quality:93})
 const view=await p.evaluate(()=>{
   const width=innerWidth,height=innerHeight
   const boxes=Array.from(document.querySelectorAll('button:not([hidden])')).filter(e=>e.offsetWidth>0&&e.offsetHeight>0).map(e=>{
    const {left,top,right,bottom}=e.getBoundingClientRect()
    return {id:e.dataset.act||e.dataset.hold,x:Math.round(left),y:Math.round(top),right:Math.round(right),bottom:Math.round(bottom)}
   })
   const off=boxes.filter(e=>e.x<0||e.right>width||e.y<0||e.bottom>height).map(e=>e.id);
   return {width,height,off,boxes:boxes.slice(0,20)}
 })
 stats.views.push({tag,...view})
 if(view.off.length)console.log(tag,'off screen',view.off)
}
async function sizes(tag,dimensions){
 for(const [width,height] of dimensions){
   await p.setViewportSize({width,height})
   await save(tag+'-'+width)
 }
}
const dims=[[1440,900],[1024,600],[844,390],[667,375],[568,320],[320,568],[390,844],[1280,720]]
try {
 const studio=!process.argv.includes('--production')
 p.setDefaultTimeout(35000)
 await p.goto(pathToFileURL(studio?'lowbeam.local/studio/index.html':'lowbeam.local/Lowbeam.html').href+(studio?'?preload':''))
 await p.waitForSelector('[data-act=pass]')
 await sizes('home',dims)
 await click('pass')
 await p.waitForSelector('[data-act=climb]',{timeout:70000})
 await save('ascent')
 await click('course-1')
 await sizes('descent',dims)
 await click('course-0');await click('climb')
 await save('line');await p.keyboard.down('w');
 if(studio)await p.waitForFunction(()=>window.__lowbeam.drive().s>=64)
 else await p.waitForTimeout(6400)
 await save('first')
 await p.keyboard.up('w')
 await key('Escape');await save('pause');await click('photo');await save('exposure');await key('Escape')
 await click('restart');await key('Escape');await click('home');await save('back')
 await click('pass');await click('course-1');await click('climb')
 await key('c');await key('c');await p.keyboard.down('w')
 if(studio)await p.waitForFunction(()=>window.__lowbeam.drive().s>=30)
 else await p.waitForTimeout(5500)
 await save('return')
 await p.keyboard.up('w');await key('Escape');await click('home')
 assert.deepEqual(stats.errors,[])
 console.log('stage select + launch, drive, pause, photo, restart, downhill and home complete',stats.views.length,stats.warn)
} finally {
 await writeFile(out+'/report.json',JSON.stringify(stats,null,2))
 await browser.close()
}
