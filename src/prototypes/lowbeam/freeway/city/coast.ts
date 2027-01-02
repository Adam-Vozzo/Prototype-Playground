import * as T from 'three'
import { dye, random, type RGB } from '../../harbour/surfaces.ts'
import { clamp, smooth } from '../../route.ts'
import { seaLevel } from '../view.ts'
import type { Blocks } from './blocks.ts'
import type { Parcels } from './parcels.ts'
import type { Structure } from './port.ts'
import { beaconHill, inside, islands, yard } from './shore.ts'

const pitch=22
type Sample={x:number,z:number,shore:number,rise:number,road:number,y:number,id:number,index:number}

// A signed distance to the surveyed bank, positive inland. Small coves
// displace the waterline by at most 6 m. The channel marks are 21 m out.
function bank(poly:[number,number][],x:number,z:number) {
  let d2=132**2
  for (let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const [a,b]=poly[i],dx=poly[j][0]-a,dz=poly[j][1]-b
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz))
    d2=Math.min(d2,(x-a-dx*t)**2+(z-b-dz*t)**2)
  }
  const d=(inside(poly,x,z,0)?1:-1)*Math.sqrt(d2)
  return d+3.6*Math.sin(x*.057+z*.032)+1.7*Math.sin(z*.075-x*.039)+.7*Math.cos(x*.19+z*.14)
}

function thicket(x:number,z:number) {
  return Math.sin(x*.019+z*.012)+.78*Math.cos(z*.023-x*.015)
}

// A narrow tidal run clears a strip through the grasses. Its edge feeds
// the tallest fans. Inland the patches follow the folds in the hillside.
function tide(x:number,z:number) {
  return Math.abs(Math.sin(x*.028+z*.019+.74*Math.sin(z*.034-x*.016)))
}

function edgeKey(a:Sample,b:Sample) {
  const last=Math.max(a.id,b.id)
  return last*(last+1)/2+Math.min(a.id,b.id)
}

// Work on the actual finished triangles. The roots of the smaller fans
// follow the same tidal channels as the silt. No second height field.
function plant(city:Blocks,sites:Parcels,rnd:()=>number,high:boolean,
               a:Sample,b:Sample,c:Sample,area:number) {
  if (Math.min(a.road,b.road,c.road)<49 || Math.max(a.road,b.road,c.road)>1010) return
  const shore=(a.shore+b.shore+c.shore)/3
  const low=high?shore<56:shore<67
  if (shore<(high?42:7)) return
  const dx=b.x-a.x,dz=b.z-a.z,ex=c.x-a.x,ez=c.z-a.z
  const dy=b.y-a.y,ey=c.y-a.y
  const slope=Math.hypot(dy*ez-ey*dz,dx*ey-ex*dy)/(2*area)
  if (slope>(low?.73:1.08)) return
  const mx=(a.x+b.x+c.x)/3,mz=(a.z+b.z+c.z)/3
  const cover=thicket(mx,mz)
  const reeds=low && !high
  const tuft=.5+.24*Math.cos(mx*.183+mz*.044)+.26*Math.sin(mz*.16-mx*.078)
  const density=reeds?smooth(.29-.39*cover+.87*(tuft-.37)):clamp((high?.61:.29)+.45*cover)
  const count=Math.floor(area*density/(reeds?33:high?78:98)+rnd())
  // Ferns and sasa under the station grove break up the thin trunks
  // seen at road height. Use the same bearing triangle for each cluster.
  const wood=high && shore>60 && slope<.78 && (mx-beaconHill.x)**2+(mz-beaconHill.z)**2<268**2
  const fans=wood?Math.floor(area*density/58+rnd()):0
  for (let k=0;k<count+fans;k++) {
    let u=rnd(),v=rnd()
    if (u+v>1) { u=1-u;v=1-v }
    const x=a.x+u*dx+v*ex,z=a.z+u*dz+v*ez,y=a.y+u*dy+v*ey
    if (y<seaLevel+(reeds?.17:3.58) || (reeds && tide(x,z)<.23)) continue
    if (high && a.shore+u*(b.shore-a.shore)+v*(c.shore-a.shore)<44) continue
    if (k>=count) {
      const h=.92+rnd()*1.93,r=h*(.83+.41*rnd())
      if (sites.free(x,z,3*r,3*r)) city.tree(x,y-.18,z,h,r,rnd()<.55?8:9,0,.67+.37*rnd())
      continue
    }
    const scrub=low || slope>.72 || rnd()<.13
    const broad=scrub || rnd()<(high?.19:.89)
    const h=(reeds?1.17+tuft:scrub?4.2:high?14:6)*(.56+rnd()*.82)
    const r=h*(reeds?.95+rnd()*.59:broad?.44+rnd()*.31:.17+rnd()*.11)
    const span=2*(r+h*(reeds?.34:.08))
    if (!sites.free(x,z,span,span)) continue
    const id=reeds?(rnd()<.13+.26*tuft?11:10):(broad?4:0)+Math.floor(rnd()*4)
    city.tree(x,y-(scrub?.16:.29),z,h,r,id,scrub?0:h*(.13+.16*rnd()),.68+rnd()*.62)
  }
}

