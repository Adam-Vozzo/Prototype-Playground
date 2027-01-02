import * as T from 'three'
import { stair } from './stair.ts'
import { geometry as treeShape } from '../../ridge/forest/shape.ts'
import type { RGB, V } from '../../harbour/surfaces.ts'
import type { FreewayView } from '../view.ts'

// Negative styles don't use a room from the atlas. A sloped section and
// its cap share a signed rise across the local X axis.
export const SLOPE=-5, RAKE=-6, SCREEN=-7, SHUTTER=-8
export const DOCK=-9, PLAZA=-10, PLANT=-11, CAST=-12
export const PLATE=-13, ENTRY=-14, TERRACE=-15, WALK=-16

// On a network this large, even an Object3D per city block is expensive.
// Keep immutable typed records on the CPU and stream a local selection in
// five draws. Buildings, their light sources and mirror rays share one grid.
const pitch = 128
const index = (x: number, z: number) => x*1024+z

type Records = { boxes: number[][]; bulbs: number[]; images: number[]; trees?: number[]; stairs?: number[]; bounds: T.Box3; blade?: T.Vector4 }
type Cell = {
  boxes: Float32Array
  counts: number[]
  bulbs: Float32Array
  images: Float32Array
  trees?: Float32Array
  stairs?: Float32Array
  blade?: T.Vector4
  bounds: T.Box3
  padded: T.Box3
}

export class Blocks {
  private bins = new Map<number, Records>()
  private at(x: number, y: number, z: number, radius: number, h: number) {
    const key = index(Math.floor(x/pitch),Math.floor(z/pitch))
    let bin = this.bins.get(key)
    if (!bin) {
      bin = {boxes:[[],[],[]],bulbs:[],images:[],bounds:new T.Box3()}
      this.bins.set(key,bin)
    }
    const {min,max} = bin.bounds
    min.x = Math.min(min.x,x-radius)
    min.y = Math.min(min.y,y)
    min.z = Math.min(min.z,z-radius)
    max.x = Math.max(max.x,x+radius)
    max.y = Math.max(max.y,y+h)
    max.z = Math.max(max.z,z+radius)
    return bin
  }

  // Y is always the bearing surface, yaw is clockwise in the XZ plan.
  box(x: number, y: number, z: number, w: number, h: number, d: number,
      rgb: RGB, style=-1, gain=1, detail=0, yaw=0) {
    const extra=style===RAKE || style===SLOPE ? Math.abs(gain) : 0
    const bin = this.at(x,style===SLOPE?y-extra*.5:y,z,.5*Math.hypot(w,d),h+extra)
    bin.boxes[detail].push(x,y,z,yaw,w,h,d,style,rgb[0],rgb[1],rgb[2],gain)
  }

  stair(x:number,y:number,z:number,yaw:number,level:number) {
    const bin=this.at(x,y,z,4.2,level*1.85)
    const stairs=bin.stairs??=[]
    stairs.push(x,y,z,level/3.2,Math.cos(yaw),Math.sin(yaw),0,0)
  }

  tree(x:number,y:number,z:number,h:number,r:number,id:number,limb:number,shade:number) {
    const bin=this.at(x,y,z,r,h)
    const trees=bin.trees??=[]
    trees.push(x,y,z,h,r,id,limb,shade)
  }

  lamp(p: V, rgb: RGB, power: number, size: number, reflected=false, phase=0, outward?:number) {
    const [x,y,z] = p, bin = this.at(x,y,z,Math.abs(size),0)
    const r=rgb[0]*power, g=rgb[1]*power, b=rgb[2]*power
    bin.bulbs.push(x,y,z,size,r,g,b,phase)
    // Negative sizes in the reflection stream carry the outward bearing
    // of a steady wall light in the otherwise unused blink channel.
    if (reflected) bin.images.push(x,y,z,(outward==null?1:-1)*Math.abs(size),r,g,b,outward??phase)
  }

  beacon(x: number, y: number, z: number, phase: number) {
    this.lamp([x,y,z],[1,.027,.009],4.4,4.1,false,phase || 1)
  }

  // The two large Quay Line blades illuminate the wall behind them. Store
  // the actual position of the case, independent of camera and cell LOD.
  blade(x:number,y:number,z:number,h:number,market:boolean) {
    this.at(x,y,z,0,h).blade=new T.Vector4(x,y+.5*h,z,(market?-.5:.5)*h)
  }

  finish() {
    const cells = new Map<number, Cell>()
    const pad = new T.Vector3(6,76,6)
    for (const [key,bin] of this.bins) {
      const {boxes,bulbs,images,bounds,trees,stairs}=bin
      const counts = [boxes[0].length,boxes[0].length+boxes[1].length]
      counts.push(counts[1]+boxes[2].length)
      const packed=new Float32Array(counts[2])
      for (let i=0;i<3;i++) packed.set(boxes[i],i ? counts[i-1] : 0)
      cells.set(key,{boxes:packed,counts,bounds,blade:bin.blade,padded:bounds.clone().expandByVector(pad),
        bulbs:new Float32Array(bulbs),images:new Float32Array(images),
        stairs:stairs && new Float32Array(stairs),trees:trees && new Float32Array(trees)})
      this.bins.delete(key)
    }
    return cells
  }
}

