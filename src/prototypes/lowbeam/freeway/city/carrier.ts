import type { Block } from '../../harbour/geometry.ts'
import { dye, SEA, type RGB, type V } from '../../harbour/surfaces.ts'
import { arc, sodium, type Lamps } from '../../harbour/water.ts'
import { anchorage } from './anchorage.ts'
import { apron, cabin, cover, deckY as y, equator, lampY, pane, panelCount, plating } from './carrier-paint.ts'

const navy:RGB=[.012,.031,.048], deck:RGB=[.039,.067,.068], oxide:RGB=[.144,.024,.01]
const iron:RGB=[.012,.019,.025], steel:RGB=[.061,.088,.107], alloy:RGB=[.183,.227,.248]
const white:RGB=[.22,.26,.271], orange:RGB=[.535,.104,.017], glass:RGB=[.004,.012,.021]
const sides=[-1,1], top=y+23.8

// Narrow upper and middle rails, with stanchions measured along each run.
function guard(b:Block,a:V,c:V,pitch=3.8,join:'none'|'start'|'both'='none') {
  const n=Math.ceil(Math.hypot(c[0]-a[0],c[2]-a[2])/pitch)
  const point=(k:number,h:number):V=>[
    a[0]+k*(c[0]-a[0]),a[1]+k*(c[1]-a[1])+h,a[2]+k*(c[2]-a[2])]
  for(const h of [.51,1.03]) b.beam(point(0,h),point(1,h),.09,h===.51?steel:alloy)
  const last=join==='both'?n-1:n
  for(let j=join==='none'?0:1;j<=last;j++) b.beam(point(j/n,0),point(j/n,1.04),.095,steel)
}

// Deck edge, rise and submerged chine. The forebody narrows at the
// waterline before the stem rakes forward to the forecastle.
const sections=[
  [anchorage.aft,11.6,0,-99.6,9.7],[-101,14.7,0,-98,12.1],[-96,16.65,0,-94,14.7],
  [-86,17.65,0,-85,16.5],[-71,anchorage.halfBeam,0,-71,17.5],[63,anchorage.halfBeam,0,63,17.5],
  [75,17.45,0,75,16.17],[83,16.12,.53,82,13.46],[90,13.93,1.32,88,10.21],
  [96,11.15,2.1,92.7,7.06],[102,7.96,2.87,96.4,4.33],[108,4.17,3.54,99,1.93],
  [anchorage.bow,.14,4.1,101,.12],
]
function sideAt([x,w,h,u,v]:number[],s:number,t:number):V {
  const f=(t-SEA+2)/(y+h-SEA+2)
  return [u+(x-u)*f,t,s*(v+(w-v)*f)]
}

// One anchor stays housed. The cable on the other side leaves the
// hawse under its own weight and disappears below the water surface.
function hawse(b:Block,a:number[],c:number[],s:number) {
  function rim(i:number,r:number,depth:number):V {
    const angle=s*i*Math.PI/6,t=.44+.17*r*Math.cos(angle),h=SEA+9.88+.9*r*Math.sin(angle)
    const l=sideAt(a,s,h),m=sideAt(c,s,h)
    return [l[0]+(m[0]-l[0])*t+depth*.5,h,l[2]+(m[2]-l[2])*t+depth*s]
  }
  for(let i=0;i<12;i++){
    b.face(rim(i,1,.14),rim(i+1,1,.14),rim(i+1,.76,.24),rim(i,.76,.24),steel)
    if(i%2===0)b.face(rim(i,.76,.24),rim(i+1,.76,.24),rim(i+2,.76,.24),rim(0,0,.13),iron)
  }
  const start=rim(0,0,.24),[x,h,z]=start
  if(s>0){
    const bend:V=[x+.61,h-6,z+.87]
    b.beam(start,bend,.28,iron)
    b.beam(bend,[x+3.08,SEA-1.68,z+1.52],.28,iron)
  }else{
    const crown:V=[x-.47,h-2.12,z+.32]
    b.beam(start,crown,.52,iron)
    for(const k of sides)b.beam(crown,[x+1.19*k,h-1.12,z+.74*k-.19],.38,steel,.48,1,true)
  }
}

