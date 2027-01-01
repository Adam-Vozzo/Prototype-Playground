// Real menu, garage, storage and HUD. Only game time in the isolated
// placement study is advanced by fixtures. See relay-keyboard for a live run.
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { strict as assert } from 'node:assert'
import { mkdir,writeFile } from 'node:fs/promises'
const dir='lowbeam.local/'+(process.argv[2]||'receiver')
await mkdir(dir,{recursive:true})
const game=pathToFileURL('lowbeam.local/studio/index.html').href
const b=await chromium.launch({headless:true,channel:'chromium',args:[
 '--ignore-gpu-blocklist','--enable-gpu','--use-angle=d3d11','--mute-audio','--disable-background-networking'
]})
const errors=[],warnings=[],sizes=[],receipts=[]
try{
 const p=await b.newPage({viewport:{width:1280,height:720},hasTouch:true})
 p.setDefaultTimeout(32000)
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-440));else if(m.type()==='warning'&&/GL_|shader/.test(m.text()))warnings.push(m.text().slice(-240))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
 p.on('pageerror',e=>errors.push(e.message.slice(0,380)))
 const act=id=>p.locator('[data-act="'+id+'"]').first().click()
 const shot=async name=>{
   await p.waitForTimeout(145)
   if(errors.length)throw new Error(errors.join(' '));await p.screenshot({path:dir+'/'+name+'.jpg',quality:95})
 }
 const size=async(width,height)=>{await p.setViewportSize({width,height});await p.waitForTimeout(126)}
 const ready=()=>p.waitForFunction(()=>window.__lowbeam?.world.renderer.info.render.calls>0)
 const visible=()=>p.evaluate(()=>[...document.querySelectorAll('.lb-home button,.lb-sheet button,.lb-models button')].filter(e=>{
   const r=e.getBoundingClientRect()
   return e.scrollWidth>e.clientWidth+2||r.x<-.5||r.right>innerWidth+.5||e.closest('.lb-home')&&(r.top<-.5||r.bottom>innerHeight+.5)
 }).map(e=>e.dataset.act))
 await p.goto(game);await ready()
 for(const v of [[1280,720],[320,568],[390,844],[568,320],[844,390],[768,1024]]){
   await size(...v);await shot('menu-'+v[0]);const overflow=await visible()
   await act('frequency');await shot('timetable-'+v[0]);sizes.push({v,overflow,slots:await visible()})
   await act('back')
 }
 await size(1280,720)
 await act('frequency')
 for(let i=0;i<3;i++){
   await act('broadcast-'+i);await shot('selection-'+i)
   await act('transmit')
   await shot('waiting-'+i)
   const initial=await p.evaluate(()=>{const d=window.__lowbeam.drive();return [d.mode,d.id,d.time,d.waiting]})
   assert.deepEqual(initial,['relay',i,0,true])
   const stage=async(index,meters,cam=0)=>{
     await p.evaluate(([index,meters,cam])=>{
       const w=window.__lowbeam,d=w.drive(),r=d.relay
       d.countdown=0;d.waiting=false
       d.speed=47;d.gear=4;d.revs=6780;d.gas=1
       d.vehicles=[];w.opt.cam=cam
       const g=r.show.gates[index]
       d.s=d.start+g.at-meters;d.time=(g.at-meters)/60;d.x=(g.lane+(g.lane>0?-.04:.04))*3.65
       while(r.log.length<index)r.cross(d.distance,r.next.lane*3.65,52,d.time-2)
     },[index,meters,cam])
   }
   const near=i===0?0:i===1?1:2
   await stage(near,86);await shot('gate-'+i+'-far')
   await stage(near,44);await shot('gate-'+i+'-near')
   await stage(near,36,2);await shot('gate-'+i+'-cabin')
   await size(390,844);await stage(near,45);await shot('gate-'+i+'-portrait')
   if(!i){await size(568,320);await stage(1,42);await shot('gate-0-small')}
   await size(1280,720)
   await p.evaluate(()=>{
     const d=window.__lowbeam.drive(),r=d.relay
     while(r.next)r.cross(r.next.at,r.next.lane*3.65,64,d.time)
     d.time=r.show.seconds-5;d.s=d.start+d.goal-.28;d.speed=51;d.lateral=0
   })
   await p.waitForSelector('[data-screen=result]');await shot('result-'+i)
   const result=await p.evaluate(()=>{const w=window.__lowbeam,d=w.drive();return [d.won,d.unlocked,w.profile.air,w.profile.cash]})
   receipts.push(result);assert.equal(result[2].length,i+1);assert.equal(result[0],true)
   if(!i){
     await act('tune');await p.waitForSelector('[data-act=model-2][aria-pressed=true]');await shot('tobi')
     await act('part-0');await act('livery-2');await act('photo');await shot('tobi-photo')
     await p.keyboard.press('Escape')
     await size(320,568);await shot('tobi-320');sizes.push({v:'garage',overflow:await visible()})
     await size(1280,720);await act('back');await act('home')
     await p.reload();await ready()
     assert.deepEqual(await p.evaluate(()=>{const v=window.__lowbeam.profile;return [v.car,v.upgrades[0],v.livery]}),[2,1,2])
     await shot('meet-tobi');await act('frequency')
   }else if(i===1){
      await act('station-2');await act('settings');await shot('station')
      assert.equal(await p.evaluate(()=>window.__lowbeam.opt.station),2)
      await act('back');await act('frequency')
   }else {
     await act('tune');await act('paint-10');await shot('midnight');await act('back');await act('home')
   }
 }
 await p.reload();await ready()
 const saved=await p.evaluate(()=>window.__lowbeam.profile)
 assert.equal(saved.air.length,3);assert.equal(saved.car,2);assert.equal(saved.paint,0x494081)
 console.log({receipts,errors,warnings,sizes:JSON.stringify(sizes)})
 await writeFile(dir+'/report.json',JSON.stringify({receipts,errors,warnings,sizes,saved},null,2))
 assert.deepEqual(errors,[])
}finally{await b.close()}
