import {
  black, blue, brass, graphic, iron, ivory, light, paint, red, rubber, safety, steel, tau, zinc,
  type Finish, type Frame, type V,
} from './model.ts'
import { sweep } from './utilities.ts'

const cream=paint(0xb3b599)
const faded=paint(0x486368)
const grey=paint(0x555a56)
const charcoal=steel(0x24282a)
const aluminium=steel(0x9da29b)
const vermilion=paint(0xc84529)
const casing=paint(0x66736e)
const ring=(r:number,z:number,angle:number):V=>[r*Math.cos(angle),r*Math.sin(angle),z]

function hoop(b:Frame,r:number,z:number,w:number,mat:Finish,n=32) {
  for(let i=0;i<n;i++){
    const a=i*tau/n,c=(i+1)*tau/n
    b.face(ring(r+w,z,a),ring(r+w,z,c),ring(r-w,z,c),ring(r-w,z,a),mat)
  }
}

export const fanY=1.604
export const fans=[-4.39,-3.078] as const
export const fanSpeed=[1.84,-.69] as const

/** The punched panel meets a circular rolled lip. Vanes are three-dimensional
 * cambered surfaces on a turning shaft, behind stationary wire guards. */
function extractor(b:Frame,id:number) {
  b.box(0,-.641,.048,1.296,1.292,.096,rubber)
  for(const s of [-1,1]){
    b.box(s*.625,-.638,.312,.041,1.279,.483,faded)
    b.box(0,s*.623-.02,.312,1.246,.041,.483,faded)
  }
  for(let i=0;i<32;i++){
    const a=i*tau/32,c=(i+1)*tau/32
    const square=(a:number)=>ring(.641/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))),.53,a)
    b.face(square(a),square(c),ring(.557,.53,c),ring(.557,.53,a),faded)
    b.face(ring(.551,.53,a),ring(.551,.53,c),ring(.551,.097,c),ring(.551,.097,a),charcoal)
  }
  hoop(b,.556,.536,.018,aluminium)
  b.tube([0,0,.089],[0,0,.491],.123,charcoal,12)
  b.tube([0,0,.442],[0,0,.517],.134,casing,14,.083)
  for(let i=0;i<5;i++){
    const p=(j:number,k:number):V=>{
      const u=j/5,v=k/3
      const radius=.112+u*.407
      const angle=i*tau/5+u*u*.37+(.48+Math.sin(u*2.57)*.15)*(v-.5)
      return ring(radius,.33+.151*(v-.5)+.036*Math.sin(v*3.14)+u*.013,angle)
    }
    for(let j=0;j<5;j++)for(let k=0;k<3;k++){
      b.face(p(j,k),p(j+1,k),p(j+1,k+1),p(j,k+1),[0xa5aaa2,12+id])
    }
  }
  for(let i=0;i<12;i++) {
    const a=i*tau/12
    b.tube(ring(.081,.594,a),ring(.567,.544,a),.007,iron,5,.007,false)
    if(i%3===0)b.tube(ring(.1,.132,a),ring(.589,.142,a),.023,charcoal,5,.023,false)
  }
  for(let i=0;i<7;i++)hoop(b,.083+i*.072,.597-i*.006,.0062,iron,i<3?20:28)
  b.tube([0,0,.588],[0,0,.611],.096,iron,12)
  b.front(0,-.034,.613,.138,.062,graphic(12))
  for(const s of [-1,1])for(const t of [-1,1])b.tube([s*.589,t*.596,.532],[s*.589,t*.596,.546],.013,zinc,6)
}

