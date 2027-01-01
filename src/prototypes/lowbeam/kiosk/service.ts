import {
  Frame, paint, steel, black, light, iron, zinc, rubber, brass, tau, type Finish, type V,
} from '../workshop/model.ts'
import { amber, cream, rim, ledge, lacquer, ink, border, screw, grille } from './parts.ts'

const deep=paint(0x243d45),green=paint(0x477073),trim=steel(0x8c948d),oxide=steel(0x5a493a)
const serviceGreen=paint(0x5c7770)
export const fanX=[.512,1.412],fanY=1.031

function condenser(p:Frame,x:number){
  const f=p.at(-x,fanY,0)
  f.tube([0,0,1.481],[0,0,1.512],.37,iron,28)
  f.tube([0,0,1.51],[0,0,1.516],.349,black,28)
  // Twisted sheet blades lie just behind four radial guard struts. They
  // turn about the motor shaft in the opaque material, in local metres.
  function pt(angle:number,r:number,d:number):V{
    return [Math.sin(angle)*r,Math.cos(angle)*r,d]
  }
  for(let j=0;j<7;j++) {
    const a=j*tau/7
    const blade:Finish=[0x8d978e,13]
    f.face(pt(a,.052,1.533),pt(a+.427,.074,1.524),pt(a+.574,.277,1.523),pt(a+.08,.311,1.553),blade)
    f.face(pt(a+.08,.311,1.553),pt(a+.574,.277,1.523),pt(a+.591,.319,1.535),pt(a+.198,.332,1.548),blade)
  }
  for(const r of [.093,.174,.253,.331]){
    const points=Array.from({length:29},(_,i)=>pt(i*tau/28,r,1.564))
    f.cable(points,r===.331?.008:.0041,rim,4)
  }
  for(let j=0;j<4;j++) {
    const a=tau*(j+.5)/4
    f.beam(pt(a,.037,1.578),pt(a,.365,1.559),.015,.016,trim)
    const pos=pt(a,.371,1.531)
    screw(f,pos[0],pos[1],pos[2],.012)
  }
  f.tube([0,0,1.516],[0,0,1.582],.083,rim,15,.067)
  f.tube([0,0,1.58],[0,0,1.591],.046,zinc,15,.042)
}

function refrigeration(f:Frame) {
  const x=-.962
  for(const s of [-1,1]){
    f.box(x+s*.774,.138,1.485,.117,.249,.163,rim)
    f.box(x+s*.774,.133,1.486,.164,.056,.18,rubber)
  }
  f.box(x,.36,1.465,1.942,1.125,.109,serviceGreen)
  f.box(x,.37,1.521,1.932,.237,.024,deep)
  f.box(x,1.481,1.493,1.981,.051,.172,trim)
  grille(f,x,.381,1.527,1.82,.204,6,rim)
  for(const u of fanX)condenser(f,u)
  f.front(x,1.441,1.523,.374,.045,ink(29))
  for(const s of [-1,1]) {
    f.box(x+s*.942,.604,1.525,.018,.87,.014,rim)
    for(const y of [.688,1.419])screw(f,x+s*.913,y,1.525)
  }
  // Insulated discharge, copper return and the isolating valve.
  for(const j of [0,1]){
    const x=.382+j*.13,kind=j?oxide:rubber,y=.629+j*.121
    const points:V[]=[[-.015,y,1.501],[x-.09,y,1.501],[x-.026,y+.016,1.501],[x,y+.073,1.501],[x,1.52,1.501],[x,1.555,1.459],[x,1.555,1.403]]
    f.cable(points,j?.018:.039,kind,8)
    for(const b of [.922,1.394])f.tube([x,b,1.501],[x,b+.058,1.501],j?.026:.046,zinc,8)
  }
  f.tube([.509,1.167,1.491],[.509,1.167,1.569],.037,brass,9)
  f.box(.509,1.14,1.567,.192,.042,.028,lacquer)
}

function serviceDoor(f:Frame) {
  const p=f.at(-2.837,0,0)
  p.box(0,.127,1.452,1.304,2.262,.109,deep)
  p.box(0,.161,1.509,1.182,2.167,.049,green)
  p.box(0,.136,1.532,1.352,.059,.12,ledge)
  p.box(0,.223,1.542,1.144,.19,.021,rim)
  border(p,0,.139,1.535,1.298,2.253,.051,.062,rim)
  p.box(0,1.384,1.538,.837,.671,.027,black)
  p.front(0,1.435,1.556,.745,.579,[0xffc997,14,.16])
  border(p,0,1.399,1.558,.815,.646,.024,.031,trim)
  p.front(0,.892,1.535,.53,.261,ink(16))
  grille(p,0,.483,1.538,.786,.226,5,ledge)
  p.box(.483,.991,1.545,.081,.258,.021,iron)
  p.tube([.482,1.171,1.55],[.482,1.171,1.583],.036,zinc,10)
  p.box(.409,1.157,1.585,.158,.028,.024,ledge)
  p.tube([.482,1.039,1.551],[.482,1.039,1.566],.026,brass,10)
  for(const y of [.377,1.071,1.967])p.tube([-.592,y,1.557],[-.592,y+.183,1.557],.021,iron,9)
  p.box(0,2.393,1.487,1.427,.043,.203,rim)
  p.box(0,2.378,1.541,.824,.018,.086,light(amber,1.069))
  p.lamp([0,2.354,1.578],[.412,0,0],[0,0,.052],[0,-1,-.117],amber,4.18)
}

