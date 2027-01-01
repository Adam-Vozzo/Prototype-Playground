import {Skin,type Batch,type Paint,type Site,type V} from './model.ts'
import {label,lantern,toro} from './fixtures.ts'
import {balcony,door,post,roof,soot,steps,windowBay} from './carpentry.ts'
import {apron,boundary} from './yard.ts'
import {bed,clippedPine,hedge,treeWell} from './garden.ts'
import {lines} from './lines.ts'

const lacquer=0xb64124,cap=0x302d2b,wash=0xe8ddbf,brass=0xc59851
const stone:Paint=[0x827c6b,Skin.Stone],cedar=0x77412c

function ribbon(g:Site,w:number,top:number,drop:number) {
  // Thick rice straw rope, four zig-zag paper streamers and two cut tassels.
  const y=(x:number)=>top-drop*(1-(x/w)**2)
  for(let i=0;i<16;i++) {
    const a=(i/8-1)*w,b=((i+1)/8-1)*w
    g.pipe([a,y(a),0],[b,y(b),0],.053+Math.sin(i*Math.PI/16)*.049,i%2?0x997343:0xb18e55,6,
      .053+Math.sin((i+1)*Math.PI/16)*.049)
  }
  for(const s of [-1,1]) {
    const x=.584*w*s
    g.pipe([x,y(x),0],[x,y(x)-.413,0],.062,0xbf9559,7,.136,true)
    for(const t of [.231,.79]) {
      const u=s*w*t
      const q=g.move(u,y(u),.023,.134*s)
      for(let i=0;i<4;i++){
        const a=i*.133,shift=.067*(i%2?1:-1)
        q.quad([-shift-.067,-a-.159,0],[-shift+.068,-a-.159,0],[shift+.072,-a,0],[shift-.062,-a,0],wash)
      }
    }
  }
}

function gate(g:Site) {
  for(const side of [-1,1]){
    const x=side*2.59
    g.move(x,0,0).shade(.989,.98,.671,.759)
    g.box(x,-.012,0,.975,.61,.981,stone,31)
    g.pipe([x,.277,0],[x,.429,0],.453,0x67675e,10,.418,true)
    g.pipe([x,.402,0],[x-side*.045,1.264,0],.323,0x362e28,12,.309)
    g.pipe([x-side*.037,1.242,0],[side*2.314,5.318,0],.293,lacquer,12,.249)
    for(const h of [1.187,4.987]) {
      const u=h===1.187?x-side*.041:side*2.329
      g.pipe([u,h,0],[u,h+.131,0],.343,cap,10,.328,true)
    }
    g.box(x*.91,5.156,0,.91,.203,.734,lacquer)
    g.box(side*2.847,4.584,0,.261,.118,.296,cap)
  }
  g.box(0,4.381,0,6.975,.314,.336,lacquer)
  g.box(0,4.889,0,.319,.891,.334,lacquer)
  // Continuous upturned kasagi with its own dark weather cap.
  const arc=(x:number)=>5.252+.403*(x/4.322)**4
  for(let i=-8;i<8;i++){
    const a=i*.54,b=(i+1)*.54,c=arc(a),d=arc(b)
    g.beam([a,c,0],[b,d,0],.536,lacquer,.286)
    g.beam([a,c+.194,0],[b,d+.194,0],.791,cap,.207)
    g.lod(1).beam([a,c+.08,.289],[b,d+.08,.289],.063,0xe27640,.049)
  }
  for(const s of [-1,1])g.beam([s*4.279,arc(4.279)+.19,0],[s*4.569,arc(4.319)+.269,0],.811,cap,.218)
  g.box(0,4.611,.261,.562,1.574,.194,brass)
  label(g,'shrine',0,4.611,.384,.46,1.456,.098)
  ribbon(g,2.345,4.219,.508)
}

function shrineEaves(g:Site,width:number,depth:number,rise:number,color:number) {
  // The outer edge rises at the corners while the ridge stays level.
  const a=width/2,d=depth/2,tile:Paint=[color,Skin.Roof]
  const h=(x:number,t:number)=>t*rise+.356*(x/a)**4*(1-t)
  const m=g.lod(1)
  for(const side of [-1,1]){
    const q=g.move(0,0,0,side===1?0:Math.PI)
    for(let i=-7;i<7;i++){
      const x=i*a/7,u=(i+1)*a/7
      const v:V=[x,h(x,0),d],w:V=[u,h(u,0),d]
      q.quad(v,w,[u,rise,0],[x,rise,0],tile,[x,0,u,0,u,d,x,d])
      q.quad([x,rise-.19,0],[u,rise-.19,0],[u,h(u,0)-.19,d],[x,h(x,0)-.19,d],soot)
      q.beam([x,v[1]-.082,d],[u,w[1]-.082,d],.194,color,.231)
      q.lod(1).beam([x,v[1]-.158,d+.069],[u,w[1]-.158,d+.069],.067,0xb58950,.038)
      q.lod(1).beam([x,v[1]-.216,d-.066],[x,v[1]-.216+rise*.356,d*.644],.126,cedar,.143)
    }
    for(const s of [-1,1])q.beam([s*a,.269,d],[s*a,rise-.08,0],.27,cap,.262)
    q.tri([-a,0,d-.89],[a,0,d-.89],[0,rise,0],soot)
    q.move(a-.67,0,0,Math.PI/2).tri([-d,0,0],[d,0,0],[0,rise,0],cedar)
    m.box(side*(a+.039),rise+.09,0,.283,.399,.479,cap)
    m.box(side*(a+.063),rise+.206,.241,.17,.119,.035,brass)
  }
  g.box(0,rise,0,width+.157,.317,.422,0x393637)
  for(let i=-2;i<=2;i++)m.pipe([i*1.002,rise+.221,-.667],[i*1.002,rise+.221,.667],.113,0x886340,7,.117,true)
}

