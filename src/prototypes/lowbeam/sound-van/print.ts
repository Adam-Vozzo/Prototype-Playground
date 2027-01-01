import { CanvasTexture, SRGBColorSpace } from 'three'
import type { XY } from '../cars/loft'

type Pen = CanvasRenderingContext2D
const ivory='#ffecc6', amber='#ff873c', red='#f43f26', sea='#71eada', ink='#0c1722'
const tiles={
  station:[8,8,750,368], marquee:[780,8,1000,136], emblem:[1800,8,170,142],
  plate:[8,396,492,246], dial:[519,396,236,240], rack:[776,162,574,476],
  cap:[1368,166,188,188], beam:[1572,174,454,199], tail:[1368,384,154,252],
  indicator:[1536,394,132,235], fog:[1682,394,344,142], mesh:[1706,550,320,320],
  tyre:[8,663,1510,116], tape:[8,798,390,198], pass:[419,798,276,163],
  badge:[710,798,490,111], inlet:[1224,800,452,200], white:[1850,960,32,32],
  tally:[708,928,249,77], dub:[1703,885,313,63],
} as const
export type Tile=keyof typeof tiles
export function sample(tile:Tile) {
  const [x,y,w,h]=tiles[tile]
  return (u:number,v:number):XY=>[(x+1+(w-2)*u)/2048,1-(y+1+(h-2)*(1-v))/1024]
}

function canvas(w:number,h:number) {
  const sheet=document.createElement('canvas')
  sheet.width=w
  sheet.height=h
  const map=new CanvasTexture(sheet)
  map.anisotropy=4
  map.colorSpace=SRGBColorSpace
  return {g:sheet.getContext('2d')!,map}
}

function word(g:Pen,t:string,x:number,y:number,size:number,color:string,w?:number) {
  g.fillStyle=color
  g.font='bold '+size+'px "Consolas","Courier New",monospace'
  g.fillText(t,x,y,w)
}

// The sun breaks into two strips of reflected light. Repeat the same cut on
// the dust caps, grille badge, marquee, side glass and cassette sleeves.
function sundown(g:Pen,x:number,y:number,w:number) {
  g.save()
  g.translate(x,y)
  g.scale(w/100,w/100)
  g.beginPath()
  g.arc(50,50,49,Math.PI,2*Math.PI)
  g.fillStyle=amber
  g.fill()
  g.fillStyle=red
  g.fill(new Path2D('M0 60C32 40 66 76 100 54L97 67C66 89 36 53 2 72ZM10 81C32 65 59 98 90 77L82 90C51 107 37 78 17 91Z'))
  g.restore()
}

// Cut lettering. The same proportions and slant survive both window sizes.
function frequency(g:Pen,x:number,y:number,w:number,h:number) {
  g.save()
  g.translate(x+w*.046,y)
  g.scale(w/265,h/98)
  g.transform(1,0,-.13,1,0,0)
  g.fillStyle=ivory
  const eight=new Path2D('M19 0H54Q71 0 71 18V31Q71 43 60 47Q73 51 73 64V78Q73 98 52 98H19Q0 98 0 79V63Q0 51 12 47Q2 43 2 32V18Q2 0 19 0ZM31 17Q26 17 26 24V31Q26 38 32 38H41Q47 38 47 31V24Q47 17 42 17ZM32 56Q25 56 25 63V73Q25 80 32 80H41Q48 80 48 73V63Q48 56 41 56Z')
  g.fill(eight,'evenodd')
  g.translate(80,0)
  g.fill(eight,'evenodd')
  g.fillRect(81,76,21,22)
  g.fill(new Path2D('M99 0H172V19L139 98H109L145 22H99Z'))
  g.restore()
}

