import { underfloor } from './underfloor'
import { bumperJoint, foldedGap } from './shut-line'
import { doorPull } from './door-pull'
import { sillEnd, wheelHouse } from './wheel-house'
import type { HoodCuts } from './hood-cut'
import { IBIS_BODY } from './ibis-spec'
import { bell, lerp, mid, plus, sides, spline, step, tau } from './loft'
import type { Cut, DoorCuts } from './door-cut'
import type { P, XY } from './loft'
import type { Parts } from './finishes'

export const axles=[IBIS_BODY.frontZ,IBIS_BODY.rearZ] as const
export const coal=0x0c141a
export const iron=0x26303a
export const seal=0x131a20
const wheel=IBIS_BODY.tyreRadius
const arch=.35
const archSteps=28
export const start=-1.982,finish=1.999
const waist=spline([[start,.779],[-1.907,.819],[-1.716,.875],[-1.427,.905],[-1.29,.909],
  [-1.071,.895],[-.805,.874],[-.41,.862],[-.103,.854],[.156,.864],[.474,.899],
  [.79,.925],[1.235,.945],[1.53,.939],[1.811,.916],[1.931,.894],[finish,.854]])
const shoulder=spline([[start,.525],[-1.875,.583],[-1.678,.697],[-1.441,.754],[-1.29,.763],
  [-1.103,.756],[-.8,.736],[-.459,.751],[.006,.787],[.398,.842],[.682,.883],[.948,.899],
  [1.26,.907],[1.591,.897],[1.881,.882],[finish,.858]])
const floor=spline([[start,.109],[-1.764,.119],[-.94,.137],[-.159,.133],[.88,.136],[1.58,.153],[1.86,.182],[finish,.215]])
const centre=spline([[start,.466],[-1.904,.497],[-1.733,.574],[-1.4,.657],[-1.127,.709],
  [-.688,.719],[-.066,.72],[.397,.767],[.654,.797],[1.24,.804],[1.573,.831],[1.8,.848],[finish,.842]])
const fore=spline([[.086,2.132],[.12,2.119],[.177,2.109],[.241,2.109],[.319,2.125],
  [.359,2.124],[.386,2.097],[.448,2.086],[.472,2.068],[.554,2.021]])
const aft=spline([[.112,2.028],[.198,2.088],[.249,2.112],[.311,2.132],[.427,2.14],
  [.508,2.121],[.549,2.076],[.59,2.04],[.689,2.026],[.769,2.028],[.807,2.045],[.862,2.039]])
export const edgeY=(z:number)=>shoulder(z)-.046
const high=(z:number)=>.458+.317*step(-1.031,.829,z)
const low=(z:number)=>.402-.176*step(-.711,.526,z)
const scoop=(z:number)=>step(-.846,.549,z)*step(.873,.675,z)
const hip=(z:number,y:number)=>Math.hypot(Math.abs(z+.03)-1.26,Math.max(0,y-wheel))

// The flanks are pulled in below a long rising shoulder. The cooling intake
// uses that same concavity, leaving real depth in the trailing jamb.
function outside(z:number,y:number) {
  const cut=high(z), bottom=low(z)
  const t=(y-bottom)/(cut-bottom)
  const recess=.147*scoop(z)*step(-.08,.21,t)*step(1,.706,t)
  const crease=.014*bell((y-cut)/.021)*step(-.883,-.37,z)*step(.933,.739,z)
  const brow=(.022+.017*step(-.842,-1.003,z)*step(.336,.542,y))*bell((hip(z,y)-.371)/.093)
  return waist(z)+brow+crease-recess
    -.052*step(.399,.104,y)-.037*step(edgeY(z)-.121,edgeY(z)+.022,y)**2
    -.015*bell((y-.26)/.09)
}

export function flank(s:number,z:number,y:number,out=0):P {
  return [s*(outside(z,y)+out),y,z]
}

const roll=(q:number)=>.485*(1-q*q)+.515*Math.sqrt(Math.max(0,1-q**8))
export function deck(q:number,z:number,up=0):P {
  const a=Math.abs(q), x=q*outside(z,edgeY(z))
  const y=lerp(centre(z),shoulder(z),step(.172,.834,a))-.046*a**24
    +.008*bell((a-.784)/.141)*step(1,.904,a)
  const offset=-.095*step(-1.61,start,z)+.047*step(1.664,finish,z)
  return [x,y+up,z+offset*roll(a)]
}