function compressor(b:Frame) {
  // Welded receiver tank, domed ends, drain, isolator feet and pressure gauge.
  const tank=paint(0xb14427)
  b.tube([-.491,.384,0],[.491,.384,0],.259,tank,16,.259,false)
  for(const side of [-1,1]){
    const p=(x:number):V=>[x*side,.384,0]
    b.tube(p(.484),p(.515),.268,tank,16,.268,false)
    b.tube(p(.51),p(.575),.257,tank,16,.237,false)
    b.tube(p(.575),p(.636),.237,tank,16,.158,false)
    b.tube(p(.635),p(.661),.158,tank,12,.062)
    b.tube(p(.651),p(.692),.048,brass,8)
    b.box(.403*side,.029,0,.115,.164,.328,grey)
    b.box(.403*side,0,0,.189,.039,.388,rubber)
    b.box(.411*side,.571,0,.125,.114,.304,grey)
  }
  b.tube([0,.124,0],[0,.036,0],.021,brass,8)
  b.box(0,.667,0,1.096,.041,.416,iron)
  b.front(.012,.289,.266,.328,.157,graphic(12))
  // Compressor head with cooling fins and induction filter.
  b.box(-.285,.708,0,.279,.197,.267,iron)
  for(let i=0;i<6;i++)b.box(-.284,.891+i*.028,0,.325,.012,.291,aluminium)
  b.box(-.286,1.051,0,.349,.033,.307,iron)
  b.tube([-.412,1.014,.043],[-.591,1.014,.043],.053,iron,7)
  b.tube([-.567,1.014,.043],[-.639,1.014,.043],.111,black,12)
  b.tube([.118,.882,.007],[.425,.882,.007],.146,faded,14)
  for(let i=0;i<5;i++)b.tube([.144+i*.056,.882,.007],[.163+i*.056,.882,.007],.16,iron,14,.16,false)
  b.box(.272,.709,.011,.325,.071,.253,iron)
  const wheel=b.at(.307,.897,.202)
  wheel.tube([0,0,-.09],[0,0,.01],.193,black,17,.193,false)
  hoop(wheel,.176,.013,.019,iron,20)
  wheel.tube([0,0,-.043],[0,0,.026],.049,zinc,8)
  for(let i=0;i<5;i++)wheel.beam([0,0,0],ring(.181,.009,i*tau/5),.031,.021,grey)
  wheel.tube([-.592,-.059,-.138],[-.592,-.059,.022],.071,iron,9)
  for(const s of [-1,1])wheel.beam([-.592,-.059+.066*s,0],[0,.191*s,0],.023,.031,rubber)
  b.tube([-.017,.698,.078],[-.017,1.126,.078],.024,brass,7)
  b.tube([-.017,1.14,.029],[-.017,1.14,.132],.069,iron,12)
  b.tube([-.017,1.14,.13],[-.017,1.14,.141],.061,ivory,12)
  b.beam([-.017,1.14,.142],[-.051,1.173,.142],.007,.009,red)
  sweep(b,[[-.203,1.081,-.078],[-.203,1.169,-.078],[-.15,1.224,-.07],[.499,1.229,-.069],
    [.551,1.164,-.069],[.552,.592,-.069]],.016,brass,7)
  sweep(b,[[.681,.384,.02],[.81,.368,.033],[.867,.251,.09],[.899,.036,.1],
    [.818,.021,.336],[.473,.017,.432],[.188,.016,.398],[-.05,.015,.493],
    [-.198,.016,.689],[-.122,.016,.842],[.307,.014,.897],[.631,.018,.764],
    [.752,.016,.549],[.851,.019,.038],[.887,.053,-.53],[.864,.397,-.61],
    [.799,1.43,-.629]],.015,safety,6)
}

export function extinguisher(b:Frame) {
  b.tube([0,.02,0],[0,.474,0],.082,vermilion,10,.082,false)
  b.tube([0,.474,0],[0,.528,0],.082,vermilion,10,.038,false)
  b.tube([0,.528,0],[0,.588,0],.029,brass,8)
  b.tube([0,0,0],[0,.043,0],.088,rubber,10)
  b.tube([0,.198,0],[0,.35,0],.083,cream,10,.083,false)
  b.front(.001,.242,.085,.116,.067,graphic(6))
  b.beam([.018,.564,.001],[-.157,.591,.001],.022,.032,iron)
  b.beam([0,.588,0],[-.146,.633,0],.013,.025,red)
  sweep(b,[[.021,.561,0],[.093,.554,.008],[.12,.501,.008],[.113,.168,.008]],.012,rubber,5)
  b.tube([.114,.243,.01],[.114,.133,.01],.019,black,7,.027)
}
export function cone(b:Frame) {
  b.box(0,0,0,.377,.044,.377,rubber)
  b.box(0,.044,0,.332,.02,.332,vermilion)
  b.tube([0,.064,0],[0,.348,0],.158,vermilion,12,.094,false)
  b.tube([0,.348,0],[0,.451,0],.094,ivory,12,.071,false)
  b.tube([0,.451,0],[0,.626,0],.071,vermilion,12,.032,false)
  b.tube([0,.626,0],[0,.637,0],.032,rubber,9)
}