function hall(g:Site) {
  const w=8.357,d=5.364
  g.box(0,-.296,0,9.029,.565,6.111,stone,31)
  g.box(0,.166,0,w,.329,d,soot)
  g.box(0,1.893,0,w,3.311,d,[0x7b5135,Skin.Boards],15)
  const f=g.move(0,0,d/2)
  door(f,0,2.677,2.921,.063)
  f.box(0,.169,.894,w+.529,.348,2.118,[0x7d4d33,Skin.Siding],31)
  steps(f.move(0,.31,1.887),3.884,5,.164,.274)
  for(const sign of [-1,1]){
    const e=g.move(w*.5*sign,0,0,Math.PI*.5*sign)
    windowBay(e,0,1.864,3.667,1.683,.045,true,4)
    windowBay(f,2.723*sign,1.842,2.117,1.824,.187,true,3)
    for(const x of [1.629,4.096]){
      f.box(x*sign,1.916,.093,.222,3.398,.236,cedar)
      f.box(x*sign,3.231,.139,.58,.283,.301,0x9d5537)
    }
    f.box(2.314*sign,1.893,1.697,.199,3.273,.201,cedar)
    f.box(2.314*sign,3.246,1.683,.477,.306,.43,brass)
    f.pipe([2.833*sign,2.513,1.189],[2.833*sign,3.503,1.189],.023,soot,6)
    lantern(f,sign*2.833,2.137,1.189,.759)
    balcony(f.move(sign*3.348,0,.003),2.116,.319,1.889,.617)
    e.box(0,3.316,.087,d+.563,.188,.241,cedar)
  }
  f.box(0,3.084,.286,w+.224,.246,.24,0x6c3426)
  f.box(0,3.402,1.691,5.914,.206,.281,cedar)
  f.box(0,3.593,1.607,6.17,.224,1.667,cap)
  f.move(0,3.504,1.572,Math.PI/2).tri([-.79,0,0],[.79,0,0],[0,1.065,0],cedar)
  shrineEaves(g.move(0,3.567,0),10.696,8.184,2.26,0x4c5650)
  const canopy=f.move(0,3.576,1.095,Math.PI/2)
  shrineEaves(canopy,3.443,5.954,1.238,0x4a574d)
  ribbon(f.move(0,0,1.671),2.279,3.341,.296)
  f.pipe([0,2.968,1.326],[0,2.612,1.326],.147,brass,8,.218,true)
  f.pipe([0,2.689,1.342],[0,1.128,1.719],.059,0xceb284,8)
  f.box(0,.678,1.783,1.997,.691,.628,[0x663c29,Skin.Boards])
  for(let j=0;j<10;j++)f.lod(1).box((j-4.5)*.198,1.047,1.783,.112,.075,.632,post)
}

function wishes(g:Site) {
  g.shade(3.101,.573,.831,.593)
  for(const sign of [-1,1]) {
    g.box(sign*1.423,1.042,0,.116,2.674,.135,post)
    g.box(sign*1.423,.115,0,.277,.41,.298,stone,31)
  }
  roof(g,2.881,.636,2.346,.516,0,0x646459,false,0x9e6d48,.21)
  for(let i=0;i<3;i++){
    const y=.78+i*.476
    g.box(0,y+.344,0,2.887,.078,.107,post)
    for(let j=0;j<8;j++){
      if((i*12+j)%7===0)continue
      const tag=g.lod(1).move((j-3.5)*.339,y,.068,.163*Math.sin(i+j))
      tag.beam([0,.343,0],[0,.123,0],.018,0xb35432)
      const paint=(j+i)%3?0xc38b5c:0xe2b574
      tag.box(0,0,0,.294,.197,.031,paint)
      tag.tri([-.147,.096,.016],[.147,.096,.016],[0,.18,.016],paint)
      for(let n=0;n<3;n++)tag.lod(2).panel(.069*(n-1),0,.025,.018,.111-.027*n,0x65402e)
    }
  }
}

