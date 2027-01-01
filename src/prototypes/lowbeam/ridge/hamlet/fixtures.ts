import {Skin,type Batch,type Paint,type Site} from './model.ts'

const print={
  inn:[0,0,128,512],tea:[128,0,128,512],shrine:[256,0,128,512],shop:[384,0,128,512],
  drinks:[512,0,512,384],fisheries:[512,384,512,128],timber:[0,512,512,128],
  grocery:[0,640,512,128],cold:[0,768,512,128],cafe:[0,896,512,128],
  baths:[512,512,256,256],crest:[768,512,256,256],fan:[512,768,256,256],ice:[768,768,256,256],
}
export type Label=keyof typeof print
export function label(g:Site,id:Label,x:number,y:number,z:number,w:number,h:number,power=0) {
  const [u,v,a,b]=print[id]
  const l=(u+3)/1024,r=(u+a-3)/1024,t=(v+3)/1024,s=(v+b-3)/1024
  g.panel(x,y,z,w,h,[0xffffff,Skin.Print,power],[l,s,r,s,r,t,l,t])
}

const iron=0x434445
const brass=0xb88a50
const ivory=0xe3e1ce

// Lantern mount is above the ribs. y is the centre of the luminous paper.
export function lantern(g:Site,x:number,y:number,z:number,size:number,red=false) {
  const q=g.move(x,y,z),k=size
  const c:Paint=[red?0xff5625:0xffad55,Skin.Lamp,red?1.94:1.48]
  for(const side of [-1,1]) {
    q.pipe([0,0,0],[0,side*.248*k,0],.316*k,c,12,.295*k)
    q.pipe([0,side*.248*k,0],[0,side*.369*k,0],.295*k,c,12,.24*k)
    q.pipe([0,side*.369*k,0],[0,side*.43*k,0],.24*k,c,12,.169*k)
    q.pipe([0,side*.42*k,0],[0,side*.51*k,0],.177*k,iron,8,.18*k,true)
    q.lod(2).pipe([0,side*.447*k,0],[0,side*.472*k,0],.182*k,brass,8)
  }
  q.light(0,0,0,red?0xff5925:0xffac53,size*3.5,4.8)
}

export function vending(b:Batch,s:number,ice=false) {
  // The illuminated plane, not the rear of the cabinet, sits on the road cue.
  const g=b.at(s,-6.68),bin=s===5932?1:-1
  g.move(bin*.346,0,-.4).shade(2.53,1.291,.58,.71)
  const color=ice?0xebebe1:s===952?0xb7342b:0x27638d
  g.box(bin*.346,-.105,-.4,2.548,.35,1.46,[0x999385,Skin.Stone],31)
  g.box(0,1.02,-.485,1.28,1.86,.83,color,31)
  g.box(0,1.423,-.056,1.19,.926,.066,0x37414a)
  label(g,'drinks',0,1.43,0,1.117,.837,.574)
  g.light(0,1.43,.11,0xb8eeff,3.44,5)
  g.box(-.06,.36,-.042,.904,.285,.075,0x262b31)
  g.panel(-.06,.35,.006,.831,.19,[0x63777c,Skin.Glass])
  g.box(.383,.763,-.033,.362,.347,.091,0x38434e)
  label(g,ice?'ice':'crest',-.244,.756,-.061,.276,.276,.48)
  const a=g.lod(2)
  a.box(.359,.835,.02,.27,.081,.024,0x161e28)
  a.panel(.344,.835,.038,.117,.019,[0x73ffa6,Skin.Flat,2])
  a.box(.304,.692,.027,.13,.092,.028,0xa9ac9e)
  a.box(.302,.707,.044,.108,.018,.013,0x181825)
  a.pipe([.478,.689,.017],[.478,.689,.043],.047,0xe7ad49,8,.047,true)
  for(const side of [-1,1]){
    const end=g.move(side*.646,0,-.502,side*Math.PI/2)
    label(end,ice?'ice':'crest',0,1.218,0,.62,.62,.08)
    for(let i=0;i<4;i++)end.lod(2).panel(0,.29+.045*i,0,.45,.018,iron)
    a.box(side*.61,1.406,.019,.027,.984,.067,ivory)
  }
  a.box(0,1.93,-.006,1.27,.062,.19,ivory)
  a.box(0,.152,-.034,1.235,.089,.083,iron)
  // A pair of bottle and can openings, sloping towards the customer.
  const sort=g.lod(1).move(bin*1.083,.072,-.519,.051*bin)
  sort.box(0,.382,0,.586,.767,.561,0xa5b5b6,31)
  sort.box(0,.726,0,.642,.108,.611,0x435d69)
  sort.box(0,.898,-.123,.626,.271,.349,0x526b75)
  sort.quad([-.314,.775,.281],[.314,.775,.281],[.314,1.035,.05],[-.314,1.035,.05],0xc9d1c5)
  sort.panel(0,.496,.287,.382,.122,0x476778)
  for(const sign of [-1,1]){
    const close=sort.lod(2),x=.136*sign
    close.pipe([x,.902,.162],[x,.923,.187],.096,sign<0?0x538999:0x847556,9,.097,true)
    close.pipe([x,.924,.188],[x,.929,.195],.073,0x24282b,9,.073,true)
    close.panel(x*.69,.496,.296,.117,.043,0xe3e2ce)
    close.tri([.311*sign,.766,.04],[.311*sign,.766,.281],[.311*sign,1.034,.04],0x526b75)
  }
}

