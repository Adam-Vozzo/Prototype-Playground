import {randomStream} from '../../route.ts'
import {Skin,tone,type Batch,type Site,type Paint} from './model.ts'
import {aircon,awning,balcony,blade,door,footing,lead,post,roof,soot,steps,windowBay} from './carpentry.ts'
import {label,lantern} from './fixtures.ts'
import {pots} from './garden.ts'
import {service} from './lines.ts'

// A workshop family, a postwar plaster house, a shuttered kura and a long
// low timber dwelling. Dimensions and neighbours are chosen per plot.
type Home='timber'|'plaster'|'bungalow'|'kura'|'joiner'|'shop'
type Details={gable?:boolean,pole?:number,roofColor?:number}
const paint={
  timber:[0x795440,0xd1c4a7,0x46535a],
  plaster:[0xb9b69f,0xdcd1b6,0x4f6668],
  bungalow:[0x86634b,0xa48970,0x6c7161],
  kura:[0x66686a,0xded7bf,0x444d55],
  joiner:[0x88715a,0xbdbb9d,0x596e72],
  shop:[0x82664f,0xc8ba91,0x614437],
}

function aerial(g:Site,length:number) {
  const a=g.lod(1)
  a.pipe([0,-.44,0],[0,length,0],.034,0x667170,5)
  const f=a.move(0,length-.147,0,.576)
  f.box(0,0,0,1.47,.053,.048,lead)
  for(let i=0;i<6;i++)f.lod(2).box(-.57+.214*i,0,0,.026,.031,.899-.093*i,0x9c9c8e)
  for(const sign of [-1,1])a.lod(2).beam([0,.708,0],[sign*.393,-.274,0],.018,lead)
}

function porch(g:Site,x:number,w:number,light:number,tall:boolean) {
  const a=g.move(x,0,0)
  door(a,0,w,2.232,light)
  steps(a.move(0,.018,.254),w+.46,tall?4:3,.169,.312)
  a.box(-w*.53-.184,1.908,.152,.126,.317,.165,0x574d41)
  a.box(-w*.53-.184,1.907,.241,.102,.234,.046,[0xffbe6b,Skin.Lamp,light>0?1.87:0])
  if(light>0)a.light(-w*.53-.184,1.9,.488,0xffbc60,2.4,3.96)
  const f=a.lod(2)
  f.box(w*.53+.174,1.165,.149,.353,.271,.264,0x8f4032)
  f.box(w*.53+.174,1.218,.289,.293,.026,.034,0x33262b)
  f.box(w*.53+.174,1.098,.292,.115,.03,.023,0xb9b598)
}

function shutters(g:Site,x:number,w:number,h:number) {
  g.box(x,h*.5,.075,w,h,.164,soot,61)
  g.panel(x,h*.5,.171,w-.13,h-.184,[0x797c75,Skin.Shutter])
  g.lod(1).box(x,h+.094,.169,w+.127,.226,.349,0x5f645e,61)
  g.lod(1).box(x,.087,.187,w-.145,.067,.102,0x44473f)
  g.lod(2).box(x,.874,.201,.246,.054,.059,soot)
}

function storehouse(g:Site,w:number,d:number) {
  g.box(0,2.359,0,w,4.694,d,[0xdcd4bf,Skin.Plaster],15)
  roof(g,w,d,4.732,1.761,0,0x414953,false,0xd9d3b6,.65)
  for(const sign of [-1,1]){
    const end=g.move(w*.5*sign,0,0,Math.PI*.5*sign)
    end.box(0,.684,.048,d+.108,1.38,.102,[0x47494c,Skin.Stone],61)
    end.box(0,1.414,.117,d+.148,.105,.117,0xe1d6bc,61)
    for(let j=-4;j<=4;j++)for(const s of [-1,1]) {
      const x=j*(d-1.43)/8
      end.lod(2).beam([x-s*.65,.06,.11],[x+s*.65,1.363,.11],.057,0xccc6ab,.057,false)
    }
    end.box(0,3.473,.077,1.632,1.581,.218,[0xb9b59d,Skin.Plaster])
    end.panel(0,3.456,.206,1.386,1.336,[0x494642,Skin.Lattice])
    end.lod(1).box(0,3.392,.24,1.48,.111,.122,post)
    awning(end,2.095,4.573,.655,.183,0x47515a,true)
  }
  const f=g.move(0,0,d/2)
  f.box(0,.737,.037,w+.092,1.48,.124,[0x46494b,Skin.Stone],61)
  f.box(0,1.479,.129,w+.166,.108,.193,0xc9c4a9)
  const door0=f.move(0,0,.198)
  shutters(door0,0,2.441,2.738)
  awning(f,3.481,3.023,1.331,.309,0x555b62,true)
  steps(f.move(0,.05,.291),2.969,3)
  for(const sign of [-1,1]) {
    windowBay(f,w*.28*sign,3.69,1.115,.811,0,false,2)
    f.box(sign*1.416,1.371,.239,.153,2.742,.184,soot)
  }
}

