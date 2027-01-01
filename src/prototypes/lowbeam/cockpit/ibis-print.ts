import { CanvasTexture, SRGBColorSpace } from 'three'
import { models } from '../chassis'
import { tau, type Pair } from './geometry'
import { reverseGlyph, segment } from './segments'
import { tuner } from './tuner'

const size = 1024
const redline = models[1].redline
const honey = '#ffbc63', red = '#ff4923', warm = '#af6432', phosphor = '#8aeace'
const dim = '#688d83'
export const ibisRadio=tuner(16,854,548,98,size,honey,true)
type Ink = CanvasRenderingContext2D
function region(x:number,y:number,w:number,h:number) {
  return (u:number,v:number):Pair=>[(x+w*u)/size,1-(y+h*(1-v))/size]
}

export const sweep = (rpm:number)=>(Math.max(0,Math.min(9000,rpm))*.03-138)*Math.PI/180
export const ink = {
  face:region(8,8,576,576), screen:region(600,8,408,324), climate:region(600,352,408,96),
  gear:Array.from({length:7},(_,n)=>region(600+n*58,462,56,91)),
  digit:Array.from({length:11},(_,n)=>region(10+n*92,604,84,139)),
  diode:Array.from({length:5},(_,n)=>region(17+n*41,775,31,31)),
  hazard:region(234,764,72,72), stalk:region(326,764,267,74), beam:region(608,764,82,74),
  panel:region(711,760,294,75), cassette:region(601,558,268,38),
  key:(n:number)=>region(587+71*n,862,65,65),
  scale:region(16,966,782,42),
  units:[region(814,967,84,36),region(909,967,84,36)],
  warning:[region(974,123,0,0),region(878,557,113,36)],
}

function label(g:Ink,text:string,x:number,y:number,height:number,color:string,italic=false) {
  g.font=(italic?'italic ':'')+'bold '+height+'px Arial,sans-serif'
  g.textAlign='center'
  g.textBaseline='middle'
  g.fillStyle=color
  g.fillText(text,x,y)
}

const numerals = [
  'M-3-10H3L6-7V7L3 10H-3L-6 7V-7Z',
  'M-4-7L1-10V10',
  'M-6-6L-3-10H3L6-7V-3L-6 7V10H6',
  'M-6-10H6L-2-1H3L6 2V7L3 10H-3L-6 7',
  'M4 10V-10H2L-7 3H7',
  'M6-10H-5V-1L-3-2H3L6 1V7L3 10H-4L-6 8',
  'M5-10H-2L-6-6V7L-3 10H3L6 7V1L3-2H-3L-6 1',
  'M-6-10H6V-7L-3 10',
  'M-3 0L-6-3V-7L-3-10H3L6-7V-3L3 0H-3L-6 3V7L-3 10H3L6 7V3L3 0',
  'M-5 10H2L6 6V-7L3-10H-3L-6-7V-1L-3 2H3L6-1',
]

function tach(g:Ink) {
  g.save()
  g.translate(296,296)
  const face=g.createRadialGradient(-18,6,0,0,0,291)
  face.addColorStop(0,'#100e13')
  face.addColorStop(.47,'#181217')
  face.addColorStop(.74,'#100d0e')
  face.addColorStop(.91,'#201209')
  face.addColorStop(1,'#070709')
  g.fillStyle=face
  g.fillRect(-291,-291,582,582)
  const arc=(radius:number,start:number,end:number,width:number,color:string)=>{
    g.lineWidth=width
    g.strokeStyle=color
    g.beginPath()
    g.arc(0,0,radius,sweep(start)-tau/4,sweep(end)-tau/4)
    g.stroke()
  }
  arc(274,0,redline,3.7,warm)
  arc(253,redline,9000,46,'#771309')
  arc(277,redline,9000,7,red)
  for (let j=0;j<=90;j++) {
    const a=sweep(100*j), major=j%10===0, half=j%5===0
    const color=j*100>=redline?red:major?'#ffc978':honey
    const w=major?10:half?6:3.2
    const h=major?45:half?35:19
    g.save()
    g.rotate(a)
    g.fillStyle=color
    g.fillRect(-w/2,-271,w,h)
    if (major) g.fillRect(-w*.49,-272,w*.98,9)
    g.restore()
    if (!major) continue
    g.save()
    g.translate(Math.sin(a)*185,-Math.cos(a)*185)
    g.transform(2.16,0,-.15,2.28,0,0)
    g.lineWidth=3.9
    g.lineJoin='round'
    g.lineCap='square'
    g.strokeStyle=color
    g.stroke(new Path2D(numerals[j/10]))
    g.restore()
  }
  label(g,'×1000 r/min',0,-88,23,'#df975b')
  label(g,'M36',0,118,39,'#dc693c',true)
  g.restore()
}

