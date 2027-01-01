import type { Block, Lots } from './geometry'
import { CARGO, HOTEL, SHED, dye, random, SEA, YARD, type RGB, type V } from './surfaces'
import { arc, sodium, type Lamps } from './water'

const rust: RGB = [.14,.028,.009], cream: RGB = [.23,.153,.083]
const steel: RGB = [.018,.021,.024], rubber: RGB = [.004,.005,.007]
const boxes: RGB[] = [
  [.056,.015,.009], [.035,.048,.052], [.011,.024,.043],
  [.026,.037,.031], [.074,.076,.069], [.028,.017,.015],
]

function container(b: Block, x: number, y: number, z: number, tint: RGB) {
  b.box(x,y,z,12.12,2.57,2.42,tint,{style:CARGO,cols:5,rows:1,gain:0,u:0,v:0})
}

// A waterside leg, a landside leg and two trolley rails. The boom folds
// about the pin just outside the front portal. All dimensions are in metres.
function gantry(b: Block, lights: Lamps, x: number, z: number, lift: number, hot: number, enamel=rust) {
  const phase = x * .036
  const p = (u: number, y: number, v: number): V => [x+u, YARD+y, z+v]
  const bulb = (u: number, y: number, v: number, colour: RGB, strength: number) =>
    lights.lamp(p(u,y,v),colour,strength,6.8,true)
  const beacon = (u: number, y: number, v: number) => lights.beacon(...p(u,y,v),phase)
  const paint = dye(enamel,hot), stripe = dye(cream,hot)
  const angle = lift * Math.PI/180, sin = Math.sin(angle), cos = Math.cos(angle)
  const boom = (side: number, t: number, h = 0) => p(side,50.5+t*sin+h*cos,1+t*cos-h*sin)
  for (const s of [-1,1]) {
    const foot = s*10.1, knee = s*8.7, head = s*5.2, rail = s*3.8
    for (const r of [-38,-7]) {
      b.box(x+foot,YARD,z+r,10,1.85,2.5,rubber)
      b.box(x+foot,YARD+1.8,z+r,9.6,1.05,2.8,paint,undefined,true)
      b.box(x+foot,YARD+2.8,z+r,5.2,1.55,3.0,stripe)
      // Pools from the work lights fall off before reaching the bogies.
      b.beam(p(foot,4,r),p(knee,19,r),2.35,dye(paint,1.6),2.5,.29)
      b.beam(p(knee,19,r),p(head,49.6,r),2.25,dye(stripe,1.51),2.45,.42)
      b.beam(p(foot,6,r),p(foot*.76,12,r),.87,paint)
      if (s > 0) b.beam(p(foot*.76,12,r),p(-foot*.76,12,r),1.8,paint,2.2)
      b.beam(p(knee,19,r),p(head,49,r === -7 ? -38 : -7),.68,paint,.82,.35)
    }
    b.beam(p(knee,19,-40),p(knee,19,-5),1.25,paint,2.4,1,true)
    b.beam(p(head,49.6,-40),p(head,49.6,-5),3.2,paint,2.4)
    b.beam(p(head,51,-38),p(rail,77,-11),1.38,stripe,1.75,1.68)
    b.beam(p(head,51,-7),p(rail,77,-11),1.52,paint,2.14,2.2)
    b.beam(p(rail,77,-11),p(rail,51,-56),.45,steel)
    b.beam(p(rail,77,-11),p(rail,51,-49),.32,stripe)
    b.beam(p(rail,51,-57),p(rail,51,2),2.25,dye(paint,1.39),2.36,.4,true)
    b.beam(p(rail+s*.7,48.6,-56),p(rail+s*.7,48.6,0),.54,stripe,1.55,.39,true)
    for (const n of [0,1,2,3,4]) {
      const start = n*13
      const wash=lift<15 ? 1.38 : 1.58-.154*n
      b.beam(boom(rail,start),boom(rail,start+13),2.38,dye(n%2 ? stripe : paint,wash),2.15,1.08,n===4)
      b.beam(boom(rail,start,-1.6),boom(rail,start+13,-1.6),.48,steel,.53)
    }
    for (const t of [28,58]) {
      b.beam(p(rail,78,-11),boom(rail,t,1.1),.29,dye(stripe,.38))
      b.beam(p(rail,77,-10),boom(rail,t-1.6,1.1),.19,steel)
    }
    b.beam(p(rail,52,1),boom(rail,8,1),1.1,paint)
    lights.beacon(...boom(rail,65,1.56),phase)
    beacon(head,79.1,-11)
    beacon(rail,52.7,-57)
    bulb(rail+s*1.6,47.7,-3,arc,5.1*hot)
    bulb(rail+s*1.6,47.7,-31,sodium,6.3*hot)
    bulb(knee+s*1.4,17.7,-7,sodium,4.4*hot)
    if (lift < 15) for (const t of [13,33,53]) lights.lamp(boom(rail,t,-2.3),arc,5,4,true)
  }
  // Ties and hoist house over the rails. The cab hangs below the trolley.
  for (const t of [2,14,26,38,50,63]) b.beam(boom(-4,t),boom(4,t),.78,paint)
  b.box(x,YARD+76.8,z-11,12.4,2.1,3.2,paint,undefined,true)
  b.box(x,YARD+51.8,z-34,10.8,6.45,15,dye(stripe,.83),{style:SHED,cols:5,rows:1,gain:.54,u:1,v:5})
  b.box(x,YARD+58.2,z-34,11.5,.49,15.5,steel)
  b.box(x,YARD+58.68,z-36.1,7.2,1.24,3.9,paint)
  b.box(x,YARD+49,z-55,10.4,4.2,5.7,paint,undefined,true)
  b.box(x,YARD+51.8,z-15,9.4,1.18,14,steel)
  for (let j=0;j<5;j++) {
    b.box(x,YARD+53,z-20+j*1.8,8.9,.44,.23,stripe)
  }
  const trolley = lift < 15 ? 18 : -17
  b.box(x,YARD+47,z+trolley,8.2,2.6,5,steel,undefined,true)
  b.box(x+4.6,YARD+43.1,z+trolley,2.76,4,3.41,paint,undefined,true)
  b.box(x+4.6,YARD+44.3,z+trolley,2.83,1.79,3.5,dye(arc,.42))
  const stop = lift < 15 ? 20 : 37
  for (const side of [-1,1]) for (const v of [-1,1]) {
    b.beam(p(3*side,47,trolley+1.4*v),p(4.4*side,stop,trolley+v),.14,steel)
  }
  b.box(x,YARD+stop-1,z+trolley,12.2,1.2,2.8,dye(sodium,.185),undefined,true)

  // Rear service stair. Moving past a thin edge reveals the landings.
  for (let j=0; j<9; j++) {
    const u = 10-j*.5, y = 4+j*5.1
    b.box(x+u,YARD+y,z-39,2.45,.44,6.7,steel,undefined,true)
    b.beam(p(u,y,-39+(j%2 ? -2.7 : 2.7)),p(u-.5,y+5.1,-39+(j%2 ? 2.7 : -2.7)),.58,stripe,1,.62)
  }
}

