import { lerp, mid, sides, tau } from '../cars/loft'
import type { P } from '../cars/loft'
import { belt, capPoint, edgeX, endZ, face, header, side } from './coachwork'
import { abs, chrome, coal, seal } from './finishes'
import type { Parts } from './finishes'

// A pane has a painted reveal, a rolled gasket and an actual aperture. The
// glass runs behind the gasket. The quarter lights are blanked with dark film.
type Span=(u:number,v:number,depth:number)=>P
function pane({paint,trim,glass}:Parts,at:Span,w:number,h:number,n:number,tint=0xffffff) {
  const rows=[0,.025,.041,.06,.091,.136,.227,.39,.53,.67,.824,.883,.92,.951,.975,1]
  const m=rows.length-1
  function edge(k:number,v:number,d:number) {
    const r=.052
    const y=Math.max(0,r-h*Math.min(v,1-v))
    return (k<0?0:1)-k*(d+r-Math.sqrt(Math.max(0,r*r-y*y)))/w
  }
  for(const k of sides){
    const ys=(v:number)=>rows[Math.round(v*m)]
    const skin=(u:number,v:number)=>{
      const t=ys(v)
      return at(lerp(k<0?0:1,edge(k,t,.032),u),t,0)
    }
    paint.skin(3,m,skin)
    trim.skin(3,m,(u,v)=>{
      const t=ys(v)
      return at(edge(k,t,[.03,.036,.058,.065][Math.round(u*3)]),t,[.001,.008,.005,-.014][Math.round(u*3)])
    },u=>u>.71?coal:seal)
    const across=(u:number,t:number,d:number)=>at(lerp(edge(-1,t,.028),edge(1,t,.028),u),t,d)
    trim.skin(n,3,(u,v)=>{
      const i=Math.round(v*3),t=[0,.008,.028,.041][i]/h
      return across(u,k<0?t:1-t,[.001,.008,.004,-.011][i])
    },seal)
  }
  glass.skin(n,m,(u,v)=>{
    const t=lerp(.021/h,1-.021/h,rows[Math.round(v*m)])
    return at(lerp(edge(-1,t,.047),edge(1,t,.047),u),t,-.006)
  },tint)
}

function flanks(parts:Parts,s:number) {
  const {paint,metal,trim,ink}=parts
  const bounds=[(y:number)=>endZ(-1,y),()=>-.663,()=>-.584,()=>.848,(y:number)=>endZ(1,y)]
  const surface=(index:number):Span=>(u,v,d)=>{
    const y=lerp(belt,header,v)
    return side(s,lerp(bounds[index](y),bounds[index+1](y),u),y,d)
  }
  const cab=surface(0),slider=surface(2),blind=surface(3)
  pane(parts,cab,1.05,header-belt,8)
  paint.skin(2,15,(u,v)=>surface(1)(u,v,0))
  pane(parts,slider,1.43,header-belt,8,0x969da6)
  pane(parts,blind,1.15,header-belt,8,0x929dbe)
  const mullion=(surface:Span,u:number,w:number)=>{
    trim.skin(3,12,(a,v)=>surface(u+(a-.5)*w,v,[.0,.007,.007,-.019][Math.round(3*a)]),seal)
    metal.skin(1,10,(a,v)=>surface(u+(a-.5)*.004,v,.0083),0x75787d)
  }
  mullion(slider,.539,.026)
  // The forward quarter-light has its own nearly vertical divider.
  trim.skin(3,13,(u,v)=>{
    const p=cab(.057,.04+.92*v,0)
    return side(s,lerp(-1.569,-1.364,v)+.022*(u-.5),p[1],[.002,.007,.007,-.018][Math.round(3*u)])
  },seal)
  // Pleated curtain pinned behind the old passenger compartment.
  trim.skin(45,4,(u,v)=>{
    const p=slider(u,v,-.055-.014*Math.cos(45*u*Math.PI))
    p[1]+=.021*(1-v)*Math.sin(u*13)
    return p
  },(u,v)=>v<.1?0x19141e:Math.round(u*45)%2?0x562b32:0x38202c)
  trim.skin(12,10,(u,v)=>blind(u,v,-.021),0x0b1520)
  ink.ink('station',14,10,(u,v)=>blind(.5-s*(u-.5)*.828,.166+.661*v,.001),[.114])
  for(const yz of [[1.105,.96],[1.716,.96]]) {
    metal.pod(slider(yz[1],(yz[0]-belt)/(header-belt),.006),[.006,.009,.009],0x8f979c,.69,7)
  }
  // Rain visor and a continuous folded eave.
  trim.skin(16,2,(u,v)=>cab(u*.95+.027,1-.071*v,.01+.021*v),0x212e3b)
  for(const [h,d,r,tone] of [[1.83,.008,.013,abs],[1.84,.014,.006,0x8996a4]]) {
    const batch=tone===abs?trim:metal
    batch.rail(14,t=>side(s,lerp(endZ(-1,h),endZ(1,h),t),h,d),r,tone,5)
  }
}

