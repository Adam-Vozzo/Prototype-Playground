import { CanvasTexture, DoubleSide, LinearFilter, MeshPhysicalMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three'
import { brakes } from './brakes'
import { clearInsert, lampGlass } from './lamp-glass'
import { Batch } from './loft'
import { rain, graphics } from './finish-detail'
import type { Foil } from './finish-detail'

export type RimFinish = 'silver' | 'bronze' | 'dark'
export type Wing = 'street' | 'clean' | 'circuit' | 'touring'

function canvas(w: number, h: number) {
  const surface = document.createElement('canvas')
  surface.width = w
  surface.height = h
  const ctx = surface.getContext('2d')!
  const map = new CanvasTexture(surface)
  map.magFilter = LinearFilter
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return { ctx, map }
}

// A physical red lens has ridges, a reflector and a much brighter bulb. The same
// drawing drives reflection colour and incandescent light with different strengths.
function lantern() {
  const { ctx: g, map } = canvas(768,208)
  g.fillStyle = '#13090f'
  g.fillRect(0,0,768,208)
  g.lineJoin='round'
  for (const [x,w,m] of [[2,380,32],[392,372,-4]]) {
    g.save()
    const chamber = new Path2D()
    chamber.moveTo(x+17,13)
    chamber.lineTo(x+w-20,13)
    chamber.quadraticCurveTo(x+w-9,13,x+w-10,27)
    chamber.lineTo(x+w-21,128)
    chamber.quadraticCurveTo(x+w-23,142,x+w-36,142)
    chamber.lineTo(x+28+m,142)
    chamber.quadraticCurveTo(x+17+m,142,x+14+m,128)
    chamber.lineTo(x+10,26)
    chamber.quadraticCurveTo(x+9,13,x+17,13)
    chamber.closePath()
    const cx=x+w*.52, cy=79
    const glow = g.createRadialGradient(cx,cy,2,cx,cy,174)
    glow.addColorStop(0,'#ffad6b')
    glow.addColorStop(.057,'#ff5c2b')
    glow.addColorStop(.133,'#ff2010')
    glow.addColorStop(.246,'#c80f12')
    glow.addColorStop(.42,'#790616')
    glow.addColorStop(.86,'#440616')
    glow.addColorStop(1,'#260912')
    g.fillStyle = glow
    g.fill(chamber)
    g.save()
    g.clip(chamber)
    const brow=g.createLinearGradient(0,14,0,142)
    brow.addColorStop(0,'#11040a')
    brow.addColorStop(.18,'#18010800')
    brow.addColorStop(.69,'#20031500')
    brow.addColorStop(.89,'#e620136d')
    brow.addColorStop(1,'#7a0528')
    g.fillStyle=brow
    g.fillRect(x,0,w,148)
    for(let i=0;i<18;i++) {
      g.beginPath()
      g.ellipse(cx,cy,Math.abs(i)*10+5, Math.abs(i)*6+5,0,0,Math.PI*2)
      g.strokeStyle=i%2?'#f4322466':'#4d03148c'
      g.lineWidth=2
      g.stroke()
    }
    for (let i=0;i<w;i+=10) {
      g.fillStyle = i%20 ? 'rgba(255,173,112,.25)' : 'rgba(255,146,102,.17)'
      g.fillRect(x+i,0,2,160)
      g.fillStyle='rgba(45,0,8,.32)'
      g.fillRect(x+i+4,0,2,160)
    }
    for (let i=24;i<147;i+=10) {
      g.fillStyle = 'rgba(255,173,132,.13)'
      g.fillRect(x,i,w,2)
      g.fillStyle='rgba(45,0,8,.17)'
      g.fillRect(x,i+5,w,1)
    }
    g.restore()
    for (const [width, color] of [[28,'#23041299'],[20,'#7e0816'],[12,'#e30d0f'],[5,'#f62f18'],[2,'#ff8152']] as const) {
      g.lineWidth=width
      g.strokeStyle=color
      g.stroke(chamber)
    }
    if(x<100){
      clearInsert(g,x+36,169,w-59,33,9)
      g.restore()
      continue
    }
    const rx=x+4
    g.fillStyle='#85340a'
    g.beginPath()
    g.roundRect(rx,170,w-27,32,7)
    g.fill()
    for(let i=rx+4;i<x+w-27;i+=9) {
      g.fillStyle='#ee802b'
      g.fillRect(i,174,4,22)
    }
    g.restore()
  }
  return map
}

function projectorGlass(){
  const {ctx:g,map}=canvas(256,256)
  // Keep the hot core small. A dark iris separates it from the serrated
  // silver retaining ring even after bloom is applied.
  const white=g.createRadialGradient(126,132,3,128,128,128)
  for(const [x,c] of [[0,'#ffffff'],[.21,'#f4fbff'],[.36,'#bcd5ee'],[.52,'#81a0bf'],
    [.65,'#364d68'],[.71,'#151f34'],[.739,'#7890b0'],[.77,'#344963'],[.83,'#192536'],
    [.94,'#0d1524'],[1,'#35475a']] as const){
    white.addColorStop(x,c)
  }
  g.fillStyle=white
  g.fillRect(0,0,256,256)
  g.save()
  g.beginPath()
  g.arc(128,128,86,0,2*Math.PI)
  g.clip()
  // The cutoff shield and upper rim sit behind the outer glass.
  const shield=g.createLinearGradient(0,122,0,161)
  shield.addColorStop(0,'#111a2b00')
  shield.addColorStop(.41,'#23314a3c')
  shield.addColorStop(.57,'#baedff79')
  shield.addColorStop(.64,'#eece913e')
  shield.addColorStop(1,'#1f294600')
  g.fillStyle=shield
  g.fillRect(0,122,256,39)
  g.beginPath()
  g.arc(128,144,88,3.86,5.43)
  g.lineWidth=7
  g.strokeStyle='#d5f5ff4e'
  g.stroke()
  g.restore()
  for(let i=0;i<72;i++){
    const a=i*Math.PI/36
    g.beginPath()
    g.arc(128,128,114,a,a+.038)
    g.strokeStyle=i%2?'#1b2c3f':'#6f8196'
    g.lineWidth=15
    g.stroke()
  }
  g.strokeStyle='#6e93ac'
  g.lineWidth=2
  g.beginPath()
  g.arc(128,128,121,0,2*Math.PI)
  g.stroke()
  return map
}

function indicator(){
  const {ctx:g,map}=canvas(384,128)
  g.fillStyle='#31130d'
  g.fillRect(0,0,384,128)
  g.beginPath()
  g.roundRect(6,5,372,118,17)
  g.clip()
  const bulb=g.createRadialGradient(193,64,7,193,64,209)
  bulb.addColorStop(0,'#fffbcb')
  bulb.addColorStop(.21,'#fff7a4')
  bulb.addColorStop(.48,'#ffb158')
  bulb.addColorStop(.89,'#ec6524')
  bulb.addColorStop(1,'#a23314')
  g.fillStyle=bulb
  g.fillRect(0,0,384,128)
  for(let i=0;i<384;i+=12){
    g.fillStyle='#68201577'
    g.fillRect(i+3,0,4,128)
    g.fillStyle='#fff1b080'
    g.fillRect(i+1,0,2,128)
  }
  for(let j=6;j<128;j+=18){
    g.fillStyle='#6224164a'
    g.fillRect(0,j,384,4)
    g.fillStyle='#fff3ba65'
    g.fillRect(0,j-3,384,3)
  }
  g.fillStyle='#7127165c'
  g.fillRect(0,0,384,13)
  g.fillRect(0,111,384,17)
  return map
}

// Cylindrical UVs unwrap the moulded sidewall. The relief and pigment share
// an atlas so the type catches a grazing highlight as the wheel turns.
function sidewall(inches:number) {
  const {ctx:g,map}=canvas(2048,128)
  map.wrapS=RepeatWrapping
  let previous=-1
  function set(level:number) {
    if(level===previous)return
    previous=level
    g.fillStyle='#828284'
    g.fillRect(0,0,2048,128)
    for(let i=0;i<1024;i++){
      g.fillStyle=i%2?'#797979':'#87878b'
      g.fillRect(i*2,19,1,16)
      g.fillRect(i*2,92,1,14)
    }
    for(const y of [16,34,44,88,106,114]){
      g.fillStyle='#414044'
      g.fillRect(0,y+1.6,2048,1.6)
      g.fillStyle='#c0bfc2'
      g.fillRect(0,y,2048,1.6)
    }
    function text(s:string,x:number,y:number,size:number,large=false) {
      g.font=(large?'italic 900 ':'bold ')+size+'px Arial,sans-serif'
      g.textAlign='center'
      g.fillStyle='#23242a'
      g.fillText(s,x+1,y+2)
      g.fillStyle=large?'#c7c6c9':'#b4b4b7'
      g.fillText(s,x,y)
    }
    if(!level)for(const x of [0,1024,2048])text('ASHORE    R7',x,76,28,true)
    for(const d of [0,1024]){
      text('RADIAL   ZR '+inches,d+267,75,22)
      text('STREET    /    TUBELESS',d+727,74,18)
      text('ROTATION',d+503,73,16)
      for(const x of [d+131,d+401,d+837,d+887]){
        g.save()
        g.translate(x,55)
        g.transform(1,0,-.4,1,0,0)
        for(let j=0;j<3;j++){
          g.fillStyle='#26272a'
          g.fillRect(j*7+1,1,5,22)
          g.fillStyle='#bfc1c4'
          g.fillRect(j*7,0,5,22)
        }
        g.restore()
      }
      const hand=d===0?-1:1
      for (const x of [d+574,d+599]) {
        g.beginPath()
        g.moveTo(x-8*hand,58)
        g.lineTo(x+5*hand,65)
        g.lineTo(x-10*hand,74)
        g.strokeStyle='#c3c2c8'
        g.lineWidth=3
        g.stroke()
      }
    }
    // Truing marks and the recessed batch stamp sit inside the bead rib.
    g.save()
    g.font='bold 14px Arial,sans-serif'
    g.fillStyle='#39393b'
    g.beginPath();g.roundRect(1486,91,123,21,7);g.fill()
    g.fillStyle='#999999'
    g.fillText('K3  A087',1547,106)
    for(const [x,tone] of [[806,'#f7c356'],[1804,'#c75046']] as const){
      g.fillStyle=tone
      g.beginPath();g.arc(x,33,6,0,2*Math.PI);g.fill()
    }
    g.restore()
    if(level){
      // Darken the original mould under the raised pigment. The tyre
      // material compensates the rubber so the ink alone gets brighter.
      g.save()
      g.globalCompositeOperation='multiply'
      g.fillStyle='#717174'
      g.fillRect(0,0,2048,128)
      g.restore()
      const labels=['','S8','RS-2','A9']
      const tone=['','#ecb653','#96d0ca','#f3f0d7'][level]
      for(const cx of [0,1024,2048]){
        g.fillStyle=tone
        g.font='italic 900 '+(28+level*4)+'px Arial, sans-serif'
        g.fillText('ASHORE   '+labels[level],cx,78,224)
        for(const s of [-1,1]){
          g.save()
          g.translate(cx+136*s,0)
          g.transform(1,0,-.28,1,19,0)
          for(let i=0;i<level;i++){
            g.fillStyle=i===2?'#ef4b39':tone
            g.fillRect(s*(i*13)-4,53,9,25)
          }
          g.restore()
        }
      }
      for(const offset of [0,1024]){
        g.fillStyle=level===3?'#d73528':tone
        g.fillRect(offset+155,39,714,level===3?6:3)
        if(level>1){
          g.fillStyle=tone
          g.fillRect(offset+173,89,678,3)
        }
      }
    }
    map.needsUpdate=true
  }
  set(0)
  return {map,set}
}

export function createPlate(atlas?:(g:CanvasRenderingContext2D)=>void) {
  const {ctx:g,map}=atlas?canvas(1024,1024):canvas(640,320)
  if(atlas){ g.save();atlas(g);g.restore() }
  let previous = ''
  const draw = (input: string) => {
    const digits=input.replace(/[^0-9]/g,'').slice(-4).padStart(4,'0')
    if (digits === previous) return
    previous=digits
    const chip = g.createLinearGradient(0,0,0,320)
    chip.addColorStop(0,'#434639')
    chip.addColorStop(.12,'#cbc6ad')
    chip.addColorStop(.42,'#e9e7cd')
    chip.addColorStop(.85,'#b8b9a3')
    chip.addColorStop(1,'#a4a390')
    g.fillStyle=chip
    g.fillRect(0,0,640,320)
    // Two shielded lamps above the carrier cast separate warm pools.
    for(const x of [143,497]) {
      const beam=g.createRadialGradient(x,58,0,x,115,195)
      beam.addColorStop(0,'#fffcecdd')
      beam.addColorStop(.52,'#fff8dc90')
      beam.addColorStop(1,'#ffe8b000')
      g.fillStyle=beam
      g.fillRect(0,0,640,320)
    }
    g.strokeStyle='#e3e3d3'
    g.lineWidth=7
    g.beginPath()
    g.roundRect(11,14,618,298,17)
    g.stroke()
    g.strokeStyle='#6b776b'
    g.lineWidth=6
    g.beginPath()
    g.roundRect(10,10,620,300,19)
    g.stroke()
    g.textAlign='center'
    g.textBaseline='middle'
    g.fillStyle='#10352c'
    g.font='900 71px "Yu Gothic","MS Gothic",sans-serif'
    g.fillText('潮浜  354',320,69)
    g.font='bold 83px "Yu Gothic","MS Gothic",sans-serif'
    g.fillText('す',76,222)
    g.font='bold 203px Bahnschrift,"Arial",sans-serif'
    g.save()
    g.scale(.83,1)
    for (let i=0;i<4;i++) {
      const x=(158+i*109+(i>1?70:0))/.83
      g.fillStyle='#858372'
      g.fillText(digits[i],x+2,228)
      g.fillStyle='#ffffea'
      g.fillText(digits[i],x,225)
      g.fillStyle='#102d29'
      g.fillText(digits[i],x,221)
    }
    g.restore()
    g.fillRect(337,204,39,14)
    for (const x of [93,547]) {
      const stain=g.createRadialGradient(x,52,6,x,52,32)
      stain.addColorStop(0,'#2027169a')
      stain.addColorStop(1,'#483d2100')
      g.fillStyle=stain
      g.fillRect(x-32,20,64,64)
      const bolt=g.createLinearGradient(x,35,x,70)
      bolt.addColorStop(0,'#4a5355')
      bolt.addColorStop(.45,'#f9f9e6')
      bolt.addColorStop(1,'#29282d')
      g.fillStyle=bolt
      g.beginPath()
      g.arc(x,49,17,0,Math.PI*2)
      g.fill()
      g.strokeStyle='#737676'
      g.lineWidth=2
      g.stroke()
    }
    map.needsUpdate=true
  }
  draw('28-07')
  return { draw, map }
}

export type Decoration={
  tail:()=>CanvasTexture
  tailBand:[number,number]
  foil:Foil
  compact?:boolean
  atlas?:(g:CanvasRenderingContext2D)=>void
  head?:()=>CanvasTexture
}

export function createFinishes(color: number, decoration?:Decoration) {
  const basis = { side:DoubleSide, vertexColors:true } as const
  const tag=createPlate(decoration?.atlas)
  const lens=decoration?decoration.tail():lantern()
  const mould=sidewall(decoration?.compact?15:18)
  const projector=decoration?.head?.()??projectorGlass()
  const signal=indicator()
  const beads=rain()
  const materials = {
    paint: new MeshPhysicalMaterial({...basis, color, roughness:.206, metalness:.58, clearcoat:.92, clearcoatRoughness:.105,clearcoatNormalMap:beads}),
    black: new MeshStandardMaterial({...basis, roughness:.566, metalness:.036}),
    trim: new MeshStandardMaterial({...basis, roughness:.163, metalness:.36}),
    metal: new MeshStandardMaterial({...basis, roughness:.211, metalness:.82}),
    glass: new MeshPhysicalMaterial({...basis, color:0x1b3138, roughness:.087, metalness:.34,
      clearcoat:.94,clearcoatRoughness:.103,clearcoatNormalMap:beads, transparent:true, opacity:decoration?.compact ? .602 : .71,depthWrite:false,forceSinglePass:true}),
    tyre: new MeshStandardMaterial({...basis, roughness:.636, metalness:0, map:mould.map,bumpMap:mould.map,bumpScale:.00043}),
    rim: new MeshStandardMaterial({...basis, color:0xc5c7c9, roughness:.217, metalness:.772}),
    tail: new MeshStandardMaterial({...basis, roughness:.126, metalness:.073, map:lens,
      emissiveMap:lens, emissive:0xffd0c0, emissiveIntensity:1.7}),
    stop: new MeshStandardMaterial({...basis, roughness:.182, metalness:.114, color:0x7c0513, emissive:0xff1612,emissiveIntensity:.1}),
    plate: new MeshStandardMaterial({...basis, roughness:.55, metalness:.04, map:tag.map,
      emissiveMap:tag.map,emissive:0xfff6df,emissiveIntensity:.255}),
    head: new MeshStandardMaterial({...basis, roughness:.14,metalness:.24,map:projector,emissiveMap:projector,
      color:0xccdded,emissive:decoration?.compact ? 0xffe6c6 : 0xd8ecff,emissiveIntensity:decoration?.compact ? 3.72 : 6.2}),
    amber: new MeshStandardMaterial({...basis, roughness:.13,metalness:.08,map:signal,emissiveMap:signal,
      color:0xffbb75,emissive:0xffa34c,emissiveIntensity:decoration?.compact ? 1.02 : 1.57}),
    ember: new MeshStandardMaterial({...basis, roughness:.7,metalness:.43,color:0x150e0c,emissive:0xff3510,emissiveIntensity:0}),
  }
  const reverseLamps=lampGlass(materials.tail,.013,decoration?.tailBand??[.231,1])
  lampGlass(materials.head,.014)
  lampGlass(materials.amber,.007)
  const rotor=brakes(materials.metal)
  const wrap=graphics(materials.paint,decoration?.foil,decoration?.compact)
  function setWet(value:number) {
    const wet=Math.min(1,Math.max(0,value))
    materials.paint.clearcoat=.87+.12*wet
    materials.paint.clearcoatRoughness=.128-.041*wet
    materials.paint.clearcoatNormalScale.setScalar(.62*wet)
    materials.glass.clearcoatRoughness=.12-.032*wet
    materials.glass.clearcoatNormalScale.setScalar(.76*wet)
  }
  setWet(.79)
  const batch = (wheel=false) => ({
    paint:new Batch(materials.paint,'Painted panels',.436),
    black:new Batch(materials.black,'Weatherstrip and ABS'),
    trim:new Batch(materials.trim,'Smoked trim'),
    metal:new Batch(wheel?rotor.material:materials.metal,'Brightwork'),
    glass:new Batch(materials.glass,'Laminated glass',.471),
    tyre:new Batch(materials.tyre,'Tyre'),
    rim:new Batch(materials.rim,'Forged alloy'),
    tail:new Batch(materials.tail,'Tail lamps'),
    stop:new Batch(materials.stop,'Stop lamp'),
    plate:new Batch(materials.plate,'Registration'),
    head:new Batch(materials.head,'Projectors'),
    amber:new Batch(materials.amber,'Side lights'),
    ember:new Batch(materials.ember,'Exhaust bore'),
  })
  const setRims = (kind: RimFinish) => materials.rim.color.set(
    kind === 'bronze' ? 0xbd8958 : kind === 'dark' ? 0x454957 : 0xc5c7c9)
  return {
    materials, batch, reverseLamps, setRims, setPlate:tag.draw, setWet, setLivery:wrap.set,
    setWear:wrap.setWear, setScorch:wrap.setScorch, setHeat:rotor.setHeat,
    setCompound(level:number) {
      mould.set(level)
      materials.tyre.color.setScalar(level===0?1:5.82)
      materials.tyre.bumpScale=level===0?.00043:.00055
    },
    dispose() {
      Object.values(materials).forEach(m=>m.dispose())
      rotor.material.dispose()
      tag.map.dispose()
      lens.dispose()
      mould.map.dispose()
      projector.dispose()
      signal.dispose()
      beads.dispose()
      wrap.dispose()
    }
  }
}
export type Finishes = ReturnType<typeof createFinishes>
export type Parts = ReturnType<Finishes['batch']>
