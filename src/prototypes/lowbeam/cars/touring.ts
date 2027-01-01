import { Group } from 'three'
import { face as asterNose, side } from './panels'
import { face as ibisNose, flank } from './ibis-panels'
import { lerp, mid, plus, sides, step } from './loft'
import type { Batch, P, XY } from './loft'
import type { Finishes, Parts } from './finishes'

const black=0x090d13
const carbon=0x202730
const silver=0xb2b7b9
const plaque=0xdab478

// A stamped builder's plate sits on the trailing face. Draw the marque and
// model with tiny bevel-cut strokes so the set needs no extra texture.
type Landing=(x:number,y:number,d:number)=>P
function signature(trim:Batch,surface:Landing,midship:boolean) {
  const badge=(x:number,y:number,d:number)=>surface(.527+x*.105,.347+y*.377,d)
  trim.skin(4,1,(u,v)=>badge(u,v,.002),plaque)
  trim.skin(4,1,(u,v)=>badge(.033+.934*u,.078+.844*v,.003),black)
  for(const s of sides){
    const p=(x:number,y:number)=>badge(.258+s*x,y,.0036)
    trim.quad(p(0,.191),p(.177,.745),p(.108,.692),p(0,.442),plaque)
  }
  const segments=[
    [.0,.865,.96,.136],[.85,.497,.15,.403],[.85,.076,.15,.435],
    [.0,0,.96,.136],[.0,.076,.15,.435],[.0,.49,.15,.41],[.0,.428,.96,.145],
  ]
  for(const [i,mask] of [midship?'1111001':'1101101','1011111'].entries()){
    segments.forEach(([x,y,w,h],n)=>{
      if(mask[n]==='1')trim.skin(1,1,(u,v)=>badge(.525+i*.222+(x+w*u)*.159,.172+(y+h*v)*.664,.0037),plaque)
    })
  }
}

// Aster carries a broad continuous flip. On the Ibis the wake behind each
// buttress lifts its own crest, leaving a low saddle over the engine cover.
function ducktail({paint,trim,stop}:Parts,midship:boolean) {
  const span=midship?.874:.842
  const profile:XY[]=midship?[
    [.809,1.772],[.848,1.825],[.869,1.946],[.895,2.024],[.928,2.087],
    [.943,2.117],[.94,2.125],[.92,2.125],[.85,2.073],[.806,2.039],[.808,1.971],
  ]:[
    [.838,1.811],[.886,1.872],[.901,1.961],[.925,2.05],[.979,2.153],
    [1.015,2.206],[1.018,2.221],[1.003,2.229],[.899,2.189],[.854,2.151],[.836,2.082],
  ]
  const line=(q:number,i:number):P=>{
    const [y,z]=profile[i]
    const t=Math.abs(q)
    const g=step(.206,.705,t)
    const top=step(0,5,i)*step(10,6,i)
    const rise=midship?.113*g*top-.027*t**8:.012*q*q-.067*t**8
    const sweep=midship?-.084*t*t+.052*g*top-.031*t**12:-.091*t*t-.052*t**10
    return [q*span,y+rise,z+sweep]
  }
  const n=midship?38:32
  paint.skin(n,5,(u,v)=>line(2*u-1,Math.round(v*5)))
  trim.skin(n,2,(u,v)=>line(2*u-1,5+Math.round(v*2)),(_,v)=>v===0?0x48505a:carbon)
  paint.skin(n,3,(u,v)=>line(2*u-1,7+Math.round(v*3)),(_,v)=>v<.64?0xffffff:0xa8acb2)
  for(const s of sides) {
    const lip=profile.map((_,i)=>line(s,i))
    // Paired ruled fills close off the two end caps, even at the concave rise.
    for(let i=0;i<5;i++)paint.quad(lip[i],lip[i+1],lip[9-i],lip[10-i],0xe3e6e8)
  }
  const face:Landing=(x,t,d)=>{
    const q=x/span
    return plus(mid(line(q,8),line(q,7),t),[0,0,d])
  }
  signature(trim,face,midship)
  const half=midship?.177:.234
  const lamp=(u:number,v:number,d:number)=>face((2*u-1)*half*(.93+.07*v),.394+.394*v,d)
  trim.skin(12,2,(u,v)=>lamp(u,v,.004),black)
  for(const [x,w] of [[.021,.247],[.277,.446],[.732,.247]])
    stop.skin(5,1,(u,v)=>lamp(x+w*u,.193+.614*v,.006))
}

