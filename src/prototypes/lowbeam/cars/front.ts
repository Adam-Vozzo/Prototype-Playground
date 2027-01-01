import { plateFit } from './plate-fit'
import { badge } from './insignia'
import { deck, face, side } from './panels'
import { lerp, mid, plus, sides, step, tau } from './loft'
import type { P, Surface, XY } from './loft'
import type { Parts } from './finishes'

export const HEAD={x:.612,y:.516,z:-2.187} as const
const rubber=0x11161d
const iron=0x303841
const ink=0x090e14
const edge=-2.1
const lower=.155,upper=.378,shelf=.443,brow=.593
const width=(y:number)=>side(1,edge,y)[0]
const mouth=(t:number)=>lerp(.439,.511,t)
const duct=(t:number)=>lerp(.55,.581,t)
const wing=(t:number)=>lerp(.746,.771,t)
const corner=(t:number)=>lerp(.345,.27,t)
const round=(x:number,y:number)=>y-.019*step(.682,.767,x)*step(.526,brow,y)

// Open, indexed patches around the three inlet apertures and both headlamp
// housings. The four columns run all the way from the sill to the hood, so
// each return has an actual edge to attach to instead of a graphic on paint.
function shell({paint}:Parts,s:number) {
  const at=(part:number,u:number,y:number):P=>{
    const bottom=Math.min(1,Math.max(0,(y-lower)/(upper-lower)))
    const high=Math.min(1,Math.max(0,(y-shelf)/(brow-shelf)))
    const join=step(upper,shelf,y)
    const spans=[0,lerp(mouth(bottom),corner(high),join),
      lerp(duct(bottom),.535,join),lerp(wing(bottom),.771,join),width(round(.8,y))]
    const x=lerp(spans[part],spans[part+1],part===3?1-(1-u)**2:u)
    return face(-1,x*s,round(x,y))
  }
  const normal=([x,y]:P):P=>{
    const k=.0004
    const z=(a:number,b:number)=>face(-1,a,b)[2]
    return [(z(x+k,y)-z(x-k,y))/(2*k),(z(x,y+k)-z(x,y-k))/(2*k),-1]
  }
  for(const c of [0,1,2,3]){
    const n=[10,6,9,5][c]
    const band=(from:number,to:number,rows:number)=>{
      paint.skin(n,rows,(u,v)=>at(c,u,lerp(from,to,v)),0xffffff,s>0,normal)
    }
    band(.108,lower,5)
    if(c===1||c===3)band(lower,upper,9)
    band(upper,shelf,7)
    if(c===0||c===3)band(shelf,brow,7)
    paint.skin(n,4,(u,v)=>{
      const p=at(c,u,brow)
      const top=deck(p[0]/width(p[1]),edge)
      const y=lerp(p[1],top[1],v)
      const q=face(-1,p[0]/width(p[1])*width(y),y)
      return mid(q,top,step(.66,1,v))
    })
  }
}

