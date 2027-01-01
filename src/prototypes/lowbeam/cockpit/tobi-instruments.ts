import {
  DoubleSide, Euler, InstancedMesh, Matrix4, MeshBasicMaterial, type BufferAttribute, type Group, type Material,
} from 'three'
import { abs, gloss, hide, rubber, satin, shadow } from './finishes'
import { Parts, tau, type Finish, type Point } from './geometry'
import type { CockpitState } from './index'
import { consolePosition, consoleTilt, pod, stamp, tobiFascia } from './tobi-fascia'
import { art, limit, sweep, tobiAtlas } from './tobi-print'
import { ash, piping, rectangle } from './tobi-shell'

const origin:Point=[0,-274,-643], tilt:Point=[-.384,0,0]
const pitch=85, radius=56
const tach:Point=[-pitch,0,0], speedo:Point=[pitch,0,0]
const alloy:Finish=[0x818286,.29,1.13,.16]
const paper:Finish=[0xffffff,0,0,0,.33]
const amber:Finish=[0xffc365,0,0,0,1.22]
const green:Finish=[0x83f5b7,0,0,0,1.23]
const dim:Finish=[0x78dfaa,0,0,0,.71]
const lamp:Finish=[0xffffff,0,0,0,1.18]

function hood(body:Parts) {
  // The top lip projects 47 mm beyond the face. The inner wall runs all
  // the way back to the shadow plate between the two stamped bezels.
  const shell=(f:Finish,sections:Point[],gain:number)=>{
    const n=sections.length-1
    body.skin(40,n,f,(u,v)=>{
      const [w,h,d]=sections[Math.round(v*n)]
      const [x,y]=rectangle(u,w,h,h*.202)
      return [x,y-6,d+.125*y]
    },undefined,(_,v)=>gain*(.66+.34*v),true)
  }
  shell(hide,[[190,68,-145],[207,86,-71],[210,93,-12],[208,94,27],[205,92,34],
    [201,88,38],[198,85,38]],.83)
  shell(ash,[[199,86,38],[197,84,39],[195,82,38]],.72)
  shell(rubber,[[196,83,38],[194,81,36],[191,77,30],[189,76,22]],.62)
  shell(shadow,[[189,76,22],[187,75,-18],[185,73,-27],[0,0,-27]],.26)
  body.block(shadow,[0,0,-19],[373,145,20],13,2)
  body.block(abs,[0,-99,61],[106,68,171],19,10)
  // Two small switch banks at the outboard ends of the cassette.
  for(const s of [-1,1]){
    const x=s*166
    body.block(abs,[x,-1,-3],[34,118,18],4,2)
    for(let i=0;i<3;i++){
      const y=35-i*35
      body.block(gloss,[x,y,6],[28,32,5],4,1.5)
      body.at([x,y,11],[-.147,0,0],()=>{
        body.block(i===0&&s===1?piping:ash,[0,0,0],[24,27,11],3.5,1.7)
        body.block(rubber,[0,-5,5.4],[18,5,1],1)
        body.block(satin,[0,5,5.6],[9,1.5,1])
      })
    }
    body.turn(rubber,[x,-56,-8],[[6,0],[6,19],[5.3,21],[0,21]],18)
    body.turn(ash,[x,-56,12],[[5.4,0],[5.2,5],[4.3,6],[0,6]],18)
  }
  body.block(rubber,[0,14,-2],[51,92,15],5,2)
  body.block(gloss,[0,14,5],[48,87,4],4,1)
  body.block(shadow,[0,33,7],[25,34,2],2,.8)
  body.block(shadow,[0,-1,7],[46,29,2],2,.8)
  body.block(ash,[0,61,-1],[65,16,15],3,1)
  body.block(gloss,[0,61,6],[60,13,4],2,1)
}

