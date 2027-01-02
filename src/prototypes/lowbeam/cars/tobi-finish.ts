import { CanvasTexture, SRGBColorSpace } from 'three'
import type { Batch, Surface } from './loft'
import { tau } from './loft'
import type { Foil } from './finish-detail'
import { clearInsert, rubyBowl } from './lamp-glass'

type Ink=CanvasRenderingContext2D
const cream='#f3eacf',red='#e3422c',gold='#ecaa49',ink='#11161d'
const prints={
  plate:[0,0,640,320],
  name:[6,330,576,150],
  rating:[644,330,372,150],
  port:[653,9,360,131],
  boost:[653,157,360,156],
  binnacle:[5,493,646,211],
  radio:[665,493,349,211],
  tartan:[3,721,1018,298],
}

export function stamp(batch:Batch,key:keyof typeof prints,at:Surface,n=4,m=1) {
  const [x,y,w,h]=prints[key]
  batch.skin(n,m,at,0xffffff,false,undefined,
    (u,v)=>[(x+3+(w-6)*u)/1024,1-(y+3+(h-6)*(1-v))/1024])
}

function letters(g:Ink,s:string,x:number,y:number,h:number,w:number,color:string,italic=false) {
  g.textAlign='center'
  g.textBaseline='middle'
  g.font=(italic?'italic ':'')+'900 '+h+'px Arial,"Yu Gothic",sans-serif'
  g.fillStyle=color
  g.fillText(s,x,y,w)
}

function oval(g:Ink,x:number,y:number,r:number,col:string) {
  g.fillStyle=col
  g.beginPath()
  g.arc(x,y,r,0,tau)
  g.fill()
}

function dial(g:Ink,x:number,y:number,n:number,step:number,label:string,angle:number,r=99) {
  oval(g,x,y,r,'#33373a')
  oval(g,x,y,r-5,ink)
  oval(g,x,y,r-10,cream)
  oval(g,x,y,r-13,'#d8d1b2')
  for(let i=0;i<=n*4;i++){
    const k=i/n/4,a=2.42+4.59*k
    const col=k>.831?red:ink
    g.save();g.translate(x,y);g.rotate(a)
    g.fillStyle=col
    g.fillRect(r-17,0,i%4?-5:-11,i%4?1.5:3)
    g.restore()
    if(i%4===0) letters(g,String(i*step/4),x+Math.cos(a)*(r-41),y+Math.sin(a)*(r-41),16,33,col)
  }
  letters(g,label,x,y+36,12,r*1.27,ink)
  g.save();g.translate(x,y);g.rotate(2.4+4.6*angle)
  g.fillStyle=red;g.fillRect(-23,-2,r-3,5)
  g.restore()
  oval(g,x,y,10,ink)
}

// The registration texture also carries moulded lettering, woven fabric
// and cabin instruments. Only its upper-left corner changes with the plate.
export function tobiAtlas(g:Ink) {
  g.fillStyle=ink;g.fillRect(0,0,1024,1024)
  letters(g,'K O G A N E',291,365,31,344,'#a2aab0')
  letters(g,'T O B I',281,432,111,480,cream,true)
  g.fillStyle=red;g.fillRect(91,459,394,5)
  letters(g,'16',771,395,129,178,cream,true)
  letters(g,'T',906,396,133,103,red,true)
  letters(g,'T W I N   C A M',831,457,23,281,gold)
  g.fillStyle=cream;g.fillRect(653,9,360,131)
  g.fillStyle='#ab2c21';g.fillRect(666,24,106,104)
  g.fillStyle=cream;g.beginPath();g.moveTo(672,43);g.lineTo(713,56);g.lineTo(763,40)
  g.lineTo(728,76);g.lineTo(730,102);g.lineTo(714,92);g.lineTo(696,103);g.lineTo(701,78);g.fill()
  letters(g,'潮 浜',892,64,68,186,'#13242e')
  letters(g,'S H I O H A M A',889,111,21,191,'#13242e')
  g.fillStyle='#571f18';g.fillRect(657,163,352,144)
  letters(g,'TURBO',829,227,81,313,cream,true)
  letters(g,'1 6  V A L V E',832,283,25,293,gold)
  dial(g,193,598,9,1,'x1000',.109)
  dial(g,412,598,10,30,'km/h',0)
  dial(g,572,604,4,.5,'BOOST',.067,73)
  g.fillStyle='#482923';g.fillRect(21,558,58,7);g.fillRect(21,612,58,7)
  g.fillStyle='#d16624';g.fillRect(28,531,42,11);g.fillRect(25,629,54,10)
  letters(g,'02:16',840,555,66,274,'#6fd994')
  for(let i=0;i<17;i++){
    g.fillStyle=i<12?'#6bab77':'#773729'
    g.fillRect(692+i*17,589,11,14)
  }
  for(let i=0;i<6;i++)g.fillRect(688+i*49,652,34,23)
  const colours=['#1e2533','#292f3b','#73342f','#211d22','#b7643d','#373b44','#c4bba6','#4c5058']
  const index=(i:number)=>{
    const k=i%124
    return k<52?0:k<68?1:k<88?2:k<96?3:k<99?4:k<107?5:k<110?6:7
  }
  g.fillStyle='#242835';g.fillRect(0,712,1024,312)
  for(let i=0;i<1024;i++){
    g.fillStyle=colours[index(i)]
    g.fillRect(i,712,1,312)
  }
  g.globalAlpha=.55
  for(let j=0;j<312;j++){
    g.fillStyle=colours[index(j)]
    g.fillRect(0,712+j,1024,1)
  }
  g.globalAlpha=.16
  for(let j=-315;j<1024;j+=4){
    g.beginPath();g.moveTo(j,1024);g.lineTo(j+315,712)
    g.strokeStyle='#0c1118';g.lineWidth=2;g.stroke()
  }
}