function hull(b:Block) {
  function point(a:number[],s:number,k:number):V {
    const h=y+a[2]
    return sideAt(a,s,[SEA-2,SEA+1.4,SEA+1.68,h-1.03,h][k])
  }
  const colours=[oxide,iron,navy,dye(navy,1.5)]
  function flank(a:number[],s:number,c:number[],r:number) {
    // Runs follow the plate down the flared bow. Across the transom the
    // station follows the stern rail, avoiding mirrored rust in the centre.
    const end=s!==r,u=end?s*a[1]:a[0],v=end?r*c[1]:c[0]
    const skin={...plating,u,cols:v-u,gain:end?1:0}
    for(const [k,tint] of colours.entries()){
      b.face(point(a,s,k),point(c,r,k),point(c,r,k+1),point(a,s,k+1),tint,skin,k===2?.44:.83)
    }
  }
  const first=sections[0],last=sections[sections.length-1]
  flank(first,-1,first,1)
  flank(last,1,last,-1)
  for(let j=1;j<sections.length;j++){
    const a=sections[j-1],c=sections[j]
    flank(a,1,c,1)
    flank(c,-1,a,-1)
    b.face(point(a,1,4),point(c,1,4),point(c,-1,4),point(a,-1,4),deck,apron)
    for(const s of sides){
      const edge=([x,w,h]:number[]):V=>[x*.998,y+h,s*Math.max(.07,w-.16)]
      b.beam(edge(a),edge(c),.23,steel)
      guard(b,edge(a),edge(c),3.8,j>1?'start':'none')
      if(a[0]===102)hawse(b,a,c,s)
    }
  }
  guard(b,[-102.794,y,-11.44],[-102.794,y,11.44],3.8,'both')
  // Scupper lips along the sheer and paired draft scales on the flats.
  for(const s of sides){
    for(const [x,z,h] of [[-97,10.7,0],[83,10.65,.53],[92,8.13,1.58]]){
      b.box(x,y+h-.21,z*s,3.49,.54,1.45,steel)
      for(const u of [-.85,.85])b.cylinder(x+u,y+h+.32,s*z,.38,1.19,iron,8,.49)
    }
    for(let x=-65;x<64;x+=12) b.box(x,y-.74,s*17.944,2.03,.37,.11,iron,undefined,true)
    for(const x of [-65,61])for(let i=0;i<9;i++){
      b.box(x,SEA+1.95+i*.57,s*(17.67+i*.021),i%2?.43:.84,.155,.12,alloy,undefined,true)
    }
  }
}

function pipe(b:Block,a:number,c:number,h:number,z:number,r:number,tint:RGB) {
  const end=(x:number,i:number):V=>[x,h+r*Math.cos(i*Math.PI/4),z+r*Math.sin(i*Math.PI/4)]
  for(let i=0;i<8;i++){
    b.face(end(a,i),end(a,i+1),end(c,i+1),end(c,i),dye(tint,.68+.32*Math.cos((i+.5)*Math.PI/4)))
  }
}

