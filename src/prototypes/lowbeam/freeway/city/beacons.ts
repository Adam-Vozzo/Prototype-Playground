import * as T from 'three'
import { Block } from '../../harbour/geometry.ts'
import { dye, output, type RGB, type V } from '../../harbour/surfaces.ts'
import { arc, sodium } from '../../harbour/water.ts'
import { seaLevel } from '../view.ts'
import type { Blocks } from './blocks.ts'
import type { Parcels } from './parcels.ts'
import type { Structure } from './port.ts'
import { yard } from './shore.ts'

const chalk:RGB=[.12,.151,.173], red:RGB=[.224,.033,.007], metal:RGB=[.018,.027,.035]
const stone:RGB=[.017,.024,.028]
const lightX=1835,lightZ=-3220,lantern=81

function station(city: Blocks,sites: Parcels,pieces: Structure[]) {
  const b=new Block(), x=lightX,z=lightZ
  const pad=yard+28
  sites.reserve(x,z,132,132)
  // The beacon stands on a spur above the cutting. Successive exposed
  // layers break up the silhouette underneath the level concrete apron.
  const layers=[[75,seaLevel-1],[60,yard+7],[48,yard+14],[42,yard+19],[26,pad]]
  function outcrop(i:number,j:number):V {
    const t=i*Math.PI/10,[r,h]=layers[j]
    const irregular=1+.072*Math.sin(t*7+j*.6)+.14*Math.cos(t*3-j*.45)
    const shelf=j===0||j===4?0:1.57*Math.sin(t*5+j*.69)
    return [x+r*irregular*Math.cos(t),h+shelf,z-r*irregular*Math.sin(t)]
  }
  for(let j=0;j<4;j++) for(let i=0;i<20;i++) {
    const colour=dye(stone,.81+.27*Math.cos(i*1.72+j*.58))
    b.face(outcrop(i,j),outcrop(i+1,j),outcrop(i+1,j+1),outcrop(i,j+1),colour,
      {style:-3,u:0,v:0,cols:0,rows:0,gain:0},.63)
  }
  b.cylinder(x,pad-.1,z,31.8,1.13,metal,20)
  b.cylinder(x,pad+.94,z,11.5,3.07,stone,16,10.58)
  b.box(x-13,pad+1,z+8,13,6.22,9,metal)
  b.box(x-13,pad+7.19,z+8,14,.7,10,red)
  b.box(x-13,pad+7.86,z+8,12,1.39,7.31,dye(red,.6))
  for (let i=0;i<3;i++) b.box(x-17+i*3.87,pad+3.6,z+12.55,2.07,2.59,.21,dye(sodium,.41))
  function r(i:number){return 9.21-i*.92}
  for (let i=0;i<5;i++) {
    const y=pad+4+i*9
    b.cylinder(x,y,z,r(i),9,i===1||i===3?red:chalk,18,r(i+1))
    b.box(x,y+2.76,z+r(i)-.37,1.51,2,.42,metal)
    b.box(x,y+3,z+r(i)-.16,1.16,1.54,.18,dye(sodium,.47))
  }
  const y=lantern-5
  b.cylinder(x,pad+49,z,r(5),y-pad-49,metal,18,7.85)
  b.cylinder(x,y,z,8.23,1,red,18)
  b.cylinder(x,y+1,z,5.49,1.34,chalk,18)
  b.cylinder(x,y+2.34,z,4.84,5.2,[.87,1.11,1.22],18)
  b.cylinder(x,y+7.54,z,6.3,.63,metal,18)
  b.cylinder(x,y+8.17,z,5.9,3.74,red,18,1.52)
  b.cylinder(x,y+11.91,z,.22,5.7,metal,6)
  for (let j=0;j<18;j++) {
    const p=(k:number,r:number,dy:number):V=>[
      x+Math.cos(k*Math.PI/9)*r,y+dy,z+Math.sin(k*Math.PI/9)*r]
    b.beam(p(j,4.91,2.34),p(j,4.91,7.54),.24,metal)
    b.beam(p(j,7.89,1),p(j,7.89,2.3),.13,chalk)
    b.beam(p(j,7.89,2.3),p(j+1,7.89,2.3),.15,chalk)
    if (j%3===0) city.lamp(p(j,5.38,4.79),arc,3.5,11,true)
    const patio=pad-y+1
    b.beam(p(j,30.2,patio),p(j,30.2,patio+1.61),.19,chalk)
    b.beam(p(j,30.2,patio+1.61),p(j+1,30.2,patio+1.61),.19,metal)
    if (j%3===0) city.lamp(p(j,30.2,patio+1.63),sodium,2.1,3.14)
  }
  city.beacon(x,y+17.87,z,4)
  city.lamp([x-12,pad+6.29,z+13.2],sodium,3.5,5,true)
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
    stand.cylinder(0,seaLevel-.73,0,7.88,7.64,metal,10,7.3)
    stand.cylinder(0,seaLevel+6.91,0,4.25,height-seaLevel-6.91,chalk,10,1.71)
    stand.cylinder(0,seaLevel+5.87,0,7.51,.7,red,10)
    stand.box(0,height-2.11,-1.12,5.07,4.91,11.6,chalk,undefined,true)
    stand.box(0,height+2.79,-2,4.52,.5,8.87,metal)
    stand.box(0,height+3.28,-2,.36,1.31,.36,red)
    stand.box(0,height,-6.97,4.45,1.61,.18,metal)
    for (const [j,[x,z]] of bank.entries()) {
      if (sites.distance(x,z)<84 || !sites.free(x,z,110,110)) continue
      const phase=1.37*j
      sites.reserve(x,z,111,111)
      hubs.push({x,z,yaw,phase})
      b.append(stand,x,z,-yaw)
      city.beacon(x-2*Math.sin(yaw),height+4.57,z-2*Math.cos(yaw),1.241)
      city.lamp([x+5.32,seaLevel+7.13,z],sodium,2.08,4.7,true)
    }
    pieces.push({name:'Coastal wind farm',geometry:b.finish(),frame})
    yield
  }
  return hubs
}

function rotor() {
  const b=new Block()
  b.box(0, -1.64,0,3.28,3.28,4.73,chalk,undefined,true)
  // Chord, sweep and pitch change along each of the three airfoils.
  const chord=[[0,1.32,0,.86],[9,2.73,-.74,.37],[23,1.82,-.49,.15],
    [35,1.05,.12,.07],[40,.76,.31,.04],[43,.19,.72,0]]
  for (let i=0;i<3;i++) {
    const a=i*Math.PI*2/3,c=Math.cos(a),s=Math.sin(a)
    function p(j:number,side:number,edge:number):V {
      const [r,w,offset,twist]=chord[j],x=side*w+offset
      return [x*c-r*s,x*s+r*c,edge*w*.125+twist*side]
    }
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