// Each sill wraps over the stock moulding. The Aster has a high squared
// return at either end. On the Ibis the rear vane feeds the side cooler.
function sill({paint,trim}:Parts,midship:boolean,s:number) {
  const line=(u:number,i:number):P=>{
    const front=(1-u)**6,rear=u**5
    const z=midship?lerp(-.938,.876,u):lerp(-.982,.876,u)
    const h=midship?.236+.029*front+.158*rear:.246+.037*front+.076*rear
    const width=midship?.922+.025*front+.071*rear:.929+.037*front+.047*rear
    const x=midship?flank(1,z,h)[0]:side(1,z,h)[0]
    const top=Math.max(x+.007,midship?.837+.011*front+.099*rear:.853+.029*front+.06*rear)
    const section:XY[]=[
      [x-.018,h],[top,h+.001],[top+.014,h-.013],
      [width-.02,.176+.024*front+rear*(midship?.089:.041)],
      [width-.004,.151+.029*rear],[width,.126],
      [width-.003,.104],[width-.023,.092],[width-.115,.103],
    ]
    return [s*section[i][0],section[i][1],z]
  }
  paint.skin(18,8,(u,v)=>line(u,Math.round(v*8)),(_,v)=>v>.72?0xc9ccd4:0xffffff)
  for(const u of [0,1]){
    for(let i=0;i<4;i++)paint.quad(line(u,i),line(u,i+1),line(u,7-i),line(u,8-i),0xbac0c9)
  }
  const blade=(u:number,i:number):P=>{
    const end=midship?.017*u**4:.011*(2*u-1)**4
    const [d,h]=[[-.011,.103],[.018+end,.098],[.018+end,.078],[-.171,.081]][i]
    const [x,,z]=line(u,5)
    return [x+s*d,h,z]
  }
  trim.skin(16,3,(u,v)=>blade(u,Math.round(3*v)),(_,v)=>v>.55?black:carbon)
  for(const u of [0,1])trim.quad(blade(u,0),blade(u,1),blade(u,2),blade(u,3),carbon)
  // The flush inset stretches into the kick immediately before the tyre.
  const rebate=(u:number,v:number,d:number)=>{
    const t=midship?.438+.523*u+.027*v:.042+.914*u+.013*v
    const j=midship?2:3
    const i=Math.floor(t*18)
    const edge=(r:number)=>mid(line(i/18,r),line((i+1)/18,r),t*18-i)
    const a=mid(edge(j),edge(j+1),.355+.51*v)
    return plus(a,[s*d,0,0])
  }
  trim.skin(18,1,(u,v)=>rebate(u,v,.005),carbon)
  for(const i of [0,1,2]){
    trim.skin(1,1,(u,v)=>rebate(.809+.046*i+.028*u-.016*v,v,.008),i===0?plaque:silver)
  }
}

