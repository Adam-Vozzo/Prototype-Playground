import { Block } from '../geometry'
import { dye, YARD, type RGB, type V } from '../surfaces'
import { arc, sodium, type Lamps } from '../water'
import { access, bayNumber, container, freight, office, saloon, shutter } from './paint'

const y=YARD+.078
const asphalt: RGB=[.018,.024,.032], concrete: RGB=[.059,.071,.085]
const iron: RGB=[.012,.021,.029], alloy: RGB=[.142,.166,.18]
const amber: RGB=[.51,.246,.048], glass: RGB=[.044,.073,.081]
const shadow: RGB=[.003,.005,.008]
type Bulb=(x:number,h:number,z:number,colour:RGB,strength:number,radius:number)=>void

function contact(b:Block,l:number,r:number,n:number,f:number) {
  const h=y+.047
  b.face([l,h,f],[r,h,f],[r,h,n],[l,h,n],shadow)
}

// The roof opens out over a bus bay. Keep the sightline under the eaves
// clear, with just the low benches, glass returns and raking steel ties.
function shelter(b:Block, lamp:Bulb) {
  b.box(107,y,28.45,46,.27,8.6,concrete)
  b.box(107,y+4.25,28,47,.54,9.12,iron,undefined,true)
  b.box(107,y+4.72,28.06,47.28,.14,9.4,alloy)
  b.box(107,y+4.25,23.34,46.69,.19,.27,dye(sodium,.62),undefined,true)
  for(let i=0;i<6;i++){
    const x=86+8.4*i
    b.box(x,y+.27,30.08,.27,4.16,.33,alloy)
    b.beam([x,y+2.38,30],[x,y+4.37,24.28],.16,concrete)
    if(i===5)continue
    b.box(x+4.2,y+.33,31,8.19,3.83,.18,i===2?amber:glass)
    b.box(x+4.2,y+.28,29.25,4.67,.54,1.22,iron)
    if(i%2===1)continue
    b.box(x+4.22,y+4.11,25.25,4.33,.14,.25,dye(sodium,1.67))
    lamp(x+4.2,y+3.95,25.21,sodium,1.82,3.27)
  }
  b.box(53,y,31.5,18,5.27,11.6,asphalt)
  b.face([61.73,y+1.31,25.61],[44.28,y+1.31,25.61],
    [44.28,y+4.51,25.61],[61.73,y+4.51,25.61],[.91,.88,.72],office,.51)
  b.box(53,y+5.26,31,19.1,.39,13.85,concrete,undefined,true)
  // One short connection waits by the warm shelter. Its tail lamps face
  // the approaching traffic and the passengers board on the far side.
  contact(b,94.2,106.1,14.44,18.54)
  b.box(100,y+.39,16.38,10.86,2.74,2.51,[.032,.106,.123],undefined,true)
  b.box(100,y+.96,16.38,10.91,.38,2.54,amber)
  b.box(100,y+3.1,16.38,10.92,.19,2.56,alloy)
  b.box(101,y+3.29,16.4,4.88,.32,1.89,concrete)
  for(const k of [-1,1]){
    const l=100-k*5.2,r=100+k*5.2,z=16.38+k*1.279
    b.face([l,y+1.52,z],[r,y+1.52,z],[r,y+2.97,z],[l,y+2.97,z],
      [.77,1.18,1.28],saloon,.7)
    b.box(100+k*3.63,y,16.38,1.03,.95,2.55,shadow)
    b.box(105.46,y+.89,16.38+k*.89,.13,.47,.41,[3,.033,.01])
  }
  b.box(105.47,y+1.48,16.38,.12,1.53,2.23,iron)
  b.box(105.56,y+2.59,16.38,.08,.23,1.22,dye(amber,2.3))
}

