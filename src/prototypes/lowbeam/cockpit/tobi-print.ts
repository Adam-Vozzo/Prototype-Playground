import { CanvasTexture, SRGBColorSpace } from 'three'
import { models } from '../chassis'
import { tau, type Pair } from './geometry'
import { segment } from './segments'

const size=1024
const black='#12141a', red='#b42217', cream='#ffe4a9', amber='#ffb351', green='#8ee8ad'
type Ink=CanvasRenderingContext2D
export const limit=models[2].redline
export const sweep=(fraction:number)=>(Math.min(1,Math.max(0,fraction))-.5)*tau*264/360

function region(x:number,y:number,w:number,h:number) {
  return (u:number,v:number):Pair=>[(x+u*w)/size,1-(y+(1-v)*h)/size]
}
export const art={
  tach:region(8,8,464,464), speed:region(8,548,464,464), pod:region(480,8,256,256),
  digit:Array.from({length:12},(_,i)=>region(745+45*(i%6),9+Math.floor(i/6)*73,42,68)),
  signal:Array.from({length:7},(_,i)=>region(745+135*(i%2),160+27*Math.floor(i/2),124,23)),
  period:region(926,242,18,18),
  radio:region(482,277,530,91), panel:region(10,484,341,48), port:region(742,381,270,104),
  stalk:region(479,380,202,47), beam:region(479,438,85,46), hazard:region(690,380,43,44),
  cassette:region(579,436,149,48), scale:region(364,499,350,32),
  preset:(n:number)=>region(750+n*43,495,37,32),
}

function label(g:Ink,s:string,x:number,y:number,h:number,col:string,width:number,italic=false) {
  g.font=(italic?'italic ':'')+'900 '+h+'px Arial,"Yu Gothic",sans-serif'
  g.textAlign='center'
  g.textBaseline='middle'
  g.fillStyle=col
  g.fillText(s,x,y,width)
}

function arc(g:Ink,r:number,from:number,to:number,weight:number,col:string) {
  g.strokeStyle=col
  g.lineWidth=weight
  g.beginPath()
  g.arc(0,0,r,sweep(from)-tau/4,sweep(to)-tau/4)
  g.stroke()
}

function face(g:Ink,x:number,y:number,maximum:number) {
  const tach=maximum===9000
  const divisions=tach?9:10
  const steps=tach?5:maximum===300?6:4
  g.save()
  g.translate(x,y)
  // Transmitted light is strongest just inside the printed scale. The last
  // few millimetres of the paper fall into the shadow of the crimped ring.
  const ivory=g.createRadialGradient(-7,12,2,0,0,233)
  ivory.addColorStop(0,'#e0bf83')
  ivory.addColorStop(.47,'#f0d59d')
  ivory.addColorStop(.8,'#ffe8af')
  ivory.addColorStop(.923,'#f6d294')
  ivory.addColorStop(.97,'#ba905a')
  ivory.addColorStop(1,'#735132')
  g.fillStyle=ivory
  g.fillRect(-235,-235,470,470)
  arc(g,216,0,1,3,black)
  if(tach){
    arc(g,198,limit/9000,1,38,red)
    arc(g,219,limit/9000,1,6,red)
    for(let i=0;i<8;i++)arc(g,195,(limit+i*175)/9000,(limit+68+i*175)/9000,31,'#8f2519')
  }
  for(let j=0;j<=divisions*steps;j++) {
    const t=j/(divisions*steps),a=sweep(t),major=j%steps===0
    const half=(j*2)%steps===0, zone=tach&&t*maximum>=limit
    const w=major?11:half?6.4:5.4, h=major?40:half?29:21
    g.save()
    g.rotate(a)
    g.fillStyle=zone?cream:black
    g.fillRect(-w/2,-217,w,h)
    g.restore()
    if(major) {
      const r=tach?144:148
      const n=(j/steps)*(tach?1:maximum/divisions)
      label(g,String(n),Math.sin(a)*r,-Math.cos(a)*r+2,tach?54:44,zone?red:black,tach?37:56)
    }
  }
  if(tach) {
    label(g,'16T',0,-86,38,red,92,true)
    label(g,'×1000 r/min',0,-51,23,black,149)
    label(g,'T W I N   C A M',0,55,17,'#452d21',137)
    label(g,'TURBO',0,111,32,red,118,true)
    g.fillStyle=red
    g.fillRect(-61,132,122,5)
  } else {
    label(g,'K O G A N E',0,-87,19,'#643e22',125)
    label(g,maximum===300?'km/h':'MPH',0,-51,35,black,123)
    g.fillStyle='#212726'
    g.fillRect(-92,131,184,49)
    label(g,maximum===300?'O D O    k m':'O D O    m i',0,103,18,black,126)
  }
  for(const k of [-1,1]){
    g.fillStyle='#97734d'
    g.beginPath()
    g.arc(k*66,-7,7.4,0,tau)
    g.fill()
    g.fillStyle='#502e18'
    g.fillRect(k*66-4.6,-8.8,9.2,3.6)
  }
  g.restore()
}

