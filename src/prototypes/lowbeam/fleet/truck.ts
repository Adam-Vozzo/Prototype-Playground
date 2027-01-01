import { coat, Panels, sides, side, up, type Finish, type Point } from './mesh';
import { badge, plate, rearCluster } from './fascia';
import { freightTile } from './atlas';
import type { Shape } from './dimensions';

const front=-1.721, rear=3.594, mid=(front+rear)*.5, length=rear-front;
const bottom=1.035, roof=3.37;

function chassis(m:Panels) {
  m.box(0,.789,.71,1.236,.254,5.41,coat.tread);
  m.tube([-1.04,.438,1.93],[1.04,.438,1.93],.088,coat.iron);
  m.box(0,.462,1.93,.57,.32,.31,coat.gunmetal);
  for(const k of sides) {
    m.box(k*.484,.88,.683,.124,.26,5.706,coat.gunmetal);
    m.box(k*.814,.667,-.541,.452,.497,1.531,coat.iron);
    for (const z of [-1.09,-.021]) m.box(k*.814,.665,z,.468,.516,.069,coat.seal);
    m.box(k*.844,.669,.742,.45,.447,.824,coat.plastic);
    for (const z of [-1.42,-.298,1.033]){
      m.box(1.01*k,.648,z,.076,.58,.057,coat.iron);
      m.box(.804*k,.91,z,.46,.072,.067,coat.seal);
    }
    for(const y of [.411,.618])m.box(1.114*k,y,-.193,.067,.081,2.73,coat.satin);
    m.box(1.061*k,.444,2.889,.092,.095,.71,coat.iron);
    m.box(.881*k,.40,2.431,.555,.457,.058,coat.tread);
    m.box(.881*k,.232,2.466,.525,.042,.023,coat.gunmetal);
    // Folded wheel guards tie the dual tyres to the cargo floor.
    const arch:[[number,number],[number,number],[number,number],[number,number],[number,number],[number,number]]=
      [[1.394,.566],[1.472,.814],[1.58,.966],[2.29,.966],[2.42,.828],[2.494,.587]];
    for(let i=1;i<arch.length;i++) {
      const [z0,y0]=arch[i-1],[z1,y1]=arch[i];
      m.patch([k*1.191,y0,z0],[k*1.191,y1,z1],[k*.65,y1,z1],[k*.65,y0,z0],coat.plastic,up);
      m.patch([k*1.191,y0,z0],[k*1.191,y1,z1],[k*1.191,y1-.062,z1],[k*1.191,y0-.062,z0],coat.iron,side(k));
    }
    m.box(k*.891,.289,-2.057,.355,.075,.339,coat.satin);
    m.box(k*.864,.443,-2.057,.292,.227,.281,coat.seal);
    m.box(k*1.012,1.033,-1.776,.042,.204,.097,coat.plastic);
  }
}

function cargo(m:Panels) {
  // Pressed aluminium over a darker, load-bearing frame.
  m.box(0,(bottom+roof)*.5,mid,2.322,roof-bottom,length,coat.satin);
  m.box(0,bottom-.047,mid,2.364,.102,length+.012,coat.iron);
  for(const k of sides) {
    const left=k===1?rear:front, right=k===1?front:rear;
    function print(z0:number,z1:number,y0:number,y1:number,f:Finish,x:number) {
      m.patch([k*x,y1,z0],[k*x,y1,z1],[k*x,y0,z1],[k*x,y0,z0],f,side(k));
    }
    print(left,right,bottom,roof,coat.rib,1.17);
    for(const z of [front+.032,rear-.031]) m.box(k*1.158,(bottom+roof)/2,z,.081,roof-bottom,.106,coat.satin);
    m.box(k*1.155,roof-.031,mid,.087,.101,length+.024,coat.bright);
    m.box(k*1.154,bottom+.048,mid,.091,.128,length+.021,coat.satin);
    print(left,right,1.371,1.566,coat.blue,1.181);
    print(left,right,1.583,1.624,coat.turquoise,1.18);
    // The letterforms always read left-to-right, including the opposite side.
    const a=k===1?2.497:-.698,b=k===1?-.698:2.497;
    m.patch([k*1.182,2.74,a],[k*1.182,2.74,b],[k*1.182,1.94,b],[k*1.182,1.94,a],coat.vinyl,side(k),freightTile);
    for(const z of [front+.19,mid,rear-.19]) {
      m.box(k*1.177,1.083,z,.046,.087,.226,coat.gunmetal);
      print(z-.082,z+.082,1.054,1.113,coat.amber,1.203);
    }
    for(const z of [front+.119,rear-.122]) {
      m.box(k*1.182,roof-.147,z,.034,.075,.118,coat.plastic);
      print(z-.044,z+.044,roof-.17,roof-.124,z>0?coat.marker:coat.amber,1.202);
    }
  }
  for(const z of [front,rear]) m.box(0,roof-.024,z,2.399,.083,.076,coat.satin);
  // Small fairing and marker lamps on the cab roof.
  for (const k of sides) {
    const a:Point=[k*.817,2.52,-3.146], b:Point=[k*.87,2.992,-1.926];
    m.patch(a,b,[k*.88,2.486,-1.926],[k*.88,2.486,-1.926],coat.recess,side(k));
  }
  m.patch([-.817,2.52,-3.146],[.817,2.52,-3.146],[.87,2.992,-1.926],[-.87,2.992,-1.926],coat.body,up);
  m.box(0,2.954,-1.928,1.737,.084,.058,coat.lip);
  for (const x of [-.655,0,.655]) {
    m.box(x,2.554,-3.173,.136,.074,.154,coat.plastic);
    badge(m,-1,-3.252,x,2.556,.107,.051,coat.amber);
  }
}

