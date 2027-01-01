import { abs, gloss, rubber, satin, shadow } from './finishes'
import { lerp, mix, rectangle, type Finish, type Parts, type Point } from './geometry'

const blade:Finish=[0x444850,.42,.68,.27]

// Turn the skin over the front edge of the pad. The lip catches window
// light, then pinches into a dark groove. Sew only the upholstered rolls.
export function binding(body:Parts, n:number, crest:(u:number)=>Point, stock:Finish, scale:number, thread?:Finish) {
  const edge=[[0,-4,.36],[3.8,-1,.94],[2.4,1.6,1],[.2,2.2,.72],[-1.4,.9,.23],[-4,-1,.39]]
  const row=Array.from({length:n+1},(_,i)=>crest(i/n))
  body.skin(n,5,stock,(u,v)=>{
    const [x,y,z]=row[Math.round(n*u)]
    const [h,d]=edge[Math.round(v*5)]
    return [x,y+h*scale,z+d*scale]
  },undefined,(_,v)=>edge[Math.round(v*5)][2])
  if(!thread)return
  // Stay on the straight segments between stations, even on the curved
  // outboard returns. The breaks fall under the console and instrument hood.
  const pitch=(row[n][0]-row[0][0])/n
  for(const [a,b] of [[-1020,-473],[231,364]]) {
    for(let start=a;start<b;start+=7)body.skin(1,2,thread,(u,v)=>{
      const s=(start+4.9*u-row[0][0])/pitch,i=Math.floor(s)
      const [x,y,z]=mix(row[i],row[i+1],s-i)
      const t=.18+.64*v,lift=v===.5?.69:-.12
      return [x,y+(3.8-1.4*t+lift)*scale,z+(-1+2.6*t+lift*.5)*scale]
    })
  }
}

// The demister follows the pad, including its change of rake near the
// A-post. Roll the lip into the upholstery at both edges. The webs bridge
// the dark floor of the slot and carry two thin deflectors.
export function demister(body:Parts, pad:(x:number,i:number)=>Point, row:number,
  lo:number,hi:number,start:number,end:number) {
  const at=(x:number,v:number,lift:number):Point=>{
    const p=mix(pad(x,row),pad(x,row+1),lerp(start,end,v))
    p[1]+=lift
    return p
  }
  const section=[
    [0,-1,.19],[.03,2.4,.73],[.085,3,1],[.13,2.8,.49],[.16,1.1,.13],
    [.84,1.1,.13],[.87,2.8,.49],[.915,3,1],[.97,2.4,.73],[1,-1,.19],
  ]
  const n=Math.ceil((hi-lo)/36), steps=section.length-1
  body.skin(n,steps,abs,(u,v)=>{
    const [s,h]=section[Math.round(v*steps)]
    return at(lerp(lo,hi,u),s,h)
  },undefined,(_,v)=>section[Math.round(v*steps)][2])
  for(const v of [.34,.62]) {
    body.skin(n,2,rubber,(u,t)=>at(lerp(lo,hi,u),v+t*.083,t===.5?3.5:.92))
  }
  const count=Math.round((hi-lo)/27)
  for(let i=0;i<=count;i++) {
    const x=lerp(lo+2,hi-2,i/count), edge=i===0||i===count
    body.skin(2,1,abs,(u,v)=>at(x+(u-.5)*(edge?4.8:2.2),.063+.874*v,u===.5?3.4:.72))
  }
}

// The retaining lip sits proud of the slat noses. The first bank pitches
// the flow up, the vertical vanes behind it swing it across the cabin.
export function vent(body:Parts, w:number, h:number, front=16, stock=abs) {
  const edge=(u:number,inset:number,z:number):Point=>{
    const [x,y]=rectangle(u,w/2-inset,h/2-inset,7-inset)
    return [x,y,front+z]
  }
  // Carry the sleeve into the curved pad even at the upper, outboard
  // corner of the Aster outlet. The dark backplate sits inside this tube.
  const lip=[ [0,-84],[0,-2],[.6,-.6],[2,0],[4,0],[5,-1],[5,-11] ]
  body.skin(24,6,stock,(u,v)=>{
    const [inset,z]=lip[Math.round(v*6)]
    return edge(u,inset,z)
  },undefined,(_,v)=>.22+.78*Math.sin(Math.PI*v),true)
  body.skin(24,1,shadow,(u,v)=>v?edge(u,5,-11):[0,0,front-11])
  const half=w/2-4.65, pitch=(h-10)/5
  const count=Math.floor((w-12)/13)
  for(let i=0;i<count;i++){
    const x=(i-(count-1)*.5)*13
    body.rod(rubber,[x,-h/2+5,front-9],[x,h/2-5,front-9],1.34,1.34,5)
  }
  const foil=[[pitch*.49,-8],[.97,-1.3],[.27,-.69],[-.79,-1.07],[-1.13,-5.7]]
  for(let i=-2;i<=2;i++) {
    body.skin(1,4,blade,(u,v)=>{
      const [rise,z]=foil[Math.round(v*4)]
      return [(u*2-1)*half,i*pitch+rise-.61,front+z]
    },undefined,(_,v)=>.22+.75*Math.sin(Math.PI*v))
  }
  body.block(gloss,[4,-.6,front+1],[20,8,6],2.6,1.5)
  body.rod(satin,[-3,.7,front+4],[11,.7,front+4],.82,.82,6)
  for(let i=-2;i<=2;i++)body.rod(abs,[i*3+4,-3,front+3.96],[i*3+4,-1,front+3.96],.51,.51,4)
}
