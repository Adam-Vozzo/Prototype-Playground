import { type Kit,both,metal,stone,tyre,rubber,glow,glass,shutter } from '../stations/stock.ts';
import { back,front,end,top,mid,cast,iron,alloy,ivory,orange,turquoise,blue,floods,signal,outward,landing,stairs } from './layout.ts';
import { broadcast } from './studio.ts';
import { clock,courier,poster,radio,staff } from './print.ts';

// Match the open bars at the walking meet. A solid parapet would cut
// across the parked cars when looking up from the driver's seat.
function rail(f:Kit,length:number,bays:number,detail:boolean,entry=false){
  const pitch=length/bays;
  for(let i=0;i<=bays;i++){
    const x=i*pitch-length*.5;
    const section=entry&&(i===1||i===2);
    const a=section&&i===2?-landing:x-pitch,b=section&&i===1?-stairs.finish:x;
    if(!detail){
      if(i){
        f.block((a+b)/2,.127,0,b-a,.254,.292,cast,stone);
        f.block((a+b)/2,.278,0,b-a,.048,.309,alloy,metal);
        f.block((a+b)/2,1.096,0,b-a,.083,.092,alloy,metal);
      }
      if(i<bays&&!(entry&&i===1))f.block(x,.689,0,.079,.793,.088,iron,metal);
    }else{
      if(i){
        for(const h of [.443,.858])f.block((a+b)/2,h,0,b-a,.036,.041,iron,metal);
        f.block((a+b)/2,.127,.151,b-a-.03,.062,.014,i%3===1?orange:ivory);
      }
      if(i===bays||entry&&i===1)continue;
      f.block(x,.326,0,.184,.061,.189,rubber,tyre);
      f.block(x,.386,0,.114,.088,.13,alloy,metal);
      if(i%2===0){
        f.block(x,.867,.061,.221,.132,.063,iron,metal);
        f.block(x,.866,.102,.152,.076,.033,0xff953e,glow);
      }
    }
  }
}

// The same raked parking blocks as the walking deck, including the
// unused middle pair on the return trip. One amber insert per anchor.
function stops(f:Kit){
  for(const side of both){
    const x=.775*side;
    const shape=[[-.099,-.006],[-.099,.031],[-.038,.12],[.042,.12],[.099,.029],[.099,-.006]];
    const edge=(k:number)=>shape.map(([z,h]):[number,number,number]=>[x+(.295-.115*h)*k,h,z+2.414]);
    const a=edge(-1),b=edge(1);
    for(let i=0;i<5;i++)f.quad(a[i],a[i+1],b[i+1],b[i],cast,stone);
    for(const p of [a,b]){
      f.quad(p[0],p[1],p[4],p[5],iron,stone);
      f.quad(p[1],p[2],p[3],p[4],cast,stone);
    }
    for(const k of both){
      const t=x+.172*k;
      f.quad([t-.074,.042,2.51],[t+.074,.042,2.51],[t+.074,.109,2.468],[t-.074,.109,2.468],orange,metal);
      f.block(t,.12,2.416,.042,.011,.039,iron,metal);
    }
  }
}

function mast(f:Kit,[x,h,z,tint]:number[],detail:boolean){
  const s=z<mid?-1:1;
  const foot=z+s*.94;
  if(!detail){
    f.slab(x,top+.133,foot,.563,.266,.563,.078,cast,stone);
    f.block(x,top+.296,foot,.398,.077,.398,iron,metal);
    f.tube(x,top+.325,x,h+.094,.116,.064,alloy,10,foot);
    f.pipe([[x,h+.079,foot],[x,h+.079,z]],.068,iron);
    f.pipe([[x,h-.394,foot],[x,h+.079,z+s*.221]],.037,iron);
    f.slab(x,h+.081,z,.976,.148,.733,.065,iron,metal);
    f.block(x,h+.006,z,.812,.043,.572,tint,glow);
  }else{
    for(const y of [.444,.565,1.112])f.tube(x,top+y,x,top+y+.067,.131,.131,y<1?orange:iron,8,foot);
    for(const a of both){
      for(const k of both)f.block(x+a*.134,top+.355,foot+k*.134,.049,.048,.048,alloy,metal);
      f.block(x,h-.017,z+a*.104,.827,.024,.031,iron,metal);
    }
    f.block(x,top+.865,foot-s*.089,.227,.363,.151,iron,metal);
    f.block(x,top+.872,foot-s*.158,.195,.298,.025,alloy,metal);
  }
}