// A horizontal circle at the equator continues down into the skirt.
// Only the service trunk interrupts the spherical weather cover.
function tank(b:Block,lights:Lamps,x:number) {
  const slices=panelCount*2, courses=12, radius=15, step=Math.acos(1.65/radius)/courses
  function ring(i:number,h:number,r:number):V {
    const a=i*2*Math.PI/slices
    return [x+r*Math.cos(a),h,-r*Math.sin(a)]
  }
  for(let i=0;i<slices;i++){
    const panel=cover(x,i)
    let a=ring(i,y,radius),c=ring(i+1,y,radius)
    for(let j=0;j<=courses;j++){
      const h=equator+radius*Math.sin(step*j),r=radius*Math.cos(step*j)
      const d=ring(i,h,r),e=ring(i+1,h,r)
      b.face(a,c,e,d,white,panel)
      a=d;c=e
    }
    b.face(ring(i,y,15.19),ring(i+1,y,15.19),ring(i+1,y+.37,15),ring(i,y+.37,15),iron)
    // The drip collar returns against the skirt, with no internal lids.
    const h=equator-.21
    b.face(ring(i,h-.08,15),ring(i+1,h-.08,15),ring(i+1,h,15.16),ring(i,h,15.16),iron)
    b.face(ring(i,h,15.16),ring(i+1,h,15.16),ring(i+1,h+.18,15.16),ring(i,h+.18,15.16),steel)
    b.face(ring(i,h+.18,15.16),ring(i+1,h+.18,15.16),ring(i+1,h+.21,15),ring(i,h+.21,15),alloy)
  }
  b.cylinder(x,y+21.33,0,1.78,.72,steel,16,1.62)
  b.cylinder(x,y+22.03,0,1.69,.18,alloy,16)
  for(const s of sides){
    b.cylinder(x,y+22.2,s*.83,.31,1.15,steel,8)
    const z=s*anchorage.rail
    b.box(x-.71,y,s*17.38,.53,.67,.53,steel)
    b.box(x-.71,y+.64,s*17.38,.22,9.76,.22,alloy)
    b.beam([x-.71,y+8.97,s*17.38],[x,lampY+.31,z],.14,steel)
    b.box(x,lampY+.18,z,1.65,.26,.86,iron,undefined,true)
    b.box(x,lampY-.18,z-.1*s,1.32,.37,.56,dye(sodium,1.55),undefined,true)
    lights.lamp([x,lampY,z],sodium,3.71,5.7,true)
  }
}

// Return each insulated main through the deck on a round elbow. Keep
// the vertical legs beside the transverse bracing, clear of the hatch.
function mainLine(b:Block,z:number) {
  const left=-66.55,right=73.45,h=top+.44,bend=.64,r=.31
  pipe(b,left+bend,right-bend,h,z,r,alloy)
  for(const s of sides){
    const x=s<0?left:right
    b.cylinder(x,y,z,r,h-bend-y,alloy,8)
    b.cylinder(x,top-.03,z,.44,.16,steel,8)
    function turn(i:number,j:number):V {
      const a=i*Math.PI/4,t=j*Math.PI/8,d=bend+r*Math.cos(a)
      return [x+s*(d*Math.sin(t)-bend),h-bend+d*Math.cos(t),z+r*Math.sin(a)]
    }
    for(let i=0;i<8;i++)for(let j=0;j<4;j++){
      const a=s<0?j+1:j,c=s<0?j:j+1
      b.face(turn(i,a),turn(i+1,a),turn(i+1,c),turn(i,c),dye(alloy,.68+.32*Math.cos((i+.5)*Math.PI/4)))
    }
  }
}

function pipeWalk(b:Block) {
  // Frames clear the skirts on either side of each 5 m gap. The central
  // clearway runs between the two insulated lines to the forward risers.
  b.box(2.715,top-.49,0,146.57,.49,3.96,steel,undefined,true)
  for(const s of sides){
    const z=1.77*s
    for(const x of [-65.5,-30.5,4.5,39.5,74.5]){
      b.box(x,y,z,1.31,.88,1.25,navy)
      b.box(x,y+.86,z,.48,top-y-1.29,.53,alloy)
      for(const k of sides)if(x+5*k<76)b.beam([x,y+18.9,z],[x+5*k,top-.49,z],.33,steel)
      if(s>0){
        b.box(x,top-1.05,0,.84,.61,4.31,iron,undefined,true)
        for(let j=0;j<4;j++){
          const h=y+5.65*j,side=j%2?1:-1
          b.beam([x,h,side*z],[x,h+5.65,-side*z],.19,steel)
        }
      }
    }
    guard(b,[-70.71,top,s*1.9],[75.83,top,s*1.9])
    mainLine(b,s*1.21)
    for(let x=-65.5;x<74.5;x+=8.75)b.box(x,top,s*1.21,.41,.27,.69,iron)
    // Deck mains leave a walking lane outboard. At each end they turn
    // down into the deck, with a shared saddle under both runs.
    for(const h of [2.43,3.06])pipe(b,-68,74.5,y+h,s*15.56,.235,h<3?steel:alloy)
    for(const x of [-68,74.5])b.cylinder(x,y,s*15.56,.37,3.33,steel,8)
    for(let x=-65.5;x<74.5;x+=8.75){
      b.box(x,y,s*15.56,.23,2.25,.38,iron)
      b.box(x,y+2.2,s*15.56,.33,1.19,.56,steel)
    }
  }
  guard(b,[75.83,top,-1.9],[75.83,top,1.9],3.8,'both')
}

