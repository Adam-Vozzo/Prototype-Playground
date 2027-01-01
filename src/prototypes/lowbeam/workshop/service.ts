import {
  black, brass, graphic, iron, light, paint, red, rubber, safety, steel, tau, zinc,
  type Frame, type V,
} from './model.ts'
import { sweep } from './utilities.ts'

const casting=paint(0xc63723)
const alloy=steel(0xa49d89)
const copper=paint(0xc56227)
const graphite=steel(0x343633)
const sides=[-1,1]

// Round the bends between the couplings with two corner-cutting passes.
// Retain the endpoints where the rubber meets the metal.
function lead(b:Frame,p:V[],r:number,hose=false) {
  for(let pass=0;pass<2;pass++){
    const q=[p[0]]
    for(let i=1;i<p.length;i++){
      const a=p[i-1],c=p[i]
      for(const k of [.25,.75])q.push([a[0]+(c[0]-a[0])*k,a[1]+(c[1]-a[1])*k,a[2]+(c[2]-a[2])*k])
    }
    q.push(p[p.length-1])
    p=q
  }
  sweep(b,p,r,hose?copper:rubber,6)
}

// Low trolley jack. The pump handle folds back over the rear cross pin.
// There is room to pass it under the sill with the saddle lowered.
function jack(b:Frame) {
  for(const s of sides) {
    const z=s*.129
    b.box(-.053,.053,z,.612,.037,.024,casting)
    b.beam([-.37,.122,z],[.007,.106,z],.083,.024,casting)
    b.beam([-.018,.111,z],[.248,.073,z],.042,.024,casting)
    b.beam([-.353,.165,z],[-.108,.155,z],.009,.039,red)
    b.beam([-.086,.119,z*.67],[.25,.061,z*.67],.038,.025,red)
    for(const x of [-.28,-.078,.174]){
      const y=x===.174?.071:.117
      b.tube([x,y,.112*s],[x,y,.148*s],.016,iron,8)
      b.tube([x,y,.148*s],[x,y,.155*s],.011,zinc,6)
    }
    // Cast rollers at the toe, swivels under the heel.
    b.tube([.283,.055,.063*s],[.283,.055,.125*s],.055,graphite,12)
    b.tube([.283,.055,.124*s],[.283,.055,.139*s],.034,alloy,10)
    b.tube([.283,.055,.139*s],[.283,.055,.148*s],.014,iron,6)
    b.box(-.293,.085,z*1.19,.106,.019,.086,casting)
    b.tube([-.293,.046,z*1.19],[-.293,.089,z*1.19],.023,zinc,8)
    b.tube([-.328,.039,.129*s],[-.328,.039,.172*s],.039,rubber,10)
    b.tube([-.328,.039,.172*s],[-.328,.039,.178*s],.019,zinc,8)
  }
  b.box(-.189,.047,0,.326,.072,.203,iron)
  b.tube([-.228,.113,0],[.049,.072,0],.038,graphite,9)
  b.tube([-.061,.116,0],[.175,.081,0],.021,zinc,8)
  b.box(.222,.05,0,.127,.041,.158,casting)
  b.tube([.237,.082,0],[.237,.115,0],.05,iron,10,.078)
  b.tube([.237,.112,0],[.237,.131,0],.076,rubber,12)
  b.tube([.237,.129,0],[.237,.135,0],.051,iron,12)
  b.tube([-.319,.114,-.131],[-.319,.114,.131],.034,casting,9)
  b.box(-.113,.151,0,.127,.016,.25,casting)
  b.horizontal(-.113,.168,0,.103,.151,graphic(12))
  b.tube([-.299,.118,0],[-.451,.146,0],.035,red,8)
  b.tube([-.451,.146,0],[-1.18,.279,0],.019,zinc,10)
  b.tube([-.89,.226,0],[-1.214,.285,0],.028,rubber,10)
  b.tube([-1.201,.282,0],[-1.215,.285,0],.031,red,10)
}

