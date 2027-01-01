// Repeatable turn-in studies using real car commands at selectable input rates.
import {Drive,newProfile,idle,FIXED} from '../../../src/prototypes/lowbeam/drive.ts'
import {ridge,descent,apron,summit} from '../../../src/prototypes/lowbeam/ridge/route.ts'
import {clamp} from '../../../src/prototypes/lowbeam/route.ts'
import {fileURLToPath} from 'node:url'
import {writeFileSync,mkdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'

export function inspect(){
 let minRadius=Infinity,maxGrade=0,diff=0;
 for(let s=-apron;s<=summit+apron;s++){
   const a=ridge.frame(s),b=descent.frame(summit-s)
   assert.ok(Math.abs(a.f.dot(a.u))+Math.abs(a.f.dot(a.r))+Math.abs(a.r.dot(a.u))<1e-8)
   assert.ok(a.f.dot(b.f)<-.99999999)
   assert.equal(a.curve,-b.curve)
   assert.ok(ridge.at(s+.123,3.45).distanceTo(descent.at(summit-s-.123,-3.45))<1e-8)
   minRadius=Math.min(minRadius,1/Math.abs(a.curve))
   maxGrade=Math.max(maxGrade,Math.abs(a.f.y))
   if(s<summit+apron)diff=Math.max(diff,Math.abs(ridge.frame(s+1).curve-a.curve))
 }
 console.log({minRadius,maxGrade,diff,bends:ridge.turns.length,lift:ridge.at(summit).y-ridge.at(0).y})
}
export function line(d,control,rate=1){
 const r=d.rally,s=d.s,v=d.speed,x=d.x;
 const c=r.next,g=c?c.start-s:Infinity;
 const next=c?r.corners[r.log.length+1]:undefined
 const t={...idle(),gas:1}
 if(control==='wall')return t;
 const arc=c?Math.min(1,(s-c.start)/Math.max(1,c.end-c.start)):.7;
 const target=c?c.side*(arc<0?-1.68:arc<.38?-1.68+4.24*clamp(arc/.38):arc<.62?2.56:2.56-3*clamp((arc-.62)/.38)):0
 const counter=d.road.frame(s+v*.12).curve*v*v;
 let steering=clamp((target-x-d.lateral*.22)*.41+counter*(Math.abs(counter)<14?.004:.011),-1,1);
 t.steer=control==='key'||control==='late'?Math.abs(steering)>.28?Math.sign(steering):0:steering;
 if(control==='aim')return t;
 let req=100
 for(const m of [c,next]){
   if(!m)continue;
   const safe=m.pace*rate;
   const dist=Math.max(0,m.start+.5*m.ease-s-(control==='late'?0:v*.22));
   if(s>m.end-17)continue
   req=Math.min(req,Math.sqrt(safe*safe+dist*(control==='late'?37:24)))
 }
 t.boost=control==='fast'&&req>v+10&&d.heat<.85&&v>22;
 t.brake=Number(req<v-.9)
 t.gas=Number(req>v+.08)
 return t
}
export function trial(id,car,style,interval=18,rate=1,kit=0){
 const p=newProfile();p.car=car;p.upgrades.fill(kit)
 const d=new Drive(p,id,'ridge',1309);d.begin()
 let control={...idle(),gas:1},roll=0,rail=0,last=0,skid=0,top=0,cards=[];
 for(let tick=0;tick<120*260&&!d.finish;tick++){
   if(tick%interval===0)control=line(d,style,rate)
   const s=d.scrape
   d.step(control,FIXED)
   if(!s&&d.scrape>0)rail++;
   if(d.scrape>.08)skid+=FIXED
   if(d.brake>.5)roll+=FIXED
   if(d.rally.log.length>last){
     cards.push([last,Math.round(d.s),d.rally.log[last],Math.round(d.kmh),Number(d.x.toFixed(2))])
     last=d.rally.log.length
   }
   top=Math.max(top,d.kmh);
 }
 return {id,car,kit,style,interval,rate,time:+d.time.toFixed(2),kmh:top,rail,skid:Math.round(skid),brake:Math.round(roll),won:d.won,line:d.rally.line,best:d.rally.best,perfect:d.rally.perfect,earned:d.reward,cards}
}
if(fileURLToPath(import.meta.url)===process.argv[1]){
 inspect()
 const rows=[];
 for(const id of [0,1])for(const car of process.argv.includes('--cars')?[0,1,2]:[0]){
   for(const style of ['wall','aim','key','late','analog','fast']){
     for(const rate of (process.argv.includes('--sweep')&&!['wall','aim'].includes(style))?[.85,1,1.15,1.3,1.5]:[1]){
        const r=trial(id,car,style,style==='fast'?6:18,rate,process.argv.includes('--max')?3:0);
        rows.push(r);const {cards,...out}=r;console.log(Object.values(out).join(' '))
     }
   }
 }
 mkdirSync('lowbeam.local/ridge',{recursive:true})
 writeFileSync('lowbeam.local/ridge/'+(process.argv[2]||'control')+'.json',JSON.stringify(rows,null,1))
}