function bezel(body:Parts,cover:Parts,centre:Point,r:number) {
  const small=r<40
  body.turn(abs,centre,[[r+6,-11],[r+6,6],[r+5,9],[r+4,10],[r,10],[r-1,8],[r-1,-1],[0,-1]],56)
  body.turn(alloy,centre,[[r+5.2,8.9],[r+4.5,10.4],[r+2.5,10.4],[r+1.8,9.3]],56)
  body.turn(gloss,centre,[[r+2,10],[r+.7,9.1],[r,7],[r,-.7]],56)
  const h=small?4.8:7.8
  body.turn(rubber,centre,[[h,2.8],[h,7],[h-1,8.5],[0,8.5]],24)
  body.turn(gloss,centre,[[h-1.2,8.2],[h-1.6,9.2],[h-3,9.9],[0,10]],24)
  const [x,y,z]=centre
  cover.skin(48,3,gloss,(u,v)=>[x+r*v*Math.cos(tau*u),y+r*v*Math.sin(tau*u),z+9+4*(1-v*v)],
    (u,v)=>[.5+.5*v*Math.cos(tau*u),.5+.5*v*Math.sin(tau*u)])
}

// Three physical, independently pivoted hands share one geometry and draw.
// The dark return below the red blade stays readable against an ivory face.
function hands(frame:Group) {
  const blade=new Parts()
  const heel:Finish=[0x30161a,0,0,0], red:Finish=[0xff3613,0,0,0,1.33]
  blade.quad(heel,[-3,-14,0],[3,-14,0],[3,1,0],[-3,1,0])
  blade.quad(heel,[-2.75,0,0],[2.75,0,0],[1.35,52,0],[-1.35,52,0])
  blade.quad(red,[-2.1,-14,.6],[2.1,-14,.6],[.9,52,.6],[-.9,52,.6])
  blade.quad([0xff9a4c,0,0,0,1.36],[-.8,0,.9],[.05,0,.9],[.02,50,.9],[-.34,50,.9])
  const light=new MeshBasicMaterial({vertexColors:true,side:DoubleSide,fog:false})
  const pointers=new InstancedMesh(blade.geometry('pointer'),light,3)
  pointers.name='Tobi / revs, speed and pressure'
  frame.add(pointers)
  const pivot=(base:Point,angles:Point,centre:Point,r:number)=>{
    const [x,y,z]=centre
    const pose=new Matrix4().makeRotationFromEuler(new Euler(...angles,'YXZ')).setPosition(...base)
    pose.multiply(new Matrix4().makeTranslation(x,y,z+3.5)).multiply(new Matrix4().makeScale(r,r,1))
    pose.elements[12]*=.001
    pose.elements[13]*=.001
    pose.elements[14]*=.001
    return pose
  }
  const mounts=[pivot(origin,tilt,tach,1),pivot(origin,tilt,speedo,1),pivot(consolePosition,consoleTilt,pod,.54)]
  const matrix=new Matrix4(), angles=[NaN,NaN,NaN]
  function point(i:number,fraction:number) {
    const a=-sweep(fraction)
    if(angles[i]===a)return false
    angles[i]=a
    pointers.setMatrixAt(i,matrix.makeRotationZ(a).premultiply(mounts[i]))
    return true
  }
  return {
    update(rpm:number,speed:number,pressure:number) {
      const a=point(0,rpm/9000),b=point(1,speed),c=point(2,(pressure+.5)/2)
      if(a||b||c)pointers.instanceMatrix.needsUpdate=true
    },
    dispose(){pointers.dispose();light.dispose()},
  }
}