const glyphs={
  H:'M0 0H13V19H27V0H40V52H27V31H13V52H0Z',
  I:'M4 0H20V52H4Z',
  G:'M8 0H40V11H15L13 13V39L15 41H27V32H21V22H40V52H8L0 44V8Z',
  W:'M0 0H13L17 33L23 9H33L39 33L43 0H56L47 52H34L28 30L22 52H9Z',
  A:'M14 0H32L46 52H32L30 43H16L14 52H0ZM23 13L18 33H28Z',
  T:'M0 0H40V12H27V52H13V12H0Z',
  E:'M0 0H37V11H13V20H33V30H13V41H37V52H0Z',
  R:'M0 0H33L41 8V25L34 32L44 52H29L20 34H13V52H0ZM13 11V23H26L28 21V13L26 11Z',
}
function title(g:Pen,x:number,y:number,w:number,h:number) {
  g.save()
  g.translate(x+.016*w,y)
  g.scale(w/467,h/52)
  g.transform(1,0,-.16,1,0,0)
  g.fillStyle=ivory
  for(const letter of 'HIGH WATER') {
    if(letter===' ') {g.translate(22,0);continue}
    const key=letter as keyof typeof glyphs
    g.fill(new Path2D(glyphs[key]),'evenodd')
    g.translate(({W:56,A:46,I:24,E:37,R:44} as Record<string,number>)[letter]??40,0)
    g.translate(9,0)
  }
  g.restore()
}

function label(g:Pen) {
  g.fillStyle='#e3dfc8'
  g.fillRect(0,0,492,246)
  g.strokeStyle='#a19f8d'
  g.lineWidth=4
  g.beginPath()
  g.roundRect(6,6,480,234,10)
  g.stroke()
  g.textAlign='center'
  g.font='bold 48px "Yu Gothic", "MS Gothic", sans-serif'
  g.fillStyle='#153128'
  g.fillText('潮浜  130',246,61)
  g.font='bold 54px "Yu Gothic", "MS Gothic", sans-serif'
  g.fillText('な',55,183)
  g.font='bold 151px Bahnschrift,Arial,sans-serif'
  g.scale(.82,1)
  for(const [i,t] of [...'88-07'].entries()) {
    const x=(122+i*78+(i===2?3:i>2?10:0))/.82
    g.fillStyle='#fffcea'
    g.fillText(t,x,213)
    g.fillStyle='#153128'
    g.fillText(t,x,209)
  }
}

function lens(g:Pen,w:number,h:number,tile:Tile) {
  const stop=tile==='tail',signal=tile==='indicator',yellow=tile==='fog'
  const a=stop?'#ff5135':signal?'#ffbc48':yellow?'#ffe192':'#fff7e5'
  const b=stop?'#b40719':signal?'#cb4713':yellow?'#b97519':'#97a4b6'
  const c=stop?'#380817':signal?'#672212':yellow?'#603323':'#2f3540'
  const d=g.createRadialGradient(w*.5,h*.47,2,w*.5,h*.47,w*.57)
  d.addColorStop(0,a);d.addColorStop(.25,a);d.addColorStop(.68,b);d.addColorStop(1,c)
  g.fillStyle=d
  g.fillRect(0,0,w,h)
  for(let r=6;r<Math.max(w,h);r+=12){
    g.beginPath()
    g.ellipse(.5*w,.48*h,r,.74*r,0,0,Math.PI*2)
    g.strokeStyle='#ffffff28';g.lineWidth=3;g.stroke()
  }
  for(let i=0;i<w;i+=signal?8:13){
    g.fillStyle='#fff9e337';g.fillRect(i,0,3,h)
    g.fillStyle='#0d010e50';g.fillRect(i+4,0,3,h)
  }
  for(let j=0;j<h;j+=stop?14:22){
    g.fillStyle='#fffcd038';g.fillRect(0,j,w,3)
    g.fillStyle='#2113213d';g.fillRect(0,j+5,w,4)
  }
  g.strokeStyle=c;g.lineWidth=11;g.strokeRect(2,2,w-4,h-4)
  g.strokeStyle=a;g.lineWidth=4;g.strokeRect(9,9,w-18,h-18)
}

