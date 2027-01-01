import { Frame, black, iron, zinc, light, steel, rubber, paint, type Finish } from '../workshop/model.ts'
import { amber, ice, ink, quay, lacquer, cream, rim, ledge, tar, border, screw, casing } from './parts.ts'

const blue=paint(0x244750),lip=steel(0x899595),deck:Finish=[0x565f60,2]

function valance(f:Frame,x:number,w:number,slot:number,power:number) {
  f.box(x,2.747,3.556,w+.068,.468,.028,black)
  border(f,x,2.75,3.569,w+.068,.458,.02,.033,rim)
  f.front(x,2.769,3.58,w+.03,.42,ink(slot,power))
  for(const s of [-1,1])for(const y of [2.761,3.196])screw(f,x+s*(w*.5+.022),y,3.585,.009)
}

function batten(f:Frame,x:number,z:number,l:number,c:number,power:number) {
  const p=f.at(x,2.524,z)
  p.box(0,.048,0,l+.064,.062,.183,iron)
  p.box(0,.032,0,l+.102,.023,.212,cream)
  for(const s of [-1,1]){
    p.box(s*l*.5,-.023,0,.045,.07,.195,rim)
    p.tube([-l*.5+.022,0,s*.052],[l*.5-.022,0,s*.052],.018,light(c,power),10,.018,false)
    p.box(s*(l*.5-.105),-.021,0,.009,.009,.192,rim)
    for(const a of [-1,1])p.box(s*(l*.5-.105),-.014,.093*a,.009,.053,.009,rim)
    p.box(0,.013,s*.112,l+.093,.024,.011,ledge)
  }
  p.lamp([0,-.029,0],[l*.495,0,0],[0,0,.095],[0,-1,-.24],c,power*.674)
  p.lamp([0,.021,.128],[l*.44,0,0],[0,0,.052],[0,1,.7],c,power*.022)
}

// The blade mounts over the outer cantilever, ahead of the fascia's
// sightline, so all three kana survive the low approach from the cars.
function blade(p:Frame) {
  const b=p.at(-3.274,3.267,3.023)
  b.box(0,0,0,.904,.056,.604,iron)
  b.box(0,.052,0,.673,.066,.442,rim)
  for(const s of [-1,1]){
    b.box(.276*s,.115,0,.073,.283,.122,iron)
    b.beam([.232*s,.077,-.22],[.232*s,.292,-.047],.037,.038,ledge)
    b.beam([.232*s,.077,.22],[.232*s,.292,.047],.037,.038,ledge)
    for(const a of [-1,1])b.tube([.398*s,.054,.243*a],[.398*s,.077,.243*a],.022,zinc,6)
  }
  b.box(0,.224,0,.902,2.325,.344,lacquer)
  b.box(0,.203,0,.924,.052,.399,rim)
  b.box(0,2.527,0,.935,.052,.399,rim)
  b.box(0,2.561,0,.969,.021,.423,lip)
  b.box(0,2.582,0,.875,.015,.338,quay)
  for(const a of [0,Math.PI]) {
    const face=b.at(0,0,0,a)
    border(face,0,.275,.178,.827,2.236,.026,.032,tar)
    face.front(0,.296,.188,.786,2.194,ink(3,1.23))
    for(const s of [-1,1]){
      face.box(.422*s,.26,.177,.021,2.261,.034,ledge)
      for(const y of [.316,1.418,2.473])screw(face,.427*s,y,.196,.011)
    }
    face.lamp([0,.357,.203],[.387,0,0],[0,.061,0],[0,-.56,1],amber,.92)
    const side=face.at(.451,0,0,Math.PI/2)
    side.front(0,.31,.004,.204,2.159,ink(3,.67))
    for(const s of [-1,1])side.box(.112*s,.273,0,.02,2.24,.021,iron)
  }
  b.cable([[.31,.328,-.169],[.324,.197,-.228],[.379,.071,-.358],[.379,.015,-.453]],.018,rubber)
}

