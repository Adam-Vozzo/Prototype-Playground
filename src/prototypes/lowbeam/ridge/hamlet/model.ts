import * as T from 'three'
import {ridge} from '../route.ts'

// Local metres. Across the facade follows increasing s, +Y is plumb, and +Z
// points towards the road. A level floor stays level even on a steep grade.
export type V = [number,number,number]
export const add = (a:V,b:V):V => [a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const sub = (a:V,b:V):V => [a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross = (a:V,b:V):V => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const mul = (a:V,b:number):V => [a[0]*b,a[1]*b,a[2]*b]
const mag = (a:V) => Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2])
const unit = (a:V) => mul(a,1/(mag(a)||1))

export enum Skin {
  Flat, Siding, Boards, Roof, Zinc, Plaster, Stone, Glass, Screen,
  Shutter, Lamp, Print, Cloth, Beacon, Deck, Steel, Lattice, Weatherboard, Leaf, Straw, Cable, EndGrain, Bark,
}
export type Paint = number | readonly [rgb:number,skin:Skin,lit?:number,shade?:number]
type UV = readonly [number,number,number,number,number,number,number,number]
type TriUV = readonly [number,number,number,number,number,number]
type Bulb = {p:V,color:V,r2:number}
export type Smoke = {p:V,size:number,drift:number}

export function tone(color:number,weight:number) {
  const k=(c:number)=>Math.min(255,Math.round((c&255)*weight))
  return k(color>>16)*65536+k(color>>8)*256+k(color)
}

// One index buffer per bend. Large forms come first, then joinery and small
// fittings. Shortening the submitted prefix never substitutes the main roof,
// lights or windows and never requires a second draw for the same building.
export class Batch {
  private points:number[]=[]
  private dye:number[]=[]
  private groups:number[][]=[[],[],[]]
  private lights:Bulb[]=[]
  readonly smoke:Smoke[]=[]
  readonly footprints:[Site,number,number,number,number][]=[]
  at(s:number,x:number,h=0,angle=0) {
    const p=ridge.at(s,x,h),r=ridge.frame(s).r
    return new Site(this,[p.x,p.y,p.z],Math.atan2(-r.z,r.x)+Math.PI/2+angle,0,s)
  }
  world() {return new Site(this,[0,0,0],0)}
  bulb(p:V,tint:number,power:number,radius:number) {
    const color=new T.Color(tint).multiplyScalar(power)
    this.lights.push({p,color:[color.r,color.g,color.b],r2:radius*radius})
  }
  // Convex polygons only. Circular caps use their own perimeter as a fan,
  // sharing each vertex once across all triangles in the face.
  face(level:number,points:V[],paint:Paint,uv?:UV|TriUV) {
    const count=points.length
    const u=sub(points[1],points[0]),v=sub(points[count-1],points[0]),n=unit(cross(u,v))
    const rgb=typeof paint==='number'?paint:paint[0]
    const skin=typeof paint==='number'?0:paint[1]
    const lit=typeof paint==='number'?0:paint[2]??0
    const shade=typeof paint==='number'?1:paint[3]??1
    const i=this.points.length/5
    const nx=Math.round(n[0]*127)+127,ny=Math.round(n[1]*127)+127,nz=Math.round(n[2]*127)+127
    const normalised=skin===Skin.Glass||skin===Skin.Screen||skin===Skin.Print||skin===Skin.Cloth||skin===Skin.Leaf||skin===Skin.Lattice
    const w=normalised?1:mag(u),h=normalised?1:mag(v)
    for(let k=0;k<count;k++) {
      const p=points[k]
      const s=uv?uv[k*2]:count>4?Math.cos(k*Math.PI*2/count):k===1||k===2?w:0
      const t=uv?uv[k*2+1]:count>4?Math.sin(k*Math.PI*2/count):k>=2?h:0
      this.points.push(p[0],p[1],p[2],s,t)
      this.dye.push(nx,ny,nz,skin,rgb>>16,rgb>>8&255,rgb&255,Math.round(lit*16),0,0,0,Math.round(255*shade))
      if(k>1)this.groups[level].push(i,i+k-1,i+k)
    }
  }
  finish(){
    const geometry=new T.BufferGeometry()
    const p=new Float32Array(this.points),c=new Uint8Array(this.dye)
    const data=new T.InterleavedBuffer(p,5),colors=new T.InterleavedBuffer(c,12)
    // Bake only local spill, keeping ambient, directional light, sky reflection,
    // windows and air live at all times. Store in square root space for dark wood.
    for(let i=0,j=0;i<p.length;i+=5,j+=12) {
      let r=0,g=0,b=0
      for(const l of this.lights) {
        const x=l.p[0]-p[i],y=l.p[1]-p[i+1],z=l.p[2]-p[i+2]
        const d=x*x+y*y+z*z
        if(d>l.r2)continue
        const dot=((c[j]-127)*x+(c[j+1]-127)*y+(c[j+2]-127)*z)/(127*Math.sqrt(.09+d))
        const t=1-d/l.r2,k=t*t*(.22+.78*Math.max(dot,0))/(.75+d)
        r+=l.color[0]*k;g+=l.color[1]*k;b+=l.color[2]*k
      }
      c[j+8]=Math.min(255,Math.round(Math.sqrt(r)*127))
      c[j+9]=Math.min(255,Math.round(Math.sqrt(g)*127))
      c[j+10]=Math.min(255,Math.round(Math.sqrt(b)*127))
    }
    geometry.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
    geometry.setAttribute('uv',new T.InterleavedBufferAttribute(data,2,3))
    geometry.setAttribute('normal',new T.InterleavedBufferAttribute(colors,3,0))
    geometry.setAttribute('surface',new T.InterleavedBufferAttribute(colors,1,3))
    geometry.setAttribute('pigment',new T.InterleavedBufferAttribute(colors,4,4))
    geometry.setAttribute('spill',new T.InterleavedBufferAttribute(colors,4,8))
    const [far,mid,near]=this.groups
    geometry.setIndex(far.concat(mid,near))
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
    return {geometry,smoke:this.smoke,counts:[far.length,far.length+mid.length,geometry.index!.count]}
  }
}

