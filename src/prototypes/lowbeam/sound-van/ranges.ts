import { BufferAttribute } from 'three'
import type { Mesh, Object3D } from 'three'
import { Batch } from '../cars/loft'

type Patch={start:number,base:number,n:number,m:number,reverse:boolean}

// Omit alternate samples only where the entire row or column fits a short
// chord. This keeps section creases and the corners of the wheel openings.
function samples(p:ArrayLike<number>,base:number,n:number,along:number,m:number,across:number,tolerance:number) {
  const out=[0],step=along*3
  for(let i=1;i<n;i++) {
    let retain=n<5||i===out[out.length-1]+2
    for(let j=0;!retain&&j<=m;j++) {
      const a=(base+i*along+j*across)*3
      for(let k=a;k<a+3;k++){
        if(Math.abs(2*p[k]-p[k-step]-p[k+step])>tolerance){retain=true;break}
      }
    }
    if(retain)out.push(i)
  }
  out.push(n)
  return out
}

// A single element buffer contains close-only, shared, then distant-only
// triangles. Both cameras reuse the same vertices, attributes and materials.
function ranges(mesh:Mesh,patches:Patch[],tolerance:number) {
  const geo=mesh.geometry,idx=geo.index!.array,xyz=geo.attributes.position.array
  const common:number[]=[],coarse:number[]=[]
  const close=idx instanceof Uint16Array?new Uint16Array(idx.length):new Uint32Array(idx.length)
  let start=0,near=0
  const copy=(end:number)=>{for(;start<end;start++)common.push(idx[start])}
  for(const patch of patches){
    const {base,n,m,reverse}=patch,w=n+1
    const x=samples(xyz,base,n,1,m,w,tolerance)
    const y=samples(xyz,base,m,w,n,1,tolerance)
    if(x.length===w&&y.length===m+1)continue
    copy(patch.start)
    start+=6*n*m
    for(let j=1;j<y.length;j++)for(let i=1;i<x.length;i++){
      const a=base+y[j-1]*w+x[i-1],b=base+y[j-1]*w+x[i]
      const c=base+y[j]*w+x[i-1],d=base+y[j]*w+x[i]
      // Sharp cells that survived in both directions stay in the shared
      // run. Reuse their indices instead of emitting two identical quads.
      const shared=b===a+1&&c===a+w
      const dst=shared?common:coarse
      if(reverse)dst.push(a,c,b,b,c,d)
      else dst.push(a,b,c,b,d,c)
      if(!shared)for(let row=y[j-1];row<y[j];row++){
        const first=patch.start+6*(row*n+x[i-1])
        const last=first+6*(x[i]-x[i-1])
        for(let k=first;k<last;k++)close[near++]=idx[k]
      }
    }
  }
  copy(idx.length)
  const full=idx.length
  const count=full+coarse.length
  const buffer=idx instanceof Uint16Array?new Uint16Array(count):new Uint32Array(count)
  buffer.set(close.subarray(0,near))
  buffer.set(common,near)
  buffer.set(coarse,full)
  geo.setIndex(new BufferAttribute(buffer,1))
  selectRange(mesh,full,near)
}

// The court and reflection have different cameras. Compute angular size
// independently and restore the full range before a raycast or the next pass.
function selectRange(mesh:Mesh,full:number,near:number) {
  const geo=mesh.geometry
  geo.setDrawRange(0,full)
  mesh.onBeforeRender=(_,__,camera)=>{
    const a=mesh.matrixWorld.elements,b=camera.matrixWorld.elements
    const x=b[12]-a[12],y=b[13]-a[13]-1,z=b[14]-a[14]
    const p=camera.projectionMatrix.elements,d=6.4*p[5]
    if(p[15]===0&&camera.userData.fullCar!==true&&x*x+y*y+z*z>d*d){
      geo.setDrawRange(near,geo.index!.count-near)
    }
  }
  mesh.onAfterRender=()=>geo.setDrawRange(0,full)
}

export class Panels extends Batch {
  private patches:Patch[]=[]
  // Twice the largest allowed midpoint error per axis, in metres.
  tolerance=.012
  override skin(...params:Parameters<Batch['skin']>) {
    const [n,m,,,reverse=false,,,omit]=params
    if(!omit&&(n>=5||m>=5))this.patches.push({start:this.indexCount,base:this.vertexCount,n,m,reverse})
    super.skin(...params)
  }
  override flush(parent:Object3D) {
    const mesh=super.flush(parent)
    if(mesh)ranges(mesh,this.patches,this.tolerance)
    this.patches=[]
    return mesh
  }
}
