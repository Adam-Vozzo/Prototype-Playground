import {Skin,type Site,type Paint,type V} from './model.ts'
import {windowBay} from './carpentry.ts'

const glass:Paint=[0x365164,Skin.Glass]
const rail=0x969f9e,hull=0xd6dbce,black=0x2c373f

export function boxes(g:Site,n:number,tint=0x467e86) {
  g.shade(.715,.531,.373,.67)
  for(let i=0;i<n;i++){
    const q=g.move(0,i*.337,0,.103*Math.cos(i*2.3))
    const c=i%2?0xbcc7bf:tint
    q.box(0,.165,0,.732,.307,.511,c,31)
    q.box(0,.305,0,.758,.059,.538,c)
    for(const s of [-1,1]){
      q.lod(1).box(0,.222,.261*s,.206,.044,.025,black)
      q.lod(1).box(.371*s,.174,0,.024,.239,.046,c)
    }
    for(const j of [-2,-1,1,2])q.lod(2).box(.146*j,.164,.257,.02,.224,.017,c)
  }
}

function floats(g:Site,n:number,tint:number) {
  const f=g.lod(1)
  for(let i=0;i<n;i++){
    const x=(i-n/2)*.248,y=-.36*Math.sin(Math.PI*i/n)
    f.pipe([x,y-.152,0],[x,y-.074,0],.067,tint,7,.104)
    f.pipe([x,y-.074,0],[x,y+.071,0],.104,tint,7)
    f.pipe([x,y+.071,0],[x,y+.151,0],.104,tint,7,.056,true)
    if(i<n-1)f.beam([x,y,0],[x+.248,-.36*Math.sin(Math.PI*(i+1)/n),0],.034,0x786f53)
  }
}