export function ibisLid(q:number,t:number):P{
  return deck(q*.55,lerp(.496,1.748,t),.013)
}

export function face(s:number,x:number,y:number,out=0):P {
  const edge=s<0?-start:finish, w=outside(edge*s,y)
  const q=Math.min(1,Math.abs(x)/w)
  const depth=(s>0?aft(y):fore(y))-edge
  const plate=.029*step(.317,.172,Math.abs(x))*step(.293,.393,y)*step(.579,.492,y)
  const tunnel=.083*step(.336,.193,Math.abs(x))*step(.358,.269,y)
  return [x,y,s*(edge+roll(q)*depth+out-(s>0?plate+tunnel:0))]
}

export function doorZ(end:number,t:number) {
  return lerp(end<0?-.786:.333,end<0?-.691:.165,t)+(end<0?-.067:.033)*Math.sin(t*Math.PI)
}
const gate:Cut={
  planes:[(_,y)=>y-.231,...sides.map(end=>(_:number,y:number,z:number)=>{
    const t=1-Math.max(0,Math.min(1,(y-.231)/(edgeY(z)-.231)))
    return end*(doorZ(end,t)-z)
  })],
  inside:'leaf',
}

// Keep three intervals across the crease and four along the crown.
// The door shut follows these same rows as the wing folds under load.
function flankHeight(z:number,bottom:number,row:number) {
  const top=edgeY(z),cut=Math.min(top-.034,high(z))
  const lock=step(-.935,-.813,z)*step(.874,.772,z)
  const y=row<=9?lerp(bottom,cut-.024,row/9):
    row<=12?lerp(cut-.024,cut+.024,(row-9)/3):lerp(cut+.024,top,(row-12)/4)
  return lerp(lerp(bottom,top,row/16),y,lock)
}

function shell({paint,black}:Parts,s:number,cuts:DoorCuts,hood:HoodCuts) {
  const right=cuts.right(s)
  const runs: Array<[number,number,number]>=[
    [start,axles[0]-arch,9],[axles[0]+arch,axles[1]-arch,32],[axles[1]+arch,finish,12],
  ]
  const normal=([,y,z]:P):P=>{
    const h=.0003
    return [s,(outside(z,y-h)-outside(z,y+h))/(2*h),(outside(z-h,y)-outside(z+h,y))/(2*h)]
  }
  const columns:XY[]=[]
  for(let j=0;j<runs.length;j++){
    const [a,b,n]=runs[j]
    for(let i=0;i<=n;i++){
      if(i===0&&j>0||i===n&&j<2)continue
      columns.push([lerp(a,b,i/n),wheel])
    }
    const panel=()=>paint.skin(n,7,(u,v)=>{
      const z=lerp(a,b,u)
      return flank(s,z,lerp(floor(z),wheel,v))
    },(_,v)=>v<.28?0xc3c5cc:0xe4e7e9,s>0,normal)
    if(j===1)right(gate,panel)
    else panel()
    if(j===2)continue
    for(let i=0;i<=archSteps;i++){
      const a=(i/archSteps-.5)*Math.PI
      columns.push([axles[j]+arch*Math.sin(a),wheel+arch*Math.cos(a)])
    }
  }
  const count=columns.length-1
  const get=(u:number)=>columns[Math.round(u*count)]
  right(gate,()=>paint.skin(count,16,(u,v)=>{
    const [z,y0]=get(u)
    return flank(s,z,flankHeight(z,y0,16*v))
  },(u,v)=>v<.38&&scoop(get(u)[0])>.34?0xe3e7eb:0xffffff,s>0,normal))
  const waistRow=paint.vertexCount-columns.length
  // Remove the false floor beneath the canopy right up to the swept foot
  // of the windscreen. A little paint remains beneath its rubber seal.
  const shoulder:Cut={
    planes:[(_,__,z)=>z+1.146,(_,__,z)=>.403-z,
      (x,_,z)=>x*s-deck(.871,z)[0]*Math.sqrt(Math.max(0,Math.min(1,(z+1.146)/.327))),
      (_,__,z)=>z+.786,(_,__,z)=>.333-z],
    inside:s>0?'leaf':'frame',outside:['frame','frame','omit','frame','frame'],
  }
  // Bend the last rows beneath the swept cowl, so that the cabin opens
  // on a smooth arc. The outer shoulder keeps the original body stations.
  const begin=columns.findIndex(([z])=>z>=-.837)
  const cowl=columns[begin][0]
  hood.panel('omit',()=>cuts.mark(shoulder,()=>paint.skin(count,17,(u,v)=>{
    const q=1-(1-v)**1.4,z=get(u)[0]
    const curve=-1.14+.327*(q/.871)**2
    return deck(s*q,q<.871&&z<=cowl?z+(curve-cowl)*step(cowl-.66,cowl,z):z)
  },0xffffff,false,undefined,undefined,(i,j)=>j<13&&i>=begin&&columns[i+1][0]<=.403)))
  paint.joinRows(waistRow,columns.length)
  cuts.mark('omit',()=>black.box([s*.49,.266,0],[.066,.243,3.886],coal))
}