function boost(g:Ink) {
  g.save()
  g.translate(608,136)
  g.fillStyle='#171211'
  g.fillRect(-131,-131,262,262)
  arc(g,116,0,.75,3,'#ac6531')
  arc(g,108,.75,1,17,'#a32916')
  for(let i=0;i<=20;i++) {
    const a=sweep(i/20), heavy=i%5===0
    g.save()
    g.rotate(a)
    g.fillStyle=heavy?'#ffe7a6':amber
    g.fillRect(heavy?-3:-1.7,-115,heavy?6:3.4,heavy?22:13)
    g.restore()
    if(heavy)label(g,['−.5','0','.5','1','1.5'][i/5],78*Math.sin(a),-78*Math.cos(a)+2,24,amber,39)
  }
  label(g,'BOOST',0,36,22,amber,68,true)
  label(g,'bar',0,76,19,'#c87d3d',49)
  g.restore()
}

function lettering(g:Ink) {
  // The same mask is tinted by the glass above it for the green display,
  // the small odometer and the amber gear. Ten is blank and eleven neutral.
  g.fillStyle='#101519'
  g.fillRect(741,6,279,148)
  for(let i=0;i<=10;i++)segment(g,i,766+45*(i%6),43+73*Math.floor(i/6),60,'#ffffff','#1c292b')
  label(g,'N',991,115,62,'#ffffff',36)
  // Six steps of the change-up strip share the window above the gear.
  // Overheat takes priority and uses the whole window, even at idle.
  for(let i=0;i<6;i++) {
    const x=745+135*(i%2),y=160+27*Math.floor(i/2)
    for(let j=0;j<5;j++) {
      g.fillStyle=j>=i?'#202327':j<3?'#ffb038':'#ff3517'
      g.fillRect(x+2+25*j,y+4,20,15)
    }
  }
  g.fillStyle='#7a1009'
  g.fillRect(742,239,130,27)
  label(g,'HOT',807,254,26,'#ffcf86',64)
  g.fillStyle='#ff4921'
  for(const x of [748,853])g.fillRect(x,244,13,17)
  g.fillStyle=green
  g.fillRect(919,239,32,27)
  // Nao's relay frequency, tucked to the right of the lever in fifth.
  g.fillStyle='#091513'
  g.fillRect(479,273,537,98)
  label(g,'FM',800,313,31,green,57)
  label(g,'ST',800,342,19,'#6fb487',46)
  for(const [i,n] of [8,8,7].entries())segment(g,n,866+46*i+(i===2?13:0),322,72,green,'#112f21')
  g.fillStyle=green
  g.fillRect(931,350,8,8)
  label(g,'P 1',708,325,28,'#6fb487',54)
  for(let i=0;i<13;i++) {
    g.fillStyle=i>9?'#284439':i>7?'#efb65e':'#7ad99b'
    g.fillRect(502+i*13,343,10,11)
  }
  label(g,'T U N E D',586,313,24,'#70ba92',145)
  g.fillStyle='#191d22'
  g.fillRect(475,376,258,115)
  label(g,'OFF   INT   LO   HI',580,405,24,'#d9d7ca',177)
  g.lineWidth=4.7
  g.strokeStyle='#dee1ce'
  g.stroke(new Path2D('M521 446C555 446 555 475 521 475Z M514 446L495 453 M514 456L495 463 M514 466L495 473'))
  g.fillStyle='#761e16'
  g.fillRect(688,376,47,52)
  g.lineJoin='round'
  g.strokeStyle='#ff8c50'
  g.stroke(new Path2D('M694 417L711 386L729 417Z M706 408L711 399L716 408Z'))
  g.strokeStyle='#c7c3b0'
  g.lineWidth=3.5
  g.stroke(new Path2D('M619 444H685V478H619Z M627 477L634 468H670L678 477'))
  for(const x of [635,669]){
    g.beginPath()
    g.arc(x,456,4.5,0,tau)
    g.stroke()
  }
  label(g,'COOL   |   1   2   3   |   WARM',539,516,20,'#c5c2ab',336)
  for(let i=0;i<6;i++)label(g,String(i+1),768.5+43*i,512,28,'#d5d7bf',29)
  label(g,'T O B I',113,510,45,'#e5dfc8',176,true)
  label(g,'16',252,510,47,'#e5dfc8',66,true)
  label(g,'T',299,510,48,'#f34727',45,true)
  // Local club pennant. The forked white kite echoes the door badge.
  g.fillStyle='#eadcb6'
  g.fillRect(738,378,278,109)
  g.fillStyle='#ad3021'
  g.fillRect(752,390,85,85)
  g.fillStyle='#fff2d0'
  g.fill(new Path2D('M757 406L793 418L831 405L805 434L808 457L794 449L780 458L783 435Z'))
  label(g,'潮 浜',921,423,53,'#13242e',142)
  label(g,'S H I O H A M A',921,462,17,'#13242e',147)
}

export function tobiAtlas(extraHeight=0) {
  const canvas=document.createElement('canvas')
  canvas.width=size
  canvas.height=size+extraHeight
  const g=canvas.getContext('2d')!
  g.fillStyle='#0c0f13'
  g.fillRect(0,0,size,size)
  face(g,240,240,9000)
  face(g,240,780,300)
  face(g,752,780,200)
  boost(g)
  lettering(g)
  const map=new CanvasTexture(canvas)
  map.name='Tobi / ivory clocks and radio'
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return map
}
