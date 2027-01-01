import { abs, chrome, gloss, hide, rubber, satin, shadow } from './finishes'
import { Parts, tau, type Finish, type Point } from './geometry'
import { art } from './tobi-print'
import { ash, piping } from './tobi-shell'

const zero:Point=[0,0,0]
const letter:Finish=[0xffffff,0,0,0,.23]
const lamp:Finish=[0xffffff,0,0,0,.69]
const redKey:Finish=[0x982d22,.34,.67,.37]
export const consolePosition:Point=[-335,-247,-581]
export const consoleTilt:Point=[-.321,.297,0]
export const pod:Point=[68,0,19]

export function stamp(p:Parts,f:Finish,x:number,y:number,z:number,w:number,h:number,map:typeof art.panel) {
  return p.quad(f,[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],map)
}

function vent(body:Parts,x:number,w:number,h:number) {
  body.block(rubber,[x,0,0],[w,h,19],6,2)
  body.block(ash,[x,0,8],[w-4,h-4,7],5,2)
  body.block(shadow,[x,0,11],[w-8,h-9,3],3,1)
  const half=(w-10)/2,pitch=(h-10)/5
  for(let i=-2;i<=2;i++){
    const y=i*pitch-2
    body.quad(abs,[x-half,y,20],[x+half,y,20],[x+half,y+5,13],[x-half,y+5,13])
    body.rod(ash,[x-half,y,20],[x+half,y,20],1.42,1.42,5)
  }
  for(let i=-2;i<=2;i++) {
    const u=x+i*half*.354
    body.rod(rubber,[u,-h/2+6,14],[u+1,h/2-6,14],1.4,1.4,4)
  }
  body.block(gloss,[x+4,-1.5,21],[21,9,7],2.6,1)
  body.block(satin,[x+4,-1.5,24.6],[16,1.5,1])
}

function radio(body:Parts,print:Parts) {
  // The radio sits below the boost conversion, its capstan and keys well
  // inboard of the H gate. The knurls and the slider cast their own edges.
  body.block(gloss,[0,-80,10],[206,72,12],5,2)
  body.block(abs,[0,-80,16],[201,67,6],4,1.6)
  body.block(shadow,[2,-65,19],[135,28,4],3,1)
  stamp(print,lamp,2,-65,21.3,129,23,art.radio)
  for(const s of [-1,1]) {
    const x=s*83,r=s===1?10:13
    body.turn(rubber,[x,-66,18],[[r+3,0],[r+3,4],[0,4]],24)
    body.turn(satin,[x,-66,21],[[r+1,0],[r+1,4],[r,5],[0,5]],24)
    body.turn(abs,[x,-66,23],[[r,0],[r,12],[r-1,14],[0,14]],24)
    for(let i=0;i<18;i++) {
      const a=tau*i/18,px=x+r*Math.sin(a),py=-66+r*Math.cos(a)
      body.rod(ash,[px,py,27],[px,py,35],.67,.67,4)
    }
    body.block(chrome,[x+s*3,-68+r,37],[1.45,4,1])
  }
  for(let i=0;i<6;i++){
    const x=22.8*(i-2.5)
    body.block(rubber,[x,-91,21],[21.9,14,6],2.7,1)
    body.block(ash,[x,-91,23],[20,12,6],2.1,1)
    stamp(print,letter,x,-91,26.15,10,9,art.preset(i))
  }
  body.block(shadow,[0,-106,19],[133,7,3],1)
  body.block(satin,[5,-106,20.5],[112,1.2,1])
  body.block(abs,[0,-138,5],[198,37,17],5,1)
  body.block(shadow,[9,-138,13],[139,18,4],2)
  body.block(gloss,[5,-141,14.5],[128,5,3],1)
  stamp(print,letter,-79,-138,14,33,12,art.cassette)
  body.block(ash,[87,-137,15],[11,15,9],2,1.2)
  body.block(gloss,[0,-180,6],[199,42,15],6,2)
  stamp(print,letter,-10,-171,13.8,145,12,art.scale)
  body.block(shadow,[-10,-186,14],[140,6,3],1)
  body.block(ash,[11,-186,21],[13,12,21],3,1)
  body.block(satin,[11,-186,31.5],[1.8,11,1])
}

function stalks(body:Parts,print:Parts) {
  for(const side of [-1,1]) {
    const p:Point=[side*178,-285,-528], tilt:Point=[-.373,-side*.183,side*.152]
    body.rod(rubber,[side*39,-314,-566],[side*82,-311,-562],14,11,8)
    body.rod(abs,[side*79,-311,-562],[side*149,-289,-534],10,7,8)
    body.at(p,tilt,()=>{
      body.block(rubber,zero,[83,24,25],6,3)
      body.block(abs,[side*31,0,0],[27,28,29],6,3)
      for(let i=0;i<4;i++)body.block(gloss,[side*(22+i*4.8),0,0],[2.1,28.3,29.2],1)
      body.block(satin,[side*14,0,12.6],[1.8,10,1])
    })
    print.at(p,tilt,()=>stamp(print,letter,-side*11,0,12.7,side===1?22:50,12,side===1?art.beam:art.stalk))
  }
}

function passenger(body:Parts,print:Parts) {
  const position:Point=[-531,-288,-549],angle:Point=[-.145,.102,0]
  body.at(position,angle,()=>{
    body.block(rubber,[0,0,-20],[137,26,43],4,2)
    body.block(gloss,[0,0,1],[132,24,5],3,1)
    body.block(piping,[0,-11,3],[128,2,2])
  })
  print.at(position,angle,()=>stamp(print,letter,0,1,3.7,119,17,art.panel))
  // A folded harbour club card wedged under a steel spring clip.
  const card:Point=[-507,-314,-532],slant:Point=[-.138,.139,.061]
  body.at(card,slant,()=>{
    body.block(shadow,[0,-1,-15],[78,33,29],3,1)
    body.block(hide,[0,0,-1],[75,30,4],2)
    body.block(satin,[0,15,1],[27,5,6],2,1)
    for(const x of [-10,10]) body.rod(chrome,[x,16,2],[x,11,3],1)
  })
  print.at(card,slant,()=>stamp(print,letter,0,0,1.24,71,27,art.port))
}

export function tobiFascia(body:Parts,print:Parts) {
  body.at(consolePosition,consoleTilt,()=>{
    body.block(hide,[0,-91,-51],[237,289,107],16,9)
    body.block(abs,[0,-84,-13],[226,268,44],11,6)
    body.block(shadow,[0,-1,8],[215,83,5],7,2)
    body.block(ash,[0,0,10],[211,78,6],6,2)
    body.at([0,0,12],zero,()=>vent(body,-41,119,60))
    body.block(gloss,[27,0,13],[18,37,6],4,1)
    body.block(redKey,[27,1,19],[15,33,10],3,1)
    body.rail(piping,t=>[-106+212*t,-41.6,9],1.39,1)
  })
  print.at(consolePosition,consoleTilt,()=>stamp(print,lamp,27,2,24.2,12,12,art.hazard))
  // Build the two batches in the same local coordinate system.
  body.at(consolePosition,consoleTilt,()=>print.at(consolePosition,consoleTilt,()=>radio(body,print)))
  for(const [x,y,z,yaw] of [[279,-317,-518,-.24],[-928,-322,-520,.17]]) {
    body.at([x,y,z],[-.144,yaw,0],()=>{
      body.block(hide,[0,0,-27],[122,79,70],12,6)
      body.at([0,0,8],zero,()=>vent(body,0,111,65))
    })
  }
  stalks(body,print)
  passenger(body,print)
}