function returns({paint,black}:Parts,s:number) {
  for(const z0 of axles) {
    const front=z0===axles[0],fold=front?.009:.022
    const edge=(t:number,r:number,out:number)=>{
      const a=(t-.5)*Math.PI
      return flank(s,z0+r*Math.sin(a),wheel+r*Math.cos(a),out)
    }
    paint.skin(archSteps,2,(u,v)=>edge(u,arch+.021*v,.003+.004*Math.sin(Math.PI*v)))
    paint.skin(archSteps,1,(u,v)=>edge(u,arch-.004*v,.004-fold*v),0xdddfe2)
    wheelHouse(black,s,front,archSteps,u=>edge(u,arch-.004,.004-fold),
      (end,v)=>flank(s,z0+end*arch,lerp(floor(z0+end*arch),wheel,v)),coal)
    for(const d of sides){
      const z=z0+d*arch
      paint.skin(1,5,(u,v)=>flank(s,z+.021*d*u,lerp(floor(z),wheel,v),.003),0xedeff1)
    }
  }
}

// Raised, knife-edged lower sill turns up to meet the rear arch.
function rocker({paint,trim,black}:Parts,s:number) {
  // The painted return begins inside the door and follows the outside of
  // the inlet jamb at the back. Share the last row with the dark lower lip.
  const skin=(u:number,k:number):P=>{
    const front=(1-u)**6,rear=u**5,z=lerp(-.937,.877,u)
    const y=.231+.112*rear+.009*front
    const top=outside(z,y),width=.893+.021*front+.064*rear
    const a=Math.max(top+.009,.827+.009*front+.082*rear)
    const p:XY[]=[
      [top-.021,y+.001],[a-.016,y],[a,y-.009],
      [lerp(a,width,.8),.182+.061*rear],[width-.003,.16+.019*rear],
      [width,.117],[width-.009,.108],[width-.043,.104],
    ]
    return [s*p[k][0],p[k][1],z]
  }
  paint.skin(34,7,(u,v)=>skin(u,Math.round(v*7)))
  for(const u of [0,1]){
    const loop=Array.from({length:8},(_,i)=>skin(u,i))
    paint.section(loop,loop.map(p=>plus(p,[0,0,u?.001:-.001])),0xc5c9cf)
    sillEnd(black,s,u?.882:-.942,u?.964:.921,.093,skin(u,0)[2])
  }
  const sill=(u:number,v:number):P=>plus(skin(u,5),[s*(.003+.004*v),-.024*v,0])
  trim.skin(34,1,sill,0x272d38)
  black.skin(34,1,(u,v)=>{
    const p=sill(u,1)
    return [lerp(p[0],s*.643,v),p[1]+.011*v,p[2]]
  },coal)
  black.skin(1,1,(u,v)=>[s*lerp(.641,.839,u),.095+.126*v,.874],coal)
}

