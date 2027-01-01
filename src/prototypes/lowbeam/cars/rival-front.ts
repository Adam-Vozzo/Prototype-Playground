import { lerp, mid, plus, sides, tau } from './loft'
import { bonnet, face, half, outside, shadow, side, smoke } from './rival-form'
import type { P, Surface } from './loft'
import type { RivalBody } from './rival-form'
import type { RivalParts } from './rival'
import type { Cell } from './rival-beam'

// The brackets travel with the front treatment. Both registration plates
// still share the one plate draw, including the two offset mountings.
function registration({plate,trim}:RivalParts,style:RivalBody,close:boolean){
  const x=style==='hatch'?-.497:style==='gt'?-.357:0
  const y=style==='gt'?.301:style==='targa'?.289:.303
  const z=style==='hatch'?-2.338:style==='gt'?-2.326:-2.325
  trim.box([0,.705,2.28],[.413,.218,.024],shadow)
  plate.skin(1,1,(u,v)=>[(u-.5)*.345,.618+.171*v,2.295])
  trim.box([x,y,z+.048],[.347,.184,.09],shadow)
  plate.skin(1,1,(u,v)=>[x+(.5-u)*.332,y+.171*(v-.5),z])
  if(close)for(const s of sides){
    trim.rod([x+s*.084,y+.053,z+.004],[x+s*.084,y+.053,z-.003],.006,0x858c99,7)
  }
}

type Lens=(u:number,v:number,d:number)=>P

// The wagon has two raised buckets. Pressed top, black cheeks and the
// mirror at the bottom all meet the hood along its rolled upper surface.
function bucket({trim,main,flash}:RivalParts,s:number,close:boolean){
  const front=(u:number,v:number,d=0):P=>[
    s*(.377+.342*u),.704+.215*v-.012*u,-2.134+.028*u+.019*v-d,
  ]
  const cap=(u:number,t:number):P=>{
    const x=.377+.342*u
    const p=bonnet(s*x/.844,-1.776+.014*u)
    return plus(mid(front(u,1),p,t),[0,.009*Math.sin(t*Math.PI)-.004*t,0])
  }
  const n=close?6:3
  main.skin(n,n,cap)
  trim.skin(2,2,(u,v)=>front(u,v,.001),shadow)
  for(const e of [0,1]){
    const cheek=(u:number,v:number):P=>{
      const p=cap(e,u)
      const lowerZ=lerp(front(e,0,.002)[2],cap(e,1)[2],u)
      return [p[0],lerp(p[1],.673+.049*u,v),lerp(p[2],lowerZ,v)]
    }
    trim.skin(n,1,cheek,0x2a2f36)
    main.skin(n,1,(u,v)=>plus(cheek(u,.016+.572*u*u*v),[s*(2*e-1)*.0019,0,0]))
    if(close)for(const [t,h] of [[.115,.172],[.276,.272],[.187,.623]]){
      const bolt=cheek(t,h),f=s*(2*e-1)
      trim.skin(7,1,(u,v)=>plus(bolt,[.004*f,.009*v*Math.cos(tau*u),.009*v*Math.sin(tau*u)]),
        (_,v)=>v?0x7e858c:shadow)
    }
    trim.skin(1,1,(u,v)=>plus(front(u,e,.001),[0,-.034*(1-e)*v,.011*e*v]),smoke)
    trim.skin(1,1,(u,v)=>plus(front(e,v,.002),[s*(2*e-1)*.003*u,0,.009*u]),smoke)
  }
  main.skin(2,1,(u,v)=>front(u,.938+.067*v,.011))
  main.skin(2,1,(u,v)=>front(u,1,.012*v))
  trim.skin(3,1,(u,v)=>front(u,.011+.061*v,.005),0x45454b)
  flash.skin(3,1,(u,v)=>front(u,.093+.039*v,.012))
  if(close){
    for(const k of [.28,.48,.68,.88]){
      trim.skin(1,1,(u,v)=>plus(cap(.733+.167*u,k-.044*v),[0,.003,0]),smoke)
    }
  }
  return front
}