function bucket({black,trim,metal,amber,head,glass}:Parts,s:number) {
  const p=(u:number,v:number,d:number):P=>{
    const x=lerp(corner(v),.771,u)
    return face(-1,s*x,round(x,lerp(shelf,brow,v)),d)
  }
  // Rolled graphite bezel, fluted silver reflector and a separate rubber
  // weatherstrip. Only the convex projector lenses reach the outer rim.
  for(const i of [0,1]){
    const ends:Surface[]=[(t,k)=>p(t,i,.003-.051*k),(t,k)=>p(i,t,.003-.051*k)]
    for(const [j,wall] of ends.entries()){
      const n=j?7:16
      trim.skin(n,2,wall,(_,v)=>v===0?0x414b58:v===1?ink:0x222935)
      black.rail(n,t=>wall(t,0),.008,rubber)
      metal.rail(n,t=>wall(t,.206),.0042,i===0?0xbdc6ca:0x696e76)
    }
  }
  black.skin(15,6,(u,v)=>p(u,v,-.048),rubber)
  metal.skin(102,3,(u,v)=>{
    const tooth=Math.round(u*102)%3
    return p(.015+.969*u,.068+.849*v,tooth===1?-.035:-.041)
  },(u,v)=>v===1?0x3b424b:Math.round(u*102)%3===1?0x979ea5:0x4f5763)
  for(const i of [0,1]){
    trim.skin(14,1,(u,v)=>p(.013+.974*u,.058+.83*i+.054*v,-.021),i?0x2c343c:0x414b54)
  }
  const lamp=(x:number,lit:boolean)=>{
    const form=(u:number,r:number,d:number)=>face(-1,s*(x+r*Math.cos(tau*u)),HEAD.y+r*Math.sin(tau*u),d)
    const ring=(profile:XY[],colors:number[])=>{
      const k=profile.length-1
      metal.skin(28,k,(u,v)=>{
        const [r,d]=profile[Math.round(v*k)]
        return form(u,r,d)
      },(u,v)=>v===.5&&Math.round(u*28)%2?0x606775:colors[Math.round(v*k)])
    }
    trim.skin(28,1,(u,v)=>form(u,.069-.003*v,-.045+.043*v),rubber)
    ring([[.066,-.012],[.066,-.001],[.062,.002],[.057,.001],[.048,-.013]],
      [0x484d58,0xbac7d1,0xe6eff0,0x9aabb4,0x434e5b])
    if(lit){
      head.skin(28,4,(u,v)=>form(u,.05*v,.007-.018*v*v),0xffffff,false,undefined,
        (u,v)=>[.5+.5*v*Math.cos(tau*u),.5+.5*v*Math.sin(tau*u)])
    }else{
      ring([[.047,-.014],[.04,-.019],[.034,-.007]],[0x8da3bb,0x252d35,0xc5cfde])
      metal.skin(24,4,(u,v)=>form(u,.035*v,.004-.014*v*v),
        (_,v)=>v<.52?0x6588ad:v<.83?0x304d65:0x19252f)
    }
  }
  lamp(.438,false)
  lamp(HEAD.x,true)
  // A common curved cover across the two bowls and the indicator. Seat the
  // ends in the graphite strip and clear the projector at its highest point.
  glass.pane(16,6,(u,v)=>p(.012+.976*u,.029+.942*v,
    .0065+.009*(1-(2*v-1)**4)*(1-(2*u-1)**6)),'lamp')
  const cornerGlass=(u:number,v:number,d:number)=>face(-1,s*lerp(.691,.754,u),lerp(.462,.566,v)-.006*u,d)
  trim.skin(5,3,(u,v)=>cornerGlass(u,v,-.024),iron)
  amber.skin(5,3,(u,v)=>cornerGlass(.05+.89*u,.061+.866*v,-.017))
  black.skin(7,3,(u,v)=>side(s,lerp(-2.1,-1.922-.062*v,u),lerp(.456,.536,v)+.02*u,.004),iron)
  amber.skin(8,3,(u,v)=>side(s,lerp(-2.1,-1.938-.062*v,u),lerp(.462,.528,v)+.02*u,.007))
}

function cooler({paint,trim,metal,black}:Parts,s:number) {
  // The opening tapers down into a separate aluminium charge cooler. The end
  // tanks and the two black support stays interrupt the run of the fins.
  const lip:Surface=(u,v)=>face(-1,s*u*mouth(v),lerp(lower,upper,v),.001)
  const back:Surface=(u,v)=>[s*u*lerp(.405,.465,v),lerp(.17,.354,v),-2.111]
  for(const k of [0,1]){
    paint.skin(12,3,(u,v)=>mid(lip(u,k),back(u,k),v*.43),
      (_,v)=>v===0?0xffffff:k===0?0x8a919f:0x49515c)
    trim.skin(12,1,(u,v)=>mid(lip(u,k),back(u,k),.426+.574*v),rubber)
  }
  paint.skin(5,8,(u,v)=>mid(lip(1,v),back(1,v),.472*u),
    u=>u<.2?0xffffff:u>.5?0x59616c:0x979ea6)
  trim.skin(1,8,(u,v)=>mid(lip(1,v),back(1,v),.47+.53*u),rubber)
  black.skin(8,4,back,ink)
  for(const k of [0,1]){
    black.rail(11,t=>mid(lip(t,k),back(t,k),.242),.005,0x191d25)
  }
  black.rail(7,t=>mid(lip(1,t),back(1,t),.296),.005,0x151b22)
  black.box([s*.17,.264,-2.125],[.344,.151,.023],0x171d23)
  for(let k=0;k<10;k++){
    const y=.197+.014*k
    metal.skin(2,2,(u,v)=>[s*.344*u,y+v*.005,-2.139-.004*Math.sin(Math.PI*v)],
      (_,v)=>v===.5?0x9ba2a1:v===1?0x5a666d:0x313b43)
  }
  // Shadow ribs stand proud of the core. More legible than a single dark slot.
  for(let i=0;i<9;i++){
    const x=s*(.021+.038*i)
    trim.box([x,.261,-2.144],[.003,.147,.004],0x252d35)
  }
  metal.pod([s*.365,.263,-2.13],[.031,.078,.021],0x686e72,.53,10)
  trim.rod([s*.394,.264,-2.127],[s*.439,.264,-2.119],.052,0x343940,10)
  metal.rod([s*.4,.264,-2.129],[s*.412,.264,-2.126],.055,0x92989a,10)
  const stay=(u:number,v:number):P=>[s*(lerp(.206,.29,v)+.024*u),lerp(.151,.378,v),-2.18-.016*v]
  trim.skin(1,2,stay,0x242e38)
  metal.skin(1,1,(u,v)=>plus(stay(.143*u,v),[0,0,-.001]),0x7b8083)
  for(const k of [0,1]){
    trim.skin(1,2,(u,v)=>plus(stay(k,v),[0,0,.021*u]),ink)
  }
}

