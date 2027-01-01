import { BufferAttribute, InterleavedBuffer, type InterleavedBufferAttribute } from 'three'
import { Block, type Skin } from '../../harbour/geometry.ts'
import { CARGO, YARD, type RGB, type V } from '../../harbour/surfaces.ts'
import type { Lamps } from '../../harbour/water.ts'

type Box = {x:number,z:number,w:number,d:number,base:number,h:number}
type Flood = {x:number,z:number,h:number,colour:RGB,energy:number,range:number,blockers:Box[]}
const strip=16

// Keep a sample at the bearing and a second one just beyond it. The rest
// of the concrete can carry the much broader work-light gradients cheaply.
function stations(length:number,edges:number[],alignment=1) {
  const knots=edges.filter(x=>x>0&&x<length).sort((a,b)=>a-b)
  knots.push(length)
  const axis=[0]
  for (const b of knots) {
    const a=axis[axis.length-1],gap=b-a
    if (gap<.3 && b!==length) continue
    if(gap>6) {
      const n=Math.ceil((gap-3.4)/7)
      for(let k=0;k<=n;k++)axis.push(a+1.7+(gap-3.4)*k/n)
    } else if(gap>2.8)axis.push((a+b)*.5)
    axis.push(b)
  }
  // The city clearance survey reads four vertices at a time. Spend any
  // spare samples on the widest intervals and keep each row contiguous.
  while(axis.length%alignment) {
    let i=1
    for(let j=2;j<axis.length;j++)if(axis[j]-axis[j-1]>axis[i]-axis[i-1])i=j
    axis.splice(i,0,(axis[i]+axis[i-1])*.5)
  }
  return axis
}

// Intersect the rising segment with each nearby upright. The height
// limits how far a stack can occlude the floor. Fade very short crossings
// at the edge of the beam, leaving the open sky term alone.
function visibility(boxes:Box[],x:number,y:number,z:number,dx:number,rise:number,dz:number) {
  const ix=1/(dx||.00001),iz=1/(dz||.00001)
  let clear=1
  for(const box of boxes) {
    if(box.h<=y || box.base>=y+rise)continue
    const u=(box.x-x)*ix,v=(box.z-z)*iz
    const s=box.w*Math.abs(ix),t=box.d*Math.abs(iz)
    const depth=Math.min(u+s,v+t,(box.h-y)/rise,1)-Math.max(u-s,v-t,(box.base-y)/rise,0)
    if(depth>.001)clear=Math.min(clear,Math.max(0,1-depth*rise*1.24))
    if(!clear)break
  }
  return clear
}

const returnGain=.092

// The quay kit has one static Block per pier. Capture its real footprints
// and lamp calls as it builds, before port.ts rotates them into the city.
// All lighting is resolved in linear tint at finish(), never per frame.
export class Pier extends Block {
  private boxes:Box[]=[]
  private floods:Flood[]=[]
  private strips:{feet:Box[],lights:Flood[]}[]=[]
  private receivers:number[]=[]
  private vertices=0
  private enamel=false
  private width=0
  private depth=0

  sources(lights:Lamps):Lamps {
    return {...lights,lamp:(...args)=>{
      lights.lamp(...args)
      const [p,colour,power,,,phase]=args
      const [x,y,z]=p,h=y-YARD
      // No light through the ship or from flashing navigation marks.
      if (z>=0 || phase || h<2) return
      this.floods.push({x,z,h,colour,energy:power*Math.min(.022*h*h,6.1),range:h*1.65,blockers:[]})
    }}
  }

  override box(...args:Parameters<Block['box']>) {
    const [x,y,z,w,h,d,,skin]=args
    // Only cargo and the lower stages of the bogies. In particular, leave
    // the ship, emissive safety marks, glass and suspended load alone.
    this.enamel=z<0 && y>=YARD && (skin?.style===CARGO && y<YARD+16 ||
      !skin && y<=YARD+3 && w>1 && w<16 && d>2 && h>=1 && h<6)
    // Pick up the low transfer stools as well as the broad stacks. Keep
    // the actual overhang of each upper tier when testing a light ray.
    const base=y-YARD
    if(this.enamel || (z<0 && base>=0 && base<=.3 && d>.54 && (h>.75 || h>=.3 && d>1))) {
      this.boxes.push({x,z,w:w*.5,d:d*.5,base,h:base+h})
    }
    super.box(...args)
    this.enamel=false
  }

  override face(a:V,b:V,c:V,d:V,paint:RGB,skin?:Skin,ao?:number) {
    // Defer only the upper face of the original pour. The pile wall and
    // the replacement surface meet at exactly the same four corners.
    if(a[1]===YARD && c[1]===YARD && a[0]===0 && a[2]===0 && b[0]>0 && c[2]<0) {
      this.width=b[0]
      this.depth=-c[2]
      return
    }
    if(this.enamel && (a[1]!==c[1] || a[2]>c[2]))this.receivers.push(this.vertices)
    this.vertices+=4
    super.face(a,b,c,d,paint,skin,ao)
  }

  private at(x:number) {
    return this.strips[Math.max(0,Math.min(this.strips.length-1,Math.floor(x/strip)))]
  }

  private direct(x:number,y:number,z:number,nx=0,ny=1,nz=0):RGB {
    let r=0,g=0,b=0
    for(const light of this.at(x).lights) {
      const u=light.x-x,v=light.z-z,h=light.h-y
      const along=u*nx+h*ny+v*nz
      const d2=u*u+v*v
      if(along<=0 || h<=0 || d2>=light.range*light.range)continue
      // Cosines of the downward emitter and the receiving face, with a
      // smooth cutoff beyond the useful beam of the reflector.
      const fall=(1-d2/(light.range*light.range))/(d2+h*h+2)
      const power=light.energy*h*along*fall*fall*visibility(light.blockers,x,y,z,u,h,v)
      r+=light.colour[0]*power
      g+=light.colour[1]*power
      b+=light.colour[2]*power
    }
    return [r,g,b]
  }

