import * as T from 'three'
import { Block } from '../geometry'
import { dye, YARD, type RGB, type V } from '../surfaces'
import { arc, sodium, type Lamps } from '../water'
import { access, apron, bayNumber, bays, container, floods, floor, freight, lane, mill, office, shutter, stacks } from './paint'

const asphalt=YARD+.105
const concrete: RGB=[.048,.057,.064], iron: RGB=[.013,.021,.028]
const tyre: RGB=[.003,.004,.007], zinc: RGB=[.13,.156,.178]
const amber: RGB=[.44,.216,.037]

function dock(b: Block, i: number) {
  const [x,z]=bays[i]
  const y=asphalt, f=z+.78
  // Four openings on the two sheds already have a hood and work light each.
  // A raised leveler, guide strips, rubbers and a ribbed door under the light.
  b.box(x,YARD,z+1.53,8.6,1.21,3.04,concrete)
  b.box(x,y+1.03,z+1.6,8.71,.16,3.19,dye(zinc,.68))
  b.face([x-2.57,y+1.1,f],[x+2.57,y+1.1,f],[x+2.57,y+4.83,f],[x-2.57,y+4.83,f],
    [.86,.79,.72],shutter(i),.32)
  for (const k of [-1,1]) {
    b.box(x+k*2.64,y,f,.37,5.12,.49,dye(iron,1.9))
    b.box(x+k*2.37,y,z+3.31,.24,1.81,.26,amber)
    b.box(x+k*2.37,y+1.18,z+3.31,.26,.37,.28,tyre)
    b.box(x+k*1.14,y,z+3.2,.55,1.07,.36,tyre)
  }
  b.box(x,y+4.93,z+2.05,4.01,.16,.24,dye(sodium,2.2),undefined,true)
  const u=x+(i%2?-4.91:4.91)
  b.box(u,y+3.3,z+.19,3.54,2.26,.42,iron)
  b.face([u-1.69,y+3.45,z+.435],[u+1.69,y+3.45,z+.435],
    [u+1.69,y+5.44,z+.435],[u-1.69,y+5.44,z+.435],[.96,.92,.81],bayNumber(i))
}

// A short cab-over box van. Its ground contact sits at y=0 and the cab
// faces +X, so the parked vans and both moving ones share the same body.
function van() {
  const b=new Block()
  b.box(-.15,.43,0,7.74,.48,2.09,iron)
  b.box(-1.1,.95,0,6,2.59,2.41,[.094,.121,.134],undefined,true)
  b.box(-1.1,3.54,0,6.07,.09,2.46,[.28,.3,.31])
  b.box(2.98,.66,0,1.97,1.07,2.26,[.042,.102,.113])
  b.box(2.98,1.7,0,1.89,1.05,2.16,[.014,.026,.039])
  b.box(2.92,2.74,0,2.01,.18,2.32,zinc)
  b.box(3.95,.51,0,.16,.39,2.41,concrete)
  b.box(3.99,1.04,0,.14,.44,1.22,iron)
  for(const k of [-1,1]){
    const s=k*1.224
    b.face([-1.1-k*2.94,1.06,s],[-1.1+k*2.94,1.06,s],[-1.1+k*2.94,3.48,s],[-1.1-k*2.94,3.48,s],
      [.54,.55,.56],freight,.43)
    b.box(2.26,1.53,k*1.09,.42,1.33,.11,zinc)
    b.box(3.77,1.58,k*1.08,.096,1.19,.095,zinc)
    b.box(4.08,.94,k*.88,.16,.31,.5,dye(arc,7.3))
    b.box(-4.11,.84,k*.91,.19,.2,.47,[4,.054,.01])
    b.box(-3.9,3.41,k*1.22,.32,.12,.11,dye(sodium,1.6))
    for (const u of [-2.96,-1.94,3.04]) {
      const p=(a:number):V=>[u+.47*Math.cos(a),.47+.47*Math.sin(a),k*1.16]
      for(let i=0;i<4;i++) {
        const a=i*k*Math.PI*.5
        b.face(p(a),p(a+k*Math.PI*.25),p(a+k*Math.PI*.5),[u,.47,k*1.16],tyre)
      }
      b.box(u,.31,k*1.16,.34,.33,.036,concrete)
    }
  }
  return b
}

