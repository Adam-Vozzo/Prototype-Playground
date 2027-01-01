import { black, brass, cross, graphic, iron, ivory, paint, plus, red, rubber, safety, steel, sub, tau, times, unit, zinc } from './model.ts'
import type { Finish, Frame, V } from './model.ts'

const lead=steel(0x414645)
const oxblood=paint(0x983223)
const oldWhite=paint(0xb0aa93)

/** An in-plane sweep with a tangent at each end. Adjacent sections share
 * rings, so the outside of a tight bend has no daylight between segments. */
export function sweep(b:Frame,points:V[],radius:number,m:Finish,sides=8) {
  let normal:V=Math.abs(points[1][2]-points[0][2])>.01?[1,0,0]:[0,0,1]
  const rings=points.map((p,i)=>{
    const a=points[i?i-1:0],c=points[Math.min(points.length-1,i+1)]
    const tangent=unit(sub(c,a))
    const side=unit(cross(normal,tangent))
    normal=unit(cross(tangent,side))
    const ring:{point:V;normal:V}[]=[]
    for(let k=0;k<sides;k++){
      const theta=k*tau/sides
      const radial=plus(times(side,Math.sin(theta)),times(normal,Math.cos(theta)))
      ring.push({point:plus(p,times(radial,radius)),normal:b.dir(radial)})
    }
    return ring
  })
  for(let i=1;i<rings.length;i++)for(let j=0;j<sides;j++){
    const a=rings[i-1],c=rings[i],k=(j+1)%sides
    b.face(a[j].point,c[j].point,c[k].point,a[k].point,m,
      [a[j].normal,c[j].normal,c[k].normal,a[k].normal])
  }
}

function header(b:Frame,z:number) {
  const gang=b.at(0,0,z)
  // Drain, sprinklers, and the smaller air feed on common threaded supports.
  for(const [y,d,r,col] of [[3.56,-.272,.118,lead],[3.51,.013,.071,oxblood],[3.478,.21,.039,oldWhite]] as const){
    gang.tube([-10,y,d],[10,y,d],r,col,12,r,false)
    for(const x of [-8.3,-4.7,-1.27,2.57,6.1,9.14]){
      gang.tube([x-.06,y,d],[x+.06,y,d],r+.016,iron,10)
      gang.tube([x-.033,y,d],[x-.018,y,d],r+.021,zinc,8,r+.021,false)
    }
  }
  for(let i=0;i<7;i++){
    const x=-9.12+i*3.04
    gang.box(x,3.379,-.035,.072,.05,.888,iron)
    for(const d of [-.442,.362]){
      gang.tube([x,3.35,d],[x,4.36,d],.012,zinc,5,.012,false)
      gang.box(x,3.36,d,.05,.034,.046,lead)
      gang.box(x,4.313,d,.116,.052,.086,lead)
    }
  }
}

function airDuct(b:Frame) {
  const panel=steel(0x727a7a)
  b.box(-5.38,3.24,0,.71,.425,19.92,panel)
  for(let i=0;i<12;i++){
    const z=-9.74+i*1.74
    b.box(-5.38,3.208,z,.787,.475,.057,lead)
    b.box(-5.38,3.195,z,.8,.062,.016,zinc)
    if(i%2===0)for(const x of [-5.779,-4.98]) {
      b.box(x,3.232,z,.034,1.128,.051,iron)
    }
    if(i===3||i===7||i===9){
      b.box(-5.38,3.194,z+.812,.542,.055,1.2,iron)
      for(let j=0;j<11;j++) b.box(-5.38,3.168,z+.283+j*.104,.51,.031,.069,panel)
    }
  }
}

function rail(b:Frame,x:number) {
  const grey=steel(0x434e53)
  for(const y of [3.337,3.591])b.box(x,y,0,.23,.03,12.52,grey)
  b.box(x,3.362,0,.034,.233,12.5,lead)
  for(const z of [-6.15,0,6.15]){
    b.box(x,3.616,z,.146,.19,.148,grey)
    for(const dx of [-1,1]) {
      b.beam([x,3.63,z],[x+dx*.41,3.81,z],.064,.055,iron)
      b.box(x+dx*.41,3.779,z,.169,.04,.164,iron)
    }
  }
  for(let z=-5.84;z<6;z+=1.5)b.box(x,3.362,z,.18,.229,.019,grey)
}

function crane(b:Frame) {
  rail(b,-2.9)
  rail(b,2.9)
  const bridge=b.at(0,0,-3.62)
  const girder=paint(0xb87a24)
  bridge.box(0,3.136,0,6.06,.181,.135,girder)
  bridge.box(0,3.128,0,6.1,.023,.225,iron)
  for(const s of [-1,1]) {
    bridge.box(2.9*s,3.282,0,.35,.046,.52,iron)
    for(const z of [-.164,.164]){
      bridge.tube([2.9*s-.158,3.398,z],[2.9*s+.158,3.398,z],.063,lead,10)
      bridge.tube([2.9*s+.164,3.398,z],[2.9*s+.188,3.398,z],.033,brass,8)
    }
    bridge.box(2.9*s,3.25,0,.379,.157,.152,girder)
  }
  // Festoon cable, trolley housing and the hook in its parked cradle.
  const line:V[]=[]
  for(let i=0;i<=56;i++) {
    const u=i/56
    line.push([-2.89+u*5.12,3.304-.128*Math.abs(Math.sin(u*Math.PI*7)),.17])
  }
  bridge.cable(line,.014,rubber,5)
  bridge.box(2.192,3.071,0,.58,.239,.385,red)
  bridge.tube([2.19,3.166,.154],[2.19,3.166,.317],.102,iron,12)
  bridge.tube([2.19,3.166,.313],[2.19,3.166,.34],.073,zinc,12)
  bridge.front(-.91,3.167,.073,.75,.123,graphic(8))
  for(const x of [-2.62,-1.394,.92,1.71])bridge.box(x,3.153,.079,.028,.152,.021,lead)
}