export function tobiInstruments(frame:Group,body:Parts,crystal:Material) {
  const map=tobiAtlas()
  const mask=new MeshBasicMaterial({map,vertexColors:true,side:DoubleSide,fog:false})
  const print=new Parts(), cover=new Parts()
  tobiFascia(body,print)
  body.at(origin,tilt,()=>cover.at(origin,tilt,()=>{
    hood(body)
    bezel(body,cover,tach,radius)
    bezel(body,cover,speedo,radius)
    cover.skin(5,6,gloss,(u,v)=>[-23+46*u,-16+67*v,8.9+3*u*(1-u)])
  }))
  body.at(consolePosition,consoleTilt,()=>cover.at(consolePosition,consoleTilt,()=>bezel(body,cover,pod,29)))
  cover.mesh(frame,crystal,'Tobi / convex instrument lenses','glass')
  const needles=hands(frame)
  print.at(consolePosition,consoleTilt,()=>print.disc(lamp,pod,29,art.pod,48))
  let clock=0, first=0
  print.at(origin,tilt,()=>{
    print.disc(paper,tach,radius,art.tach,72)
    stamp(print,dim,pitch+12.1,-41.1,.42,1.5,1.6,art.period)
    clock=print.vertexCount
    print.disc(paper,speedo,radius,art.speed,72)
    first=stamp(print,amber,0,33,8.24,18.4,30,art.digit[1])
    for(let i=-1;i<=1;i++)stamp(print,green,i*14.38,-1,8.23,14.31,24.4,art.digit[10])
    stamp(print,lamp,0,61,8.18,56,11.4,art.signal[0])
    for(let i=0;i<6;i++)stamp(print,dim,pitch-17.1+i*6.56+(i===5?2.63:0),-37.5,.4,6.48,10.1,art.digit[0])
  })
  const faces=print.mesh(frame,mask,'Tobi / ivory instruments and radio','ink')
  const uv=faces.geometry.getAttribute('uv') as BufferAttribute
  const rest=(uv.array as Float32Array).slice(clock*2,first*2)
  function set(slot:number,face:typeof art.tach) {
    for(let j=0;j<4;j++)uv.setXY(first+4*slot+j,...face(j%2,j>>1))
  }
  let lastGear=-1,lastSpeed=-1,lastSignal=-1,lastOdo=-1,units=0
  let distance=1616000, pressure=0, lastDemand=0
  function update(dt:number,state:CockpitState) {
    const {rpm,gear,throttle,boost}=state
    const mph=state.units?1:0
    const value=Math.max(0,state.speed)*(mph?2.23694:3.6)
    const speed=Math.min(999,Math.round(value))
    const signal=state.hot?6:Math.max(0,Math.min(5,Math.floor((rpm-limit+1500)/280)))
    // The single turbo spools with load, then vents briefly on an upshift.
    // Seeking with dt=0 adopts the new load. An unchanged paused state holds.
    const demand=.92*throttle*Math.min(1,Math.max(0,(rpm-1920)/2620))+.57*boost-.5*(1-throttle)*(1-boost)
    if(lastGear<0||(!dt&&(gear!==lastGear||demand!==lastDemand)))pressure=demand
    else if(gear!==lastGear)pressure*=.48
    lastDemand=demand
    pressure+=(demand-pressure)*(1-Math.exp(-dt*(pressure>demand?18:12)))
    needles.update(rpm,value/(mph?200:300),pressure)
    distance+=Math.max(0,state.speed)*dt
    const odo=Math.floor(distance/(mph?160.9344:100))%1000000
    if(gear===lastGear&&speed===lastSpeed&&signal===lastSignal&&odo===lastOdo&&units===mph)return
    const change=units!==mph
    // The imperial plate is exactly half an atlas to the right. Always read
    // from untouched UVs so unit changes cannot accumulate rounding errors.
    if(change)for(let i=clock;i<first;i++)uv.setX(i,rest[(i-clock)*2]+.5*mph)
    if(gear!==lastGear)set(0,art.digit[gear>0&&gear<=5?gear:11])
    if(speed!==lastSpeed) {
      set(1,art.digit[speed>=100?Math.floor(speed/100):10])
      set(2,art.digit[speed>=10?Math.floor(speed/10)%10:10])
      set(3,art.digit[speed%10])
    }
    if(signal!==lastSignal)set(4,art.signal[signal])
    if(odo!==lastOdo)for(let i=0;i<6;i++)set(i+5,art.digit[Math.floor(odo/10**(5-i))%10])
    units=mph
    lastGear=gear
    lastSpeed=speed
    lastSignal=signal
    lastOdo=odo
    // A second simulation step can precede the upload of a changed plate.
    const start=change||uv.updateRanges[0]?.start===clock*2?clock:first
    uv.clearUpdateRanges()
    uv.addUpdateRange(start*2,(uv.count-start)*2)
    uv.needsUpdate=true
  }
  return {update,dispose(){needles.dispose();mask.dispose();map.dispose()}}
}

