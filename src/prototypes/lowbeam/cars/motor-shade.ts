import { hoodSpecs } from './hood-spec'
import { step } from './loft'
import type { BufferGeometry } from 'three'
import type { Car } from '../chassis'

// An overhead height field catches the loss of skylight under the plenum,
// around the towers and below the inner wings. Bake only into the inserted
// geometry. No second material, render target or update on the race path.
export function skylight(id:Car){
  const top=new Float32Array(64*64)
  const z0=hoodSpecs[id].aim.z
  const rim=[.697,.744,.647][id]
  const key=(x:number,z:number)=>Math.floor(x*32+32)+64*Math.floor((z-z0)*32+32)
  function record(geometry:BufferGeometry){
    const p=geometry.attributes.position.array
    for(let i=0;i<p.length;i+=3){
      const k=key(p[i],p[i+2])
      if(p[i+1]>top[k])top[k]=p[i+1]
    }
  }
  const above=(k:number,y:number)=>Math.min(1,Math.max(0,(top[k]-y-.018)*12))
  function* shade(geometry:BufferGeometry){
    const p=geometry.attributes.position.array,c=geometry.attributes.color.array
    for(let i=0;i<p.length;i+=3){
      if(i&&!(i&2047))yield
      const k=key(p[i],p[i+2]),y=p[i+1]
      const up=above(k,y)
      const near=above(k+1,y)+above(k-1,y)+above(k+64,y)+above(k-64,y)
      const far=above(k+130,y)+above(k-130,y)+above(k+126,y)+above(k-126,y)
      const occlusion=up*.103+near*.068+far*.039
      const light=(.105+.895*step(.269,rim,y))*(1-occlusion)
      c[i]*=light;c[i+1]*=light;c[i+2]*=light
    }
  }
  return {record,shade}
}