function screen(parts:Parts) {
  const {paint,trim,metal,ink}=parts
  const at:Span=(u,v,d)=>{
    const y=lerp(belt,header,v)
    return face(-1,(2*u-1)*(edgeX(-1,y)-.068),y,d)
  }
  pane(parts,at,1.5,header-belt,32)
  for(const s of sides){
    paint.skin(9,15,(u,v)=>{
      const y=lerp(belt,header,v)
      const w=edgeX(-1,y)
      return face(-1,s*(w-.068*(1-u)**2),y)
    })
    const blade=(u:number,d:number)=>at((s<0?.056:.52)+.418*u,.065+u*.045,d)
    const pivot=at(s<0?.373:.84,.004,.013)
    trim.pod(pivot,[.027,.016,.018],seal,.7,9)
    trim.rail(8,u=>mid(pivot,blade(.51,.026),u),.008,abs,5)
    trim.rail(16,u=>blade(u,.015),.008,seal,5)
    metal.rail(8,u=>blade(.14+.72*u,.022+.006*Math.sin(Math.PI*u)),.003,0x686b6d)
    for(const u of [.17,.83])trim.rod(blade(.52,.027),blade(u,.019),.003,abs,4)
    trim.pod(face(-1,s*.444,1.006,.006),[.022,.01,.014],seal,.4,8)
  }
  // A retained airport service card on the driver's side of the glass.
  ink.ink('pass',5,4,(u,v)=>at(.878-.117*u,.17+.135*v-.026*u,-.017),[.13])
  trim.skin(24,2,(u,v)=>at(.042+.916*u,.86+.112*v,-.022),0x152231)
}

function roof({paint,trim,metal}:Parts) {
  // Loft through the last fold over the windows. The centre is arched in
  // both directions, with ribs terminating short of the windscreen header.
  for(const s of sides) {
    paint.skin(26,5,(u,v)=>{
      const y=lerp(header,1.886,v)
      return side(s,lerp(endZ(-1,y),endZ(1,y),u),y)
    })
    for(const end of sides){
      paint.skin(20,5,(u,v)=>capPoint(end,s,u,lerp(header,1.886,v)))
    }
  }
  const panel=(u:number,v:number,d=0):P=>{
    const x=(2*u-1)*edgeX(-1,1.886)
    const start=face(-1,x,1.886),tail=face(1,x,1.886)
    const b=mid(start,tail,v)
    b[1]+=(.047-.022*(u*2-1)**2)*Math.sin(Math.PI*v)**.32*(1-(2*u-1)**8)+d
    return b
  }
  paint.skin(36,20,(u,v)=>panel(u,v))
  for(const t of [-.535,-.275,0,.275,.535]){
    paint.skin(4,12,(u,v)=>{
      const taper=Math.min(1,v*14,(1-v)*14)
      return panel(.5+(t+.049*(u-.5)*(.12+.88*taper))/1.47,.18+.756*v,.01*Math.sin(Math.PI*u)*taper-.001)
    },0xeaeff4)
  }
  const boot=panel(.823,.707,.004)
  trim.pod(boot,[.044,.025,.074],seal,.43,11)
  const tip:P=[boot[0]+.038,2.326,boot[2]+.209]
  metal.rod(boot,mid(boot,tip,.165),.013,0x8d929b,8,.009)
  trim.rod(mid(boot,tip,.12),tip,.0043,seal,6,.0028)
  trim.pod(tip,[.005,.009,.005],abs,.64,6)
}

function mirrors({paint,metal,trim,glass}:Parts,s:number) {
  const start=side(s,-1.788,1.107,.003)
  trim.pod(start,[.039,.047,.066],seal,.54,11)
  const pivot:P=[s*1.002,1.144,-1.823]
  trim.rod(start,pivot,.027,abs,9,.021)
  trim.rod(pivot,[s*1.015,1.226,-1.842],.021,seal,8)
  trim.pod(pivot,[.024,.023,.026],0x333a42,.8,9)
  // Shell, boot and convex glass share the same tilted lip. The dark
  // return has enough depth to cover the insert at a grazing angle.
  const arc=(u:number,scale:number,d:number):P=>{
    const a=u*tau
    const round=(t:number)=>Math.sign(t)*Math.abs(t)**.33
    const x=.086*round(Math.cos(a))*scale,y=.115*round(Math.sin(a))*scale
    return [s*1.013+x,1.285+y,-1.847+d+.231*s*x]
  }
  const shell=[[.002,-.066],[.63,-.06],[.861,-.045],[.979,-.021],[1,.019],[1,.044]]
  paint.skin(24,5,(u,v)=>{
    const [scale,d]=shell[Math.round(5*v)]
    return arc(u,scale,d)
  })
  trim.skin(24,4,(u,v)=>{
    const [scale,d]=[[1,.04],[1,.059],[.946,.067],[.829,.067],[.811,.048]][4*v]
    return arc(u,scale,d)
  },(_,v)=>v<.25?0x373d43:seal)
  const insert=(u:number,v:number,d=0)=>arc(u,.819*v,.053+.007*(1-v*v)+d)
  metal.skin(24,4,(u,v)=>insert(u,v),0x9dafc1)
  glass.skin(24,3,(u,v)=>insert(u,v,.001),0x8e9daf)
}

