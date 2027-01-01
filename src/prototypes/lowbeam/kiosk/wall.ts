import { Frame, black, iron, steel, light, paint, rubber, zinc, type Finish } from '../workshop/model.ts'
import { amber, cream, lacquer, quay, rim, ledge, pane, ink, border, screw, grille } from './parts.ts'

const painted=paint(0x405c60),trim=steel(0x616967)
const foot:Finish=[0x77756b,2]

function ticketWindow(p:Frame,glass:Frame) {
  const x=-3.169
  const f=p.at(x,0,0)
  f.box(0,.128,1.065,1.023,2.259,.692,painted)
  f.box(0,.156,1.427,.944,.611,.047,quay)
  f.box(0,.812,1.419,.978,1.436,.049,black)
  border(f,0,.786,1.462,1.014,1.496,.036,.093,ledge)
  f.front(0,.836,1.449,.898,1.368,ink(4,.323))
  for(const s of [-1,1]){
    f.box(.491*s,.14,1.464,.045,.641,.063,rim)
    for(const y of [.272,.679,1.077,2.148])screw(f,.483*s,y,1.51,.011)
  }
  f.box(0,.757,1.464,1.04,.059,.156,ledge)
  f.box(0,2.245,1.49,1.056,.055,.158,quay)
  f.box(0,2.227,1.529,.921,.019,.049,light(amber,1.45))
  f.lamp([0,2.216,1.532],[.448,0,0],[0,0,.022],[0,-1,-.202],amber,1.24)
  grille(f,0,.259,1.471,.811,.295,6,trim)
  glass.front(x,.835,1.485,.903,1.37,pane)
}

function utensils(p:Frame) {
  const f=p.at(1.122,0,0)
  f.box(0,.126,1.103,.52,2.259,.748,painted)
  f.box(0,.15,1.479,.451,2.19,.031,quay)
  f.box(0,.845,1.504,.36,.575,.044,ledge)
  f.box(0,.899,1.531,.326,.355,.028,black)
  f.front(0,1.277,1.528,.298,.127,ink(15))
  for(let i=0;i<14;i++){
    const x=(i-6.5)*.021
    f.box(x,.934,1.553,.019,.246+Math.sin(i*2.7)*.032,.014,i%4?cream:paint(0xb99c6a))
    f.box(x,.941,1.562,.016,.12,.01,i%3?paint(0xefe6c7):cream)
    f.box(x,1.023,1.568,.016,.007,.004,lacquer)
  }
  f.box(0,.884,1.565,.349,.127,.037,iron)
  f.box(0,1.001,1.576,.344,.016,.031,zinc)
  f.front(0,1.562,1.498,.345,.368,ink(22))
  for(const y of [1.544,1.925])f.box(0,y,1.505,.385,.024,.026,rim)
  f.box(0,2.084,1.506,.324,.129,.057,iron)
  f.front(0,2.108,1.538,.224,.081,ink(7))
}

function returnSlot(p:Frame) {
  const f=p.at(3.385,0,0)
  f.box(0,.126,1.092,.648,2.263,.724,quay)
  f.box(0,.16,1.481,.575,1.121,.086,painted)
  f.box(0,1.037,1.522,.541,.236,.036,iron)
  for(const s of [-1,1]){
    const x=.112*s
    f.tube([x,1.159,1.52],[x,1.159,1.561],.089,ledge,18,.097)
    f.tube([x,1.159,1.56],[x,1.159,1.566],.08,black,18,.083)
    screw(f,.232*s,.233,1.526)
  }
  f.box(0,1.256,1.504,.599,.047,.18,rim)
  f.front(0,.704,1.525,.39,.179,ink(14))
  f.box(0,.173,1.537,.541,.046,.017,iron)
  f.box(0,.968,1.531,.322,.021,.034,ledge)
  f.box(0,1.511,1.474,.517,.587,.063,rim)
  grille(f,0,1.543,1.504,.466,.509,10,ledge)
  f.front(0,1.328,1.46,.212,.137,ink(26))
}

export function wall(p:Frame,glass:Frame) {
  p.box(0,0,0,8,.125,3.2,foot)
  p.box(0,.12,0,7.896,.05,3.128,rubber)
  p.box(0,.154,-.338,7.746,2.475,2.092,painted)
  p.box(0,2.329,1.056,7.668,.283,.784,quay)
  p.box(0,2.337,1.468,7.581,.051,.081,trim)
  p.box(0,2.37,1.477,7.606,.14,.062,painted)
  for(let i=0;i<20;i++)p.box((i-9.5)*.377,2.37,1.51,.015,.136,.011,rim)
  for(const s of [-1,1]){
    const x=3.831*s
    p.box(x,.127,.028,.236,2.482,2.977,quay)
    p.box(x,.144,1.502,.241,2.442,.133,rim)
    p.box(x,.144,1.572,.164,2.435,.027,quay)
    p.box(x,.116,1.496,.27,.17,.183,iron)
    p.box(x,1.676,1.585,.183,.255,.021,lacquer)
    p.box(x,1.936,1.585,.183,.049,.021,cream)
    for(const y of [.323,2.14])screw(p,x,y,1.588,.011)
  }
  ticketWindow(p,glass)
  utensils(p)
  returnSlot(p)
}

