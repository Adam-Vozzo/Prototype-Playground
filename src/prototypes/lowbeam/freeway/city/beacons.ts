import * as T from 'three'
import { Block } from '../../harbour/geometry.ts'
import { dye, output, type RGB, type V } from '../../harbour/surfaces.ts'
import { arc, sodium } from '../../harbour/water.ts'
import { seaLevel } from '../view.ts'
import type { Blocks } from './blocks.ts'
import type { Parcels } from './parcels.ts'
import type { Structure } from './port.ts'
import { beaconHill } from './shore.ts'

const chalk:RGB=[.12,.151,.173], red:RGB=[.224,.033,.007], metal:RGB=[.018,.027,.035]
const stone:RGB=[.041,.048,.052], zinc:RGB=[.082,.106,.119]
const {x:lightX,z:lightZ,pad}=beaconHill
const lantern=81

function radial(x:number,z:number,i:number,n:number,r:number,y:number):V {
  const a=2*Math.PI*i/n
  return [x+r*Math.cos(a),y,z+r*Math.sin(a)]
}

// Keep the gate centred on +Z so the two returns land on the stair.
function guard(b:Block,x:number,z:number,y:number,r:number,n:number,gate=false,city?:Blocks) {
  const at=(i:number,h:number)=>radial(x,z,i-.5,n,r,y+h)
  for (let i=0;i<n;i++) {
    b.beam(at(i,0),at(i,1.12),.105,chalk)
    if (!gate || i!==n/4) {
      for (const h of [.54,1.12]) b.beam(at(i,h),at(i+1,h),.086,h<1?zinc:chalk)
    }
    if (city && i%8===0) {
      const [a,,c]=at(i,0)
      b.box(a,y+1.03,c,.34,.19,.34,metal)
      b.box(a,y+1.22,c,.29,.22,.29,sodium)
      b.box(a,y+1.44,c,.43,.08,.43,metal,undefined,true)
      city.lamp(at(i,1.33),sodium,1.87,3.17)
    }
  }
}

function steps(b:Block,x:number,z:number,top:number,drop:number,width:number,count:number) {
  const run=count*.32
  for(let i=0;i<count;i++) {
    const height=drop*(1-i/count)+.48-(i===0?.023:0)
    b.box(x,top-drop-.48,z+.16+i*.32,width,height,.323,zinc)
  }
  for (const side of [-1,1]) {
    const u=x+side*(width*.5-.09)
    for(const t of [0,.5,1]) b.beam([u,top-t*drop-.06,z+t*run],[u,top-t*drop+1.08,z+t*run],.092,metal)
    b.beam([u,top+1.08,z],[u,top-drop+1.08,z+run],.102,chalk,.102,1,true)
  }
}

