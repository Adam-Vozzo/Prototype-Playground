import mirror from './aster-mirror.webp'
import { artwork, dialAtlas, sweep } from '../cockpit/printing'
import { doorZ, edgeY, lower, side } from './panels'
import { canopy, flank } from './cabin'
import { doorCard, doorJamb } from './door-jamb'
import { bezel, block, dial, floorControls, legend, mount, seatRails, shifter, steering, vent } from './dash-detail'
import { driverDoors } from './door-spec'
import { bucket } from './seat'
import { lerp, mid, plus, sides, step } from './loft'
import type { Entry } from './driver-door'
import type { CabinPrint } from './cabin-print'
import type { Jamb } from './door-jamb'
import type { Parts } from './finishes'
import type { P, Surface } from './loft'

const shadow=0x10141a,rubber=0x1b2027,consoleTrim=0x33363d,seat=0x343641
const cold=0x656a74,stitch=0xb46037,web=0xa93324

const skin:Surface=(u,v)=>{
  const z=lerp(doorZ(-1,1-v),doorZ(1,1-v),u)
  return side(1,z,lerp(lower,edgeY(z),v))
}
const gate:Jamb={
  skin,hinge:driverDoors[0].hinge,
  lining(u,v){
    const z=skin(u,v)[2]
    return [.693+.024*v**5,lerp(.256,flank(1,z,0)[1]-.005,v),z+.051*(1-2*u)]
  },
  frame(u,v){
    const z=skin(u,v)[2]
    return [.646+.043*v**4,lerp(.303,flank(1,z,0)[1],v),z+.082*(1-2*u)]
  },
}

function* opening(frame:Parts,leaf:Parts) {
  doorJamb(frame,leaf,gate)
  yield
  const {black,metal,trim}=frame
  for(const s of sides){
    const door=s>0?leaf:frame
    const card=(u:number,v:number,d=0):P=>{
      const [x,y,z]=gate.lining(u,v)
      return [s*(x-d),y,z]
    }
    door.black.skin(9,7,(u,v)=>card(u,v),rubber)
    door.black.skin(10,4,(u,v)=>card(.035+.879*u,.531+.329*v-.062*u,.004),(_,v)=>v>.88?0x484957:0x373b45)
    door.trim.rail(10,t=>card(.035+.879*t,.846-.062*t,.007),.0026,stitch)
    door.black.rail(10,t=>card(t,.944,.011),.021,consoleTrim,5)
    door.black.rail(10,t=>card(t,.895,.008),.006,shadow,4)
    doorCard(door,s,{x:.693,y:.762,front:-.67,rear:.474,accent:stitch,pad:0x343741})
    yield
    // The side glass has no upper frame. The two flocked seals stay on
    // the roof while the thin exposed edge follows the rolled-down corner.
    const rail=(u:number,h:number,d:number)=>flank(s,lerp(-.758,.588,u),h,d)
    door.trim.rail(17,t=>rail(t,.927,-.001),.0022,0x618678,4)
    for(const k of [0,1])door.trim.rail(5,t=>rail(k,.045+.883*t,-.001),.002,0x648271,4)
    black.rail(17,t=>rail(t,.967,-.017),.023,rubber,6)
    black.rail(17,t=>rail(t,.92,-.006),.007,shadow,4)
    const post=(t:number,d=0):P=>plus(canopy(s*.972,lerp(-.864,-.135,t)),[-.018*s,d-.016,0])
    black.rail(14,t=>post(t),.032,0x32343c,7)
    black.rail(12,t=>post(t,.019),.009,rubber,4)
    black.rail(9,t=>flank(s,.628,t,-.022),.037,0x303338,7)
    black.rail(9,t=>flank(s,.589,t,-.009),.009,rubber,5)
    black.skin(7,6,(u,v)=>plus(canopy(s*u,lerp(-.154,.579,v)),[0,-.022,0]),0x343740)
    black.box([s*.291,1.253,.012],[.394,.021,.137],0x343740,-.083)
    for(const k of [0,1]) {
      black.skin(1,7,(u,v)=>{
        const a=gate.frame(k,v)
        const p=mid(a,k?[.615,lerp(.251,.852,v),1.018]:[.635,lerp(.261,.743,v),-.919],u)
        return [s*p[0],p[1],p[2]]
      },rubber)
    }
    black.box([s*.619,.528,.806],[.096,.567,.533],rubber)
    black.box([s*.601,.483,-.868],[.121,.444,.245],rubber)
    black.box([s*.634,.273,-.082],[.122,.061,1.308],rubber)
    if(s<0)black.box([-.685,.29,-.082],[.191,.063,1.346],consoleTrim)
  }
  black.rail(16,t=>plus(canopy(2*t-1,-.139),[0,-.015,0]),.023,rubber,6)
  black.box([.65,.309,-.107],[.093,.018,1.087],consoleTrim)
  metal.box([.653,.32,-.11],[.056,.006,.845],0x777d85)
  for(const k of sides)trim.box([.653+.02*k,.324,-.11],[.003,.002,.806],rubber)
  // Three orange notches echo the stamp on the rear panel.
  for(let k=0;k<3;k++)trim.box([.653,.325,.164+.017*k],[.029,.002,.011],k?rubber:stitch)
}

