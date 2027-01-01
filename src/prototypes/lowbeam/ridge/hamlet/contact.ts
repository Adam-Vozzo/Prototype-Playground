import * as T from 'three'
import {ridge} from '../route.ts'
import type {Site} from './model.ts'

// The forecourt UVs are station and setback in metres. Four narrow rows
// hold only the built-up reaches, with no map allocated for the 4 km forest.
const width=3072,rows=4,stride=160,scale=width/640
const starts=[-188,568,4920,5740]

export const contactGLSL=/* glsl */`
uniform sampler2D contact;
float yardShade(vec2 uv){
  vec2 row=uv.x<200.?vec2(${starts[0]}.,0.):uv.x<1200.?vec2(${starts[1]}.,1.):
    uv.x<5200.?vec2(${starts[2]}.,2.):vec2(${starts[3]}.,3.);
  vec2 a=vec2((uv.x-row.x)/640.,(row.y+(uv.y-4.)/20.)*.25);
  return 1.-texture2D(contact,a).r;
}`

export class Contacts {
  pixels=new Uint8Array(width*stride*rows)
  stamp(site:Site,w:number,d:number,soft:number,strength:number) {
    const s=site.station,origin=site.origin
    const row=s<200?0:s<1200?1:s<5200?2:3
    const initial=ridge.frame(s)
    const x0=origin[0]-initial.p.x,z0=origin[2]-initial.p.z
    const center=s+x0*initial.r.z-z0*initial.r.x
    const radius=(w+d)*.635+soft*1.33+3.5
    const first=Math.max(0,Math.floor((center-radius-starts[row])*scale))
    const last=Math.min(width-1,Math.ceil((center+radius-starts[row])*scale))
    for(let i=first;i<=last;i++){
      const at=starts[row]+(i+.5)/scale,k=Math.floor(at),f=at-k
      const a=ridge.frame(k),b=ridge.frame(k+1)
      const x=a.p.x+(b.p.x-a.p.x)*f-origin[0],z=a.p.z+(b.p.z-a.p.z)*f-origin[2]
      const rx=a.r.x+(b.r.x-a.r.x)*f,rz=a.r.z+(b.r.z-a.r.z)*f
      const left=-(x*site.cos-z*site.sin),right=-(x*site.sin+z*site.cos)
      const u=rx*site.cos-rz*site.sin,v=rx*site.sin+rz*site.cos
      const set=x*rx+z*rz
      const lo=Math.max(0,Math.floor((set-radius-4)*8))
      const hi=Math.min(stride-1,Math.ceil((set+radius-4)*8))
      for(let j=lo;j<=hi;j++) {
        const back=4+(j+.5)/8
        const dx=Math.max(0,Math.abs(left+u*back)-w*.5)
        const dz=Math.max(0,Math.abs(right+v*back)-d*.5)
        const a=1-(dx*dx+dz*dz)/(soft*soft)
        if(a<=0)continue
        const offset=(row*stride+j)*width+i
        this.pixels[offset]=Math.max(this.pixels[offset],Math.round(a*a*strength*255))
      }
    }
  }
  texture() {
    const t=new T.DataTexture(this.pixels,width,stride*rows,T.RedFormat)
    t.magFilter=T.LinearFilter
    t.minFilter=T.LinearMipmapLinearFilter
    t.generateMipmaps=true
    t.needsUpdate=true
    return t
  }
}
