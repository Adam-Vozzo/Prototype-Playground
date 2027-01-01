import { Batch, lerp, sides, tau } from './loft'
import { arch, axle, bonnet, face, half, hubY, outside, shadow, shoulder, side, smoke } from './rival-form'
import type { RivalBody } from './rival-form'
import { turnRim } from './rival'
import type { RivalParts } from './rival'
import type { P, XY } from './loft'

// The five greenhouse shapes, lights and large aero pieces all use the
// original design surfaces. Sample smooth curves more sparsely across the lot.
export class DistantBatch extends Batch {
  coarse=false
  override skin(...params:Parameters<Batch['skin']>) {
    if(this.coarse) {
      const [n,m,at]=params
      if(n>=5) {
        const p=at(0,.5),q=at(1,.5)
        const loop=Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])+Math.abs(p[2]-q[2])<.003
        params[0]=loop?Math.min(n,10):n>=10?5:3
      }
      // Rectangular light strips need a bright centre and two narrow
      // dark edges when seen across the car park.
      if(m===4&&(n===6||n===9)&&typeof params[3]==='function'){
        params[0]=3
        const inset=1/n
        params[2]=(u,v)=>at(u===0||u===1?u:u<.5?inset:1-inset,v)
        return super.skin(...params)
      }
      // Five rows are the actual section of the overhanging wing.
      if(m!==5&&m>2)params[1]=m>6?4:2
    }
    super.skin(...params)
  }
  override rail(n:number,curve:(t:number)=>P,r:number,tint:number,k=4) {
    if(!this.coarse)return super.rail(n,curve,r,tint,k)
    if(r>=.012)super.rail(Math.min(n,4),curve,r,tint,3)
  }
  override pod(p:P,size:P,tint:number,power=.58,n=16) {
    super.pod(p,size,tint,power,this.coarse?6:n)
  }
}

export function distantWheel(wheel:Batch,style:RivalBody) {
  const polar=(x:number,r:number,t:number):P=>[x,r*Math.cos(t),r*Math.sin(t)]
  const band=(points:XY[],colour:number,n=16)=>turnRim(wheel,points,colour,n)
  // An even quarter-turn subdivision puts a real contact point at the
  // bottom of the tyre. The three profile stations catch the shoulder glint.
  band([[-.081,.32],[.09,.32],[.115,.299],[.12,.23]],0x181a1d)
  band([[.108,.219],[.124,.223],[.118,.239]],0xd8d8d7)
  band([[.08,0],[.08,.221]],0x343640)
  band([[.121,0],[.124,.049]],0x747578,9)
  const n={notch:8,hatch:5,estate:6,targa:10,gt:7}[style]
  const width={notch:.022,hatch:.051,estate:.043,targa:.016,gt:.039}[style]
  for(let i=0;i<n;i++){
    wheel.skin(1,2,(u,v)=>{
      const r=.045+.178*v
      const t=(u-.5)*width/r+(style==='hatch'?.185*v:style==='estate'?-.187*v:0)
      return polar(.118-.013*Math.cos(v*Math.PI*1.6),r,t+tau*i/n)
    },(_,v)=>v===.5?0xd9d6d4:0xb2acaa)
  }
}