function* interior(frame:Parts) {
  const {black,trim,metal}=frame
  black.box([0,.253,-.117],[1.338,.039,1.603],shadow)
  black.box([0,.51,.705],[1.43,.673,.244],rubber)
  for(const h of [.39,.482,.574,.666]) {
    black.box([0,h,.579],[1.194,.006,.014],shadow)
    black.box([0,h+.011,.576],[1.191,.008,.013],0x343641)
  }
  black.box([0,.774,.563],[1.153,.074,.049],shadow)
  black.rail(12,t=>[-.576+1.152*t,.806,.539],.008,consoleTrim,6)
  black.box([0,.499,-.805],[1.397,.539,.164],rubber)
  black.box([0,.277,.964],[1.343,.11,1.017],shadow)
  for(const s of sides) {
    const x=s*.351
    black.pod([.546*s,.491,.533],[.056,.146,.077],consoleTrim,.48,11)
    bucket(frame,{x,y:.423,z:.234,high:1.196,tilt:.177,half:.224,length:.502,integrated:true,
      cloth:seat,edge:rubber,piping:stitch,harness:{tone:web,y:.896,z:.863}})
    trim.rod([s*.526,1.147,.629],[s*.58,.321,.561],.021,0x535964,8)
    yield
  }
  seatRails(frame,.351,.273,.362,-.008)
  floorControls(frame,.337,.273,-.694,0x793a28)
  black.pod([0,.347,-.091],[.109,.106,.494],rubber,.37,12)
  black.box([0,.373,-.352],[.202,.161,.293],consoleTrim)
  for(const s of sides){
    black.skin(7,3,(u,v)=>{
      const z=lerp(-.517,-.207,u),y=lerp(.313,.462+.193*(1-u)**3,v)
      return [s*(.107+.014*v),y,z]
    },consoleTrim)
    black.rail(9,u=>[s*.117,.462+.186*(1-u)**3,lerp(-.517,-.206,u)],.0036,stitch)
  }
  shifter(frame,[0,.454,-.197],.091,.15,stitch)
  black.pod([0,.471,.18],[.105,.068,.185],0x343743,.51,10)
  trim.box([.077,.476,.035],[.027,.031,.14],rubber)
  black.rod([.079,.454,.089],[.079,.525,-.119],.016,rubber,7)
  metal.rod([.079,.521,-.112],[.079,.532,-.136],.009,cold,7)
}

