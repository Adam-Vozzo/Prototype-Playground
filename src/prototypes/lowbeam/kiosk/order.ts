import { Frame, steel, zinc, iron, rubber, black, light, paint, tau, random, type V, type Finish, plus, times, unit, sub, cross } from '../workshop/model.ts'
import { amber, bone, lacquer, rim, ledge, cream, ink, signal, border, screw, grille, casing } from './parts.ts'

// The shutter has a separate pocket behind the switch plate. The pan
// clears that pocket before the serving tray starts to cross the threshold.
export function dispenser(p:Frame,door:Frame) {
  casing(p,0,.135,.833,1.65,2.172,.62,.048,lacquer)
  for(const s of [-1,1]) {
    p.box(.601*s,.15,1.154,.441,2.143,.676,lacquer)
    p.box(.765*s,.153,1.505,.076,2.136,.065,lacquer)
    p.box(.812*s,.165,1.2,.023,2.103,.626,rim)
    p.box(.367*s,.807,1.157,.024,.337,.582,ledge)
    p.box(.368*s,.81,1.515,.026,.333,.036,rim)
  }
  p.box(0,.14,1.146,.787,.66,.683,lacquer)
  p.box(0,1.146,1.125,.788,1.16,.60,lacquer)
  p.box(0,.160,1.504,1.489,.56,.058,lacquer)
  p.box(0,2.232,1.173,1.542,.072,.65,lacquer)
  p.box(0,.095,1.112,1.51,.065,.749,black)
  p.box(0,.68,1.506,1.492,.062,.044,iron)
  grille(p,-.386,.252,1.534,.60,.21,8,rim)
  p.front(.349,.285,1.535,.445,.169,ink(7))
  // Lamp above the illustrated bill of fare.
  p.box(0,1.393,1.521,1.51,.835,.017,black)
  border(p,0,1.395,1.537,1.516,.843,.027,.041,ledge)
  p.front(0,1.419,1.534,1.464,.794,ink(0,.73))
  p.lamp([0,1.808,1.551],[.71,0,0],[0,.37,0],[0,0,1],bone,.64)
  // A warm ivory operator panel with an embossed brass order switch.
  p.box(0,1.147,1.535,1.497,.238,.035,cream)
  for(const s of [-1,1])p.box(.567*s,.725,1.53,.361,.423,.048,cream)
  border(p,0,.748,1.557,.80,.41,.033,.053,rim)
  p.box(0,.748,1.32,.76,.066,.551,ledge)
  p.box(0,.811,1.19,.705,.01,.713,rubber)
  p.box(0,.815,.862,.722,.321,.038,black)
  for(const s of [-1,1])p.box(.317*s,.822,1.142,.049,.012,.47,rim)
  p.box(0,1.121,1.157,.716,.021,.565,iron)
  p.box(0,1.113,1.333,.53,.008,.043,light(amber,1.86))
  p.box(0,1.116,1.564,.42,.011,.041,[0xff9429,11,.13])
  p.lamp([0,1.12,1.578],[.208,0,0],[0,0,.009],[0,-.4,-1],amber,1.98)
  p.lamp([0,1.106,1.335],[.265,0,0],[0,0,.026],[0,-1,0],amber,4.5)
  for(const s of [-1,1]){
    p.box(.132*s,.815,1.202,.029,.014,.741,zinc)
    p.box(.132*s,.821,1.518,.038,.009,.086,rim)
    for(const y of [.755,1.351])screw(p,s*.72,y,1.557,.008)
  }
  p.front(-.401,1.158,1.554,.478,.188,ink(8))
  p.box(.005,1.17,1.563,.279,.166,.022,rim)
  p.box(.005,1.183,1.578,.25,.14,.014,black)
  p.front(.005,1.193,1.586,.232,.125,ink(9,.94))
  p.tube([.39,1.23,1.551],[.39,1.23,1.57],.086,iron,32)
  p.tube([.39,1.23,1.569],[.39,1.23,1.576],.079,zinc,32,.074)
  p.tube([.39,1.23,1.575],[.39,1.23,1.579],.069,black,32)
  p.tube([.39,1.23,1.576],[.39,1.23,1.59],.061,signal(0xff520e,.926),32,.059,false)
  p.tube([.39,1.23,1.59],[.39,1.23,1.596],.059,signal(0xffbf53,1.27),32,.054,false)
  p.tube([.39,1.23,1.596],[.39,1.23,1.599],.054,signal(0xff7f13,1.16),32,.049)
  p.front(.606,1.166,1.555,.158,.17,ink(10))
  p.box(.567,.86,1.559,.161,.226,.018,rim)
  p.tube([.567,1.023,1.569],[.567,1.023,1.584],.045,zinc,24,.041)
  p.box(.567,.99,1.586,.009,.067,.003,black)
  p.box(.567,.906,1.573,.123,.033,.016,black)
  p.box(.575,.913,1.583,.094,.011,.009,steel(0xc4b288))
  p.front(-.567,.858,1.556,.281,.215,ink(11))
  door.box(0,.797,1.498,.732,.34,.024,rim)
  for(let i=0;i<9;i++)door.box(0,.803+i*.035,1.515,.7,.032,.015,ledge)
  door.box(0,.799,1.518,.71,.021,.026,black)
  door.box(0,.886,1.528,.324,.141,.009,lacquer)
  door.front(0,.896,1.534,.301,.121,ink(12))
}

