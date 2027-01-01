import { Group } from 'three'
import { lerp, sides } from './loft'
import type { P, XY } from './loft'
import type { Finishes, Wing } from './finishes'

export function spoiler(kind: Wing, finishes: Finishes) {
  const group=new Group()
  group.name='Aero / '+kind
  const { paint,black,trim,metal,stop }=finishes.batch()
  const circuit=kind==='circuit'
  const clean=kind==='clean'
  if (clean) {
    const section: XY[]=[[.866,1.96],[.892,2.074],[.909,2.142],[.869,2.145],[.835,2.086]]
    paint.skin(32,4,(u,v)=>{
      const [y,z]=section[Math.round(v*4)]
      return [lerp(-.758,.758,u),y-.032*(2*u-1)**6,z-.013*(2*u-1)**2]
    })
  } else {
    const base=circuit?1.201:1.031
    const span=circuit?.935:.833
    const foot=circuit?.407:.559
    const offset=circuit?.07:0
    const profile:XY[]=[[-.022,1.932],[-.012,1.885],[.009,1.894],[.02,1.946],
      [.031,2.09],[.048,2.183],[.043,2.205],[.013,2.198],[-.019,2.019],[-.022,1.932]]
    const blade=circuit?trim:paint
    const col=circuit?0x282d33:0xffffff
    const section=(u:number,i:number):P=>{
      const x=u*span
      const [y,z]=profile[i]
      return [x,base+y+.021*u**4,z+offset-.081*u**2]
    }
    blade.skin(36,profile.length-1,(u,v)=>section(2*u-1,Math.round(v*(profile.length-1))),col)
    for (const s of sides) {
      const end=profile.slice(0,-1).map((_,i)=>section(s,i))
      blade.section(end,end.map(([x,y,z])=>[x+.009*s,y,z]),col)
      const support=circuit?trim:paint
      const leg=(dx:number):P[]=>[
        [s*foot+dx,.847,1.858],[s*foot+dx,.859,2.035],
        [s*(foot-.032)+dx,base,2.115+offset],[s*(foot-.024)+dx,base,1.931+offset],
      ]
      const w=circuit?.009:.025
      support.section(leg(-w),leg(w),circuit?0x252832:0xc9cbd0)
      black.box([s*foot,.868,1.943],[2*w+.035,.016,.202],0x181b20)
      if(circuit){
        const endcap=(dx:number):P[]=>[
          [s*span+dx,base+.012,1.836],[s*span+dx,base+.112,2.19],
          [s*span+dx,base-.013,2.216],[s*span+dx,base-.1,1.89]
        ]
        paint.section(endcap(-.007),endcap(.007),0xf2f4f8)
        for(const z of [1.946,2.106]) {
          metal.pod([s*(span+.009),base+.031,z],[.005,.009,.009],0x878d93,.92,8)
        }
      }
    }
  }
  const pos=clean?[.873,2.145]:circuit?[1.227,2.27]:[1.055,2.201]
  trim.box([0,pos[0],pos[1]],[.391,.027,.016],0x21141b)
  stop.box([0,pos[0],pos[1]+.008],[.369,.017,.006],0xffffff)
  for(const p of [paint,black,trim,metal,stop]) p.flush(group)
  return group
}
