import { BufferAttribute, Color, Group, Mesh } from 'three'
import type { BufferGeometry, Material } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { drivers } from '../drive'
import { Batch, collapsePoles, releaseGeometry, sides, step } from './loft'
import { axle, hubY } from './rival-form'
import { drawRivalShell, drawRivalVariant, drawRivalWheel, liveries } from './rival'
import type { RivalParts } from './rival'
import { showCabin, smokedGlass } from './meet-cabin'
import { showWheel } from './meet-wheel'
import { DistantBatch, distantShell, distantWheel } from './meet-far'
import { acquireMeetSheet, address } from './meet-sheet'
import type { MeetSheet } from './meet-sheet'

function parked(id:number,color:number,sheet:MeetSheet,close:boolean) {
  const group=new Group()
  group.name=close?'Show trim':'Across the lot'
  const spec=liveries[id]
  const {body}=spec
  const Part=close?Batch:DistantBatch
  const {coat,glow,print}=sheet
  const parts:RivalParts={
    main:new Part(coat,'Upper shell'),
    lower:new Part(coat,'Valances'),
    flash:new Part(coat,'Brightwork'),
    trim:new Part(coat,'Trim and grilles'),
    glass:new Part(coat,'Smoked windows'),
    wheel:new Part(coat,'Wheels'),
    plate:new Part(print,'Plate'),
    marks:new Part(print,'Team graphics'),
    lamps:new Part(glow,'Headlamps'),
    tails:new Part(glow,'Rear light cluster'),
  }
  if(close) {
    drawRivalShell(parts,body)
    drawRivalWheel(parts.wheel,body,true)
    showCabin(parts,body)
  } else {
    distantShell(parts)
    distantWheel(parts.wheel,body)
    for(const batch of Object.values(parts))if(batch instanceof DistantBatch)batch.coarse=true
  }
  drawRivalVariant(parts,body,close)
  if(body==='estate')for(const s of sides){
    // The shared meet sheet reserves a newsprint strip beside the tags.
    parts.marks.skin(1,1,(u,v)=>[s*.525,1.495+.103*v,.686+.536*u],
      0xffffff,false,undefined,(u,v)=>[s<0?u:1-u,2+v])
  }

  const glass=close?smokedGlass():undefined
  const solid:BufferGeometry[]=[],lights:BufferGeometry[]=[],art:BufferGeometry[]=[]
  const shade=new Color()
  function surface(batch:Batch,tint:number|Color,rough:number,metal:number) {
    const geo=batch.geometry(false)
    const {uv,color}=geo.attributes
    shade.set(tint)
    for(let i=0;i<color.count;i++) {
      color.setXYZ(i,color.getX(i)*shade.r,color.getY(i)*shade.g,color.getZ(i)*shade.b)
      uv.setXY(i,rough,metal)
    }
    return geo
  }
  solid.push(surface(parts.main,color,.29,.36),surface(parts.lower,spec.lower,-.29,.39),
    surface(parts.trim,0xffffff,-.42,.24),
    surface(parts.flash,spec.flash,-.27,.61))
  if(!glass)solid.push(surface(parts.glass,0x15202d,-.13,.58))
  lights.push(surface(parts.lamps,new Color(3.9,3.85,3.54),0,0),
    surface(parts.tails,new Color(1.52,1.186,1.277),0,0))
  // The wheels are fixed at the same half-track, static camber and contact
  // height as their racing counterparts. They can be part of the shell draw.
  const wheel=surface(parts.wheel,spec.rim,-.38,.31),gt=body==='gt'
  const camber=.008
  for(const s of sides){
    const steel=new Batch(coat,'Calipers and hardware')
    showWheel(steel,body,s,close)
    const hardware=surface(steel,0xffffff,-.315,.52)
    for(const [i,z] of axle.entries()){
      const x=gt?(i?.827:.814):.775
      const scale=gt?(i?1.21:1.132):1
      const y=hubY*Math.cos(camber)+.083*scale*Math.sin(camber)
      const fit=(geo:BufferGeometry)=>geo.clone().scale(scale,1,1).rotateZ(camber)
        .rotateY(s<0?Math.PI:0).translate(s*x,y,z)
      solid.push(fit(wheel),fit(hardware))
    }
    hardware.dispose()
  }
  wheel.dispose()
  for(const batch of [parts.plate,parts.marks]){
    const geo=batch.geometry(false)
    address(geo.attributes.uv as BufferAttribute,id,batch===parts.plate)
    art.push(geo)
  }
  function add(list:BufferGeometry[],material:Material,label:string) {
    const geometry=mergeGeometries(list)
    for(const g of list)g.dispose()
    collapsePoles(geometry)
    geometry.computeBoundingSphere()
    const panel=new Mesh(geometry,material)
    panel.name=label
    group.add(panel)
  }
  add(solid,coat,'Orca / body and running gear')
  add(lights,glow,'Orca / lights')
  add(art,print,'Orca / lettering')
  if(glass)add([parts.glass.geometry(false)],glass,'Orca / privacy glass')
  return {group,glass}
}

/** Static right-hand drive display car. Identity is independent of paint.
 * Supply the distance to the car centre, or zero for a close photograph. */
export function createMeetRival(id:number,color:number) {
  const user=Number.isInteger(id)&&id>=0&&id<liveries.length?id:0
  const root=new Group()
  root.name=drivers[user].name+' / Orca 32T'
  const {sheet,release}=acquireMeetSheet()
  const far=parked(user,color,sheet,false)
  root.add(far.group)
  let near:ReturnType<typeof parked>|undefined,disposed=false
  function setDistance(metres:number){
    if(disposed)return
    if(far.group.visible&&metres<=11){
      if(!near){
        near=parked(user,color,sheet,true)
        root.add(near.group)
      }
      far.group.visible=false
      near.group.visible=true
    }else if(!far.group.visible&&metres>=13){
      far.group.visible=true
      near!.group.visible=false
    }
    if(near?.group.visible)near.glass!.opacity=.69+.31*step(4,11,metres)
  }
  function dispose(){
    if(disposed)return
    disposed=true
    releaseGeometry(root)
    near?.glass?.dispose()
    root.removeFromParent()
    root.clear()
    release()
  }
  return {root,setDistance,dispose}
}