// Bow faces local -X. A hard chine, sharply raised stem and low transom keep
// it recognisable behind the roadside verge. All measurements are in metres.
export function skiff(g:Site,blue:number) {
  const sections=[
    [-4.719,.029,1.836],[-4.116,.522,1.669],[-3.143,.886,1.546],
    [-1.613,1.045,1.477],[.813,1.121,1.412],[2.688,1.105,1.394],[4.036,.946,1.377],
  ]
  g.shade(7.432,1.91,1.26,.804)
  for(const s of [-1,1]){
    const cradle=g.move(s*2.129,0,0)
    cradle.box(0,.118,0,.396,.254,2.823,0x544942,31)
    cradle.box(0,.288,0,.316,.173,1.624,0x8d6a4a,31)
    for(const j of [-1,1]){
      cradle.beam([0,.176,1.226*j],[0,.687,.698*j],.209,0x64503c,.219)
      cradle.box(0,.569,j*.684,.336,.386,.278,0x644d37)
    }
  }
  for(let i=0;i<sections.length-1;i++){
    const [x,r,h]=sections[i],[x1,r1,h1]=sections[i+1]
    const keel=(x:number)=>.336+Math.max(0,-x-2.983)*.53
    g.quad([x,h-.124,r],[x1,h1-.124,r1],[x1,h1-.124,-r1],[x,h-.124,-r],0x8ca2a0)
    for(const s of [-1,1]) {
      const a:V=[x,keel(x),0],b:V=[x1,keel(x1),0]
      const c:V=[x1,h1-.627,s*r1*.759],d:V=[x,h-.627,s*r*.759]
      const e:V=[x1,h1-.523,s*r1*.867],f:V=[x,h-.523,s*r*.867]
      const p:V=[x1,h1-.119,s*r1],q:V=[x,h-.119,s*r]
      const u:V=[x1,h1,s*r1*1.027],v:V=[x,h,s*r*1.027]
      if(s>0) {
        g.quad(a,b,c,d,blue)
        g.quad(d,c,e,f,blue)
        g.quad(f,e,p,q,hull)
        g.quad(q,p,u,v,blue)
      }else{
        g.quad(b,a,d,c,blue)
        g.quad(c,d,f,e,blue)
        g.quad(e,f,q,p,hull)
        g.quad(p,q,v,u,blue)
      }
      g.beam(v,u,.076,black,.061)
      if(i<3) {
        const k=g.lod(1)
        k.beam([x,h+.396,r*s],[x1,h1+.396,r1*s],.034,rail)
        k.beam([x,h,r*s],[x,h+.396,r*s],.034,rail)
        if(i===2)k.beam([x1,h1,r1*s],[x1,h1+.396,r1*s],.034,rail)
      }
    }
  }
  g.box(3.981,1.049,0,.121,.649,1.737,hull)
  g.box(4.119,1.296,0,.406,.511,.481,black)
  g.box(4.247,.851,0,.217,.776,.179,0x585c5a)
  g.pipe([4.216,.449,0],[4.531,.449,0],.056,rail,7,.061,true)
  g.lod(1).box(4.413,.457,0,.051,.421,.099,rail)
  const cabin=g.move(.452,1.296,0)
  cabin.box(.219,.576,0,2.106,1.208,1.732,hull)
  cabin.box(.203,1.274,0,2.016,.109,1.971,hull)
  cabin.quad([-1.338,.129,-.889],[-1.338,.129,.889],[-.796,1.331,.889],[-.796,1.331,-.889],hull)
  cabin.quad([-1.133,.644,-.791],[-1.133,.644,.791],[-.869,1.228,.791],[-.869,1.228,-.791],glass)
  for(const k of [-1,0,1])cabin.beam([-1.161,.637,k*.793],[-.883,1.232,k*.793],.054,hull)
  for(const k of [-1,1]){
    cabin.tri([-1.338,.129,k*.87],[-.811,.129,k*.87],[-.794,1.301,k*.87],hull)
  }
  for(const k of [-1,1]){
    const e=cabin.move(0,0,k*.876,k>0?0:Math.PI)
    windowBay(e,k*.139,.798,1.572,.658,0)
    e.box(k*.094,.217,.031,2.318,.071,.057,blue)
    e.lod(1).box(-k*.491,.46,.042,.082,.539,.061,rail)
    e.lod(1).beam([k*.436,1.322,-.453],[k*.017,3.149,-.211],.027,black)
    g.lod(1).pipe([1.947,1.184,1.116*k],[1.947,1.184,1.161*k],.081,black,9,.079,true)
  }
  cabin.pipe([1.113,1.271,0],[1.113,3.371,0],.043,rail,7,.024)
  cabin.box(1.113,2.066,0,.048,.045,1.112,rail)
  cabin.box(1.113,2.13,0,.225,.116,.728,hull)
  cabin.pipe([1.113,2.242,0],[1.113,2.391,0],.071,0xf79b53,7,.073,true)
  g.box(-2.299,1.419,0,1.331,.191,1.292,0x406878)
  g.box(2.662,1.427,.21,.634,.326,1.135,0x377187)
  g.box(3.448,1.521,-.239,.56,.517,.585,0xc4cbc3)
  const f=g.lod(1)
  f.beam([-.874,1.317,1.104],[-.874,1.392,1.197],.044,black)
  f.beam([.663,1.327,1.125],[.663,1.383,1.207],.044,black)
  floats(g.move(.011,1.35,1.165),7,0xe2ac45)
  for(let i=0;i<3;i++)f.beam([2.818,.883,.06+i*.216],[3.343,3.271+i*.419,.15+i*.314],.026,rail)
}

// Hand winch with a sheave and hook over the second cradle.
export function davit(g:Site) {
  const paint=0xbd7337
  g.shade(1.118,1.248,.94,.762)
  g.box(0,.243,0,1.131,.562,1.171,[0x776f63,Skin.Stone],31)
  g.pipe([0,.521,0],[0,3.167,0],.251,paint,10,.226,true)
  g.pipe([0,2.776,0],[0,2.949,0],.331,black,8,.327,true)
  g.box(0,3.267,0,.669,.483,.646,paint)
  g.beam([.081,3.287,0],[-3.382,4.892,0],.298,paint,.381)
  g.beam([-1.316,3.923,0],[-4.857,5.602,0],.238,0xd89b51,.261)
  g.beam([0,1.604,0],[-1.461,3.819,0],.171,black,.211)
  g.beam([-1.316,3.611,0],[-2.189,4.172,0],.092,rail)
  g.pipe([-4.796,5.562,-.187],[-4.796,5.562,.186],.199,black,9,.201,true)
  g.pipe([-4.952,5.522,0],[-4.952,3.128,0],.024,black,6)
  g.box(-4.952,3.025,0,.196,.248,.157,paint)
  g.lod(1).beam([-4.951,2.905,0],[-5.018,2.682,0],.049,black)
  g.lod(1).beam([-5.018,2.682,0],[-5.176,2.809,0],.051,black)
}
