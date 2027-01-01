import {
  black, brass, iron, ivory, light, paint, red, rubber, safety, steel, tau, zinc,
  type Finish, type Frame, type V,
} from './model.ts'
import { sweep } from './utilities.ts'

// Five-stud ventilated disc. Run a section from the bore, over the hat
// and down to the bench. Leave the centre and the stud holes open.
export function rotor(counter:Frame) {
  const b=counter.at(.469,.978,.401)
  const point=(a:number,r:number,y:number):V=>[Math.cos(a)*r,y,Math.sin(a)*r]
  const rim=steel(0x857768),track=steel(0xa3a5a3),recess=steel(0x333133)
  const n=40
  function turn(r:number,y:number,s:number,h:number,m:Finish) {
    for(let i=0;i<n;i++){
      const a=i*tau/n,c=(i+1)*tau/n
      b.face(point(a,r,y),point(c,r,y),point(c,s,h),point(a,s,h),m)
    }
  }
  turn(.033,.058,.033,.068,iron)
  turn(.072,.068,.075,.065,zinc)
  turn(.075,.065,.079,.03,iron)
  turn(.079,.03,.086,.027,rim)
  turn(.086,.027,.091,.027,iron)
  turn(.091,.027,.138,.027,track)
  turn(.138,.027,.14,.027,zinc)
  turn(.14,.027,.144,.026,rim)
  turn(.144,.026,.144,.017,rim)
  turn(.144,.017,.136,.017,recess)
  turn(.136,.017,.136,.009,recess)
  turn(.136,.009,.144,.009,iron)
  turn(.144,.009,.144,0,rim)
  turn(.144,0,.083,0,recess)
  turn(.083,0,.072,.03,recess)
  turn(.072,.03,.072,.058,recess)
  for(let i=0;i<n;i+=2){
    const a=tau*i/n
    b.beam(point(a,.135,.013),point(a+.028,.143,.013),.008,.004,rim)
  }
  for(let i=0;i<5;i++){
    const start=i*tau/5,centre=point(start+tau/10,.05715,.068)
    // Connect each sector's boundary to a circular hole along radial
    // lines from the stud. Adjacent sectors share their two end edges.
    const patch:V[]=[]
    for(let j=0;j<=8;j++)patch.push(point(start+j*tau/n,.033,.068))
    for(let j=8;j>=0;j--)patch.push(point(start+j*tau/n,.072,.068))
    const hole=patch.map(([x,y,z]):V=>{
      const dx=x-centre[0],dz=z-centre[2],s=.007/Math.hypot(dx,dz)
      return [centre[0]+dx*s,y,centre[2]+dz*s]
    })
    const lower=hole.map(([x,,z]):V=>[x,.058,z])
    const back=patch.map(([x,,z]):V=>[x,.058,z])
    for(let j=0;j<patch.length;j++){
      const k=(j+1)%patch.length
      b.face(patch[j],patch[k],hole[k],hole[j],track)
      b.face(hole[j],hole[k],lower[k],lower[j],recess)
      b.face(back[k],back[j],lower[j],lower[k],recess)
    }
  }
}

// The front edge of the open locker's upper shelf takes a folded key rail.
// The hooks project past the jacket, clear of its hanger and the open door.
export function keyRail(b:Frame) {
  b.box(0,1.379,.548,.468,.049,.039,iron)
  b.box(0,1.409,.57,.468,.014,.013,zinc)
  b.box(0,1.431,.622,.466,.027,.067,iron)
  b.box(0,1.425,.64,.425,.006,.022,light(0xffdda4,1.28))
  for(const s of [-1,1])b.tube([s*.216,1.395,.566],[s*.216,1.395,.572],.005,zinc,6)
  for(let i=0;i<3;i++){
    const p=b.at((i-1)*.147,1.393,.567)
    p.tube([0,0,0],[0,0,.049],.0054,brass,8)
    p.tube([0,0,.045],[0,.012,.049],.0065,brass,8)
    const ring:V[]=[]
    for(let j=0;j<=14;j++)ring.push([.019*Math.sin(j*tau/14),-.014+.019*Math.cos(j*tau/14),.033])
    sweep(p,ring,.0025,zinc,6)
    // Insulated key bow, cut blade and shoulder, offset from the tag.
    const key=p.at(.017,-.036,.032,-.29+i*.12)
    key.box(0,-.026,0,.029,.04,.009,black)
    key.tube([0,.002,.004],[0,.002,.006],.006,zinc,8)
    key.box(0,-.085,0,.011,.059,.004,zinc)
    key.box(-.005,-.033,0,.011,.008,.005,zinc)
    for(const y of [-.055,-.071,-.079])key.box(.007,y,0,.005,.005,.004,zinc)
    const tag=p.at(-.024,-.117,.037,[.11,-.19,.045][i])
    tag.box(0,0,0,.056,.093,.008,[ivory,safety,paint(0xda4e28)][i])
    tag.box(0,.003,.004,.048,.011,.001,black)
    tag.tube([.012,.085,.004],[.012,.085,.005],.006,zinc,10)
    tag.tube([.012,.085,.005],[.012,.085,.006],.003,black,8)
    // Two block numerals screen-printed onto the ticket.
    const bar=(x:number,y:number,w:number,h:number)=>tag.front(x,y,.0044,w,h,0x162026)
    for(const y of [.026,.063])bar(-.012,y,.018,.006)
    for(const x of [-.018,-.006])bar(x,.032,.006,.031)
    if(i===0){bar(.011,.026,.007,.043);bar(.006,.058,.005,.007)}
    else{
      for(const y of [.026,.045,.063])bar(.012,y,.018,.006)
      bar(.018,.051,.006,.012)
      bar(i===1?.006:.018,.032,.006,.013)
    }
  }
}