function lens(width:number,height:number) {
  const c=document.createElement('canvas')
  c.width=width;c.height=height
  const g=c.getContext('2d')!
  const map=new CanvasTexture(c)
  map.colorSpace=SRGBColorSpace;map.anisotropy=4
  return {g,map}
}

export function stackedLamps() {
  const {g,map}=lens(256,768)
  g.fillStyle='#10090d';g.fillRect(0,0,256,768)
  const chamber=(top:number,base:number,lit=false)=>{
    g.save()
    g.beginPath();g.roundRect(9,top,238,base-top,11)
    const y=(top+base)*.5
    g.clip()
    if(lit)rubyBowl(g,125,y,135,119)
    else {
      const glow=g.createRadialGradient(125,y,4,125,y,148)
      glow.addColorStop(0,'#c47320')
      glow.addColorStop(.45,'#893f14')
      glow.addColorStop(1,'#451908')
      g.fillStyle=glow
      g.fillRect(0,top,256,base-top)
    }
    for(let j=0;j<256;j+=12){
      g.fillStyle='rgba(255,113,93,.168)';g.fillRect(j,top,3,base-top)
      g.fillStyle='rgba(15,2,8,.26)';g.fillRect(j+5,top,3,base-top)
    }
    for(let j=top+3;j<base;j+=13){
      g.fillStyle='rgba(254,100,87,.123)';g.fillRect(0,j,256,2)
      g.fillStyle='rgba(18,5,7,.24)';g.fillRect(0,j+5,256,3)
    }
    if(lit){
      g.fillStyle='#2f050ee0';g.fillRect(0,top,256,14)
      g.beginPath();g.roundRect(19,top+10,218,base-top-20,13)
      g.strokeStyle='#5a0512';g.lineWidth=19;g.stroke()
      g.strokeStyle='#a00d15';g.lineWidth=8;g.stroke()
      g.strokeStyle='#de301a';g.lineWidth=2;g.stroke()
      g.fillStyle='#df2c13';g.fillRect(32,base-31,192,5)
    }
    g.restore()
  }
  chamber(10,148)
  chamber(165,384,true)
  chamber(401,617,true)
  clearInsert(g,9,639,238,119,12)
  return map
}

