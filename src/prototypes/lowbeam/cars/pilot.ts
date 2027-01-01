import { Bone, Float32BufferAttribute, Group, Matrix4, Quaternion, Skeleton, SkinnedMesh, Uint8BufferAttribute, Vector3 } from 'three'
import { column, hub } from './steering'
import { Batch, lerp, mid, sides, step, tau } from './loft'
import type { P } from './loft'
import type { Finishes } from './finishes'

// The shoulder belts disappear behind the bucket. The column and rim
// share a pivot with the two articulated arms and rotating wheel spokes.
const cx=hub.x
const navy=0x2d394b
const rubber=0x151c27
const cream=0xd5caad
const rust=0x98412d
type Ring=[height:number,width:number,front:number,back:number]
const rings:Ring[]=[
  [.968,.06,.044,.209],[.977,.076,-.003,.233],[.991,.087,-.011,.25],[1.032,.103,-.008,.282],
  [1.074,.113,.002,.298],[1.115,.117,.011,.298],[1.156,.113,.02,.289],
  [1.189,.102,.039,.273],[1.214,.078,.07,.248],[1.232,.045,.108,.209],
  [1.239,.0001,.157,.1572],
]
function contour(rows:Ring[],y:number,a:number,out=0):P{
  let i=0
  while(i+2<rows.length&&y>rows[i+1][0])i++
  const p=rows[i],q=rows[i+1]
  const t=(y-p[0])/(q[0]-p[0])
  const f=lerp(p[2],q[2],t),b=lerp(p[3],q[3],t)
  return [cx+Math.sin(a)*(lerp(p[1],q[1],t)+out),y,(f+b)/2-Math.cos(a)*((b-f)/2+out)]
}

function helmet(batch:Batch){
  const crown=(u:number,v:number,out=0)=>contour(rings,rings[Math.round(v*(rings.length-1))][0],u,out)
  batch.skin(24,rings.length-1,(u,v)=>crown((u-.5)*tau,v),0x485668)
  // Two constant-width offsets continue over the crown in a single strip.
  const band=(centre:number,width:number,color:number)=>{
    const top=rings.length-2, start=3
    const span=(top-start+1)*2
    batch.skin(2,span,(u,v)=>{
      const x=centre+width*(u-.5)
      const i=start+Math.round(Math.min(v,1-v)*span)
      if (i>top)return [cx+x,1.242-.007*(x/.045)**2,.157]
      const [y,r]=rings[i]
      const a=Math.asin(x/r)
      return contour(rings,y,v<.5?a:Math.PI-a,.003)
    },color)
  }
  band(.036,.015,cream)
  band(.022,.005,rust)
  batch.skin(16,1,(u,v)=>contour(rings,1.038+.017*Math.sin(u*Math.PI)+.013*v,1.23+u*(tau-2.46),.003),cream)
  const pane=(u:number,v:number,inset:number)=>{
    const q=(2*u-1)*(1-inset)
    const h=.5+(v-.5)*(1-1.54*inset)
    const span=1.512*(1-.136*(2*h-1)**4)
    return contour(rings,1.07+.087*h+q*q*(.026-.028*h),q*span,.005+inset*.053)
  }
  batch.skin(18,6,(u,v)=>pane(u,v,0),0x0b1019)
  batch.skin(18,6,(u,v)=>pane(u,v,.076),0x192b3e)
  batch.skin(6,3,(u,v)=>contour(rings,.982+.051*v,(2*u-1)*(.486-.17*v),.009),rubber)
  for(const y of [1.001,1.014])
    batch.skin(4,1,(u,v)=>contour(rings,y+.004*v,(2*u-1)*.249,.011),0x526074)
  for(const s of sides){
    const pivot:P=[cx+s*.119,1.121,.142]
    batch.rod(pivot,[cx+s*.124,pivot[1],pivot[2]],.017,rubber,10)
    batch.skin(10,1,(u,v)=>[cx+s*.124,pivot[1]+v*.016*Math.sin(tau*u),pivot[2]+v*.016*Math.cos(tau*u)],0xb17b4e)
    batch.skin(8,1,(u,v)=>[cx+s*.125,pivot[1]+v*.007*Math.sin(tau*u),pivot[2]+v*.007*Math.cos(tau*u)],rubber)
  }
}