// The rescue capsule sits clear of the shell plating on two gravity
// davits. Its chine rises at the bow and the glazing turns under the hood.
function launch(b:Block,s:number) {
  const x=-86,z=14.5*s,h=y+6.44
  const frames=[[-5,.53,.36],[-4.44,1.22,.16],[-2.87,1.49,.03],[1.76,1.49,0],
    [3.74,1.13,.19],[4.78,.58,.45],[5.13,.035,.74]]
  function point(i:number,k:number,side:number):V {
    const [u,w,rise]=frames[i]
    const [scale,t,d,r]=[[.92,0,.36,1],[1,1.24,1,.38],[1,1.43,1,.38],
      [.89,2.18,.86,.25],[.72,2.86,.69,.05],[.62,3.12,.52,0]][k]
    return [x+u*scale,h+t+rise*r,z+side*w*d]
  }
  const tints=[dye(orange,.46),iron,orange,glass,dye(orange,1.13)]
  for(let j=1;j<frames.length;j++){
    for(const side of sides){
      const i=side>0?j-1:j,k=side>0?j:j-1
      for(const [level,tint] of tints.entries()){
        const window=level===3&&j===3
        b.face(point(i,level,side),point(k,level,side),point(k,level+1,side),
          point(i,level+1,side),level===3&&!window?orange:tint,window?pane:undefined,.63)
      }
    }
    b.face(point(j-1,5,1),point(j,5,1),point(j,5,-1),point(j-1,5,-1),orange)
    b.face(point(j-1,0,-1),point(j,0,-1),point(j,0,1),point(j-1,0,1),oxide)
  }
  for(const k of sides){
    const i=k<0?0:frames.length-1,u=x+3.07*k
    for(let j=0;j<5;j++){
      b.face(point(i,j,k),point(i,j,-k),point(i,j+1,-k),point(i,j+1,k),j===1?iron:orange)
    }
    b.box(u,y,12.79*s,.81,1.43,.86,navy)
    b.beam([u,y+1.41,12.79*s],[u,h+4.04,12.79*s],.4,alloy,.36)
    b.beam([u,h+3.93,12.79*s],[u,h+5.39,z],.38,alloy,.4)
    b.box(u,h+5.09,z,.53,.51,.52,steel,undefined,true)
    b.beam([u,h+5.11,z],[u,h+2.81,z],.089,iron)
    b.box(u,h+2.78,z,.43,.31,.39,steel)
    for(const a of [-1.02,.48]) b.beam([x+a,h+2.14,z+1.29*k],[x+a,h+2.89,z+1.01*k],.125,orange)
    // Grab rail and two reflective patches follow the slope of the hood.
    b.beam([x-2.39,h+2.08,z+1.45*k],[x+1.49,h+2.08,z+1.45*k],.074,iron)
    for(const a of [-2.16,1.24]){
      b.beam([x+a,h+2.08,z+1.27*k],[x+a,h+2.08,z+1.46*k],.08,steel)
      b.face([x+a-.21*k,h+1.61,z+1.46*k],[x+a+.21*k,h+1.61,z+1.46*k],
        [x+a+.21*k,h+1.92,z+1.38*k],[x+a-.21*k,h+1.92,z+1.38*k],white)
    }
  }
  b.box(x-.46,h+3.1,z,1.55,.11,1.33,iron)
  b.box(x-.46,h+3.21,z,1.46,.11,1.22,dye(orange,.77))
  b.box(x-.46,h+3.31,z,.54,.09,.14,alloy)
  b.box(x,h+4.98,z-.31*s,6.23,.22,.26,steel,undefined,true)
  b.box(x,h+4.74,z-.31*s,1.21,.27,.55,iron,undefined,true)
  b.box(x,h+4.63,z-.31*s,.91,.13,.42,dye(sodium,1.27),undefined,true)
}