// Stepped gravity cup and needle gun parked in a fork on the paint counter.
function sprayGun(b:Frame) {
  const body=paint(0x167081),cap=paint(0xe3ddc7),alloy=steel(0xbfc6c9)
  b.box(0,0,-.028,.168,.012,.152,iron)
  b.box(-.025,.012,-.085,.026,.148,.021,zinc)
  for(const side of [-1,1]){
    b.tube([.065*side,0,.027],[.065*side,.017,.027],.008,zinc,6)
    b.box(-.025+side*.021,.147,-.018,.014,.013,.144,iron)
    b.box(-.025+side*.021,.16,.032,.014,.024,.014,rubber)
  }
  b.box(-.025,.147,-.077,.056,.013,.026,iron)
  b.tube([-.064,.184,0],[.071,.184,0],.027,body,12,.022)
  b.tube([-.088,.184,0],[-.058,.184,0],.024,alloy,12,.027)
  b.tube([-.105,.184,0],[-.086,.184,0],.013,brass,10,.023)
  for(const s of [-1,1])b.box(-.097,.177,s*.019,.019,.014,.008,brass)
  b.tube([.069,.184,0],[.088,.184,0],.009,zinc,8)
  b.tube([.083,.184,0],[.102,.184,0],.016,brass,10)
  b.beam([.032,.178,0],[.06,.062,0],.04,.035,body)
  b.beam([.038,.142,0],[.06,.063,0],.041,.037,rubber)
  b.tube([.057,.062,0],[.062,.043,0],.015,brass,8)
  b.tube([.062,.043,0],[.065,.031,0],.009,zinc,8)
  b.tube([.024,.158,-.024],[.024,.158,.024],.008,zinc,8)
  sweep(b,[[.024,.158,0],[-.006,.142,0],[-.016,.117,0],[-.008,.088,0]],.0065,alloy,7)
  b.tube([-.025,.202,0],[-.025,.232,0],.015,brass,10)
  b.tube([-.025,.231,0],[-.025,.267,0],.023,cap,16,.056)
  b.tube([-.025,.267,0],[-.025,.361,0],.056,cap,16,.062,false)
  b.tube([-.025,.36,0],[-.025,.375,0],.065,body,16)
  b.tube([-.025,.375,0],[-.025,.381,0],.058,cap,16,.047)
  b.tube([-.038,.38,0],[-.038,.388,0],.008,black,8)
  // Graduation marks follow both facets either side of the cup seam.
  function tick(x:number,y:number):V {
    return [x-.025,y,.0564+(y-.267)*.006/.094-Math.abs(x)*Math.tan(Math.PI/16)]
  }
  for(let i=0;i<5;i++){
    const y=.284+i*.013,w=i%2?.006:.011
    for(const x of [-w,0])b.face(tick(x,y),tick(x+w,y),tick(x+w,y+.002),tick(x,y+.002),0x4a5658)
  }
}

export function paintKit(b:Frame) {
  sprayGun(b.at(-.812,.981,.632,-.31))
  // Loose ends of the welding supply rest on the top, inboard of the gun.
  for(const [i,x] of [-.386,-.193].entries()) {
    b.tube([x,1,.52],[x,1,.411],.019,i?red:rubber,9)
    b.tube([x,1,.412],[x,1,.392],.019,brass,9)
    b.tube([x,.983,.38],[x,1.018,.38],.015,zinc,8)
    for(const s of [-1,1]){
      b.beam([x+s*.007,1,.415],[x-s*.018,1,.352],.012,.014,iron)
      b.beam([x-s*.018,1,.352],[x-s*.006,1,.317],.011,.013,brass)
    }
  }
  // Fan of coated steel samples suspended from a sprung clip at the
  // bottom of the red sign. Leaves overlap along the rivet axis only.
  b.box(.754,1.401,.215,.065,.043,.062,iron)
  const colours=[0x286075,0x20ab97,0xd5de9a,0xf4aa36,0xd54122,0x913957,0x6854ad]
  for(let i=0;i<colours.length;i++){
    const a=(i-3)*.312,z=.248+.0048*i,s=Math.sin(a),c=Math.cos(a)
    const tip=(r:number):V=>[.754+r*s,1.419-r*c,z]
    b.beam(tip(0),tip(.212),.058,.0034,ivory)
    b.beam(tip(.056),tip(.209),.054,.004,paint(colours[i]))
  }
  b.tube([.754,1.419,.234],[.754,1.419,.28],.012,brass,10)
  b.tube([.754,1.419,.28],[.754,1.419,.284],.005,iron,8)
}

// End the vending lead in the concrete below the office window. The
// original cable approaches from the left, 14 mm above the floor.
export function outlet(b:Frame) {
  const t=b.at(-2.011,0,.0805)
  t.box(0,.187,.027,.147,.187,.054,iron)
  t.box(0,.193,.057,.135,.174,.01,ivory)
  for(const y of [.206,.355])t.tube([0,y,.061],[0,y,.065],.005,iron,6)
  t.tube([0,.29,.061],[0,.29,.073],.043,black,12)
  t.tube([0,.29,.073],[0,.29,.116],.035,red,10,.031)
  t.tube([0,.29,.116],[0,.29,.146],.025,rubber,10,.015)
  sweep(t,[[-.159,.014,.154],[-.063,.014,.157],[-.018,.024,.163],
    [0,.066,.171],[.008,.191,.173],[.007,.267,.168],[0,.29,.142]],.013,rubber,8)
}
