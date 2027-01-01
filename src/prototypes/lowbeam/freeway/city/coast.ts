import * as T from 'three'
import { random, type RGB } from '../../harbour/surfaces.ts'
import { seaLevel } from '../view.ts'
import type { Blocks } from './blocks.ts'
import type { Parcels } from './parcels.ts'
import type { Structure } from './port.ts'
import { inside, islands, yard } from './shore.ts'

const pitch=22

// The northern headlands shoulder the tunnels. The low islands south of
// the bay carry small clumps of wind-bent trees. Use a continuous
// surface down to the water instead of a sea wall around these islands.
export function* terrain(city: Blocks,sites: Parcels,pieces: Structure[]) {
  const rnd=random(747393)
  for (const [zone,poly] of islands) {
    if (zone!=='cape' && zone!=='flats') continue
    const high=zone==='cape'
    const xs=poly.map(p=>p[0]), zs=poly.map(p=>p[1])
    const west=Math.floor(Math.min(...xs)/pitch)-1, east=Math.ceil(Math.max(...xs)/pitch)+1
    const north=Math.floor(Math.min(...zs)/pitch)-1, south=Math.ceil(Math.max(...zs)/pitch)+1
    const nx=east-west+1
    const positions:number[]=[], colours:number[]=[], indices:number[]=[], styles:number[]=[]
    function put(x:number,y:number,z:number,c:RGB,style:number) {
      positions.push(x,y,z)
      colours.push(...c)
      styles.push(0,0,style,0)
    }
    for (let j=north;j<=south;j++) {
      for (let i=west;i<=east;i++) {
        const x=i*pitch,z=j*pitch
        const land=inside(poly,x,z,0)
        let y=seaLevel-2.1,density=0
        let c:RGB=[.004,.007,.008]
        if (land) {
          const distance=sites.distance(x,z)
          const cut=sites.free(x,z,50,50)?Math.max(0,Math.min(1,(distance-46)/140)):0
          const swell=.47+.19*Math.sin(x*.01+z*.006)+.21*Math.cos(z*.008-x*.009)+.13*Math.sin(z*.024+x*.031)
          const roughness=rnd()
          y=yard+.09+cut*(high?122:19)*(.93*swell+.07*roughness)
          const value=(.61+roughness*.48)*(.7+.46*swell)
          c=high?[.014*value,.021*value,.026*value]:[.017*value,.021*value,.018*value]
          const thicket=Math.sin(x*.019+z*.012)+.78*Math.cos(z*.023-x*.015)
          if (cut>.14 && distance<980)
            density=Math.max(0,Math.min(1,.42*thicket+.26*roughness+(high?.47:.16)))
        }
        put(x,y,z,c,-3)
        if (i>west && j>north) {
          const k=positions.length/3-1
          const hi=Math.max(y,positions[(k-1)*3+1],positions[(k-nx)*3+1],positions[(k-nx-1)*3+1])
          if (hi>seaLevel) indices.push(k-nx-1,k-1,k,k-nx-1,k,k-nx)
          // Scatter inside both actual triangles, retaining the same
          // interpolated height at the root even on a steep cutting.
          const a=positions[(k-nx-1)*3+1],b=positions[(k-nx)*3+1],c=positions[(k-1)*3+1]
          if (Math.min(a,b,c,y)<yard || density<.11) continue
          const count=Math.floor(density*(high?6.5:4.9)+rnd())
          for (let n=0;n<count;n++) {
            const u=rnd(),v=rnd()
            const ground=a*(1-Math.max(u,v))+y*Math.min(u,v)+Math.max(0,u-v)*b+Math.max(0,v-u)*c
            const broad=rnd()<(high?.19:.89),h=(high?14:6)*(.49+rnd()*.86)
            const r=h*(broad?.4+rnd()*.36:.16+rnd()*.12)
            const id=(broad?4:0)+Math.floor(rnd()*4)
            city.tree(x+(u-1)*pitch,ground-.44,z+(v-1)*pitch,h,r,id,h*(.1+.21*rnd()),.56+rnd()*.65)
          }
        }
      }
      if (j%12===0) yield
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setAttribute('tint',new T.Float32BufferAttribute(colours,3))
    geometry.setAttribute('surface',new T.Int8BufferAttribute(styles,4))
    geometry.setIndex(indices)
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
    pieces.push({geometry,name:high?'Basalt headlands':'Tidal marsh',frame:new T.Matrix4()})
    yield
  }
}