function feeder(b: Block, lights: Lamps, x: number, z: number, seed: number, lightship=false) {
  const rnd = random(seed)
  const hull: RGB = [.031,.012,.009]
  const deck=dye(cream,.34)
  b.box(x,SEA-1,z,144,7,22,hull)
  b.box(x,SEA+5.7,z,144,.42,22.35,deck,undefined,true)
  b.box(x,SEA-.18,z,144.2,1.61,22.03,dye(rust,.41))
  const stem: V=[x+95,SEA+8,z]
  b.face([x+72,SEA+6.12,z+11],[x+94.9,SEA+8,z+.05],
    [x+94.9,SEA+8,z-.05],[x+72,SEA+6.12,z-11],deck)
  for (const s of [-1,1]) {
    const a: V = [x+72,SEA-1,z+s*11], d: V = [x+72,SEA+6.12,z+s*11]
    const e: V = [x+84,SEA-1,z]
    if (s>0) b.face(a,e,stem,d,hull)
    else b.face(e,a,d,stem,hull)
    b.beam(d,stem,.26,dye(cream,.57))
    b.beam([x+72,SEA+7.08,z+s*11],[x+95,SEA+9,z],.11,cream)
    for (const u of [0,.33,.66,1]) {
      b.box(x+72+23*u,SEA+6.12+1.88*u,z+s*11*(1-u),.12,1,.12,deck)
    }
    // Open gangways run past the accommodation block and the lifeboats.
    for (const h of [9.8,13.4,16]) {
      b.box(x-51,SEA+h,z+s*8.63,23.4,.31,1.7,dye(cream,.7),undefined,true)
    }
    for(const u of [-59,-54,-48,-42]) b.box(x+u,SEA+6.1,z+s*9.13,.23,10.08,.21,steel)
    b.box(x-55,SEA+14,z+s*10.15,5.42,1.47,1.7,dye(rust,1.9),undefined,true)
    b.box(x-55,SEA+15.47,z+s*10.15,3.54,.74,1.5,deck)
    lights.lamp([x-45,SEA+13.09,z+s*9.65],sodium,2.1,3.4,true)
  }
  b.box(x+81,SEA+6.75,z,.37,8.41,.37,deck)
  b.box(x+81,SEA+12.92,z,.37,.29,5.12,steel)
  b.box(x+73,SEA+6.19,z,5.9,2.63,8,steel)
  lights.lamp([x+81,SEA+15.3,z],arc,1.74,2.17,true)
  b.box(x-51,SEA+6,z,23,10,16,dye(cream,.51),{style:HOTEL,cols:9,rows:3,gain:.38,u:0,v:4})
  b.box(x-49,SEA+15,z,12,7,11,dye(cream,.48),{style:HOTEL,cols:5,rows:2,gain:.28,u:0,v:2})
  b.box(x-48,SEA+22,z,10,2.8,22.8,dye(cream,.44),undefined,true)
  b.box(x-48,SEA+23,z,10.3,1.29,23.1,dye(arc,.048),{style:HOTEL,cols:5,rows:1,gain:.41,u:0,v:7})
  b.box(x-48,SEA+24.8,z,11,.59,23.55,steel)
  b.box(x-59,SEA+15,z,5,10,6,hull)
  b.box(x-59,SEA+23,z,5.5,1.35,6.4,rubber)
  b.box(x-47,SEA+25,z,.55,9.6,.55,steel)
  b.box(x-47,SEA+31,z,.5,.42,6,cream)
  lights.lamp([x-47,SEA+34.8,z],arc,2.4,2.8,true)
  lights.lamp([x-47,SEA+24,z+12],sodium,3,4,true)
  if (lightship) {
    for(let i=0;i<5;i++){
      const u=x-29+i*21
      b.box(u,SEA+6.1,z,19.75,1.31,17.32,hull)
      b.box(u,SEA+7.4,z,20.11,.41,17.75,steel)
      for(const k of [-6,0,6]) b.box(u+k,SEA+7.81,z,.37,.24,17.69,deck)
    }
    return
  }
  for (let k=0; k<8; k++) for (let j=0; j<4; j++) {
    const height = 1 + Math.floor(rnd()*4)
    const colour = boxes[Math.floor(rnd()*boxes.length)]
    const m=x-32+k*12.6, n=z+j*5-8
    b.box(m,SEA+6.11,n,12.2,height*2.61,4.86,colour,{style:CARGO,cols:5,rows:height,gain:0,u:0,v:0})
    if (rnd()>.66) container(b,m,SEA+6.11+height*2.61,n,boxes[Math.floor(rnd()*6)])
  }
}