function washingBasin(g:Site) {
  const granite:Paint=[0x888371,Skin.Plaster],bamboo=0xa2935a
  g.shade(3.174,2.097,.858,.674)
  g.box(0,-.081,0,3.527,.363,2.271,stone,31)
  roof(g,3.16,1.894,2.564,.786,.904,0x47605b,false,0x826447,.374)
  for(const side of [-1,1]) {
    const x=1.412*side
    for(const z of [-.81,.81]){
      g.box(x,1.348,z,.139,2.451,.152,0x784734,15)
      g.box(x,.19,z,.32,.313,.324,granite,31)
      g.lod(1).beam([x,1.798,z],[x-side*.53,2.274,z],.085,post,.091,false)
    }
    g.box(0,2.288,side*.811,3.589,.207,.178,post)
    g.box(x,2.367,0,.171,.192,2.412,cedar)
    g.box(x*.469,.258,0,.318,.328,.918,granite,31)
    g.box(side*.93,.688,0,.143,.349,1.118,granite,31)
    g.box(0,.688,.481*side,1.733,.349,.154,granite,31)
  }
  g.box(0,.488,0,2.004,.203,1.121,granite)
  g.box(0,.753,0,1.77,.083,.888,[0x668483,Skin.Flat,.058],16)
  const m=g.lod(1)
  m.pipe([0,.114,-.711],[0,1.531,-.711],.081,bamboo,7,.074,true)
  m.pipe([0,1.44,-.727],[0,1.319,-.142],.065,bamboo,7,.063,true)
  m.pipe([0,1.309,-.156],[0,.791,-.156],.012,[0xaec8be,Skin.Flat,.169],5)
  for(const y of [.866,1.388])m.pipe([0,y,-.711],[0,y+.051,-.711],.092,post,7)
  for(const z of [.056,.365])m.pipe([-1.05,.909,z],[1.05,.909,z],.047,bamboo,7,.046,true)
  for(const i of [-2,-1,1,2]){
    const q=g.lod(2).move(i*.331,.963,.196,i*.073)
    q.box(0,0,0,.034,.026,.627,0xbe9862)
    q.pipe([0,.022,-.294],[0,.115,-.294],.081,0xccaa6e,8,.095)
    q.pipe([0,.026,-.294],[0,.037,-.294],.079,post,8,.079,true)
  }
}

export function shrine(b:Batch) {
  const s=5033.31
  // Stop the line before the gate so its curved beam has clear sky behind.
  lines(b,[4956,4976,4999,5022],true)
  boundary(b,4954,4978,8.139,.551)
  clippedPine(b.at(4968,-13.63),8.36,109,true)
  toro(b.at(4978,-8.2),1.556,false)
  clippedPine(b.at(4996,-11.68),6.642,408)
  boundary(b,5005,5022.561,8.386,1.142)
  hedge(b.at(5015,-9.861),7.562,1.346,5)
  clippedPine(b.at(5020,-14.916),9.727,3)
  apron(b,5023.04,5042.76,15.837,0x908573)
  toro(b.at(5030,-6.68),1.59)
  toro(b.at(5036.62,-6.68),1.59)
  gate(b.at(s,-9.134,-.021))
  const terrace=b.at(s,-18.37,1.938)
  terrace.box(0,-1.619,0,19.862,3.233,9.652,stone,31)
  terrace.box(0,-.062,0,20.031,.16,9.751,0x8f8c7f,31)
  const stair=terrace.move(0,0,4.878)
  steps(stair,4.956,12,.164,.347)
  for(const sign of [-1,1]){
    const wall=stair.move(2.822*sign,0,0)
    for(let j=0;j<6;j++){
      wall.box(0,-j*.33-1.474,j*.695+.348,.801,3.12,.698,stone,31)
      wall.box(0,-j*.33+.126,j*.695+.348,.902,.127,.738,0x9b9782,31)
    }
    for(const x of [3.755,6.71,9.026])toro(terrace.move(sign*x,0,4.179),1.498,x===3.755)
    bed(terrace.move(sign*5.016,.064,2.184),1.269,1.236,0x69763a)
    treeWell(terrace.move(sign*7.572,.011,.324),7.736,sign<0?217:108,sign<0)
  }
  hall(terrace.move(0,.491,-.67))
  wishes(b.at(5024.892,-11.132,.01,.257))
  washingBasin(b.at(5040.217,-11.412,-.029,-.242))
  bed(b.at(5027.894,-12.494),1.42,1.077,0x5e6c37)
  bed(b.at(5041.238,-8.513),1.128,.917,0x6b7638)
  clippedPine(b.at(5047,-11.816),9.16,44,true)
  boundary(b,5043.398,5070.136,8.368,.848)
  clippedPine(b.at(5060,-16.092),8.96,62)
  toro(b.at(5070,-8.326),1.551,false)
  hedge(b.at(5086,-10.68),9.696,1.715,27)
}