// A gable-roofed keeper's room. Its footing clears the battered plinth
// and there is space to walk around the eaves inside the perimeter rail.
function shelter(b:Block,city:Blocks) {
  const x=lightX-16.9,z=lightZ+9.3,y=pad+1,w=11.4,d=7.8
  const eaves=y+4.19,peak=eaves+2.12,front=z+d*.5
  b.box(x,y,z,w+.46,.37,d+.46,stone)
  b.box(x,y+.37,z,w,3.82,d,zinc)
  for (const side of [-1,1]) {
    const wall=x+side*w*.5
    b.face([wall,eaves,z+side*d*.5],[wall,eaves,z-side*d*.5],
      [wall,peak,z-.09*side],[wall,peak,z+.09*side],dye(zinc,side>0?.68:1.07))
    const lip=z+side*(d*.5+.59)
    b.beam([x,eaves-.17,lip],[x,peak,z],w+1.08,dye(red,side===1?1:.66),.24,1,true)
    for (let k=-3;k<=3;k++) {
      const u=x+k*1.83
      b.beam([u,eaves-.04,lip],[u,peak+.146,z],.071,dye(red,.59),.071,1,true)
    }
    b.box(x,eaves-.37,lip,w+1.04,.18,.21,metal)
    b.box(x-w*.5+.26,y,lip,.13,3.86,.13,metal)
    // Louvered gables, a drip edge and a return at each downpipe.
    b.box(wall,eaves+.33,z,.14,.86,1.23,metal)
    for (let i=0;i<4;i++) b.box(wall+side*.084,eaves+.44+i*.18,z,.107,.082,1.09,zinc,undefined,true)
    b.box(wall,y+.45,z,.13,.17,d,stone)
    b.box(x-w*.5+.26,y+.2,lip,.16,.13,.55,metal,undefined,true)
    for(const off of [-1.78,1.78]) {
      b.box(wall,y+1.51,z+off,.22,1.74,1.46,metal)
      b.box(wall+side*.1,y+1.67,z+off,.07,1.42,1.19,dye(sodium,side>0?.17:.055))
      b.box(wall+side*.13,y+1.46,z+off,.31,.13,1.68,chalk)
      b.box(wall+side*.14,y+1.63,z+off,.05,1.47,.073,metal)
    }
  }
  b.box(x,y+.45,front,w,.17,.17,stone)
  b.box(x,peak+.023,z,w+1.19,.24,.34,dye(red,.68),undefined,true)
  b.box(x-3.1,eaves,z-1.55,.83,2.81,.83,stone)
  b.box(x-3.1,eaves+2.81,z-1.55,1.13,.21,1.13,metal,undefined,true)
  b.box(x-3.1,eaves+3.02,z-1.55,.48,.44,.48,zinc)
  for(const u of [-4,-1.47,1.06]) {
    b.box(x+u,y+1.42,front,1.86,1.94,.23,metal)
    b.box(x+u,y+1.56,front+.11,1.55,1.66,.068,dye(sodium,.38+.026*u))
    b.box(x+u,y+1.54,front+.16,.075,1.69,.066,zinc)
    b.box(x+u,y+2.68,front+.16,1.57,.079,.066,zinc)
    b.box(x+u,y+1.36,front+.12,2.09,.15,.46,chalk)
  }
  const door=x+3.88
  b.box(door,y+.26,front,1.86,2.74,.32,metal)
  b.box(door,y+.37,front+.16,1.48,2.44,.09,dye(red,.52))
  b.box(door,y+1.63,front+.21,1.04,.89,.068,dye(sodium,.24))
  b.box(door+.54,y+1.31,front+.216,.14,.26,.052,metal,undefined,true)
  b.box(door+.54,y+1.37,front+.25,.13,.11,.108,zinc,undefined,true)
  b.box(door,y,front+.41,2.22,.37,1.1,stone)
  b.box(door,y,front+1.14,2.46,.18,.41,zinc)
  b.box(door,y+.367,front+.47,1.58,.027,.51,metal)
  b.box(door,y+3.11,front+.54,2.76,.15,1.44,metal,undefined,true)
  for (const side of [-1,1]) {
    const u=door+side*1.12
    b.beam([u,y+2.53,front],[u,y+3.12,front+1.12],.09,zinc)
  }
  b.box(door,y+2.99,front+.48,.62,.12,.26,sodium)
  city.lamp([door,y+3.01,front+.62],sodium,2.4,3.7,true)
}

function gallery(b:Block,city:Blocks) {
  const x=lightX,z=lightZ,y=lantern-5
  // Corbels carry the overhang. The cast sill and lens table occupy
  // the centre, leaving a clear walk inside the two gallery rails.
  b.cylinder(x,y-3.5,z,4.61,1.02,stone,24,5.02)
  b.cylinder(x,y-2.48,z,5.02,2.12,metal,24,6.73)
  b.cylinder(x,y-.36,z,6.73,.43,zinc,24,8.22)
  b.cylinder(x,y+.07,z,8.22,.93,red,24)
  b.cylinder(x,y+1,z,5.39,1.19,chalk,24,5.09)
  b.cylinder(x,y+2.19,z,5.09,.21,metal,24)
  guard(b,x,z,y+1,7.88,24)
  for (let i=0;i<12;i++) {
    const p=(radius:number,rise:number)=>radial(x,z,i,12,radius,y+rise)
    b.beam(p(4.83,-2.96),p(7.79,-.03),.31,zinc,.47)
    b.beam(p(4.78,2.36),p(4.78,7.62),.189,metal,.189)
    for (const h of [2.57,7.34]) b.beam(p(4.78,h),radial(x,z,i+1,12,4.78,y+h),.115,zinc)
    b.beam(p(6.12,8.27),p(4.32,9.87),.079,dye(red,.61))
    b.beam(p(4.32,9.87),p(2.02,11.11),.079,dye(red,.51))
  }
  // Refracting annuli wrap a single source at the pivot of the shaft.
  // The lower and upper prisms taper back to the spindle.
  let foot=1.69
  b.cylinder(x,y+2.4,z,2.41,.45,zinc,18,foot)
  for(let j=0;j<11;j++) {
    const k=Math.abs(j-5)/5,r=2.67-k*k*.94
    const at=y+2.85+j*.39
    b.cylinder(x,at,z,foot,.116,dye(arc,.21+.23*(1-k)),18,r)
    foot=r-.18
    b.cylinder(x,at+.116,z,r,.274,dye(arc,.89+1.93*(1-k)),18,foot)
  }
  b.cylinder(x,y+7.14,z,foot,.46,zinc,18,1.18)
  for (let i=0;i<24;i+=2) {
    const p=(k:number)=>radial(x,z,k,24,4.82,y+7.53)
    b.face(p(i),p(i+1),p(i+2),[x,y+7.53,z],metal)
  }
  b.cylinder(x,y+7.53,z,4.82,.33,metal,24,6.25)
  b.cylinder(x,y+7.86,z,6.25,.41,zinc,24)
  b.cylinder(x,y+8.27,z,6.12,1.6,red,24,4.32)
  b.cylinder(x,y+9.87,z,4.32,1.24,dye(red,.83),24,2.02)
  b.cylinder(x,y+11.11,z,2.02,.58,metal,18,1.06)
  b.cylinder(x,y+11.69,z,1.06,.44,chalk,12)
  b.cylinder(x,y+12.13,z,.19,5.47,metal,8,.116)
  b.cylinder(x,y+17.6,z,.116,.094,metal,8,.26)
  b.cylinder(x,y+17.694,z,.26,.216,[.94,.026,.006],8)
  city.beacon(x,y+17.84,z,4)
  city.lamp([x,lantern,z],arc,5.25,21,true)
}