function filler({trim,metal,black}:Parts) {
  // Quarter-turn fuel cap and five countersunk fasteners on the right hip.
  const arc=(u:number,r:number,d:number)=>flank(1,1.413+r*Math.cos(tau*u),.748+r*Math.sin(tau*u),d)
  black.skin(26,1,(u,v)=>arc(u,.076-.011*v,.006),coal)
  metal.skin(26,2,(u,v)=>arc(u,.07-.022*v,.008+.003*Math.sin(v*Math.PI)),0xabb4b9)
  trim.skin(24,1,(u,v)=>arc(u,.051*v,.008),0x27323d)
  metal.skin(22,2,(u,v)=>arc(u,.042*v,.012-.002*v),0x84888c)
  for(let i=0;i<5;i++){
    const p=arc(i/5,.06,.012)
    black.skin(6,1,(u,v)=>plus(p,[0,.004*v*Math.sin(u*tau),.004*v*Math.cos(u*tau)]),coal)
  }
  metal.rod(arc(.226,.027,.014),arc(.726,.027,.014),.005,0xced1d1,5)
}

export function inlet(s:number,u:number,v:number,out=0):P {
  const lead=.06+.322*(2*v-1)**2+.124*v
  const z=lerp(lead,.569+.224*v,u)
  return flank(s,z,lerp(low(z)+.018,high(z)-.025,v),out)
}

function channel(parts:Parts,s:number,cuts:DoorCuts) {
  const {paint,black,trim}=parts
  const right=cuts.right(s)
  const intake=(u:number,v:number,out=0)=>inlet(s,u,v,out)
  right(gate,()=>black.skin(13,13,(u,v)=>intake(u,v,.008),(u,v)=>u<.32?0x151b21:v>.88?0x0a1017:0x080c13))
  const lip=(u:number,v:number):P=>{
    const z=lerp(-.81,.815,u)
    return flank(s,z,high(z)-.016+.025*v,.003+.005*Math.sin(Math.PI*v))
  }
  right(gate,()=>{
    paint.skin(36,2,lip,(_,v)=>v===0?0xb4b9bd:0xf7fafb)
    trim.rail(28,t=>lip(t,0),.0034,seal,4)
  })
  // The mouth gets a narrow, curved moulding with a return on both edges.
  // Both returns go right into the quarter panel and close the air gap.
  const blade=(u:number,v:number):P=>{
    const i=Math.round(u*5)
    const z=.565+.23*v+[0,.003,.011,.029,.05,.052][i]
    const lift=[-.013,.014,.021,.021,.016,-.013][i]
    const edge=lerp(low(z)+.004,high(z)-.005,v)
    return flank(s,z,edge,lift)
  }
  paint.skin(5,18,blade,u=>u<=.201?0xb5b8bb:0xf9fafa)
  for(const k of [0,1]) {
    trim.skin(5,1,(u,v)=>plus(blade(u,k),[-.034*s*v,0,0]),seal)
  }
  for(let i=0;i<3;i++){
    trim.skin(2,10,(u,v)=>{
      const end=step(0,.131,v)*step(1,.876,v)
      const p=intake(.53+.162*i+u*.065,.022+.956*v,.052*end-.036)
      return [p[0]+s*.021*Math.sin(u*Math.PI)*end,p[1],p[2]]
    },(_,v)=>v>.57?0x34404a:0x243039)
  }
  // The pull is flush in the upper door relief.
  right('leaf',()=>doorPull(parts,(z,y,d)=>flank(s,.147+z,.721+y,d),1))
}