function shopFront(f:Site,w:number,height:number) {
  porch(f,-.602,1.974,.5,false)
  for(const sign of [-1,1])windowBay(f,sign*w*.293-.336,1.481,w*.31,1.719,sign>0?.421:.241,false,3)
  f.box(0,2.869,.181,4.936,1.274,.31,0x47332d)
  label(f,'grocery',0,2.869,.348,4.798,1.161,.63)
  awning(f,w+.728,2.475,1.367,.32,0x80503c)
  for(let j=0;j<7;j++){
    f.panel((j-3)*.594,1.891,1.343,.576,.511,[j%2?0x8a4533:0x9c4d39,Skin.Cloth])
  }
  for(const sign of [-1,1]){
    const x=sign*w*.473,base=-height-.258
    f.box(x,(base+2.141)*.5,1.246,.096,2.141-base,.094,post,15)
    f.box(x,-height+.012,1.246,.231,.381,.233,0x898475,31)
    f.move(x,0,1.246).shade(.242,.242,.29,.667)
    f.pipe([sign*2.68,1.979,1.245],[sign*2.68,2.168,1.245],.016,soot,6)
    lantern(f,sign*2.68,1.671,1.245,.614,true)
  }
  blade(f.move(w*.473,3.505,2.069),'shop',2.286,.723,2.079)
  pots(f.move(-w*.39,-height-.038,.856),3)
}