function inside({trim,metal,ink}:Parts) {
  // Only the front seats are exposed. The rails and blackout partition are
  // visible through both front windows when the key light crosses the glass.
  trim.box([0,1.158,-.646],[1.614,1.273,.042],0x0f131b)
  trim.skin(20,2,(u,v)=>face(-1,(2*u-1)*.81,.793+.26*v,-.037),seal)
  trim.box([0,.932,-1.769],[1.54,.232,.429],abs)
  trim.pod([.373,1.057,-1.674],[.325,.099,.163],seal,.48,14)
  trim.box([0,.726,-1.232],[1.58,.072,1.311],seal)
  for(const s of sides){
    const x=.406*s
    trim.pod([x,1.017,-.933],[.292,.358,.106],0x393c48,.417,16)
    trim.pod([x,1.11,-1.024],[.206,.226,.026],0x39313c,.49,12)
    for(const k of sides){
      metal.rod([x+k*.091,1.345,-.94],[x+k*.091,1.42,-.939],.008,chrome,7)
      trim.pod([x+k*.21,1.11,-1.01],[.051,.21,.085],0x272936,.6,10)
    }
    trim.pod([x,1.479,-.936],[.155,.107,.086],0x363843,.45,13)
    trim.rail(8,t=>[x+(t-.5)*.255,1.46+.068*Math.sin(t*Math.PI),-1.024],.004,0x7e5343)
    trim.box([s*.798,.876,-1.319],[.052,.376,1.308],abs)
    trim.box([s*.747,.959,-1.112],[.078,.041,.402],seal)
    metal.box([s*.752,1.013,-1.14],[.045,.019,.106],0x84898d)
    trim.box([s*.782,1.712,-1.077],[.062,.032,.218],0x5a5f64)
    trim.box([s*.366,1.727,-1.534],[.498,.111,.036],0x272a30,-.286)
    for(let i=0;i<8;i++){
      trim.box([x-.152+i*.041,1.036,-1.868],[.016,.033,.135],coal)
    }
  }
  const centre:P=[.412,1.142,-1.489]
  const onWheel=(a:number):P=>[centre[0]+.191*Math.cos(a),centre[1]+.146*Math.sin(a),centre[2]-.119*Math.sin(a)]
  trim.rail(28,u=>onWheel(u*tau),.019,seal,7)
  trim.rod([.412,1,-1.693],centre,.045,abs)
  trim.pod(centre,[.105,.051,.065],abs,.45,11)
  for(const a of [-Math.PI/2,.175,Math.PI-.175])trim.rod(centre,onWheel(a),.023,seal,6)
  trim.rod([0,1.79,-1.581],[0,1.685,-1.539],.015,seal)
  trim.pod([0,1.671,-1.553],[.133,.044,.021],abs,.47,12)
  trim.rail(6,u=>[.051+.008*u,1.64-.093*u,-1.552],.0018,0xa38e6e)
  ink.label('emblem',[.059,1.517,-1.552],-.059,.057,[.063])
  // Vacuum cup and two stacked jewel cases left on the dashboard.
  const cup:P=[-.552,1.046,-1.746]
  trim.rod(cup,[-.552,1.178,-1.746],.03,0x885243,14,.041)
  trim.rod([-.552,1.173,-1.746],[-.552,1.187,-1.746],.043,0xbeb3a3,14,.041)
  trim.rod([-.552,1.187,-1.746],[-.552,1.19,-1.746],.041,0x352d2e,14,.0001)
  for(const k of [0,1]){
    trim.box([-.311+k*.014,1.061+k*.023,-1.804],[.131,.022,.083],k?0x8c735c:0x3e5b68)
    trim.box([-.311+k*.014,1.062+k*.023,-1.847],[.093,.011,.004],0xd1ceb9)
  }
  // Dark returns below the leading edge of the screen.
  trim.skin(20,1,(u,v)=>{
    const x=2*u-1
    const h=.976+.079*v
    return [x*.808,h,lerp(-1.7,face(-1,x*.808,h,-.033)[2],v)]
  },seal)
}

export function cab(parts:Parts) {
  for(const s of sides){flanks(parts,s);mirrors(parts,s)}
  screen(parts)
  roof(parts)
  inside(parts)
}
