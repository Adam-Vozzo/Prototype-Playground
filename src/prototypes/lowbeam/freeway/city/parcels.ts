import * as T from 'three'
import { allLinks } from '../layout/index.ts'

// Every site is tested against all crossing carriageways, including the
// shafts and tunnel approaches. Height never grants permission to build
// underneath another district's deck.
type Sample = { x: number; z: number }
type Span = { l: number; n: number; r: number; f: number; points: Sample[] }
type Lot = [x: number,z: number,halfWidth: number,halfDepth: number]

const pitch=256
const key=(x: number,z: number)=>x*1024+z
export class Parcels {
  private roads=new Map<number,Span[]>()
  private kept=new Map<number,Lot[]>()

  constructor() {
    const p=new T.Vector3()
    for (const road of allLinks) {
      for (let s=0;s<road.length;s+=96) {
        const points: Sample[]=[]
        let l=Infinity,r=-Infinity,n=Infinity,f=-Infinity
        for (let i=0;i<=96;i+=6) {
          road.at(Math.min(s+i,road.length),0,0,p)
          l=Math.min(l,p.x)
          n=Math.min(n,p.z)
          r=Math.max(r,p.x)
          f=Math.max(f,p.z)
          points.push({x:p.x,z:p.z})
          if (s+i>=road.length) break
        }
        const part={points,l,n,r,f}
        // Include this 96 m span in each cell where a site could need it.
        for (let x=Math.floor((l-1150)/pitch);x<=Math.floor((r+1150)/pitch);x++) {
          for (let z=Math.floor((n-1150)/pitch);z<=Math.floor((f+1150)/pitch);z++) {
            const k=key(x,z)
            let bin=this.roads.get(k)
            if (!bin) { bin=[]; this.roads.set(k,bin) }
            bin.push(part)
          }
        }
      }
    }
  }

  // Minimum horizontal distance to a rectangle, rounded down by half the
  // road sampling interval to cover the space between the survey stations.
  distance(x: number,z: number,w=0,d=0,nearest?: Sample) {
    const spans=this.roads.get(key(Math.floor(x/pitch),Math.floor(z/pitch)))
    if (!spans) return Infinity
    const a=x-.5*w,b=x+.5*w,c=z-.5*d,e=z+.5*d
    let best=Infinity
    for (const span of spans) {
      const u=Math.max(a-span.r,span.l-b,0),v=Math.max(c-span.f,span.n-e,0)
      if (u*u+v*v>=best) continue
      for (const p of span.points) {
        const dx=Math.max(a-p.x,p.x-b,0),dz=Math.max(c-p.z,p.z-e,0)
        const delta=dx*dx+dz*dz
        if (delta<best) {
          best=delta
          if (nearest) { nearest.x=p.x; nearest.z=p.z }
        }
      }
    }
    return Math.sqrt(best)-3
  }

  reserve(x: number,z: number,w: number,d: number) {
    const lot:Lot=[x,z,w*.5,d*.5]
    for (let i=Math.floor((x-w*.5)/pitch);i<=Math.floor((x+w*.5)/pitch);i++) {
      for (let j=Math.floor((z-d*.5)/pitch);j<=Math.floor((z+d*.5)/pitch);j++) {
        const label=key(i,j)
        const lots=this.kept.get(label)
        if (lots) lots.push(lot)
        else this.kept.set(label,[lot])
      }
    }
  }

  free(x: number,z: number,w: number,d: number) {
    for (let i=Math.floor((x-w*.5)/pitch);i<=Math.floor((x+w*.5)/pitch);i++) {
      for (let j=Math.floor((z-d*.5)/pitch);j<=Math.floor((z+d*.5)/pitch);j++) {
        const lots=this.kept.get(key(i,j))
        if (!lots) continue
        for (const [u,v,a,b] of lots) {
          if (Math.abs(x-u)<a+w*.5 && Math.abs(z-v)<b+d*.5) return false
        }
      }
    }
    return true
  }
}
