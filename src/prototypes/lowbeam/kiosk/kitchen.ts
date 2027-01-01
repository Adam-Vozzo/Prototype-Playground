import {
  Frame, iron, black, zinc, brass, steel, paint, rubber, light, tau, random, type Finish, type V,
} from '../workshop/model.ts'
import {
  amber, bone, cream, lacquer, quay, ledge, rim, tar, tile, lino, pane, ink, screw, grille,
} from './parts.ts'

const pot=steel(0xb2a99a),dark=steel(0x4a4b48),copper=steel(0xb67947),paper=paint(0xf2e5c7)
const noodle:Finish=[0xffd478,16]
const steamWindow=-1.746

function kettle(f:Frame) {
  f.tube([0,0,0],[0,.048,0],.164,dark,18)
  f.tube([0,.046,0],[0,.322,0],.164,pot,20,.183,false)
  f.tube([0,.32,0],[0,.34,0],.19,zinc,20,.19,false)
  f.tube([0,.34,0],[0,.364,0],.188,ledge,20,.057)
  f.tube([0,.362,0],[0,.39,0],.033,black,10,.047)
  for(const s of [-1,1]){
    f.beam([s*.176,.267,0],[s*.232,.269,0],.025,.04,iron)
    f.box(s*.229,.258,0,.036,.032,.102,rubber)
  }
  f.box(0,.076,.168,.06,.23,.029,rim)
  f.box(0,.088,.184,.036,.203,.012,light(0xff9e45,.45))
  for(let i=0;i<7;i++)f.box(-.008,.106+i*.027,.192,i%2?.019:.033,.004,.004,dark)
  f.tube([-.128,.308,.086],[-.128,.388,.086],.017,brass,8)
  f.tube([-.128,.388,.083],[-.128,.388,.127],.041,iron,16)
  f.tube([-.128,.388,.125],[-.128,.388,.131],.034,paper,16)
  f.beam([-.128,.388,.133],[-.109,.4,.133],.005,.004,lacquer)
}

function boiler(p:Frame) {
  p.box(0,0,0,.418,.069,.367,rim)
  p.box(0,.054,0,.404,.033,.345,iron)
  p.tube([0,.065,0],[0,.18,0],.164,pot,24,.181,false)
  p.tube([0,.171,0],[0,.184,0],.186,zinc,24,.186,false)
  p.tube([0,.167,0],[0,.172,0],.18,[0x7d3918,12],24)
  for(const s of [-1,1]) {
    p.box(.194*s,.143,0,.046,.015,.113,dark)
    p.box(.208*s,.145,0,.024,.018,.104,black)
    p.tube([s*.171,.075,-.142],[s*.171,.839,-.142],.021,ledge,9)
    p.tube([s*.171,.318,-.142],[s*.171,.84,-.142],.029,dark,10)
    p.tube([s*.171,.317,-.142],[s*.171,.344,-.142],.033,copper,10)
  }
  // Slotted brass basket on a lifting arm with the strands hanging back
  // into the water. A narrow moving glint follows the recirculating stock.
  p.box(0,.814,-.083,.428,.149,.263,quay)
  p.box(0,.781,-.063,.33,.043,.212,rim)
  p.tube([0,.558,0],[0,.804,0],.043,[0xb7b2aa,15],12,.058,false)
  p.box(.013,.503,.005,.281,.085,.16,[0xe8bf86,15])
  for(let j=0;j<4;j++)p.box(0,.498+j*.012,.087,.249,.005,.009,[0x5d5956,15])
  p.tube([0,.468,-.001],[0,.48,-.001],.107,[0xbc8b58,15],18,.132,false)
  p.tube([0,.48,0],[0,.513,0],.135,[0xc87b40,15],18,.135,false)
  const rng=random(74)
  for(let i=0;i<17;i++){
    const x=rng()*.16-.08,z=rng()*.077-.022
    const path:V[]=Array.from({length:6},(_,j)=>[
      x+.014*Math.sin(i*3.8+j*1.37),.16+j*.066,z+.014*Math.sin(i+j*.98),
    ])
    p.cable(path,.0056,i%3?noodle:[0xffebc0,16],4)
  }
  for(let j=0;j<3;j++)p.tube([0,.199+j*.035,0],[0,.207+j*.035,0],.122,brass,16,.122,false)
  for(let j=0;j<14;j++) {
    const a=j*tau/14
    p.tube([.116*Math.sin(a),.172,.116*Math.cos(a)],[.121*Math.sin(a),.277,.121*Math.cos(a)],.0033,brass,4,.0033,false)
  }
  p.tube([-.085,.265,-.089],[-.163,.313,-.131],.011,iron,7)
  p.box(.031,.023,.185,.226,.036,.007,black)
  for(let j=0;j<3;j++)p.box(.01+j*.041,.034,.19,.022,.014,.004,light(j?amber:0xed4229,j===2?.1:1.07))
}

function bowlStack(p:Frame,n:number) {
  p.tube([0,0,0],[0,.105,0],.071,paper,16,.105,false)
  for(let i=0;i<n;i++){
    const y=.105+i*.023
    p.tube([0,y-.018,0],[0,y,0],.099,paper,16,.109,false)
    p.tube([0,y,0],[0,y+.005,0],.114,lacquer,16,.114,i===n-1)
  }
  p.tube([0,.09+n*.023,0],[0,.093+n*.023,0],.105,paper,16)
}

