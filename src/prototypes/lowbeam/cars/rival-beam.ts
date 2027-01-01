import { DynamicDrawUsage } from 'three'
import type { BufferAttribute, BufferGeometry } from 'three'

// Only the marked cells brighten with the high-beam stalk. The parking,
// corner and fog bulbs share this draw but keep their own filament colour.
export type Cell={start:number,end:number,gain:number}

export function beamControl(geo:BufferGeometry,cells:readonly Cell[]){
  const attr=geo.attributes.color as BufferAttribute
  attr.setUsage(DynamicDrawUsage)
  const idle=attr.array.slice()
  let previous=0
  return (flash:number)=>{
    const t=Math.min(1,Math.max(0,flash||0))
    if(previous===t)return
    previous=t
    for(let i=0;i<cells.length;i++){
      const cell=cells[i],scale=1+cell.gain*t
      for(let j=cell.start;j<cell.end;j++)attr.array[j]=idle[j]*scale
    }
    attr.needsUpdate=true
  }
}

// Lens centres in the same convention as the headlamp anchors on the
// player cars. Kei's raised buckets sit further back on top of the hood.
export const RIVAL_HEAD={x:.56,y:.59,z:-2.30} as const
const fronts=[
  {x:.638,y:.607,z:-2.293},
  {x:.558,y:.622,z:-2.296},
  {x:.548,y:.807,z:-2.165},
  {x:.659,y:.603,z:-2.287},
  {x:.531,y:.616,z:-2.294},
] as const
export const rivalHead=(id:number)=>fronts[id]??RIVAL_HEAD