function controls(g:Pen) {
  const grad=g.createLinearGradient(0,0,0,476)
  for(const [p,color] of [[0,'#38404b'],[.31,'#1b2330'],[.32,'#455158'],[.55,'#27323c'],[.56,'#19212b'],[.92,'#2c3740'],[1,'#111822']] as const)grad.addColorStop(p,color)
  g.fillStyle=grad
  g.fillRect(0,0,574,476)
  for(const y of [147,261,382]) {
    g.fillStyle='#050810';g.fillRect(0,y,574,9)
    g.fillStyle='#899194';g.fillRect(0,y+10,574,2)
  }
  g.fillStyle='#060f18';g.fillRect(32,29,512,95)
  word(g,'STEREO     •     PROGRAM LEVEL',40,25,13,ivory)
  word(g,'dB',474,25,13,amber)
  for (let i=0;i<25;i++) {
    g.fillStyle=i<18?sea:i<22?amber:red
    g.fillRect(67+18.37*i,105,2,i%4?6:10)
  }
  word(g,'L',42,64,17,ivory)
  word(g,'R',42,92,17,ivory)
  g.textAlign='center'
  for(const [i,label] of ['-30','-18','-12','-6','0','+3','+6'].entries()){
    word(g,label,68+73.48*i,138,15,i<5?ivory:amber)
  }
  g.textAlign='left'
  word(g,'A   /   AIR',26,174,12,ivory)
  word(g,'CUE   PROGRAM     LINE   MON',258,179,15,ivory,280)
  word(g,'B   /   TAPE',26,286,12,ivory)
  for (let i=0;i<6;i++) {
    const x=262+51*i
    word(g,['MIC','A','B','FX','AUX','OUT'][i],x-11,292,13,ivory)
    for(let j=0;j<9;j++){
      g.fillStyle=j===4?'#eeaa60':'#a8adaa';g.fillRect(x-13,304+j*7,6,2)
    }
    g.fillStyle='#0b1119';g.fillRect(x-2,304,5,61)
  }
  word(g,'NW-4    •    FM EXCITER',27,413,15,ivory)
  word(g,'88.7  MHz',52,458,33,sea,181)
  word(g,'SEND',327,411,15,amber)
  word(g,'RETURN',465,411,15,ivory)
}

