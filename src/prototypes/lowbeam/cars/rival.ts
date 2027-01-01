import { DoubleSide, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial } from 'three'
import { drivers } from '../drive'
import { createPlate } from './finishes'
import { Batch, collapsePoles, lerp, plus, releaseGeometry, sides, step, tau } from './loft'
import { axle, arch, hubY, half, shadow, smoke, bright, shoulder, outside, side, face, bonnet } from './rival-form'
import { greenhouse, aerokit, stations } from './rival-roof'
import { rivalLights } from './rival-lamps'
import { beamControl } from './rival-beam'
import { rivalIdentity } from './rival-identity'
import { racer } from './rival-driver'
import type { RivalBody } from './rival-form'
import { rivalGear } from './rival-gear'
import { rivalShutter, spokes } from './rival-wheels'
import { wheelset } from './rolling'
import type { WheelAngles } from './wheel-angles'
import { rivalMarks } from './crests'
import type { P, XY } from './loft'

// Five late-eighties Orca 32T variants share the same steel lower body. Each spends
// most of its time a lane or more away, so all four spinning wheels share a draw.
export const RIVAL_TAIL = { x:.54, y:.72, z:2.30 } as const
export { RIVAL_HEAD, rivalHead } from './rival-beam'

function metal(color:number, roughness:number, metalness:number) {
  return new MeshStandardMaterial({side:DoubleSide,vertexColors:true,color,roughness,metalness})
}

function finishes() {
  const tag=createPlate()
  const marks=rivalMarks()
  const main=new MeshPhysicalMaterial({side:DoubleSide,vertexColors:true,
    roughness:.29,metalness:.36,clearcoat:.89,clearcoatRoughness:.128})
  const twoTone=metal(0x4d5059,.29,.39)
  const flash=metal(0xc3c0a7,.27,.61)
  const trim=metal(0xffffff,.42,.24)
  const glass=metal(0x15202d,.173,.49)
  glass.transparent=true
  glass.opacity=.762
  glass.forceSinglePass=true
  const wheel=metal(0xffffff,.268,.65)
  const shutter=rivalShutter(wheel)
  const plate=new MeshStandardMaterial({ side:DoubleSide, map:tag.map, emissiveMap:tag.map,
    emissive:0xffecd7, emissiveIntensity:.225, roughness:.62 })
  const tails=new MeshBasicMaterial({side:DoubleSide,vertexColors:true})
  const lamps=new MeshBasicMaterial({side:DoubleSide,vertexColors:true})
  lamps.color.setRGB(3.9,3.85,3.54)
  const parts = {
    main:new Batch(main,'Coachwork'),
    lower:new Batch(twoTone,'Valances'),
    flash:new Batch(flash,'Pinstripes'),
    trim:new Batch(trim,'Trim and grilles'),
    plate:new Batch(plate,'Number plate'),
    tails:new Batch(tails,'Rear light cluster'),
    lamps:new Batch(lamps,'Headlamps'),
    glass:new Batch(glass,'Window tint'),
    wheel:new Batch(wheel,'Alloy and rubber'),
    marks:new Batch(marks.material,'Team graphics'),
  }
  return {
    parts, tag, marks, main, twoTone, flash, wheel, shutter, trim, tails,
    dispose() {
      for (const b of Object.values(parts)) b.finish.dispose()
      tag.map.dispose()
      marks.dispose()
    },
  }
}
export type RivalParts=ReturnType<typeof finishes>['parts']