function fog({paint,black,amber,trim,metal}:Parts,s:number) {
  const lip:Surface=(u,v)=>face(-1,s*lerp(duct(v),wing(v),u),lerp(lower,upper,v),.001)
  const socket:Surface=(u,v)=>face(-1,s*lerp(duct(v)+.013,wing(v)-.014,u),lerp(.174,.357,v),-.054)
  for(const k of [0,1]){
    for(const j of [0,1]){
      const wall:Surface=(t,d)=>j?mid(lip(t,k),socket(t,k),d):mid(lip(k,t),socket(k,t),d)
      paint.skin(7,3,wall,(_,v)=>v===0?0xffffff:v<.5?0x848992:0x2c3038)
      black.rail(7,t=>wall(t,.583),.005,rubber)
    }
  }
  black.skin(6,5,socket,rubber)
  const fog=(u:number,v:number,d:number)=>plus(socket(.046+.919*u,.48+.447*v),[0,0,-d])
  metal.skin(5,3,(u,v)=>fog(u,v,.009),0x60656c)
  amber.skin(6,3,(u,v)=>fog(.054+.892*u,.106+.788*v,.015+.004*Math.sin(u*Math.PI)))
  for(let i=0;i<2;i++){
    trim.skin(7,2,(u,v)=>plus(socket(u,.12+.193*i+.056*v),[0,0,-.009-.028*v]),
      (_,v)=>v===1?0x596068:0x252a32)
  }
}

function splitter({trim,paint,metal,black}:Parts,s:number) {
  // A thick polyurethane apron leads into a stepped dark blade. The corner
  // turns continuously into the spat just ahead of the front wheel.
  const profile:XY[]=[[.151,0],[.136,.009],[.123,.024],[.108,.03],[.101,.026],[.096,.014]]
  const section=(t:number,i:number):P=>{
    const [y,d]=profile[i]
    if(t>1)return side(s,lerp(edge,-1.697,t-1),y,d+.01*(t-1)**3)
    const q=Math.sin(t*Math.PI/2)
    const p=face(-1,s*q*width(y),y,d*(1-q**6))
    return plus(p,[s*d*q**5,0,0])
  }
  const blade=(t:number,i:number):P=>{
    const [d,y]=[[.011,.104],[.047,.096],[.052,.09],[.051,.068],[.029,.066],[-.067,.073]][i]
    if(t>1)return side(s,lerp(edge,-1.697,t-1),y,d+.008*(t-1)**3)
    const q=Math.sin(t*Math.PI/2)
    return plus(face(-1,s*q*width(y),y,d*(1-q**6)),[s*d*q**5,0,0])
  }
  for(const j of [0,1]){
    const n=j?9:23
    paint.skin(n,5,(u,v)=>section(j+u,Math.round(v*5)))
    trim.skin(n,5,(u,v)=>blade(j+u,Math.round(v*5)),(_,v)=>v<.31?0x353942:v>.68?ink:0x1b2129)
    black.rail(n,t=>section(j+t,4),.004,rubber)
  }
  for(const i of [0,1]){
    const lip=i?blade:section
    const cap=Array.from({length:6},(_,k)=>lip(2,k))
    const part=i?trim:paint
    part.section(cap,cap.map(p=>plus(p,[0,0,.003])),i?iron:0xd4d4d4)
  }
  for(const x of [.351,.671]){
    const p=face(-1,s*x,.097,.036)
    metal.pod(p,[.007,.002,.007],0x858990,.8,7)
  }
}

export function asterFront(parts:Parts) {
  const {black,plate}=parts
  for(const s of sides){
    shell(parts,s)
    bucket(parts,s)
    cooler(parts,s)
    fog(parts,s)
    splitter(parts,s)
  }
  badge(parts,-1,.524,face)
  const tag=(u:number,v:number,d=0):P=>[-.298-.33*(u-.5),.219+.162*v,-2.249+.021*(u-.5)-.008*v+d]
  const lip=(d:number)=>[tag(-.021,-.039,d),tag(-.021,1.039,d),tag(1.021,1.039,d),tag(1.021,-.039,d)]
  black.section(lip(.003),lip(.021),0x24282d)
  plate.skin(1,1,tag)
  plateFit(parts,-1,tag)
  for(const x of [-.201,-.397])black.box([x,.387,-2.222],[.022,.055,.032],0x232834)
}