function station(city:Blocks,sites:Parcels,pieces:Structure[]) {
  const b=new Block(),x=lightX,z=lightZ
  sites.reserve(x,z,132,132)
  // The island mesh carries the spur. Sink the base into its bench and
  // close the underside right out to the edge of the concrete apron.
  b.cylinder(x,pad-4,z,34.2,4.15,stone,48,31.82)
  b.cylinder(x,pad+.15,z,10.7,.85,stone,48)
  const slab={style:-2,cols:0,rows:0,u:0,v:0,gain:0}
  const at=(i:number,r:number,y=1)=>radial(x,z,i,48,r,pad+y)
  for (let i=0;i<48;i++) {
    const j=i+1
    const outer:RGB=j%8===0?[.081,.056,.038]:[.034,.039,.044]
    // The inner paving darkens under the tower. The six perimeter
    // lights touch just the outer course, leaving the lantern dominant.
    b.face(at(i,10.7),at(j,10.7),at(j,14),at(i,14),stone,slab,.38)
    b.face(at(i,14),at(j,14),at(j,28),at(i,28),stone,slab)
    b.face(at(i,28),at(j,28),at(j,31.82),at(i,31.82),outer,slab,.78)
    b.face(at(j,31.82,.15),at(i,31.82,.15),at(i,31.82),at(j,31.82),stone,undefined,.46)
  }
  guard(b,x,z,pad+1,30.38,48,true,city)
  steps(b,x,z+31.76,pad+1,1.87,4.12,10)
  for(const side of [-1,1]) {
    b.beam([x+side*1.99,pad+2.12,z+30.29],[x+side*1.97,pad+2.08,z+31.76],.092,chalk)
  }
  shelter(b,city)
  b.cylinder(x,pad+1,z,11.5,2.69,stone,24,10.65)
  b.cylinder(x,pad+3.69,z,10.65,.31,zinc,24)
  steps(b,x,z+10.53,pad+4,3,2.56,16)
  for (let i=0;i<5;i++) {
    const y=pad+4+i*9,r=9.21-i*.92
    b.cylinder(x,y,z,r,9,i===1||i===3?red:chalk,24,r-.92)
    // A stair rising around the shaft passes one splayed opening per band.
    const light=new Block()
    light.box(0,y+4.66,r-.63,1.63,2.11,.68,metal)
    light.box(0,y+4.88,r-.29,1.27,1.67,.067,dye(sodium,.48))
    light.box(0,y+4.57,r-.43,1.85,.18,.66,zinc)
    light.box(0,y+5.98,r-.24,1.29,.072,.075,metal)
    b.append(light,x,z,i*Math.PI*.5)
  }
  b.box(x,pad+4,z+9.12,2.36,3.16,.66,metal)
  b.box(x,pad+4,z+9.45,1.84,2.71,.11,dye(red,.61))
  b.box(x,pad+5.41,z+9.53,1.27,1.01,.081,dye(sodium,.23))
  b.box(x,pad+7,z+9.25,2.71,.24,1.37,chalk,undefined,true)
  gallery(b,city)
  pieces.push({name:'Beacon Hill light',geometry:b.finish(),frame:new T.Matrix4()})
}