function quarter(parts:RivalParts,s:number,cabin?:RivalBody) {
  const { main,lower,trim,flash }=parts
  const columns:XY[]=[]
  const sections: [number,number,number][]=[
    [-half,axle[0]-arch,5],[axle[0]+arch,axle[1]-arch,14],[axle[1]+arch,half,6],
  ]
  for (let i=0;i<sections.length;i++) {
    const [a,b,n]=sections[i]
    for(let j=0;j<=n;j++){
      if (i && j===0 || i<2 && j===n) continue
      columns.push([lerp(a,b,j/n),hubY])
    }
    lower.skin(n,5,(u,v)=>side(s,lerp(a,b,u),lerp(.126,hubY,v),.021*step(.215,.126,lerp(.126,hubY,v))))
    lower.skin(n,2,(u,v)=>side(s,lerp(a,b,u),lerp(.128,.178,v),.026+.011*Math.sin(Math.PI*v)))
    if (i===2) continue
    const z0=axle[i]
    const slot=(t:number,depth:number):P=>{
      const a=(t-.5)*Math.PI
      return side(s,z0+arch*Math.sin(a),hubY+arch*Math.cos(a),depth)
    }
    for(let j=0;j<=18;j++) {
      const [,y,z]=slot(j/18,0)
      columns.push([z,y])
    }
    trim.skin(18,1,(u,v)=>slot(u,-.308*v),0x0a0c12)
    trim.skin(18,1,(u,v)=>{
      const [,y,z]=slot(u,0)
      return [s*.604,hubY+(y-hubY)*v*1.071,z0+(z-z0)*v*1.071]
    },0x0d0f12)
    trim.skin(18,1,(u,v)=>{
      const [x,y,z]=slot(u,.0045)
      return [x-.002*s*v,y+(y-hubY)*v*.022,z+(z-z0)*v*.022]
    },0x2b3037)
    trim.box([s*.627,.292,z0],[.05,.364,.809],0x090c10)
  }
  const n=columns.length-1
  const at = (t:number)=>columns[Math.round(t*n)]
  main.skin(n,7,(u,v)=>{
    const [z,y]=at(u)
    return side(s,z,lerp(Math.max(.507,y),shoulder(z),v))
  })
  // Above the wheel lips the strips collapse into one point per column.
  // Omit those pairs so a real racing cabin fits the same road budget.
  const above=(height:number)=>(i:number)=>columns[i][1]>=height&&columns[i+1][1]>=height
  lower.skin(n,4,(u,v)=>{
    const [z,y]=at(u)
    return side(s,z,lerp(Math.min(.507,y),.507,v))
  },0xffffff,false,undefined,undefined,above(.507))
  trim.skin(n,2,(u,v)=>{
    const [z,y]=at(u)
    return side(s,z,Math.max(Math.min(y,.531),lerp(.463,.531,v)),.009)
  },smoke,false,undefined,undefined,above(.531))
  flash.skin(n,1,(u,v)=>{
    const [z,y]=at(u)
    return side(s,z,Math.max(Math.min(y,.519),lerp(.506,.519,v)),.011)
  },0xffffff,false,undefined,undefined,above(.519))
  const cap=(u:number,v:number)=>bonnet(s*(1-(1-v)**1.38),at(u)[0])
  if(cabin){
    // The racing car can carry a single uninterrupted upper shell under
    // the dashboard. Open the centre five rows in a display car and
    // return the exact cut boundary to its floor on all four sides.
    const [foot,,,heel]=stations[cabin]
    const front=columns.findIndex(([z])=>z>=foot)
    const rear=columns.findIndex(([z])=>z>heel)-1
    const cut=(i:number,j:number)=>j<5&&i>=front&&i<rear
    main.skin(n,7,cap,0xffffff,false,undefined,undefined,cut)
    const span=rear-front
    const inner=(q:number,z:number,v:number):P=>{
      const [x,y]=cap(z/n,q/7)
      return [lerp(x,s*.664*q/5,v),lerp(y,.336,v),columns[z][0]]
    }
    trim.skin(span,1,(u,v)=>inner(5,front+Math.round(u*span),v),smoke)
    for(const j of [front,rear]){
      trim.skin(5,1,(u,v)=>inner(5*u,j,v),0x1c2026)
    }
    trim.skin(1,1,(u,v)=>inner(5*u,lerp(front,rear,v),1),0x12131a)
  }else main.skin(n,7,cap)
  for(const z of [-.777,.607]) {
    trim.rail(8,t=>side(s,z+.036*t,lerp(.21,shoulder(z),t),.003),.0037,shadow,4)
  }
  trim.rail(12,t=>bonnet(.773*s,lerp(-2.158,-.893,t)),.004,shadow,4)
  trim.box(side(s,.455,.715,.003),[.01,.037,.157],0x21232c)
  flash.box(side(s,.46,.724,.008),[.012,.011,.113],0xe3e3e3)
  trim.skin(14,1,(u,v)=>side(s,lerp(-.978,.944,u),.119+.03*v,.04),0x20232a)
  lower.skin(13,3,(u,v)=>{
    const z=lerp(-.977,.938,u)
    return side(s,z,.148+.128*v,.036-.038*v+.016*(2*u-1)**4)
  })
  flash.skin(12,1,(u,v)=>side(s,lerp(-.934,.874,u),.177+.009*v,.029+.016*(2*u-1)**4),0xbdaea1)
  trim.box([s*.78,.125,-.013],[.206,.036,1.914],0x1b212c)
  const graphic=(z0:number,z1:number,y0:number,y1:number,top:number,bottom:number)=>{
    parts.marks.skin(16,4,(u,v)=>side(s,lerp(z0,z1,u),lerp(y0,y1,v),.006),
      0xffffff,false,undefined,(u,v)=>[s<0?u:1-u,1-lerp(bottom,top,v)/512])
  }
  graphic(-.755,.603,.537,.706,0,133)
  graphic(-.941,.914,.281,.446,146,259)
  // Extend the moulding and bright insert around the tight bumper corner.
  for(const end of sides){
    const corner=(u:number,y:number,k:number)=>{
      const p=side(s,end*half,y,k)
      return [p[0]-s*k*u,y,p[2]+end*k*u] as P
    }
    trim.skin(1,2,(u,v)=>corner(u,.463+.068*v,.009),smoke)
    flash.skin(1,1,(u,v)=>corner(u,.506+.013*v,.012))
  }
  // Three short brushed flashes wrap the rear quarter.
  for(let k=0;k<3;k++) {
    flash.skin(1,1,(u,v)=>{
      const z=1.765+k*.073+.035*u-.076*v
      return side(s,z,.561+.103*v,.004)
    })
  }
}