function cableTray(b:Frame) {
  for(const x of [5.82,6.44])b.box(x,3.286,0,.036,.107,20,iron)
  for(let j=0;j<43;j++)b.box(6.13,3.301,-9.84+j*.467,.59,.036,.059,lead)
  for(let j=0;j<4;j++){
    const x=5.922+j*.135
    b.tube([x,3.36,-9.93],[x,3.36,9.93],j===1?.043:.023,j===3?oxblood:black,6,.023,false)
  }
  for(const z of [-9.1,-5.44,-1.55,2.51,6.63,9.16]){
    b.box(6.13,3.245,z,.786,.053,.074,zinc)
    for(const x of [5.76,6.5])b.box(x,3.234,z,.025,1.125,.019,zinc)
  }
}

export function utilities(b:Frame) {
  const roof=b.part('top',9)
  header(roof,-7.83)
  header(roof,7.64)
  airDuct(roof)
  cableTray(roof)
  crane(roof)
  // The fittings closest to the camera hang from a short conduit run.
  for(const s of [-1,1]) {
    const x=1.91*s
    roof.tube([x,3.745,-6.18],[x,3.745,6.18],.028,steel(0x626559),7,.028,false)
    for(const z of [-2.4,-.54,.54,2.4]) {
      roof.box(x,3.692,z,.121,.086,.113,iron)
      roof.cable([[x,3.737,z],[x-.077,3.638,z],[x-.09,3.416,z+.09],[x,3.27,z+.143]],.013,black)
    }
  }
  // Power distribution on the north beam and rainwater return beside the ramp.
  const north=b.at(0,0,-10).part('shell',12)
  for(const [y,r,m] of [[3.63,.041,iron],[3.48,.066,oxblood],[3.328,.034,zinc]] as const){
    north.tube([-9.97,y,.74],[9.97,y,.74],r,m,9,r,false)
    for(let x=-9.82;x<10;x+=2.17)north.tube([x,y,.74],[x+.078,y,.74],r+.013,lead,8)
  }
  for(const x of [-8.39,-4.84,-2.25,.27,3.84,6.23,9.31]) {
    north.box(x,3.247,.771,.047,.523,.041,iron)
    north.box(x,3.682,.384,.046,.073,.804,lead)
  }
  north.tube([-3.753,.018,.245],[-3.753,3.527,.245],.077,oxblood,10)
  for(const y of [.083,.831,1.795,2.12,3.12]){
    north.box(-3.753,y,.109,.118,.066,.235,zinc)
    north.tube([-3.753,y,.245],[-3.753,y+.077,.245],.093,lead,10)
  }
  north.tube([-3.753,1.963,.264],[-3.753,1.963,.458],.037,brass,8)
  for(let i=0;i<8;i++){
    const p=(j:number):V=>[-3.753+Math.cos(j*tau/8)*.124,1.963+Math.sin(j*tau/8)*.124,.458]
    north.tube(p(i),p(i+1),.012,red,6,.012,false)
    if(i%2===0)north.tube([-3.753,1.963,.458],p(i),.01,red,5,.01,false)
  }
  for(const s of [-1,1]) {
    const edge=b.at(s*10,0,0,-s*Math.PI/2).part('shell',9)
    for(let j=0;j<3;j++)edge.tube([-10,2.653+.095*j,.653],[10,2.653+.095*j,.653],.033,[oldWhite,lead,oxblood][j],8,.033,false)
    for(const x of [-8.88,-6.15,-4.22,-1.95,0,2.08,4.12,6.15,8.66]){
      edge.box(x,2.562,.334,.062,.05,.718,iron)
      edge.box(x,2.603,.691,.032,.327,.043,zinc)
    }
  }
}

export function signalBox(b:Frame) {
  b.box(0,1.157,.11,.52,.76,.22,oldWhite)
  b.box(0,1.177,.235,.488,.707,.038,ivory)
  b.front(0,1.557,.258,.298,.198,graphic(9))
  b.box(.173,1.285,.278,.048,.169,.047,black)
  for(let i=0;i<3;i++)b.tube([-.14+i*.095,1.355,.253],[-.14+i*.095,1.355,.298],.026,i===0?red:safety,7)
  for(const x of [-.131,-.038,.056]){
    b.tube([x,1.904,.105],[x,2.621,.105],.026,zinc,7,.026,false)
    b.tube([x,1.924,.105],[x,1.99,.105],.032,iron)
  }
}