function chamber(p:Frame) {
  p.box(0,.846,.807,1.697,1.362,.081,tile)
  for(const s of [-1,1])p.box(s*.825,.85,1.16,.047,1.26,.632,tile)
  // Feet, a linoleum worktop and the folded lip of the wash channel.
  p.box(0,.795,1.157,1.708,.074,.716,rim)
  p.box(0,.864,1.172,1.639,.015,.636,lino)
  p.box(0,.874,1.46,1.582,.014,.049,iron)
  p.box(0,.869,1.486,1.612,.022,.01,zinc)
  const deck=p.at(0,.879,1.184)
  kettle(deck.at(-.469,0,.036))
  boiler(deck.at(.041,0,.023))
  bowlStack(deck.at(.427,0,.059),7)
  bowlStack(deck.at(.623,0,-.103),10)
  // Stock supply comes down the wall, then along the splashback.
  for(let j=0;j<2;j++) {
    const x=-.672+j*.108
    p.tube([x,.875,.952],[x,2.08,.952],.024,j?brass:copper,9)
    p.tube([x,1.509,.952],[.111,1.509,.952],.017,j?iron:brass,8)
    for(const y of [1.089,1.489,1.899])p.tube([x,y,.952],[x,y+.053,.952],.034,iron,8,.034,false)
    p.tube([x,1.588,.962],[x,1.588,1.015],.034,lacquer,10)
  }
  p.tube([-.772,1.858,.999],[.772,1.858,.999],.016,rim,8)
  p.box(.512,1.575,.951,.479,.039,.186,pot)
  p.box(.512,1.611,1.037,.493,.017,.008,zinc)
  for(let j=0;j<4;j++){
    const x=.345+j*.111
    p.tube([x,1.614,.965],[x,1.751,.965],.043,j%2?cream:brass,9,.043,false)
    p.tube([x,1.75,.965],[x,1.774,.965],.044,j%2?lacquer:black,10)
    p.front(x,1.642,1.011,.062,.061,ink(j%2?25:24))
  }
  p.front(-.361,1.552,.849,.245,.149,ink(25))
  p.front(.542,1.269,.849,.323,.248,ink(23))
  // A pull chain, a long-handled ladle and its clip.
  p.tube([-.249,1.457,1.014],[-.268,1.87,1.002],.009,zinc,6)
  p.tube([-.249,1.444,1.012],[-.249,1.444,1.064],.061,pot,14,.05)
  p.tube([-.29,1.459,1.006],[-.29,1.859,1.004],.006,brass,6)
  p.box(-.29,1.408,1.011,.019,.059,.024,lacquer)
  p.box(0,2.038,1.171,1.699,.147,.683,ledge)
  p.box(0,2.003,1.236,1.55,.037,.237,iron)
  p.tube([-.752,1.995,1.301],[.752,1.995,1.301],.018,light(bone,4.49),8)
  p.lamp([0,1.968,1.323],[.714,0,0],[0,0,.068],[0,-1,-.186],0xffc378,7.22)
  p.lamp([-.018,1.867,1.488],[.703,0,0],[0,.061,0],[0,-.818,-.724],0xffc071,2.78)
  p.lamp([0,1.762,.886],[.436,0,0],[0,.108,0],[0,-.48,1],0xff8b32,2.73)
  p.lamp([.024,1.232,.898],[.172,0,0],[0,.128,0],[0,.316,1],0xffae43,1.12)
  p.box(0,1.743,.872,1.071,.04,.046,light(0xff9440,1.36))
}

export function kitchen(p:Frame,glass:Frame) {
  const f=p.at(steamWindow,0,0)
  const cabinet=f.part('detail',17)
  cabinet.box(0,.122,1.109,1.741,.703,.782,quay)
  cabinet.box(0,.136,1.512,1.719,.609,.037,tar)
  for(const s of [-1,1]) {
    cabinet.box(.427*s,.168,1.54,.832,.558,.046,quay)
    cabinet.box(.427*s,.651,1.569,.22,.034,.018,iron)
    cabinet.box(.427*s,.671,1.579,.24,.026,.015,ledge)
    cabinet.box(.84*s,.751,1.483,.086,1.545,.115,rim)
    cabinet.box(.849*s,.771,1.558,.032,1.484,.049,zinc)
    for(const y of [.29,.594])screw(cabinet,.79*s,y,1.567)
  }
  grille(cabinet,-.438,.243,1.553,.61,.255,6,ledge)
  cabinet.front(.569,.431,1.565,.252,.119,ink(25))
  cabinet.front(.531,.331,1.565,.176,.079,ink(24))
  cabinet.box(0,.748,1.49,1.751,.117,.198,ledge)
  cabinet.box(0,.837,1.556,1.659,.033,.067,rubber)
  cabinet.box(0,.856,1.541,1.632,.047,.018,iron)
  cabinet.box(0,2.048,1.188,1.717,.292,.668,lacquer)
  cabinet.box(0,2.267,1.494,1.749,.062,.142,tar)
  chamber(f)
  glass.front(steamWindow,.891,1.524,1.598,1.135,pane)
  // The valance masks the glare of the lamp, with a supporting round rail.
  cabinet.tube([-.864,2.247,1.558],[.864,2.247,1.558],.018,copper,10)
  cabinet.box(0,1.938,1.553,1.641,.303,.011,lacquer)
  cabinet.front(0,1.939,1.561,1.639,.3,ink(13,.24))
  for(const s of [-1,1]){
    cabinet.box(.751*s,2.206,1.558,.055,.065,.046,lacquer)
    cabinet.box(.722*s,1.94,1.565,.006,.292,.004,cream)
  }
  cabinet.lamp([0,2.304,1.585],[.782,0,0],[0,.035,0],[0,-1,-.13],amber,.57)
}