// Ventilated service core below the wheelhouse. Individual ports sit
// behind the outer lip of each gallery. The companionway changes direction
// at each landing to leave the launch and its lifting tackle clear.
function cabins(b:Block) {
  const aft=[-94,-92,-91,-90,-89,-87,-86]
  const fore=[-69,-70,-70,-71,-72,-72.4,-73]
  const half=[11.72,10.6,10.6,10.6,10.1,9.42,9.42]
  for(let i=0;i<7;i++){
    const h=y+3.4*i,l=aft[i],r=fore[i],w=half[i]
    // Leave solid bearing plates for the wing braces on the sixth level.
    const x=(l+r)/2,wide=r-l,door=i===0?-74.45:i===5?-81.24:l+4.64
    const ports=i===5?[r-3.4,r-5.87,l+2.16]:[r-2.1,r-4.78,x-1.2,l+2.16]
    b.box(x,h,0,wide,3.09,2*w,i?alloy:steel,cabin(door))
    if(i<6)b.box(x,h+3.09,0,wide+.93,.31,2*w+2.47,alloy,undefined,true)
    for(const s of sides){
      const z=s*(w+.024)
      const port=(u:number,level:number):V=>[u,h+level,z+s*.112]
      for(const [j,u] of ports.entries()){
        if(i===0||j===2&&i===6)continue
        b.box(u,h+1.12,z,1.25,1.23,.16,steel,undefined,true)
        const warm=(3*i+2*j+s+1)%9===0
        b.face(port(u-s*.49,1.25),port(u+s*.49,1.25),port(u+s*.49,2.27),
          port(u-s*.49,2.27),glass,{...pane,gain:warm?.76:0})
      }
      if(i<6){
        const at=(u:number):V=>[u,h+3.4,s*(w+1.15)]
        if(i===0)guard(b,at(l-.39),[l-.39,h+3.4,s*2.73],4.2,'both')
        if(s<0)guard(b,at(l-.39),at(r+.39))
        else{
          if(i)guard(b,at(l-.39),[l-.39,h+3.4,-w-1.15],4.2,'both')
          guard(b,at(r+.39),[r+.39,h+3.4,-w-1.15],4.2,'both')
          const gap=i%2?-75.88:-80.65
          guard(b,at(l-.39),at(gap-.62))
          guard(b,at(gap+.62),at(r+.39))
        }
      }
      b.box(door,h,z,1.16,2.27,.14,steel)
      b.box(door,h+1.39,z+.08*s,.46,.56,.08,glass)
      b.box(door,h+2.56,z+.14*s,1.27,.13,.45,steel,undefined,true)
      b.box(door,h+2.47,z+.19*s,.92,.11,.28,dye(sodium,.79),undefined,true)
      // A pair of forward lookouts and a recessed aft ventilation bank.
      b.box(r+.02,h+1.23,s*5.39,.15,1.02,3.72,glass,undefined,true)
      b.box(l-.02,h+.73,s*6.66,.14,1.67,2.48,iron,undefined,true)
      for(let k=0;k<3;k++)b.box(l-.11,h+.97+k*.46,s*6.66,.18,.094,2.51,steel,undefined,true)
    }
    // The first flight starts on deck. Higher landings cantilever
    // from the lip, with a knee anchored above the port below.
    const x0=i%2?-80.04:-76.49,x1=i%2?-76.49:-80.04
    const z=i%2?12.46:13.59,rail=i%2?11.98:14.07
    if(i>0){
      const land=i%2?-80.65:-75.88,lip=half[i-1]+1.235
      b.box(land,h-.23,(14.19+lip)/2,1.24,.23,14.19-lip,steel,undefined,true)
      b.box(land,h-.97,half[i-1]+.05,.39,.56,.18,steel,undefined,true)
      b.beam([land,h-.85,half[i-1]],[land,h-.2,14.07],.18,steel)
      guard(b,[land-.61,h,14.07],[land+.61,h,14.07])
    }
    b.beam([x0,h-.09,z],[x1,h+3.31,z],.19,steel,.91)
    for(const side of [rail,13.025]) b.beam([x0,h+1.03,side],[x1,h+4.43,side],.088,alloy)
    b.box(x0,h,13.025,.093,1.07,.093,steel)
    if(!i||i%2)b.box(x0,h,rail,.093,1.07,.093,steel)
    if(i%2)b.box(x1,h+3.4,rail,.093,1.07,.093,steel)
    for(let k=0;k<10;k++)b.box(x0+(x1-x0)*(k+.5)/10,h+.34*k,z,.36,.16,.94,alloy,undefined,true)
  }
}

