import { Mesh } from 'three'
import type { Material } from 'three'
import { Batch, lerp, sides, tau } from '../cars/loft'
import type { P } from '../cars/loft'
import { abs, chrome, coal, seal } from './finishes'
import type { Parts } from './finishes'

const copper=0xd3965c
function polar(x:number,y:number,r:number,z:number,a:number):P {
  return [x+Math.cos(a)*r,y+Math.sin(a)*r,z]
}

type Ring=[radius:number,depth:number,finish:number]
function lathe(batch:Batch,x:number,y:number,rows:Ring[],n:number) {
  const row=(v:number)=>rows[Math.round(v*(rows.length-1))]
  batch.skin(n,rows.length-1,(u,v)=>{
    const [r,z]=row(v)
    return polar(x,y,r,z,tau*u)
  },(_,v)=>row(v)[2])
}

// No board across the cone. A polar fan meets a rectangular outer perimeter
// with explicit corner vertices. The inner edge rolls under the metal bezel.
function baffle(batch:Batch,x:number,y:number,z:number,w:number,h:number,r:number,n:number,tone:number) {
  const points=Array.from({length:n+1},(_,i)=>{
    const a=i*tau/n
    const b=Math.floor((i*4/n+.5))%4
    const t=Math.tan(a-Math.round(a*2/Math.PI)*Math.PI/2)
    const [dx,dy]=[[1,t],[-t,1],[-1,-t],[t,-1]][b]
    return [x+w*dx,y+h*dy]
  })
  batch.skin(n,3,(u,v)=>{
    const [tx,ty]=points[Math.round(n*u)]
    const [a,b]=polar(x,y,r,z,tau*u)
    const k=[0,.063,.87,1][Math.round(v*3)]
    return [lerp(a,tx,k),lerp(b,ty,k),z-(v===0?.008:v===1?.005:0)]
  },(_,v)=>v===0?seal:v===1?0x33313a:tone)
}

function fastener({metal,trim}:Parts,x:number,y:number,z:number,r:number) {
  const p=(u:number,k:number,depth:number)=>polar(x,y,r*k,z+depth,tau*u)
  metal.skin(7,2,(u,v)=>p(u,v===0?1:v===1?.38:.87,v===0?0:.0025),(_,v)=>v===0?0x665844:chrome)
  trim.skin(6,1,(u,v)=>p(u,.39*v,.0026),coal)
}

function low(parts:Parts,x:number) {
  const {metal,trim,ink}=parts,y=.843
  baffle(trim,x,y,2.029,.339,.294,.245,56,0x51454a)
  lathe(metal,x,y,[
    [.283,2.02,0x312c30],[.281,2.038,0x74554a],[.277,2.045,copper],[.271,2.049,0xe5bb82],
    [.269,2.045,0x70402c],[.265,2.042,0x2e2928],[.253,2.045,copper],[.25,2.05,0x975a3e],
  ],56)
  lathe(trim,x,y,[[.254,2.044,seal],[.251,2.057,abs],[.245,2.063,0x43434a],[.236,2.059,seal],[.235,2.034,coal]],56)
  for(let i=0;i<8;i++){
    const a=tau*(i+.5)/8
    const [bx,by]=polar(x,y,.262,0,a)
    fastener(parts,bx,by,2.05,.0075)
    ink.ink('white',8,2,(u,v)=>polar(x,y,.258+.008*v,2.051+.002*Math.sin(v*Math.PI),a+.052+u*(tau/8-.104)),[2.36,'bass'],0xff572a)
  }
  // Two bowed guard rails bridge the lower section only. The rubber roll
  // can travel to its full extension without touching them.
  for(const k of [0,1]){
    const guard=(u:number):P=>{
      const t=2*u-1
      return [x+t*(.226-.021*k),y-.146-k*.028+.038*(1-t*t),2.059+.081*(1-t**4)]
    }
    metal.rail(16,guard,.0065,k?0x9e968c:chrome,7)
    for(const u of [0,1]){
      const p=guard(u)
      trim.rod([p[0],p[1],2.033],p,.012,seal,7)
      metal.rod(p,[p[0],p[1],2.069],.01,0xaa9584,6,.004)
    }
  }
}

