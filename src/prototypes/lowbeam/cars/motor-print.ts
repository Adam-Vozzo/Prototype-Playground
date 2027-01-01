import { CanvasTexture, DoubleSide, MeshStandardMaterial, SRGBColorSpace } from 'three'
import { Batch, plus } from './loft'
import type { P, Surface } from './loft'
import type { Car } from '../chassis'

const tiles={
  word:[6,6,704,87],
  series:[722,6,296,87],
  induction:[6,103,704,58],
  shop:[722,103,296,58],
  body:[6,172,435,158],
  heat:[451,172,292,158],
  battery:[754,172,264,158],
  plan:[6,341,514,165],
  oil:[530,341,229,100],
  wash:[769,341,249,100],
} as const
export type Mark=keyof typeof tiles
const w=1024,h=512

function* labels(car:Car){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const g=canvas.getContext('2d')!
  const paper='#ebe8d9',ink='#101720',orange='#f6ad39'
  const accent=['#d64532','#d1392a','#efa933'][car]
  const code=['A26','M36','T16'][car]
  const model=['ASTER  26R','IBIS  M36','TOBI  16T'][car]
  const induction=['L6    24 VALVE    TURBO','V6    TWIN TURBO','L4    16 VALVE    TURBO'][car]
  const word=(s:string,x:number,y:number,n:number,color:string,max:number,font='Arial')=>{
    g.fillStyle=color
    g.font='900 '+n+'px '+font+',sans-serif'
    g.fillText(s,x,y,max)
  }
  const tile=(key:Mark,bg:string)=>{
    const [x,y,width,height]=tiles[key]
    g.setTransform(1,0,0,1,x,y)
    g.textAlign='left';g.textBaseline='middle'
    g.fillStyle=bg;g.fillRect(-2,-2,width+4,height+4)
  }
  const flag=(x:number,y:number,len:number,col:string)=>{
    g.fillStyle=col
    g.beginPath()
    g.moveTo(x,y);g.lineTo(x+len*.5,y+.23*len);g.lineTo(x+len,y)
    g.lineTo(x+len*.5,y+.674*len);g.fill()
  }
  yield
  tile('word','#151c23')
  flag(13,13,93,accent)
  word('K O G A N E',127,47,81,'#e4e5df',556)
  tile('series',accent)
  word(model,12,48,65,'#f6f2df',269)
  tile('induction','#1b2229')
  g.textAlign='center'
  word(induction,352,32,49,paper,677)
  if(car===1)for(const x of [20,621]){
    g.fillStyle='#d13828'
    for(let i=0;i<3;i++)g.fillRect(x+i*24,14,13,31)
  }
  tile('shop','#1a1a1b')
  word('KOGANE',10,31,33,paper,149)
  word('WORKS',167,31,33,orange,122)
  yield
  tile('body','#c0c6c5')
  word('黄金自動車  潮浜',12,28,31,ink,217,'"Yu Gothic"')
  word('KOGANE',272,28,33,ink,152)
  g.fillStyle=ink;g.fillRect(12,48,410,3)
  yield
  word('MODEL   '+code+' – R  /  '+model,12,71,21,ink,408,'Consolas')
  word('ENGINE   '+induction,12,99,22,ink,408,'Consolas')
  word('FRAME   '+['826-001407','936-003611','816-016160'][car],12,129,22,ink,274,'Consolas')
  for(let i=0;i<32;i++){
    g.fillStyle=ink;g.fillRect(292+i*4,115,1+(i*5%3),29)
  }
  yield
  tile('heat',orange)
  g.fillStyle=ink;g.fillRect(4,4,284,52)
  word('!   CAUTION',16,33,39,orange,256)
  word('高温注意',13,91,42,ink,262,'"Yu Gothic"')
  word('TURBOCHARGER',13,135,29,ink,268)
  tile('battery','#1a2230')
  g.fillStyle='#d83a29';g.fillRect(4,5,252,53)
  word('12 V',13,36,47,paper,125)
  word('DC',174,37,46,paper,75)
  word('KOGANE',9,92,40,paper,244)
  word('MAINTENANCE  FREE',9,135,21,orange,246)
  yield
  tile('plan',paper)
  g.fillStyle='#233442';g.fillRect(4,4,506,38)
  word('SERVICE   /   '+model,12,26,32,paper,490)
  const count=car===2?4:6
  g.lineWidth=3;g.strokeStyle=ink
  for(let i=0;i<count;i++){
    const x=34+i*38
    g.strokeRect(x-15,66,30,31)
    g.beginPath()
    g.moveTo(x,96);g.lineTo(x,111+i*5);g.lineTo(269,111+i*5)
    g.stroke()
  }
  word('TURBO',294,69,24,ink,189)
  word(car===1?'DUAL  BANK':'CHARGE  AIR',294,99,22,ink,205)
  word('潮浜工場',294,134,27,'#a72f23',207,'"Yu Gothic"')
  tile('oil','#22272c');word('OIL',39,53,77,orange,162)
  tile('wash','#1c4469');word('WASH',11,54,67,paper,222)
  const map=new CanvasTexture(canvas)
  map.name=code+' / data plates'
  map.colorSpace=SRGBColorSpace;map.anisotropy=4
  return map
}

export class MotorInk extends Batch {
  panel(key:Mark,at:Surface,n=1){
    const [x,y,w0,h0]=tiles[key]
    this.skin(n,1,at,0xffffff,false,undefined,(u,v)=>[(x+w0*u)/w,1-(y+h0*(1-v))/h])
  }
  label(key:Mark,center:P,right:P,up:P){
    this.panel(key,(u,v)=>plus(center,[
      right[0]*(u-.5)+up[0]*(v-.5),
      right[1]*(u-.5)+up[1]*(v-.5),
      right[2]*(u-.5)+up[2]*(v-.5),
    ]))
  }
  flat(key:Mark,p:P,width:number,height:number,rear=false){
    const s=rear?1:-1
    this.label(key,p,[s*width,0,0],[0,0,-s*height])
  }
}

export type MotorDecals={frame:MotorInk,leaf:MotorInk,dispose():void}
export function* motorDecals(car:Car):Generator<void,MotorDecals>{
  const map=yield* labels(car)
  const material=new MeshStandardMaterial({side:DoubleSide,map,emissiveMap:map,
    emissive:0xe8e2d8,emissiveIntensity:.126,roughness:.435,metalness:.33})
  return {
    frame:new MotorInk(material,'Powertrain emblems'),
    leaf:new MotorInk(material,'Service information'),
    dispose(){map.dispose();material.dispose()},
  }
}