function funnel(b:Block) {
  const shell=[[-97.59,0,3.79,5.27],[-97.59,7.2,3.79,5.27],
    [-98.64,23.55,3.13,4.71],[-98.71,24.63,3.09,4.66],[-98.85,27.2,3.04,4.57],[-99,29.31,2.9,4.41]]
  const point=(j:number,i:number):V=>{
    const [x,h,u,v]=shell[j],a=i*Math.PI/8
    return [x+u*Math.cos(a),y+h,-v*Math.sin(a)]
  }
  for(let i=0;i<16;i++){
    const brightness=.69-.27*Math.cos(i*Math.PI/8-.25)
    const colours=[steel,dye(oxide,1.6),white,oxide,iron]
    for(const [j,c] of colours.entries()){
      b.face(point(j,i),point(j,i+1),point(j+1,i+1),point(j+1,i),dye(c,brightness),undefined,j===1?.54:.94)
    }
    if(!(i%2))b.face(point(5,i),point(5,i+1),point(5,i+2),[-99,y+29.31,0],iron)
  }
  for(const z of [-2.48,0,2.48]){
    b.cylinder(-99,y+29.27,z,1.03,1.39,iron,10)
    b.cylinder(-99,y+30.61,z,1.14,.24,steel,10)
  }
}