// Cross-dock and reefer stacks. This frontage looks down the long axis of
// the basin so the first row is seen end-on and the next in three-quarter.
function depot(b:Block,lamp:Bulb){
  b.box(14,y,30,20,10.77,30,asphalt)
  b.box(14,y+10.65,30,21.81,.48,31.62,concrete,undefined,true)
  b.box(25.83,y+6.07,30,3.79,.41,30.13,alloy,undefined,true)
  b.face([24.05,y+7.21,44.63],[24.05,y+7.21,15.37],[24.05,y+10.11,15.37],[24.05,y+10.11,44.63],
    [.6,.72,.91],office,.67)
  for(let i=0;i<3;i++){
    const z=21+i*9
    b.box(24.8,y,z,1.66,.81,8.45,concrete)
    b.face([24.13,y+.8,z+2.61],[24.13,y+.8,z-2.61],[24.13,y+5.69,z-2.61],[24.13,y+5.69,z+2.61],
      [.67,.72,.81],shutter(i),.38)
    b.face([24.11,y+2.62,z+5.39],[24.11,y+2.62,z+2.9],[24.11,y+4.06,z+2.9],[24.11,y+4.06,z+5.39],
      [.86,.89,.92],bayNumber(i))
    lamp(27.26,y+5.83,z,i===0?arc:sodium,1.84,3.22)
  }
  const colours:RGB[]=[alloy,[.021,.081,.081],[.194,.052,.013],[.096,.096,.077]]
  for(const [x,count,depth] of [[57,5,3],[85,4,2],[109,8,3],[155,6,2],[182,4,2]]){
    contact(b,x-1.5,x+(count-1)*3.05+1.54,26.91,40.68)
    for(let i=0;i<count;i++){
      const u=x+i*3.05
      const n=i%4===1||i===count-1?1:depth
      for(let j=0;j<n;j++){
        const shade=colours[(i+j+x)%4]
        const h=y+j*2.61
        b.box(u,h,34.12,2.47,2.6,12.18,dye(shade,.62))
        b.face([u+1.26,h,40.15],[u+1.26,h,28.1],[u+1.26,h+2.55,28.1],[u+1.26,h+2.55,40.15],
          shade,container,.68)
        b.face([u+1.06,h+.19,27.99],[u-1.06,h+.19,27.99],
          [u-1.06,h+2.42,27.99],[u+1.06,h+2.42,27.99],i%4?concrete:alloy,undefined,.47)
        b.face([u+.97,h+1.51,27.94],[u-.97,h+1.51,27.94],
          [u-.97,h+2.25,27.94],[u+.97,h+2.25,27.94],iron)
      }
    }
  }
  // Two short refrigeration vessels and an insulated crossing into the
  // cold store. There is room for a lorry to pass beneath the lines.
  b.face([0,y,0],[140,y,0],[140,y,-23],[0,y,-23],[.84,.79,.74],access(0,140,22,45))
  b.face([-91,y,14],[0,y,14],[0,y,-4],[-91,y,-4],[.68,.66,.7],access(0,91,3,21))
  b.box(18,y,-12,30,1.36,14,concrete)
  for(const x of [10,25]){
    b.cylinder(x,y+1.34,-12,5.6,8.5,dye(alloy,.63),12)
    b.cylinder(x,y+9.84,-12,5.6,1.78,concrete,12,2.27)
    b.cylinder(x,y+11.59,-12,2.32,.89,iron,8)
    for(const h of [2.86,8.57]) b.cylinder(x,y+h,-12,5.71,.35,amber,12)
    lamp(x,y+9.95,-6.63,arc,1.85,3.44)
  }
  for(const z of [-4,14]){
    for(const x of [15,20])b.box(x,y,z,.51,7.26,.54,iron)
    b.box(17.5,y+6.71,z,6.11,.59,.66,concrete,undefined,true)
  }
  for(const x of [15.83,17.5,19.17])b.box(x,y+7.3,1,1.13,1.08,28,x===17.5?amber:alloy,undefined,true)
  b.box(17.5,y+7.19,-12,7.72,1.33,1.66,concrete,undefined,true)
  for(const u of [51,57,99,117]){
    contact(b,u-1.59,u+1.7,-16.38,-3.66)
    b.box(u,y+1.13,-10,2.5,2.72,11.74,dye(alloy,.74))
    b.box(u,y+.64,-10,2.28,.49,11.21,iron)
    b.box(u,y+3.84,-10,2.53,.11,11.81,alloy)
    b.face([u+1.27,y+1.19,-4.19],[u+1.27,y+1.19,-15.81],
      [u+1.27,y+3.76,-15.81],[u+1.27,y+3.76,-4.19],[.37,.41,.44],u===57?freight:container,.57)
    b.box(u,y,-5.92,2.4,.91,2.04,shadow)
    b.box(u,y,-13.3,1.86,.77,.44,iron)
  }
  for(const u of [48,81,128]){
    b.box(u,y,-18,.34,8.84,.34,iron)
    b.box(u,y+8.76,-18,2.12,.37,.67,concrete,undefined,true)
    lamp(u,y+8.54,-18.32,sodium,2.32,3.67)
  }
}

export function forecourt(b:Block, lights:Lamps, passenger:boolean) {
  const yard=new Block()
  const start=passenger?24:0
  const lamp:Bulb=(u,h,v,colour,gain,radius)=>{
    const p:V=passenger?[-28-v,h,-162+u]:[1390+u,h,326+v]
    lights.lamp(p,colour,gain,radius)
  }
  const slab=(l:number,r:number,n:number,f:number)=>{
    yard.face([l,y,f],[r,y,f],[r,y,n],[l,y,n],[1,1,1],access(l,r,n,f))
  }
  if(passenger) {
    // A pedestal of the first overpass lands in this parking strip.
    slab(start,68,0,50)
    slab(68,76,0,23.7)
    slab(68,76,29.6,50)
    slab(76,200,0,50)
    for (const x of [67.86,76.14]) yard.box(x,y,26.65,.36,.36,6.62,concrete)
    for (const z of [23.58,29.72]) yard.box(72,y,z,8.28,.36,.36,concrete)
  } else slab(0,200,0,50)
  for(const [u,w] of [[start,43-start],[52,31],[90,52],[153,46]]){
    yard.box(u+w*.5,y,6.17,w,.48,.62,concrete)
    yard.box(u+w*.5,y+.44,6.17,w,.11,.64,alloy)
    for(let i=0;i<w-2;i+=5)yard.box(u+i+1,y+.15,5.84,1.36,.24,.13,i%2?amber:iron)
  }
  for(const x of [47,148]){
    yard.box(x,y,21.1,.37,10.26,.37,iron)
    yard.box(x,y,21.1,.83,1.23,.81,concrete)
    yard.beam([x,y+9.74,21.1],[x,y+10.42,16.1],.21,alloy)
    yard.box(x,y+10.17,16.12,.86,.37,2.6,iron,undefined,true)
    yard.box(x,y+10.08,16.12,.67,.11,2.23,dye(sodium,2.06))
    lamp(x,y+10.02,16.12,sodium,2.71,4.34)
  }
  if(passenger)shelter(yard,lamp)
  else depot(yard,lamp)
  if(passenger)b.append(yard,-28,-162,Math.PI/2)
  else b.append(yard,1390,326,0)
}