// Folding quartz work light. The guard sits in front of the glass, so the
// wires break up both the visible filament and the low reflection on the pad.
function flood(b:Frame) {
  b.box(0,.157,0,.332,.204,.122,black)
  b.box(0,.147,.062,.357,.228,.034,graphite)
  b.box(0,.172,.081,.317,.18,.017,alloy)
  b.front(0,.179,.091,.299,.166,light(0xffd596,9.3))
  b.front(0,.251,.093,.271,.028,light(0xffefc9,52))
  for(let j=0;j<12;j++) {
    const x=(j-5.5)*.025
    b.box(x,.161,.105,.004,.203,.004,black)
    b.box(x,.189,-.076,.011,.149,.051,iron)
  }
  b.box(0,.252,.108,.345,.004,.004,iron)
  for(const s of sides){
    const x=.208*s
    b.tube([.129*s,.26,0],[.226*s,.26,0],.022,iron,8)
    b.tube([.212*s,.26,0],[.235*s,.26,0],.037,rubber,8)
    sweep(b,[[x,.26,0],[x,.126,-.029],[x,.041,-.072],[x,.016,-.035]],.016,safety,7)
    b.tube([x,.016,.121],[x,.016,.188],.019,rubber,7)
  }
  sweep(b,[[-.209,.016,.179],[-.209,.016,-.127],[-.173,.016,-.163],[.173,.016,-.163],
    [.209,.016,-.127],[.209,.016,.179]],.016,safety,7)
  sweep(b,[[-.107,.351,0],[-.107,.406,0],[-.094,.422,0],[.094,.422,0],[.107,.406,0],[.107,.351,0]],.011,safety,7)
  b.tube([-.074,.422,0],[.074,.422,0],.018,rubber,8)
  b.lamp([0,.259,.121],[.141,0,0],[0,.076,0],[0,-.16,1],0xffad60,63)
  b.lamp([0,.164,.056],[.109,0,0],[0,0,.044],[0,-1,.26],0xffb871,4.1)
}

function creeper(b:Frame) {
  for(const s of sides){
    const z=s*.239
    for(const x of [-.422,.03,.426]){
      b.tube([x,.031,.191*s],[x,.031,.243*s],.031,graphite,8)
      b.tube([x,.031,.243*s],[x,.031,.251*s],.013,zinc,6)
      b.box(x,.051,.224*s,.067,.021,.054,iron)
    }
    sweep(b,[[-.519,.079,0],[-.519,.079,z*.83],[-.506,.079,z*.951],[-.482,.079,z],
      [.482,.079,z],[.506,.079,z*.951],[.519,.079,z*.83],[.519,.079,0]],.019,casting,8)
  }
  for(const x of [-.439,-.143,.141,.439])b.box(x,.064,0,.052,.026,.459,red)
  const vinyl=paint(0x482e23)
  b.box(0,.09,0,.978,.038,.424,vinyl)
  b.box(-.367,.121,0,.229,.043,.382,rubber)
  for(const x of [-.483,-.251])b.tube([x,.14,-.191],[x,.14,.191],.024,rubber,12)
  for(let i=0;i<8;i++)b.box(-.211+i*.089,.128,0,.083,.009,.414,vinyl)
  // A folded shop towel, draped over the frame.
  const point=(i:number,j:number):V=>{
    const u=i/15,v=j/10
    const t=Math.max(0,v-.606)
    return [.066+.297*u-.053*v,.144+.005*Math.sin(u*22+v*1.4)-.721*t*t,
      .023+.357*v-.591*t*t+.009*Math.sin(u*11+v)]
  }
  for(let i=0;i<15;i++)for(let j=0;j<10;j++){
    const a=point(i,j+1),c=point(i+1,j+1),d=point(i+1,j),e=point(i,j)
    const cloth=j===8||i===1?0x739096:0x355c6b
    b.face(a,c,d,e,cloth)
    if(j>5)b.face(e,d,c,a,cloth)
    if(j===0)b.face(e,d,[d[0],.136,d[2]],[e[0],.136,e[2]],0x294a52)
  }
}

