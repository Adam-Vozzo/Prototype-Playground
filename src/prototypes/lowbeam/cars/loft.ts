import { BufferAttribute, BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, Mesh, Vector3 } from 'three'
import type { Material, Object3D } from 'three'

export type P = [number, number, number]
export type XY = [number, number]
export type Surface = (u: number, v: number) => P
export const tau = Math.PI * 2
export const sides = [-1, 1] as const
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export function step(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export const bell = (x: number) => Math.exp(-x * x)
export const plus = (p: P, q: P): P => [p[0]+q[0], p[1]+q[1], p[2]+q[2]]
export const mid = (p: P, q: P, k: number): P => [lerp(p[0],q[0],k),lerp(p[1],q[1],k),lerp(p[2],q[2],k)]

// Average the two adjacent tangent normals at each station of a turned
// profile. The first channel follows the axle and the second points out.
export function profileNormals(profile:XY[]):XY[]{
  const direction=profile.slice(1).map(([x,r],i)=>{
    const dx=x-profile[i][0],dr=r-profile[i][1]
    const k=1/Math.hypot(dx,dr)
    return [-dr*k,dx*k]
  })
  return profile.map((_,i)=>{
    const a=direction[Math.max(0,i-1)],b=direction[Math.min(i,direction.length-1)]
    return [a[0]+b[0],a[1]+b[1]]
  })
}

// Nonuniform body stations in metres. Clamp the tangent at crests to keep panels fair.
export function spline(nodes: XY[]) {
  const slopes = nodes.slice(1).map(([x, y], i) => (y - nodes[i][1]) / (x - nodes[i][0]))
  const n = nodes.length - 1
  const d = nodes.map((_, i) => {
    if (i === 0 || i === n) return slopes[i ? n - 1 : 0]
    const a = slopes[i - 1], b = slopes[i]
    return a * b > 0 ? 2 * a * b / (a + b) : 0
  })
  return (x: number) => {
    let i = 0
    if (x <= nodes[0][0]) return nodes[0][1]
    if (x >= nodes[n][0]) return nodes[n][1]
    while (nodes[i + 1][0] < x) i++
    const dx = nodes[i + 1][0] - nodes[i][0], t = (x - nodes[i][0]) / dx
    return lerp(nodes[i][1], nodes[i + 1][1], t*t*(3-2*t))
       + dx*t*(1-t)*(d[i]*(1-t) - d[i+1]*t)
  }
}

// Bake one indexed mesh per finish, including hardware and panel seams. No mesh per bolt.
export class Batch {
  private p: number[] = []
  private c: number[] = []
  private uv: number[] = []
  private faces: number[] = []
  private tint = new Color()
  private normalOverrides: number[] = []
  private joins: P[] = []

  constructor(readonly finish: Material, readonly name: string, private readonly metresPerTile=0) {}

  get vertexCount() { return this.p.length/3 }
  get indexCount() { return this.faces.length }

  // Match the tangent at the common row of two patches. Keep both sets
  // of UVs and the original indices for panel cuts and crush weights.
  joinRows(first:number,count:number) {
    this.joins.push([first,this.vertexCount-count,count])
  }

  skin(nx: number, ny: number, at: Surface, tint: number | ((u: number,v: number)=>number) = 0xffffff, reverse = false, normal?: (p:P,u:number,v:number)=>P, uv?: (u:number,v:number)=>XY, omit?: (column:number,row:number)=>boolean) {
    const base = this.p.length / 3
    const c = this.tint
    if (typeof tint === 'number') c.set(tint)
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) {
        const u = i/nx, v = j/ny, p = at(u,v)
        if (typeof tint === 'function') c.set(tint(u,v))
        if (normal) {
          const [nx,ny,nz] = normal(p,u,v), k = 1/Math.hypot(nx,ny,nz)
          this.normalOverrides.push(this.p.length/3,nx*k,ny*k,nz*k)
        }
        this.p.push(p[0],p[1],p[2])
        this.c.push(c.r, c.g, c.b)
        if (uv) {
          const tex=uv(u,v)
          this.uv.push(tex[0],tex[1])
        } else this.uv.push(u,v)
        if (i === nx || j === ny || omit?.(i,j)) continue
        const k = base + j * (nx + 1) + i, l = k + nx + 1
        if (reverse) this.faces.push(k, l, k+1, k+1, l, l+1)
        else this.faces.push(k, k+1, l, k+1, l+1, l)
      }
    }
    if (this.metresPerTile>0) this.panelUV(base)
  }

  // Window glass uses its colour stream as a second coordinate set. There
  // is no extra vertex attribute or change to how door cuts are interpolated.
  pane(nx:number,ny:number,at:Surface,kind:'front'|'rear'|'side'|'lamp',from=0,to=1) {
    const start=this.vertexCount
    this.skin(nx,ny,at)
    for(let i=start;i<this.vertexCount;i++) {
      const u=((i-start)%(nx+1))/nx, v=Math.floor((i-start)/(nx+1))/ny
      this.c[i*3]=lerp(from,to,u)
      this.c[i*3+1]=v
      this.c[i*3+2]=kind==='side'?0:kind==='rear'?1:kind==='front'?2:3
    }
  }

  // Keep bead size independent of the tessellation and the length of a panel.
  private panelUV(start:number) {
    const a=[Infinity,Infinity,Infinity], b=[-Infinity,-Infinity,-Infinity]
    for (let i=start*3;i<this.p.length;i+=3) {
      for(let j=0;j<3;j++) {
        a[j]=Math.min(a[j],this.p[i+j])
        b[j]=Math.max(b[j],this.p[i+j])
      }
    }
    const span=b.map((n,i)=>n-a[i])
    const thin=span.indexOf(Math.min(...span))
    const u=thin===0?2:0, v=thin===1?2:1
    for(let i=start;i<this.p.length/3;i++){
      this.uv[i*2]=this.p[i*3+u]/this.metresPerTile
      this.uv[i*2+1]=this.p[i*3+v]/this.metresPerTile
    }
  }

  quad(a: P, b: P, c: P, d: P, tint: number) {
    this.skin(1,1,(u,v)=>mid(mid(a,b,u),mid(d,c,u),v),tint)
  }

  // Each cap is a convex polygon. A fan from one corner avoids duplicated
  // faces on every small box and leaves the side edges sharp.
  section(a: P[], b: P[], tint: number) {
    for (const loop of [a,b]) {
      const base = this.p.length/3
      const { r,g,b:blue }=this.tint.set(tint)
      for (const point of loop) {
        this.p.push(...point)
        this.c.push(r,g,blue)
        this.uv.push(0,0)
      }
      for(let i=1;i<loop.length-1;i++) {
        if(loop===a) this.faces.push(base,base+i+1,base+i)
        else this.faces.push(base,base+i,base+i+1)
      }
      if (this.metresPerTile>0) this.panelUV(base)
    }
    for(let i=0;i<a.length;i++) {
      const next=(i+1)%a.length
      this.quad(a[i],a[next],b[next],b[i],tint)
    }
  }

  box(c: P, size: P, tint: number, angle = 0) {
    const [x,y,z] = size.map(v=>v/2)
    const sn = Math.sin(angle), cs = Math.cos(angle)
    const side = (s: number): P[] => [[-y,-z],[y,-z],[y,z],[-y,z]].map(([i,j]) =>
      [c[0]+s*x,c[1]+i*cs-j*sn,c[2]+i*sn+j*cs])
    this.section(side(-1),side(1),tint)
  }

  // Rounded rectangular section. Exponent below 1 broadens the flats.
  pod(c: P, radii: P, tint: number, power = 0.58, steps = 16) {
    const f = (v: number) => Math.sign(v)*Math.pow(Math.abs(v),power)
    this.skin(steps,Math.max(4,Math.round(steps*.4)),(u,v)=>{
      const t=u*tau, h=(v-.5)*Math.PI, r=f(Math.cos(h))
      return [c[0]+radii[0]*f(Math.sin(t))*r,c[1]+radii[1]*f(Math.sin(h)),c[2]+radii[2]*f(Math.cos(t))*r]
    },tint)
  }

  rod(a: P, b: P, r: number, tint: number, n = 8, r2 = r) {
    const d = new Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
    const f = Math.abs(d.y) < .91 ? new Vector3(0,1,0) : new Vector3(1,0,0)
    const h = f.cross(d).normalize(), v = new Vector3().crossVectors(d,h)
    this.skin(n,1,(t,k)=>{
      const rad = lerp(r,r2,k), x=rad*Math.cos(t*tau), y=rad*Math.sin(t*tau)
      return [lerp(a[0],b[0],k)+x*h.x+y*v.x,lerp(a[1],b[1],k)+x*h.y+y*v.y,lerp(a[2],b[2],k)+x*h.z+y*v.z]
    },tint)
  }

  // Thin trim follows a curved surface, avoiding one tube object per seam.
  rail(n: number, curve: (t:number)=>P, r:number, tint:number, sides=4) {
    const pts = Array.from({length:n+1},(_,i)=>curve(i/n))
    let axis: Vector3 | undefined
    const frames = pts.map((_,i)=>{
      const a=pts[Math.max(0,i-1)], b=pts[Math.min(n,i+1)]
      const d=new Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
      if (!axis) axis=Math.abs(d.y)<.88 ? new Vector3(0,1,0) : new Vector3(1,0,0)
      const f=axis.clone().cross(d).normalize(), g=new Vector3().crossVectors(d,f)
      axis=g
      return [f,g]
    })
    this.skin(sides,n,(u,v)=>{
      const i=Math.round(v*n), p=pts[i], [f,g]=frames[i], x=r*Math.cos(u*tau),y=r*Math.sin(u*tau)
      return [p[0]+x*f.x+y*g.x,p[1]+x*f.y+y*g.y,p[2]+x*f.z+y*g.z]
    },tint)
  }

  geometry(bounds=true) {
    const geo = new BufferGeometry()
    geo.setIndex(this.faces)
    geo.setAttribute('position', new Float32BufferAttribute(this.p,3))
    geo.setAttribute('uv', new Float32BufferAttribute(this.uv,2))
    geo.setAttribute('color', new Float32BufferAttribute(this.c,3))
    geo.computeVertexNormals()
    const normals = geo.getAttribute('normal'), buffer = this.normalOverrides
    for(let i=0;i<buffer.length;i+=4) {
      normals.setXYZ(buffer[i],buffer[i+1],buffer[i+2],buffer[i+3])
    }
    this.normalOverrides = []
    if(this.joins.length) {
      const a=new Vector3(),b=new Vector3()
      for(const [first,last,count] of this.joins)for(let i=0;i<count;i++){
        a.fromBufferAttribute(normals,first+i)
        b.fromBufferAttribute(normals,last+i)
        const sign=a.dot(b)<0?-1:1
        a.addScaledVector(b,sign).normalize()
        normals.setXYZ(first+i,a.x,a.y,a.z)
        normals.setXYZ(last+i,a.x*sign,a.y*sign,a.z*sign)
      }
      this.joins=[]
    }
    if(bounds)geo.computeBoundingSphere()
    this.p=[]; this.c=[]; this.uv=[]; this.faces=[]
    return geo
  }

  flush(parent:Object3D) {
    if (!this.faces.length) return
    const mesh = new Mesh(this.geometry(),this.finish)
    mesh.name = this.name
    parent.add(mesh)
    return mesh
  }

  instances(parent:Object3D,count:number) {
    const mesh = new InstancedMesh(this.geometry(),this.finish,count)
    mesh.name=this.name
    parent.add(mesh)
    return mesh
  }
}

// Pole and arch vertices meet at single points. Drop the zero-area
// triangles left by the regular grid before uploading a static index buffer.
export function collapsePoles(g:BufferGeometry){
  const positions=g.attributes.position.array,faces=g.index!.array
  const same=(a:number,b:number)=>positions[a]===positions[b]&&
    positions[a+1]===positions[b+1]&&positions[a+2]===positions[b+2]
  let keep=0
  for(let i=0;i<faces.length;i+=3){
    const a=3*faces[i],b=3*faces[i+1],c=3*faces[i+2]
    if(same(a,b)||same(b,c)||same(a,c))continue
    if(keep!==i){
      faces[keep]=faces[i]
      faces[keep+1]=faces[i+1]
      faces[keep+2]=faces[i+2]
    }
    keep+=3
  }
  if(keep!==faces.length)g.setIndex(new BufferAttribute(faces.subarray(0,keep),1))
}

export function releaseGeometry(root:Object3D) {
  const geometries=new Set<BufferGeometry>()
  root.traverse(o=>{
    if(o instanceof Mesh) geometries.add(o.geometry)
    if(o instanceof InstancedMesh) o.dispose()
  })
  for(const geometry of geometries) geometry.dispose()
}