function flank(parts:RivalParts,s:number) {
  const {main,lower,trim,flash}=parts
  const runs=[[-half,axle[0]-arch,3],[axle[0]+arch,axle[1]-arch,7],[axle[1]+arch,half,3]]
  const profile:XY[]=[]
  for(let j=0;j<runs.length;j++){
    const [a,b,n]=runs[j]
    for(let i=0;i<=n;i++)if(!((i===0&&j!==0)||(i===n&&j!==2)))profile.push([lerp(a,b,i/n),hubY])
    lower.skin(n,2,(u,v)=>side(s,lerp(a,b,u),lerp(.126,hubY,v),.024*(1-v)**4))
    if(j===2)continue
    const edge=(t:number,d:number)=>{
      const a=(t-.5)*Math.PI
      return side(s,axle[j]+arch*Math.sin(a),hubY+arch*Math.cos(a),d)
    }
    for(let i=0;i<=10;i++){
      const [,y,z]=edge(i/10,0)
      profile.push([z,y])
    }
    trim.skin(10,1,(u,v)=>edge(u,-.195*v),0x10151b)
  }
  const n=profile.length-1
  const sample=(u:number)=>profile[Math.round(n*u)]
  main.skin(n,2,(u,v)=>{
    const [z,y]=sample(u)
    return side(s,z,lerp(Math.max(.507,y),shoulder(z),v))
  })
  // At the top of each arch the trim and lower skin have collapsed
  // into a single row. Skip those pairs rather than sending zero-area faces.
  const above=(height:number)=>(i:number)=>profile[i][1]>=height&&profile[i+1][1]>=height
  lower.skin(n,1,(u,v)=>{
    const [z,y]=sample(u)
    return side(s,z,lerp(Math.min(.507,y),.507,v))
  },0xffffff,false,undefined,undefined,above(.507))
  trim.skin(n,1,(u,v)=>{
    const [z,y]=sample(u)
    return side(s,z,Math.max(Math.min(y,.531),lerp(.463,.531,v)),.013)
  },smoke,false,undefined,undefined,above(.531))
  flash.skin(n,1,(u,v)=>{
    const [z,y]=sample(u)
    return side(s,z,Math.max(Math.min(y,.519),lerp(.506,.519,v)),.015)
  },0xffffff,false,undefined,undefined,above(.519))
  main.skin(n,4,(u,v)=>bonnet(s*(1-(1-v)**1.6),sample(u)[0]))
  trim.skin(6,1,(u,v)=>side(s,lerp(-.976,.942,u),.12+.047*v,.04),shadow)
  for(const z of [-.777,.607]) {
    trim.skin(1,4,(u,v)=>side(s,z+.036*v+.008*(u-.5),lerp(.21,shoulder(z),v),.007),shadow)
  }
  trim.skin(7,1,(u,v)=>{
    const [x,y,z]=bonnet((.768+.011*v)*s,lerp(-2.158,-.893,u))
    return [x,y+.004,z]
  },shadow)
  trim.skin(1,1,(u,v)=>side(s,.376+.157*u,.696+.037*v,.011),0x21232c)
  flash.skin(1,1,(u,v)=>side(s,.402+.113*u,.718+.011*v,.013),0xe3e3e3)
  for(let k=0;k<3;k++){
    flash.skin(1,1,(u,v)=>side(s,1.765+k*.073+.035*u-.076*v,.561+.103*v,.008))
  }
  lower.skin(6,2,(u,v)=>side(s,lerp(-.977,.938,u),.148+.128*v,.036-.038*v+.016*(2*u-1)**4))
  flash.skin(6,1,(u,v)=>side(s,lerp(-.934,.874,u),.177+.009*v,.036+.016*(2*u-1)**4),0xbdaea1)
  for(const [z0,z1,y0,y1,top,bottom] of [[-.755,.603,.537,.706,0,133],[-.941,.914,.281,.446,146,259]]){
    parts.marks.skin(6,2,(u,v)=>side(s,lerp(z0,z1,u),lerp(y0,y1,v),.012),
      0xffffff,false,undefined,(u,v)=>[s<0?u:1-u,1-lerp(bottom,top,v)/512])
  }
}

export function distantShell(parts:RivalParts) {
  const {main,lower,trim,flash}=parts
  for(const s of sides) {
    flank(parts,s)
    const skin=(u:number,y:number,d=0)=>face(s,(2*u-1)*outside(half,y),y,d)
    main.skin(12,2,(u,v)=>{
      const end=bonnet(2*u-1,s*half)
      return v===1?end:skin(u,lerp(.5,end[1],v))
    })
    lower.skin(12,3,(u,v)=>skin(u,lerp(.126,.518,v)))
    trim.skin(12,1,(u,v)=>skin(u,.459+.072*v,.012),smoke)
    flash.skin(12,1,(u,v)=>skin(u,.506+.014*v,.016))
    trim.skin(12,1,(u,v)=>skin(u,.125+.033*v,.017),shadow)
    trim.skin(4,1,(u,v)=>face(-1,s*.394*u,.197+.206*v,.029),shadow)
    trim.skin(4,1,(u,v)=>face(1,s*(.089+.659*u),.167+.129*v,.022),shadow)
    parts.marks.skin(4,1,(u,v)=>face(s,s*(u-.5)*.264,(s>0?.815:.578)+.044*v,.031),
      0xffffff,false,undefined,(u,v)=>[u*.476,v*.156])
  }
  trim.skin(12,2,(u,v)=>face(1,(u-.5)*1.66,lerp(.565,.857,v),.012),0x1b1722)
  trim.box([0,.204,0],[1.361,.149,4.37],0x11121a)
}