function ends(parts:RivalParts,end:number) {
  const { main,lower,trim,flash }=parts
  const skin=(u:number,y:number,k=0)=>face(end,(2*u-1)*outside(half,y),y,k)
  main.skin(24,7,(u,v)=>{
    const t=bonnet(2*u-1,end*half), y=lerp(.499,t[1],v)
    return v===1?t:skin(u,y)
  })
  lower.skin(24,10,(u,v)=>skin(u,lerp(.129,.52,v)))
  trim.skin(24,2,(u,v)=>skin(u,lerp(.459,.531,v),.008),smoke)
  flash.skin(24,1,(u,v)=>skin(u,lerp(.506,.519,v),.012))
  trim.skin(22,1,(u,v)=>skin(u,.126+.034*v,.016),0x171b23)
}

function fixtures(parts:RivalParts) {
  const { trim }=parts
  trim.skin(32,4,(u,v)=>face(1,(u-.5)*1.66,lerp(.565,.857,v),.011),0x1b1722)
  for(const end of sides) {
    const y=end>0?.815:.578
    parts.marks.skin(7,1,(u,v)=>face(end,end*(u-.5)*.264,y+.044*v,.026),
      0xffffff,false,undefined,(u,v)=>[u*.476,v*.156])
  }
  for(const s of sides) {
    trim.skin(11,2,(u,v)=>face(1,s*(.089+.659*u),.164+.135*v,.014),shadow)
    trim.skin(12,1,(u,v)=>face(1,s*(.397+.365*u),.342+.042*v,.014),0x6f1122)
    trim.skin(8,3,(u,v)=>face(-1,s*.392*u,.199+.208*v,.019),0x0a0f18)
    for(let j=0;j<4;j++) trim.skin(5,1,(u,v)=>face(-1,s*.392*u,.234+.042*j+.006*v,.025),0x676a70)
  }
}