function seams(parts:Parts,s:number,cuts:DoorCuts) {
  const right=cuts.right(s)
  const door=(emit:()=>void)=>right('leaf',emit)
  for(const end of sides){
    // Three extra stations bring the edge over the raised intake lip.
    // Solve for the intersection on the same curve used by the jamb.
    const atHeight=(height:(z:number)=>number)=>{
      let t=.3
      for(let i=0;i<5;i++){
        const z=doorZ(end,t)
        t=(edgeY(z)-height(z))/(edgeY(z)-.231)
      }
      return t
    }
    const knots=Array.from({length:17},(_,i)=>atHeight(z=>flankHeight(z,wheel,i)))
    for(const h of [.009,-.0035,-.016])knots.push(atHeight(z=>high(z)+h))
    for(const y of [.299,.272,.248,.231])knots.push(atHeight(()=>y))
    knots.sort((a,b)=>a-b)
    foldedGap(parts,knots.length-1,(u,h,d)=>{
      const t=knots[Math.round(u*(knots.length-1))]
      const z=doorZ(end,t)-end*h
      const y=lerp(edgeY(z),.231,t)+h*t**18
      const lip=Math.max(0,1-Math.abs(y-high(z)+.0035)/.0125)
      return flank(s,z,y,d+.008*lip+.00066*Math.sin(t*Math.PI))
    },door)
    foldedGap(parts,8,(t,h,d)=>{
      const bend=step(0,.37,t)
      const p=deck(s*lerp(1,.854,t),doorZ(end,0)-end*h,d*bend)
      p[0]+=s*d*(1-bend)
      return p
    },door)
  }
  foldedGap(parts,17,(t,h,d)=>flank(s,lerp(doorZ(-1,1)+h,doorZ(1,1)-h,t),.231+h,d),door)
  foldedGap(parts,19,(t,h,d)=>deck(s*(lerp(.44,.66,t)-h/.833),lerp(-1.949+h,-1.046,t),d))
  foldedGap(parts,12,(t,h,d)=>deck(s*(.44-h/.833)*t,-1.949+.021*(1-t*t)+h,d))
  foldedGap(parts,18,(t,h,d)=>deck(s*(.647-h/.9),lerp(.579,1.75,t),d))
}

// Four continuous columns define both intake edges and the front bumper.
// Opening 0 feeds the radiator. The two outboard ducts are opening 2.
export function intakeEdge(s:number,c:number,u:number,v:number):P {
  const a=step(1,2,c+u)
  const lower=.164+.022*a,upper=.326+.006*a
  const y=v<0?lerp(floor(start),lower,v+1):v>1?lerp(upper,.369,v-1):lerp(lower,upper,v)
  const k=Math.max(0,Math.min(v,1))
  const w=outside(start,y)
  const cuts=[0,.415+.058*k,.528+.039*k,w-.035,w]
  const x=lerp(cuts[c],cuts[c+1],c===3?1-(1-u)**2:u)
  return face(-1,s*x,y)
}

function noseShell(paint:Parts['paint']) {
  const n=[10,4,7,5]
  const normal=([x,y]:P):P=>{
    const h=.00034
    const z=(x:number,y:number)=>face(-1,x,y)[2]
    return [(z(x+h,y)-z(x-h,y))/(2*h),(z(x,y+h)-z(x,y-h))/(2*h),-1]
  }
  for(const s of sides){
    const stations:number[]=[]
    for(const c of [0,1,2,3]){
      const shape=(first:number,rows:number)=>{
        paint.skin(n[c],rows,(u,v)=>intakeEdge(s,c,u,v+first),
          first===-1?0xdedfe6:0xffffff,s>0,normal)
      }
      shape(-1,4)
      if(c===1||c===3)shape(0,7)
      shape(1,4)
      for(let i=0;i<n[c];i++)stations.push(intakeEdge(s,c,i/n[c],2)[0]/outside(start,.369))
    }
    stations.push(s)
    paint.skin(stations.length-1,10,(u,v)=>{
      const q=stations[Math.round(u*(stations.length-1))]
      const end=deck(q,start),y=lerp(.369,end[1],v)
      const p=face(-1,q*outside(start,y),y)
      return mid(p,end,step(.783,1,v))
    })
  }
}

function cap(parts:Parts,s:number) {
  const {paint,black}=parts
  const z=s<0?start:finish
  const depth=floor(z)
  if(s<0)noseShell(paint)
  bumperJoint(parts,{
    z,y:s<0?.369:.543,drop:.017,axle:axles[s<0?0:1],hub:wheel,radius:arch,face,flank,
  },s>0?{columns:54,rows:37,floor:depth,deck,tint:v=>v<.144?0xd0d4db:0xffffff}:undefined)
  black.skin(28,1,(u,v)=>{
    const q=Math.sin((u-.5)*Math.PI)
    const p=face(s,q*outside(z,depth),depth)
    return [p[0],depth,lerp(p[2],s<0?-1.644:1.583,v)]
  },coal)
}

export function ibisPanels(parts:Parts,cuts:DoorCuts,hood:HoodCuts){
  for(const s of sides){
    shell(parts,s,cuts,hood)
    returns(parts,s)
    rocker(parts,s)
    channel(parts,s,cuts)
    seams(parts,s,cuts)
    cap(parts,s)
  }
  filler(parts)
  underfloor(parts,1)
}