// A low camera through the side glass sees the bent knees below the
// steering rim. Keep the thighs seated and the shins down in the footwell.
function trousers(batch:Batch,s:number){
  const rows=[
    [.068,.517,.192,.084,.073],[.082,.512,.077,.082,.081],
    [.094,.523,-.057,.077,.079],[.109,.544,-.18,.073,.07],
    [.108,.532,-.239,.071,.063],[.103,.49,-.297,.061,.059],
    [.09,.353,-.407,.05,.049],[.091,.302,-.474,.044,.04],
  ]
  const last=rows.length-1
  batch.skin(9,last,(u,v)=>{
    const i=Math.round(last*v),[x,y,z,w,h]=rows[i]
    const a=rows[Math.max(0,i-1)],b=rows[Math.min(last,i+1)]
    const dy=b[1]-a[1],dz=b[2]-a[2]
    const r=Math.cos(u*tau)*h/Math.hypot(dy,dz)
    return [cx+s*x+Math.sin(u*tau)*w,y-dz*r,z+dy*r]
  },0x202937)
}

const torso:Ring[]=[
  [.463,.146,.042,.299],[.548,.161,.019,.294],[.625,.146,.057,.3],
  [.716,.151,.076,.322],[.84,.172,.057,.31],[.89,.181,.06,.295],
  [.927,.174,.077,.279],[.954,.126,.099,.244],[.969,.081,.106,.219],
  [1.002,.066,.104,.209],
]
function jacket(batch:Batch) {
  batch.skin(16,torso.length-1,(u,v)=>contour(torso,torso[Math.round(v*(torso.length-1))][0],tau*u),navy)
  batch.skin(14,2,(u,v)=>contour(torso,.949+v*.029,tau*u,.007),rubber)
  for(const side of sides) {
    trousers(batch,side)
    const belt=(u:number,v:number)=>contour(torso,.556+.397*v,side*(.38+.275*v**5+.27*u),.006)
    batch.skin(2,6,belt,rust)
    batch.skin(2,6,(u,v)=>{
      const p=belt(u,1)
      return [lerp(p[0],cx+side*(.071+.034*u),v),.953+.015*Math.sin(v*Math.PI)+.036*v**3,lerp(p[2],.38,v)]
    },rust)
  }
}

// Intersect two spheres centred on the shoulder and wrist. A pole vector
// keeps the elbow out of the torso during the return stroke. The jacket
// uses one identity joint and three independent transforms per arm.
const shoulderToElbow=.291,elbowToWrist=.273
type Skin=(until:number,joint:number,second?:number,amount?:number)=>void

function arm(side:number,bones:Bone[],rest:Vector3,lock:number,wheel:Vector3) {
  const index=bones.length
  const upper=new Bone(),fore=new Bone(),glove=new Bone()
  for(const b of [upper,fore,glove])b.matrixAutoUpdate=false
  bones.push(upper,fore,glove)
  const shoulder=new Vector3(cx+side*.159,.916,.174)
  const direction=new Vector3(),pole=new Vector3(),elbow=new Vector3()
  function solve(wrist:Vector3) {
    direction.subVectors(wrist,shoulder)
    const d=direction.length()
    direction.multiplyScalar(1/d)
    const along=(shoulderToElbow**2-elbowToWrist**2+d*d)/(2*d)
    pole.set(.47*side,-1,0)
    pole.addScaledVector(direction,-pole.dot(direction)).normalize()
    elbow.copy(shoulder).addScaledVector(direction,along)
      .addScaledVector(pole,Math.sqrt(Math.max(0,shoulderToElbow**2-along*along)))
  }
  solve(rest)
  const bind=elbow.clone()
  const above=bind.clone().sub(shoulder).normalize()
  const below=rest.clone().sub(bind).normalize()
  const wrist=new Vector3(),q=new Quaternion(),v=new Vector3()
  function anchor(b:Bone,p:Vector3,target:Vector3){
    b.matrix.setPosition(v.copy(p).applyMatrix4(b.matrix).negate().add(target))
    b.matrixWorldNeedsUpdate=true
  }
  function set(angle:number) {
    // On a deep bend, let the inside hand slide back up the leather
    // before the outside hand returns. Each wrist stays on the rim.
    const magnitude=Math.abs(angle)/lock
    // The hatchback's short steering travel never needs a regrip.
    // Both hands stay planted through high-speed corrections.
    const slide=lock<1.5?0:angle*side>0?step(.401,.598,magnitude):step(.629,.91,magnitude)
    const spin=angle-Math.sign(angle)*lock*.606*slide
    glove.matrix.makeRotationAxis(column,-spin)
    anchor(glove,wheel,wheel)
    wrist.copy(rest).applyMatrix4(glove.matrix)
    solve(wrist)
    q.setFromUnitVectors(above,direction.subVectors(elbow,shoulder).normalize())
    upper.matrix.makeRotationFromQuaternion(q)
    anchor(upper,shoulder,shoulder)
    q.setFromUnitVectors(below,direction.subVectors(wrist,elbow).normalize())
    fore.matrix.makeRotationFromQuaternion(q)
    anchor(fore,bind,elbow)
  }
  return {index,shoulder,elbow:bind,set}
}

