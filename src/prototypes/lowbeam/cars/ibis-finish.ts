import { CanvasTexture, SRGBColorSpace } from 'three'
import type { Livery } from './finish-detail'
import { clearInsert } from './lamp-glass'

// Reserve the bottom 32 rows of the same sheet for the two louvres.
export const ringV=(v:number)=>(32+240*v)/272
export const louvreUV=(u:number,v:number):[number,number]=>[(304+160*u)/768,(4+24*v)/272]

// Two deeply recessed, continuous incandescent loops. The independent stop
// chambers are real mesh inserts in the dark centres.
export function rings() {
  const sheet=document.createElement('canvas')
  sheet.width=768
  sheet.height=272
  const g=sheet.getContext('2d')!
  const ellipse=(x:number,y:number)=>{
    g.beginPath()
    g.ellipse(384,136,x,y,0,0,2*Math.PI)
  }
  g.fillStyle='#160a12'
  g.fillRect(0,0,768,272)
  g.save()
  g.scale(1,240/272)
  const grad=g.createLinearGradient(0,13,0,252)
  grad.addColorStop(0,'#701326')
  grad.addColorStop(.22,'#300613')
  grad.addColorStop(.52,'#410717')
  grad.addColorStop(.91,'#590919')
  grad.addColorStop(1,'#240510')
  ellipse(377,130)
  g.fillStyle=grad
  g.fill()
  for(const [x,y,c,w] of [[368,124,'#ac1830',3],[363,118,'#210513',8],
    [305,73,'#e62822',4],[292,68,'#290414',5],[280,61,'#be2625',2]] as const){
    ellipse(x,y)
    g.lineWidth=w
    g.strokeStyle=c
    g.stroke()
  }
  ellipse(339,97)
  // A pair of bulbs feeds each continuous oval. Their two hot regions
  // sit behind the ribs, leaving darker returns at the tight bends.
  const spread=g.createLinearGradient(46,0,722,0)
  const vein=g.createLinearGradient(46,0,722,0)
  for(const [k,c,h] of [[0,'#780615','#ae201a'],[.09,'#de0b11','#fb371d'],
    [.21,'#ff3016','#ffab61'],[.34,'#d51112','#fb4227'],[.5,'#a80713','#d41419'],
    [.72,'#fd1810','#ff652f'],[.785,'#ff3517','#ffa975'],[.924,'#d80d18','#f43b1f'],
    [1,'#8b0914','#c32219']] as const){
    spread.addColorStop(k,c)
    vein.addColorStop(k,h)
  }
  for(const [w,c] of [[57,'#570413d6'],[42,'#990411'],[29,spread],[8,vein]] as const) {
    g.lineWidth=w
    g.strokeStyle=c
    g.stroke()
  }
  for(let i=0;i<144;i++) {
    const t=i*2*Math.PI/144
    g.beginPath()
    g.moveTo(384+308*Math.cos(t),136+72*Math.sin(t))
    g.lineTo(384+366*Math.cos(t),136+124*Math.sin(t))
    g.strokeStyle=i%9===0?'#330514a8':i%2?'#ff906f75':'#48031881'
    g.lineWidth=i%9===0?4:2
    g.stroke()
  }
  const hood=g.createLinearGradient(0,13,0,236)
  hood.addColorStop(0,'#1c0613cf')
  hood.addColorStop(.285,'#28051700')
  hood.addColorStop(.9,'#5b160500')
  hood.addColorStop(1,'#ed341729')
  ellipse(371,127)
  g.fillStyle=hood
  g.fill()
  g.fillStyle='#590718'
  ellipse(266,56)
  g.fill()
  g.strokeStyle='#b41621'
  g.lineWidth=5
  g.stroke()
  g.restore()
  clearInsert(g,304,244,160,24,8)
  const map=new CanvasTexture(sheet)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return map
}

const ivory='#fff0d2',ink='#111b26',vermilion='#e94432',brass='#e1bc79'

// A long, split feather follows the side channel. Keep the openings dark
// and place the works number forward of the door intake on both sides.
export function ibisFoil(g:CanvasRenderingContext2D,kind:Livery){
  g.clearRect(0,0,2048,640)
  function patch(color:string,points:number[]){
    g.beginPath()
    g.fillStyle=color
    for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
    g.closePath()
    g.fill()
  }
  for(let i=0;i<2;i++){
    g.save()
    g.translate(0,320*i)
    g.beginPath()
    g.rect(0,0,2048,320)
    g.clip()
    const type=(word:string,x:number,y:number,em:number,width:number,color:string)=>{
      g.save()
      g.translate(x,y)
      g.transform(i===0?1:-1,0,-.17,1,0,0)
      g.fillStyle=color
      g.font='900 '+em+'px Arial,sans-serif'
      g.textAlign='center'
      g.textBaseline='middle'
      g.fillText(word,0,0,width)
      g.restore()
    }
    if(kind==='pinstripe'){
      patch(ink,[55,151,690,123,1242,24,1526,0,1338,26,721,151,67,162])
      patch(brass,[81,152,692,128,1297,18,1441,5,897,103,718,144,72,158])
      patch(ivory,[611,149,1001,92,741,148,636,153])
      patch(ink,[565,289,1233,277,1210,309,572,316])
      patch(brass,[583,294,1227,281,1211,287,579,299])
      patch(brass,[1699,33,1918,85,1874,86,1728,50])
      type('I B I S   /   M 3 6',1845,137,24,174,brass)
      type('T W I N    T U R B O',884,176,15,150,brass)
    }else{
      patch(ink,[87,152,621,164,1113,54,1379,2,1675,0,1230,132,925,237,613,284,71,210])
      patch(ivory,[94,154,647,153,1352,1,1433,1,849,159,671,191,126,179])
      patch(vermilion,[108,181,705,201,1377,74,918,211,691,258,96,209])
      patch(ivory,[567,292,963,241,1246,118,1096,254,956,294,581,307])
      patch(ink,[669,115,919,115,886,284,632,284])
      patch(ivory,[677,120,910,120,879,277,643,277])
      patch(vermilion,[677,120,910,120,904,148,671,148])
      type('M I D S H I P',785,135,19,193,ivory)
      type('36',776,218,148,193,ink)
      patch(vermilion,[1690,3,1863,3,1931,56,1843,56])
      patch(ink,[1755,59,1953,59,1981,104,1820,104])
      type('I B I S',1878,82,34,133,ivory)
      for(let k=0;k<3;k++){
        const x=1455+81*k
        patch(ink,[x,0,x+41,0,x-117,48,x-182,53])
      }
    }
    g.restore()
  }
}