function doors(m:Panels) {
  const z=rear;
  badge(m,1,z+.003,0,2.199,2.316,2.272,coat.void);
  m.box(0,1.075,z+.041,2.384,.116,.094,coat.iron);
  m.box(0,3.311,z+.034,2.383,.083,.096,coat.satin);
  for (const k of sides) {
    const x=.564*k;
    m.box(x,2.187,z+.022,1.104,2.157,.031,coat.ivory);
    badge(m,1,z+.041,x,1.475,1.104,.195,coat.blue);
    badge(m,1,z+.042,x,1.602,1.104,.042,coat.turquoise);
    m.box(k*1.161,2.177,z+.028,.079,2.198,.086,coat.bright);
    for(const y of [1.329,2.184,3.059]) {
      m.box(k*1.006,y,z+.053,.268,.099,.039,coat.satin);
      m.box(k*1.132,y,z+.079,.048,.154,.045,coat.bright);
      for (const dx of [.938,1.015]) badge(m,1,z+.074,k*dx,y,.016,.019,coat.gunmetal);
    }
    const rod=.291*k;
    m.box(rod-.027,2.181,z+.043,.026,2.09,.009,coat.iron);
    m.tube([rod,1.103,z+.066],[rod,3.258,z+.066],.021,coat.bright,6);
    for(const y of [1.154,2.109,3.215]) {
      m.box(rod,y,z+.063,.09,.074,.066,coat.gunmetal);
      m.box(rod,y,z+.089,.045,.061,.017,coat.satin);
    }
    m.box(.583*k,1.789,z+.063,.124,.156,.049,coat.iron);
    m.box(.457*k,1.794,z+.092,.379,.042,.021,coat.bright);
    m.box(.595*k,1.794,z+.099,.093,.052,.013,coat.seal);
    badge(m,1,z+.087,k*.992,3.315,.192,.044,coat.marker);
    badge(m,1,z+.094,k*.967,1.076,.238,.055,coat.marker);
  }
  badge(m,1,z+.043,.632,2.871,.762,.187,coat.vinyl,freightTile);
  badge(m,1,z+.044,-.661,1.247,.716,.075,coat.gold);
  for(let i=0;i<7;i++) badge(m,1,z+.046,-.968+i*.101,1.247,.045,.075,coat.seal);
}

function rearBeam(m:Panels,s:Shape) {
  m.box(0,.778,3.38,2.26,.323,.18,coat.tread);
  m.box(0,.351,3.599,2.209,.137,.192,coat.satin);
  m.box(0,.377,3.696,2.114,.044,.006,coat.iron);
  for(const k of sides) {
    m.box(.654*k,.612,3.515,.113,.557,.183,coat.iron);
    m.box(.876*k,.741,3.575,.581,.273,.128,coat.seal);
    const xEnd=1.168*k;
    m.patch([xEnd,.809,3.524],[xEnd,.809,3.626],[xEnd,.703,3.626],[xEnd,.703,3.524],coat.turn,side(k));
    for(let i=0;i<3;i++) {
      const x=k*(.709+.167*i);
      if(i!==1) badge(m,1,3.641,x,.744,.161,.18,coat.reflector);
      badge(m,1,3.644,x,.756,.143,.13,i===2?coat.turn:coat.tail);
      badge(m,1,3.645,x,.684,.139,.02,i===0?coat.clear:coat.marker);
    }
    rearCluster(m,3.641,.876*k,.744,.161,.18);
    badge(m,1,3.700,.887*k,.375,.234,.043,coat.reflector);
  }
  plate(m,s,1,3.573,.704);
}

export function freight(m:Panels,s:Shape) {
  chassis(m);
  cargo(m);
  doors(m);
  rearBeam(m,s);
}