// Only upload if the selected cells or their detail levels changed. The
// instance buffers belong to this visit. Two simultaneous scenes never write
// each other's selections, even when the prepared city is shared.
function stream(mesh: T.Mesh<T.InstancedBufferGeometry>, attributes: string[], capacity: number) {
  const stride=attributes.length*4
  function allocate(length: number) {
    const data=new T.InstancedInterleavedBuffer(new Float32Array(length),stride)
    data.setUsage(T.DynamicDrawUsage)
    attributes.forEach((name,i)=>mesh.geometry.setAttribute(name,new T.InterleavedBufferAttribute(data,4,i*4)))
    return data
  }
  let gpu=allocate(stride*capacity)
  let count=0, length=0, dirty=false
  const records: Float32Array[]=[], sizes:number[]=[]
  return {
    use(source: Float32Array, size=source.length) {
      if (!size) return
      if (records[count]!==source || sizes[count]!==size) {
        records[count]=source
        sizes[count]=size
        dirty=true
      }
      count++
      length+=size
    },
    flush() {
      if (dirty || records.length!==count) {
        records.length=count
        if (length>gpu.array.length) {
          // A dense junction entered from a very wide photo lens.
          mesh.geometry.dispose()
          gpu=allocate(Math.ceil(length/stride*1.25)*stride)
        }
        let cursor=0
        for (let i=0;i<count;i++) {
          const a=records[i], n=sizes[i]
          gpu.array.set(n===a.length ? a : a.subarray(0,n),cursor)
          cursor+=n
        }
        mesh.geometry.instanceCount=cursor/stride
        mesh.visible=cursor>0
        if (cursor) {
          gpu.clearUpdateRanges()
          gpu.addUpdateRange(0,cursor)
          gpu.needsUpdate=true
        }
      }
      count=length=0
      dirty=false
    },
  }
}

function instances(name: string, geometry: T.BufferGeometry, material: T.ShaderMaterial) {
  const g=new T.InstancedBufferGeometry()
  for (const [id,a] of Object.entries(geometry.attributes)) g.setAttribute(id,a)
  g.setIndex(geometry.index)
  g.instanceCount=0
  geometry.dispose()
  const mesh=new T.Mesh(g,material)
  mesh.name=name
  mesh.matrixAutoUpdate=false
  mesh.frustumCulled=false
  return mesh
}

export function streets(cells: Map<number,Cell>, shell: T.ShaderMaterial, glow: T.ShaderMaterial,
                        streak: T.ShaderMaterial, forest:T.ShaderMaterial, flights:T.ShaderMaterial) {
  for (const {blade} of cells.values()) {
    if (blade) shell.uniforms[blade.w<0?'market':'dispatch'].value.copy(blade)
  }
  const buildings=instances('City blocks',new T.BoxGeometry(),shell)
  const escapes=instances('Folded escape stairs',stair(),flights)
  const stairs=stream(escapes,['foot','axis'],192)
  const lights=instances('Quay lamps and mast lights',new T.PlaneGeometry(2,2),glow)
  const glints=instances('Harbour reflections',new T.PlaneGeometry(2,2),streak)
  const leaves=instances('Coastal groves',treeShape('distant'),forest)
  // The two wooded slopes at Cape Zinc can put nearly 11,000 crowns
  // in one wide shot. Avoid resizing a live GPU buffer on that approach.
  const trees=stream(leaves,['tree','canopy'],12288)
  const boxes=stream(buildings,['base','span','tone'],6144)
  const bulbs=stream(lights,['source','lamp'],1536)
  const images=stream(glints,['source','lamp'],512)
  const eye=new T.Vector3(), vp=new T.Matrix4(), frustum=new T.Frustum()
  function update(view: FreewayView, camera: T.PerspectiveCamera) {
    camera.getWorldPosition(eye)
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const cx=Math.floor(eye.x/pitch), cz=Math.floor(eye.z/pitch)
    const mid=view.quality===0?332:490, near=view.quality===0?101:view.quality===1?178:264
    for (let x=cx-10;x<=cx+10;x++) for (let z=cz-10;z<=cz+10;z++) {
      const cell=cells.get(index(x,z))
      if (!cell) continue
      const d=cell.bounds.distanceToPoint(eye)
      if (d>1160) continue
      // An off-screen source can still cast a visible streak on the water.
      if (d<990) images.use(cell.images)
      // Leave the full diagonal of the cockpit mirror behind the player.
      if (d>346 && !frustum.intersectsBox(cell.padded)) continue
      boxes.use(cell.boxes,cell.counts[d<near?2:d<mid?1:0])
      if (cell.stairs && d<near) stairs.use(cell.stairs)
      bulbs.use(cell.bulbs)
      if (cell.trees) trees.use(cell.trees)
    }
    stairs.flush()
    boxes.flush()
    bulbs.flush()
    images.flush()
    trees.flush()
  }
  return {meshes:[buildings,lights,glints,leaves,escapes],lights,update}
}