// The outlets belong to each driver's kit. Their front faces sit behind a
// rolled rim. On the GT both fit between the innermost diffuser fences.
function outlets({trim,flash}:RivalParts,style:RivalBody) {
  const mouth=(x:number,y:number,z:number,rx:number,ry:number,angle:number,tint:number)=>{
    const gt=style==='gt',square=gt||style==='notch'
    const count=square?8:12
    const polygon:XY[]=[[-1,-.8],[-1,.8],[-.866,1],[.866,1],[1,.8],[1,-.8],[.866,-1],[-.866,-1]]
    const section=(u:number,scale:number,depth:number):P=>{
      const [a,b]=square?polygon[Math.round(u*8)%8]:[Math.cos(tau*u),Math.sin(tau*u)]
      const dx=gt?a*(.894+.113*b)+Math.sign(x)*.069*b:a
      return [x+rx*dx*scale,y+ry*b*scale,z+angle*b-depth]
    }
    const bevel=1-.009/ry
    trim.skin(count,1,(u,v)=>section(u,1,.198*(1-v)),tint)
    const lip=style==='notch'?flash:trim
    lip.skin(count,1,(u,v)=>section(u,lerp(1,bevel,v),-.002*v),bright)
    trim.skin(count,1,(u,v)=>section(u,bevel,.056*v-.002),0x181b23)
    trim.skin(count,1,(u,v)=>section(u,bevel*v,.054),0x07090d)
  }
  if(style==='notch'){
    for(const s of sides)mouth(s*.604,.19,2.311,.095,.055,0,0x4c4c4b)
  }else if(style==='hatch'){
    trim.skin(6,2,(u,v)=>face(1,.442+.293*u,.137+.185*v,.021),0x363c47)
    mouth(.587,.196,2.378,.086,.086,.018,0x4b6797)
  }else if(style==='estate'){
    mouth(-.516,.166,2.295,.077,.048,-.013,0x42444a)
    for(const s of sides){
      const flap=(u:number,v:number):P=>[s*(.637+.269*u),.061+.163*v+.01*u,1.73-.069*v]
      trim.skin(2,2,flap,0x191d25)
      flash.skin(2,1,(u,v)=>plus(flap(.359+.54*u,.092+.045*v),[0,0,.002]))
    }
  }else if(style==='targa'){
    for(const j of [0,1])mouth(.489+.122*j,.164+.071*j,2.318+.038*j,.061,.061,.023,0x9b7961)
  }else{
    trim.skin(7,1,(u,v)=>face(1,.521*(u-.5),.132+.169*v,.021),0x0a0d11)
    for(const s of sides)mouth(s*.117,.214,2.323,.095,.065,.008,0x454e5a)
  }
}

// Turn a section about the axle. Matching normals at the first and last
// columns prevent a bright vertical cut in the rotating rubber and rim.
export function turnRim(wheel:Batch,points:XY[],tint:number,segments:number,stock?:'tyre'|'steel'){
  const last=points.length-1
  const slope=points.map(([x,r],i)=>{
    const [x1,r1]=points[Math.min(i+1,last)]
    const [x0,r0]=points[Math.max(i-1,0)]
    // Blend unit tangents so a long sidewall does not flatten a narrow bevel.
    const l=Math.hypot(x-x0,r-r0)||1,h=Math.hypot(x1-x,r1-r)||1
    return [(r0-r)/l+(r-r1)/h,(x-x0)/l+(x1-x)/h]
  })
  wheel.skin(segments,last,(u,v)=>{
    const [x,r]=points[Math.round(v*last)]
    return [x,r*Math.cos(u*tau),r*Math.sin(u*tau)]
  },tint,false,(_,u,v)=>{
    const [x,r]=slope[Math.round(v*last)]
    return [x,r*Math.cos(u*tau),r*Math.sin(u*tau)]
  },stock?(_,v)=>[points[Math.round(v*last)][0],(stock==='tyre'?2:4)+v]:undefined)
}

export function drawRivalWheel(wheel:Batch, style:RivalBody,close=false) {
  const polar=(x:number,r:number,t:number):P=>[x,r*Math.cos(t),r*Math.sin(t)]
  const turn=(points:XY[],tint:number,segments=close?36:24)=>turnRim(wheel,points,tint,segments)
  turnRim(wheel,[[-.106,.22],[-.102,.303],[-.081,hubY],[.09,hubY],[.115,.299],[.12,.23],[.104,.202]],
    0x181a1d,close?36:24,'tyre')
  turn([[.112,.219],[.123,.223],[.121,.237],[.11,.239]],0xd8d8d7)
  turn([[.078,0],[.078,.219],[.109,.219]],0x272932,close?32:16)
  turnRim(wheel,[[.08,.065],[.081,.153],[.078,.157]],0x69676d,18,'steel')
  turn([[.097,.052],[.109,.058],[.114,.049]],0x857f7b,13)
  turn([[.121,0],[.124,.048],[.109,.051]],0x747578,14)
  const {count,width,twist}=spokes[style]
  for(let i=0;i<count;i++){
    const a=i*tau/count
    wheel.skin(3,3,(u,v)=>{
      const r=.045+.178*v
      const t=(u-.5)*width/r+twist*v
      return polar(.112-.013*Math.cos(v*Math.PI*1.6)+.011*Math.sin(Math.PI*u),r,t+a)
    },(u)=>u===1||u===0?0xa29a93:0xe7e5e2,false,undefined,(u,v)=>[u,-(.045+.178*v)])
  }
}