function impact(b:Frame) {
  const body=paint(0x427383)
  // Wrench laid on its side, with a deep impact socket and retaining collar.
  b.tube([-.096,.052,0],[.048,.052,0],.052,body,12)
  b.tube([-.112,.052,0],[-.082,.052,0],.054,rubber,12,.055)
  b.tube([.044,.052,0],[.109,.052,0],.051,alloy,12,.034)
  b.tube([.109,.052,0],[.143,.052,0],.018,iron,8)
  b.tube([.141,.052,0],[.212,.052,0],.023,graphite,9)
  b.tube([.146,.052,0],[.159,.052,0],.024,zinc,9,.024,false)
  b.beam([-.046,.042,.013],[-.073,.031,.161],.052,.048,body)
  b.beam([-.053,.043,.077],[-.073,.032,.165],.055,.051,rubber)
  b.box(-.016,.034,.073,.029,.031,.037,iron)
  b.tube([-.073,.032,.151],[-.073,.027,.198],.017,brass,7)
  b.tube([-.073,.027,.188],[-.073,.024,.252],.021,zinc,10)
  b.horizontal(-.019,.105,0,.081,.041,graphic(12))
}

function airLine(b:Frame) {
  const p=b.at(2.546,0,1.274,-.779)
  impact(p)
  const hose:V[]=[p.point(-.073,.024,.246),p.point(-.073,.018,.327),p.point(-.023,.013,.417),p.point(.102,.012,.447),
    [2.541,.012,1.806],[3.053,.012,1.791],[3.284,.012,1.785]]
  for(let i=0;i<=18;i++){
    const a=tau*i/15-.61
    hose.push([3.687+.418*Math.sin(a),.012+Math.max(0,(i-13)*.0067),1.424+.359*Math.cos(a)])
  }
  hose.push([4.154,.024,1.403],[4.229,.013,.713],[4.499,.012,.033],[4.859,.012,-.381],
    [5.288,.012,-.612],[5.943,.012,-.791],[6.829,.012,-.801],[7.727,.012,-.679],
    [8.401,.012,-.636],[8.768,.012,-.682],[8.978,.035,-.802],[9.041,.257,-.889],[9.074,.384,-.821])
  lead(b,hose,.0115,true)
  b.tube([9.059,.384,-.835],[9.124,.384,-.791],.019,brass,7)
  const rail=b.at(2.669,0,.865,.213)
  rail.box(0,0,0,.351,.018,.089,red)
  for(let i=0;i<8;i++){
    const x=-.147+i*.041
    const r=.014+i*.00087,h=.048+.005*i
    if(i===5)continue
    rail.tube([x,.018,0],[x,h,0],r,zinc,8)
    rail.tube([x,h,0],[x,h+.001,0],r*.71,graphite,6)
  }
}

export function service(b:Frame) {
  const floor=b.part('shell',26)
  jack(floor.at(-3.41,0,-2.655,.176))
  flood(floor.at(-6.729,0,-.919,2.024))
  lead(floor,[[-6.784,.216,-.891],[-6.9,.173,-.864],[-6.98,.043,-.806],[-7.077,.011,-.823],
    [-7.228,.01,-.939],[-7.341,.01,-1.284],[-7.536,.01,-1.614],[-7.87,.01,-1.669],
    [-8.213,.01,-1.601],[-8.545,.01,-1.611],[-8.841,.01,-1.767],[-8.926,.047,-1.785],
    [-8.966,.385,-1.794],[-8.964,.732,-1.794],[-9.033,.748,-1.795]],.009)
  // Plug the lamp into the four-gang strip below the fabrication bench.
  const strip=floor.at(-9.164,.714,-1.932,Math.PI/2)
  strip.box(0,0,0,.393,.121,.097,iron)
  strip.box(0,.013,.054,.374,.09,.027,0xbeb797)
  for(let i=0;i<4;i++)strip.tube([-.137+i*.091,.053,.064],[-.137+i*.091,.053,.074],.03,black,8)
  strip.tube([-.137,.053,.073],[-.137,.053,.144],.028,rubber,8,.023)
  creeper(floor.at(3.492,0,-2.802,1.024))
  airLine(floor)
}