function sleeve(batch:Batch,s:number,wrist:Vector3,armature:ReturnType<typeof arm>,skin:Skin) {
  const {index,shoulder,elbow}=armature
  const upperAt=(k:number)=>shoulder.clone().lerp(elbow,k)
  const lowerAt=(k:number)=>elbow.clone().lerp(wrist,k)
  const cuff=wrist.clone().sub(elbow).normalize()
  const centres=[
    shoulder.clone().add(new Vector3(-s*.048,.01,.043)),
    shoulder.clone().add(new Vector3(-s*.022,.013,.031)),
    shoulder,upperAt(.16),upperAt(.65),upperAt(.89),upperAt(.986).lerp(lowerAt(.022),.5),
    lowerAt(.124),lowerAt(.38),lowerAt(.78),lowerAt(.871),wrist,
    wrist.clone().addScaledVector(cuff,.009),wrist.clone().addScaledVector(cuff,.011),
  ]
  const widths=[.023,.047,.061,.069,.061,.055,.05,.055,.053,.044,.044,.042,.04,.029]
  const frames=centres.map((_,i)=>{
    const tangent=centres[Math.min(centres.length-1,i+1)].clone().sub(centres[Math.max(0,i-1)]).normalize()
    const r=tangent.clone().cross(new Vector3(0,1,0)).normalize()
    return [r,tangent.clone().cross(r)]
  })
  const at=(u:number,i:number,extra=0):P=>{
    const [r,b]=frames[i],radius=widths[i]+extra
    return centres[i].clone().addScaledVector(r,Math.cos(tau*u)*radius)
      .addScaledVector(b,Math.sin(tau*u)*radius).toArray() as P
  }
  const start=batch.vertexCount
  batch.skin(10,centres.length-1,(u,v)=>at(u,Math.round(v*(centres.length-1))),navy)
  const lower=index+1,palm=index+2
  skin(start+11,0)
  skin(start+22,0,index,.31)
  skin(start+33,0,index,.69)
  skin(start+55,index)
  skin(start+66,index,lower,.12)
  skin(start+77,index,lower,.5)
  skin(start+88,index,lower,.88)
  skin(start+121,lower)
  skin(start+132,lower,palm,.36)
  skin(batch.vertexCount,lower,palm,.74)
  batch.skin(10,1,(u,v)=>at(u,9+v,.002),rust)
  batch.skin(10,1,(u,v)=>mid(at(u,8,.0015),at(u,9,.0015),.915+.085*v),cream)
  skin(batch.vertexCount,lower)
}

