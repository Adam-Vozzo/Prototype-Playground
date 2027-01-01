import type { Parts } from './finishes'
import { plus, sides, tau } from './loft'
import type { P, Surface } from './loft'

// A spun tamper cap with the port's two-wing mark covers the upper-left
// rear fixing. Leave the hex head visible on the other three fasteners.
// Keep the hardware on the actual plane, including the offset front plate.
export function plateFit({metal,trim}:Parts,s:number,at:Surface) {
  const collar=(u:number,v:number,d:number)=>plus(at(u,v),[0,0,s*d])
  for(const i of [0,1]) {
    const horizontal:Surface=(u,v)=>collar(u,i+(i-.5)*.029*v,.001-.005*v)
    const vertical:Surface=(u,v)=>collar(i+(i-.5)*.014*v,u,.001-.005*v)
    metal.skin(1,1,horizontal,i?0xd6cfb6:0x99988c)
    metal.skin(1,1,vertical,0x858980)
  }
  for(const k of sides) {
    const seal=k<0&&s>0
    const p=at(.5+k*.3547,.8469)
    const form=(t:number,r:number,d:number):P=>plus(p,[r*Math.cos(t*tau),r*Math.sin(t*tau),s*d])
    const n=seal?12:6
    const ring=seal?
      [[.0145,.001],[.0144,.006],[.012,.0087],[.0105,.0087],[.0095,.0073]]:
      [[.0083,.001],[.0081,.0044],[.0065,.0058]]
    metal.skin(n,ring.length-1,(u,v)=>{
      const [r,d]=ring[Math.round(v*(ring.length-1))]
      return form(u,r,d)
    },(_,v)=>v<.48?0x6c756e:0xd6cfc0)
    const [r,d]=ring[ring.length-1]
    const top=(x:number,y:number,h=0):P=>plus(p,[x,y,(d+h)*s])
    const face=Array.from({length:n},(_,i)=>form(i/n,r,d))
    for(let j=1;j<n/2;j++)trim.quad(face[0],face[2*j-1],face[2*j],face[2*j+1],seal?0x4a6665:0x727a74)
    if(seal)for(const side of sides){
      metal.quad(top(0,-.004,.0004),top(.007*side,.003,.0004),
        top(.003*side,.003,.0004),top(0,.001,.0004),0xdee3d1)
    }
    else trim.quad(top(-.004,-.001,.0006),top(.004,-.001,.0006),
      top(.004,.001,.0006),top(-.004,.001,.0006),0x14171a)
  }
}
