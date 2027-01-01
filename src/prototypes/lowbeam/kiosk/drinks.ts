import {
  Frame, black, iron, light, rubber, paint, steel, brass, type Finish,
} from '../workshop/model.ts'
import {
  pane, quay, cream, rim, amber, ice, ledge, lacquer, ink, border, grille, screw, casing,
} from './parts.ts'

const frost=paint(0xaecfc3), midnight=paint(0x1c3946), sheet=steel(0xb6b4a4)
const lineup=[
  // Coffee and warm milk tea go on the amber rail. The two blue
  // rails carry cold black coffee and Sudachi. Keep the tea hot.
  [0,0,0,2,2,2,2,2,2,2],
  [0,0,1,1,1,1,1,1,0,0],
  [1,1,1,1,0,0,0,0,1,1],
]

// A real can at arm's length. The pressed lips catch the shelf lights.
// Map the sixteen facets into one of the three Bay 06 delivery labels.
function can(p:Frame,row:number) {
  const h=[.126,.145,.136][row],r=.036
  p.tube([0,0,0],[0,.005,0],.033,iron,12,r,false)
  const start=p.model.faces.length
  p.tube([0,.005,0],[0,h-.012,0],r,0xffffff,16,r,false)
  for(let i=0;i<16;i++)p.model.faces[start+i].finish=[0xffffff,100+row*16+i]
  p.tube([0,h-.012,0],[0,h-.004,0],r,ledge,12,.031,false)
  p.tube([0,h-.004,0],[0,h,0],.0315,sheet,12,.032)
}

function shelf(p:Frame,y:number,row:number) {
  const hot=row===0, rgb=hot?0xffc88a:ice
  const f=p.at(0,y,0)
  f.box(0,-.079,1.401,1.332,.079,.245,midnight)
  f.box(0,-.008,1.416,1.328,.009,.213,ledge)
  f.box(0,-.071,1.527,1.311,.071,.049,hot?lacquer:quay)
  f.box(0,-.018,1.561,1.303,.011,.019,ledge)
  f.box(0,-.073,1.558,1.314,.006,.031,iron)
  f.box(0,.001,1.319,1.291,.187,.04,light(rgb,hot?.31:.375))
  f.box(0,.171,1.403,1.301,.016,.15,cream)
  f.box(0,.165,1.458,1.29,.008,.032,light(rgb,1.26))
  f.lamp([0,.16,1.469],[.623,0,0],[0,0,.035],[0,-1,-.43],rgb,3.12)
  f.lamp([0,.095,1.51],[.631,0,0],[0,.074,0],[0,.02,-1],rgb,.76)
  for(let j=0;j<10;j++){
    const x=(j-4.5)*.1248,flavour=lineup[row][j]
    const skew=.159*Math.sin(j*1.5+row*1.9)
    can(f.at(x,.001,1.41,skew),flavour)
    // Recessed backlit rectangular selection keys. One sold-out lamp.
    const empty=j===7&&row===1
    const button:Finish=light(empty?0xe73a21:hot?0xff9a4a:0x9be7da,empty?.52:.81)
    f.box(x,-.064,1.555,.092,.042,.016,black)
    f.box(x,-.059,1.566,.079,.031,.012,rim)
    f.box(x,-.055,1.573,.069,.023,.009,button)
    f.box(x,-.051,1.58,.038,.005,.006,empty?black:light(0xffefc9,1.12))
    f.box(x,0,1.469,.094,.019,.005,hot?lacquer:quay)
    f.front(x,.005,1.473,.081,.014,ink(hot?20:21,.22))
  }
}

export function drinks(p:Frame,glass:Frame) {
  const x=2.22
  const f=p.at(x,0,0).part('detail',20)
  f.box(0,.121,1.11,1.462,.088,.774,rubber)
  casing(f,0,.186,1.289,1.601,2.08,.57,.055,frost)
  f.box(0,2.002,1.395,1.539,.251,.248,cream)
  f.box(0,.186,1.402,1.533,.925,.257,frost)
  f.box(0,.188,1.524,1.471,.592,.024,midnight)
  for(const s of [-1,1]){
    f.box(s*.709,1.067,1.41,.13,.962,.245,midnight)
    f.box(s*.758,.204,1.503,.066,2.03,.058,cream)
    f.box(s*.778,.188,1.362,.055,2.053,.247,frost)
    f.box(s*.72,.204,1.544,.015,2.024,.02,ledge)
    f.box(s*.679,1.094,1.531,.057,.907,.062,ledge)
  }
  f.front(0,2.011,1.532,1.404,.198,ink(6,.686))
  border(f,0,1.994,1.536,1.457,.233,.018,.032,iron)
  for(let j=0;j<3;j++) {
    const y=1.253+j*.265
    shelf(f,y,j)
    glass.front(x,y+.001,1.512,1.291,.183,[0xf9ffff,9])
  }
  // Escutcheon with its return lever, note acceptor and return pocket.
  f.box(0,.782,1.541,1.413,.343,.03,cream)
  f.box(.34,.824,1.557,.531,.252,.025,iron)
  f.box(.243,.905,1.571,.251,.116,.029,black)
  f.box(.246,.974,1.59,.186,.011,.009,light(0x84ffb0,.87))
  f.box(.247,.928,1.593,.182,.023,.011,rim)
  f.box(.245,.935,1.599,.157,.009,.002,black)
  f.tube([.483,.966,1.568],[.483,.966,1.578],.081,black,16)
  f.tube([.483,.966,1.577],[.483,.966,1.589],.066,brass,16)
  f.box(.479,.93,1.592,.009,.077,.008,black)
  f.box(.496,.861,1.584,.126,.023,.022,lacquer)
  for(const s of [-1,1])screw(f,.347+s*.235,.847,1.573,.008)
  f.front(-.362,.846,1.56,.45,.19,ink(18))
  f.box(.128,.369,1.549,.883,.284,.041,black)
  border(f,.128,.369,1.566,.883,.284,.026,.039,ledge)
  f.box(.128,.421,1.571,.782,.184,.012,quay)
  f.box(.128,.406,1.583,.762,.018,.023,iron)
  f.box(.128,.596,1.581,.746,.012,.013,light(amber,.22))
  grille(f,-.478,.339,1.544,.154,.337,10,rim)
  f.box(0,.202,1.538,1.397,.029,.032,iron)
  glass.front(x+.128,.425,1.582,.779,.167,pane)
}

