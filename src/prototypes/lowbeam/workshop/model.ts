/** Metres, Y up. Each wall has a local frame, with +Z pointing into the bay.
 * The same quads feed the light baker and the in-game indexed batches. */
export type V = [number, number, number]
export type Finish = number | readonly [tint: number, surface: number, emission?: number]
export const SLAB=1, CEMENT=2, ENAMEL=3, ALLOY=4, TYRE=5, PANEL=6, WOOD=7, WALL=8, GLASS=9
export const BRUSHED=19, LETTERING=20
export const paint = (tint:number):Finish => [tint, ENAMEL]
export const steel = (tint:number):Finish => [tint, ALLOY]
export const light = (tint:number, power:number):Finish => [tint, 0, power]
// Large wall markings get 512 × 256 cells. Labels on parts and cabinets
// use a quarter of that area. Keep this order in sync with ink.py.
const signs=[0,1,2,3,16,21,24,26]
const labels=[...signs,...Array.from({length:32},(_,i)=>i).filter(i=>!signs.includes(i))]
export const graphic = (i:number, tint=0xffffff, power=0):Finish => [tint, LETTERING+labels.indexOf(i), power]
export const iron=steel(0x495157), zinc=steel(0xb1b5ae), brass=steel(0xbb8959)
export const black=paint(0x24282a), rubber:Finish=[0x24252a,TYRE], red=paint(0xb13922)
export const safety=paint(0xe8a033), blue=paint(0x305971), ivory=paint(0xc9c7ab)
export const concrete:Finish=[0xa3a39b,CEMENT]
export const tau=Math.PI*2
export const plus=(a:V,b:V):V=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const times=(v:V,k:number):V=>[v[0]*k,v[1]*k,v[2]*k]
export const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const length=(a:V)=>Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2])
export const unit=(v:V)=>times(v,1/Math.max(1e-9,length(v)))
export function random(seed:number) {
  return () => ((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
}

export type Zone='floor'|'shell'|'detail'|'top'|'quay'|'glass'|'crew'|'contact'|'caster'
type Shape='flat'|'edge'|readonly [V,V]|readonly [V,V,V,V]
export interface Face {
  a:V; b:V; c:V; d:V
  finish:Finish
  zone:Zone
  shape:Shape
  support?:Face
  w:number; h:number; x:number; y:number
}
export interface Source {
  pos:V; u:V; v:V; direction:V; tint:number; intensity:number; focus:number
}
interface Model {faces:Face[]; lights:Source[]; fixtures?:Face[]}
interface Mount {side:'front'|'top'; build:(s:Frame)=>void}
const origin:V=[0,0,0]

export class Frame {
  readonly model:Model
  readonly zone:Zone
  private readonly pivot:V
  private readonly ca:number
  private readonly sa:number
  private readonly angle:number
  readonly density:number

  constructor(model:Model={faces:[],lights:[]},zone:Zone='shell',pivot:V=origin,angle=0,density=16) {
    this.model=model
    this.zone=zone
    this.pivot=pivot
    this.angle=angle
    this.density=density
    this.ca=Math.cos(angle)
    this.sa=Math.sin(angle)
  }
  dir([x,y,z]:V):V { return [x*this.ca+z*this.sa,y,z*this.ca-x*this.sa] }
  point(x:number,y:number,z:number):V {
    return [this.pivot[0]+x*this.ca+z*this.sa,this.pivot[1]+y,this.pivot[2]+z*this.ca-x*this.sa]
  }
  at(x:number,y:number,z:number,angle=0) {
    return new Frame(this.model,this.zone,this.point(x,y,z),this.angle+angle,this.density)
  }
  part(zone:Zone,density=this.density) {
    return new Frame(this.model,zone,this.pivot,this.angle,density)
  }
  lamp(pos:V,u:V,v:V,direction:V,tint:number,intensity:number,focus=1) {
    this.model.lights.push({pos:this.point(...pos),u:this.dir(u),v:this.dir(v),direction:this.dir(unit(direction)),tint,intensity,focus})
  }
  private quad(a:V,b:V,c:V,d:V,finish:Finish,shape:Shape='flat') {
    const k=typeof finish!=='number' && finish[2] ? 0 : this.density
    // Equal lengths can land a few ulps either side of a half texel after
    // rotation. Resolve ties consistently in the offline and browser packers.
    const w=1+Math.round(length(sub(b,a))*k+1e-6)
    const h=1+Math.round(length(sub(d,a))*k+1e-6)
    this.model.faces.push({a,b,c,d,finish,zone:this.zone,shape,w,h,x:0,y:0})
  }
  face(a:V,b:V,c:V,d:V,finish:Finish,normals?:readonly [V,V,V,V]) {
    this.quad(this.point(...a),this.point(...b),this.point(...c),this.point(...d),finish,normals)
  }
  front(x:number,y:number,z:number,w:number,h:number,f:Finish) {
    this.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],f)
  }
  horizontal(x:number,y:number,z:number,w:number,d:number,f:Finish,down=false) {
    const u=down?-w/2:w/2
    this.face([x-u,y,z+d/2],[x+u,y,z+d/2],[x+u,y,z-d/2],[x-u,y,z-d/2],f)
  }
  private prism(a:V,b:V,c:V,d:V,p:V,q:V,r:V,s:V,f:Finish) {
    this.quad(a,b,c,d,f,'edge')
    this.quad(q,p,s,r,f,'edge')
    this.quad(p,a,d,s,f,'edge')
    this.quad(b,q,r,c,f,'edge')
    this.quad(d,c,r,s,f,'edge')
    this.quad(p,q,b,a,f,'edge')
  }
  // Position the base, so the feet of objects share the same support plane.
  box(x:number,y:number,z:number,w:number,h:number,d:number,f:Finish,mount?:Mount) {
    const l=x-w/2,r=x+w/2,n=z-d/2,t=z+d/2,e=y+h
    const first=this.model.faces.length
    this.prism(this.point(l,y,t),this.point(r,y,t),this.point(r,e,t),this.point(l,e,t),
      this.point(l,y,n),this.point(r,y,n),this.point(r,e,n),this.point(l,e,n),f)
    // Keep loose fittings out of the baker's writable chart inventory.
    // They borrow light from the front or top face of this prism.
    if(mount) {
      const panel=this.model.faces[first+(mount.side==='top'?4:0)]
      const faces=this.model.fixtures??=[]
      const start=faces.length
      mount.build(new Frame({faces,lights:this.model.lights},'detail',this.pivot,this.angle,0))
      for(let i=start;i<faces.length;i++)faces[i].support=panel
    }
  }
  beam(a:V,b:V,w:number,d:number,f:Finish) {
    const axis=unit(sub(b,a)), side=unit(cross(axis, Math.abs(axis[2])>.98 ? [1,0,0]:[0,0,1]))
    const depth=cross(side,axis)
    const corner=(p:V,i:number,j:number)=>this.point(...plus(plus(p,times(side,i*w/2)),times(depth,j*d/2)))
    this.prism(corner(a,-1,1),corner(a,1,1),corner(b,1,1),corner(b,-1,1),
      corner(a,-1,-1),corner(a,1,-1),corner(b,1,-1),corner(b,-1,-1),f)
  }
  tube(a:V,b:V,radius:number,f:Finish,n=10,end=radius,cap=true) {
    const axis=unit(sub(b,a)), side=unit(cross(axis,Math.abs(axis[2])>.98?[1,0,0]:[0,0,1]))
    const depth=cross(side,axis)
    const p=this.point(...a), q=this.point(...b)
    let u=plus(p,times(this.dir(side),radius)), v=plus(q,times(this.dir(side),end))
    const slope=this.dir(times(axis,(radius-end)/Math.max(.0001,length(sub(b,a)))))
    let normal=unit(plus(this.dir(side),slope))
    for(let i=1;i<=n;i++) {
      const angle=tau*i/n
      const radial=this.dir(plus(times(side,Math.cos(angle)),times(depth,Math.sin(angle))))
      const r=plus(p,times(radial,radius)), s=plus(q,times(radial,end))
      const next=unit(plus(radial,slope))
      this.quad(u,v,s,r,f,n>=8?[normal,next]:'flat')
      normal=next
      if(cap) {
        this.quad(p,u,r,p,f)
        this.quad(q,s,v,q,f)
      }
      u=r
      v=s
    }
  }
  cable(points:V[],r:number,f:Finish,n=6) {
    for(let i=1;i<points.length;i++) this.tube(points[i-1],points[i],r,f,n,r,false)
  }
}

