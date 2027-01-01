import { lerp, sides, tau } from '../cars/loft'
import type { P } from '../cars/loft'
import { face } from './coachwork'
import { abs, chrome, coal, oxblood, seal } from './finishes'
import type { Light, Parts } from './finishes'

function plate({metal,trim,ink}:Parts,e:number) {
  const y=.321,z=e*2.287
  trim.box([0,y,z-e*.029],[.372,.198,.06],seal)
  metal.box([0,y,z+e*.003],[.344,.174,.009],0x9c9b97)
  ink.label('plate',[0,y,z+e*.008],.33*e,.165,[e>0?.174:.114])
  for(const s of sides){
    const bolt=(d:number):P=>[s*.113,y+.052,z+e*d]
    metal.rod(bolt(.008),bolt(.013),.007,chrome,7)
    metal.rod(bolt(.013),bolt(.0134),.007,0x919394,7,.0001)
  }
}

function nose({trim,metal,ink,paint}:Parts) {
  const band=(u:number,y:number,d:number)=>face(-1,(u*2-1)*.865,y,d)
  trim.skin(44,5,(u,v)=>band(u,.575+.27*v,.014),seal)
  metal.skin(48,2,(u,v)=>band(u,.833+v*.019,[.008,.018,.009][2*v]),chrome)
  metal.skin(48,1,(u,v)=>band(u,.57+.009*v,.016),0x687279)
  trim.skin(18,1,(u,v)=>band(u,.608+.208*v,.018),coal)
  for(let i=0;i<5;i++){
    const y=.617+i*.04
    trim.skin(16,3,(u,v)=>face(-1,lerp(-.341,.341,u),y+.023*v,[.02,.034,.036,.022][Math.round(v*3)]),abs)
    metal.skin(12,1,(u,v)=>face(-1,lerp(-.338,.338,u),y+.016+.004*v,.0368),i%2?0x898e93:0x4c565f)
  }
  trim.pod([0,.719,-2.21],[.094,.063,.019],seal,.55,13)
  ink.label('emblem',[0,.719,-2.231],-.116,.098,[.172])
  // Folded edges, black lamp wells, separate high/low reflectors, corner
  // indicators and a little lit parking bulb in the outboard chamber.
  for(const s of sides){
    const at=(x:number,y:number,d:number)=>face(-1,s*x,y,d)
    const beam=(u:number,v:number,d:number):P=>at(lerp(.321-.035*v,.769,u),.613+.191*v,d)
    trim.skin(16,3,(u,v)=>beam(u,v,.029),coal)
    for(const v of [0,1])metal.skin(17,2,(u,t)=>beam(u,v,.01+t*.026),0xb4b4ad)
    for(const u of [0,1])trim.skin(1,2,(t,v)=>beam(u,v,.026*t+.011),abs)
    for(const [i,[a,b]] of [[.017,.392],[.409,.985]].entries()){
      const lens=(u:number,v:number,d:number)=>beam(lerp(a,b,u),.032+.934*v,d)
      metal.skin(10,3,(u,v)=>lens(u,v,.035),0x978e7d)
      ink.ink('beam',10,4,(u,v)=>lens(.025+.95*u,.05+.9*v,.038+.005*Math.sin(Math.PI*u)),[i?.23:.065],i?0xfff1d2:0xd1d8db)
    }
    trim.skin(8,3,(u,v)=>at(.77+.103*u,.597+.227*v,.026),abs)
    ink.ink('indicator',10,3,(u,v)=>at(.775+.093*u,.61+.195*v,.031+.004*Math.sin(Math.PI*v)),[1.02])
    paint.skin(8,2,(u,v)=>at(.867+.014*u,.568+.275*v,.012),0xe0e3e7)
    // Slots in the front air dam, with individual brows over the amber fogs.
    const fog=(x:number,y:number,d:number)=>at(.604+x*.136,.255+y*.061,d)
    const housing=[[1,.022],[1,.059],[.942,.074],[.863,.077],[.842,.07]]
    trim.skin(24,4,(u,v)=>{
      const [r,d]=housing[Math.round(v*4)]
      const flat=(a:number)=>Math.sign(a)*Math.abs(a)**.31*r
      return fog(flat(Math.cos(tau*u)),flat(Math.sin(tau*u)),d)
    },(_,v)=>v<.45?seal:abs)
    trim.skin(10,2,(u,v)=>fog(.92*(2*u-1),.91*(2*v-1),.062),coal)
    const slot=(u:number,v:number,d:number)=>fog((u-.5)*(1.55+.058*v),1.29*(v-.5),d)
    metal.skin(10,1,(u,v)=>slot(u,v,.069),0xa8a297)
    ink.ink('fog',10,3,(u,v)=>slot(.017+.966*u,.04+.92*v,.072+.002*Math.sin(Math.PI*v)),[.302])
    trim.skin(8,1,(u,v)=>at(.18+.268*u,.206+.111*v,.044),coal)
    ink.ink('inlet',6,2,(u,v)=>at(.19+.242*u,.215+.094*v,.047),[0],0x6f7379)
    for(const h of [.215,.253,.291])metal.skin(6,1,(u,v)=>at(.19+.245*u,h+.006*v,.05),0x4a4c52)
    trim.rail(16,u=>at(.806+.024*u,.84+.208*u,.003),.003,seal)
  }
  trim.rail(32,u=>band(u,.91,.002),.003,seal)
  trim.rail(32,u=>band(u,1.044,.002),.006,abs)
}