// Turn from the nose into the spat with a shared longitudinal profile. The
// Ibis has a raised central opening and two separate outboard planes.
function chin({paint,trim}:Parts,midship:boolean,s:number) {
  const front=midship?ibisNose:asterNose
  const flankAt=midship?flank:side
  const edge=midship?-1.982:-2.1
  const end=midship?-1.647:-1.701
  function form(t:number,y:number,d:number):P {
    if(t>=1)return flankAt(s,lerp(edge,end,t-1),y,d)
    const q=Math.sin(Math.PI*.5*t)
    const w=flankAt(1,edge,y)[0]
    return plus(front(-1,s*q*w,y,d*(1-q**6)),[s*d*q**5,0,0])
  }
  const line=(t:number,i:number):P=>{
    const corner=step(.285,.574,t)
    const spat=step(.828,1.977,t)
    const split=midship?step(.102,.371,t):1
    const kick=midship?.091*spat+.047*corner:.062*spat+.044*corner
    const h=(midship?.15+.018*split:.155)+kick
    const reach=midship?.033+.066*split+.025*corner:.077+.033*corner
    const rows:XY[]=[
      [h,-.008],[h-.004,.014],[h-.016,reach*.349],
      [.122+kick*.718,reach*.621],[.104+.021*spat,reach*.94],
      [.095,reach],[.086,reach*.967],
      [.082,reach+.022*split],[.068,reach+.022*split],[.067,-.017]
    ]
    const [y,d]=rows[i]
    const gate=midship?step(1,1.182,t)*step(2,1.818,t):step(.306,.442,t)*step(.867,.732,t)
    const rake=(i===3?-.018:i===4?.016:0)*gate
    return form(t+rake,y,d)
  }
  const first=midship?1:8,last=midship?6:13
  for(const j of [0,1]){
    const n=j?7:18
    const aperture=(i:number,row:number)=>j===Number(midship)&&row===3&&i>=first&&i<last
    paint.skin(n,6,(u,v)=>line(u+j,Math.round(6*v)),(_,v)=>v>.81?0xe2e4e7:0xffffff,
      false,undefined,undefined,aperture)
    trim.skin(n,3,(u,v)=>line(u+j,6+Math.round(3*v)),(_,v)=>v>.49?black:carbon)
  }
  for(let i=0;i<4;i++)paint.quad(line(2,i),line(2,i+1),line(2,8-i),line(2,9-i),0xaeb5ba)
  // The outer rim shares the exact vertices of the opening. A tapering
  // throat descends to a recessed vane, clear of the original bumper.
  const slot=(u:number,v:number,d:number)=>{
    const t=Number(midship)+lerp(first,last,u)/(midship?7:18)
    const p=mid(line(t,4),line(t,3),v)
    return plus(p,[-s*d*step(.536,.811,t),d*(.5-v)*.236,d*step(.896,.62,t)])
  }
  for(const j of [0,1]){
    trim.skin(5,1,(u,v)=>slot(u,j,.028*v),j?black:0x353c42)
    trim.skin(1,1,(u,v)=>slot(j,v,.028*u),0x17202a)
  }
  trim.skin(5,1,(u,v)=>slot(u,v,.028),black)
  trim.skin(5,1,(u,v)=>slot(u,.412+.097*v,.016),0x596068)
  trim.skin(5,1,(u,v)=>slot(u,.509,.016+.012*v),0x212932)
  if(midship){
    for(const layer of [0,1]){
      const fin=(u:number,i:number):P=>{
        const t=.725+.586*u+.107*layer
        const y=.224+.076*layer+.073*u**2
        const reach=.031+.073*step(-.12,.86,u)
        const [x,h]=[[-.008,0],[reach,-.026],[reach+.003,-.031],[reach,-.036],[-.008,-.013]][i]
        return form(t+.034*x/reach,y+h,x)
      }
      trim.skin(9,4,(u,v)=>fin(u,Math.round(v*4)),(_,v)=>v===.5?0x535b62:carbon)
      for(const u of [0,1])trim.quad(fin(u,0),fin(u,1),fin(u,3),fin(u,4),carbon)
    }
  }else{
    // Forward staying rods terminate in a pair of dark clevises.
    const a=form(.454,.348,.003),b=line(.403,7)
    trim.pod(a,[.014,.014,.008],carbon,.81,7)
    trim.rod(a,b,.005,silver,6)
    trim.rod(a,mid(a,b,.15),.008,carbon,6)
    trim.rod(mid(a,b,.845),b,.009,carbon,6)
  }
}

export function touring(finishes:Finishes,midship:boolean) {
  const root=new Group()
  root.name=midship?'Ibis / Touring 36':'Aster / Touring 26'
  const parts=finishes.batch()
  ducktail(parts,midship)
  for(const s of sides){
    sill(parts,midship,s)
    chin(parts,midship,s)
  }
  for(const b of [parts.paint,parts.trim,parts.stop])b.flush(root)
  return root
}
