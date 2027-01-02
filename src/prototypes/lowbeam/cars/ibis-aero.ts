import { Group } from 'three'
import { deck, iron, seal } from './ibis-panels'
import { lerp, mid, sides } from './loft'
import type { P, XY } from './loft'
import type { Finishes, Wing } from './finishes'

export function ibisSpoiler(kind:Wing,finishes:Finishes) {
  const root=new Group()
  root.name='Ibis / '+kind
  const { paint,black,trim,metal,stop }=finishes.batch()
  let lampY=.877,lampZ=2.078
  if(kind==='clean'){
    const edge:XY[]=[[.839,1.834],[.864,1.937],[.898,2.062],[.871,2.077],[.816,2.041]]
    paint.skin(28,4,(u,v)=>{
      const [y,z]=edge[Math.round(v*4)],q=2*u-1
      return [.787*q,y-.014*q**4,z-.072*q*q]
    })
  }else{
    const circuit=kind==='circuit'
    const foil=circuit?trim:paint
    const span=circuit?.97:.854,z0=circuit?2.054:1.96
    const height=circuit?1.125:.966
    const colour=circuit?0x232930:0xffffff
    const profile:XY[]=[[-.163,-.009],[-.171,.009],[-.156,.022],[-.061,.025],[.097,.061],
      [.121,.058],[.12,.039],[-.072,-.01],[-.163,-.009]]
    const section=(q:number,i:number):P=>{
      const [z,y]=profile[i]
      return [span*q,height+y+(circuit?.019:.049)*q**4,z0+z-.059*q*q]
    }
    foil.skin(28,8,(u,v)=>section(2*u-1,Math.round(v*8)),colour)
    lampY=height+.05
    lampZ=z0+.117
    if(circuit){
      const flap:XY[]=[[.015,.077],[.082,.089],[.13,.111],[.135,.098],[.08,.079],[.015,.077]]
      trim.skin(21,5,(u,v)=>{
        const t=2*u-1,[z,y]=flap[Math.round(v*5)]
        return [span*t,height+y+.018*t**4,z0+z-.056*t*t]
      },0x2e363e)
    }
    for(const s of sides) {
      const cap=profile.slice(0,-1).map((_,i)=>section(s,i))
      foil.section(cap,cap.map(([x,y,z])=>[x+.008*s,y,z]),colour)
      if(circuit) {
        const leg=(dx:number):P[]=>[
          [s*.381+dx,.83,1.741],[s*.381+dx,.83,1.878],
          [s*.413+dx,1.02,2.043],[s*.43+dx,1.139,2.036],
          [s*.43+dx,1.139,1.956],[s*.409+dx,1.048,1.928],
        ]
        trim.section(leg(-.012),leg(.012),0x30343e)
        black.box([s*.381,.85,1.807],[.088,.03,.181],seal)
        const fin=(dx:number):P[]=>[
          [s*(span+dx),1.079,1.789],[s*(span+dx),1.149,1.768],
          [s*(span+dx),1.294,2.108],[s*(span+dx),1.161,2.143],
        ]
        paint.section(fin(-.007),fin(.007),0xe6e9eb)
        for(const z of [1.907,2.088]){
          metal.pod([s*(span+.009),1.171,z],[.004,.009,.009],0x878d93,.92,8)
        }
      }else{
        // Paired swept bridges grow directly out of the rear shoulders.
        const foot=(u:number,v:number):P=>{
          const lower=deck(s*lerp(.605,.823,u),lerp(1.65,1.979,v),-.029)
          return lower
        }
        const head=(u:number,v:number):P=>{
          const q=lerp(.675,.924,u)
          return [s*span*q,height+.009+.049*q**4,1.785+.198*v-.036*q*q]
        }
        for (const k of [0,1]) {
          paint.skin(5,5,(u,v)=>mid(foot(k,u),head(k,u),v),k?0xffffff:0xadb7be)
          paint.skin(5,5,(u,v)=>mid(foot(u,k),head(u,k),v),k?0xd0d6d9:0xf4f6f8)
        }
      }
    }
  }
  trim.box([0,lampY,lampZ],[.385,.026,.013],iron)
  stop.box([0,lampY,lampZ+.007],[.367,.016,.006],0xffffff)
  for(const b of [paint,black,trim,metal,stop])b.flush(root)
  return root
}