function draw(g:Pen,tile:Tile,w:number,h:number) {
  if(tile==='station'){
    frequency(g,36,46,491,196)
    title(g,27,264,701,77)
    sundown(g,543,60,173)
  }else if(tile==='marquee'){
    g.fillStyle=ink;g.fillRect(0,0,w,h)
    sundown(g,25,17,104)
    frequency(g,163,25,214,84)
    title(g,459,24,532,87)
    g.fillStyle=red;g.transform(1,0,-.31,1,0,0);g.fillRect(432,18,12,101)
  }else if(tile==='emblem'||tile==='cap'){
    sundown(g,.05*w,.05*h,.9*w)
  }else if(tile==='rack')controls(g)
  else if(tile==='plate')label(g)
  else if(tile==='beam'||tile==='tail'||tile==='indicator'||tile==='fog')lens(g,w,h,tile)
  else if(tile==='dial'){
    g.translate(w/2,h/2)
    for(let i=0;i<=20;i++){
      g.save();g.rotate((i-10)*.242);g.fillStyle=i<18?ivory:red
      g.fillRect(-2,-112,4,i%5?12:21);g.restore()
    }
  }else if(tile==='mesh'||tile==='inlet'){
    const pitch=tile==='mesh'?11:17
    for(let j=0;j<h+pitch;j+=pitch*.866)for(let i=0;i<w+pitch;i+=pitch){
      const x=i+(Math.round(j/(pitch*.866))%2)*pitch*.5
      g.strokeStyle='#61606a';g.lineWidth=pitch*.22;g.beginPath()
      g.arc(x,j,pitch*.45,0,Math.PI*2);g.stroke()
    }
  }else if(tile==='tyre'){
    g.fillStyle='#272a31';g.fillRect(0,0,w,h)
    g.fillStyle='#414247';g.fillRect(0,12,w,3);g.fillRect(0,94,w,3)
    for(const x of [18,772]) {
      word(g,'W H A R F    •    205 / 55   R16',x,63,35,'#505157')
      word(g,'RADIAL    TUBELESS       LOAD  94V      M + S',x,86,16,'#47474d')
      for(let i=0;i<11;i++) {
        g.fillStyle='#35363b';g.fillRect(x+606+i*11,30,5,48)
      }
    }
  }else if(tile==='pass'){
    g.fillStyle=ivory;g.fillRect(0,0,w,h)
    g.fillStyle='#7f262b';g.fillRect(6,6,w-12,61)
    word(g,'NIGHT TRANSFER',17,48,35,ivory,240)
    word(g,'SHIOHAMA    T2',17,99,26,ink,240)
    word(g,'# 071  /  04:20',17,141,29,ink,240)
  }else if(tile==='tally'){
    g.fillStyle='#290e14';g.fillRect(0,0,w,h)
    g.fillStyle='#ff502a';g.font='900 54px Arial,sans-serif'
    g.textAlign='center';g.fillText('ON AIR',w/2,59,221)
    g.lineWidth=3;g.strokeStyle='#a53422';g.strokeRect(3,3,w-6,h-6)
  }else if(tile==='dub'){
    g.fillStyle='#5bbeb0';g.fillRect(0,0,w,h)
    word(g,'NAO / OPEN CHANNEL',14,46,29,'#0e2028',285)
  }else if(tile==='tape'){
    g.fillStyle='#d3c7ab';g.fillRect(0,0,w,h)
    g.fillStyle='#b83725';g.fillRect(0,119,w,48)
    word(g,'NAO  /  LAST FERRY',16,38,32,ink,358)
    g.fillStyle='#181c24';g.beginPath();g.roundRect(42,59,309,86,38);g.fill()
    word(g,'A',13,156,23,ivory);word(g,'C-60',327,190,23,ink)
  }else if(tile==='badge'){
    g.fillStyle='#202733';g.fillRect(0,0,w,h)
    sundown(g,14,10,88)
    word(g,'HIGH WATER',130,64,55,ivory,342)
    word(g,'SHIOHAMA    •    TAPE SERVICE',135,94,20,amber,334)
  }else{
    g.fillStyle='white';g.fillRect(0,0,w,h)
  }
}

export function printing() {
  const {g,map}=canvas(2048,1024)
  for(const tile of Object.keys(tiles) as Tile[]) {
    const [x,y,w,h]=tiles[tile]
    g.save()
    g.translate(x,y)
    g.beginPath();g.rect(0,0,w,h);g.clip()
    draw(g,tile,w,h)
    g.restore()
  }
  return map
}

// Continuous across the doors. The missing bars are cuts through all three
// inks. Dirt and chips affect the transfer without changing its silhouette.
export function wake() {
  const {g,map}=canvas(1536,384)
  const curve=new Path2D('M-60 125 C210 101 318 122 522 202 S836 178 959 120 S1141 67 1298 93 L1600 148')
  for(const [offset,width,color] of [[33,65,'#d93128'],[-22,31,'#fa6429'],[-50,10,'#ffb14e']] as const){
    g.save()
    g.translate(0,offset)
    g.strokeStyle=color
    g.lineWidth=width
    g.stroke(curve)
    g.restore()
  }
  g.globalCompositeOperation='destination-out'
  // A few shallow rubs below the sliding-door handle and behind the arch.
  for(const [x,y,w] of [[464,197,33],[451,201,19],[429,199,7],[1394,108,46],[1411,115,17],[1418,112,21]]){
    g.globalAlpha=.41;g.fillRect(x,y,w,1.5)
  }
  g.globalAlpha=1
  g.transform(1,0,-.33,1,0,0)
  g.fillStyle='#000'
  for(const [i,width] of [26,20,13,8].entries())g.fillRect(853+i*51,-10,width,408)
  let seed=887
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  g.resetTransform()
  for(let i=0;i<650;i++) {
    g.globalAlpha=.12+.59*rand()
    g.fillRect(rand()*1536,rand()*384,.5+rand()**4*6,rand()*2)
  }
  return map
}