// A real room at the head of the stop. The open sash faces the road.
// The opaque part of the wall stops at the sill on all three public faces.
function studio(f:Kit,detail:boolean){
  if(!detail){
    f.slab(0,.087,0,4.41,.174,2.747,.123,cast,stone);
    f.block(0,1.414,-1.227,4.21,2.485,.116,0xb69672);
    f.block(-.564,.579,1.209,3.091,.819,.157,turquoise);
    f.block(0,2.405,1.199,4.21,.405,.176,turquoise);
    f.block(0,2.561,0,4.21,.122,2.519,0xb3b0a0);
    f.slab(0,2.69,0,4.72,.168,2.99,.177,blue);
    f.slab(0,2.815,0,4.74,.09,3.019,.168,alloy,metal);
    f.block(0,2.548,1.387,4.261,.04,.067,0xffbc7b,glow);
    for(const s of both){
      f.block(s*2.022,.566,0,.144,.81,2.407,turquoise);
      f.block(s*2.019,2.41,0,.156,.376,2.379,blue);
      for(const k of both)f.block(s*2.024,1.558,k*1.199,.147,1.319,.152,blue);
      f.block(s*2.014,1.598,0,.081,1.263,.084,alloy,metal);
      f.block(s*2.029,.999,0,.195,.094,2.474,alloy,metal);
    }
    for(const x of [-1.007,.02,.982])f.block(x,1.62,1.217,.069,1.261,.098,blue,metal);
    f.block(-.552,.993,1.21,2.995,.109,.296,alloy,metal);
    f.block(-.553,2.212,1.21,3.14,.081,.204,alloy,metal);
    // Glazed door with a steel kick plate and a shadow gap round the leaf.
    f.block(1.472,1.19,1.221,.91,2.04,.115,blue);
    f.block(1.472,.66,1.296,.826,.923,.078,ivory);
    f.block(1.472,1.637,1.271,.737,.91,.054,0x789198,glass);
    f.block(1.472,.319,1.345,.822,.198,.032,iron,metal);
    f.panel(-.553,2.427,1.516,2.442,.683,.255,radio,.78,blue);
    f.block(0,2.343,-.181,2.829,.1,.361,iron,metal);
    for(const s of both)f.block(s*1.03,2.466,-.182,.068,.201,.068,alloy,metal);
    f.block(0,2.282,-.181,2.713,.036,.273,0xffca8d,glow);
    // The broadcast aerial lands on a square weather boot.
    f.block(-1.539,2.963,-.757,.384,.211,.384,iron,metal);
    f.tube(-1.539,3.046,-1.539,5.04,.053,.024,alloy,8,-.757);
    for(const y of [3.66,4.19])f.block(-1.54,y,-.757,.709,.046,.051,alloy,metal);
    f.block(-1.539,5.031,-.757,.072,.109,.072,0xff5538,glow);
    return;
  }
  f.panel(1.472,.851,1.354,.508,.235,.027,staff,0,blue);
  f.pipe([[1.18,.843,1.329],[1.18,.861,1.422],[1.18,1.179,1.422],[1.18,1.209,1.298]],.019,alloy);
  for(const y of [.437,1.293,1.917])f.block(1.904,y,1.302,.066,.132,.045,alloy,metal);
  for(const x of [-1.574,-.517,.505]){
    for(let j=0;j<3;j++)f.block(x,2.14-j*.054,1.247,.907,.036,.127,ivory,metal);
  }
  // Desk, mic, monitor and the suspended clock are visible through the
  // open sash, including in the oblique view past the parking lantern.
  f.block(-.467,.938,.757,2.866,.083,.626,0xb88157);
  f.block(.033,.606,-.164,.497,.107,.511,blue);
  f.block(.033,.884,-.401,.497,.559,.084,blue);
  f.tube(.033,.235,.033,.554,.049,.038,alloy,8,-.16);
  f.tube(.033,.168,.033,.264,.267,.152,iron,10,-.16);
  for(const x of [-1.744,.457])f.block(x,.531,.759,.106,.766,.566,iron,metal);
  f.block(-1.406,1.078,.735,.155,.214,.11,iron,metal);
  f.block(-1.406,1.358,.781,.69,.437,.147,0x293137);
  f.block(-1.406,1.355,.861,.603,.353,.026,0x193e48,glass);
  for(let j=0;j<10;j++)f.block(-1.658+j*.056,1.35,.88,.033,.251,.014,0x72ffd4,signal);
  broadcast(f);
  f.panel(-1.346,1.667,-1.125,.657,.832,.062,poster);
  f.panel(.832,1.878,-1.075,.437,.437,.111,clock,.51,iron);
  f.block(-.317,1.383,-.943,1.199,1.572,.465,iron,metal);
  for(let i=0;i<5;i++){
    const y=.774+i*.304;
    f.block(-.317,y,-.69,1.072,.251,.044,0x32373a,shutter);
    f.block(.081,y,-.661,.073,.047,.019,i===2?0xff9452:0x87d1c6,glow);
  }
  f.block(1.133,3.109,-.527,1.147,.494,.724,0xaaa697,shutter);
  for(let j=0;j<6;j++)f.block(1.133,2.961+j*.059,-.155,.916,.026,.042,iron,metal);
  // Service face. A bundled line comes down under the flashing and
  // terminates at the weather box above the door's kick-plate height.
  f.pipe([[1.132,2.944,-.832],[1.132,2.944,-1.461],[1.132,2.865,-1.572],
    [1.132,2.518,-1.572],[1.132,2.391,-1.347],[1.132,1.463,-1.347]],.044,iron);
  f.block(1.132,1.249,-1.378,.451,.572,.215,iron,metal);
  f.block(1.132,1.251,-1.493,.393,.513,.061,alloy,metal);
  f.block(.991,1.241,-1.531,.044,.133,.026,iron,metal);
  for(const x of [-1.853,-.387,.367,1.864])f.block(x,1.367,-1.301,.083,2.451,.062,blue);
}