function grip(batch:Batch,s:number,bones:Bone[],skin:Skin,lock:number,wheel:Vector3,radius:number) {
  const c=Math.cos(.246),h=Math.sin(.246)
  const outward=new Vector3(s*c,column.z*h,-column.y*h)
  const centre=wheel.clone().addScaledVector(outward,radius)
  const up=new Vector3(-s*h,column.z*c,-column.y*c)
  const front=column.clone().negate()
  const point=(x:number,y:number,z:number)=>centre.clone().addScaledVector(outward,x-y*y/(2*radius))
    .addScaledVector(up,y).addScaledVector(front,z)
  const p=(x:number,y:number,z:number)=>point(x,y,z).toArray() as P
  const wrist=point(.024,0,-.071)
  const rig=arm(s,bones,wrist,lock,wheel)
  sleeve(batch,s,wrist,rig,skin)
  // The padded palm rolls around the rim onto four bent fingers. Recess the
  // outer knuckles slightly to follow the wheel's curvature at the fingertips.
  const palm=[
    [.024,-.082,.024,.029],[.023,-.059,.029,.033],[.026,-.037,.029,.044],
    [.031,-.016,.018,.044],[.032,.008,.013,.042],
  ]
  const leather=(u:number,v:number,lift=0)=>{
    const [x,z,width,height]=palm[Math.round(v*4)]
    return p(x+Math.cos(tau*u)*width+lift,Math.sin(tau*u)*height,z)
  }
  batch.skin(10,4,leather,0x303643)
  for(let f=0;f<4;f++){
    batch.skin(6,6,(u,v)=>{
      const theta=.065+(2.8-.12*Math.abs(f-2))*Math.min(v*1.12,1)
      const pad=v===1?.001:.012*(1-.17*v)
      const r=.029+pad*Math.cos(tau*u)
      return p(r*Math.cos(theta),(f-1.5)*.021+pad*Math.sin(tau*u),r*Math.sin(theta))
    },f===3?0x434c5d:0x262e3d)
  }
  batch.skin(7,5,(u,v)=>{
    const theta=.94+1.82*v,pad=v===1?.001:.017*(1-.36*v),rad=.029+pad*Math.cos(tau*u)
    return p(.006+rad*Math.cos(theta),.018+.028*v+pad*Math.sin(tau*u),-.007-rad*Math.sin(theta))
  },0x353e4c)
  // Leather reinforcement over the knuckles.
  for(const k of [-1,0,1]){
    batch.skin(1,2,(u,v)=>{
      const a=.736*k+.334*(v-.5)
      const edge=(t:number)=>mid(leather(0,t,.001),leather(Math.sign(a)*.1,t,.001),Math.abs(a))
      return mid(edge(.25),edge(.5),.24+.76*u)
    },cream)
  }
  skin(batch.vertexCount,rig.index+2)
  return rig
}

export function pilot(root:Group,finishes:Finishes,lock:number,centre:Vector3,radius:number) {
  const group=new Group()
  group.name='Driver'
  root.add(group)
  const head=new Batch(finishes.materials.trim,'Helmet')
  helmet(head)
  const pivot=new Group()
  const cap=head.flush(pivot)!
  pivot.position.set(cx,.957,.163)
  cap.position.copy(pivot.position).multiplyScalar(-1)
  group.add(pivot)
  const fabric=new Batch(finishes.materials.black,'Suit and gloves')
  const bones=[new Bone()]
  const indices:number[]=[],weights:number[]=[]
  const skin:Skin=(until,joint,second=0,amount=0)=>{
    while(indices.length<until*4){
      indices.push(joint,second,0,0)
      weights.push(1-amount,amount,0,0)
    }
  }
  jacket(fabric)
  skin(fabric.vertexCount,0)
  // Solve the arms in suit space. Changing the column reach leaves the
  // shoulders against the seat and the helmet in the same sightline.
  const wheel=centre.clone().sub(root.position).divideScalar(root.scale.x)
  const gripRadius=radius/root.scale.x
  const left=grip(fabric,-1,bones,skin,lock,wheel,gripRadius)
  const right=grip(fabric,1,bones,skin,lock,wheel,gripRadius)
  const geometry=fabric.geometry()
  geometry.setAttribute('skinIndex',new Uint8BufferAttribute(indices,4))
  geometry.setAttribute('skinWeight',new Float32BufferAttribute(weights,4))
  const body=new SkinnedMesh(geometry,fabric.finish)
  body.name=fabric.name
  body.add(...bones)
  body.bind(new Skeleton(bones),new Matrix4())
  body.boundingSphere=geometry.boundingSphere!.clone()
  body.boundingSphere.radius+=.263
  group.add(body)
  let previous=0
  group.visible=false
  function setDriver(visible:boolean) {
    group.visible=visible
  }
  function update(turn:number,angle:number,pitch:number,lookRad?:number) {
    if(!group.visible)return
    // Steering and the route are already sampled at the simulation time.
    // Do not carry a damped head pose across a replay seek or a car swap.
    const gaze=lookRad===undefined?.221*turn:Math.max(-.55,Math.min(.55,lookRad+.05*turn))
    if(previous!==angle){
      left.set(angle)
      right.set(angle)
      previous=angle
    }
    pivot.rotation.set(-pitch*.78,-gaze,-.034*turn-.069*gaze,'YXZ')
  }
  return { group, setDriver, update, dispose:()=>body.skeleton.dispose() }
}