function lamps(parts:RivalParts,s:number,style:RivalBody,close:boolean,cells:Cell[]){
  const {trim,main,flash,lamps:glow}=parts
  const front=(x:number,y:number,d=.021)=>face(-1,s*x,y,d)
  const beam=(gain:number,emit:()=>void)=>{
    const start=glow.vertexCount*3
    emit()
    if(gain)cells.push({start,end:glow.vertexCount*3,gain})
  }
  const pane=(at:Lens,colour:number,gain=0)=>{
    trim.skin(close?9:4,1,(u,v)=>at(u,v,.018),0x39414a)
    beam(gain,()=>glow.skin(close?12:6,4,(u,v)=>{
      // The fluted lens bows forward at the hot centre.
      const x=u===0||u===1?u:.091+.818*u
      const y=v===0||v===1?v:.068+.864*v
      return at(.018+.964*x,.051+.898*y,.025+.007*Math.sin(Math.PI*u)*Math.sin(Math.PI*v))
    },(u,v)=>{
      if(u===0||u===1||v===0||v===1)return gain>1?0x202022:0x524638
      if(gain>1)return colour
      return gain&&v===.5&&u>.23&&u<.77?0xfff5ed:colour
    }))
    if(close)for(const t of [.15,.31,.47,.63,.79]){
      trim.skin(1,1,(u,v)=>at(t+.009*u,.062+.871*v,.032),0x86766a)
    }
  }
  const bar=(x:number,y:number,w:number,h:number,colour:number,gain=0,rise=0,tilt=0)=>{
    pane((u,v,d)=>front(x+w*u+tilt*v,y+h*v+rise*u,d),colour,gain)
  }
  const lamp=(x:number,y:number,r:number,colour:number,gain:number,border=0x707b88)=>{
    const lens=(u:number,k:number,d:number)=>front(x+k*Math.cos(tau*u),y+k*Math.sin(tau*u),d)
    const n=close?24:14
    trim.skin(n,1,(u,v)=>lens(u,r+.015*v,.034-.018*v),border)
    beam(gain,()=>glow.skin(n,3,(u,v)=>lens(u,r*v,.042-.009*v*v),(u,v)=>{
      if(gain<=1)return v===1?0x766e65:colour
      if(v===1)return 0x271f21
      if(v===0)return 0x161721
      if(v>.5&&u>.09&&u<.37)return 0x776b78
      return colour
    }))
    if(close)flash.skin(n,1,(u,v)=>lens(u,r+.004*v,.036))
  }
  const grille=(x0:number,w:number,y:number,d:number,tint:number)=>{
    trim.skin(4,1,(u,v)=>front(x0+w*u,y+.009*v,d),tint)
  }
  const guard=(u:number,v:number)=>front(.778*u,.54+.14*v-.011*v*u**12,.012)
  trim.skin(13,2,guard,style==='estate'?0x212832:0x0e151e)
  trim.skin(6,2,(u,v)=>front(.487+.264*u,.238+.157*v,.017),0x10151c)
  const amber=style==='gt'?0x8b3515:style==='targa'?0xd26024:0xd56a1b
  // A bevel wraps the indicator over the bumper corner. The bright
  // centre shares its edge with the side lens at every distance.
  const marker=(u:number,v:number,d:number)=>{
    const top=(v-.5)*2
    const y=.607+.061*top
    const point=(i:number):P=>{
      if(i===0)return front(.754,y,d)
      if(i===1)return front(.779,y,d)
      if(i===2)return [s*(outside(half,y)+.61*d),y,-half-.841*d]
      if(i===3)return side(s,-2.151-.011*top,y,d*.838)
      return side(s,-2.068-.024*top,y,d*.521)
    }
    const i=Math.min(3,Math.floor(4*u))
    return mid(point(i),point(i+1),4*u-i)
  }
  trim.skin(4,2,(u,v)=>marker(u,v,.013),shadow)
  glow.skin(4,4,(u,v)=>marker(.048+.895*u,.071+.858*v,.022),
    (u,v)=>v===0||v===1||u===0||u===1?0x652106:v===.5?u===.25?0xffc66c:0xff993a:amber)
  if(close)for(const u of [.34,.548,.62,.706,.792,.871]){
    trim.skin(1,1,(t,v)=>marker(u+.011*t,.084+.832*v,.025),0x874921)
  }

  if(style==='notch'){
    // The ferry car has chrome doors around a pair of sealed beams and
    // two warm driving lamps tucked beside the number plate.
    for(const y of [.557,.58,.603,.626,.649])grille(.136,.167,y,.023,0x685f59)
    flash.skin(9,1,(u,v)=>front(.137+.619*u,.667+.012*v,.024))
    flash.skin(9,1,(u,v)=>front(.137+.619*u,.534+.009*v,.023))
    bar(.319,.547,.179,.12,0x53473c,32)
    bar(.506,.547,.241,.12,0xffd3a0,.67)
    grille(.525,.19,.335,.026,0x575450)
    grille(.525,.19,.299,.026,0x575450)
    bar(.531,.262,.164,.024,0xaa4d08)
  }else if(style==='hatch'){
    // A split face and an exposed cooler. The inner pair reads through
    // the second glass strip when the driver pulls the stalk.
    main.skin(4,1,(u,v)=>front(.144+.117*u+.042*v,.544+.131*v,.028))
    bar(.263,.608,.454,.061,0xb3dbff,.57,.009,.036)
    bar(.275,.55,.228,.052,0x39495a,33,.004,.024)
    bar(.521,.553,.191,.045,0x5e9fcf,0,.007,.029)
    for(const y of [.253,.294,.335,.376])grille(.489,.24,y,.024,0x3d525c)
    flash.skin(6,1,(u,v)=>front(.147+.542*u,.418+.019*v,.018),0x617c99)
    main.skin(6,1,(u,v)=>front(.419+.326*u,.179+.031*v+.035*u,.024))
  }else if(style==='estate'){
    const pop=bucket(parts,s,close)
    // Pressed rim around a slightly square sealed-beam lens. Curved
    // corners leave the lower edge of the black carrier visible.
    const form=(a:number)=>Math.sign(a)*Math.abs(a)**.42
    const lens=(u:number,r:number,d:number)=>{
      const t=tau*(u+.5/24)
      return pop(.5+.351*r*form(Math.cos(t)),.516+.333*r*form(Math.sin(t)),d)
    }
    const n=close?28:16
    trim.skin(n,1,(u,v)=>lens(u,1.12-.12*v,.007+.012*v),0x353e4a)
    flash.skin(n,1,(u,v)=>lens(u,1.024-.055*v,.019+.003*v),0xeee7cd)
    beam(.59,()=>glow.skin(n,4,(u,v)=>lens(u,v*.974,.031-.01*v*v),(u,v)=>{
      if(v===1)return 0x614e39
      if(v<.5)return 0xfff5d7
      const bottom=Math.sin(tau*u)<-.61
      return bottom&&v>.5?0xc18f5a:bottom?0xf8c389:0xffd89d
    }))
    if(close){
      // Flutes run to the rounded edge. Their end points follow the
      // bevel instead of lying flat across the brightest glass.
      for(let j=-5;j<=5;j++){
        const q=.173*j,t=Math.pow(1-Math.pow(Math.abs(q),2/.42),.21)
        for(const side of sides)trim.skin(1,2,(u,v)=>{
          const k=side*t*(.337+.563*v)
          return pop(.5+.351*q+.009*u,.516+.333*k,.034-.009*(k*k+q*q*.47))
        },0xa08e77)
      }
    }
    // A bar of amber parking lights and two lower rectangular mains.
    main.skin(6,2,(u,v)=>front(.158+.592*u,.555+.102*v,.021))
    bar(.463,.565,.267,.046,0xb86112)
    bar(.224,.562,.192,.095,0x4e4333,37)
    lamp(.617,.313,.057,0xd68c29,0)
    flash.skin(8,1,(u,v)=>front(.151+.578*u,.639+.016*v,.029),0xd4c887)
    // Two vertical over-riders guard the lamp buckets at the quay.
    trim.skin(1,4,(u,v)=>front(.423+.051*u,.173+.312*v,.028+.014*Math.sin(Math.PI*v)),smoke)
    flash.skin(1,3,(u,v)=>front(.437+.014*u,.223+.193*v,.045),0xa5734e)
  }else if(style==='targa'){
    // The two round bulbs have deep return lips in a body-colour surround.
    main.skin(4,2,(u,v)=>front(.137+.194*u,.54+.14*v,.023))
    flash.skin(7,1,(u,v)=>front(.282+.458*u,.664+.012*v-.008*u,.029))
    lamp(.434,.607,.058,0x4a4150,27,0x967e89)
    lamp(.656,.603,.064,0xf9e5ed,.82,0xb89799)
    main.skin(7,1,(u,v)=>front(.467+.294*u,.223+.027*v+.111*u*u,.028))
    bar(.513,.254,.082,.073,0xad490f,0,.012)
    bar(.607,.272,.077,.066,0xf49d45,0,.012)
    grille(.442,.215,.418,.022,0x77606b)
  }else{
    // GT lamps sweep upward into a carbon eyebrow. A dark second row
    // lights up below them when Rei flashes to pass.
    const blade:Surface=(u,v)=>front(.192+.532*u+.034*v,.574+.066*v+.031*u,.021)
    main.skin(4,1,(u,v)=>plus(blade(u,1),[0,.029*v,-.019*v]))
    bar(.232,.58,.472,.059,0xc4e2ff,.56,.031,.033)
    bar(.348,.543,.352,.037,0x404754,39,.021,.021)
    flash.skin(6,1,(u,v)=>front(.151+.179*u,.561+.013*v+.04*u,.028))
    glow.skin(5,2,(u,v)=>front(.513+.207*u,.344+.027*v+.014*u,.024),0xa7200f)
    for(const y of [.267,.311])grille(.522,.217,y,.024,0x515666)
  }
}

// Bring part of the original side graphic around the nose. These land
// inside the shut lines, between the raised lamps, or ahead of the vents.
function badge({marks}:RivalParts,style:RivalBody){
  const decal=(u:number,v:number)=>{
    const x=1-2*u
    let q:number,z:number
    if(style==='notch'){
      q=-.619+.314*v+.204*u
      z=-2.133+1.151*u
    }else if(style==='hatch'){
      q=.617*x
      z=-2.116+.235*v
    }else if(style==='estate'){
      q=.583*x+.091
      z=-1.627+.297*v+.023*x
    }else if(style==='targa'){
      q=.591*x
      z=-1.883+.247*v-.041*x*x
    }else{
      q=.476*x
      z=-2.034+.223*v
    }
    return plus(bonnet(q,z),[0,.006,0])
  }
  marks.skin(8,3,decal,0xffffff,false,undefined,(u,v)=>[u,1-133*(1-v)/512])
}

export function rivalFront(parts:RivalParts,style:RivalBody,close:boolean){
  registration(parts,style,close)
  badge(parts,style)
  const cells:Cell[]=[]
  for(const s of sides)lamps(parts,s,style,close,cells)
  return cells
}
