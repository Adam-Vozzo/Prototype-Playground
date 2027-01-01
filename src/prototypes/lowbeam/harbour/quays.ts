import { Block, type Lots } from './geometry'
import { dye, random, SEA, SHED, YARD, type RGB, type V } from './surfaces'
import { arc, sodium, type Lamps } from './water'
import { sign, SLIP } from './signs'

const steel: RGB = [.018,.019,.023], pavement: RGB = [.014,.017,.021]
const enamel: RGB = [.24,.043,.012], zinc: RGB = [.13,.14,.149]

// The building berth has its own diagonal grid. Only its two runways are
// reclaimed, leaving an open slip down the middle, under the travelling beam.
function berth(lots: Lots, lights: Lamps) {
  const b = new Block()
  const x=1700, z=530, angle=.42, c=Math.cos(angle), s=Math.sin(angle)
  const p = (u: number, y: number, v: number): V => [x+c*u-s*v,y,z+s*u+c*v]
  for (const side of [-1,1]) {
    const u=side*67
    b.box(u,SEA-1,9,76,4.5,126,pavement)
    b.box(u,YARD,9,1.45,.25,123,steel)
    b.box(u+side*23,YARD,17,24,13.6,85,zinc,{style:SHED,cols:5,rows:2,gain:.96,u:2,v:0})
    b.box(u+side*23,YARD+13.6,17,25.6,.6,87,steel)
    for (const dir of [-1,1]) {
      const end=dir*27
      b.box(u,YARD+.25,end,6.7,3.6,14.61,steel)
      b.box(u,YARD+3.8,end,5.8,2.4,9.6,zinc)
      b.beam([u,YARD+6,end],[u,YARD+67,dir*3.2],4.5,enamel,5,.48,true)
      b.beam([u+side*2.2,YARD+6,end],[u+side*2.2,YARD+66,dir*3.1],.57,zinc,.65,.23)
      b.beam([u,YARD+5,end],[u-side*4,YARD+23,0],1.72,enamel,1.88)
      lights.beacon(...p(u,YARD+79,dir*4.7),1.44)
    }
    b.box(u,YARD+21.5,0,5.2,2.6,46,dye(enamel,.72),undefined,true)
    b.box(u,YARD+48,0,5.2,2.6,24,dye(enamel,.72),undefined,true)
    for (let i=0; i<6; i++) {
      const v=i*20-47
      b.box(u-side*31,YARD,v,.42,10,.4,steel)
      lights.lamp(p(u-side*31,YARD+10.26,v),arc,3,4,true)
    }
    for (const a of [-1,1]) {
      b.box(u+a*6,YARD+64,0,1.2,12,11.4,dye(zinc,.63),undefined,true)
    }
  }
  b.box(0,SEA-1,66,58,4.5,12,pavement)
  b.box(0,YARD+65,0,175,11.8,11,enamel,undefined,true)
  for (const h of [64.66,76.67]) b.box(0,YARD+h,0,177,.72,12.5,zinc,undefined,true)
  b.box(0,YARD+65.8,-5.65,174,.41,.39,dye(sodium,.93),undefined,true)
  sign(b,28,YARD+66.81,-5.74,-16.2,0,8.1,SLIP,.69)
  for (let u=-80; u<=80; u+=16) {
    b.box(u,YARD+63.4,-4.8,3,1.32,1.5,steel,undefined,true)
    lights.lamp(p(u,YARD+63.3,-5.67),sodium,4.9,7.64,true)
    b.box(u,YARD+77.25,-5.75,.25,1.3,.25,steel)
  }
  b.box(0,YARD+78.4,-5.74,163,.25,.25,steel)
  for(const [u,y] of [[-32,42],[26,31]]) {
    b.box(u,YARD+77.4,0,20,6.4,10.5,dye(enamel,.89))
    b.box(u,YARD+83.8,0,19.6,.71,10.72,steel)
    b.box(u,YARD+60.2,-5.4,9.7,4.7,5.53,enamel,undefined,true)
    b.box(u,YARD+61.1,-5.4,9.93,2.4,5.8,dye(arc,.33))
    for(const i of [-1,1]) for(const j of [-1,1]) {
      b.beam([u+6*i,YARD+65,j*3],[u+4*i,YARD+y,j*1.2],.27,steel)
    }
    b.box(u,YARD+y-1.6,0,12,2.2,3.7,dye(sodium,.45),undefined,true)
    b.box(u,YARD+y-3.36,0,2,2.53,2,steel,undefined,true)
  }
  // Stripes on the crane's travelling box, seen against dark plate steel.
  for(let i=0; i<3; i++) {
    const a=-53+i*5
    b.beam([a,YARD+67.6,-5.61],[a+3,YARD+74.7,-5.61],2.57,dye(zinc,3.36),.31)
  }
  lots.at(x,z).append(b,x,z,angle)
}

export function quays(lots: Lots, lights: Lamps) {
  berth(lots,lights)
  const randomLight = random(34837)
  // Endpoints are set back from the top of each seawall. Some bulbs are
  // out. The even spacing of the poles is still visible as you pass.
  const walks = [
    [-79,-174,-79,326,18], [-358,-160,-358,330,22],
    [83,-304,403,-304,22], [86,-107,409,-107,20],
    [419,-688,910,-688,27], [926,-890,1215,-890,32],
    [1226,-1264,1226,-1186,24], [1226,-1051,1226,-921,24],
    [2049,-168,2049,271,23], [2054,273,2312,273,22],
    [1299,655,2318,655,26], [1305,373,1953,373,27],
    [1382,232,1803,232,24],
  ]
  for (const [x,z,X,Z,step] of walks) {
    const n = Math.floor(Math.hypot(X-x,Z-z)/step)
    const warm = randomLight()<.63
    for (let i=0; i<=n; i++) {
      const a=x+(X-x)*i/n, d=z+(Z-z)*i/n
      const h = i%5===0 ? 16 : 10.1
      const b=lots.at(a,d)
      b.box(a,YARD,d,.35,h,.35,steel)
      b.box(a,YARD+h,d,1.14,.5,1.14,steel,undefined,true)
      if (randomLight()<.13) continue
      const colour=warm ? sodium : arc
      lights.lamp([a,YARD+h+.68,d],colour,2.65+randomLight()*2.8,3.7+randomLight()*2.65,true)
    }
  }
}