function stores(b: Block) {
  const paints: RGB[]=[[.193,.047,.018],[.05,.091,.123],[.062,.114,.102],[.174,.163,.125]]
  for(const [x,z,hue,n] of stacks){
    for(let j=0;j<n;j++){
      const tint=paints[(hue+j)%paints.length], y=asphalt+j*2.61
      b.box(x,y,z,12.12,2.6,2.44,dye(tint,.71))
      b.face([x-6,y,z+1.24],[x+6,y,z+1.24],[x+6,y+2.58,z+1.24],[x-6,y+2.58,z+1.24],
        tint,container,j?.71:.52)
    }
  }
  // Stone apron edge with paired drains and breaks for the service lanes.
  for(const [x,w] of [[57,48],[110,49],[163,39],[231,23]]){
    b.box(x,asphalt,lane+4.55,w,.48,.52,concrete)
    for(let k=0; k*4<w-3; k++){
      b.box(x-w*.5+2+4*k,asphalt+.26,lane+4.55,2,.23,.55,k%2?iron:amber)
    }
  }
  // The far gate fits between two projecting office columns. Both ends
  // conceal the entire van well before its 218 m trip repeats.
  for(const [x,w] of [[41,28],[261.2,24.2]]){
    b.box(x,asphalt+4.67,lane-.42,w,.61,9.22,concrete,undefined,true)
    b.box(x,asphalt,lane+3.95,w,4.67,.44,iron)
    b.box(x,asphalt,lane-4.22,w,4.67,.48,iron)
    b.box(x,asphalt+4.47,lane+4.1,w,.16,.24,amber)
  }
  // A raised lip, drains and a short safety rail where the hoist track ends.
  for(const [x,w] of [[79,35],[128,42],[166,17]]) {
    b.box(x,asphalt,-940.63,w,.72,.84,concrete)
    b.box(x,asphalt+.72,-940.63,w,.098,1.01,dye(zinc,.53))
    for(let i=0;i<w-1;i+=5) b.box(x-w/2+i+.71,asphalt+.11,-940.17,.89,.24,.16,tyre)
  }
  for(const x of [80,132]){
    for (const k of [-1,1]) b.box(x,asphalt+.21,-966+k*12.66,1.03,.57,.56,amber)
    b.box(x,asphalt+1.41,-941.07,9.1,.09,.1,amber)
    for(const i of [-1,0,1]) b.box(x+i*4.46,asphalt+.74,-941.07,.12,.72,.1,amber)
  }
}

// A glazed dispatch booth projects from the high shed, one storey above
// a pipe bridge connecting the two sheds. The foreground hoist runs on
// two low rails and sits below the factory skyline.
function dispatch(b: Block, lights: Lamps) {
  b.box(110,.54,-1034,22,4.45,3.8,iron,undefined,true)
  b.face([99,.86,-1032.05],[121,.86,-1032.05],[121,4.76,-1032.05],[99,4.76,-1032.05],
    [.7,.76,.79],office,.51)
  b.box(110,4.88,-1033.7,23,.32,4.74,zinc,undefined,true)
  b.box(110,.36,-1033.3,23,.22,5.26,concrete,undefined,true)
  for(const u of [100,110,120]) b.beam([u,-2,-1034.75],[u,.39,-1031.2],.29,concrete)
  b.box(157,-2.77,-1035.85,14.5,5.22,.86,iron,undefined,true)
  b.face([150,-2.67,-1035.35],[164,-2.67,-1035.35],[164,2.36,-1035.35],[150,2.36,-1035.35],
    [.77,.68,.61],mill,.67)
  for(let i=0;i<8;i++){
    const x=92+i*11.6
    const wall=x<132?-1034.8:-1036.1
    b.box(x,-2.63,(wall-1031)/2,.33,.39,-1031-wall,concrete,undefined,true)
    b.beam([x,-4.6,wall],[x,-2.52,-1031.16],.23,iron)
    if(i===3||i===4) b.box(x,asphalt,-1032,.35,8.32,.35,iron)
  }
  for(const z of [-1032.7,-1031.8]) {
    b.beam([92,-1.97,z],[173,-1.97,z],.55,z===-1031.8?zinc:amber)
    b.beam([92,-1.71,z+.23],[173,-1.71,z+.23],.08,[.23,.132,.061])
  }
  const orange: RGB=[.216,.065,.014]
  for(const x of [80,132]){
    b.box(x,asphalt,-966,.61,.23,26.5,concrete)
    for(const sign of [-1,1]) {
      b.box(x,asphalt+.23,-966+sign*4,1.38,1.1,3.3,iron)
      b.beam([x,asphalt+1,-966+sign*4],[x,5.8,-966+sign*.74],.98,orange,1.32,.29)
      b.box(x,asphalt+1.33,-966+sign*4,1.51,.19,3.42,amber)
    }
    b.box(x,1,-966,1.01,.55,5.05,zinc,undefined,true)
    b.box(x,5.6,-966,1.36,2.9,3.28,concrete,undefined,true)
    b.box(x,8.5,-966,.16,.61,.17,iron)
    lights.beacon(x,9.16,-966,x*.57)
  }
  b.box(106,5.6,-966,56,2.6,2.7,orange,undefined,true)
  for(const y of [5.51,8.13]) b.box(106,y,-966,57,.23,3.2,zinc,undefined,true)
  for(let x=84;x<=128;x+=4) b.box(x,5.72,-964.61,.122,2.43,.21,dye(orange,.58))
  for(let k=0;k<3;k++) {
    const x=112+k*1.32
    b.beam([x,5.98,-964.51],[x+1.11,7.86,-964.51],.7,dye(zinc,2.7),.22)
  }
  b.box(86,2.43,-964.83,3.92,3.03,3.26,iron,undefined,true)
  b.box(86,3.26,-964.83,4.07,1.86,3.39,[.062,.119,.131],undefined,true)
  b.box(86,5.1,-964.83,4.55,.39,3.97,dye(orange,.87),undefined,true)
  for(const u of [84.12,86,87.88])b.box(u,3.24,-963.12,.13,1.94,.16,zinc)
  b.box(86,2.65,-963.12,3.71,.18,.16,amber)
  for(const x of [83,104,129]){
    b.box(x,5.23,-964.6,1.5,.33,.66,iron,undefined,true)
    lights.lamp([x,5.17,-964.08],sodium,2.1,2.74)
  }
  b.box(102,8.35,-966,6,1.25,2.5,iron)
  for(const k of [-1,1]){
    for(const dir of [-1,1]) b.beam([102+k*2.43,5.64,-966+dir*.78],[102+k*3.64,-1.72,-966+dir*.71],.1,zinc)
    b.box(102+k*5.6,-2.45,-966,.51,.81,2.47,iron,undefined,true)
  }
  b.box(102,-2.16,-966,11.47,.65,1.7,amber,undefined,true)
}