export class Site {
  readonly cos:number
  readonly sin:number
  constructor(readonly batch:Batch,readonly origin:V,readonly angle:number,readonly level=0,readonly station=0) {
    this.cos=Math.cos(angle)
    this.sin=Math.sin(angle)
  }
  point(x:number,y:number,z:number):V {
    return [this.origin[0]+x*this.cos+z*this.sin,this.origin[1]+y,this.origin[2]-x*this.sin+z*this.cos]
  }
  move(x:number,y:number,z:number,turn=0) {
    return new Site(this.batch,this.point(x,y,z),this.angle+turn,this.level,this.station)
  }
  lod(level:1|2) {return new Site(this.batch,this.origin,this.angle,Math.max(level,this.level),this.station)}
  shade(w:number,d:number,soft=.57,strength=.68){
    this.batch.footprints.push([this,w,d,soft,strength])
  }
  light(x:number,y:number,z:number,tint:number,power:number,radius=7) {
    this.batch.bulb(this.point(x,y,z),tint,power,radius)
  }
  vapour(x:number,y:number,z:number,size:number,drift=1) {
    this.batch.smoke.push({p:this.point(x,y,z),size,drift})
  }
  quad(a:V,b:V,c:V,d:V,paint:Paint,uv?:UV) {
    this.batch.face(this.level,[this.point(...a),this.point(...b),this.point(...c),this.point(...d)],paint,uv)
  }
  tri(a:V,b:V,c:V,paint:Paint,uv?:TriUV) {
    this.batch.face(this.level,[this.point(...a),this.point(...b),this.point(...c)],paint,uv)
  }
  panel(x:number,y:number,z:number,w:number,h:number,paint:Paint,uv?:UV) {
    // Give a hanging panel room to bow between the fixed rail and the hem.
    // All twelve patches share the same UVs across their common edges.
    if(!uv&&typeof paint!=='number'&&paint[1]===Skin.Cloth){
      for(let j=0;j<3;j++)for(let i=0;i<4;i++){
        const l=i/4,r=(i+1)/4,b=j/3,t=(j+1)/3
        const x0=x+w*(l-.5),x1=x+w*(r-.5),y0=y+h*(b-.5),y1=y+h*(t-.5)
        this.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],paint,[l,b,r,b,r,t,l,t])
      }
      return
    }
    this.quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],paint,uv)
  }
  // Centre, then full dimensions. The mask omits faces buried in a wall,
  // a pad or another part. 1 front, 2 back, 4 right, 8 left, 16 top, 32 base.
  box(x:number,y:number,z:number,w:number,h:number,d:number,paint:Paint,mask=63) {
    const l=x-w/2,r=x+w/2,a=y-h/2,b=y+h/2,m=z-d/2,n=z+d/2
    const v0=this.point(l,a,n),v1=this.point(r,a,n),v2=this.point(r,b,n),v3=this.point(l,b,n)
    const v4=this.point(l,a,m),v5=this.point(r,a,m),v6=this.point(r,b,m),v7=this.point(l,b,m)
    if(mask&1)this.batch.face(this.level,[v0,v1,v2,v3],paint)
    if(mask&2)this.batch.face(this.level,[v5,v4,v7,v6],paint)
    if(mask&4)this.batch.face(this.level,[v1,v5,v6,v2],paint)
    if(mask&8)this.batch.face(this.level,[v4,v0,v3,v7],paint)
    if(mask&16)this.batch.face(this.level,[v3,v2,v6,v7],paint)
    if(mask&32)this.batch.face(this.level,[v4,v5,v1,v0],paint)
  }
  // Beam or pipe along any pair of endpoints. A square section has true
  // width, making diagonal braces meet their posts without a 45° twist.
  beam(a:V,b:V,width:number,paint:Paint,depth=width,caps=true) {
    const axis=unit(sub(b,a))
    const u=mul(unit(cross(axis,Math.abs(axis[1])>.995?[0,0,1]:[0,1,0])),width/2)
    const v=mul(cross(axis,unit(u)),depth/2)
    const p=[sub(sub(a,u),v),sub(add(a,u),v),add(add(a,u),v),add(sub(a,u),v)]
    const q=p.map(x=>add(x,sub(b,a)))
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      this.quad(p[i],p[j],q[j],q[i],paint)
    }
    if(caps) {
      this.quad(p[3],p[2],p[1],p[0],paint)
      this.quad(q[0],q[1],q[2],q[3],paint)
    }
  }
  pipe(a:V,b:V,r:number,paint:Paint,sides=8,r2=r,caps:boolean|Paint=false) {
    const axis=unit(sub(b,a))
    const u=unit(cross(axis,Math.abs(axis[1])>.995?[0,0,1]:[0,1,0]))
    const v=cross(axis,u)
    const start:V[]=[],end:V[]=[]
    for(let i=0;i<sides;i++){
      const theta=i*Math.PI*2/sides,k=add(mul(u,Math.cos(theta)),mul(v,Math.sin(theta)))
      start.push(this.point(...add(a,mul(k,r))))
      end.push(this.point(...add(b,mul(k,r2))))
    }
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides
      this.batch.face(this.level,[start[i],start[j],end[j],end[i]],paint)
    }
    if(caps!==false) {
      const finish=caps===true?paint:caps
      this.batch.face(this.level,start.reverse(),finish)
      this.batch.face(this.level,end,finish)
    }
  }
}