export function house(b:Batch,s:number,x:number,w:number,d:number,type:Home,yaw=0,details:Details={}) {
  const rand=randomStream(s*13757)
  const height=.246+Math.abs(Math.sin(s*.92))*.167+Math.abs(Math.sin(yaw))*.316
  const g=b.at(s,-x,height,yaw)
  footing(g,w,d)
  if(type==='kura'){storehouse(g,w,d);return}
  const isShop=type==='shop',isTin=type==='joiner',isPainted=type==='plaster'
  const tall=type!=='bungalow'&&!isTin
  const level=isShop?3.371:isTin?3.735:2.72+rand()*.352
  const top=level+(tall?2.677+rand()*.369:0)
  const [wood,cream,slate]=paint[type]
  const tile=details.roofColor??tone(slate,1+.109*Math.cos(s*2.873))
  const low:Paint=[tone(wood,1+.085*Math.sin(s)),isPainted?Skin.Weatherboard:isTin?Skin.Steel:Skin.Boards,0,.85]
  const bare:Paint=[cream,isPainted?Skin.Siding:Skin.Plaster,0,.81]
  g.box(0,level/2,0,w,level,d,low,15)
  if(tall)g.box(0,(top+level)/2,0,w,top-level,d,bare,15)
  const end=details.gable
  const hip=!end&&type==='timber'&&s%2?Math.min(w*.306,d*.431):0
  const rise=(isTin?1.134:1.45+.62*rand())*(end?1.187:1)
  const cap=end?g.move(0,0,0,Math.PI*.5):g
  roof(cap,end?d:w,end?w:d,top+.09,rise,hip,tile,isTin||isPainted||type==='bungalow',cream,isTin?.476:.771)
  if(tall||s%2)aerial(cap.move((end?d:w)*.223,top+rise+.089,0),1.452+rand())
  const f=g.move(0,0,d/2)
  if(details.pole!==undefined){
    const e=f.move((details.pole<s?-1:1)*(w*.5-.302),0,0)
    service(details.pole,e.move(0,top-.471,.882))
    const line=e.lod(1)
    line.pipe([0,.237,.137],[0,top-.608,.137],.036,lead,5)
    line.box(0,1.564,.168,.267,.418,.264,0x878a7d,61)
    line.lod(2).panel(0,1.636,.306,.174,.095,[0x465754,Skin.Glass])
  }
  const mirror=s%2?1:-1
  const timbers=isPainted?0x766557:post
  for(const sign of [-1,1]){
    const e=g.move(sign*w/2,0,0,sign*Math.PI/2)
    e.box(0,level-.057,.041,d+.133,.131,.184,timbers,61)
    e.box(d*.5,top*.5,.067,.144,top,.156,timbers,13)
    e.box(-d*.5,top*.5,.067,.144,top,.156,timbers,13)
    if(tall){
      windowBay(e,sign*1.187,level+1.416,d*.38,1.346,rand()<.28?.211:0,!isPainted)
      if(d>6.2)windowBay(e,-sign*1.535,level+1.636,1.38,.852,rand()<.21?.17:0)
      if(!isPainted)awning(e,d+.384,level+.173,.721,.164,tile)
      if(sign===mirror&&isPainted)balcony(e.move(sign*1.187,0,0),d*.41,level+.14,.779,.804)
      e.lod(1).box(0,top-.206,.044,d+.131,.159,.141,timbers,61)
    }
    if(sign===mirror) {
      windowBay(e,0,1.618,d*.454,1.252,rand()<.37?.183:0,false,3)
      aircon(e,-d*.294,.42)
    }else{
      if(isTin)shutters(e,0,d*.492,2.682)
      else {
        windowBay(e,sign*1.292,1.62,d*.324,1.449,rand()<.31?.123:0)
        e.box(-sign*d*.294,1.204,.047,.985,2.35,.135,[0x564c42,Skin.Boards],61)
        e.lod(2).box(-sign*d*.294,1.957,.153,.693,.363,.073,[0x6d7776,Skin.Glass],61)
      }
    }
    e.lod(1).pipe([sign*d*.472,-.372,.16],[sign*d*.472,top-.067,.16],.053,lead,6)
    f.box(sign*w*.491,top*.5,.083,.134,top,.175,timbers,13)
  }
  if(tall){
    const count=w>10?3:2
    for(let j=0;j<count;j++){
      const x=w*((j+.5)/count-.5)
      windowBay(f,x,level+1.395,w/count*.747,1.676,rand()<.38?.06+.27*rand():0,!isPainted,3)
      if(!isPainted&&j>0)f.box(x-w/(count*2),level+1.389,.073,.128,2.782,.164,timbers,13)
    }
    f.box(0,level-.112,.071,w+.175,.182,.197,timbers,61)
    f.box(0,top-.217,.066,w+.169,.182,.162,timbers,61)
    if(!isShop&&s%3)balcony(f.move(isPainted?-.113*w:0,0,0),w*(isPainted?.669:.959),level+.176,isPainted?1.097:.751,.843)
  }
  if(isShop)shopFront(f,w,height)
  else if(isTin){
    shutters(f,-w*.161,w*.546,2.969)
    porch(f,w*.326,1.129,.063,false)
    windowBay(f,w*.326,3.026,1.63,.635,.238,false,3)
    awning(f,w+.211,3.532,.981,.234,0x647170)
    f.lod(1).box(-w*.447,1.46,.116,.394,.593,.286,0x878885)
  }else{
    const x=mirror*w*.245
    porch(f,x,1.756,s%4?.137:0,height>.39)
    if(!isPainted)awning(f,w+.466,level-.106,1.318,.286,tile,type==='timber')
    else awning(f.move(x,0,0),2.843,2.611,1.168,.133,0x637276)
    windowBay(f,-mirror*w*.192,1.543,w*.403,1.472,s%3===1?.33:0,!isPainted,3)
    if(type==='timber'){
      for(let i=0;i<12;i++)f.lod(2).box(-mirror*w*.192+(i-5.5)*w*.033,1.579,.232,.036,1.677,.054,soot)
    }
    if(s%2)pots(f.move(-mirror*w*.25,-height-.032,.641),s%3+2)
  }
  const rear=g.lod(1).move(0,0,-d/2,Math.PI)
  for(const sign of [-1,1])windowBay(rear,sign*w*.241,1.598,2.128,.982,0)
  if(tall)windowBay(rear,0,level+1.572,3.247,1.447,0)
}
