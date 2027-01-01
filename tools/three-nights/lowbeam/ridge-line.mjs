// Repeatable turn-in studies using real car commands at selectable input rates.
import {Drive,newProfile,FIXED} from '../../../src/prototypes/lowbeam/drive.ts'
import {ridge,descent,apron,summit} from '../../../src/prototypes/lowbeam/ridge/route.ts'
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

// Kept self-contained so ridge-live can send the same decisions through
// actual keydown / keyup events. Observe the current car and the visible
// road and pace boards only. Never step ahead, snap the car or write to it.
export function line(d,control,rate=1){
 const {s,speed:v,x,rally:r}=d
 const c=r.next
 const input={steer:0,gas:1,brake:0,boost:false,hand:false}
 if(control==='wall')return input
 const late=control==='late',novice=control==='novice',coast=control==='coast'
 const digital=control!=='analog'&&control!=='fast'
 const clip=(n,a=0,b=1)=>Math.min(b,Math.max(a,n))
 const smooth=t=>{const n=clip(t);return n*n*(3-2*n)}

 // Set up just outside the centre line, look about a second ahead and
 // unwind towards the exit. A novice leaves more room by the rail.
 const look=s+(novice?.6:1)*v
 let aim=0
 if(c){
   const approach=c.start-c.ease,inside=novice?1.25:2.35
   aim=c.side*(look<c.apex?
     -.65+(inside+.65)*smooth((look-approach)/(c.apex-approach)):
     inside*(1-smooth((look-c.apex)/(c.end-c.apex))))
 }
 // Anticipate the bend and correct the projected offset. Account for
 // rotation already under way and the wheel still unwinding after a key
 // release. The dead band gives a real neutral state between presses.
 const v2=Math.max(100,v*v)
 const bend=d.road.frame(s+v*(novice?.16:.44)).curve*v2
 const accel=bend+3*(aim-x-d.lateral)-.36*(d.yawRate*v-bend)
 const lock=accel*(.10+7/v2)
 const demand=lock-.4*d.steer
 input.steer=digital?(Math.abs(demand)>.24?Math.sign(demand):0):clip(lock,-1,1)
 if(control==='aim'||(control==='skip'&&c?.label==='Hairpin'&&c.pace<23))return input

 // Brake before committing the front tyres. Open the throttle as the
 // corner unwinds unless the next board calls for more braking.
 let target=Infinity
 for(const turn of [c,r.following(s,v)]){
   if(!turn||s>turn.end-turn.ease*.78)continue
   const limit=turn.pace*rate
   if(novice){
     if(s>=turn.start||r.warning(s,v,turn)>.22||d.brake>.5)target=Math.min(target,limit)
     continue
   }
   const dist=Math.max(0,turn.entry-s-(late?-.2:.32)*v)
   const decel=(coast?1.9:late?10:8)+9.81*d.road.frame(s+dist*.5).f.y
   target=Math.min(target,Math.sqrt(limit*limit+2*decel*dist))
 }
 if(digital){
   input.brake=Number(!coast&&v>target+(d.brake>.5?.5:1))
   input.gas=Number(v<target+(d.gas>.5?.08:-.72))
 }else{
   input.brake=clip((v-target-.15)*.85)
   input.gas=input.brake?0:clip(.25+.38*(target-v)+d.road.frame(s).f.y)
 }
 input.boost=(control==='boost'||control==='fast')&&target>v+7&&v>28&&d.heat<.85&&d.charge>0
 return input
}