export function eastWall(e:Frame) {
  const bay=e.part('detail',17)
  const x=(fans[0]+fans[1])*.5
  bay.box(x,.038,.344,2.941,.124,.741,iron)
  bay.box(x,.162,.321,2.77,2.174,.566,blue)
  bay.box(x,.219,.629,2.622,.606,.089,charcoal)
  for(let j=0;j<8;j++)bay.box(x,.24+j*.074,.706,2.574,.037,.127,faded)
  bay.box(x,.825,.334,2.846,.061,.849,grey)
  for(const [i,u] of fans.entries())extractor(bay.at(u,fanY,.572),i)
  bay.box(x,2.253,.606,2.786,.088,1.216,faded)
  bay.box(x,2.331,.103,2.631,1.184,.214,iron)
  bay.front(x-.817,2.267,1.217,.373,.061,graphic(22))
  for(const u of [x-1.246,x+1.246]){
    bay.tube([u,2.342,.382],[u,3.52,.382],.041,zinc,7,.041,false)
    bay.box(u,2.438,.217,.095,.056,.4,iron)
  }
  // Switchbox and status lamps on the outer edge.
  bay.box(-5.364,1.103,.761,.431,.663,.372,cream)
  bay.box(-5.364,1.134,.954,.399,.588,.036,grey)
  bay.front(-5.366,1.471,.974,.291,.201,graphic(9))
  for(const s of [-1,1])bay.tube([-5.364+s*.069,1.274,.971],[-5.364+s*.069,1.274,1.009],.037,s===1?red:light(0xacf3bf,1.75),9)
  for(const u of [-5.471,-5.338])sweep(bay,[[u,1.76,.72],[u,2.046,.72],[u,2.237,.614],[u,2.323,.353],[u,2.871,.353]],.019,iron,5)
  compressor(bay.at(-1.484,0,.861,-.014))
  bay.front(-1.593,1.678,.008,1.264,.568,graphic(6))
  bay.box(-.653,1.356,.202,.229,.166,.247,blue)
  bay.tube([-.653,1.499,.202],[-.653,2.63,.202],.028,zinc,7,.028,false)
  bay.tube([-.652,1.433,.254],[-.652,1.433,.393],.041,brass,7)
  // Manual chain and a pair of cones below the shutter.
  for(const u of [5.559,5.68])bay.tube([u,.761,.44],[u,3.213,.44],.008,zinc,5,.008,false)
  const chain:V[]=[]
  for(let i=0;i<=11;i++){
    const a=i*Math.PI/11
    chain.push([5.6195+.0605*Math.cos(a),.761-.092*Math.sin(a),.44])
  }
  sweep(bay,chain,.012,black,5)
  cone(bay.at(5.167,0,.931,.101))
  cone(bay.at(5.598,0,1.131,-.229))
  // A recessed personnel door and glazed vision panel.
  const door=bay.at(8.193,0,.033)
  door.box(0,0,0,1.167,2.334,.074,iron)
  door.box(0,.018,.041,1.039,2.221,.073,faded)
  door.box(0,1.219,.086,.681,.763,.039,iron)
  door.box(0,1.253,.106,.612,.699,.015,light(0xffca90,.199))
  for(let j=0;j<7;j++)door.box(-.269+j*.089,1.257,.119,.009,.686,.011,iron)
  door.box(0,.049,.085,1.012,.29,.022,aluminium)
  door.front(-.063,.683,.08,.538,.238,graphic(20))
  door.box(.423,.91,.096,.073,.186,.063,iron)
  door.box(.367,1.007,.137,.163,.024,.037,zinc)
  door.box(0,2.434,.101,.818,.266,.175,ivory)
  door.front(0,2.441,.194,.788,.249,graphic(2,0xffffff,1.08))
  const hydrant=bay.at(6.96,0,0)
  hydrant.box(0,.479,.162,.765,1.096,.326,cream)
  hydrant.box(0,.507,.333,.709,1.039,.031,vermilion)
  hydrant.front(0,.896,.351,.607,.246,graphic(5,0xffffff,.126))
  hydrant.tube([0,1.37,.351],[0,1.37,.41],.082,iron,12)
  hydrant.tube([0,1.37,.402],[0,1.37,.465],.056,light(0xff330d,2.81),12,.038)
  hydrant.lamp([0,1.37,.458],[.064,0,0],[0,.069,0],[0,0,-1],0xff2408,2.6)
  hydrant.box(.269,.733,.365,.031,.167,.043,iron)
  extinguisher(hydrant.at(-.21,0,.609,-.208))
}