export function yardLamp(b:Batch,s:number,tint:number) {
  const g=b.at(s,-6.62)
  g.move(0,0,-1.21).shade(.246,.24,.436,.61)
  const metal:Paint=[0x697775,Skin.Steel]
  g.pipe([0,-.5,-1.21],[0,2.86,-1.21],.108,metal,8,.084)
  g.pipe([0,2.86,-1.21],[0,5.09,-1.21],.084,metal,8,.068)
  g.pipe([0,-.34,-1.21],[0,.43,-1.21],.19,iron,8,.176,true)
  g.beam([0,4.98,-1.24],[0,5.06,-.02],.086,metal)
  g.beam([0,4.39,-1.18],[0,5.029,-.54],.041,iron)
  g.pipe([0,4.91,0],[0,5.08,0],.095,iron,8)
  g.pipe([0,4.763,0],[0,4.958,0],.348,metal,10,.098)
  g.pipe([0,4.791,0],[0,4.692,0],.288,[tint,Skin.Lamp,7],10,.198,true)
  g.light(0,4.72,0,tint,14,9)
}

export function innLantern(b:Batch) {
  const g=b.at(873,-6.68)
  g.move(0,0,-.655).shade(.322,.3,.37,.66)
  g.box(0,1.48,-.655,.155,3.65,.155,0x563829)
  g.box(0,.194,-.655,.35,.64,.35,0x827d6f,31)
  g.box(0,3.12,-.297,.143,.136,1.1,0x46312a)
  g.beam([0,2.65,-.64],[0,3.09,-.271],.078,0x563729)
  g.pipe([0,2.936,0],[0,3.104,0],.019,iron,6)
  lantern(g,0,2.42,0,1.04,true)
  g.light(0,2.42,.035,0xff8e40,3,5.7)
}

export function toro(g:Site,h=1.59,lit=true) {
  g.shade(.781,.771,.48,.68)
  const granite:Paint=[0x898477,Skin.Stone]
  g.box(0,h-1.584,0,.85,.48,.85,granite,31)
  g.box(0,h-1.269,0,.614,.174,.614,0x858477,31)
  g.pipe([0,h-1.188,0],[0,h-.38,0],.174,granite,8,.135)
  g.pipe([0,h-.435,0],[0,h-.265,0],.19,0x84847d,8,.39,true)
  g.box(0,h-.25,0,.686,.13,.686,0x817f70)
  g.box(0,h,0,.436,.411,.436,lit?[0xffc46d,Skin.Screen,2.9]:0x564e44,15)
  for(const i of [-1,1])for(const j of [-1,1])g.box(i*.246,h,j*.246,.078,.49,.078,0x5a5a53,15)
  g.box(0,h+.228,0,.668,.091,.668,granite)
  g.pipe([0,h+.265,0],[0,h+.578,0],.587,0x666a5e,8,.106,true)
  g.pipe([0,h+.57,0],[0,h+.69,0],.093,granite,8,.128)
  g.pipe([0,h+.69,0],[0,h+.851,0],.128,granite,8,.026,true)
  if(lit)g.light(0,h,.064,0xffab54,3.5,4.7)
}
