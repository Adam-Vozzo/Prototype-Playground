import { Matrix4, Vector3, type BufferAttribute, type Mesh } from 'three'
import { type Parts, type Point } from './geometry'

// The narrow view crops out both mirrors. Reframe just the centre mirror
// against the headliner, keeping its real housing, tab, arm and glass. These
// vertices stay in the two original batches, even on phones.
export function centreMirror(body:Parts, glass:Parts, position:Point, yaw:number, draw:()=>void) {
  const a=body.vertexCount, b=glass.vertexCount
  draw()
  const c=body.vertexCount, d=glass.vertexCount
  return (trim:Mesh,lenses:Mesh)=>{
    const points = section(trim,'position',a,c)
    const normals = section(trim,'normal',a,c)
    const pane = section(lenses,'position',b,d)
    let last=0
    return (aspect:number)=>{
      const t=Math.max(0, Math.min(1,(1.61-aspect)/1.03))
      if (t===last) return
      last=t
      const centre = new Vector3(...position).multiplyScalar(.001)
      const transform = new Matrix4().makeRotationY(-t*yaw)
      normals(transform)
      const scale = 1-.47*t
      transform.scale(new Vector3(scale,scale,scale))
      transform.multiply(new Matrix4().makeTranslation(-centre.x,-centre.y,-centre.z))
      transform.premultiply(new Matrix4().makeTranslation(centre.lerp(new Vector3(0,.116,-.3),t)))
      points(transform)
      pane(transform)
      lenses.geometry.boundingSphere=null
    }
  }
}

// Store the original positions only for users who see the narrow layout.
// Always transform those, so rotating a device cannot accumulate drift.
function section(mesh:Mesh,key:string,from:number,to:number) {
  const attr=mesh.geometry.getAttribute(key) as BufferAttribute
  const start=3*from,count=3*(to-from)
  let rest:Float32Array|undefined
  return (matrix:Matrix4)=>{
    rest ??= (attr.array as Float32Array).slice(start,start+count)
    const p=new Vector3()
    for(let i=0;i<count;i+=3) p.fromArray(rest,i).applyMatrix4(matrix).toArray(attr.array,start+i)
    attr.clearUpdateRanges()
    attr.addUpdateRange(start,count)
    attr.needsUpdate=true
  }
}