/** Tray is drawn in its final pose. Paper bowl centre (0, .93, 1.47). */
export function tray(p:Frame) {
  p.box(0,.83,1.457,.359,.015,.274,iron)
  p.box(0,.844,1.457,.342,.006,.269,rubber)
  p.box(0,.83,1.593,.358,.031,.009,zinc)
  for(const s of [-1,1])p.box(s*.174,.84,1.46,.012,.023,.26,zinc)
}

// Revolve a cross section about Y. The return along the inside of the
// rolled rim must face the broth, including from a standing player's eye.
function revolve(p:Frame,x:number,z:number,detail:number,profile:[number,number,Finish][],sx=0,sz=0) {
  for(let i=1;i<profile.length;i++) {
    const [y,r]=profile[i-1], [h,q,f]=profile[i]
    const point=(a:number,b:number,k:number):V=>{
      const u=k*Math.cos(a),v=k*Math.sin(a)
      return [x+u,b+sx*u+sz*v,z+v]
    }
    const n=(a:number)=>unit([(h-y)*Math.cos(a)-sx*(r-q),r-q,(h-y)*Math.sin(a)-sz*(r-q)])
    for(let j=0;j<detail;j++){
      const a=j*tau/detail,b=(j+1)*tau/detail
      p.face(point(a,y,r),point(a,h,q),point(b,h,q),point(b,y,r),f)
      p.model.faces[p.model.faces.length-1].shape=[n(a),n(b)]
    }
  }
}

function noodle(p:Frame,line:V[],f:Finish){
  const count=line.length
  const loop=line.map((pos,i)=>{
    const axis=unit(sub(line[(i+1)%count],line[(i+count-1)%count]))
    const side=unit(cross(axis,[0,1,0])),up=cross(side,axis)
    return Array.from({length:5},(_,k)=>{
      const a=k*tau/5
      return plus(pos,plus(times(side,.0041*Math.cos(a)),times(up,.0041*Math.sin(a))))
    })
  })
  for(let i=0;i<count;i++)for(let k=0;k<5;k++){
    const j=(i+1)%count,l=(k+1)%5
    p.face(loop[i][k],loop[j][k],loop[j][l],loop[i][l],f)
  }
}

export function order(p:Frame) {
  const z=1.47,paper=paint(0xffefcb),broth:Finish=[0xac4b12,12]
  revolve(p,0,z,40,[
    [.85,.073,paper],[.857,.073,paper],[.892,.087,paper],[.916,.097,lacquer],
    [.924,.1,paper],[.93,.103,lacquer],[.955,.109,paper],[.958,.114,paper],
    [.963,.114,paper],[.965,.111,paper],[.963,.105,paper],[.947,.102,paper],
  ])
  // The same three slanted cuts as the station name, printed on the
  // tapered paper band. The small diagonal panels follow the slope.
  const stripe=(a:number,h:number):V=>{
    const r=.0874+h*.01,angle=a-h*.061
    return [r*Math.cos(angle),.892+h*.024,z+r*Math.sin(angle)]
  }
  for(let i=0;i<6;i++)for(let j=-1;j<=1;j++) {
    const a=tau*(i/6+.25)+j*.128
    p.face(stripe(a,0),stripe(a,1),stripe(a+.071,1),stripe(a+.071,0),paper)
  }
  p.tube([0,.948,z],[0,.95,z],.104,broth,40)
  const rng=random(71)
  for(let j=0;j<7;j++){
    const points:V[]=[]
    for(let i=0;i<28;i++){
      const a=i*tau/28+j*2.65,r=.055+.013*Math.sin(a*3+j)
      points.push([-.003+r*Math.cos(a)+.021*Math.cos(j),.95+.0017*j+.003*Math.cos(a*3+j),z+r*.82*Math.sin(a)+.026*Math.sin(j)])
    }
    noodle(p,points,paint(j%2?0xffce6f:0xffdd93))
  }
  for(const s of [-1,1]){
    const x=.033+s*.023,y=z-.027+s*.02
    const yolk:Finish=[0xf78b13,12]
    revolve(p,x,y,18,[
      [.949,.021,paper],[.964,.029,paper],[.969,.026,paper],
      [.971,.016,paper],[.974,.014,yolk],[.977,.009,yolk],[.978,.0001,yolk],
    ],s*.146,s>0?-.124:.081)
  }
  for(let j=0;j<3;j++){
    const x=-.059+.016*j
    p.beam([x,.946,z-.032],[x-.017,.999+j*.005,z-.065],.022,.002,paint(j===1?0x243629:0x344b3e))
  }
  const stalk=paint(0x598336),leaf=paint(0x829e31),cut=paint(0xc4d350),inside=paint(0x416228)
  for(let j=0;j<24;j++) {
    const x=rng()*.064-.054,a=z+.006+rng()*.042
    const y=.964+rng()*.009,r=.0045+.0024*rng(),green=j%2?stalk:leaf
    revolve(p,x,a,7,[
      [.953,r,green],[y,r,green],[y+.0005,r*.638,cut],[.956,r*.628,inside],
    ],rng()-.5,rng()-.5)
  }
}