function clerestory(f:Frame) {
  f.box(.138,1.866,1.458,4.401,.517,.064,deep)
  for(let j=0;j<6;j++){
    const x=.138+(j-2.5)*.72
    // Opaque, wired privacy glass. Individual lamp heights are suggested
    // by the shadows of conduit and shelves behind the frosted sheet.
    f.front(x,1.912,1.508,.674,.428,[j<3?0xadd1cd:0xffb25a,14,[.081,.074,.036,.116,.28,.157][j]])
    border(f,x,1.891,1.514,.719,.471,.024,.033,rim)
    f.box(x,1.87,1.53,.717,.042,.068,ledge)
    f.box(x+.261,1.914,1.537,.084,.016,.022,iron)
  }
  f.box(.138,2.368,1.505,4.48,.054,.142,iron)
  f.lamp([1.445,1.987,1.548],[.707,0,0],[0,.116,0],[0,-.55,1],0xffbb86,.63)
}

function switchgear(p:Frame) {
  const f=p.at(1.684,0,0)
  f.box(0,.713,1.478,1.247,.956,.12,deep)
  for(const s of [-1,1]){
    f.box(.301*s,.741,1.542,.587,.899,.031,serviceGreen)
    f.box(.087*s,1.085,1.571,.032,.166,.028,rim)
    for(let j=0;j<5;j++)f.box(.35*s,.793+.034*j,1.558,.317,.012,.018,iron)
  }
  f.front(.328,1.249,1.56,.347,.191,ink(17))
  f.front(-.317,1.321,1.56,.248,.163,ink(24))
  f.box(0,1.651,1.508,1.29,.039,.173,rim)
  for(let j=0;j<3;j++) {
    const x=.351-j*.118
    f.tube([x,.142,1.47],[x,.723,1.47],.034,j===0?oxide:iron,8)
    f.tube([x,.601,1.47],[x,.711,1.47],.047,rim,8)
  }
  f.box(.232,.387,1.503,.41,.047,.027,ledge)
  for(let j=0;j<2;j++){
    const y=1.417-j*.097
    f.cable([[.61,y,1.466],[1.088,y,1.466],[1.131,y-.037,1.466],[1.153,y-.105,1.466],[1.153,.267,1.466],[1.166,.192,1.42]],.021,j?iron:trim,7)
  }
}

function endWall(p:Frame,s:number) {
  const f=p.at(s*3.922,0,0,s*Math.PI/2)
  f.box(0,.155,0,3.061,2.45,.061,green)
  for(let j=0;j<8;j++) {
    const x=(j-3.5)*.376
    f.box(x,.186,.034,.367,2.321,.013,paint(0x3a5d62))
    for(const y of [.253,2.419])screw(f,x+.136,y,.042,.009)
  }
  f.box(0,.15,.042,3.073,.106,.016,rim)
  f.box(0,1.676,.042,3.075,.255,.013,lacquer)
  f.box(0,1.939,.042,3.074,.05,.013,cream)
  f.box(0,2.462,.04,3.076,.108,.019,deep)
  const x=s*.502
  f.box(x,.631,.053,1.101,1.504,.017,deep)
  border(f,x,.626,.061,1.116,1.522,.038,.028,rim)
  if(s<0){
    f.front(x,.689,.065,1.013,.95,ink(23,.126))
    f.front(x,1.728,.065,.945,.32,ink(29,.146))
  }else{
    f.front(x,1.22,.065,1.012,.803,ink(5,.183))
    f.front(x,.718,.065,.948,.301,ink(28,.16))
  }
  f.box(x,2.153,.055,1.152,.074,.039,iron)
  f.box(x,2.14,.064,1.023,.019,.026,light(0xffd09f,1.57))
  f.lamp([x,2.119,.078],[.498,0,0],[0,0,.043],[0,-1,0],amber,1.72)
  grille(f,-.789*s,.481,.042,.915,.693,12,trim)
  if(s>0)f.front(-.942,1.293,.048,.237,.157,ink(24))
  else f.front(.79,1.281,.048,.531,.273,ink(16))
  for(const edge of [-1,1])f.box(1.456*edge,.151,.046,.054,2.419,.033,ledge)
}

export function service(p:Frame) {
  for(const s of [-1,1])endWall(p,s)
  const f=p.at(0,0,0,Math.PI)
  f.box(0,.128,1.391,7.781,2.485,.041,deep)
  for(let j=0;j<20;j++){
    const x=(j-9.5)*.383
    f.box(x,.183,1.421,.373,2.339,.024,paint(j%3===0?0x365357:0x38575d))
    f.box(x+.169,.188,1.44,.021,2.324,.023,green)
  }
  f.box(0,.124,1.451,7.76,.085,.036,rim)
  f.box(0,1.678,1.448,7.724,.137,.026,lacquer)
  f.box(0,2.472,1.446,7.796,.112,.067,rim)
  f.front(0,2.792,1.561,2.071,.372,ink(19,.206))
  border(f,0,2.772,1.566,2.124,.422,.023,.024,rim)
  for(const s of [-1,1]) {
    const x=s*3.699
    f.box(s*3.84,.135,1.468,.103,2.504,.128,rim)
    f.tube([x,.214,1.523],[x,2.619,1.523],.047,ledge,10)
    f.tube([x,.125,1.535],[x,.238,1.52],.055,iron,10)
    for(const y of [.37,1.369,2.419]) {
      f.box(x,y,1.461,.158,.059,.081,rim)
      f.tube([x,y,1.523],[x,y+.059,1.523],.056,iron,10,.056,false)
    }
  }
  clerestory(f)
  refrigeration(f)
  switchgear(f)
  serviceDoor(f)
  f.front(3.012,1.873,1.461,.839,.528,ink(5,.081))
  grille(f,3.218,.679,1.46,.495,.794,11,iron)
}