function bridge(b:Block,lights:Lamps) {
  cabins(b)
  funnel(b)
  // The forward panes lean out to meet the projecting visor. Their
  // mullions turn the corners into a continuous glazed watch station.
  const plan=[[-85.8,8.3,2],[-83,10.24,4],[-76,10.24,2],[-73.4,8.66,2],[-72,5.64,7],
    [-72,-5.64,2],[-73.4,-8.66,2],[-76,-10.24,4],[-83,-10.24,2],[-85.8,-8.3,9]]
  function edge(i:number,k:number,h:number,f=1):V {
    const [x,z]=plan[i],[u,v]=plan[(i+1)%plan.length]
    return [-79+(x+79+k*(u-x))*f,top+h,(z+k*(v-z))*f]
  }
  b.box(-79,top-.65,0,16.86,.65,23.31,steel,undefined,true)
  for(let i=0;i<plan.length;i++){
    const count=plan[i][2]
    b.face(edge(i,0,0),edge(i,1,0),edge(i,1,1.13),edge(i,0,1.13),white,undefined,.57)
    for(let j=0;j<count;j++){
      const u=j/count,v=(j+1)/count
      const a=edge(i,u,1.13),c=edge(i,u,3.32,1.065)
      b.face(a,edge(i,v,1.13),edge(i,v,3.32,1.065),c,glass,{...pane,gain:(j+i)%6?.021:.135})
      b.beam(a,c,.126,alloy,.14)
    }
    b.beam(edge(i,0,1.14),edge(i,1,1.14),.145,iron,.17)
    b.face(edge(i,0,3.31,1.15),edge(i,1,3.31,1.15),edge(i,1,3.77,1.15),edge(i,0,3.77,1.15),alloy)
    b.face(edge(i,0,3.31,1.065),edge(i,1,3.31,1.065),edge(i,1,3.31,1.15),edge(i,0,3.31,1.15),iron)
    if(i%2===0)b.face(edge(i,0,3.77,1.15),edge(i,1,3.77,1.15),edge(i+1,1,3.77,1.15),[-79,top+3.77,0],alloy)
  }
  guard(b,[-87.25,top,-11.51],[-87.25,top,11.51])
  for(const s of sides){
    launch(b,s)
    // The lower panel of the wing door sits between two full-height
    // mullions. Its upper light is part of the continuous glazed band.
    b.box(-80.375,top,s*10.29,1.58,1.1,.17,steel)
    b.box(-80.375,top,s*10.39,1.73,.11,.45,iron)
    b.box(-79.91,top+.85,s*10.42,.36,.11,.11,alloy)
    guard(b,[-70.71,top,s*1.9],[-70.71,top,s*11.51],3.34,'start')
    guard(b,[-70.71,top,s*11.51],[-74.56,top,s*11.51],2.4,'both')
    guard(b,[-87.25,top,s*11.51],[-82.84,top,s*11.51],2.4,'both')
    const floor=(l:number,r:number,a:number,c:number)=>
      b.box((l+r)*.5,top-.56,s*(a+c)*.5,r-l,.56,c-a,alloy,undefined,true)
    if(s<0)floor(-83.445,-73.955,11.655,17.255)
    else{
      // Through the starboard wing the last flight needs a clear opening
      // for the head of the stair, with an open end onto the landing.
      floor(-83.445,-73.955,11.655,12.97)
      floor(-83.445,-73.955,14.19,17.255)
      floor(-83.445,-80.04,12.97,14.19)
      floor(-76.8,-73.955,12.97,14.19)
      for(const z of [12.97,14.19])guard(b,[-80.04,top,z],[-76.8,top,z])
      guard(b,[-76.8,top,12.97],[-76.8,top,14.19],3.8,'both')
    }
    for(const x of [-82.84,-74.56]){
      b.box(x,y+18.3,s*9.48,.96,.94,.26,steel,undefined,true)
      b.box(x,top-.75,s*16.51,.87,.19,1.39,steel,undefined,true)
      b.beam([x,y+18.74,s*9.35],[x,top-.49,s*16.91],.61,steel,.41)
      guard(b,[x,top,s*11.51],[x,top,s*17.12],2.45)
    }
    guard(b,[-82.84,top,s*17.12],[-74.56,top,s*17.12],2.34,'both')
    b.box(-77.31,top,s*15.5,2.35,1.52,1.26,steel)
    b.box(-77.31,top+1.49,s*15.5,2.47,.15,1.32,navy)
    const nav:RGB=s<0?[1,.047,.011]:[.034,1,.52]
    b.box(-77.31,top-.48,s*17.31,1.26,.41,.34,iron,undefined,true)
    b.box(-77,top-.39,s*17.5,.55,.26,.22,nav)
    lights.lamp([-77,top-.26,s*17.64],nav,3.56,5.1,true)
    lights.lamp([-86,y+10.99,14.14*s],sodium,1.54,2.57)
  }
}

function masts(b:Block,lights:Lamps) {
  // A stayed radar mast has two feet on the roof and an aft kingpost.
  const roof=top+3.77,peak:V=[-84,y+40.21,0]
  b.box(-84,roof,0,1.98,.58,2.19,steel)
  b.cylinder(-84,roof+.56,0,.48,11.86,alloy,10,.18)
  for(const s of sides){
    b.beam([-79,roof,3.44*s],[-84,y+36,0],.35,alloy,.29)
    b.box(-79,roof,3.44*s,1.04,.44,1.13,steel)
    b.beam([-84,y+32.4,0],[-84,y+34.45,5.04*s],.19,steel)
    b.cylinder(-77,roof,6.6*s,.55,.97,steel,8)
    b.cylinder(-77,roof+.96,6.6*s,.87,.94,alloy,10,1.08)
    b.cylinder(-77,roof+1.89,6.6*s,1.08,.75,white,10,.38)
    b.box(-82,roof,7.4*s,.105,s>0?6.37:4.46,.105,alloy)
  }
  for(const [h,w] of [[32.1,6.68],[34.38,12.02],[37.16,4.4]]){
    b.box(-84,y+h,0,.44,.25,w,white,undefined,true)
    b.box(-84,y+h+.24,0,.81,.66,.83,iron)
  }
  b.box(peak[0],peak[1]-.28,0,.48,.57,.48,dye(arc,2.1))
  lights.lamp([-84,y+40.64,0],arc,5.39,6.72,true)

  b.cylinder(96,y+2,0,.55,16.28,alloy,8,.18)
  b.box(96,y+14.91,0,.29,.27,6.17,alloy,undefined,true)
  for(const s of sides){
    b.beam([91,y+1.38,s*4.9],[96,y+11.22,0],.24,steel)
    b.beam([96,y+12.87,0],[96,y+14.98,2.7*s],.15,alloy)
    // Windlass on a raised bed and a lead out through the bow bulwark.
    b.box(98.61,y+1.73,4.25*s,5.32,1.18,3.24,steel)
    for(const u of [98.05,99.42]) b.cylinder(u,y+2.89,4.25*s,.62,1.43,iron,8,.71)
    b.beam([99.42,y+3.74,s*4.25],[104.21,y+3.29,s*6.23],.29,iron)
  }
  b.box(96,y+17.84,0,.54,.46,.54,dye(arc,1.8))
  lights.lamp([96,y+18.41,0],arc,4.73,6.73,true)
}