export type BerthPlan = {
  seed: number
  cranes: [number,number,number][]
  berth: number
  enamel?: RGB
  lightship?: boolean
  stack: (u:number,row:number)=>boolean
}

export function terminal(lots: Lots, lights: Lamps, x: number, z: number, length: number, plan?:BerthPlan) {
  const rnd = random(plan?.seed ?? Math.abs(x-z))
  const b = lots.at(x+length/2,z)
  b.box(x+length/2,SEA-1,z-68,length,4.5,136,[.042,.039,.034])
  for (const lane of [7,38]) b.box(x+length/2,YARD,z-lane,length,.24,.41,steel)
  for (let i=4; i<length-3; i+=14) {
    b.box(x+i,YARD-3.6,z,1.55,3.3,1.3,rubber)
    b.box(x+i,YARD,z-2,1.2,.91,.71,dye(sodium,.23))
    if (i%42===4) lights.lamp([x+i,YARD+1,z+.64],sodium,2.9,2.76,true)
  }
  for (let i=9; i<length-9; i+=13) for (let j=0; j<4;j++) {
    const h = 1 + Math.floor(rnd()*5)
    if (rnd()<.18 || plan && !plan.stack(i,j)) continue
    const depth = z-63-j*14, tint = boxes[Math.floor(rnd()*boxes.length)]
    b.box(x+i,YARD,depth,12.12,h*2.63,10,dye(tint,.67+rnd()),{style:CARGO,cols:5,rows:h,gain:0,u:0,v:0})
    if (rnd()>.5) container(b,x+i,YARD+h*2.63,depth+2,boxes[Math.floor(6*rnd())])
  }
  for (let i=25; i<length; i+=74) {
    b.box(x+i,YARD,z-49,.58,31,.58,steel)
    b.box(x+i,YARD+30,z-49,4.7,1.25,1.9,steel,undefined,true)
    for (const s of [-1,1]) lights.lamp([x+i+s*1.6,YARD+30.36,z-47.65],sodium,7.1,11,true)
  }
  if (plan) {
    for (const [u,lift,hot] of plan.cranes) {
      gantry(lots.at(x+u,z),lights,x+u,z,lift,hot,plan.enamel)
    }
    feeder(b,lights,x+plan.berth,z+24,plan.seed,plan.lightship)
    return
  }
  gantry(lots.at(x+85,z),lights,x+85,z,77,1.55)
  gantry(lots.at(x+177,z),lights,x+177,z,0,1.22)
  gantry(lots.at(x+274,z),lights,x+274,z,71,1.8)
  if (length>400) gantry(lots.at(x+376,z),lights,x+376,z,76,1.44)
  feeder(b,lights,x+158,z+24,x)
}