function* dashboard(parts:Parts,ink:CabinPrint) {
  const {black,metal,trim}=parts
  const pad=[[.751,-.909],[.769,-.846],[.795,-.788],[.814,-.705],[.816,-.631],
    [.806,-.562],[.774,-.511],[.737,-.49],[.71,-.495],[.651,-.512],[.566,-.55],[.53,-.621],[.518,-.729]]
  const top=(x:number,i:number):P=>{
    const [y,z]=pad[i],q=x/.727
    const relief=step(.219,.148,Math.abs(x-.337))*step(.621,.743,y)
    return [x,y-.041*q**4-.051*relief,z+.034*q*q-.058*step(.239,.132,Math.abs(x))-.044*relief]
  }
  const N=pad.length-1
  black.skin(26,N,(u,v)=>top((u-.5)*1.454,Math.round(v*N)),(_,v)=>v>.68?0x262933:0x3d4047)
  for(const s of sides){
    black.skin(1,N,(u,v)=>mid(top(.727*s,Math.round(v*N)),[s*.686,.633,-.671],u),rubber)
    vent(parts,mount([s*.604,.738,-.452],.155,-s*.157),.118,.057)
    for(let i=0;i<5;i++) {
      const x=s*(.278+.052*i)
      black.rod([x-.019,.806,-.755],[x+.019,.806,-.755],.005,shadow,5)
    }
  }
  black.rail(23,t=>plus(top((t-.5)*1.394,8),[0,-.005,.004]),.007,rubber)
  const glove=mount([-.391,.635,-.493],.179,.133)
  bezel(black,glove,0,0,0,.467,.148,.046,.018,consoleTrim)
  bezel(trim,glove,.074,.037,.007,.14,.026,.008,.008,rubber)
  block(metal,glove,.077,.041,.009,.109,.007,.008,cold)

  yield
  const cluster=mount([.337,.839,-.555],.36)
  const hood=(u:number,v:number):P=>{
    const a=(u-.5)*Math.PI
    return cluster((.176+.009*v)*Math.sin(a),.093*Math.cos(a)-.006,
      lerp(-.108,.051,v)-.015*Math.sin(a)**2)
  }
  black.skin(22,5,hood,consoleTrim)
  black.rail(22,t=>hood(t,1),.009,0x242932,5)
  bezel(black,cluster,0,0,.003,.351,.176,.119,.056,shadow)
  for(const s of sides) {
    const at=mount(cluster(s*.071,0,.006),.36)
    dial(parts,ink,at,s<0?artwork.tach:artwork.speed,.064,sweep(0))
    for(let i=0;i<3;i++){
      const x=.16*s,y=.026*(i-1)
      block(black,cluster,x,y,.007,.016,.018,.011,consoleTrim)
      block(trim,cluster,x,y,.01,.009,.005,.006,i===0?0x843833:0x323439)
    }
  }
  for(let i=0;i<6;i++)legend(ink,cluster,artwork.drum([0,2,6,1,8,0][i],i===5),.052+.007*i,-.036,.007,.0066,.01)
  ink.neutral(mount(cluster(0,.049,.014),.36),.017,.026)
  const pod=mount([.103,.916,-.569],.24,.329)
  black.rod(pod(0,0,-.064),pod(0,0,.003),.041,rubber,16,.044)
  dial(parts,ink,pod,artwork.pressure,.034,sweep(.235))
  black.box([.091,.862,-.596],[.046,.074,.061],rubber)
  yield
  const stereo=mount([-.017,.786,-.469],.203,.32)
  bezel(black,stereo,0,-.09,.008,.221,.338,.112,.023,consoleTrim)
  for(const s of sides)vent(parts,mount(stereo(.059*s,.039,.01),.203,.32),.08,.038)
  block(trim,stereo,0,.039,.019,.022,.022,.017,0x842f23)
  legend(ink,stereo,artwork.hazard,0,.039,.02,.016,.016)
  bezel(trim,stereo,0,-.024,.019,.199,.067,.023,.007,rubber)
  ink.tuner(mount(stereo(.006,-.012,.02),.203,.32),.131,.026)
  for(const s of sides){
    const x=.081*s
    metal.rod(stereo(x,-.013,.021),stereo(x,-.013,.032),.011,cold,10)
    trim.pod(stereo(x,-.013,.032),[.01,.01,.004],rubber,.71,9)
  }
  legend(ink,stereo,artwork.keys,0,-.04,.02,.132,.015)
  block(black,stereo,0,-.091,.014,.183,.044,.014,shadow)
  block(trim,stereo,0,-.092,.022,.136,.008,.013,0x262b30)
  for(const k of [-1,0,1]){
    const x=.057*k
    trim.rod(stereo(x,-.143,.009),stereo(x,-.143,.037),.022,rubber,14)
    const centre=stereo(x,-.143,.038)
    black.pod(centre,[.02,.021,.009],consoleTrim,.64,9)
    block(metal,stereo,x,-.131,.047,.002,.009,.003,k>0?0xbe624a:0xb5c3c3)
  }
  const bin=mount([-.012,.526,-.411],.356,.135)
  bezel(black,bin,0,0,.004,.217,.099,.175,.017,consoleTrim)
  bezel(black,bin,0,0,.009,.191,.064,.007,.009,shadow)
  bezel(trim,bin,0,.014,.011,.164,.008,.004,.004,rubber)
  block(black,bin,0,-.019,.014,.171,.009,.007,rubber)
  block(trim,bin,0,-.015,.017,.072,.006,.004,cold)
  for(const s of sides){
    const tip:P=[.337+.173*s,.809,-.456]
    black.rod([.337,.753,-.536],tip,.011,rubber,7)
    black.box(tip,[.067,.024,.027],rubber)
    legend(ink,mount(plus(tip,[0,0,.018]),.294,-s*.091),s>0?artwork.beam:artwork.stalk,0,0,0,s>0?.017:.046,.014)
  }
  yield
  const hub:P=[.337,.836,-.389]
  black.rod([.337,.741,-.601],hub,.043,rubber,9)
  steering(parts,hub,.162,.36,0xd89c51,0x61646a,'slot')
  const mirror=mount([0,1.17,-.276],-.014,.123)
  black.rod([0,1.26,-.211],mirror(0,.019,-.02),.012,rubber,7)
  bezel(black,mirror,0,0,0,.243,.071,.037,.018,rubber)
  ink.mirror(mount(mirror(0,0,.001),-.014,.123),.22,.052)
}

export const asterEntry:Entry={
  car:0,atlas:dialAtlas,mirror,
  *build(frame,leaf,ink){
    yield* opening(frame,leaf)
    yield
    yield* interior(frame)
    yield
    yield* dashboard(frame,ink)
  },
}