// A dispatch bench between the studio and Kei's yellow estate. There
// are still two strapped bundles for the early edition and an empty seat.
function bench(f:Kit){
  for(const s of both){
    const x=s*.797;
    f.slab(x,.041,0,.254,.082,.594,.051,cast,stone);
    f.block(x,.227,0,.13,.339,.352,iron,metal);
    f.block(x,.398,0,.138,.07,.508,iron,metal);
    f.block(x,.629,-.237,.108,.532,.079,iron,metal);
  }
  for(let i=0;i<3;i++)f.block(0,.457,.196-i*.157,2.287,.059,.143,0x9f693c);
  for(const y of [.687,.836])f.block(0,y,-.191,2.288,.122,.053,0xa06a3d);
  for(const k of both)f.set(.524+k*.303,.487,.027,k*.044,()=>{
    const h=k===1?.329:.196;
    f.block(0,h*.5,0,.527,h,.329,ivory,shutter);
    for(const s of both)f.block(s*.208,h*.5,0,.021,h+.012,.341,blue);
    f.panel(0,h-.076,.169,.369,.119,.017,courier,.48);
    f.block(0,h+.008,0,.531,.013,.024,turquoise);
  });
}

export function terrace(f:Kit,detail:boolean){
  const edge=end-.405;
  for(const s of both){
    const z=s>0?front-.242:back+.242;
    f.set(0,top,z,s>0?0:Math.PI,()=>rail(f,2*edge,16,detail,s<0));
    f.set(s*edge,top,mid,s*Math.PI/2,()=>rail(f,front-back-.484,4,detail));
  }
  f.set(-.17,top,-12.989,0,()=>studio(f,detail));
  if(detail){
    f.set(3.72,top,-12.21,0,()=>bench(f));
    for(const space of outward)f.set(space.along,top,space.x,space.yaw,()=>stops(f));
  }
  for(const post of floods)mast(f,post,detail);
}