// Each crescent has a single wind direction. Space the rotors far enough
// apart to keep their swept disks clear of one another and of every road.
const shoals=[
  [[-206,-5210],[-496,-5080],[-753,-4991],[-1017,-4874]],
  [[7953,1160],[7964,1498],[7943,1818],[7855,2113],[7804,2445]],
  [[2830,5904],[2510,5850],[2210,5774],[1919,5767],[1615,5660],[1335,5587]],
  [[-2350,4406],[-2645,4380],[-2937,4443],[-3228,4570],[-3503,4650]],
]
const height=89
type Hub={x:number;z:number;yaw:number;phase:number}
export function* power(city: Blocks,sites: Parcels,pieces: Structure[]) {
  station(city,sites,pieces)
  const hubs:Hub[]=[]
  for (const [i,bank] of shoals.entries()) {
    const frame=new T.Matrix4()
    const b=new Block()
    const yaw=i===1?.4:1.11+i*.13
    const stand=new Block()
    const deck=seaLevel+6.91
    stand.cylinder(0,seaLevel-.92,0,7.88,1.83,dye(metal,.61),16,7.71)
    stand.cylinder(0,seaLevel+.91,0,7.71,5.32,stone,16,7.33)
    stand.cylinder(0,deck-.68,0,7.33,.68,red,16)
    stand.cylinder(0,deck,0,4.25,height-deck,chalk,16,1.71)
    guard(stand,0,0,deck,6.94,16,true)
    // A crew transfer ladder stops outside the taper. Its landing, light
    // and the door into the tower all turn with the turbine foundation.
    const safety:RGB=[.32,.15,.032]
    stand.box(0,deck-.31,7.56,2.98,.35,2.2,zinc,undefined,true)
    stand.box(0,deck,4.21,1.43,2.54,.25,metal)
    stand.box(0,deck+.09,4.34,1.15,2.24,.09,stone)
    for(const side of [-1,1]) {
      const u=side*1.35
      stand.box(u,deck,8.53,.11,1.12,.11,safety)
      stand.box(u,deck+1.06,7.64,.095,.11,1.86,chalk)
      stand.box(side*.43,seaLevel-.66,8.7,.118,8.69,.117,safety)
      stand.box(side*.43,deck-.28,8.54,.118,.19,.35,metal)
      stand.box(side*.89,deck+1.06,8.56,.94,.11,.13,safety)
    }
    for(let k=0;k<21;k++) stand.box(0,deck-.18-k*.35,8.7,.83,.077,.09,safety)
    stand.box(5.32,deck,0,.17,1.28,.17,metal)
    stand.box(5.32,deck+1.28,0,.36,.26,.36,sodium,undefined,true)
    stand.box(5.32,deck+1.54,0,.52,.09,.52,metal,undefined,true)
    stand.box(0,height-2.11,-1.12,5.07,4.91,11.6,chalk,undefined,true)
    stand.box(0,height+2.79,-2,4.52,.5,8.87,metal)
    stand.box(0,height+3.28,-2,.36,1.31,.36,red)
    stand.box(0,height,-6.97,4.45,1.61,.18,metal,undefined,true)
    for(let k=0;k<4;k++) stand.box(0,height+.24+k*.34,-7.11,4,.093,.2,zinc,undefined,true)
    for (const [j,[x,z]] of bank.entries()) {
      if (sites.distance(x,z)<84 || !sites.free(x,z,110,110)) continue
      const phase=1.37*j
      sites.reserve(x,z,111,111)
      hubs.push({x,z,yaw,phase})
      b.append(stand,x,z,-yaw)
      city.beacon(x-2*Math.sin(yaw),height+4.57,z-2*Math.cos(yaw),1.241)
      city.lamp([x+5.32*Math.cos(yaw),deck+1.41,z-5.32*Math.sin(yaw)],sodium,2.08,4.7,true)
    }
    pieces.push({name:'Coastal wind farm',geometry:b.finish(),frame})
    yield
  }
  return hubs
}

