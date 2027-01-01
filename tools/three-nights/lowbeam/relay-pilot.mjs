// Compare the same players in free driving and targeting the light boards.
// Each comparison uses only knowledge already shown on the dash.
import { Drive,newProfile,chooseCar } from '../../../src/prototypes/lowbeam/drive.ts'
import { broadcasts } from '../../../src/prototypes/lowbeam/relay.ts'
import { pilot } from './pilot.mjs'
import { writeFile } from 'node:fs/promises'
const out='lowbeam.local/'+(process.argv[2]||'relay-pilot')+'.json'
const N=+(process.argv[3]||4)
let results=[]
for(let n=0;n<N;n++)for(let i=0;i<broadcasts.length;i++){
 for(const [style,focus,car,power] of [
  ['button',0,0,0],['button',18,0,0],['button',41,0,0],['late',19,0,0],
  ['boost',21,0,1],['flow',20,1,1],['boost',20,2,1],['button',39,2,0],
 ]){
  const p=newProfile(),seed=n*317+121
  p.beaten=5;p.air=[{time:53,score:3}]
  chooseCar(p,car);p.upgrades.fill(power)
  const d=new Drive(p,i,'relay',seed),input=pilot(style,seed,0,focus)
  d.begin()
  for(let k=0;k<120*315&&!d.finish;k++)d.step(input(d))
  const r=d.relay,log=r.log.map(x=>({miss:'-',slow:'~',centre:'*',lock:'+'})[x]).join('')
  results.push({name:r.show.title,i,n,seed,car,power,style,focus,won:d.won,log,hits:r.hits,chain:r.longest,centres:r.centres,seconds:+d.time.toFixed(2),impacts:d.impacts,ready:r.ready,goal:r.show.seconds})
 }
}
await writeFile(out,JSON.stringify(results,null,2))
for(let i=0;i<broadcasts.length;i++){
 const list=results.filter(x=>x.i===i)
 const first=list.filter(x=>!x.n)
 console.log(broadcasts[i].title)
 console.log('wins / n',list.filter(r=>r.focus&&r.won).length,'/',list.filter(r=>r.focus).length)
 console.log(first.map(r=>[r.style.slice(0,2)+r.focus+'-'+r.car,r.log,r.seconds,r.impacts,r.won?'Y':'n'].join(' ')).join('\n'))
}