// The northern islands and the mud flats share one mesh and one material
// per island. Cut the existing 22 m survey along shore contours instead
// of subdividing entire hillsides to the resolution of the wet ledges.
export function* terrain(city:Blocks,sites:Parcels,pieces:Structure[]) {
  for (const [zone,poly] of islands) {
    if (zone!=='cape' && zone!=='flats') continue
    const high=zone==='cape'
    const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1])
    const west=Math.floor(Math.min(...xs)/pitch)-1,east=Math.ceil(Math.max(...xs)/pitch)+1
    const north=Math.floor(Math.min(...zs)/pitch)-1,south=Math.ceil(Math.max(...zs)/pitch)+1
    const trees=random(747393+west),rock=random(18922+north)
    const positions:number[]=[],colours:number[]=[],indices:number[]=[]
    const cuts=new Map<number,Sample>()
    const bands=high?[1.75,5,12,25,39]:[-2,7,29,60]
    let serial=0
    function vertex(x:number,y:number,z:number,c:RGB) {
      // Unlit rock and marsh receive only a cool fraction of open sky.
      const sky=.24*65535
      colours.push(Math.round(sky*c[0]),Math.round(sky*c[1]),Math.round(sky*c[2]))
      return positions.push(x,y,z)/3-1
    }
    function point(x:number,z:number,shore:number,rise:number,road:number):Sample {
      const grain=.5+.24*Math.sin(.13*x+.091*z)+.26*Math.cos(.053*x-.12*z)
      const wet=high?.61+grain*1.09:.41+grain*.61
      let h=shore<0?Math.max(-2.15,.24*shore):wet*clamp(shore/(high?12:32))
      if (high && shore>12) {
        // Change the pitch at the head of the talus and again at the
        // brow. The brow follows the ridge, with the shorter cuts below.
        const knee=.068+.108*grain
        const brow=.61+.084*Math.sin(x*.054-z*.035)+.053*Math.cos(x*.086+z*.061)
        const weight=knee*smooth((shore-12)/13)+(brow-knee)*smooth((shore-25)/14)
          +(1-brow)*smooth((shore-39)/24)
        h+=(rise-h)*weight
      } else if (!high && shore>0) {
        h+=(rise-h)*smooth((shore-32)/70)
        if (shore<71) h-=1.53*(1-smooth(tide(x,z)*3.4))*(1-smooth(shore/71))
      }
      return {x,y:seaLevel+h,z,shore,rise,road,id:serial++,index:-1}
    }
    function survey(x:number,z:number) {
      let shore=bank(poly,x,z)
      if (shore< -35) return point(x,z,shore,0,1200)
      // Coalesce near-coincident cuts before rounding world coordinates
      // to floats. A bank vertex on the contour can be shared directly.
      for (const d of bands) if (Math.abs(shore-d)<.055) shore=d
      const road=Math.min(1200,sites.distance(x,z))
      const swell=.47+.19*Math.sin(x*.01+z*.006)+.21*Math.cos(z*.008-x*.009)+.13*Math.sin(z*.024+x*.031)
      const hill=clamp(.97*swell+.03*Math.sin(z*.082+x*.079))
      const radius=Math.hypot(x-beaconHill.x,z-beaconHill.z)
      let cut=clamp((road-46)/140)
      // Keep the reservation. Grade the circular station spur into the
      // natural ridge rather than exposing the square parcel boundary.
      let rise=yard+.09-seaLevel
      if (high && radius<156) {
        const bench=1-smooth((radius-42)/93)
        rise+=bench*(beaconHill.pad-yard-.96)*smooth((road-40)/35)
        cut*=1-bench
      } else if (!sites.free(x,z,50,50)) cut=0
      rise+=cut*hill*(high?122:19)
      return point(x,z,shore,rise,road)
    }
    function ground(p:Sample) {
      if (p.index!==-1) return p.index
      const {x,z,y,shore}=p
      const v=.87+.13*Math.sin(x*.091+z*.057)+.14*Math.cos(z*.061-x*.098)
      const shade=1-.24*clamp(.52+.46*thicket(x,z))
      const h=y-seaLevel
      let colour:RGB
      if (h<=0) colour=[.01,.018,.026]
      else if (high && h<.25) {
        const salt=smooth(.39+.35*Math.sin(x*.22+z*.16)+.42*Math.cos(x*.112-z*.039))
        colour=dye([.028,.042,.048],.48+salt)
      } else if (!high && h<.27) colour=[.014,.023,.029]
      else if (high) colour=shore<13?[.022,.033,.039]:shore<28?[.033,.037,.042]:
        shore<46?[.021,.028,.033]:[.018*shade,.026*shade,.027*shade]
      else colour=shore<22?[.031,.034,.032]:shore<65?[.029,.032,.022]:[.021*shade,.027*shade,.021*shade]
      p.index=vertex(x,y,z,dye(colour,v))
      return p.index
    }
    function face(a:Sample,b:Sample,c:Sample) {
      const area=((b.z-a.z)*(c.x-a.x)-(c.z-a.z)*(b.x-a.x))*.5
      if (area<=0 || Math.max(a.y,b.y,c.y)<=seaLevel) return
      indices.push(ground(a),ground(b),ground(c))
      plant(city,sites,trees,high,a,b,c,area)
    }
    function fan(row:Sample[]) {
      for (let i=2;i<row.length;i++) face(row[0],row[i-1],row[i])
    }

    // Rings start below the tide. The upper rock breaks along a common
    // dip, with a wide apron of scree in front of it. Detached fragments
    // lose the middle ring and lie over on the wet shelf.
    function join(base:number,rows:number) {
      for (let i=0;i<5;i++) {
        const p=base+i*rows,q=base+((i+1)%5)*rows
        for (let k=0;k<rows-1;k++) {
          indices.push(p+k,q+k,q+k+1,p+k,q+k+1,p+k+1)
        }
        if (i>0 && i<4) indices.push(base+rows-1,p+rows-1,q+rows-1)
      }
    }
    function ledge(a:Sample,b:Sample,inland:Sample,toe:boolean) {
      const length=Math.hypot(b.x-a.x,b.z-a.z)
      if (length<3.6 || Math.min(a.road,b.road)<68) return
      let ux=(b.x-a.x)/length,uz=(b.z-a.z)/length
      if ((inland.x-a.x)*uz-(inland.z-a.z)*ux>0) { ux=-ux;uz=-uz }
      const mx=(a.x+b.x)*.5,mz=(a.z+b.z)*.5
      const joint=.5+.27*Math.sin(mx*.033+mz*.047)+.23*Math.cos(mx*.061-mz*.044)
      const shade=.76+.34*rock(),dip=.27*Math.sin(mx*.064+mz*.052)
      function put(u:number,v:number,y:number,c:RGB,gain:number) {
        vertex(mx+ux*u+uz*v,seaLevel+y,mz+uz*u-ux*v,dye(c,shade*gain))
      }
      if (toe) {
        if (rock()>.11+.74*joint) return
        const run=rock()*13-3,scale=3.2+3.6*rock()
        const count=1+Math.floor(rock()*3.3)
        for (let k=0;k<count;k++) {
          const along=k?(rock()-.5)*scale*2.3:0
          const out=clamp(run+(k?(rock()-.5)*scale*2.2:0),-6,10.5)
          const r=k?scale*(.26+.51*rock()):scale
          const x=mx+ux*along+uz*out,z=mz+uz*along-ux*out
          if (bank(poly,x,z)<1.3 || !sites.free(x,z,3*r,3*r)) continue
          const h=.75+r*(.28+.46*rock()),phase=rock()*3.14
          const base=positions.length/3
          for (let i=0;i<5;i++) {
            const angle=phase+(i+rock()*.33)*2*Math.PI/5
            const u=Math.cos(angle),v=Math.sin(angle)
            const rim=.52+.36*rock()
            const top=h*(.83+dip*u-.36*v+.16*rock())
            put(along+r*u*1.18,out+r*v,-2.24,[.009,.017,.021],1)
            put(along+r*(rim*u+dip),out+r*rim*v,top,[.039,.045,.048],.87+.22*u-.1*v)
          }
          join(base,2)
        }
        return
      }
      const height=(a.y+b.y)*.5-seaLevel
      if (height<7 || joint<.21+.31*rock() || !sites.free(mx,mz,68,68)) return
      const width=3.1+length*(.42+.44*rock())
      const depth=18+4.7*rock()+6*joint
      const retreat=.43+.31*rock()
      const slope=.27+.34*rock()
      const base=positions.length/3
      for (const [side,reach] of [[-.92,.02],[.71,-.056],[1,.54],[.27,1],[-.83,.79]]) {
        const u=side*(.87+.24*rock()),v=reach*(.94+.12*rock())
        const top=height*(.92-slope*v)+Math.min(width,height*.38)*(dip*u-.08*rock())
        const foot=top*(.26+.16*rock())
        const gain=.92+.12*u-.16*v
        put(u*width*1.24,v*depth*1.12,-1.55,[.011,.019,.025],gain)
        put((u+dip)*width,v*depth*(.8+.14*rock()),foot,[.023,.029,.034],gain)
        put((u*.9+dip*1.4)*width,v*depth*retreat,top,[.043,.048,.055],gain)
      }
      join(base,3)
    }

    // Adjacent triangles share the very same split vertex, including
    // its height and tint. Clip from the sea inwards, one contour at a time.
    function split(a:Sample,b:Sample,d:number) {
      if (a.shore===d) return a
      if (b.shore===d) return b
      const key=edgeKey(a,b)
      const prev=cuts.get(key)
      if (prev) return prev
      const t=(d-a.shore)/(b.shore-a.shore)
      const s=point(a.x+t*(b.x-a.x),a.z+t*(b.z-a.z),d,a.rise+t*(b.rise-a.rise),a.road+t*(b.road-a.road))
      cuts.set(key,s)
      return s
    }
    function triangle(a:Sample,b:Sample,c:Sample) {
      const lo=Math.min(a.shore,b.shore,c.shore),hi=Math.max(a.shore,b.shore,c.shore)
      if (hi<=0) return
      if (lo>=bands[bands.length-1]) { face(a,b,c);return }
      let row=[a,b,c]
      for(const d of bands) {
        if (lo>=d || hi<=d) continue
        const lower:Sample[]=[],upper:Sample[]=[],edge:Sample[]=[]
        let p=row[row.length-1]
        for (const q of row) {
          if ((p.shore<d)!==(q.shore<d)) {
            const r=split(p,q,d)
            lower.push(r);upper.push(r);edge.push(r)
          }
          if (q.shore<d) lower.push(q)
          else upper.push(q)
          p=q
        }
        fan(lower)
        if (high && (d===12 || d===39)) ledge(edge[0],edge[1],a.shore>d?a:b.shore>d?b:c,d===12)
        row=upper
      }
      fan(row)
    }
    // Halve spacing at the bank and at the station. A shared edge decides its
    // own midpoint, so the coarser inland triangles meet it exactly.
    function detail(p:Sample) {
      return p.shore<=(high?48:18) || (high && (p.x-beaconHill.x)**2+(p.z-beaconHill.z)**2<234**2)
    }
    function cell(a:Sample,b:Sample,c:Sample,d:Sample) {
      if (Math.max(a.shore,b.shore,c.shore,d.shore)< -10 ||
          (!detail(a) && !detail(b) && !detail(c) && !detail(d))) {
        triangle(a,b,c)
        triangle(a,c,d)
        return
      }
      const centre=survey((a.x+c.x)*.5,(a.z+c.z)*.5)
      const rim=[a,b,c,d]
      for (let i=0;i<4;i++) {
        const p=rim[i],q=rim[(i+1)%4]
        if ((!detail(p) && !detail(q)) || Math.max(p.shore,q.shore)< -10) {
          triangle(p,q,centre)
          continue
        }
        const key=edgeKey(p,q)
        let m=cuts.get(key)
        if (!m) {
          m=survey((p.x+q.x)*.5,(p.z+q.z)*.5)
          cuts.set(key,m)
        }
        triangle(p,m,centre)
        triangle(m,q,centre)
      }
    }
    let above:Sample[]=[]
    for (let j=north;j<=south;j++) {
      const row:Sample[]=[]
      for (let i=west;i<=east;i++) {
        const k=i-west,p=survey(i*pitch,j*pitch)
        if (i>west && j>north) cell(above[k-1],row[k-1],p,above[k])
        row.push(p)
      }
      above=row
      if (j%9===0) yield
    }
    const geometry=new T.BufferGeometry()
    const styles=new Int8Array(positions.length/3*4)
    for(let i=2;i<styles.length;i+=4) styles[i]=-3
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setAttribute('tint',new T.Uint16BufferAttribute(colours,3,true))
    geometry.setAttribute('surface',new T.BufferAttribute(styles,4))
    geometry.setIndex(indices)
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
    pieces.push({geometry,name:high?'Basalt headlands':'Tidal marsh',frame:new T.Matrix4()})
    yield
  }
}