function rollingStock(root: Group, wheel:Batch, id:number) {
  drawRivalWheel(wheel,liveries[id].body)
  const {halfTrack,frontWidth,rearWidth}=rivalGear(id)
  return wheelset(root,axle,hubY,halfTrack,frontWidth,[wheel],undefined,rearWidth)
}

export const liveries=[
  {lower:0x565860,flash:0xffd596,rim:0xe4dedc,plate:'7180',body:'notch'},
  {lower:0x334668,flash:0xd6dceb,rim:0xd3ecff,plate:'3124',body:'hatch'},
  {lower:0x46413c,flash:0xfea923,rim:0x969291,plate:'0046',body:'estate'},
  {lower:0x50385c,flash:0xeda6bb,rim:0xd99f75,plate:'8415',body:'targa'},
  {lower:0x191c26,flash:0xec3830,rim:0x8b919f,plate:'0001',body:'gt'},
] as const

export function drawRivalShell(parts:RivalParts,cabin?:RivalBody) {
  for (const s of sides) {
    quarter(parts,s,cabin)
    ends(parts,s)
  }
  fixtures(parts)
  parts.trim.box([0,.204,0],[1.361,.149,4.37],0x11121a)
}

export function drawRivalVariant(parts:RivalParts,style:RivalBody,close=false) {
  greenhouse(parts,style,close)
  const cells=rivalLights(parts,style,close)
  outlets(parts,style)
  aerokit(parts,style)
  rivalIdentity(parts,style,close)
  return cells
}

export function createRival(color:number) {
  const root=new Group()
  root.name='Orca 32T'
  const fin=finishes(), {parts}=fin
  drawRivalShell(parts)
  for(const batch of Object.values(parts)){
    const mesh=batch.flush(root)
    if(mesh)collapsePoles(mesh.geometry)
  }
  // Swap the upper body, lamps and aero. The steel lower shell, licence
  // plate texture and material set survive a change of driver.
  const detail=new Group()
  root.add(detail)
  let active:RivalBody|undefined
  let spin:ReturnType<typeof rollingStock>
  let beam:ReturnType<typeof beamControl>|undefined
  function fit(index:number){
    const style=liveries[index].body
    if(active===style)return
    releaseGeometry(detail)
    detail.clear()
    active=style
    const cells=drawRivalVariant(parts,style)
    racer(parts,style)
    spin=rollingStock(detail,parts.wheel,index)
    fin.shutter.fit(style)
    for(const batch of Object.values(parts)){
      const mesh=batch.flush(detail)
      if(mesh&&batch===parts.lamps)beam=beamControl(mesh.geometry,cells)
    }
    // The centre of a wheel or a lamp uses a triangle fan. Compact the
    // repeated vertices there once, including the four instanced rims.
    for(const panel of detail.children)if(panel instanceof Mesh)collapsePoles(panel.geometry)
  }
  function signals(flash:number){
    beam?.(flash)
  }
  function setPaint(value:number) {
    const match=drivers.findIndex(d=>d.paint===value)
    const index=liveries[match]?match:0
    const spec=liveries[index]??liveries[0]
    fit(index)
    fin.marks.draw(index,drivers[index].name)
    fin.main.color.set(value)
    fin.twoTone.color.set(spec.lower)
    fin.flash.color.set(spec.flash)
    fin.wheel.color.set(spec.rim)
    fin.tag.draw(spec.plate)
  }
  function update(dt:number,speedMps:number,steerRad:number,brake:number,_throttle:number,shutter=1,angles?:WheelAngles) {
    const exposure=Math.abs(speedMps)*Math.max(0,shutter)
    fin.shutter.set(exposure,angles?.rearRolling)
    spin(dt,speedMps,steerRad,0,root.rotation.z,exposure,angles)
    const power=1.52+Math.min(1,Math.max(0,brake))*4.1
    fin.tails.color.setRGB(power,power*.78,power*.84)
  }
  function dispose() {
    beam=undefined
    releaseGeometry(root)
    fin.dispose()
    root.removeFromParent()
    root.clear()
  }
  setPaint(color)
  update(0,0,0,0,0)
  return { root, update, setPaint, signals, dispose }
}