// One texel for thin fittings. Face UVs land on pixel centres, and this
// lightmap uses bilinear filtering only, so unrelated charts need no gutter.
export const ATLAS_WIDTH=2048
export function pack(faces:Face[],fixtures:Face[]=[]) {
  // Lowest fit against the occupied skyline. This lets the long thin pipe
  // charts pack alongside the floor, instead of consuming an entire row.
  const steps=[{x:0,y:0},{x:ATLAS_WIDTH,y:0}]
  let height=0
  for(const f of faces.slice().sort((a,b)=>b.h-a.h||b.w-a.w)) {
    let begin=0,end=0,best=Infinity
    for(let i=0;i<steps.length-1;i++){
      const edge=steps[i].x+f.w
      if(edge>ATLAS_WIDTH)break
      let y=steps[i].y,j=i+1
      if(y>=best)continue
      while(steps[j].x<edge)y=Math.max(y,steps[j++].y)
      if(y<best) {
        begin=i
        end=j
        best=y
        if(!y)break
      }
    }
    f.x=steps[begin].x
    f.y=best
    const x=f.x+f.w,top=best+f.h
    height=Math.max(height,top)
    const add=begin===0||steps[begin-1].y!==top?[{x:f.x,y:top}]:[]
    if(steps[end].x!==x)add.push({x,y:steps[end-1].y})
    else if(steps[end].y===top&&end<steps.length-1)end++
    steps.splice(begin,end-begin,...add)
  }
  // Sample the parent at the projected centre of each small fitting,
  // clamped to its outermost texel centres. Keep each face a single probe.
  for(const f of fixtures)if(f.support) {
    const panel=f.support
    const centre=times(plus(plus(f.a,f.b),plus(f.c,f.d)),.25)
    const p=sub(centre,panel.a)
    const along=([x,y,z]:V)=>Math.min(1,Math.max(0,(p[0]*x+p[1]*y+p[2]*z)/(x*x+y*y+z*z)))
    f.x=panel.x+along(sub(panel.b,panel.a))*(panel.w-1)
    f.y=panel.y+along(sub(panel.d,panel.a))*(panel.h-1)
  }
  return height
}