// Paired hose cranes stand beside the midships manifold. Both hooks
// are made fast over their own deck while the vessel is at anchor.
function manifold(b:Block,s:number) {
  const x=4.5,z=10*s
  b.cylinder(x,y,z,1.39,.59,steel,12)
  b.cylinder(x,y+.57,z,1.03,4.36,alloy,12,.87)
  b.cylinder(x,y+4.88,z,1.28,.43,oxide,12)
  b.box(x,y+5.3,z,2.82,1.9,2.16,steel,undefined,true)
  b.box(x-.62,y+6.07,z+.48*s,1.47,1.26,1.44,alloy)
  b.box(x-.57,y+6.48,z+.55*s,1.58,.67,1.51,glass)
  const toe:V=[x,y+6.29,z],tip:V=[12.5,y+9.21,14.4*s],head:V=[x-1.12,y+9.65,z-.45*s]
  const joint:V=[x+5.4,y+8.26,12.97*s]
  b.beam(toe,joint,.7,dye(orange,.76),.58,.67,true)
  b.beam(joint,tip,.5,alloy,.42,.67,true)
  b.beam(toe,head,.41,alloy)
  b.beam([x,y+5.6,z],[8,y+7.5,s*11.94],.32,iron)

  // The fall leaves the outer tangent of the sheave. The axle is
  // perpendicular to the boom, with an end visible from each cheek.
  const length=Math.hypot(8,4.4),u=8/length,v=4.4*s/length
  const wheel=(i:number,t:number,r=.45):V=>{
    const a=i*Math.PI/6,d=r*Math.cos(a)
    return [tip[0]+u*d-v*t,tip[1]+r*Math.sin(a),tip[2]+v*d+u*t]
  }
  for(let i=0;i<12;i++){
    b.face(wheel(i,.24),wheel(i,-.24),wheel(i+1,-.24),wheel(i+1,.24),iron)
    if(i%2===0)for(const k of sides){
      const t=k*.24
      b.face(wheel(i+1-k,t),wheel(i+1,t),wheel(i+1+k,t),wheel(0,t,0),steel)
    }
  }
  b.beam(wheel(0,-.32,0),wheel(0,.32,0),.22,alloy,.22,1,true)
  b.beam(head,wheel(3,0),.103,steel)
  const fall=wheel(0,0),[a,,c]=fall
  b.beam(fall,[a,y+.87,c],.086,iron)
  b.box(a,y,c,.6,.94,.67,steel)
  for(let i=-1;i<=1;i++){
    const u=x+i*1.35
    b.cylinder(u,y,13.55*s,.36,1.91,steel,8)
    b.cylinder(u,y+1.9,13.55*s,.49,.16,oxide,8)
    b.beam([u,y+1.54,13.55*s],[u,y+1.54,15.56*s],.53,alloy)
    b.box(u,y+1.5,15.56*s,.69,1.29,.66,steel)
  }
}

export function carrier(b:Block,lights:Lamps) {
  hull(b)
  pipeWalk(b)
  for(const x of anchorage.tanks) tank(b,lights,x)
  for(const s of sides) manifold(b,s)
  bridge(b,lights)
  masts(b,lights)
}