export function sealedBeam() {
  const {g,map}=lens(512,256)
  // Two halogen bowls behind the common cover. The black land between
  // them coincides with the pressed centre bar at u=.57.
  g.fillStyle='#0d1522';g.fillRect(0,0,512,192)
  const gradient=g.createLinearGradient(0,7,0,185)
  for(const [h,c] of [[0,'#142233'],[.11,'#5c6874'],[.29,'#364255'],[.49,'#b3ad9e'],
    [.52,'#665d4c'],[.7,'#878988'],[.87,'#525965'],[.94,'#91908e'],[1,'#2b3442']] as const)gradient.addColorStop(h,c)
  for(const [left,width] of [[8,276],[300,204]]){
    const x=left+width*.5
    g.save()
    g.beginPath();g.roundRect(left,7,width,178,21);g.clip()
    g.fillStyle=gradient;g.fillRect(left,7,width,178)
    g.save()
    g.translate(x,93);g.scale(width*.54,105)
    const beam=g.createRadialGradient(0,0,.025,0,0,1)
    beam.addColorStop(0,'#fffdf0');beam.addColorStop(.155,'#fff3db')
    beam.addColorStop(.385,'#ffe7c785');beam.addColorStop(.913,'#ffe7bb00')
    g.fillStyle=beam;g.fillRect(-1,-1,2,2)
    g.restore()
    // Deep chrome steps return an inverted image of the shield. The
    // shorter inner bowl remains a little darker outside the filament.
    const stop=g.createLinearGradient(0,15,0,177)
    for(const [k,c] of [[0,'#071123ce'],[.31,'#161c3300'],[.64,'#300f0000'],
      [.72,'#2a1a1357'],[.904,'#fff6b149'],[1,'#0d1421d9']] as const)stop.addColorStop(k,c)
    g.fillStyle=stop;g.fillRect(left,7,width,178)
    if(left>100){g.fillStyle='#17223766';g.fillRect(left,7,width,178)}
    for(let i=left+4;i<left+width;i+=12){
      g.fillStyle='#1a253a88';g.fillRect(i,0,4,192)
      g.fillStyle='#ffe9d462';g.fillRect(i+5,0,2,192)
    }
    for(const i of [17,44,72,108,142,172]){
      g.fillStyle='#0a142577';g.fillRect(left,i,width,4)
      g.fillStyle='#f7eab74a';g.fillRect(left,i+5,width,2)
    }
    g.strokeStyle='#182236';g.lineWidth=12;g.stroke()
    g.restore()
  }
  g.fillStyle='#31230b';g.fillRect(0,192,512,64)
  const fog=g.createRadialGradient(256,224,3,256,224,229)
  fog.addColorStop(0,'#ffe072');fog.addColorStop(.29,'#c9840a');fog.addColorStop(1,'#482702')
  g.fillStyle=fog;g.fillRect(5,199,502,51)
  for(let i=0;i<512;i+=17){
    g.fillStyle='#763814a2';g.fillRect(i,199,5,51)
    g.fillStyle='#ffd45055';g.fillRect(i+6,199,4,51)
  }
  return map
}

export const tobiFoil:Foil=(g,kind)=>{
  g.clearRect(0,0,2048,640)
  for(const side of [0,1]) {
    g.save();g.translate(0,side*320)
    const stroke=(a:number,b:number,y:number,h:number,c:string)=>{
      g.fillStyle=c
      g.beginPath();g.moveTo(a,y);g.lineTo(b,y-12)
      g.lineTo(b-h*.63,y-12+h);g.lineTo(a-h*.63,y+h);g.fill()
    }
    const word=(s:string,x:number,y:number,height:number,w:number,c:string)=>{
      g.save();g.translate(x,y);g.scale(side?-1:1,1)
      letters(g,s,0,0,height,w,c,true)
      g.restore()
    }
    if(kind==='pinstripe'){
      stroke(141,2013,87,14,ink);stroke(149,2003,90,4,gold)
      stroke(656,1519,246,36,ink);stroke(640,1516,282,3,gold)
      word('TWIN CAM   /   TURBO',1091,257,26,444,cream)
    }else{
      stroke(21,2031,124,44,ink);stroke(34,2011,132,23,red)
      stroke(628,1550,246,57,ink);stroke(614,1534,293,6,cream)
      for(let i=0;i<3;i++){
        const x=1284+i*106
        stroke(x,x+86,44,98,[red,gold,cream][i])
      }
      g.fillStyle=cream;g.fillRect(846,30,241,146)
      g.strokeStyle=ink;g.lineWidth=9;g.strokeRect(846,30,241,146)
      word('16',967,122,119,178,ink)
      word('SHIOHAMA',963,52,23,213,red)
      word('KOGANE  TOBI',1046,266,36,379,cream)
      word('TURBO',1709,39,33,168,ink)
    }
    g.restore()
  }
}