function consoleGraphics(g:Ink) {
  const glass=g.createLinearGradient(0,8,0,332)
  glass.addColorStop(0,'#071114')
  glass.addColorStop(.38,'#0d1d1c')
  glass.addColorStop(1,'#071011')
  g.fillStyle=glass
  g.fillRect(596,4,416,332)
  label(g,'SHIFT',648,43,21,'#90603b')
  g.fillStyle='#0d1d1c'
  g.fillRect(806,950,199,65)
  label(g,'km/h',856,985,28,phosphor)
  label(g,'MPH',951,985,28,phosphor)
  g.fillStyle='#49130c'
  g.fillRect(874,555,120,40)
  label(g,'HOT',934,576,32,'#ff562f')
  label(g,'TURBO',654,266,24,honey,true)
  label(g,'bar',666,300,19,warm)
  for (let i=0;i<5;i++) label(g,['−.5','0','.5','1','1.5'][i],724+i*64,303,21,dim)
  g.fillStyle='#225449'
  g.fillRect(618,229,370,2)
  for(let i=0;i<11;i++){
    const x=52+92*i
    g.fillStyle='#0d1d1c'
    g.fillRect(x-45,600,90,147)
    segment(g,i,x,673,126,phosphor,'#172c28')
  }
  reverseGlyph(g,628,507,77,'#ffcb7b')
  for(let i=1;i<7;i++) segment(g,i,628+i*58,507,77,'#ffcb7b','#2a180d')
  for(const [i,c] of ['#192724',phosphor,'#ffb54e',red,'#ffdec4'].entries()) {
    g.fillStyle=c
    g.fillRect(13+41*i,771,39,39)
  }
  g.fillStyle='#150f0e'
  g.fillRect(600,352,408,96)
  label(g,'AUTO',666,392,33,honey)
  label(g,'A/C',666,425,19,warm)
  segment(g,1,746,399,68,honey,'#321b0d')
  segment(g,9,790,399,68,honey,'#321b0d')
  g.fillStyle=honey
  g.fillRect(816,426,7,7)
  segment(g,5,851,399,68,honey,'#321b0d')
  label(g,'°C',901,389,26,honey)
  for(let i=0;i<4;i++){
    g.fillStyle=i>1?'#452414':'#e68441'
    g.fillRect(928+15*i,428-8*i,11,7+8*i)
  }
  g.lineWidth=6
  g.lineJoin='round'
  g.strokeStyle='#ff5931'
  g.stroke(new Path2D('M241 826L270 776L299 826Z M254 818L270 791L286 818Z'))
  label(g,'OFF   INT   LO   HI',460,800,29,'#b2aaa2')
  g.strokeStyle='#ccd0c4'
  g.stroke(new Path2D('M650 783C690 783 690 818 650 818Z M642 783L618 793M642 795L618 805M642 807L618 817'))
  label(g,'V6   TWIN TURBO',858,789,32,'#bb9882',true)
  label(g,'I B I S     M 3 6',858,819,20,'#956247')
  ibisRadio.paint(g)
  // The cassette's narrow door fits beside the overheat mask. Keep its
  // artwork available to the parked car on the same 1024 px sheet.
  g.save()
  g.translate(601,558)
  g.scale(268/548,38/98)
  g.translate(-16,-854)
  g.fillStyle='#091011'
  g.fillRect(16,854,548,98)
  label(g,'K O G A N E',128,905,29,dim)
  label(g,'AUTO REV',463,905,22,dim)
  g.strokeStyle='#78ab98'
  g.lineWidth=5
  g.stroke(new Path2D('M243 934V874H354V934Z M253 932L267 914H332L344 932'))
  for(const x of [271,326]) {
    g.beginPath()
    g.arc(x,894,9,0,tau)
    g.stroke()
  }
  g.restore()
  for(let i=0;i<6;i++) label(g,['1','2','3','4','5','6'][i],619+71*i,894,34,'#dd985e')
  label(g,'A U T O      |      E C O N      |      M O D E      |      A / C      |      O F F',407,987,24,'#d89964')
}

export function ibisAtlas(extraHeight=0) {
  const canvas=document.createElement('canvas')
  canvas.width=size
  canvas.height=size+extraHeight
  const g=canvas.getContext('2d')!
  g.fillStyle='#070709'
  g.fillRect(0,0,size,size)
  tach(g)
  consoleGraphics(g)
  const map=new CanvasTexture(canvas)
  map.name='Ibis / instrument masks'
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return map
}