  private pavement(x:number,z:number):RGB {
    const [r,g,b]=this.direct(x,0,z)
    let near=2
    for (const f of this.at(x).feet) {
      near=Math.min(near,Math.max(0,Math.abs(x-f.x)-f.w,Math.abs(z-f.z)-f.d))
    }
    const sky=.21+.79*Math.min(1,near*.57)
    return [.012*sky+r,.016*sky+.91*g,.021*sky+.79*b]
  }

  private reflected(x:number,y:number,z:number,nx:number,nz:number):RGB {
    // A point high on a stack sees further out across the apron. Check
    // the short return path too, especially between adjacent containers.
    const reach=Math.min(1.8,.72+.4*y),lift=y+.35
    const px=x+nx*reach,pz=z+nz*reach
    const clear=visibility(this.at(x).feet,px,0,pz,-nx*(reach-.05),lift,-nz*(reach-.05))
    if(!clear)return [0,0,0]
    const view=2*reach*lift/(reach*reach+lift*lift)
    const scale=returnGain*clear*view/(1+.13*y*y)
    const [r,g,b]=this.pavement(px,pz)
    return [r*scale,g*scale,b*scale]
  }

  override finish() {
    if(!this.width)return super.finish()
    const across:number[]=[],inland:number[]=[]
    const feet=this.boxes.filter(b=>b.base<=.3)
    for(const f of feet) {
      // Narrow poles and bollards need no cuts across the whole pier.
      if(f.w<1 && f.d<1)continue
      for(const k of [-1,1]){
        across.push(f.x+k*f.w)
        inland.push(-f.z+k*f.d)
      }
    }
    for(const light of this.floods) {
      // Keep a sample below each low canopy light even between stacks.
      if(light.h<10){across.push(light.x);inland.push(-light.z)}
      light.blockers=this.boxes.filter(f=>Math.abs(light.x-f.x)<light.range+f.w &&
        Math.abs(light.z-f.z)<light.range+f.d && (f.w>1 || f.d>1))
    }
    // Restrict the bake to lights and bearings that can reach this strip.
    for(let x=strip*.5;x<this.width+strip*.5;x+=strip) {
      this.strips.push({
        feet:feet.filter(f=>Math.abs(x-f.x)<strip*.5+f.w+2),
        lights:this.floods.filter(l=>Math.abs(x-l.x)<strip*.5+l.range),
      })
    }
    const xs=stations(this.width,across,4),zs=stations(this.depth,inland)
    const g=super.finish()
    const pos=g.getAttribute('position') as InterleavedBufferAttribute
    const tint=g.getAttribute('tint') as InterleavedBufferAttribute
    const skin=g.getAttribute('surface') as InterleavedBufferAttribute
    // Share each pavement vertex between adjoining panels in the same
    // interleaved draw. The existing pile wall already bounds the grid.
    const start=pos.count,stride=pos.data.stride,n=xs.length
    const count=start+n*zs.length,first=g.index!.count
    const packed=new InterleavedBuffer(new Float32Array(count*stride),stride)
    packed.array.set(pos.data.array)
    pos.data=tint.data=skin.data=packed
    const Index=count<65536?Uint16Array:Uint32Array
    const indices=new Index(first+6*(n-1)*(zs.length-1))
    indices.set(g.index!.array)
    let cursor=first
    for(let j=0;j<zs.length;j++)for(let i=0;i<n;i++){
      const k=start+j*n+i,x=xs[i],z=-zs[j]
      pos.setXYZ(k,x,YARD,z)
      tint.setXYZ(k,...this.pavement(x,z))
      skin.setZ(k,-2)
      if(!i||!j)continue
      indices[cursor++]=k-n-1;indices[cursor++]=k-n;indices[cursor++]=k
      indices[cursor++]=k-n-1;indices[cursor++]=k;indices[cursor++]=k-1
    }
    g.setIndex(new BufferAttribute(indices,1))

    // The ground-facing parts of the crane and the lower containers see
    // a little diffuse light from the patch immediately outside the face.
    for(const i of this.receivers) {
      const dx=pos.getX(i+1)-pos.getX(i),dz=pos.getZ(i+1)-pos.getZ(i)
      const span=Math.hypot(dx,dz)
      const flat=pos.getY(i+2)===pos.getY(i)
      const nx=flat?0:-dz/span,nz=flat?0:dx/span
      for(let k=i;k<i+4;k++){
        const x=pos.getX(k),y=pos.getY(k)-YARD,z=pos.getZ(k)
        const light=this.direct(x+nx*.055,y+.04,z+nz*.055,nx,flat?1:0,nz)
        const patch=flat || y>6 ? undefined : this.reflected(x,y,z,nx,nz)
        // The kit already paints the safety stripes for distance. Limit
        // their response near a lamp so a bogie never becomes a light.
        const ao=flat?.51:.37+.25*Math.min(1,y/4)
        const reflect=(base:number,j:number)=>base/(1+2*base)*(ao+1.18*light[j]/(.085+light[j]))+
          (patch?patch[j]*Math.min(1,base*22):0)
        tint.setXYZ(k,reflect(tint.getX(k),0),reflect(tint.getY(k),1),reflect(tint.getZ(k),2))
      }
    }
    return g
  }
}