export function foundry(lights: Lamps, material: T.Material, trucks: T.Vector2) {
  const b=new Block()
  // Leave out the footprints of the adjoining sheds. All sections use
  // the same world-space apron paint, including the moving light pools.
  const {x,z,w,d}=apron
  const pave=(l:number,r:number,n:number,f:number)=>{
    b.face([l,asphalt,f],[r,asphalt,f],[r,asphalt,n],[l,asphalt,n],[1,1,1],floor(l,r,n,f))
  }
  pave(x,38.2,z,-1030)
  pave(61,92.3,z,-1034.66)
  pave(128.1,x+w,z,-1034.66)
  pave(61,x+w,-1034.66,-1030)
  pave(x,x+w,-1030,-1003.32)
  pave(x,39.6,-1003.32,-971)
  pave(39.6,71,-1003.32,-998.5)
  pave(39.6,71,-979.5,-971)
  pave(71,244.24,-1003.32,-971)
  pave(x,x+w,-971,-945.4)
  pave(x,256,-945.4,z+d)
  // The cross street returns behind the two stacks, between the crane
  // apron and the maintenance rack already on the south side of the mill.
  b.face([18,asphalt,-923],[218,asphalt,-923],[218,asphalt,-940],[18,asphalt,-940],
    [.91,.89,.93],access(0,200,4,21))
  for (const u of [65,166]) {
    b.box(u,asphalt,-923.6,.26,8.72,.24,iron)
    b.box(u,asphalt+8.47,-925.84,.46,.33,4.77,concrete,undefined,true)
    b.box(u,asphalt+8.3,-927.29,.62,.17,1.81,dye(sodium,1.52),undefined,true)
    lights.lamp([u,asphalt+8.2,-927.36],sodium,2.41,3.79)
  }
  for(let i=0; i<bays.length; i++) dock(b,i)
  stores(b)
  dispatch(b,lights)
  for(const [i,[x,z]] of floods.entries()) {
    const h=i===1?15.25:10.56, colour=i%2?arc:sodium
    b.box(x,YARD,z,.33,h,.31,iron)
    b.box(x,YARD,z,.73,1.53,.71,concrete)
    b.box(x,YARD+h,z,3.68,.46,.83,iron,undefined,true)
    for (const k of [-1,1]) {
      b.box(x+k,YARD+h-.1,z+.41,1.24,.36,.36,dye(colour,2.8))
      lights.lamp([x+k,YARD+h,z+.69],colour,1.76,2.8)
    }
  }
  const traffic=new T.InstancedMesh(van().finish(),material,4)
  traffic.name='Foundry shift vans'
  const matrix=new T.Matrix4()
  for (const i of [1,3]) {
    const [x,z]=bays[i]
    traffic.setMatrixAt(i===1?2:3,matrix.makeRotationY(-Math.PI/2).setPosition(x,asphalt,z+7.78))
  }
  traffic.instanceMatrix.setUsage(T.DynamicDrawUsage)
  traffic.boundingSphere=new T.Sphere(new T.Vector3(150,asphalt+1.8,lane),116)
  let lastTime=NaN
  function update(seconds:number) {
    if(seconds===lastTime)return
    lastTime=seconds
    trucks.set(41+(45+seconds*8.85)%218,259-(69+seconds*7.41)%218)
    traffic.setMatrixAt(0,matrix.makeTranslation(trucks.x,asphalt,lane-1.95))
    traffic.setMatrixAt(1,matrix.makeRotationY(Math.PI).setPosition(trucks.y,asphalt,lane+1.95))
    traffic.instanceMatrix.needsUpdate=true
  }
  return {b,traffic,update}
}
