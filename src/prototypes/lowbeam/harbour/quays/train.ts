import * as T from 'three'
import { Block, type Skin } from '../geometry'
import { dye, type RGB, type V } from '../surfaces'
import { arc } from '../water'
import { cab, cabFitting, carriage, gangway } from './paint'
import { timetable, type marketLine } from './line'

const {pitch,coaches,spacing,speed,phase}=timetable
const black: RGB=[.004,.008,.011], nickel: RGB=[.093,.127,.14]
const enamel: RGB=[.025,.068,.075], grey: RGB=[.036,.047,.053]

type Rim = [V,V,V,V]

// Both end treatments live in the shared mesh. Mark every face, including
// the bevels, so only the fitted end of each coach survives instancing.
function coachEnd(b:Block, k:number) {
  function rim(x:number, half:number, low:number, high:number, z=0): Rim {
    const l=z+k*half, r=z-k*half
    return [[k*x,low,l],[k*x,low,r],[k*x,high,r],[k*x,high,l]]
  }
  function sleeve(a:Rim, c:Rim, colour:RGB, skin:Skin) {
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      b.face(a[i],a[j],c[j],c[i],i===0?dye(colour,.5):i===2?dye(colour,1.3):colour,skin)
    }
  }
  b.face(...rim(8.85,1.29,.93,3.52),[.9,1,1],cab)
  for(const z of [-.94,.94]){
    const socket=rim(8.91,.29,1.26,1.65,z)
    const lens=rim(8.92,.235,1.32,1.55,z)
    sleeve(rim(8.85,.3,1.25,1.66,z),socket,black,cabFitting)
    sleeve(socket,lens,black,cabFitting)
    b.face(...lens,k>0?dye(arc,7.6):[4.5,.04,.009],cabFitting)
  }

  // The recessed rubber folds bridge the 570 mm between end sheets.
  // The last fold laps its neighbour as the bogies turn under the cars.
  b.face(...rim(8.84,1.32,1.1,3.52),[.016,.025,.03],gangway,.55)
  const flange=rim(8.84,.78,1.1,3.34)
  const root=rim(8.91,.64,1.14,3.21)
  const rib=rim(9.01,.74,1.08,3.31)
  sleeve(flange,root,grey,gangway)
  sleeve(root,rib,black,gangway)
  sleeve(rib,rim(pitch*.5+.05,.61,1.14,3.2),[.012,.018,.022],gangway)

  // A cast socket around the drawbar, seated against the underframe.
  sleeve(rim(8.84,.43,.4,.84),rim(9.04,.34,.45,.74),grey,gangway)
}

function coach() {
  // Local X runs from the tail to the front. The wheels ride on y=0.
  const b=new Block()
  const panels=carriage()
  b.box(0,.71,0,17.69,.19,2.72,grey,undefined,true)
  b.box(0,3.52,0,17.46,.32,2.32,nickel)
  b.box(0,.24,0,8.38,.56,2.13,black)
  b.box(0,.45,0,pitch+.06,.29,.68,black,undefined,true)
  for(const k of [-1,1]){
    b.box(k*5.96,.07,0,3.31,.74,2.03,black)
    b.box(k*5.96,.23,0,3.14,.36,2.21,grey)
    b.box(k*4.92,3.84,0,4.12,.24,1.93,grey)
    b.box(k*4.92,4.075,0,4.23,.082,2.01,nickel)
    b.box(k*8.65,.87,0,.36,2.66,2.66,nickel)
    const l=-8.68*k,r=8.68*k
    for(const {from,to,skin} of panels){
      const a=from*(r-l), c=to*(r-l), z=k*1.402
      b.face([a,.9,z],[c,.9,z],[c,3.52,z],[a,3.52,z],[.89,.92,.86],skin,.72)
    }
    b.face([l,3.52,k*1.402],[r,3.52,k*1.402],[r,3.84,k*1.154],[l,3.84,k*1.154],nickel)
    b.box(0,.81,k*1.357,17.5,.11,.11,enamel)
    b.box(0,3.43,k*1.411,17.32,.085,.085,dye(nickel,1.4))
    b.box(k*8.78,.82,0,.22,.29,2.63,enamel,undefined,true)
    coachEnd(b,k)
  }
  return b.finish()
}

export function commuter(line: ReturnType<typeof marketLine>, material: T.Material) {
  const body=coach()
  const trains=Array.from({length:2},(_,i)=>{
    const mesh=new T.InstancedMesh(body,material,coaches)
    mesh.name='Market commuter '+(i+1)
    mesh.boundingSphere=new T.Sphere(new T.Vector3(),pitch*coaches*.5+3)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    return mesh
  })
  const front=new T.Vector3(), back=new T.Vector3(), axis=new T.Vector3()
  const up=new T.Vector3(), side=new T.Vector3(), pose=new T.Matrix4()
  const hidden=new T.Matrix4().makeScale(0,0,0)
  const open=(cell:T.Mesh)=>cell.visible
  const lastTime=trains.map(()=>NaN)
  function update(seconds:number, range?:T.Sphere) {
    const active=line.cells.some(open)
    for(let i=0;i<trains.length;i++){
      const train=trains[i]
      // Each consist follows the same timetable at a fixed distance. Rolling
      // over the clock only replaces cars hidden inside the two sheds.
      const head=(seconds*speed+phase+line.lead+i*spacing)%(2*spacing)
      train.visible=active&&head>=18&&head<=line.length-18+pitch*(coaches-1)
      if(!train.visible)continue
      line.sample(head-.5*pitch*(coaches-1),train.boundingSphere!.center)
      if(range&&!range.intersectsSphere(train.boundingSphere!)){
        train.visible=false
        continue
      }
      // A paused replay still needs a visibility test if the eye moves.
      if(lastTime[i]===seconds)continue
      lastTime[i]=seconds
      for(let j=0;j<coaches;j++){
        const d=head-j*pitch
        if(d<18||d>line.length-18) {
          train.setMatrixAt(j,hidden)
          continue
        }
        // Fit each rigid carriage to the positions of both wheelsets.
        line.sample(d+5.96,front)
        line.sample(d-5.96,back)
        axis.subVectors(front,back).normalize()
        side.set(-axis.z,0,axis.x).normalize()
        up.crossVectors(side,axis)
        pose.makeBasis(axis,up,side).setPosition(front.lerp(back,.5))
        train.setMatrixAt(j,pose)
      }
      train.instanceMatrix.needsUpdate=true
    }
  }
  return {trains,update,dispose(){ for(const train of trains)train.dispose() }}
}