function midrange(parts:Parts,x:number) {
  const {trim,metal,ink}=parts,y=1.331
  baffle(trim,x,y,2.002,.188,.175,.126,40,0x50454a)
  lathe(metal,x,y,[[.159,1.998,seal],[.155,2.021,copper],[.148,2.024,0xcfa67d],[.145,2.014,0x755446]],40)
  lathe(trim,x,y,[[.148,2.018,seal],[.135,2.028,abs],[.121,2.019,seal],[.113,2.027,0x3c3c43],
    [.101,2.009,0x16171b],[.043,1.97,0x625761],[.031,1.996,0x393e46],[.013,2.002,0x252c34],[0,2.005,abs]],40)
  // The grille is a curved screen of cutouts with a returned edge.
  ink.ink('mesh',36,5,(u,v)=>polar(x,y,v*.14,2.036+.018*(1-v*v),tau*u),[0],0xb3b3be,
    (u,v)=>[.5+.486*v*Math.cos(tau*u),.5+.486*v*Math.sin(tau*u)])
  lathe(metal,x,y,[[.142,2.021,0x34313b],[.142,2.036,0x96877b],[.139,2.037,0xd3ae87]],40)
  for(const s of sides)for(const d of sides)fastener(parts,x+.155*s,y+.147*d,2.003,.005)
  // A flared compression horn lives in the shadow above each mid.
  trim.box([x,1.542,1.91],[.375,.082,.11],coal)
  for(const s of sides){
    trim.box([x+.162*s,1.542,1.982],[.049,.082,.054],0x392f36)
    trim.box([x,1.543+s*.034,1.983],[.278,.012,.052],abs)
  }
  for(const s of sides){
    metal.quad([x-.138,1.543+s*.028,2.012],[x+.138,1.543+s*.028,2.012],
      [x+.063,1.543+s*.009,1.971],[x-.063,1.543+s*.009,1.971],0x6f5851)
    trim.quad([x+s*.138,1.515,2.012],[x+s*.138,1.571,2.012],
      [x+s*.063,1.552,1.971],[x+s*.063,1.534,1.971],abs)
  }
  trim.box([x,1.543,1.97],[.128,.018,.008],coal)
  ink.label('white',[x,1.544,1.977],.116,.006,[1.265,'air'],0x54e8da)
}

// The outer edge of the compliant surround is fixed. Its inner edge, paper
// and dome follow a common excursion. Morph both normals and positions so
// highlights roll across the rubber as the diaphragm moves.
function diaphragms(paper:Material,travel:number) {
  const batch=new Batch(paper,'Twin 18-inch paper cones')
  for(const s of sides){
    const x=s*.339,y=.843
    lathe(batch,x,y,[
      [.241,2.047,coal],[.236,2.064,0x1a2026],[.232,2.074+travel*.13,0x30343c],
      [.226,2.079+travel*.29,0x35373d],[.218,2.079+travel*.5,0x2b3037],
      [.211,2.074+travel*.7,0x262729],[.205,2.063+travel*.89,0x14171c],
      [.203,2.05+travel,coal],[.197,2.045+travel,0x6b5343],[.192,2.04+travel,0x453a35],
      [.184,2.038+travel,0x4c4140],[.181,2.034+travel,0x3e3538],[.159,2.023+travel,0x524649],
      [.089,1.999+travel,0x6b5349],[.076,1.995+travel,0x302c30],
      [.074,1.998+travel,0x100e13],[.066,2.015+travel,0x272a30],[.053,2.026+travel,0x42434a],
      [.032,2.034+travel,0x30343a],[.001,2.039+travel,0x21232b],
    ],56)
    const mark=(a:number,b:number):P=>[x+a,y+b,2.04+travel-4.32*(a*a+b*b)]
    batch.skin(16,4,(u,v)=>mark(.039*v*Math.cos(Math.PI*u),.039*v*Math.sin(Math.PI*u)),0xf5a666)
    for(let j=0;j<2;j++){
      batch.skin(12,1,(u,v)=>mark((u-.5)*(.079-.014*j),-.016-.014*j+.008*v+.004*Math.sin(u*tau)),0xe14721)
    }
  }
  return batch.geometry()
}

export function drivers(parts:Parts,paper:Material) {
  for(const s of sides){low(parts,s*.339);midrange(parts,s*.467)}
  const geometry=diaphragms(paper,0)
  const targets=[diaphragms(paper,.017),diaphragms(paper,-.014)]
  for(const key of ['position','normal'] as const)geometry.morphAttributes[key]=targets.map(g=>g.getAttribute(key))
  const mesh=new Mesh(geometry,paper)
  mesh.name='Pistons and surrounds'
  const weights=mesh.morphTargetInfluences!
  function pump(clock:number,bass:number) {
    // Visible excursion follows the envelope. A slower apparent cycle keeps
    // the sub-bass movement legible even when the GPU is below 60 Hz.
    const a=clock*tau*6.35
    const phase=.81*Math.sin(a)+.19*Math.sin(a*1.98+.38)
    weights[0]=bass*Math.max(0,phase)
    weights[1]=bass*Math.max(0,-phase)
  }
  return {mesh,pump}
}
