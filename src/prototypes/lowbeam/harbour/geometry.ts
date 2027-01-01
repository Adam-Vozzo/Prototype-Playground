import * as T from 'three'
import { dye, type RGB, type V } from './surfaces'

export type Skin = {
  style: number
  cols: number
  rows: number
  gain: number
  u: number
  v: number
  ends?: number
}

// One interleaved buffer per city block. The same opaque pass draws the
// piers, painted steel, lit strips and all the different building faces.
export class Block {
  private data: number[] = []

  // Bake a pier's own grid into the same static batch as its neighbours.
  append(part: Block, x: number, z: number, yaw: number) {
    const c = Math.cos(yaw), s = Math.sin(yaw), a=part.data
    for (let i=0; i<a.length; i+=10) {
      this.data.push(x+c*a[i]-s*a[i+2],a[i+1],z+s*a[i]+c*a[i+2],
        a[i+3],a[i+4],a[i+5],a[i+6],a[i+7],a[i+8],a[i+9])
    }
  }

  face(a: V, b: V, c: V, d: V, tint: RGB, skin?: Skin, ao = 1) {
    const u = skin?.u ?? 0, v = skin?.v ?? 0
    const s = u + (skin?.cols ?? 0), t = v + (skin?.rows ?? 0)
    const k = skin?.style ?? -1, g = skin?.gain ?? 0
    const [r, green, blue] = tint
    this.data.push(
      a[0], a[1], a[2], r*ao, green*ao, blue*ao, u,v,k,g,
      b[0], b[1], b[2], r*ao, green*ao, blue*ao, s,v,k,g,
      c[0], c[1], c[2], r, green, blue, s,t,k,g,
      d[0], d[1], d[2], r, green, blue, u,t,k,g,
    )
  }

  // y is the base. Grounded volumes omit the bottom.
  box(x: number, y: number, z: number, w: number, h: number, d: number,
      tint: RGB, skin?: Skin, suspended = false) {
    const l = x - w*.5, r = x + w*.5, n = z - d*.5, f = z + d*.5, t = y+h
    const ao = skin ? .42 : .79
    const end = skin && { ...skin, cols: skin.ends ?? Math.max(1, Math.round(skin.cols*d/w)), u: skin.u + skin.cols }
    this.face([l,y,f],[r,y,f],[r,t,f],[l,t,f],tint, skin, ao)
    this.face([r,y,n],[l,y,n],[l,t,n],[r,t,n],dye(tint,.69), skin && { ...skin, u: skin.u + 9 }, ao)
    this.face([r,y,f],[r,y,n],[r,t,n],[r,t,f],dye(tint,.48), end, ao)
    this.face([l,y,n],[l,y,f],[l,t,f],[l,t,n],dye(tint,.77), end && { ...end, u: end.u - 5 }, ao)
    this.face([l,t,f],[r,t,f],[r,t,n],[l,t,n],dye(tint,1.17))
    if (suspended) this.face([l,y,n],[r,y,n],[r,y,f],[l,y,f],dye(tint,.48))
  }

  // Rectangular girder, oriented to the two actual joints. Work lights can
  // colour one end much more than the other without adding dynamic lights.
  beam(a: V, b: V, w: number, tint: RGB, depth = w, falloff = 1, cap = false) {
    let dx = b[0]-a[0], dy = b[1]-a[1], dz = b[2]-a[2]
    const scale = 1 / Math.hypot(dx,dy,dz)
    dx *= scale; dy *= scale; dz *= scale
    const n = Math.hypot(dx,dy)
    const u = n > .001 ? dy/n : 1, v = n > .001 ? -dx/n : 0
    const p = v*dz, q = -u*dz, r = u*dy - v*dx
    function corner(at: V, i: number, j: number): V {
      return [at[0]+i*u+j*p,at[1]+i*v+j*q,at[2]+j*r]
    }
    const l = -w/2, s = w/2, back = -depth/2, front = depth/2
    const A = corner(a,l,front), B = corner(a,s,front), C = corner(a,s,back), D = corner(a,l,back)
    const E = corner(b,l,front), F = corner(b,s,front), G = corner(b,s,back), H = corner(b,l,back)
    this.face(A,B,F,E,tint,undefined,falloff)
    this.face(B,C,G,F,dye(tint,.51),undefined,falloff)
    this.face(C,D,H,G,dye(tint,.77),undefined,falloff)
    this.face(D,A,E,H,dye(tint,.57),undefined,falloff)
    if (cap) {
      this.face(E,F,G,H,tint)
      this.face(D,C,B,A,dye(tint,falloff*.49))
    }
  }

  cylinder(x: number, y: number, z: number, radius: number, h: number,
           tint: RGB, sides = 14, top = radius) {
    for (let i=0; i<sides; i++) {
      const a = i * 2*Math.PI / sides, b = (i+1) * 2*Math.PI / sides
      const c = Math.cos(a), s = Math.sin(a), d = Math.cos(b), f = Math.sin(b)
      const A: V = [x+top*c,y+h,z-top*s], B: V = [x+top*d,y+h,z-top*f]
      this.face([x+radius*c,y,z-radius*s],[x+radius*d,y,z-radius*f],B,A,
        dye(tint, .64+.35*Math.sin(a-.86)),undefined,.46)
      if (i % 2 === 0) {
        const g = (i+2)*2*Math.PI/sides
        this.face(A,B,[x+top*Math.cos(g),y+h,z-top*Math.sin(g)],[x,y+h,z],dye(tint,.85))
      }
    }
  }

  finish() {
    const count = this.data.length / 10
    const geometry = new T.BufferGeometry()
    const buffer = new T.InterleavedBuffer(new Float32Array(this.data), 10)
    geometry.setAttribute('position', new T.InterleavedBufferAttribute(buffer,3,0))
    geometry.setAttribute('tint', new T.InterleavedBufferAttribute(buffer,3,3))
    geometry.setAttribute('surface', new T.InterleavedBufferAttribute(buffer,4,6))
    const indices = count < 65536 ? new Uint16Array(count*1.5) : new Uint32Array(count*1.5)
    for (let i=0,j=0; i<count; i+=4, j+=6) {
      indices[j] = i; indices[j+1] = i+1; indices[j+2] = i+2
      indices[j+3] = i; indices[j+4] = i+2; indices[j+5] = i+3
    }
    geometry.setIndex(new T.BufferAttribute(indices,1))
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
    this.data = []
    return geometry
  }
}

export function blocks() {
  const lots = new Map<number, Block>()
  const at = (x: number, z: number) => {
    const id = Math.floor(x/450)*100 + Math.floor(z/450)
    let lot = lots.get(id)
    if (!lot) { lot = new Block(); lots.set(id,lot) }
    return lot
  }
  return { at, lots }
}

export type Lots = ReturnType<typeof blocks>