function roofPlant(p:Frame){
  const f=p.at(-1.674,3.282,.029)
  f.box(0,0,0,.755,.068,.689,black)
  f.box(0,.058,0,.702,.114,.641,rim)
  f.tube([0,.154,0],[0,.446,0],.253,lip,18,.228,false)
  f.tube([0,.38,0],[0,.486,0],.264,iron,18,.264,false)
  for(const y of [.188,.289,.374])f.tube([0,y,0],[0,y+.014,0],.266,zinc,18,.266,false)
  f.tube([0,.454,0],[0,.514,0],.342,lip,20,.337,false)
  f.tube([0,.514,0],[0,.61,0],.337,rim,20,.119)
  const box=p.at(1.913,3.282,-.357)
  for(const side of [-1,1])box.box(.438*side,0,0,.094,.08,.826,black)
  box.box(0,.069,0,1.172,.373,.763,blue)
  box.box(0,.417,0,1.199,.038,.786,ledge)
  for(const a of [0,Math.PI]){
    const face=box.at(0,0,0,a)
    face.front(0,.144,.384,1.034,.19,black)
    for(let i=0;i<5;i++)face.box(0,.148+.039*i,.399,1.034,.011,.036,rim)
  }
  for(const dx of [-.041,.041]){
    p.cable([[1.746+dx,3.397,.012],[1.746+dx,3.347,.188],[.61+dx,3.347,.188],[.535+dx,3.347,.097],[.535+dx,3.286,-.165]],.031,iron,7)
  }
}

export function canopy(p:Frame) {
  const roof=p.part('shell',9)
  casing(roof,0,2.616,3.542,7.948,.599,5.098,.158,blue)
  casing(roof,0,2.648,3.558,7.976,.069,5.127,.169,lacquer)
  casing(roof,0,2.718,3.554,7.969,.017,5.118,.166,cream)
  casing(roof,0,3.207,3.556,7.979,.064,5.124,.172,lip)
  roof.box(0,3.263,.973,7.743,.021,4.968,deck)
  for(let j=0;j<17;j++)roof.box((j-8)*.466,3.278,.954,.021,.019,4.906,rim)
  roof.box(0,2.599,2.403,7.616,.023,2.023,cream)
  for(let i=0;i<14;i++)roof.box((i-6.5)*.561,2.589,2.395,.018,.025,2.045,rim)
  roof.box(0,2.58,3.442,7.669,.05,.082,iron)
  roof.box(0,2.57,3.48,7.66,.049,.023,lip)
  for(const s of [-1,1]){
    const x=3.791*s
    p.box(x,2.535,2.453,.144,.099,2.073,iron)
    p.box(x,2.204,1.546,.167,.348,.113,rim)
    p.beam([x,2.252,1.519],[x,2.553,2.888],.087,.087,quay)
    p.beam([x+.043*s,2.252,1.519],[x+.043*s,2.553,2.888],.011,.094,lip)
    p.box(x,2.51,2.867,.141,.039,.184,rim)
    const side=p.at(3.974*s,0,1.997,s*Math.PI/2)
    side.front(0,2.814,.011,1.739,.349,ink(27,.209))
    border(side,0,2.794,.009,1.781,.388,.02,.023,rim)
  }
  valance(p,-1.814,3.697,1,.69)
  valance(p,2.38,2.443,2,.71)
  for(let j=0;j<4;j++){
    const x=.18+j*.21
    p.beam([x,2.785,3.56],[x+.126,3.169,3.56],.071,.031,j===0?lacquer:j===1?cream:rim)
  }
  batten(p,-.26,2.43,1.92,amber,8.8)
  batten(p,-2.716,2.43,1.75,0xffbc70,4.41)
  batten(p,2.24,2.43,1.84,ice,4.95)
  blade(p)
  roofPlant(p)
}