function rotor() {
  const b=new Block()
  // The spinner overlaps the nacelle bearing and hides all three roots.
  const rim=(i:number,r:number,z:number):V=>[r*Math.cos(i*Math.PI/6),r*Math.sin(i*Math.PI/6),z]
  for(let i=0;i<12;i++) {
    b.face(rim(i,1.64,-1.87),rim(i+1,1.64,-1.87),rim(i+1,1.88,1.09),rim(i,1.88,1.09),zinc)
    b.face(rim(i,1.88,1.09),rim(i+1,1.88,1.09),rim(i+1,1.87,1.29),rim(i,1.87,1.29),metal)
    b.face(rim(i,1.87,1.29),rim(i+1,1.87,1.29),rim(i+1,.84,2.69),rim(i,.84,2.69),dye(chalk,.72+.23*Math.cos(i*.524)))
    if(i%2===0) b.face(rim(i,.84,2.69),rim(i+1,.84,2.69),rim(i+2,.84,2.69),[0,0,2.94],chalk)
  }
  // Chord, sweep and pitch change along each of the three airfoils.
  const chord=[[0,1.32,0,.86],[9,2.73,-.74,.37],[23,1.82,-.49,.15],
    [35,1.05,.12,.07],[40,.76,.31,.04],[43,.19,.72,0]]
  for (let i=0;i<3;i++) {
    const a=i*Math.PI*2/3,c=Math.cos(a),s=Math.sin(a)
    function p(j:number,side:number,edge:number):V {
      const [r,w,offset,twist]=chord[j],x=side*w+offset
      return [x*c-r*s,x*s+r*c,edge*w*.125+twist*side]
    }
    const tip=chord.length-1
    b.face(p(tip,-1,1),p(tip,1,1),p(tip,1,-1),p(tip,-1,-1),chalk)
    for(let j=1;j<chord.length;j++) {
      const t=j===4?red:chalk
      b.face(p(j-1,-1,1),p(j-1,1,1),p(j,1,1),p(j,-1,1),t)
      b.face(p(j-1,1,-1),p(j-1,-1,-1),p(j,-1,-1),p(j,1,-1),dye(t,.61))
      for (const k of [-1,1])
        b.face(p(j-1,k,k),p(j-1,k,-k),p(j,k,-k),p(j,k,k),dye(t,.44))
    }
  }
  return b.finish()
}

function beam() {
  const shaft=new T.CylinderGeometry(18,1.52,345,12,1,true)
  shaft.translate(0,172.5,0)
  const material=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:/* glsl */`
      varying vec2 local;
      varying float fog,edgeLight;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        vec3 ray=cameraPosition-p.xyz;
        local=uv;
        edgeLight=dot(normalize(ray),mat3(modelMatrix)*normal);
        fog=exp(-.00000296*dot(ray,ray));
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:/* glsl */`
      varying vec2 local;
      varying float fog,edgeLight;
      void main(){
        float edge=(1.-smoothstep(.53,.99,local.y))*smoothstep(0.,.79,edgeLight);
        gl_FragColor=vec4(vec3(.064,.097,.123)*fog*edge*exp(-2.9*local.y),1.);
        ${output}
      }`,
  })
  const mesh=new T.Mesh(shaft,material)
  mesh.position.set(lightX,lantern,lightZ)
  mesh.rotation.order='YXZ'
  mesh.rotation.z=-Math.PI*.497
  mesh.name='Beacon Hill beam'
  return mesh
}

export function beacons(root:T.Group,hubs:Hub[],skin:T.ShaderMaterial) {
  const blades=new T.InstancedMesh(rotor(),skin,hubs.length)
  const shaft=beam()
  blades.frustumCulled=false
  blades.name='Wind farm rotors'
  blades.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(blades,shaft)
  const eye=new T.Vector3(),pivot=new T.Matrix4(),axis=new T.Matrix4()
  return {
    update(t:number,camera:T.Camera){
      camera.getWorldPosition(eye)
      shaft.visible=shaft.position.distanceToSquared(eye)<1050*1050
      if (shaft.visible) shaft.rotation.y=t*.38
      let count=0
      for (const {x,z,phase,yaw} of hubs) {
        if ((eye.x-x)**2+(eye.z-z)**2>1180*1180) continue
        pivot.makeRotationY(yaw)
        pivot.multiply(axis.makeRotationZ(phase+t*.813))
        pivot.setPosition(x+6*Math.sin(yaw),height,z+6*Math.cos(yaw))
        blades.setMatrixAt(count++,pivot)
      }
      blades.visible=count>0
      blades.count=count
      if (count) blades.instanceMatrix.needsUpdate=true
    },
    dispose(){
      blades.geometry.dispose()
      blades.dispose()
      shaft.geometry.dispose()
      shaft.material.dispose()
    },
  }
}