const round=n=>Math.round(n*100)/100
export function trial(id,car,style,interval=18,rate=1,kit=0){
 const p=newProfile();p.car=car;p.upgrades.fill(kit)
 const d=new Drive(p,id,'ridge',1309),r=d.rally
 d.begin()
 const cards=[]
 let input,rail=0,skid=0,top=0,brake=0,lift=0,boost=0,held=0,released=0,counter=0
 let card={},called
 for(let tick=0;tick<120*420&&!d.finish;tick++){
   const before=d.s,scrape=d.scrape,c=r.next
   if(c&&called===undefined&&r.warning(before,d.speed)>.22){
     called=d.time
     card.call=Math.round(c.start-before)
   }
   if(tick%interval===0){
     const last=input
     input=line(d,style,rate)
     // Isolate the warning from the experienced driver's braking estimate.
     // Stay on gas for 350 ms, then react at the next input opportunity.
     if(style==='board'&&c&&before<c.entry){
       const react=called!==undefined&&d.time-called>=.35
       input.gas=Number(!react||d.speed<c.pace-.9)
       input.brake=Number(react&&d.speed>c.pace+.45)
     }
     if(style!=='analog'&&style!=='fast'){
       assert.ok([-1,0,1].includes(input.steer))
       assert.ok([0,1].includes(input.gas)&&[0,1].includes(input.brake))
       assert.ok(!input.hand&&!(input.brake&&input.gas))
     }
     if(d.racing){
       if(input.steer&&input.steer===last.steer)held++
       if(!input.steer&&last.steer)released++
       if(input.steer*d.yawRate<-.015)counter++
     }
   }
   if(d.racing){
     if(input.brake)brake+=FIXED
     if(!input.gas&&!input.brake)lift+=FIXED
     if(input.boost&&d.charge>0)boost+=FIXED
   }
   d.step(input,FIXED)
   top=Math.max(top,d.kmh)
   if(!scrape&&d.scrape>0)rail++
   if(d.scrape>0)skid+=FIXED
   if(!c)continue
   if(before<c.entry&&d.s>=c.entry)card.entry=d.kmh
   if(before<c.apex&&d.s>=c.apex){
     const elapsed=FIXED*(d.s-c.apex)/(d.s-before)
     card.apex=Math.round(c.apex)
     card.kmh=d.kmh
     card.inside=round((d.x-elapsed*d.lateral)*c.side)
   }
   if(c!==r.next){
     cards.push({turn:r.log.length,sign:Math.round(c.pace*3.6),...card,result:r.log.at(-1)})
     card={};called=undefined
   }
 }
 assert.ok(d.finish&&cards.length===r.corners.length,'Stage did not finish')
 return {id,car,kit,style,interval,rate,time:round(d.time),kmh:top,rail,skid:round(skid),impacts:d.impacts,
   brake:round(brake),lift:round(lift),boost:round(boost),held,released,counter,won:d.won,seal:p.runs[id].seal,
   line:r.line,best:r.best,perfect:r.perfect,earned:d.reward,cards}
}

// Compare driving choices in the same stock Aster on each stage.
function check(rows){
 for(const id of [0,1]){
   const find=(style,rate)=>rows.find(r=>r.id===id&&r.car===0&&r.kit===0&&
     r.style===style&&(rate===undefined||rate===r.rate))
   const key=find('key',1.1),board=find('board')
   assert.ok(key&&board,'Use the stock profiles for --check')
   assert.ok(key.seal===3&&key.rail===0&&key.impacts===0,'Clean stock gold')
   assert.ok(key.held&&key.released&&key.counter&&key.brake&&key.lift&&!key.boost,'Keyboard inputs')
   assert.ok(board.cards.every(c=>c.call>=0&&Math.abs(c.entry-c.sign)<10),'Delayed brake call')
   assert.equal(find('novice').seal,1)
   assert.equal(find('key',1).seal,2)
   assert.equal(find('coast').brake,0)
   assert.ok(find('boost').boost>0)
   for(const style of ['wall','aim','skip']){
     const attempt=find(style)
     assert.ok(attempt.time>key.time,style+' beat clean braking')
     if(style!=='skip')assert.ok(!attempt.won)
   }
 }
}

// A driver who gives up four hairpins can still make the 16-apex cut.
// Compare that time directly with the same driver braking for all twenty.
const runs=[
 ['wall'],['aim'],['skip',18,1.1],['late',30,1.1],['novice',30,.92],
 ['coast'],['board'],['key'],['key',18,1.1],['boost',18,1.1],['analog',12,1.06],['fast',12,1.1]
]
if(fileURLToPath(import.meta.url)===process.argv[1]){
 inspect()
 const rows=[],args=process.argv.slice(2)
 const cases=args.includes('--sweep')?[.7,.85,1,1.1,1.15].map(rate=>['key',18,rate]):runs
 for(const id of [0,1])for(const car of args.includes('--cars')?[0,1,2]:[0]){
   for(const [style,interval,rate] of cases){
     const row=trial(id,car,style,interval,rate,args.includes('--max')?3:0)
     rows.push(row)
   }
 }
 console.table(rows.map(({id,car,style,interval,rate,time,line,perfect,rail,impacts,brake,lift,boost,seal})=>
   ({id,car,style,interval,rate,time,line,perfect,rail,impacts,brake,lift,boost,seal})))
 const dir='lowbeam.local/pass-handling'
 const name=args.find(arg=>!arg.startsWith('--'))||'control'
 assert.match(name,/^[\w.-]+$/)
 mkdirSync(dir,{recursive:true})
 writeFileSync(dir+'/'+name+'.json',JSON.stringify(rows,null,1))
 if(args.includes('--check'))check(rows)
}