function tail({trim,metal,ink}:Parts,s:number) {
  // Ribbed lenses wrap onto the flank. A smoked lip lets the individual
  // parking bars sit some distance inside the corners.
  const lamp=(u:number,v:number,d:number)=>{
    const y=lerp(.565,1.074,v)
    const x=lerp(.729-.006*v,.874-.018*v,1-(1-u)**1.37)
    return face(1,s*x,y,d)
  }
  trim.skin(14,5,(u,v)=>lamp(u,v,.019),seal)
  for(const u of [0,1])trim.skin(1,4,(t,v)=>lamp(u,v,t*.021-.002),abs)
  for(const v of [0,1])trim.skin(13,2,(u,t)=>lamp(u,v,t*.021),seal)
  const stack=(a:number,b:number,tint:number,l:Light)=>{
    const pos=(u:number,v:number)=>lamp(.037+.918*u,lerp(a,b,v),.022+.005*Math.sin(Math.PI*v))
    if(a>.7)ink.ink('indicator',12,4,pos,l,tint)
    else if(a<.12)ink.ink('beam',12,4,pos,l,tint)
    else ink.ink('tail',12,4,pos,l,tint)
  }
  stack(.025,.158,0xbaafb4,[.054])
  stack(.174,.277,oxblood,[.096])
  stack(.294,.497,0xffbbbb,[1.55])
  stack(.511,.71,0xffbbc4,[1.64])
  stack(.728,.973,0xbc7455,[.068])
  for(const v of [.38,.59]){
    ink.ink('white',10,1,(u,t)=>lamp(.09+.72*u,v+.037*t,.0285),[1.14],0xff3826)
  }
  metal.skin(8,1,(u,v)=>lamp(.11+.76*u,.987+.009*v,.022),0xb3aca7)
  trim.box([s*.591,.268,2.2],[.218,.056,.036],seal)
  ink.ink('tail',4,1,(u,v)=>[s*(.491+.2*u),.249+v*.037,2.22],[.19],0xa02c36)
  trim.box([s*.102,.472,2.283],[.078,.022,.019],seal)
  ink.label('white',[s*.102,.46,2.294],.067,.008,[1.32],0xffe0a6)
}

export function optics(parts:Parts) {
  nose(parts)
  for(const s of sides){plate(parts,s);tail(parts,s)}
}
